import { useState } from 'react'
import { Building2, Car, Home, MapPin, Plus, Save, Search, Trash2 } from 'lucide-react'
import { guna } from '../konteks'
import { type JenisLokasi, type Lokasi, type Tetapan } from '../lib/model'
import { keKadar, teksKadar } from '../lib/wang'
import { Medan, MedanNombor } from '../ui'
import { CariTempat } from './Peta'
import { ProfilEInvois } from './EInvois'
import { PadTanda } from './Tandatangan'
import kereta from '../aset/kereta.png'

type Ubah = (f: (x: Tetapan) => void) => void
interface Bahagian { s: Tetapan; U: Ubah }
function gunaSunting() {
  const { tetapan, simpanTetapan } = guna(), [s, setS] = useState(() => structuredClone(tetapan)), [sibuk, setSibuk] = useState(false)
  const U: Ubah = f => setS(a => { const x = structuredClone(a); f(x); return x })
  const simpan = async () => {
    setSibuk(true)
    try {
      const x: Tetapan = { ...s, garaj: s.garaj.filter(k => k.plat.trim() || k.model.trim()), lokasi: s.lokasi.filter(l => l.nama.trim()), laluanBiasa: tetapan.laluanBiasa.filter(l => s.laluanBiasa.some(y => y.id === l.id)) }
      if (x.garaj.length) x.kenderaan = { ...x.garaj[0] }
      await simpanTetapan(x); setS(x.garaj.length ? x : { ...x, garaj: s.garaj }); return true
    } catch { return false } finally { setSibuk(false) }
  }
  return { s, U, simpan, sibuk }
}

const Diri = ({ s, U }: Bahagian) => <div className="grid"><Medan label="Nama" nilai={s.nama} tukar={v => U(x => { x.nama = v })} auto="name" /><Medan label="ID pekerja" nilai={s.idPekerja} tukar={v => U(x => { x.idPekerja = v })} /><Medan label="E-mel" jenis="email" nilai={s.emel} tukar={v => U(x => { x.emel = v })} /><Medan label="Jabatan" nilai={s.jabatan} tukar={v => U(x => { x.jabatan = v })} /><Medan label="Pelulus" nilai={s.pelulus} tukar={v => U(x => { x.pelulus = v })} /></div>

const Tanda = ({ s, U }: Bahagian) => <PadTanda nilai={s.tandatangan ?? ''} tukar={v => U(x => { x.tandatangan = v })} />

function Garaj({ s, U }: Bahagian) {
  return <>{s.garaj.map((k, i) => <div className="kenderaan" key={i}><div className="baris-tajuk"><h3><Car />{k.plat || `Kenderaan ${i + 1}`}</h3><span className="butang">{i === 0 ? <span className="pil s-sedia">Utama</span> : <button className="btn" onClick={() => U(x => { x.garaj.unshift(...x.garaj.splice(i, 1)) })}>Jadikan utama</button>}<button className="bulat" aria-label={'Buang kenderaan ' + (k.plat || i + 1)} onClick={() => U(x => { x.garaj.splice(i, 1) })}><Trash2 /></button></span></div>
    <div className="grid"><Medan label="No. pendaftaran" nilai={k.plat} contoh="ABC1234" tukar={v => U(x => { x.garaj[i].plat = v.toUpperCase() })} /><Medan label="Model" nilai={k.model} contoh="PERODUA MYVI" tukar={v => U(x => { x.garaj[i].model = v })} /><Medan label="Jenis" nilai={k.jenis} tukar={v => U(x => { x.garaj[i].jenis = v })} /></div></div>)}
    <button className="btn" onClick={() => U(x => { x.garaj.push({ jenis: 'Own Vehicle', plat: '', model: '' }) })}><Plus />Tambah kenderaan</button>
    <MedanNombor label="Kadar per km" awal="RM" nilai={s.kadar} format={teksKadar} urai={keKadar} tukar={n => U(x => { x.kadar = n })} /><p className="lembut">Sahkan kadar dengan accountant. Tuntutan yang sudah dibuat tak berubah.</p></>
}

