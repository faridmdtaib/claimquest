import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { guna } from './konteks'
import kereta from './aset/kereta.png'

const ikonFail = import.meta.glob<string>('./aset/i-*.png', { eager: true, import: 'default' })
export const Ikon = ({ n, z = 2 }: { n: string; z?: number }) => <img className="px" src={ikonFail[`./aset/i-${n}.png`]} width={26 * z} height={26 * z} alt="" />
export const Logo = ({ kecil }: { kecil?: boolean }) => <span className={'logo' + (kecil ? ' kecil' : '')} role="img" aria-label="ClaimQuest"><img className="px" src={kereta} alt="" /><b aria-hidden="true"><i>Claim</i><u>Quest</u></b></span>

/** Medan teks yang simpan taipan sendiri dan hantar nilai yang sah sahaja. */
export function Medan({ label, nilai, tukar, jenis = 'text', mod, banyak, ralat, contoh, awal, lebar, senarai, auto }: {
  label: string; nilai: string; tukar: (s: string) => void; jenis?: string; mod?: 'decimal' | 'email'; banyak?: boolean; ralat?: string; contoh?: string; awal?: string; lebar?: boolean; senarai?: string[]; auto?: string
}) {
  const id = useId()
  return <div className={'medan' + (lebar ? ' lebar' : '')}>
    <label htmlFor={id}>{label}</label>
    <div className={'input' + (ralat ? ' salah' : '')}>{awal && <span>{awal}</span>}
      {banyak ? <textarea id={id} rows={2} value={nilai} placeholder={contoh} onChange={e => tukar(e.target.value)} />
        : <input id={id} type={jenis} inputMode={mod} value={nilai} placeholder={contoh} autoComplete={auto ?? 'off'} list={senarai ? id + 's' : undefined} aria-invalid={!!ralat} aria-describedby={ralat ? id + 'r' : undefined} onChange={e => tukar(e.target.value)} />}
      {senarai && <datalist id={id + 's'}>{senarai.map(s => <option key={s} value={s} />)}</datalist>}
    </div>{ralat && <small id={id + 'r'} className="teks-ralat">{ralat}</small>}
  </div>
}
export function MedanNombor({ label, nilai, format, urai, tukar, awal, lebar }: { label: string; nilai: number; format: (n: number) => string; urai: (s: string) => number | null; tukar: (n: number) => void; awal?: string; lebar?: boolean }) {
  const [s, setS] = useState(format(nilai)), akhir = useRef(nilai)
  useEffect(() => { if (nilai !== akhir.current) { akhir.current = nilai; setS(format(nilai)) } }, [nilai])
  const salah = s.trim() !== '' && urai(s) === null
  return <Medan label={label} mod="decimal" awal={awal} lebar={lebar} nilai={s} ralat={salah ? 'Nombor tidak sah.' : undefined} tukar={x => { setS(x); const n = x.trim() ? urai(x) : 0; if (n !== null) { akhir.current = n; tukar(n) } }} />
}
export const Pilih = <T extends string>({ label, nilai, pilihan, tukar }: { label: string; nilai: T; pilihan: readonly (readonly [T, string])[]; tukar: (s: T) => void }) =>
  <div className="medan"><span className="label" id={label}>{label}</span><div className="pilih" role="radiogroup" aria-labelledby={label}>{pilihan.map(([v, n]) => <button type="button" key={v} role="radio" aria-checked={v === nilai} onClick={() => tukar(v)}>{n}</button>)}</div></div>
export const Senarai = ({ label, nilai, pilihan, tukar }: { label: string; nilai: string; pilihan: readonly (readonly [string, string])[]; tukar: (s: string) => void }) => {
  const id = useId(); return <div className="medan"><label htmlFor={id}>{label}</label><div className="input"><select id={id} value={nilai} onChange={e => tukar(e.target.value)}>{pilihan.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></div></div>
}
export function Dialog({ tajuk, tutup, children, penuh }: { tajuk: string; tutup: () => void; children: ReactNode; penuh?: boolean }) {
  const r = useRef<HTMLDialogElement>(null), id = useId()
  useEffect(() => { const d = r.current!; if (!d.open) d.showModal(); return () => d.close() }, [])
  return <dialog ref={r} className={penuh ? 'penuh' : ''} aria-labelledby={id} onCancel={e => { e.preventDefault(); tutup() }}><header><h2 id={id}>{tajuk}</h2><button type="button" className="bulat" aria-label="Tutup" onClick={tutup}><X /></button></header>{children}</dialog>
}
export function PilihFail({ anak, terima, banyak, pilih, kelas = 'btn' }: { anak: ReactNode; terima: string; banyak?: boolean; pilih: (f: File[]) => void; kelas?: string }) {
  return <label className={kelas}><input type="file" className="sr" accept={terima} multiple={banyak} onChange={e => { const f = [...e.target.files!]; e.target.value = ''; if (f.length) pilih(f) }} />{anak}</label>
}
export function Gambar({ fail, alt, kelas }: { fail: string; alt: string; kelas?: string }) {
  const { ambil } = guna(), [u, setU] = useState(''), [x, setX] = useState(false)
  useEffect(() => { let hidup = true, url = ''; setX(false); ambil(fail).then(b => { if (hidup) setU(url = URL.createObjectURL(b)) }, () => hidup && setX(true)); return () => { hidup = false; if (url) URL.revokeObjectURL(url) } }, [fail])
  return x ? <span className="gambar-gagal">Gambar tak dapat dimuat</span> : u ? <img src={u} alt={alt} className={kelas} /> : <span className="rangka" />
}
export const Kosong = ({ n, tajuk, children }: { n: string; tajuk: string; children?: ReactNode }) => <div className="kosong"><Ikon n={n} z={3} /><h3>{tajuk}</h3>{children}</div>
