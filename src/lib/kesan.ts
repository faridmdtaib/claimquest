import type { Titik } from './imej'

/** Garis x*cos + y*sin = r. pos/neg: bilangan terkumpul piksel tepi ikut arah kecerunan sepanjang garis. */
interface Garis { c: number; s: number; r: number; tepi: boolean; pos?: Int32Array; neg?: Int32Array }
interface Peta { gx: Float32Array; gy: Float32Array; m: Float32Array; had: number }
export interface Kesanan { bucu: Titik[]; skor: number }

function kabur(a: Float32Array, w: number, h: number): Float32Array {
  const b = new Float32Array(a.length), o = new Float32Array(a.length)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; b[i] = (a[x ? i - 1 : i] + 2 * a[i] + a[x < w - 1 ? i + 1 : i]) / 4 }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; o[i] = (b[y ? i - w : i] + 2 * b[i] + b[y < h - 1 ? i + w : i]) / 4 }
  return o
}
/** Penutupan: tulisan gelap yang nipis hilang, tinggal kertas putih. */
function tutupTulisan(a: Float32Array, w: number, h: number, r: number): Float32Array {
  const K = 2 * r + 1, U = Math.max(w, h) + 2 * r, p = new Float32Array(U + K), q = new Float32Array(U + K), o = Float32Array.from(a)
  // Maksimum tingkap bergerak (van Herk): masa sama walau berapa besar tingkap. tanda -1 menjadikannya minimum.
  const baris = (mula: number, n: number, langkah: number, tanda: number) => {
    const N = n + 2 * r, B = Math.ceil(N / K) * K; let v = 0
    for (let i = 0; i < B; i++) { const x = i < r || i >= n + r ? -1e9 : o[mula + (i - r) * langkah] * tanda; v = i % K === 0 || x > v ? x : v; p[i] = v; q[i] = x }
    for (let i = B - 2; i >= 0; i--) if (i % K !== K - 1 && q[i + 1] > q[i]) q[i] = q[i + 1]
    for (let i = 0; i < n; i++) { const s = q[i], e = p[i + K - 1]; o[mula + i * langkah] = (s > e ? s : e) * tanda }
  }
  for (const t of [1, -1]) { for (let y = 0; y < h; y++) baris(y * w, w, 1, t); for (let x = 0; x < w; x++) baris(x, h, w, t) }
  return o
}
function cerun(a: Float32Array, w: number, h: number): Peta {
  a = kabur(kabur(a, w, h), w, h)
  const gx = new Float32Array(w * h), gy = new Float32Array(w * h), m = new Float32Array(w * h), H = new Uint32Array(256)
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x, p = a[i - w - 1], q = a[i - w + 1], r = a[i + w - 1], s = a[i + w + 1]
    const X = (q + s + 2 * a[i + 1] - p - r - 2 * a[i - 1]) / 8, Y = (r + s + 2 * a[i + w] - p - q - 2 * a[i - w]) / 8
    gx[i] = X; gy[i] = Y; m[i] = Math.hypot(X, Y); H[Math.min(255, m[i] * 8 | 0)]++
  }
  let n = 0, k = 255; while (k > 0 && (n += H[k]) < w * h * .14) k--
  return { gx, gy, m, had: Math.min(7, Math.max(1.6, k / 8)) }
}
const silang = (a: Garis, b: Garis): Titik | null => { const d = a.c * b.s - b.c * a.s; return Math.abs(d) < .3 ? null : { x: (a.r * b.s - b.r * a.s) / d, y: (b.r * a.c - a.r * b.c) / d } }
const beza = (a: Garis, b: Garis) => Math.acos(Math.min(1, Math.abs(a.c * b.c + a.s * b.s)))