const JENIS: Record<JenisLokasi, [string, typeof Home, string]> = { rumah: ['Rumah', Home, 'Rumah'], pejabat: ['Pejabat', Building2, 'HQ'], lain: ['Tempat biasa', MapPin, ''] }
/** Satu kad bagi rumah, pejabat, atau setiap tempat biasa. */
function KadLokasi({ s, U, i, jenis }: Bahagian & { i: number; jenis: JenisLokasi }) {
  const [cari, setCari] = useState(false), l: Lokasi = s.lokasi[i] ?? { nama: JENIS[jenis][2], alamat: '', jenis }, [label, Tanda] = JENIS[jenis]
  const T = (f: (l: Lokasi) => void) => U(x => { if (i >= 0) f(x.lokasi[i]); else { const n = { ...l }; f(n); x.lokasi.push(n) } })
  return <div className="kad-lokasi"><div className="baris-tajuk"><h3><Tanda />{jenis === 'lain' ? l.nama || label : label}</h3>{i >= 0 && <button className="bulat" aria-label={'Buang lokasi ' + (l.nama || label)} onClick={() => U(x => { x.lokasi.splice(i, 1) })}><Trash2 /></button>}</div>
    <Medan label="Nama pendek dalam borang" nilai={l.nama} contoh={jenis === 'lain' ? 'Contoh: Hospital Shah Alam' : undefined} tukar={v => T(x => { x.nama = v })} />
    {l.alamat || l.koordinat ? <p>{l.alamat || l.koordinat}{!l.koordinat && <small className="lembut"> (belum ditanda atas peta)</small>}</p> : <p className="lembut">Alamat belum ditetapkan.</p>}
    <button className={'btn' + (l.koordinat ? '' : ' kuning')} onClick={() => setCari(true)}><Search />{l.alamat ? 'Tukar alamat' : 'Cari alamat'}</button>
    {cari && <CariTempat tajuk={jenis === 'lain' ? l.nama || label : label} awal={l.alamat} koordinat={l.koordinat} tutup={() => setCari(false)} siap={t => { T(x => { x.alamat = t.alamat; if (!x.nama.trim()) x.nama = t.alamat.split(',')[0].slice(0, 40); if (t.koordinat) x.koordinat = t.koordinat; else delete x.koordinat }); setCari(false) }} />}</div>
}
const satu = (s: Tetapan, j: JenisLokasi) => s.lokasi.findIndex(l => l.jenis === j)
const LokasiUtama = ({ jenis, ...b }: Bahagian & { jenis: 'rumah' | 'pejabat' }) => <KadLokasi {...b} i={satu(b.s, jenis)} jenis={jenis} />
const LokasiLain = (b: Bahagian) => <>{b.s.lokasi.map((l, i) => l.jenis === 'rumah' || l.jenis === 'pejabat' ? null : <KadLokasi key={i} {...b} i={i} jenis="lain" />)}<button className="btn" onClick={() => b.U(x => { x.lokasi.push({ nama: '', alamat: '', jenis: 'lain' }) })}><Plus />Tambah tempat biasa</button></>

export function TetapanHal() {
  const { mesej, adaAi, stor } = guna(), { s, U, simpan, sibuk } = gunaSunting()
  const hantar = async () => { if (await simpan()) mesej('Profil disimpan. Tuntutan baharu akan guna nilai ini.') }
  return <>
    <div className="kepala"><h1>Profil saya</h1><button className="btn kuning" disabled={sibuk} onClick={hantar}><Save />{sibuk ? 'Menyimpan…' : 'Simpan profil'}</button></div>
    <section className="kad"><h2>Maklumat diri</h2><Diri s={s} U={U} /></section>
    <section className="kad"><h2>Tandatangan saya</h2><p className="lembut">Masuk ke ruang Signature dalam borang PDF.</p><Tanda s={s} U={U} /></section>
    <section className="kad"><h2>Maklumat e-invoice</h2><p className="lembut">Untuk isi borang e-invoice kedai. Disimpan dalam Apps Script anda, dan tak dihantar ke AI.</p><ProfilEInvois s={s} U={U} /></section>
    <section className="kad"><h2>Kenderaan saya</h2><Garaj s={s} U={U} /></section>
    <section className="kad"><h2>Tempat saya</h2><p className="lembut">Borang guna nama pendek. Google Maps guna alamat atau pin yang anda tetapkan.</p><div className="dua-lokasi"><LokasiUtama s={s} U={U} jenis="rumah" /><LokasiUtama s={s} U={U} jenis="pejabat" /></div><LokasiLain s={s} U={U} /></section>
    {s.laluanBiasa.length > 0 && <section className="kad"><h2>Laluan biasa</h2>{s.laluanBiasa.map(l => <div className="cadangan" key={l.id}><span><b>{[l.dari, ...l.hentian, l.ke].join(' → ')}</b></span><button className="bulat" aria-label={`Buang laluan ${l.dari} ke ${l.ke}`} onClick={() => U(x => { x.laluanBiasa = x.laluanBiasa.filter(y => y.id !== l.id) })}><Trash2 /></button></div>)}</section>}
    <section className="kad"><h2>Sambungan</h2><ul className="catatan"><li>Storan: {stor.demo ? 'peranti ini sahaja (demo)' : 'Google Drive anda, folder ClaimQuest Data'}</li><li>DeepSeek: {stor.demo ? 'simulasi' : adaAi ? 'aktif' : 'belum aktif, tetapkan dalam menu ClaimQuest di Google Sheet'}</li><li>Google Maps: {stor.demo ? 'tak aktif dalam demo' : 'melalui Apps Script'}</li></ul></section>
    <button className="btn kuning besar" disabled={sibuk} onClick={hantar}><Save />Simpan profil</button>
  </>
}

