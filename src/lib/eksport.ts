import { LineCapStyle, PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib'
import { barisBorang, jumlah, malam, senResit, susunHotel, susunMakan, tajukLaluan, type Baris, type Tetapan, type Tuntutan } from './model'
import { kotakTanda, laluanTanda, tandaSah } from './tanda'
import { cantik, dmy } from './tarikh'
import { km, nilai, rm } from './wang'

const A4: [number, number] = [595.28, 841.89], KELABU = rgb(.55, .55, .55), HITAM = rgb(.1, .1, .1), LATAR = rgb(.918, .918, .918)
export interface Bukti { kunci: string; nama: string; jenis: 'peta' | 'tol' | 'makan' | 'parking' | 'hotel' }

/** Bukti mengikut turutan borang: peta, tol, makan, parking, hotel. Susunan pengguna didahulukan. */
export function senaraiBukti(t: Tuntutan): Bukti[] {
  const o: Bukti[] = []
  for (const l of [...t.laluan].sort((a, b) => a.tarikh.localeCompare(b.tarikh))) if (l.peta) o.push({ kunci: 'peta:' + l.id, nama: 'Peta: ' + tajukLaluan(l), jenis: 'peta' })
  for (const p of t.penyata) p.muka.forEach((m, i) => { if (m.kotak.some(k => k.jenis === 'tx' && t.tol.some(x => x.penyata === p.id && x.baris === k.baris))) o.push({ kunci: `tol:${p.id}:${i}`, nama: `Penyata TNG halaman ${i + 1}`, jenis: 'tol' }) })
  for (const r of [...susunMakan(t.resit), ...t.resit.filter(r => r.kategori === 'parking').sort((a, b) => a.tarikh.localeCompare(b.tarikh)), ...susunHotel(t.resit)]) {
    r.muka.forEach((_, i) => o.push({ kunci: `resit:${r.id}:${i}`, nama: `Resit ${r.kategori}: ${r.kedai}${r.muka.length > 1 ? ` (${i + 1}/${r.muka.length})` : ''}`, jenis: r.kategori }))
    if (r.einvois?.dalamPdf) r.einvois.muka.forEach((_, i, a) => o.push({ kunci: `einvois:${r.id}:${i}`, nama: `E-invoice ${r.kedai}${a.length > 1 ? ` (${i + 1}/${a.length})` : ''}`, jenis: r.kategori }))
  }
  const n = (b: Bukti) => { const i = t.susunan.indexOf(b.kunci); return i < 0 ? 1e6 : i }
  return o.map((b, i) => ({ b, i })).sort((x, y) => n(x.b) - n(y.b) || x.i - y.i).map(x => x.b)
}

const bersih = (s: string) => s.replace(/→/g, '-').replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2013\u2014]/g, '-').replace(/[\r\n\t\u00a0]+/g, ' ').replace(/[^\x20-\x7e\xa1-\xff]/g, '?')
interface F { n: PDFFont; b: PDFFont }
function teks(p: PDFPage, f: PDFFont, s: string, x: number, y: number, w: number, o: { saiz?: number; jajar?: 'kiri' | 'tengah' | 'kanan'; min?: number } = {}) {
  s = bersih(s); let z = o.saiz ?? 9
  while (z > (o.min ?? 5) && f.widthOfTextAtSize(s, z) > w) z -= .25
  const l = f.widthOfTextAtSize(s, z)
  p.drawText(s, { x: o.jajar === 'tengah' ? x + (w - l) / 2 : o.jajar === 'kanan' ? x + w - l : x, y, size: z, font: f, color: HITAM })
}
export function balut(f: { widthOfTextAtSize(s: string, z: number): number }, s: string, z: number, w: number): string[] {
  const o: string[] = []; let b = ''
  for (let k of bersih(s).split(' ').filter(Boolean)) {
    if (f.widthOfTextAtSize(b ? b + ' ' + k : k, z) <= w) { b = b ? b + ' ' + k : k; continue }
    if (b) o.push(b)
    while (f.widthOfTextAtSize(k, z) > w) { let n = k.length; while (n > 1 && f.widthOfTextAtSize(k.slice(0, n), z) > w) n--; o.push(k.slice(0, n)); k = k.slice(n) }
    b = k
  }
  if (b) o.push(b); return o
}

