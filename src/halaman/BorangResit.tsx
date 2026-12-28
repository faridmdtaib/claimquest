import { Plus, Trash2 } from 'lucide-react'
import { JENIS_MAKAN, malam, senResit, type Resit } from '../lib/model'
import { keSen, rm, teksSen } from '../lib/wang'
import { Medan, MedanNombor, Pilih, Senarai } from '../ui'

export function BorangResit({ r, tukar }: { r: Resit; tukar: (f: (r: Resit) => void) => void }) {
  const beza = r.sen - senResit(r), hotel = r.kategori === 'hotel', n = malam(r)
  return <><div className="grid">
    <Pilih label="Kategori" nilai={r.kategori} pilihan={[['makan', 'Makan'], ['parking', 'Parking'], ['hotel', 'Hotel']]} tukar={v => tukar(r => { r.kategori = v; if (v !== 'makan') r.pecahan = [] })} />
    <Medan label={hotel ? 'Daftar masuk' : 'Tarikh'} jenis="date" nilai={r.tarikh} tukar={s => tukar(r => { r.tarikh = s })} />
    {hotel && <Medan label="Daftar keluar" jenis="date" nilai={r.keluar ?? ''} ralat={r.tarikh && r.keluar && !n ? 'Mesti selepas daftar masuk.' : undefined} tukar={s => tukar(r => { r.keluar = s })} />}
    <Medan label={r.kategori === 'makan' ? 'Kedai' : hotel ? 'Nama hotel' : 'Lokasi / pengendali'} nilai={r.kedai} tukar={s => tukar(r => { r.kedai = s })} />
    <MedanNombor label="Jumlah resit" awal="RM" nilai={r.sen} format={teksSen} urai={keSen} tukar={n => tukar(r => { if (r.pecahan.length === 1 && r.pecahan[0].sen === r.sen) r.pecahan[0].sen = n; r.sen = n })} />
    {r.kategori === 'makan' ? <Senarai label="Jenis makan" nilai={r.jenisMakan} pilihan={JENIS_MAKAN.map((j, i) => [j, ['Sarapan', 'Makan tengah hari', 'Minum petang', 'Makan malam', 'Lewat malam'][i]] as const)} tukar={s => tukar(r => { r.jenisMakan = s as Resit['jenisMakan'] })} /> : hotel ? <><Senarai label="Bilangan bilik" nilai={String(r.bilik ?? 1)} pilihan={Array.from({ length: Math.max(10, r.bilik ?? 1) }, (_, i) => [String(i + 1), String(i + 1)] as const)} tukar={s => tukar(r => { r.bilik = +s })} />{n > 0 && <div className="medan"><span className="label">Tempoh</span><output className="nilai">{n} malam ({n + 1}D{n}N)</output></div>}</> : <Medan label="Tempoh" contoh="1 day" nilai={r.tempoh} tukar={s => tukar(r => { r.tempoh = s })} />}
  </div>
    {r.kategori === 'makan' && <fieldset><legend>Peserta</legend>{r.pecahan.map((p, i) => <div className="peserta" key={i}><Medan label="Nama" nilai={p.nama} tukar={s => tukar(r => { r.pecahan[i].nama = s })} /><MedanNombor label="Bahagian" awal="RM" nilai={p.sen} format={teksSen} urai={keSen} tukar={n => tukar(r => { r.pecahan[i].sen = n })} /><button type="button" className="bulat" aria-label="Buang peserta" onClick={() => tukar(r => { r.pecahan.splice(i, 1) })}><Trash2 /></button></div>)}
      <div className="butang kiri"><button type="button" className="btn" onClick={() => tukar(r => { r.pecahan.push({ nama: '', sen: Math.max(0, r.sen - r.pecahan.reduce((a, p) => a + p.sen, 0)) }) })}><Plus />Tambah peserta</button>{r.pecahan.length > 1 && <button type="button" className="btn" onClick={() => tukar(r => { const n = r.pecahan.length, a = Math.floor(r.sen / n); r.pecahan.forEach((p, i) => { p.sen = a + (i < r.sen % n ? 1 : 0) }) })}>Bahagi sama rata</button>}</div>
      {!!r.pecahan.length && beza !== 0 && <p className={beza < 0 ? 'teks-ralat' : 'lembut'}>{beza < 0 ? `Pecahan lebih ${rm(-beza)} daripada jumlah resit.` : `${rm(beza)} daripada resit ini tak dituntut.`}</p>}</fieldset>}</>
}
