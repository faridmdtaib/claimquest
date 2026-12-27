/** Tandatangan disimpan sebagai garisan, bukan gambar: "x,y x,y;x,y ..." dalam kanvas 600 x 280. Kecil, dan tajam bila dicetak. */
export const LEBAR = 600, TINGGI = 280, HAD_TANDA = 8000
type T = [number, number]
export const tandaSah = (s?: string): s is string => !!s && s.length <= HAD_TANDA && /^\d{1,3},\d{1,3}(?:[ ;]\d{1,3},\d{1,3})*$/.test(s)
const garis = (s: string): T[][] => s.split(';').map(g => g.split(' ').map(p => p.split(',').map(Number) as T))

/** Buang titik yang tak mengubah bentuk (Douglas-Peucker). */
export function ringkasGaris(p: T[], had = 1.2): T[] {
  if (p.length < 3) return p
  const [a, b] = [p[0], p.at(-1)!], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); let jauh = 0, n = 0
  for (let i = 1; i < p.length - 1; i++) { const d = L ? Math.abs(dy * (p[i][0] - a[0]) - dx * (p[i][1] - a[1])) / L : Math.hypot(p[i][0] - a[0], p[i][1] - a[1]); if (d > jauh) { jauh = d; n = i } }
  return jauh <= had ? [a, b] : [...ringkasGaris(p.slice(0, n + 1), had).slice(0, -1), ...ringkasGaris(p.slice(n), had)]
}
export const tambahGaris = (s: string, p: T[]) => { const g = ringkasGaris(p).map(q => q.join(',')).join(' '); return s ? s + ';' + g : g }

/** Laluan SVG yang licin. Diguna pada skrin dan dalam PDF, jadi rupanya sama. */
export const laluanTanda = (s: string) => garis(s).map(p => {
  if (p.length === 1) return `M${p[0]} L${p[0][0] + 1},${p[0][1]}`
  let o = `M${p[0]}`
  for (let i = 1; i < p.length - 1; i++) o += ` Q${p[i]} ${(p[i][0] + p[i + 1][0]) / 2},${(p[i][1] + p[i + 1][1]) / 2}`
  return o + ` L${p.at(-1)}`
}).join(' ')
export function kotakTanda(s: string) {
  const p = garis(s).flat(), x = p.map(q => q[0]), y = p.map(q => q[1]), a = Math.min(...x), b = Math.min(...y)
  return { x: a, y: b, w: Math.max(1, Math.max(...x) - a), h: Math.max(1, Math.max(...y) - b) }
}
