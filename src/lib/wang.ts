// Semua wang disimpan dalam sen (integer), jarak dalam meter (integer), kadar dalam RM x 10,000 (integer).

/** "1,234.5" -> 123450. null kalau bukan amaun yang sah. */
export function keSen(s: string): number | null {
  const m = /^(\d+)(?:\.(\d{0,2}))?$/.exec(s.replace(/RM/i, '').replace(/[\s,]/g, ''))
  return m ? Number(m[1]) * 100 + Number((m[2] ?? '').padEnd(2, '0')) : null
}
export function keMeter(s: string): number | null {
  const m = /^(\d+)(?:\.(\d{0,3}))?$/.exec(s.replace(/km/i, '').replace(/[\s,]/g, ''))
  return m ? Number(m[1]) * 1000 + Number((m[2] ?? '').padEnd(3, '0')) : null
}
export function keKadar(s: string): number | null {
  const m = /^(\d+)(?:\.(\d{0,4}))?$/.exec(s.replace(/RM/i, '').trim())
  return m ? Number(m[1]) * 10000 + Number((m[2] ?? '').padEnd(4, '0')) : null
}
const ribu = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ',')
export function nilai(sen: number): string {
  const a = Math.abs(sen)
  return (sen < 0 ? '-' : '') + ribu(Math.floor(a / 100)) + '.' + String(a % 100).padStart(2, '0')
}
export const rm = (sen: number) => 'RM ' + nilai(sen)
export const teksSen = (sen: number) => (sen ? nilai(sen).replace(/,/g, '') : '')
/** 91600 -> "91.6"; sekurang-kurangnya satu titik perpuluhan. */
export function km(meter: number): string {
  const p = String(meter % 1000).padStart(3, '0').replace(/0{1,2}$/, '')
  return ribu(Math.floor(meter / 1000)) + '.' + p
}
export function teksKadar(k: number): string {
  return Math.floor(k / 10000) + '.' + String(k % 10000).padStart(4, '0').replace(/0{1,2}$/, '')
}
/** meter x kadar, dibundar separuh ke atas kepada sen terdekat. Integer sepenuhnya. */
export const nilaiJarak = (meter: number, kadar: number) => Math.floor((meter * kadar + 50000) / 100000)
