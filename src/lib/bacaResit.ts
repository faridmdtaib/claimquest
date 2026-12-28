import { iso, tambahHari } from './tarikh'
import { keSen } from './wang'
import type { JenisMakan, Kategori } from './model'

export interface TekaanResit { kategori: Kategori; keluar?: string; bilik?: number; tarikh: string; kedai: string; sen: number; jenisMakan: JenisMakan; tempoh: string; calon: number[] }
const BLN = ['jan', 'feb', 'mar|mac', 'apr', 'may|mei', 'jun', 'jul', 'aug|ogo', 'sep', 'oct|okt', 'nov', 'dec|dis']

export function cariTarikh(t: string): string {
  for (const re of [/\b(\d{1,2})\s?[/.\-]\s?(\d{1,2})\s?[/.\-]\s?(20\d{2}|\d{2})\b/g, /\b([0-3]\d)([01]\d)(20\d{2})\b/g]) for (const m of t.matchAll(re)) { const d = iso(+m[3], +m[2], +m[1]); if (d) return d }
  const s = /\b(20\d{2})[-./](\d{2})[-./](\d{2})\b/.exec(t); if (s) { const d = iso(+s[1], +s[2], +s[3]); if (d) return d }
  const m = /\b(\d{1,2})[\s-]([a-z]{3})[a-z]*[\s-,]+(20\d{2}|\d{2})\b/i.exec(t)
  if (m) { const b = BLN.findIndex(x => new RegExp('^(' + x + ')$', 'i').test(m[2])); if (b >= 0) return iso(+m[3], b + 1, +m[1]) ?? '' }
  return ''
}
const amaun = (s: string) => [...s.matchAll(/(?<![\d.,])(\d{1,3}(?:,\d{3})+|\d{1,5})\s?[.,]\s?(\d{2})(?![\d.,]*\d)/g)].map(m => keSen(m[1].replace(/,/g, '') + '.' + m[2])!).filter(n => n > 0)