/** Pendaftaran kali pertama. Setiap langkah disimpan supaya boleh disambung kemudian. */
export function Daftar({ tutup }: { tutup: () => void }) {
  const { mesej } = guna(), { s, U, simpan, sibuk } = gunaSunting(), [n, setN] = useState(0), b = { s, U }
  const L: [string, string, React.ReactNode, boolean][] = [
    ['Siapa anda?', 'Maklumat ini masuk terus ke setiap borang.', <Diri {...b} />, !!s.nama.trim() && !!s.idPekerja.trim()],
    ['Kenderaan anda', 'Boleh daftar lebih daripada satu. Yang utama diguna dahulu.', <Garaj {...b} />, s.garaj.some(k => k.plat.trim())],
    ['Tandatangan anda', 'Lukis sekali. Ia masuk ke setiap borang, dan boleh ditukar dalam Profil saya.', <Tanda {...b} />, !!s.tandatangan],
    ['Rumah anda di mana?', 'Tempat anda biasa mula dan tamat perjalanan.', <LokasiUtama {...b} jenis="rumah" />, !!s.lokasi[satu(s, 'rumah')]?.alamat],
    ['Pejabat anda di mana?', 'Nama pendek seperti HQ akan muncul dalam borang.', <LokasiUtama {...b} jenis="pejabat" />, !!s.lokasi[satu(s, 'pejabat')]?.alamat],
    ['Tempat yang biasa anda pergi', 'Pilihan. Boleh ditambah bila-bila masa.', <LokasiLain {...b} />, true],
  ]
  const [tajuk, nota, isi, siap] = L[n], akhir = n === L.length - 1
  const terus = async () => { if (!await simpan()) return; if (akhir) { mesej('Pendaftaran siap. Jom buat tuntutan!'); tutup() } else { setN(n + 1); scrollTo(0, 0) } }
  return <section className="daftar"><div className="kepala"><h1>Daftar profil</h1><button className="btn" onClick={tutup}>Nanti dulu</button></div>
    <div className="langkah" role="progressbar" aria-valuemin={1} aria-valuemax={L.length} aria-valuenow={n + 1} aria-label="Langkah pendaftaran">{L.map((_, i) => <i key={i} className={i <= n ? 'siap' : ''} />)}<img className="px" src={kereta} alt="" style={{ left: `${(n + .5) / L.length * 100}%` }} /></div>
    <section className="kad" key={n}><small>Langkah {n + 1} daripada {L.length}</small><h2>{tajuk}</h2><p className="lembut">{nota}</p>{isi}</section>
    <div className="butang">{n > 0 && <button className="btn" disabled={sibuk} onClick={() => setN(n - 1)}>Kembali</button>}<button className="btn kuning" disabled={sibuk || !siap && n < 2} onClick={terus}>{sibuk ? 'Menyimpan…' : akhir ? 'Siap' : siap ? 'Simpan dan teruskan' : 'Langkau'}</button></div></section>
}
