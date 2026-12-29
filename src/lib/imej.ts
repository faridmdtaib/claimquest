import { kesanBucu, latarRata } from './kesan'
export type Titik = { x: number; y: number } // 0..1
export type Kontras = 'asal' | 'jelas' | 'hitam putih'
export const penuh = (i = 0): Titik[] => [{ x: i, y: i }, { x: 1 - i, y: i }, { x: 1 - i, y: 1 - i }, { x: i, y: 1 - i }]

export const keBlob = (k: HTMLCanvasElement, jenis = 'image/jpeg', mutu = 0.84) => new Promise<Blob>((ok, x) => k.toBlob(b => b ? ok(b) : x(new Error('Gambar gagal diproses.')), jenis, mutu))
export async function keKanvas(b: Blob, maks = 2400): Promise<HTMLCanvasElement> {
  let g: ImageBitmap
  try { g = await createImageBitmap(b, { imageOrientation: 'from-image' }) } catch { throw new Error('Format gambar tidak disokong. Guna JPG, PNG atau PDF.') }
  const s = Math.min(1, maks / Math.max(g.width, g.height)), k = document.createElement('canvas')
  k.width = Math.round(g.width * s); k.height = Math.round(g.height * s)
  const c = k.getContext('2d')!; c.fillStyle = '#fff'; c.fillRect(0, 0, k.width, k.height); c.drawImage(g, 0, 0, k.width, k.height); g.close()
  return k
}
/** Cari bucu kertas dalam gambar atau bingkai kamera. paksa: cuba juga pada gambar digital berlatar rata. */
export function cariBucu(g: HTMLCanvasElement | HTMLVideoElement, sisi = 480, banyak = 18, paksa = true): Titik[] | null {
  const W = g instanceof HTMLVideoElement ? g.videoWidth : g.width, H = g instanceof HTMLVideoElement ? g.videoHeight : g.height; if (!W || !H) return null
  // Kecilkan berperingkat supaya tulisan kecil tak jadi hingar.
  let z = Math.min(1, sisi * 2 / Math.max(W, H)), a = document.createElement('canvas'); a.width = Math.round(W * z); a.height = Math.round(H * z); a.getContext('2d', { willReadFrequently: true })!.drawImage(g, 0, 0, a.width, a.height)
  z = Math.min(1, sisi / Math.max(a.width, a.height)); const k = document.createElement('canvas'), w = k.width = Math.round(a.width * z), h = k.height = Math.round(a.height * z), c = k.getContext('2d', { willReadFrequently: true })!; c.drawImage(a, 0, 0, w, h)
  const d = c.getImageData(0, 0, w, h).data; return !paksa && latarRata(d, w, h) ? null : kesanBucu(d, w, h, banyak)?.bucu ?? null
}
export function putar(k: HTMLCanvasElement): HTMLCanvasElement {
  const o = document.createElement('canvas'); o.width = k.height; o.height = k.width
  const c = o.getContext('2d')!; c.translate(o.width, 0); c.rotate(Math.PI / 2); c.drawImage(k, 0, 0); return o
}
/** Homografi segi empat unit (0,0)(1,0)(1,1)(0,1) -> empat bucu. */
export function homografi(p: Titik[]) {
  const [a, b, c, d] = p, sx = a.x - b.x + c.x - d.x, sy = a.y - b.y + c.y - d.y
  const x1 = b.x - c.x, x2 = d.x - c.x, y1 = b.y - c.y, y2 = d.y - c.y, det = x1 * y2 - x2 * y1
  const g = (sx * y2 - x2 * sy) / det, h = (x1 * sy - sx * y1) / det
  const m = [b.x - a.x + g * b.x, d.x - a.x + h * d.x, a.x, b.y - a.y + g * b.y, d.y - a.y + h * d.y, a.y, g, h]
  return (u: number, v: number): [number, number] => { const w = m[6] * u + m[7] * v + 1; return [(m[0] * u + m[1] * v + m[2]) / w, (m[3] * u + m[4] * v + m[5]) / w] }
}
export function proses(k: HTMLCanvasElement, bucu: Titik[], kontras: Kontras, maks = 2400): HTMLCanvasElement {
  const p = bucu.map(t => ({ x: t.x * k.width, y: t.y * k.height })), j = (a: Titik, b: Titik) => Math.hypot(a.x - b.x, a.y - b.y)
  let W = Math.max(j(p[0], p[1]), j(p[3], p[2])), H = Math.max(j(p[0], p[3]), j(p[1], p[2])); const s = Math.min(1, maks / Math.max(W, H)); W = Math.max(8, Math.round(W * s)); H = Math.max(8, Math.round(H * s))
  const S = k.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, k.width, k.height), o = document.createElement('canvas'); o.width = W; o.height = H
  const c = o.getContext('2d')!, D = c.createImageData(W, H), f = homografi(p), a = S.data, d = D.data, w = k.width
  for (let y = 0, q = 0; y < H; y++) for (let x = 0; x < W; x++, q += 4) {
    let [X, Y] = f((x + .5) / W, (y + .5) / H); X = Math.min(Math.max(X - .5, 0), w - 1.001); Y = Math.min(Math.max(Y - .5, 0), k.height - 1.001)
    const x0 = X | 0, y0 = Y | 0, fx = X - x0, fy = Y - y0, i = (y0 * w + x0) * 4, r = i + 4, b = i + w * 4, e = b + 4
    for (let n = 0; n < 3; n++) d[q + n] = (a[i + n] * (1 - fx) + a[r + n] * fx) * (1 - fy) + (a[b + n] * (1 - fx) + a[e + n] * fx) * fy
    d[q + 3] = 255
  }
  if (kontras !== 'asal') tingkat(d, kontras === 'hitam putih')
  c.putImageData(D, 0, 0); return o
}
/** Regang aras kelabu (persentil 2 hingga 80), jadi kertas putih dan tulisan gelap. */
function tingkat(d: Uint8ClampedArray, keras: boolean) {
  const h = new Uint32Array(256), n = d.length / 4
  for (let i = 0; i < d.length; i += 4) { const g = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8; d[i] = g; h[g]++ }
  let lo = 0, hi = 255, s = 0; for (let i = 0; i < 256; i++) { s += h[i]; if (s < n * .02) lo = i; if (s < n * (keras ? .5 : .8)) hi = i }
  if (keras) hi = Math.max(lo + 10, hi * .92)
  const r = 255 / Math.max(20, hi - lo)
  for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = (d[i] - lo) * r
}
/** Potong kad putih terbesar antara dua ketinggian (0..1), supaya nama jalan pada peta tak ikut dibaca. Tiada kad: potong kawasan itu sahaja. */
export function jalur(k: HTMLCanvasElement, dari: number, hingga: number, kiri: number, kanan: number): HTMLCanvasElement {
  const c = k.getContext('2d', { willReadFrequently: true })!, w = k.width, a = Math.round(k.height * dari), t = Math.round(k.height * hingga) - a, d = c.getImageData(0, a, w, t).data
  let mula = -1, lubang = 0, baik = [0, t], besar = 0
  for (let y = 0; y <= t; y++) {
    let n = 0, j = 0; if (y < t) for (let x = Math.round(w * .06); x < w * .94; x += 4) { const i = (y * w + x) * 4; j++; if (d[i] > 247 && d[i + 1] > 247 && d[i + 2] > 247) n++ }
    if (y < t && n > j * .55) { if (mula < 0) mula = y; lubang = 0 }
    else if (mula >= 0 && (++lubang > k.height * .006 || y === t)) { const h = y - lubang - mula; if (h > besar) { besar = h; baik = [mula, y - lubang + 1] } mula = -1; lubang = 0 }
  }
  if (besar < k.height * .03) baik = [0, t]
  const o = document.createElement('canvas'), x0 = Math.round(w * kiri); o.width = Math.round(w * kanan) - x0; o.height = Math.max(8, baik[1] - baik[0])
  const q = o.getContext('2d')!; q.fillStyle = '#fff'; q.fillRect(0, 0, o.width, o.height); q.drawImage(k, x0, a + baik[0], o.width, o.height, 0, 0, o.width, o.height); return o
}
