const B = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis']
export const hariIni = () => { const d = new Date(); return iso(d.getFullYear(), d.getMonth() + 1, d.getDate())! }
export function iso(y: number, m: number, d: number): string | null {
  if (y < 100) y += 2000
  const t = new Date(Date.UTC(y, m - 1, d))
  if (y < 2000 || y > 2100 || t.getUTCMonth() !== m - 1 || t.getUTCDate() !== d) return null
  return t.toISOString().slice(0, 10)
}
export const tambahHari = (s: string, n: number) => new Date(Date.parse(s) + n * 864e5).toISOString().slice(0, 10)
export const dmy = (s: string) => /^\d{4}-\d\d-\d\d$/.test(s) ? s.split('-').reverse().join('/') : ''
export const cantik = (s: string) => { const p = s.split('-').map(Number); return p.length === 3 && p[2] ? `${p[2]} ${B[p[1] - 1]} ${p[0]}` : 'Tiada tarikh' }
