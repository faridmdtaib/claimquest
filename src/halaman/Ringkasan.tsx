import { Camera, ChevronRight, FileInput, Plus, Share } from 'lucide-react'
import { guna } from '../konteks'
import { jumlah, profilLengkap, semak, status, type Halaman, type Laluan } from '../lib/model'
import { cantik } from '../lib/tarikh'
import { km, rm } from '../lib/wang'
import { Ikon } from '../ui'
import sepanduk from '../aset/sepanduk.png'
import robot from '../aset/robot.png'

/** Lakaran turutan tempat, bukan peta sebenar dan tak masuk ke PDF. */
function Lakaran({ laluan }: { laluan: Laluan[] }) {
  const n = [laluan[0].dari, ...laluan.map(l => l.ke)].slice(0, 6), L = 300, T = Math.max(200, n.length * 52), p = n.map((_, i) => [40 + (i % 2) * 34 + (i % 3) * 10, 26 + i * (T - 52) / Math.max(1, n.length - 1)])
  return <svg className="lakaran" viewBox={`0 0 ${L} ${T}`} role="img" aria-label={'Lakaran turutan: ' + n.join(', ')} preserveAspectRatio="xMidYMid slice">
    <rect width={L} height={T} fill="#cfeec0" />{[30, 95, 160, 225].map((y, i) => <path key={y} d={`M-5 ${y} Q80 ${y - 24 + i * 9} 160 ${y + 8} T310 ${y - 14}`} stroke="#fff" strokeWidth="6" fill="none" />)}<path d="M210 -5 Q190 90 240 140 T220 330" stroke="#9fd8f5" strokeWidth="12" fill="none" /><path d="M120 -5 Q150 120 110 330" stroke="#fff" strokeWidth="6" fill="none" />
    {[[250, 40], [180, 70], [270, 180], [150, 190]].map(([x, y]) => <g key={x} shapeRendering="crispEdges"><rect x={x} y={y} width="16" height="12" fill="#35a04a" /><rect x={x + 3} y={y - 4} width="10" height="5" fill="#6cc85a" /></g>)}
    <polyline points={p.map(q => q.join()).join(' ')} fill="none" stroke="#101630" strokeWidth="9" strokeLinejoin="round" /><polyline points={p.map(q => q.join()).join(' ')} fill="none" stroke="#1f6bff" strokeWidth="6" strokeLinejoin="round" />
    {p.map(([x, y], i) => { const s = n[i].length > 20 ? n[i].slice(0, 19) + '…' : n[i]; return <g key={i}><circle cx={x} cy={y} r="7" fill="#fff" stroke="#101630" strokeWidth="3" /><rect x={x + 14} y={y - 13} width={s.length * 7.4 + 14} height="26" rx="6" fill="#fff" stroke="#101630" strokeWidth="1.5" /><text x={x + 21} y={y + 5} fontSize="13" fontWeight="600" fill="#101630">{s}</text></g> })}
  </svg>
}
export function Ringkasan() {
  const { t, tetapan, baharu, imbas, pergi, bantu, daftar } = guna(), J = jumlah(t), S = status(t, tetapan), isu = semak(t, tetapan)
  const utama = isu.find(i => i.tahap === 'ralat') ?? isu.find(i => i.mesej.includes('Resit')) ?? isu[0]
  const kad: [string, number, string, Halaman, string][] = [['Mileage', J.mileage, 'meter', 'laluan', 'mint'], ['Tol', J.tol, 'tol', 'tol', 'biru'], ['Makan', J.makan, 'makan', 'resit', 'coral'], ['Parking', J.parking, 'parking', 'resit', 'mint'], ['Hotel', J.hotel, 'hotel', 'resit', 'biru']]
  return <>
    <div className="kepala"><h1>Tuntutan saya</h1><button className="btn kuning" onClick={() => baharu().catch(() => {})}><Plus />Tuntutan baru</button></div>
    {!profilLengkap(tetapan) && <div className="belon coral jemput"><span>Profil belum lengkap. Daftar diri, kenderaan, rumah dan pejabat sekali sahaja.</span><button className="btn kuning" onClick={daftar}>Daftar profil</button></div>}
    <section className="sepanduk"><img className="px" src={sepanduk} alt="" /><div><p><b>{cantik(t.borang.tarikh)}</b><span className={'pil s-' + S.replace(' ', '-').toLowerCase()}>{S}</span></p><strong>{rm(J.bersih)}</strong><p>{km(J.meter)} km <span aria-hidden="true">•</span> {t.laluan.length} laluan</p></div></section>
    <button className="btn kuning besar telefon" onClick={() => imbas({ kamera: true })}><Camera />Imbas resit</button>
    <div className="empat">{kad.map(([n, v, i, h, w]) => <a key={n} href={'#/' + h} className={'kad-kategori ' + w}><Ikon n={i} z={2} /><span>{n}<b>{rm(v)}</b></span><ChevronRight className="telefon" /></a>)}</div>
    <div className="dua">
      <section className="kad"><h2><Ikon n="peta" z={1.5} />Laluan perjalanan</h2>
        {t.laluan.length ? <div className="laluan-ringkas"><Lakaran laluan={t.laluan} /><ol>{t.laluan.map((l, i) => <li key={l.id}><a href="#/laluan"><i>{i + 1}</i><span>{l.dari || '?'} → {l.ke || '?'}</span><b>{km(l.meter)} km</b></a></li>)}</ol></div> : <p className="lembut">Belum ada laluan. <a href="#/laluan">Tambah laluan</a> atau minta Pembantu AI isikan.</p>}</section>
      <section className="kad pembantu"><h2><Ikon n="bintang" z={1.5} />Pembantu AI</h2><div className="robot"><img className="px" src={robot} width={108} height={124} alt="" /><div>
        <button className={'belon ' + (utama ? 'coral' : 'mint')} onClick={() => pergi(utama?.ke ?? 'eksport')}>{utama?.mesej ?? 'Semua lengkap. Sedia untuk dicetak.'}{isu.length > 1 && <small>+ {isu.length - 1} lagi perlu disemak</small>}</button>
        <button className="btn kuning" onClick={() => bantu('isi')}>Isi borang dengan AI</button>
        <button className="btn" onClick={() => imbas({ kamera: true })}><Camera />Imbas resit</button><button className="btn" onClick={() => pergi('tol')}><FileInput />Import PDF TNG</button></div></div></section>
    </div>
    <button className="btn navy besar" onClick={() => pergi('eksport')}><Share />Semak &amp; eksport</button>
  </>
}
