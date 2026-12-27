import { jalur, keBlob, keKanvas } from './imej'
import { ocr } from './ocr'
import { keMeter } from './wang'

/** peranti: "Your location" pada Google Maps, jadi tempat sebenar mesti dipilih pengguna. */
export type TempatPeta = { teks: string; jenis?: 'peranti' | 'rumah' | 'pejabat' }
export interface HasilPeta { tempat: TempatPeta[]; meter: number; calon: number[]; minit: number }

/** Fahamkan teks OCR kad tempat (atas) dan ringkasan masa/jarak (bawah). Hasil hanya cadangan. */
export function tekaPeta(atas: string, bawah: string): HasilPeta {
  const tempat: TempatPeta[] = []
  for (const b of atas.split('\n')) {
    const s = b.replace(/^[^\p{L}\p{N}]+/u, '').replace(/^[\p{L}\p{N}]?[^\p{L}\p{N}]*\s(?=[\p{L}\p{N}]{2})/u, '').replace(/[\s.…:|=_~*-]+$/u, '').trim()
    if ((s.match(/\p{L}/gu)?.length ?? 0) < 3 || /^(add (a )?(stop|destination)|tambah (hentian|destinasi)|search|cari|directions|arah)\b/i.test(s)) continue
    tempat.push(/^(your|my) location$|^lokasi (anda|saya)$/i.test(s) ? { teks: s, jenis: 'peranti' } : /^(work|kerja|pejabat)$/i.test(s) ? { teks: s, jenis: 'pejabat' } : /^(home|rumah)$/i.test(s) ? { teks: s, jenis: 'rumah' } : { teks: s })
  }
  const jarak: { m: number; masa: number }[] = []
  for (const b of bawah.split('\n')) for (const x of b.matchAll(/(?<![\d.,])(\d{1,3}(?:,\d{3})+(?:\.\d)?|\d{1,4}(?:[.,]\d{1,2})?)\s*km\b/gi)) {
    const n = /,\d{3}/.test(x[1]) ? x[1].replace(/,/g, '') : x[1].replace(',', '.'), m = keMeter(n) ?? 0, d = b.slice(0, x.index)
    const j = /(\d{1,2})\s*(?:hr?s?|hours?|jam|j)\b/i.exec(d), t = /(\d{1,2})\s*min/i.exec(d); if (m > 0) jarak.push({ m, masa: (j ? +j[1] * 60 : 0) + (t ? +t[1] : 0) })
  }
  // Skala peta ("10 km") tiada masa di sebelahnya, jadi jarak yang ada masa didahulukan.
  const utama = jarak.find(x => x.masa) ?? (jarak.length === 1 ? jarak[0] : undefined)
  return { tempat: tempat.slice(0, 10), meter: utama?.m ?? 0, minit: utama?.masa ?? 0, calon: [...new Set((jarak.some(x => x.masa) ? jarak.filter(x => x.masa) : jarak).map(x => x.m))].slice(0, 5) }
}
/** Baca tangkapan skrin Google Maps pada peranti ini. */
export async function bacaPeta(b: Blob): Promise<HasilPeta> {
  const k = await keKanvas(b, 3000), tegak = k.height > k.width * 1.2
  if (!tegak) return { ...tekaPeta('', await ocr(await keBlob(k, 'image/png'))) }
  const atas = await ocr(await keBlob(jalur(k, .03, .5, .13, .87), 'image/png')), bawah = await ocr(await keBlob(jalur(k, .6, 1, 0, 1), 'image/png'))
  const h = tekaPeta(atas, bawah); return h.meter ? h : { ...tekaPeta('', await ocr(await keBlob(k, 'image/png'))), tempat: h.tempat }
}