function cariGaris(P: Peta, w: number, h: number, banyak: number): Garis[] {
  const N = 90, R = Math.ceil(Math.hypot(w, h)), L = R + 1, A = new Float32Array(N * L), C = [], S = []
  for (let t = 0; t < N; t++) { C.push(Math.cos(t * Math.PI / N)); S.push(Math.sin(t * Math.PI / N)) }
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x; if (P.m[i] < P.had) continue
    const t0 = Math.round(Math.atan2(P.gy[i], P.gx[i]) / Math.PI * N), b = Math.min(P.m[i] / P.had, 2)
    for (let d = -3; d <= 3; d++) { const t = ((t0 + d) % N + N) % N, r = Math.round((x * C[t] + y * S[t] + R) / 2); A[t * L + r] += b }
  }
  const o: Garis[] = []
  while (o.length < banyak) {
    let k = 0; for (let i = 1; i < A.length; i++) if (A[i] > A[k]) k = i
    if (A[k] < Math.min(w, h) * .15) break
    const t = k / L | 0, r = k % L; o.push({ c: C[t], s: S[t], r: r * 2 - R, tepi: false })
    for (let d = -4; d <= 4; d++) for (let e = -3; e <= 3; e++) { let T = t + d, q = r + e; if (T < 0 || T >= N) { T = (T + N) % N; q = R - q } if (q >= 0 && q < L) A[T * L + q] = 0 }
  }
  return o
}
/** Kira piksel tepi sepanjang garis, supaya sokongan mana-mana bahagian boleh dikira serta-merta. */
function timbang(g: Garis, P: Peta, w: number, h: number, R: number) {
  const pos = g.pos = new Int32Array(2 * R + 2), neg = g.neg = new Int32Array(2 * R + 2)
  for (let k = 0; k <= 2 * R; k++) {
    let v = 0
    for (let d = -2; d <= 2; d++) { const x = Math.round((g.r + d) * g.c - (k - R) * g.s), y = Math.round((g.r + d) * g.s + (k - R) * g.c); if (x < 1 || y < 1 || x >= w - 1 || y >= h - 1) continue; const i = y * w + x, q = P.gx[i] * g.c + P.gy[i] * g.s; if (Math.abs(q) > Math.abs(v)) v = q }
    pos[k + 1] = pos[k] + (v > P.had * .8 ? 1 : 0); neg[k + 1] = neg[k] + (v < -P.had * .8 ? 1 : 0)
  }
}
/** Sokongan 0..1 antara dua bucu. Tepi kertas ada satu arah kecerunan; tulisan ada dua arah dan saling membatalkan. */
function sokong(g: Garis, a: Titik, b: Titik, dalam: Titik, R: number): number {
  if (g.tepi) return .42
  let p = Math.round(b.y * g.c - b.x * g.s) + R, q = Math.round(a.y * g.c - a.x * g.s) + R; if (p > q) [p, q] = [q, p]
  p = Math.max(0, p); q = Math.min(2 * R, q); if (q - p < 8) return 0
  const u = g.pos![q] - g.pos![p], v = g.neg![q] - g.neg![p], arah = dalam.x * g.c + dalam.y * g.s > g.r ? u - v : v - u
  return Math.max(arah, -arah * .85) / (q - p)
}
/** Tepi kertas berhenti pada bucu. Kalau garis bersambung melepasi bucu, bucu itu cuma jalur cetakan atau corak meja. */
function lebih(g: Garis, a: Titik, b: Titik, w: number, h: number, R: number): number {
  if (g.tepi) return 0
  let p = b.y * g.c - b.x * g.s + R, q = a.y * g.c - a.x * g.s + R; if (p > q) [p, q] = [q, p]
  const n = Math.max(12, Math.min(w, h) * .13); let j = 0
  for (const [u, v] of [[p - n - 4, p - 4], [q + 4, q + n + 4]]) { const x = Math.max(0, Math.round(u)), y = Math.min(2 * R, Math.round(v)); if (y > x) j += Math.abs(g.pos![y] - g.pos![x] - g.neg![y] + g.neg![x]) / n }
  return j / 2
}
/** Rapatkan garis kepada tepi sebenar: titik kecerunan terkuat, kemudian garis lurus terbaik tanpa titik terpencil. */
function halus(g: Garis, a: Titik, b: Titik, P: Peta, w: number, h: number): Garis {
  if (g.tepi) return g
  const n = Math.round(Math.hypot(b.x - a.x, b.y - a.y)); let jum = 0; const V: [number, number, number][] = []
  const nilai = (x: number, y: number) => { const X = Math.round(x), Y = Math.round(y); return X < 1 || Y < 1 || X >= w - 1 || Y >= h - 1 ? 0 : P.gx[Y * w + X] * g.c + P.gy[Y * w + X] * g.s }
  for (let k = 0; k <= n; k++) jum += Math.sign(nilai(a.x + (b.x - a.x) * k / n, a.y + (b.y - a.y) * k / n))
  const tanda = jum < 0 ? -1 : 1
  for (let k = Math.round(n * .04); k <= n * .96; k++) {
    const x = a.x + (b.x - a.x) * k / n, y = a.y + (b.y - a.y) * k / n; let s = 0, j = 0
    for (let d = -5; d <= 5; d++) { const v = nilai(x + d * g.c, y + d * g.s) * tanda; if (v > P.had * .6) { s += v * v; j += d * v * v } }
    if (s) V.push([x + j / s * g.c, y + j / s * g.s, 0])
  }
  let G = g, U = V
  for (let p = 0; p < 4 && U.length > 12; p++) {
    let mx = 0, my = 0; for (const [x, y] of U) { mx += x; my += y } mx /= U.length; my /= U.length
    let xx = 0, yy = 0, xy = 0; for (const [x, y] of U) { xx += (x - mx) ** 2; yy += (y - my) ** 2; xy += (x - mx) * (y - my) }
    const t = .5 * Math.atan2(2 * xy, xx - yy); let c = -Math.sin(t), s = Math.cos(t); if (c * g.c + s * g.s < 0) { c = -c; s = -s }
    G = { c, s, r: mx * c + my * s, tepi: false }; if (beza(G, g) > .12) return g
    for (const v of V) v[2] = Math.abs(v[0] * c + v[1] * s - G.r); const e = [...V].sort((x, y) => x[2] - y[2]); U = e.slice(0, Math.max(13, Math.ceil(e.length * (.85 - p * .08))))
  }
  return G
}