// Lebar lajur Excel A..K dalam templat asal
const LEBAR = [9.1, 6.3, 10.7, 7.2, 7.2, 7.2, 8.1, 5.9, 5.9, 5.9, 12.3], KIRI = 48, JUM = 499
const X = LEBAR.reduce<number[]>((a, w) => [...a, a[a.length - 1] + w / 85.8 * JUM], [KIRI])
/** Bilangan baris kumpulan dalam templat: 8-11, 12-16, 17-20, 21-26. LABEL: baris paling kurang untuk label kiri. */
type Muat = Record<keyof ReturnType<typeof barisBorang>, number>
const MUAT: Muat = { mileage: 4, tol: 5, parking: 4, hotel: 3, makan: 6 }, LABEL: Muat = { mileage: 4, tol: 4, parking: 4, hotel: 2, makan: 1 }, PADAT: Muat = { mileage: 8, tol: 12, parking: 6, hotel: 4, makan: 10 }, HAD = 40
/** Sekurang-kurangnya satu baris kosong memisahkan setiap kumpulan. Hotel tiada dalam templat, jadi ruangnya muncul hanya bila ada hotel. */
const JEDA: Muat = { mileage: 1, tol: 1, parking: 1, hotel: 1, makan: 0 }
/** Tambah baris pada kumpulan yang panjang supaya borang kekal satu muka. Muka kedua hanya bila lebih 40 baris. */
export function susunBorang(g: ReturnType<typeof barisBorang>): { muat: Muat; muka: number; tinggi: number } {
  const K = Object.keys(MUAT) as (keyof Muat)[], cuba = (m: Muat) => Object.fromEntries(K.map(k => [k, k === 'hotel' && !g.hotel.length ? 0 : Math.max(m[k], g[k].length + JEDA[k])])) as Muat, bil = (m: Muat) => K.reduce((a, k) => a + m[k], 0)
  let muat = cuba(MUAT); if (bil(muat) > HAD) muat = cuba(LABEL)
  const lebih = bil(muat) > HAD, muka = lebih ? Math.max(1, ...K.map(k => Math.ceil(g[k].length / (PADAT[k] - JEDA[k])))) : 1; if (lebih) muat = g.hotel.length ? PADAT : { ...PADAT, hotel: 0 }
  return { muat, muka, tinggi: Math.min(17.5, 572 / (bil(muat) + 6)) } // 6 = tiga baris kepala dan tiga baris jumlah
}

