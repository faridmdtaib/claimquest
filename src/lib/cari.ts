import type { Stor, TempatGoogle } from './stor'
import { teksLL } from './geo'

/** anggaran: Google cuma kenal kawasannya, jadi pengguna mesti ketik tempat sebenar atas peta. */
export interface TempatJumpa extends TempatGoogle { anggaran?: boolean; dekat?: string }
const JALAN = /\b(jalan|jln|lorong|lrg|lebuh|lebuhraya|persiaran|psn|lengkok|lingkaran)\b/i
const kemas = (s: string) => s.replace(/https?:\/\/\S+/gi, ' ').replace(/\b([A-Z]) (?=\d+\/)/g, '$1').replace(/\s*[\r\n]+\s*/g, ', ').replace(/\s+/g, ' ').replace(/(\s*,)+/g, ',').replace(/^[\s,]+|[\s,]+$/g, '')
const banding = (s: string) => s.toLowerCase().replace(/\bjln\b/g, 'jalan').replace(/\blrg\b/g, 'lorong').replace(/\bpsn\b/g, 'persiaran').replace(/[^a-z0-9/]+/g, '')

/** Pecahkan "Nama syarikat, 9, Jalan X, Seksyen 15, 40200 Bandar" kepada alamat tanpa nama, dan kawasan sahaja. */
export function pecahAlamat(s: string): { teks: string; alamat: string; jalan: string; kawasan: string } {
  const teks = kemas(s), b = teks.split(',').map(x => x.trim()), i = b.findIndex(x => JALAN.test(x))
  if (i < 0) return { teks, alamat: teks, jalan: '', kawasan: '' }
  const no = i > 0 && /^(no\.?\s*)?[a-z]?-?\d+[a-z]?([-/]\w+)*$/i.test(b[i - 1])
  return { teks, alamat: b.slice(no ? i - 1 : i).join(', '), jalan: b[i].slice(b[i].search(JALAN)), kawasan: b.slice(i + 1).join(', ') }
}

/** Geocoder Apps Script kenal alamat tetapi selalunya tidak nama syarikat. Directions kenal kedua-duanya, jadi ia dicuba sekali. */
export async function cariTempat(stor: Pick<Stor, 'cari' | 'jarak' | 'pautan'>, masuk: string): Promise<TempatJumpa[]> {
  const pautan = /https?:\/\/\S+/i.exec(masuk)?.[0]; let p = pecahAlamat(masuk)
  if (pautan) {
    try {
      const h = await stor.pautan(pautan); if (h.tempat.length) return h.tempat
      if (h.jenis === 'laluan') throw new Error('Itu link laluan. Buka satu tempat sahaja dalam Google Maps, kemudian tekan Kongsi.')
      if (h.nama) p = pecahAlamat(h.nama)
    } catch (e) { if (p.teks.length < 3) throw e }
    if (p.teks.length < 3) throw new Error('Link itu tak beri lokasi. Salin alamat tempat itu dari Google Maps, atau pilih sendiri atas peta.')
  }
  const tepat = (a: string) => !p.jalan || banding(a).includes(banding(p.jalan)), o: TempatJumpa[] = []
  const tambah = (h: TempatGoogle[]) => { for (const x of h) { const t = tepat(x.alamat), y: TempatJumpa = t ? x : { ...x, alamat: p.teks, anggaran: true, dekat: x.alamat }, i = o.findIndex(z => Math.hypot(z.lat - x.lat, z.lng - x.lng) < .0005); if (i < 0) o.push(y); else if (t && o[i].anggaran) o[i] = y } }
  const terus = await stor.cari(p.teks); if (terus.length && terus.some(x => tepat(x.alamat)) && p.alamat === p.teks) return terus
  const [arah, alamat] = await Promise.allSettled([stor.jarak(p.teks, [], p.teks), p.alamat === p.teks ? Promise.resolve([]) : stor.cari(p.alamat)])
  if (arah.status === 'fulfilled') { const l = arah.value.laluan[0]; if (l?.titik[0]) { const a = l.alamat[0] || teksLL(l.titik[0]); tambah([{ alamat: a, lat: l.titik[0][0], lng: l.titik[0][1] }]); const x = o[0]; if (!x.anggaran) x.alamat = p.teks } }
  if (alamat.status === 'fulfilled') tambah(alamat.value)
  tambah(terus)
  if (!o.length && p.kawasan) tambah(await stor.cari(p.kawasan).catch(() => []))
  return o.sort((a, b) => +!!a.anggaran - +!!b.anggaran).slice(0, 5)
}
