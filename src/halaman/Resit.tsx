import { useState } from 'react'
import { Camera, ChevronDown, FileCheck, ImagePlus, Plus, Trash2 } from 'lucide-react'
import { guna } from '../konteks'
import { failResit, idBaru, jumlah, senResit, susunHotel, susunMakan, teksInap, type Resit } from '../lib/model'
import { dmy } from '../lib/tarikh'
import { rm } from '../lib/wang'
import { Dialog, Gambar, Kosong } from '../ui'
import { BorangResit } from './BorangResit'
import { EInvois, PilEInvois } from './EInvois'

export function ResitHal() {
  const { t, ubah, imbas } = guna(), [buka, setBuka] = useState(''), J = jumlah(t)
  const baharu = () => { const id = idBaru(); ubah(t => { t.resit.push({ id, kategori: 'parking', tarikh: t.borang.tarikh, kedai: '', jenisMakan: 'Lunch', tempoh: '', sen: 0, pecahan: [], muka: [] }) }); setBuka(id) }
  const kumpulan = (n: string, a: Resit[], sen: number) => <section><p className="jalur-jumlah"><span>{n}</span><b>{rm(sen)}</b></p>{a.length ? a.map(r => <KadResit key={r.id} r={r} buka={buka === r.id} togol={() => setBuka(buka === r.id ? '' : r.id)} />) : <p className="lembut">Belum ada resit {n.toLowerCase()}.</p>}</section>
  return <>
    <div className="kepala"><h1>Resit</h1><span className="butang"><button className="btn kuning" onClick={() => imbas({ kamera: true })}><Camera />Imbas</button><button className="btn" onClick={() => imbas()}><ImagePlus />Gambar / PDF</button></span></div>
    {t.resit.length ? <>{kumpulan('Makan', susunMakan(t.resit), J.makan)}{kumpulan('Parking', t.resit.filter(r => r.kategori === 'parking'), J.parking)}{kumpulan('Hotel', susunHotel(t.resit), J.hotel)}</> : <Kosong n="resit" tajuk="Belum ada resit"><p>Imbas dengan kamera, atau pilih gambar dan PDF. Resit hotel dari Agoda atau Booking.com pun boleh. Setiap halaman PDF boleh jadi satu resit.</p></Kosong>}
    <button className="btn" onClick={baharu}><Plus />Tambah tanpa resit</button>
  </>
}
function KadResit({ r, buka, togol }: { r: Resit; buka: boolean; togol: () => void }) {
  const { ubah, imbas, tanya, buangFail } = guna(), [lihat, setLihat] = useState(-1), [einv, setEinv] = useState(false)
  const tukar = (f: (r: Resit) => void) => ubah(t => { const x = t.resit.find(x => x.id === r.id); if (x) f(x) })
  return <article className="kad resit"><button className="resit-kepala" aria-expanded={buka} onClick={togol}><span className="lakaran-resit">{r.muka[0] ? <Gambar fail={r.muka[0].fail} alt="" /> : '?'}</span><span><b>{r.kedai || 'Tanpa nama'}</b><small>{dmy(r.tarikh)}{r.kategori === 'makan' ? `, ${r.jenisMakan}` : r.kategori === 'hotel' ? teksInap(r) : r.tempoh && `, ${r.tempoh}`}{r.pecahan.some(p => p.nama) && ` (${r.pecahan.map(p => p.nama).join(', ')})`}</small>{!r.muka.length && <span className="pil s-perlu-semakan">Tiada bukti</span>}<PilEInvois r={r} /></span><b className="wang">{rm(senResit(r))}</b><ChevronDown className="anak" /></button>
    {buka && <div className="isi-resit"><BorangResit r={r} tukar={tukar} />
      <div className="muka">{r.muka.map((m, i) => <div key={m.fail}><button aria-label={`Besarkan muka ${i + 1}`} onClick={() => setLihat(i)}><Gambar fail={m.fail} alt={`Resit muka ${i + 1}`} /></button><span>{i > 0 && <button className="pautan" onClick={() => tukar(r => { [r.muka[i - 1], r.muka[i]] = [r.muka[i], r.muka[i - 1]] })}>Awalkan</button>}<button className="pautan" onClick={async () => { if (await tanya('Buang gambar ini?', 'Baris tuntutan kekal, gambar resit sahaja dibuang.', 'Buang')) { tukar(r => { r.muka.splice(i, 1) }); buangFail([m.fail, ...(m.asal ? [m.asal] : [])]) } }}>Buang</button></span></div>)}</div>
      <div className="butang kiri"><button className="btn biru" onClick={() => setEinv(true)}><FileCheck />E-invoice</button><button className="btn" onClick={() => imbas({ resit: r.id, kamera: true })}><Camera />{r.muka.length ? 'Tambah muka' : 'Imbas bukti'}</button><button className="btn" onClick={() => imbas({ resit: r.id })}><ImagePlus />Pilih fail</button><button className="btn" onClick={async () => { if (await tanya('Padam resit?', `${r.kedai || 'Resit'} ${rm(senResit(r))} dan gambarnya akan dibuang.`, 'Padam')) { ubah(t => { t.resit = t.resit.filter(x => x.id !== r.id) }); buangFail(failResit(r)) } }}><Trash2 />Padam</button></div></div>}
    {einv && <EInvois r={r} tutup={() => setEinv(false)} />}
    {lihat >= 0 && r.muka[lihat] && <Dialog tajuk={r.kedai || 'Resit'} tutup={() => setLihat(-1)} penuh><div className="isi"><Gambar fail={r.muka[lihat].fail} alt="Resit" kelas="besar" /></div></Dialog>}
  </article>
}
