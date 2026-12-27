import type { Arah } from './model'

/** Tapis maklumat peribadi sebelum teks ditunjuk untuk persetujuan dan dihantar. */
export function tapis(teks: string, sulit: string[] = []): string {
  let s = teks
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[emel]')
    .replace(/\b\d{6}\s?-?\s?\d{2}\s?-?\s?\d{4}\b/g, '[ID]')
    .replace(/(?:\+?6?0)1\d[\s-]?\d{3,4}[\s-]?\d{4}\b/g, '[telefon]')
    .replace(/\b(?:\d[ -]?){13,19}\b/g, '[kad]')
    .replace(/\b(?!\d{2}[01]\d20\d{2}\b)\d{9,}\b/g, '[nombor]')
  for (const n of sulit.map(x => x.trim()).filter(x => x.length >= 3).sort((a, b) => b.length - a.length)) s = s.replace(new RegExp('(?<![\\p{L}\\p{N}])' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\p{L}\\p{N}])', 'giu'), '[nama]')
  return s
}
export interface CadanganLaluan { dari: string; hentian: string[]; ke: string; arah: Arah; petikan?: string }
export interface CadanganBorang { tujuan?: string; tarikh?: string; petikanTujuan?: string; laluan: CadanganLaluan[] }
export interface CadanganResit { kategori?: 'makan' | 'parking'; kedai?: string; tarikh?: string; jumlah?: string; jenisMakan?: string; tempoh?: string }

/** Pembaca laluan mudah tanpa AI: "Dari A singgah B, ke C kemudian D dan balik ikut B". */
export function laluanTempatan(teks: string): CadanganLaluan[] {
  const s = ' ' + teks.replace(/\s+/g, ' ').trim().replace(/[.;]+$/, '') + ' '
  const token = [...s.matchAll(/(?:^|[\s,])(dari(?:pada)?|dr|singgah|melalui|via|ikut|kemudian ke|lepas tu ke|kemudian|lepas tu|seterusnya|dan balik|balik|pulang|ke|pergi)(?=\s)/gi)]
  const o: CadanganLaluan[] = []
  let mula = '', kini = '', henti: string[] = [], balik = false
  const tutup = (ke: string, arah: Arah) => { if (kini && ke) { o.push({ dari: kini, hentian: henti, ke, arah }); kini = ke; henti = [] } }
  token.forEach((m, i) => {
    const kata = m[1].toLowerCase(), a = m.index! + m[0].length, b = token[i + 1]?.index ?? s.length
    const tempat = s.slice(a, b).replace(/^[\s,]+|[\s,]+$/g, '').replace(/\s+(dan|lalu|terus)$/i, '')
    if (/^(dari|dr)/.test(kata)) { if (!mula && tempat) mula = kini = tempat }
    else if (/balik|pulang/.test(kata)) { balik = true; if (tempat && !/^(rumah|semula)$/i.test(tempat)) { /* "balik X" */ tutup(tempat, 'B'); balik = false } }
    else if (/singgah|melalui|via|ikut/.test(kata)) { if (tempat) henti.push(tempat) }
    else if (tempat) { tutup(tempat, balik ? 'B' : 'P'); if (balik) balik = false }
  })
  if (balik && mula) tutup(mula, 'B')
  return o
}