function lukisBorang(doc: PDFDocument, f: F, t: Tuntutan, tanda?: string) {
  const g = barisBorang(t), { muat: M, muka: n, tinggi: H } = susunBorang(g), J = jumlah(t), B = t.borang, v = t.kenderaan
  for (let m = 0; m < n; m++) {
    const p = doc.addPage(A4); let y = 790
    const kotak = (a: number, b: number, h: number, latar = false) => p.drawRectangle({ x: X[a], y: y - h, width: X[b] - X[a], height: h, borderWidth: .9, borderColor: KELABU, color: latar ? LATAR : undefined })
    const tls = (a: number, b: number, h: number, s: string, o: Parameters<typeof teks>[6] & { tebal?: boolean } = {}) => teks(p, o.tebal ? f.b : f.n, s, X[a] + 3, y - h / 2 - 3, X[b] - X[a] - 6, o)
    teks(p, f.b, 'Travel Expenses' + (m ? ' (continued)' : ''), KIRI, y - 16, JUM, { saiz: 18, jajar: 'tengah' }); y -= 28
    const pasang = (a: string, b: string, c: string, d: string, h: number) => {
      kotak(0, 6, h); kotak(6, 11, h); tls(0, 1, h, a); const k = X[6] + 3 + 58; teks(p, f.n, c, X[6] + 3, y - h / 2 - 3, 58, { saiz: 8.5 }); teks(p, f.n, d, k, y - h / 2 - 3, X[11] - k - 3)
      let z = 9, l = balut(f.n, b, z, X[6] - X[1] - 6); while (l.length * z * 1.25 > h - 4 && z > 5) l = balut(f.n, b, z -= .5, X[6] - X[1] - 6)
      l.forEach((s, i) => p.drawText(s, { x: X[1] + 3, y: y - h / 2 - 3 + ((l.length - 1) / 2 - i) * z * 1.25, size: z, font: f.n, color: HITAM })); y -= h
    }
    pasang('Name', B.nama, 'Employee ID', B.idPekerja, 26); pasang('E-mail', B.emel, 'Department', B.jabatan, 26); pasang('Purpose', B.tujuan, 'Approved by', B.pelulus, 42)
    const lajur = [[0, 2], [2, 3], [3, 6], [6, 11]] as const
    lajur.forEach(([a, b], i) => { kotak(a, b, H, true); tls(a, b, H, ['Trip hours', 'Dates', 'Hours', 'How spent'][i], { tebal: true, jajar: 'tengah' }) }); y -= H
    lajur.forEach(([a, b], i) => { kotak(a, b, H); tls(a, b, H, [B.tripHours, B.tripDates, B.hours, B.howSpent][i], { jajar: 'tengah' }) }); y -= H
    const empat = [[0, 2], [2, 3], [3, 10], [10, 11]] as const
    empat.forEach(([a, b], i) => { kotak(a, b, H, true); tls(a, b, H, ['', '/', 'Details', 'Amount'][i], { tebal: true, jajar: 'tengah' }) }); y -= H
    const kumpulan = (label: string[], a: Baris[], muat: number, jeda = 1) => {
      a = a.slice(m * (muat - jeda), (m + 1) * (muat - jeda))
      for (let i = 0; i < muat; i++) {
        empat.forEach(([c, d]) => kotak(c, d, H)); tls(0, 2, H, label[i] ?? '', { tebal: true, jajar: 'tengah' })
        const b = a[i]
        if (b) {
          tls(2, 3, H, dmy(b.tarikh), { jajar: 'tengah' })
          const L = X[3] + 3, R = X[10], w = b.km ? R - L - 95 : b.arah ? R - L - 34 : R - L - 4
          const s = bersih(b.butiran); let z = 9; while (z > 7 && f.n.widthOfTextAtSize(s, z) > w) z -= .25
          let l = balut(f.n, s, z, w); if (l.length > 1) { z = Math.min(7, Math.max(5, H / 2 - 1.8)); l = balut(f.n, s, z, w); while (l.length > 2) l = balut(f.n, s, z -= .25, w) }
          l.forEach((q, k) => p.drawText(q, { x: L, y: y - H / 2 - z / 3 + ((l.length - 1) / 2 - k) * (z + .8), size: z, font: f.n, color: HITAM }))
          if (b.km) teks(p, f.n, b.km, R - 92, y - H / 2 - 3, 58, { jajar: 'kanan' })
          if (b.arah) teks(p, f.n, b.arah, R - 26, y - H / 2 - 3, 12, { jajar: 'tengah' })
          tls(10, 11, H, 'RM'); tls(10, 11, H, nilai(b.sen), { jajar: 'kanan' })
        }
        y -= H
      }
    }
    kumpulan([v.jenis, v.plat, v.model], g.mileage, M.mileage); kumpulan(['TOLL', v.plat, v.model], g.tol, M.tol)
    kumpulan(['PARKING', v.plat, v.model], g.parking, M.parking); if (M.hotel) kumpulan(['ACCOMMODATION'], g.hotel, M.hotel); kumpulan(['MEALS'], g.makan, M.makan, JEDA.makan)
    const akhir = m === n - 1
    const kira = (label: string, s: string) => { kotak(0, 10, H, true); kotak(10, 11, H, true); tls(0, 10, H, label, { tebal: true, jajar: 'kanan' }); if (s) { tls(10, 11, H, 'RM'); tls(10, 11, H, s, { jajar: 'kanan' }) } y -= H }
    if (akhir) {
      kira('Subtotal', nilai(J.subtotal)); kira('Less amount paid by company ( Cash From Director )', t.bayaranSyarikat ? nilai(t.bayaranSyarikat) : ''); kira('Total amount owing to employee', nilai(J.bersih))
      kotak(0, 8, 40); kotak(8, 11, 40); p.drawText('Signature', { x: X[0] + 3, y: y - 12, size: 9, font: f.n, color: HITAM }); p.drawText('Date   ' + dmy(B.tarikhTandatangan), { x: X[8] + 3, y: y - 12, size: 9, font: f.n, color: HITAM })
      if (tandaSah(tanda)) { const k = kotakTanda(tanda), z = Math.min((X[8] - X[0] - 80) / k.w, 32 / k.h, .35); p.drawSvgPath(laluanTanda(tanda), { x: X[0] + 64 - k.x * z, y: y - 20 + (k.y + k.h / 2) * z, scale: z, borderColor: HITAM, borderWidth: 1.2 / z, borderLineCap: LineCapStyle.Round }) }
      y -= 40
    } else kira('Continued on next page', '')
    p.drawText('( MILEAGE, P = PERGI , / B = BALIK )', { x: KIRI + 2, y: y - 14, size: 9.5, font: f.b, color: HITAM })
  }
}

