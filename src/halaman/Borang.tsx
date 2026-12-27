import { guna } from '../konteks'
import type { Borang as B, Tuntutan } from '../lib/model'
import { jumlah } from '../lib/model'
import { keKadar, keSen, rm, teksKadar, teksSen } from '../lib/wang'
import { tandaSah } from '../lib/tanda'
import { GambarTanda } from './Tandatangan'
import { Ikon, Medan, MedanNombor } from '../ui'
import kereta from '../aset/kereta.png'

export function Borang() {
  const { t, ubah, bantu, pergi, tetapan } = guna(), garaj = tetapan.garaj.filter(k => k.plat.trim()), J = jumlah(t)
  const m = (k: keyof B, label: string, x: Partial<Parameters<typeof Medan>[0]> = {}) => <Medan label={label} nilai={t.borang[k]} tukar={s => ubah(t => { if (k === 'tarikh') tukarTarikh(t, s); else t.borang[k] = s })} {...x} />
  const v = (k: 'jenis' | 'plat' | 'model', label: string) => <Medan label={label} nilai={t.kenderaan[k]} tukar={s => ubah(t => { t.kenderaan[k] = k === 'plat' ? s.toUpperCase() : s })} />
  return <>
    <div className="kepala"><h1>Borang tuntutan</h1><button className="btn biru" onClick={() => bantu('isi')}><Ikon n="bintang" z={1} />Isi dengan AI</button></div>
    <section className="kad"><h2>Travel Expenses</h2><div className="grid">{m('nama', 'Nama', { auto: 'name' })}{m('idPekerja', 'ID pekerja')}{m('emel', 'E-mel', { jenis: 'email' })}{m('jabatan', 'Jabatan')}{m('tarikh', 'Tarikh perjalanan', { jenis: 'date' })}{m('pelulus', 'Pelulus (Approved by)')}{m('tujuan', 'Tujuan (Purpose)', { banyak: true, lebar: true })}</div></section>
    <section className="kad"><h2><img className="px" src={kereta} width={64} height={33} alt="" />Kenderaan</h2>{garaj.length > 0 && <div className="cip" role="group" aria-label="Pilih kenderaan">{garaj.map((k, i) => <button key={i} aria-pressed={k.plat === t.kenderaan.plat} onClick={() => ubah(t => { t.kenderaan = { ...k } })}>{k.plat}{k.model && ` (${k.model})`}</button>)}</div>}<div className="grid">{v('jenis', 'Jenis')}{v('plat', 'No. pendaftaran')}{v('model', 'Model')}<MedanNombor label="Kadar per km" awal="RM" nilai={t.kadar} format={teksKadar} urai={keKadar} tukar={n => ubah(t => { t.kadar = n })} /></div><p className="lembut">Kadar ini untuk tuntutan ini sahaja. Sahkan dengan accountant kalau kadar syarikat berubah.</p></section>
    <details className="kad"><summary>Masa perjalanan (pilihan)</summary><div className="grid">{m('tripHours', 'Trip hours')}{m('tripDates', 'Dates')}{m('hours', 'Hours')}{m('howSpent', 'How spent')}</div></details>
    <section className="kad"><h2>Bayaran dan tandatangan</h2><div className="grid"><MedanNombor label="Dibayar syarikat (Cash From Director)" awal="RM" nilai={t.bayaranSyarikat} format={teksSen} urai={keSen} tukar={n => ubah(t => { t.bayaranSyarikat = n })} />{m('tarikhTandatangan', 'Tarikh tandatangan', { jenis: 'date' })}</div>
      {tandaSah(tetapan.tandatangan) ? <><label className="tanda"><input type="checkbox" checked={!t.tanpaTanda} onChange={e => ubah(t => { if (e.target.checked) delete t.tanpaTanda; else t.tanpaTanda = true })} />Letak tandatangan saya dalam borang</label>{!t.tanpaTanda && <><GambarTanda s={tetapan.tandatangan} /><p className="lembut">Kalau tarikh tandatangan kosong, tarikh anda jana PDF akhir akan diguna.</p></>}</> : <p className="lembut">Belum ada tandatangan. <a href="#/tetapan">Lukis dalam Profil saya</a>, atau tandatangan dengan pen selepas cetak.</p>}
      <dl className="jumlah"><div><dt>Subtotal</dt><dd>{rm(J.subtotal)}</dd></div><div><dt>Dibayar syarikat</dt><dd>{rm(t.bayaranSyarikat)}</dd></div><div className="akhir"><dt>Jumlah bersih</dt><dd>{rm(J.bersih)}</dd></div></dl></section>
    <button className="btn kuning besar" onClick={() => pergi('laluan')}>Teruskan ke laluan</button>
  </>
}
/** Tarikh item yang sama dengan tarikh lama ikut bertukar, kecuali yang ada bukti sendiri. */
function tukarTarikh(t: Tuntutan, s: string) {
  const lama = t.borang.tarikh; t.borang.tarikh = s
  if (s) for (const l of t.laluan) if (l.tarikh === lama) l.tarikh = s
}
