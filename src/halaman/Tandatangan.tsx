import { useRef, useState, type PointerEvent } from 'react'
import { Eraser } from 'lucide-react'
import { HAD_TANDA, LEBAR, TINGGI, laluanTanda, tambahGaris, tandaSah } from '../lib/tanda'

export const LukisanTanda = ({ s }: { s: string }) => <path d={laluanTanda(s)} fill="none" stroke="#0f1433" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
export const GambarTanda = ({ s }: { s: string }) => <svg className="tanda-kecil" viewBox={`0 0 ${LEBAR} ${TINGGI}`} role="img" aria-label="Tandatangan saya"><LukisanTanda s={s} /></svg>

/** Ruang melukis tandatangan dengan jari, pen atau tetikus. */
export function PadTanda({ nilai, tukar }: { nilai: string; tukar: (s: string) => void }) {
  const [g, setG] = useState<[number, number][]>([]), kini = useRef<[number, number][]>([]), jari = useRef<number | null>(null), [penuh, setPenuh] = useState(false), ada = tandaSah(nilai)
  const titik = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect(), had = (n: number, m: number) => Math.min(m, Math.max(0, Math.round(n)))
    const p: [number, number] = [had((e.clientX - r.left) / r.width * LEBAR, LEBAR), had((e.clientY - r.top) / r.height * TINGGI, TINGGI)], l = kini.current.at(-1)
    if (!l || Math.hypot(p[0] - l[0], p[1] - l[1]) >= 2) { kini.current = [...kini.current, p]; setG(kini.current) }
  }
  const tamat = (e: PointerEvent) => {
    if (jari.current !== e.pointerId) return
    jari.current = null; const p = kini.current; kini.current = []; setG([]); if (!p.length) return
    const s = tambahGaris(ada ? nilai : '', p); if (s.length > HAD_TANDA) setPenuh(true); else tukar(s)
  }
  return <div className="pad-tanda">
    <svg viewBox={`0 0 ${LEBAR} ${TINGGI}`} role="img" aria-label="Ruang tandatangan. Lukis dengan jari atau tetikus."
      onPointerDown={e => { if (jari.current !== null || e.button) return; e.preventDefault(); jari.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); titik(e) }}
      onPointerMove={e => { if (jari.current === e.pointerId) titik(e) }} onPointerUp={tamat} onPointerCancel={tamat}>
      <line x1={40} x2={LEBAR - 40} y1={220} y2={220} stroke="#b9b9c6" strokeWidth={2} strokeDasharray="8 8" />
      {!ada && !g.length && <text x={LEBAR / 2} y={140} textAnchor="middle" fontSize={28} fill="#6a6a80">Tandatangan di sini</text>}
      {ada && <LukisanTanda s={nilai} />}{g.length > 0 && <LukisanTanda s={g.map(p => p.join(',')).join(' ')} />}
    </svg>
    {penuh && <p className="teks-ralat" role="alert">Tandatangan terlalu panjang. Padam dan lukis lebih ringkas.</p>}
    <button className="btn" disabled={!ada} onClick={() => { tukar(''); setPenuh(false) }}><Eraser />Padam dan lukis semula</button>
  </div>
}