type Ambil = (fail: string) => Promise<Blob>
async function benam(doc: PDFDocument, b: Blob) { const u = new Uint8Array(await b.arrayBuffer()); return u[0] === 0x89 ? doc.embedPng(u) : doc.embedJpg(u) }

/** Tutup ID dompet, baki dan transaksi lain pada gambar penyata sebelum masuk PDF, jadi teks asal tak boleh dipulihkan. */
async function tutupPenyata(b: Blob, kotak: Tuntutan['penyata'][0]['muka'][0]['kotak'], dipilih: Set<string>, privasi: Tuntutan['privasi']): Promise<Blob> {
  const g = await createImageBitmap(b), k = document.createElement('canvas'); k.width = g.width; k.height = g.height
  const c = k.getContext('2d')!; c.drawImage(g, 0, 0); g.close(); c.fillStyle = '#c9c9c9'
  for (const q of kotak) if (q.jenis === 'dompet' && privasi.dompet || q.jenis === 'baki' && privasi.baki || q.jenis === 'tx' && privasi.lain && !dipilih.has(q.baris!)) c.fillRect(q.x * k.width, q.y * k.height, q.w * k.width, q.h * k.height)
  return new Promise((ok, x) => k.toBlob(r => r ? ok(r) : x(new Error('Penyata gagal diproses.')), 'image/png'))
}