/** Semua tarikh dengan kedudukannya: 14/12/2025, 2025-12-14, 14 Dec 2025, December 14, 2025. Tanpa tahun: guna tahun yang diberi. */
function semuaTarikh(t: string, tahun: number): { i: number; d: string }[] {
  const o: { i: number; d: string }[] = [], b = (s: string) => BLN.findIndex(x => new RegExp('^(' + x + ')', 'i').test(s)) + 1, tambah = (i: number, d: string | null) => { if (d && !o.some(x => Math.abs(x.i - i) < 6)) o.push({ i, d }) }
  const N = '(jan|feb|mar|mac|apr|may|mei|jun|jul|aug|ogo|sep|oct|okt|nov|dec|dis)[a-z]*\\.?'
  for (const m of t.matchAll(/\b(20\d{2})[-/.](\d{1,2})[-/.](\d{1,2})\b/g)) tambah(m.index, iso(+m[1], +m[2], +m[3]))
  for (const m of t.matchAll(/\b(\d{1,2})[/.-](\d{1,2})[/.-](20\d{2})\b/g)) tambah(m.index, iso(+m[3], +m[2], +m[1]))
  for (const m of t.matchAll(new RegExp('\\b' + N + '\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(20\\d{2})\\b', 'gi'))) tambah(m.index, iso(+m[3], b(m[1]), +m[2]))
  for (const m of t.matchAll(new RegExp('\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+' + N + '(?:,?\\s+(20\\d{2}))?\\b', 'gi'))) tambah(m.index, iso(+(m[3] ?? tahun), b(m[2]), +m[1]))
  return o.sort((x, y) => x.i - y.i)
}
/** Resit atau pengesahan hotel (Agoda, Booking.com dan seumpamanya). Hanya amaun MYR/RM diterima; mata wang lain dibiarkan kosong. */
export function tekaHotel(teks: string): TekaanResit | null {
  if (!/\bagoda\b|booking\.com|traveloka|trip\.com|airbnb|hotel\s*name|hotel\s*voucher/i.test(teks) && !(/check\s*-?\s*in\b/i.test(teks) && /check\s*-?\s*out\b/i.test(teks))) return null
  const L = teks.split(/\n+/).map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean), T = L.join('\n'), tahun = +(/\b(20\d{2})\b/.exec(T)?.[1] ?? new Date().getFullYear())
  const malam = +(/(\d{1,2})\s*\n?\s*(?:night|malam)/i.exec(T)?.[1] ?? 0)
  // Booking.com: "14 19 1 / 5" di atas "DECEMBER DECEMBER"
  const jadual = /\b(\d{1,2}) (\d{1,2}) (\d{1,2}) ?\/ ?(\d{1,2})\n([a-z]{3,9}) ([a-z]{3,9})\b/i.exec(T), bln = (s: string) => BLN.findIndex(x => new RegExp('^(' + x + ')', 'i').test(s)) + 1
  let masuk = '', keluar = '', bilik = +(/(?:# of r\w*\.?|(?:number|no\.?) of rooms?|rooms?|bilik)\s*:?\s*(\d{1,2})\b/i.exec(T)?.[1] ?? /\b(\d{1,2}) (?:rooms?|bilik)\b/i.exec(T)?.[1] ?? 1)
  if (jadual && bln(jadual[5]) && bln(jadual[6])) { const a = bln(jadual[5]), b = bln(jadual[6]); masuk = iso(tahun, a, +jadual[1]) ?? ''; keluar = iso(b < a ? tahun + 1 : tahun, b, +jadual[2]) ?? ''; bilik = +jadual[3] }
  else {
    const i = T.search(/check\s*-?\s*in\b|\bperiod\b|\barrival\b|daftar masuk|\bstay\b/i), D = semuaTarikh(T, tahun), a = D.find(x => i >= 0 && x.i >= i)
    if (a) { masuk = a.d; keluar = D.find(x => x.i > a.i && x.d > a.d && (Date.parse(x.d) - Date.parse(a.d)) / 864e5 <= 60)?.d ?? '' }
  }
  if (masuk && malam && malam <= 60 && (!keluar || tambahHari(masuk, malam) !== keluar)) keluar = tambahHari(masuk, malam)
  let sen = 0, skor = 0; const calon: number[] = []
  const rm = (s: string) => [...s.matchAll(/(?:\bMYR|\bRM)\s*(\d[\d,]*(?:\.\d{1,2})?)|(\d[\d,]*(?:\.\d{1,2})?)\s*(?:MYR|RM)\b/gi)].map(m => keSen((m[1] ?? m[2]).replace(/,/g, '').replace(/\.$/, ''))).filter((n): n is number => !!n)
  L.forEach((b, n) => {
    calon.push(...rm(b)); const p = /total\s*charge|amount\s*paid|total\s*paid|you\s*paid|grand\s*total|jumlah\s*bayaran/i.test(b) ? 4 : /total\s*(price|amount|cost)|final\s*price/i.test(b) ? 3 : /\btotal\b|jumlah/i.test(b) && !/sub\s*-?total/i.test(b) ? 2 : /\bprice\b|harga/i.test(b) ? 1 : 0
    if (!p || p < skor) return; const a = rm(b).length ? rm(b) : rm(L[n + 1] ?? ''); if (a.length) { sen = a[a.length - 1]; skor = p }
  })
  const jenama = /\b(hotel|resort|inn|homestay|suites?|residences?|lodge|villa|apartments?|chalet|motel|guest\s*house|hostel)\b/i, bukan = /hotel\s*(name|voucher|contact|polic)|agoda|booking\.com|www|http|@|address|policy|contact|please|your|room type|^\W*(hotel|property)\W*$/i
  const label = L.map((b, n) => { const m = /^(?:hotel\s*name|property(?:\s*name)?|hotel|accommodation(?:\s*name)?|nama hotel)\s*[:|]\s*(.+)|^hotel\s*name\s+(.+)/i.exec(b); return m ? m[1] ?? m[2] : /^(hotel|property)\s*name\W*$/i.test(b) ? L[n + 1] : '' }).find(Boolean)
  const nama = (label || L.find(b => jenama.test(b) && !bukan.test(b) && b.length < 70) || '').replace(/[^\p{L}\p{N}&'.,()@/ -]/gu, ' ').replace(/\s+/g, ' ').replace(/^[\W_]+|[\s,.\-/]+$/g, '').slice(0, 60)
  return { kategori: 'hotel', tarikh: masuk, keluar, bilik: Math.max(1, bilik), kedai: nama, sen, jenisMakan: 'Lunch', tempoh: '', calon: [...new Set(calon)].sort((a, b) => b - a).slice(0, 6) }
}

/** Bacaan tempatan tanpa AI. Hasil hanya cadangan yang pengguna semak. */
export function tekaResit(teks: string): TekaanResit {
  const hotel = tekaHotel(teks); if (hotel) return hotel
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
