import { iso } from './tarikh'
import { keSen } from './wang'
import type { Kotak } from './model'

export interface Sel { s: string; x: number; y: number; w: number; h: number } // y = garis dasar teks dari atas halaman
export interface Transaksi { tarikh: string; masa: string; status: string; jenis: string; ref: string; keterangan: string; sen: number; baki: number | null; muka: number; baris: string; tol: boolean }
export interface HasilMuka { tx: Transaksi[]; kotak: Kotak[] }

const TARIKH = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/
/** Kedudukan lajur diingat antara halaman, sebab halaman 2 mungkin tiada kepala jadual. */
export type Lajur = { status: number; jenis: number; ref: number; ket: number; butir: number; amaunKanan: number; bakiKanan: number }

export function bacaMuka(sel: Sel[], lebar: number, tinggi: number, muka: number, lama?: Lajur): HasilMuka & { lajur?: Lajur } {
  sel = sel.filter(c => c.s.trim()).map(c => ({ ...c, s: c.s.trim() }))
  const cari = (re: RegExp, y?: number) => sel.find(c => re.test(c.s) && (y === undefined || Math.abs(c.y - y) < 4))
  let lajur = lama, atas = 0
  const kepala = cari(/^Reference$/i)
  if (kepala) {
    const [st, jn, kt, bt, am, bk] = [/^Status$/i, /^Transaction Type$/i, /^Description$/i, /^Details$/i, /^Amount/i, /^Wallet Balance/i].map(r => cari(r, kepala.y))
    if (st && jn && kt && bt && am && bk) { lajur = { status: st.x, jenis: jn.x, ref: kepala.x, ket: kt.x, butir: bt.x, amaunKanan: am.x + am.w, bakiKanan: bk.x + bk.w }; atas = kepala.y + 2 }
  }
  const kotak: Kotak[] = [], tx: Transaksi[] = []
  const kot = (jenis: Kotak['jenis'], x: number, y: number, w: number, h: number, baris?: string) => kotak.push({ jenis, baris, x: x / lebar, y: y / tinggi, w: w / lebar, h: h / tinggi })
  const id = cari(/^Wallet ID/i)
  if (id) for (const c of sel) if (Math.abs(c.y - id.y) < 4 && /\d{6,}/.test(c.s)) kot('dompet', c.x - 2, c.y - c.h - 1, c.w + 4, c.h + 4)
  if (!lajur) return { tx, kotak }
  const L = lajur
  const mula = sel.filter(c => c.y > atas && TARIKH.test(c.s) && c.x < L.status - 5).sort((a, b) => a.y - b.y)
  // Sempadan bawah baris terakhir: nota kaki atau ruang kosong yang besar
  mula.forEach((m, i) => {
    const akhir = mula[i + 1]?.y ?? Infinity
    const baris = sel.filter(c => c.y > m.y - 4 && c.y < akhir - 4 && !/^\*/.test(c.s)).sort((a, b) => a.y - b.y || a.x - b.x)
    let bawah = m.y
    const punya = baris.filter(c => { if (c.y - bawah > 25) return false; bawah = Math.max(bawah, c.y); return true })
    const dalam = (a: number, b: number) => punya.filter(c => c.x >= a - 4 && c.x < b - 4).map(c => c.s)
    const wang = punya.filter(c => /^[-+]?\s*RM\s*[\d,.]+$/i.test(c.s))
    const dekat = (c: Sel) => Math.abs(c.x + c.w - L.amaunKanan) <= Math.abs(c.x + c.w - L.bakiKanan)
    const am = wang.find(dekat), bk = wang.find(c => !dekat(c))
    const sen = am ? keSen(am.s.replace(/[-+]/g, '')) : null
    const d = TARIKH.exec(m.s)!
    const tarikh = iso(+d[3], +d[2], +d[1])
    if (sen === null || !tarikh) return
    const bukanWang = (a: string[]) => a.filter(s => !/^[-+]?\s*RM/i.test(s))
    const ketAsal = dalam(L.ket, L.butir).join(' '), masa = jam(bukanWang(dalam(L.butir, 1e9)).join(' ')) || asingMasa(ketAsal).masa
    const jenis = dalam(L.jenis, L.ref).join(' '), keterangan = asingMasa(ketAsal).nama, st = dalam(L.status, L.jenis).join(' ')
    const ref = dalam(L.ref, L.ket).join('').replace(/\s/g, '')
    const kunci = `${muka}-${i}`
    tx.push({ tarikh, masa, status: st, jenis, ref, keterangan, sen, baki: bk ? keSen(bk.s.replace(/[-+]/g, '')) : null, muka, baris: kunci, tol: ialahTol(st, jenis, keterangan) })
    const x0 = Math.min(...punya.map(c => c.x)), x1 = Math.max(...punya.map(c => c.x + c.w))
    kot('tx', x0 - 3, m.y - m.h - 1, x1 - x0 + 6, bawah - m.y + m.h + 4, kunci)
    if (bk) kot('baki', bk.x - 3, bk.y - bk.h - 1, bk.w + 6, bk.h + 4)
  })
  return { tx, kotak, lajur }
}
function jam(s: string) { const j = /(\d{1,2}):(\d{2})\s*(AM|PM)?/i.exec(s); return j ? String((+j[1] % (j[3] ? 12 : 24)) + (/pm/i.test(j[3] ?? '') ? 12 : 0)).padStart(2, '0') + ':' + j[2] : '' }
/** Nama plaza yang panjang boleh bercantum dengan lajur Details: "PLUS - PLAZA PANJANG 28/12/2026 04:48 PM". */
export function asingMasa(s: string): { nama: string; masa: string } {
  const m = /^(.*\S)\s*\b\d{1,2}\/\d{1,2}\/\d{4}\s+(\d{1,2}:\d{2}(?:\s*[AP]M)?)\s*$/i.exec(s); return m ? { nama: m[1], masa: jam(m[2]) } : { nama: s, masa: '' }
}
export function ialahTol(status: string, jenis: string, ket: string) {
  return /^success/i.test(status) && /rfid|paydirect|toll|tol\b/i.test(jenis) && !/fuel|petrol|parking|parkir|reload|top.?up|refund/i.test(jenis + ' ' + ket)
}
