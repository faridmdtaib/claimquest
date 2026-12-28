import { iso } from './tarikh'
import { keSen } from './wang'
import type { JenisMakan } from './model'

export interface TekaanResit { kategori: 'makan' | 'parking'; tarikh: string; kedai: string; sen: number; jenisMakan: JenisMakan; tempoh: string; calon: number[] }
const BLN = ['jan', 'feb', 'mar|mac', 'apr', 'may|mei', 'jun', 'jul', 'aug|ogo', 'sep', 'oct|okt', 'nov', 'dec|dis']

export function cariTarikh(t: string): string {
  for (const re of [/\b(\d{1,2})\s?[/.\-]\s?(\d{1,2})\s?[/.\-]\s?(20\d{2}|\d{2})\b/g, /\b([0-3]\d)([01]\d)(20\d{2})\b/g]) for (const m of t.matchAll(re)) { const d = iso(+m[3], +m[2], +m[1]); if (d) return d }
  const s = /\b(20\d{2})[-./](\d{2})[-./](\d{2})\b/.exec(t); if (s) { const d = iso(+s[1], +s[2], +s[3]); if (d) return d }
  const m = /\b(\d{1,2})[\s-]([a-z]{3})[a-z]*[\s-,]+(20\d{2}|\d{2})\b/i.exec(t)
  if (m) { const b = BLN.findIndex(x => new RegExp('^(' + x + ')$', 'i').test(m[2])); if (b >= 0) return iso(+m[3], b + 1, +m[1]) ?? '' }
  return ''
}
const amaun = (s: string) => [...s.matchAll(/(?<![\d.,])(\d{1,3}(?:,\d{3})+|\d{1,5})\s?[.,]\s?(\d{2})(?![\d.,]*\d)/g)].map(m => keSen(m[1].replace(/,/g, '') + '.' + m[2])!).filter(n => n > 0)

/** Bacaan tempatan tanpa AI. Hasil hanya cadangan yang pengguna semak. */
export function tekaResit(teks: string): TekaanResit {
  const L = teks.split(/\n+/).map(s => s.trim()).filter(Boolean)
  let sen = 0, skor = 0
  L.forEach((b, i) => {
    if (/sub\s*-?\s*total|discount|rounding|item|qty|change|baki|tender/i.test(b)) return
    const p = /grand\s*total|total\s*amount|amount\s*(due|paid)|jumlah\s*(besar|bayaran|perlu)/i.test(b) ? 3 : /\btotal\b|\bjumlah\b/i.test(b) ? 2 : /\b(paid|bayaran|fee|caj|amount)\b/i.test(b) ? 1 : 0
    if (!p || p < skor) return
    const a = amaun(b).length ? amaun(b) : /^\W*[\d]/.test(L[i + 1] ?? '') || /^\W*RM/i.test(L[i + 1] ?? '') ? amaun(L[i + 1]) : []
    if (a.length) { sen = a[a.length - 1]; skor = p }
  })
  const calon = [...new Set(L.filter(b => !/cash|tunai|change|baki/i.test(b)).flatMap(amaun))].sort((a, b) => b - a).slice(0, 6)
  if (!sen) { const m = /RM\s?(\d+[.,]\d{2})/i.exec(teks); sen = m ? keSen(m[1].replace(',', '.')) ?? 0 : 0 }
  const kategori = /park(ing|ir)|letak\s*kereta|majlis\s*bandaraya|majlis\s*perbandaran/i.test(teks) ? 'parking' as const : 'makan' as const
  const buang = /invoice|receipt|resit|order|please|pick\s*up|number|w[il1]-?f|connect|phone|tel\b|www|http|displayed|counter|thank|no\.?\s*\d|^\W*\d+\W*$|jalan|jln|cash|table|ticket/i
  const nama = (kategori === 'parking' ? L.find(b => /majlis|bandaraya|parking|parkir/i.test(b)) : undefined)
    ?? L.slice(0, 14).find(b => /bistro|restoran|restaurant|coffee|caf[eé]|kafe|kopitiam|kfc|mcdonald|sdn|bhd|enterprise|corner|bakery|food/i.test(b) && !/www|http|com\W*my|w[il1]-?f|free|connect/i.test(b))
    ?? L.slice(0, 10).find(b => !buang.test(b) && (b.match(/[a-z]/gi)?.length ?? 0) >= 4) ?? ''
  // Masa di sebelah tarikh didahulukan; masa lain mungkin waktu operasi atau bacaan silap.
  const d = L.findIndex(b => cariTarikh(b)), J = /\b([01]?\d|2[0-3])[:.]([0-5]\d)(?::\d{2})?\s*([ap]m)\b|\b([01]?\d|2[0-3]):([0-5]\d)\b/i, dekat = d < 0 ? null : J.exec(L.slice(d, d + 3).join('\n')) ?? J.exec(L[d - 1] ?? ''), m = dekat ?? J.exec(teks), j = m && [m[0], m[1] ?? m[4], '', m[3]]
  const h = j ? (+j[1] % (j[3] ? 12 : 24)) + (/pm/i.test(j[3] ?? '') ? 12 : 0) : 12
  const tempoh = /(?:tempoh|duration)\s*:?\s*([^\n]{2,25})/i.exec(teks)?.[1].trim() ?? ''
  return { kategori, tarikh: cariTarikh(teks), kedai: kemas(nama), sen, jenisMakan: h < 11 ? 'Breakfast' : h < 16 ? 'Lunch' : h < 19 ? 'Tea' : h < 22 ? 'Dinner' : 'Supper', tempoh, calon }
}
function kemas(s: string) {
  s = s.replace(/\([^)]*\)?/g, ' ').replace(/[^\p{L}\p{N}&'.,@/ -]/gu, ' ').replace(/\s+/g, ' ').replace(/^[\W_]+|[\s,.\-/]+$/g, '').slice(0, 60)
  return s === s.toUpperCase() ? s.toLowerCase().replace(/(^|[\s/&-])\p{L}/gu, c => c.toUpperCase()).replace(/\b(Kfc|Sdn|Bhd|Mbsa|Plus)\b/g, c => c.length === 3 && c !== 'Kfc' ? c : c.toUpperCase()) : s
}
