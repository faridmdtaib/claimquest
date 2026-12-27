import type { Lalu } from './model'
/** Lat, lng. */
export type LL = [number, number]
export const SAIZ = 640 // Google Static Map: 640 x 640 pada skala 1

/** Nyahkod polyline Google. */
export function nyahkod(s: string): LL[] {
  const o: LL[] = []; let i = 0, a = 0, b = 0
  const satu = () => { let h = 0, g = 0, c; do { c = s.charCodeAt(i++) - 63; h |= (c & 31) << g; g += 5 } while (c >= 32 && i < s.length); return h & 1 ? ~(h >> 1) : h >> 1 }
  while (i < s.length) { a += satu(); b += satu(); o.push([a / 1e5, b / 1e5]) }
  return o
}
/** Web Mercator, unjuran sama dengan Google Static Maps. */
export const dunia = ([a, b]: LL, z: number): [number, number] => { const n = 256 * 2 ** z, s = Math.min(.9999, Math.max(-.9999, Math.sin(a * Math.PI / 180))); return [(b + 180) / 360 * n, (.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n] }
export const dariDunia = ([x, y]: [number, number], z: number): LL => { const n = 256 * 2 ** z; return [Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) * 180 / Math.PI, x / n * 360 - 180] }
/** Pusat dan zum supaya semua titik muat dalam gambar. */
export function muatkan(t: LL[], maks = 16): { pusat: LL; zum: number } {
  const d = t.map(p => dunia(p, 0)), X = d.map(p => p[0]), Y = d.map(p => p[1]), min = (a: number[]) => a.reduce((x, y) => Math.min(x, y)), mak = (a: number[]) => a.reduce((x, y) => Math.max(x, y))
  const w = Math.max(mak(X) - min(X), mak(Y) - min(Y), 1e-9)
  return { pusat: dariDunia([(min(X) + mak(X)) / 2, (min(Y) + mak(Y)) / 2], 0), zum: Math.max(3, Math.min(maks, Math.floor(Math.log2((SAIZ - 90) / w)))) }
}
/** Jarak piksel terdekat dari p ke garis, dan kedudukannya di sepanjang garis. */
export function dekat(p: [number, number], g: [number, number][]): { jarak: number; di: number } {
  let o = { jarak: Infinity, di: 0 }
  for (let i = 0; i < g.length - 1; i++) {
    const [a, b] = [g[i], g[i + 1]], dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0
    const j = Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); if (j < o.jarak) o = { jarak: j, di: i + t }
  }
  return o
}
/** Masukkan titik "lalu sini" pada turutan yang betul antara hentian dan titik lain di sepanjang laluan semasa. */
export function sisipLalu(p: LL, garis: LL[], hentian: LL[], lalu: Lalu[]): Lalu[] {
  const g = garis.map(x => dunia(x, 12)), di = (x: LL) => dekat(dunia(x, 12), g).di, d = di(p)
  const pada = hentian.filter(h => di(h) < d).length
  const n = lalu.findIndex(l => l.pada > pada || l.pada === pada && di([l.lat, l.lng]) > d), baru = { pada, lat: +p[0].toFixed(6), lng: +p[1].toFixed(6) }
  return n < 0 ? [...lalu, baru] : [...lalu.slice(0, n), baru, ...lalu.slice(n)]
}
export const teksLL = ([a, b]: LL) => a.toFixed(6) + ',' + b.toFixed(6)
export function bacaLL(s = ''): LL | null { const m = /^\s*(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)\s*$/.exec(s); return m && Math.abs(+m[1]) <= 85 && Math.abs(+m[2]) <= 180 ? [+m[1], +m[2]] : null }
