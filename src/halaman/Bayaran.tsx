import { useEffect, useState } from 'react'
import { BadgeCheck, FileText, ImageUp, Trash2 } from 'lucide-react'
import { guna } from '../konteks'
import { keBlob, keKanvas } from '../lib/imej'
import { jumlah, type Bayaran, type Ringkas, type Tuntutan } from '../lib/model'
import { cantik, hariIni } from '../lib/tarikh'
import { keSen, rm, teksSen } from '../lib/wang'
import { Dialog, Medan, MedanNombor, PilihFail } from '../ui'

/** Rekod bayaran daripada accountant. Berasingan daripada borang, jadi tak masuk ke PDF claim. */
export function BayaranDialog({ r, tutup }: { r: Ringkas; tutup: () => void }) {
  const { t: kini, stor, bayar, mesej, tanya } = guna(), [t, setT] = useState<Tuntutan | null>(null), [b, setB] = useState<Bayaran>({ tarikh: hariIni(), sen: r.jumlah, rujukan: '', resit: [] }), [baru, setBaru] = useState<{ b: Blob; url: string; nama: string }[]>([]), [arkib, setArkib] = useState(true), [sibuk, setSibuk] = useState(false), [ralat, setRalat] = useState('')
  useEffect(() => { let hidup = true; (r.id === kini.id ? Promise.resolve(kini) : stor.baca(r.id)).then(x => { if (!hidup) return; setT(x); if (x.bayaran) { setB(x.bayaran); setArkib(x.arkib) } else setB(b => ({ ...b, sen: jumlah(x).bersih })) }, e => hidup && setRalat(e.message)); return () => { hidup = false } }, [r.id])
  const tambah = async (f: File[]) => {
    setRalat('')
    for (const x of f) try {
      const pdf = x.type === 'application/pdf' || /\.pdf$/i.test(x.name)
      if (pdf && x.size > 25 * 1024 * 1024) throw new Error('PDF terlalu besar (had 25 MB).')
      const c = pdf ? new Blob([await x.arrayBuffer()], { type: 'application/pdf' }) : await keBlob(await keKanvas(x), 'image/jpeg', .85)
      setBaru(a => [...a, { b: c, url: URL.createObjectURL(c), nama: x.name }])
    } catch (e: any) { setRalat(e.message) }
  }
  const hantar = async (x: Bayaran | null) => {
    setSibuk(true); setRalat('')
    try { await bayar(r.id, x, x ? baru.map(y => y.b) : [], x ? arkib : false); baru.forEach(y => URL.revokeObjectURL(y.url)); mesej(!x ? 'Rekod bayaran dibuang. Claim kembali aktif.' : arkib ? 'Bayaran direkod dan claim masuk arkib.' : 'Bayaran direkod.'); tutup() } catch (e: any) { setRalat(e.message); setSibuk(false) }
  }
  const bersih = t ? jumlah(t).bersih : r.jumlah
  return <Dialog tajuk="Bayaran claim" tutup={tutup}><div className="isi">
    <p><b>{cantik(r.tarikh)}</b>, {r.tujuan || 'tanpa tujuan'}. Jumlah claim <b>{rm(bersih)}</b>.</p>
    {!t ? <p role="status">{ralat || 'Memuatkan…'}</p> : <>
      <div className="grid"><Medan label="Tarikh bayaran" jenis="date" nilai={b.tarikh} tukar={s => setB({ ...b, tarikh: s })} /><MedanNombor label="Jumlah diterima" awal="RM" nilai={b.sen} format={teksSen} urai={keSen} tukar={n => setB(b => ({ ...b, sen: n }))} /><Medan label="No. rujukan (pilihan)" nilai={b.rujukan} tukar={s => setB({ ...b, rujukan: s })} /></div>
      {b.sen !== bersih && b.sen > 0 && <p className="belon coral">Diterima {rm(Math.abs(b.sen - bersih))} {b.sen < bersih ? 'kurang' : 'lebih'} daripada jumlah claim.</p>}
      {(b.resit.length > 0 || baru.length > 0) && <ul className="resit-bayaran">{b.resit.map((f, i) => <li key={f}><FailBayaran id={r.id} fail={f} n={i + 1} /><button className="bulat" aria-label={`Buang resit bayaran ${i + 1}`} onClick={() => setB({ ...b, resit: b.resit.filter(x => x !== f) })}><Trash2 /></button></li>)}
        {baru.map((x, i) => <li key={x.url}><PaparBayaran url={x.url} pdf={x.b.type === 'application/pdf'} nama={x.nama} /><button className="bulat" aria-label={'Buang ' + x.nama} onClick={() => { URL.revokeObjectURL(x.url); setBaru(baru.filter((_, n) => n !== i)) }}><Trash2 /></button></li>)}</ul>}
      <PilihFail terima="image/*,application/pdf" banyak pilih={tambah} kelas="btn biru" anak={<><ImageUp />Upload resit bayaran (gambar atau PDF)</>} />
      <label className="tanda"><input type="checkbox" checked={arkib} onChange={e => setArkib(e.target.checked)} />Pindahkan claim ini ke arkib</label>
      {ralat && <p className="teks-ralat" role="alert">{ralat}</p>}
      <button className="btn kuning besar" disabled={sibuk || !b.tarikh || !b.sen} onClick={() => hantar(b)}><BadgeCheck />{sibuk ? 'Menyimpan…' : t.bayaran ? 'Simpan perubahan' : 'Tanda sebagai dibayar'}</button>
      {t.bayaran && <button className="pautan" disabled={sibuk} onClick={async () => { if (await tanya('Buang rekod bayaran?', 'Resit bayaran akan dibuang dan claim ini kembali sebagai belum dibayar.', 'Buang')) await hantar(null) }}>Buang rekod bayaran</button>}</>}
  </div></Dialog>
}
function FailBayaran({ id, fail, n }: { id: string; fail: string; n: number }) {
  const { stor } = guna(), [x, setX] = useState<{ url: string; pdf: boolean } | null>(null), [ralat, setRalat] = useState(false)
  useEffect(() => { let hidup = true, u = ''; stor.failBaca(id, fail).then(b => { if (hidup) setX({ url: u = URL.createObjectURL(b), pdf: b.type === 'application/pdf' }) }, () => hidup && setRalat(true)); return () => { hidup = false; if (u) URL.revokeObjectURL(u) } }, [id, fail])
  return ralat ? <span>Resit {n} tak dapat dimuat</span> : x ? <PaparBayaran {...x} nama={`Resit bayaran ${n}`} /> : <span>Memuatkan resit…</span>
}
const PaparBayaran = ({ url, pdf, nama }: { url: string; pdf: boolean; nama: string }) => <a href={url} target="_blank" rel="noopener">{pdf ? <FileText size={40} /> : <img src={url} alt="" />}<span>{nama}</span></a>