export async function binaPdf(t: Tuntutan, s: Tetapan, ambil: Ambil, o: { draf: boolean; kemajuan?: (i: number, n: number) => void }): Promise<Uint8Array> {
  const doc = await PDFDocument.create(), f: F = { n: await doc.embedFont(StandardFonts.Helvetica), b: await doc.embedFont(StandardFonts.HelveticaBold) }
  doc.setTitle(`Travel Expenses ${dmy(t.borang.tarikh)}`); doc.setAuthor(bersih(t.borang.nama)); doc.setCreator('ClaimQuest'); doc.setProducer('ClaimQuest')
  lukisBorang(doc, f, t, t.tanpaTanda ? undefined : s.tandatangan)
  const bukti = senaraiBukti(t)
  for (const [i, b] of bukti.entries()) {
    o.kemajuan?.(i, bukti.length)
    const [j, id, n] = b.kunci.split(':')
    let tajuk = '', bawah: string[] = [], blob: Blob
    if (j === 'peta') {
      const l = t.laluan.find(x => x.id === id)!; blob = await ambil(l.peta!); tajuk = tajukLaluan(l)
      bawah = [`Date: ${dmy(l.tarikh)}   |   ${l.arah === 'P' ? 'P (Pergi)' : 'B (Balik)'}   |   Distance claimed: ${km(l.meter)} km`]
      if (l.googleMeter) bawah.push(`Google Maps: ${km(l.googleMeter)} km, ${l.googleMinit} min${l.melalui ? ', via ' + l.melalui : ''}. Checked ${dmy(l.semakPada!.slice(0, 10))}.`)
      bawah.push(l.petaSumber === 'google' ? 'Map: Google Maps.' : 'Map: image attached by claimant.')
    } else if (j === 'tol') {
      const p = t.penyata.find(x => x.id === id)!, m = p.muka[+n]; const pilih = t.tol.filter(x => x.penyata === id)
      blob = await tutupPenyata(await ambil(m.fail), m.kotak, new Set(pilih.map(x => x.baris!)), t.privasi)
      tajuk = "Toll - Touch 'n Go statement"
      const sini = pilih.filter(x => m.kotak.some(k => k.baris === x.baris)); bawah = [`${sini.length} toll transaction(s) claimed on this page: ${rm(sini.reduce((a, x) => a + x.sen, 0))}`]
      if (m.kotak.some(k => k.jenis === 'dompet' && t.privasi.dompet || k.jenis === 'baki' && t.privasi.baki || k.jenis === 'tx' && t.privasi.lain && !pilih.some(x => x.baris === k.baris))) bawah.push('Grey areas: wallet ID, balance or unrelated transactions hidden by claimant.')
    } else if (j === 'einvois') {
      const r = t.resit.find(x => x.id === id)!, e = r.einvois!; blob = await ambil(e.muka[+n]); tajuk = `E-invoice - ${r.kedai}${e.muka.length > 1 ? ` (${+n + 1}/${e.muka.length})` : ''}`; bawah = [`Supports the receipt dated ${dmy(r.tarikh)}, ${rm(r.sen)}. Not an additional claim.`]
    } else {
      const r = t.resit.find(x => x.id === id)!; blob = await ambil(r.muka[+n].fail)
      tajuk = r.kategori === 'makan' ? `Meals - ${r.jenisMakan}: ${r.kedai}` : `${r.kategori === 'hotel' ? 'Accommodation' : 'Parking'} - ${r.kedai}`
      if (r.muka.length > 1) tajuk += ` (${+n + 1}/${r.muka.length})`
      bawah = [`${malam(r) ? `Check-in: ${dmy(r.tarikh)}   |   Check-out: ${dmy(r.keluar!)}   |   ${malam(r)} night(s)` : `Date: ${dmy(r.tarikh)}`}   |   Claimed: ${rm(senResit(r))}${r.pecahan.some(x => x.nama) ? '   |   ' + r.pecahan.map(x => `${x.nama} ${nilai(x.sen)}`).join(', ') : ''}`]
    }
    const g = await benam(doc, blob), datar = g.width > g.height * 1.15, p = doc.addPage(datar ? [A4[1], A4[0]] : A4), [W, H] = [p.getWidth(), p.getHeight()]
    teks(p, f.b, tajuk, 40, H - 46, W - 80, { saiz: 13, min: 7 })
    const L = bawah.flatMap(x => balut(f.n, x, 9, W - 80)); L.forEach((x, k) => p.drawText(x, { x: 40, y: H - 62 - k * 12, size: 9, font: f.n, color: HITAM }))
    const atas = H - 62 - L.length * 12, tinggi = atas - 42, z = Math.min((W - 80) / g.width, tinggi / g.height, j === 'resit' ? .75 : 9)
    const w = g.width * z, h = g.height * z; p.drawImage(g, { x: (W - w) / 2, y: atas - h, width: w, height: h }); p.drawRectangle({ x: (W - w) / 2, y: atas - h, width: w, height: h, borderWidth: .5, borderColor: KELABU })
  }
  const P = doc.getPages()
  P.forEach((p, i) => { teks(p, f.n, `${bersih(t.borang.nama)}  |  ${dmy(t.borang.tarikh)}${o.draf ? '  |  DRAFT' : ''}`, 40, 22, p.getWidth() - 160, { saiz: 8 }); teks(p, f.n, `Page ${i + 1} of ${P.length}`, p.getWidth() - 120, 22, 80, { saiz: 8, jajar: 'kanan' }) })
  return doc.save()
}
export const namaPdf = (t: Tuntutan) => `Claim ${dmy(t.borang.tarikh).replace(/\//g, '.')} ${t.borang.nama}`.replace(/[^\w .()-]/g, '').replace(/\s+/g, ' ').trim() + '.pdf'
export const tajukTuntutan = (t: Tuntutan) => cantik(t.borang.tarikh)