/** Cari empat bucu kertas dalam gambar RGBA kecil (sisi panjang lebih kurang 300 hingga 480 piksel). null jika tak cukup yakin. */
export function kesanBucu(d: ArrayLike<number>, w: number, h: number, banyak = 18): Kesanan | null {
  if (w < 40 || h < 40) return null
  const Y = new Float32Array(w * h), W = new Float32Array(w * h), R = Math.ceil(Math.hypot(w, h))
  for (let i = 0, j = 0; j < Y.length; i += 4, j++) { const r = d[i], g = d[i + 1], b = d[i + 2]; Y[j] = r * .3 + g * .59 + b * .11; W[j] = 255 - (Math.max(r, g, b) - Math.min(r, g, b)) }
  const G: Garis[] = [], punca = new Map<Garis, Peta>()
  const r = Math.round(Math.max(w, h) * .0125)
  for (const a of [tutupTulisan(Y, w, h, r), tutupTulisan(W, w, h, r), Y]) { const P = cerun(a, w, h); for (const g of cariGaris(P, w, h, banyak)) { timbang(g, P, w, h, R); punca.set(g, P); G.push(g) } }
  G.push({ c: 1, s: 0, r: 0, tepi: true }, { c: 1, s: 0, r: w - 1, tepi: true }, { c: 0, s: 1, r: 0, tepi: true }, { c: 0, s: 1, r: h - 1, tepi: true })
  const n = G.length, tengah = { x: w / 2, y: h / 2 }, jauh = G.map(g => tengah.x * g.c + tengah.y * g.s - g.r), lx = w * .03, ly = h * .03
  // Titik silang semua pasangan garis dikira sekali; hanya yang jatuh dalam gambar disimpan.
  const X: (Titik | null)[] = [], lawan: boolean[] = []
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const a = G[i], b = G[j], z = beza(a, b), t = z < .85 ? null : silang(a, b), f = a.c * b.c + a.s * b.s < 0 ? -1 : 1
    X.push(t && t.x >= -lx && t.y >= -ly && t.x <= w + lx && t.y <= h + ly ? t : null); lawan.push(z <= .6 && Math.abs(jauh[i] - f * jauh[j]) > Math.min(w, h) * .16)
  }
  let baik: { p: Titik[]; g: Garis[]; skor: number } | null = null
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (lawan[i * n + j]) for (let k = i + 1; k < n; k++) if (X[i * n + k] && X[j * n + k]) for (let l = k + 1; l < n; l++) {
    if (!lawan[k * n + l] || !X[i * n + l] || !X[j * n + l]) continue
    const a = G[i], c = G[j], b = G[k], e = G[l]; if (+a.tepi + +b.tepi + +c.tepi + +e.tepi > 2) continue
    const p = [X[i * n + k], X[j * n + k], X[j * n + l], X[i * n + l]] as Titik[]
    let luas = 0, sah = true, arah = 0
    for (let k = 0; k < 4 && sah; k++) {
      const o = p[k], q = p[(k + 1) % 4], r = p[(k + 3) % 4], ux = q.x - o.x, uy = q.y - o.y, vx = r.x - o.x, vy = r.y - o.y, z = ux * vy - uy * vx, l = Math.hypot(ux, uy) * Math.hypot(vx, vy)
      luas += o.x * q.y - q.x * o.y; if (k && Math.sign(z) !== arah) sah = false; arah = Math.sign(z); if (Math.abs(z) < l * .78) sah = false
    }
    luas = Math.abs(luas) / 2 / (w * h); if (!sah || luas < .07 || luas > .985) continue
    const m = { x: (p[0].x + p[1].x + p[2].x + p[3].x) / 4, y: (p[0].y + p[1].y + p[2].y + p[3].y) / 4 }
    const s: number[] = []
    for (const [q, x] of [b, c, e, a].entries()) { const v = sokong(x, p[q], p[(q + 1) % 4], m, R); if (v < .36) break; s.push(v) }
    if (s.length < 4) continue; const min = Math.min(...s)
    const skor = (s[0] + s[1] + s[2] + s[3]) / 4 * .65 + min * .35 + .22 * Math.sqrt(luas) - .12 * (+a.tepi + +b.tepi + +c.tepi + +e.tepi) 
    if (baik && skor <= baik.skor) continue
    const akhir = skor - .22 * (lebih(b, p[0], p[1], w, h, R) + lebih(c, p[1], p[2], w, h, R) + lebih(e, p[2], p[3], w, h, R) + lebih(a, p[3], p[0], w, h, R))
    if (!baik || akhir > baik.skor) baik = { p, g: [b, c, e, a], skor: akhir }
  }
  if (!baik || baik.skor < .68) return null
  const { p, g } = baik, H = g.map((x, k) => { const P = punca.get(x); return P ? halus(x, p[k], p[(k + 1) % 4], P, w, h) : x })
  const q = p.map((t, k) => silang(H[(k + 3) % 4], H[k]) ?? t)
  return { bucu: susunBucu(q.map(t => ({ x: Math.min(1, Math.max(0, (t.x + .5) / w)), y: Math.min(1, Math.max(0, (t.y + .5) / h)) })), w, h), skor: baik.skor }
}
/** Susun ikut jam, mula dengan bucu paling hampir kiri atas. */
export function susunBucu(p: Titik[], w = 1, h = 1): Titik[] {
  const mx = p.reduce((s, t) => s + t.x, 0) / 4, my = p.reduce((s, t) => s + t.y, 0) / 4
  const a = [...p].sort((s, t) => Math.atan2((s.y - my) * h, (s.x - mx) * w) - Math.atan2((t.y - my) * h, (t.x - mx) * w))
  let k = 0; a.forEach((t, i) => { if (t.x * w + t.y * h < a[k].x * w + a[k].y * h) k = i }); return [...a.slice(k), ...a.slice(0, k)]
}
/** Bentuk boleh diluruskan: empat bucu cembung dan tak bertindih. */
export const bucuSah = (p: Titik[]) => p.every((o, k) => { const q = p[(k + 1) % 4], r = p[(k + 3) % 4]; return (q.x - o.x) * (r.y - o.y) - (q.y - o.y) * (r.x - o.x) > .0008 })
/** Screenshot atau resit digital: tepi gambar ialah satu warna rata, tanpa hingar kamera. */
export function latarRata(d: ArrayLike<number>, w: number, h: number): boolean {
  const H = new Map<number, number>(); let n = 0, maks = 0
  const kira = (x: number, y: number) => { const i = (y * w + x) * 4, k = (d[i] >> 1) << 14 | (d[i + 1] >> 1) << 7 | d[i + 2] >> 1, v = (H.get(k) ?? 0) + 1; H.set(k, v); n++; if (v > maks) maks = v }
  for (let x = 0; x < w; x++) { kira(x, 1); kira(x, h - 2) } for (let y = 0; y < h; y++) { kira(1, y); kira(w - 2, y) }
  return maks > n * .55
}
