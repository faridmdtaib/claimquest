import { useState, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, ExternalLink, Home, ImageUp, MapPin, Plus, Route, Search, Star, Trash2, X } from 'lucide-react'
import { guna } from '../konteks'
import { cariAlamat, idBaru, jumlah, pautanMaps, senLaluan, type Laluan, type Lalu, type LaluanBiasa } from '../lib/model'
import type { LaluanGoogle } from '../lib/stor'
import { keBlob, keKanvas } from '../lib/imej'
import { keMeter, km, rm, teksKadar } from '../lib/wang'
import { dmy } from '../lib/tarikh'
import { Dialog, Gambar, Kosong, Medan, MedanNombor, Pilih, PilihFail } from '../ui'
import { CariTempat, PilihLaluan } from './Peta'

export function LaluanHal() {
  const { t, ubah, bantu, tetapan } = guna(), J = jumlah(t), rumah = tetapan.lokasi.find(l => l.jenis === 'rumah')?.nama, akhir = t.laluan.at(-1)?.ke.trim() ?? ''
  const biasa = (b: LaluanBiasa) => ubah(t => { t.laluan.push({ id: idBaru(), tarikh: t.laluan.at(-1)?.tarikh || t.borang.tarikh, dari: b.dari, hentian: [...b.hentian], ke: b.ke, arah: b.ke === rumah ? 'B' : 'P', meter: b.meter, sumber: 'manual', ...b.lalu?.length && { lalu: b.lalu } }) })
  const balik = () => ubah(t => { t.laluan.push({ id: idBaru(), tarikh: t.laluan.at(-1)!.tarikh, dari: akhir, hentian: [], ke: rumah!, arah: 'B', meter: 0, sumber: 'manual' }) })
  const tambah = () => ubah(t => { const a = t.laluan.at(-1); t.laluan.push({ id: idBaru(), tarikh: a?.tarikh || t.borang.tarikh, dari: a?.ke || rumah || '', hentian: [], ke: '', arah: 'P', meter: 0, sumber: 'manual' }) })
  return <>
    <div className="kepala"><h1>Laluan</h1><button className="btn biru" onClick={() => bantu('isi')}>Cadang laluan dengan AI</button></div>
    {tetapan.laluanBiasa.length > 0 && <section className="kad"><h2><Star />Laluan biasa</h2><div className="cip">{tetapan.laluanBiasa.map(b => <button key={b.id} onClick={() => biasa(b)}><Plus size={16} />{[b.dari, ...b.hentian, b.ke].join(' → ')} ({km(b.meter)} km)</button>)}</div></section>}
    {t.laluan.length ? t.laluan.map((l, i) => <KadLaluan key={l.id} l={l} i={i} />) : <Kosong n="peta" tajuk="Belum ada laluan"><p>Tambah satu entri untuk setiap destinasi. Contoh: Rumah ke pejabat pelanggan, singgah HQ.</p></Kosong>}
    <button className="btn kuning besar" onClick={tambah}><Plus />Tambah laluan</button>
    {rumah && akhir && akhir !== rumah && <button className="btn besar" onClick={balik}><Home />Balik ke {rumah}</button>}
    {!!t.laluan.length && <p className="jalur-jumlah"><span>{km(J.meter)} km × RM {teksKadar(t.kadar)}</span><b>{rm(J.mileage)}</b></p>}
  </>
}
function KadLaluan({ l, i }: { l: Laluan; i: number }) {
  const { t, ubah, tetapan, stor, tambahFail, buangFail, mesej, tanya, simpanTetapan } = guna(), [sibuk, setSibuk] = useState(''), [pilihan, setPilihan] = useState(false), [besar, setBesar] = useState(false)
  const U = (f: (l: Laluan) => void) => ubah(t => { const x = t.laluan.find(x => x.id === l.id); if (x) f(x) })
  // Tukar tempat: jarak Google dan peta lama tak lagi sah
  const tempat = (f: (l: Laluan) => void) => U(x => { f(x); x.sumber = 'manual'; delete x.googleMeter; delete x.googleMinit; delete x.melalui; delete x.semakPada; delete x.lalu })
  const al = (s: string) => cariAlamat(s, tetapan) ?? s
  const hentian = l.hentian.filter(x => x.trim()), sama = (b: LaluanBiasa) => [b.dari, ...b.hentian, b.ke].join('|').toLowerCase() === [l.dari, ...hentian, l.ke].join('|').toLowerCase(), disimpan = tetapan.laluanBiasa.find(sama)
  const simpanBiasa = () => simpanTetapan({ ...tetapan, laluanBiasa: [...tetapan.laluanBiasa.filter(b => !sama(b)), { id: idBaru(), dari: l.dari, hentian, ke: l.ke, meter: l.meter, ...l.lalu?.length && { lalu: l.lalu } }] }).then(() => mesej('Disimpan sebagai laluan biasa.'), () => {})
  const letakPeta = async (b: Blob, sumber: 'google' | 'muat naik') => { const f = await tambahFail(b, `Peta ${i + 1}`), lama = l.peta; U(x => { x.peta = f; x.petaSumber = sumber }); if (lama) buangFail([lama]) }
  const guna1 = async (g: LaluanGoogle, lalu: Lalu[], tukarKm: boolean, pada: string) => {
    setPilihan(false)
    U(x => { x.googleMeter = g.meter; x.googleMinit = g.minit; x.melalui = g.melalui; x.semakPada = pada; if (lalu.length) x.lalu = lalu; else delete x.lalu; if (tukarKm) { x.meter = Math.round(g.meter / 100) * 100; x.sumber = 'google' } })
    setSibuk('Menjana gambar peta…'); try { await letakPeta(await stor.peta(g), 'google') } catch (e: any) { mesej(e.message) } finally { setSibuk('') }
  }
  const muatNaik = async ([f]: File[]) => { setSibuk('Memuat naik peta…'); try { await letakPeta(await keBlob(await keKanvas(f, 2200), 'image/jpeg', .9), 'muat naik') } catch (e: any) { mesej(e.message) } finally { setSibuk('') } }
  const gerak = (n: number, d: number) => tempat(x => { [x.hentian[n], x.hentian[n + d]] = [x.hentian[n + d], x.hentian[n]] })
  const H = 'BCDEFGHIJ'
  return <section className="kad laluan">
    <div className="baris-tajuk"><h2><i className="nombor">{i + 1}</i>{l.dari || 'Dari'} → {l.ke || 'Ke'}</h2><span className="butang">{i > 0 && <button className="bulat" aria-label="Naikkan laluan" onClick={() => ubah(t => { [t.laluan[i - 1], t.laluan[i]] = [t.laluan[i], t.laluan[i - 1]] })}><ArrowUp /></button>}{i < t.laluan.length - 1 && <button className="bulat" aria-label="Turunkan laluan" onClick={() => ubah(t => { [t.laluan[i + 1], t.laluan[i]] = [t.laluan[i], t.laluan[i + 1]] })}><ArrowDown /></button>}<button className="bulat" aria-label="Padam laluan" onClick={async () => { if (await tanya('Padam laluan?', `${l.dari} ke ${l.ke} dan petanya akan dibuang.`, 'Padam')) { ubah(t => { t.laluan = t.laluan.filter(x => x.id !== l.id) }); if (l.peta) buangFail([l.peta]) } }}><Trash2 /></button></span></div>
    <div className="laluan-isi"><div>
      <div className="hentian"><i>A</i><MedanTempat label="Dari" nilai={l.dari} tukar={s => tempat(x => { x.dari = s })} /></div>
      {l.hentian.map((h, n) => <div className="hentian" key={n}><i>{H[n]}</i><MedanTempat label="Singgah" nilai={h} tukar={s => tempat(x => { x.hentian[n] = s })} /><span>{n > 0 && <button className="bulat kecil" aria-label="Naikkan hentian" onClick={() => gerak(n, -1)}><ArrowUp /></button>}<button className="bulat kecil" aria-label="Buang hentian" onClick={() => tempat(x => { x.hentian.splice(n, 1) })}><X /></button></span></div>)}
      <div className="hentian"><i>{H[l.hentian.length]}</i><MedanTempat label="Ke" nilai={l.ke} tukar={s => tempat(x => { x.ke = s })} /></div>
      {l.hentian.length < 8 && <button className="pautan" onClick={() => tempat(x => { x.hentian.push('') })}><Plus size={18} />Tambah hentian</button>}
      <div className="grid"><Medan label="Tarikh" jenis="date" nilai={l.tarikh} tukar={s => U(x => { x.tarikh = s })} /><Pilih label="Arah" nilai={l.arah} pilihan={[['P', 'Pergi (P)'], ['B', 'Balik (B)']]} tukar={v => U(x => { x.arah = v })} /><MedanNombor label="Jarak (km)" nilai={l.meter} format={n => n ? km(n).replace(/,/g, '') : ''} urai={keMeter} tukar={n => U(x => { x.meter = n; x.sumber = 'manual' })} /><div className="medan"><span className="label">Nilai</span><output className="nilai">{rm(senLaluan(t, l))}</output></div></div>
    </div>
    <div className="peta">{l.peta ? <button className="gambar-peta" aria-label="Besarkan peta" onClick={() => setBesar(true)}><Gambar fail={l.peta} alt={`Peta ${l.dari} ke ${l.ke}`} /></button> : <div className="tiada-peta"><MapPin /><span>Belum ada peta untuk PDF</span></div>}
      {l.googleMeter && <p className="lembut">Google Maps: {km(l.googleMeter)} km, {l.googleMinit} min{l.melalui && `, ikut ${l.melalui}`}. Disemak {dmy(l.semakPada!.slice(0, 10))}.</p>}
      {sibuk ? <p role="status" className="lembut">{sibuk}</p> : <div className="butang kiri"><button className="btn kuning" disabled={!l.dari.trim() || !l.ke.trim()} onClick={() => stor.demo ? mesej('Peta pilih laluan perlukan Google Maps, yang tak aktif dalam mod demo. Log masuk untuk menggunakannya.') : setPilihan(true)}><Route />Pilih laluan di peta</button><a className="btn" href={pautanMaps(l, tetapan)} target="_blank" rel="noopener noreferrer"><ExternalLink />Buka Google Maps</a><PilihFail terima="image/*" pilih={muatNaik} anak={<><ImageUp />{l.peta ? 'Ganti gambar peta' : 'Muat naik peta'}</>} />{!!l.meter && !!l.dari.trim() && !!l.ke.trim() && (!disimpan || disimpan.meter !== l.meter) && <button className="btn" onClick={simpanBiasa}><Star />Simpan sebagai laluan biasa</button>}</div>}</div></div>
    {besar && l.peta && <Dialog tajuk={`${l.dari} → ${l.ke}`} tutup={() => setBesar(false)} penuh><div className="isi"><Gambar fail={l.peta} alt="Peta laluan" kelas="besar" /></div></Dialog>}
    {pilihan && <PilihLaluan l={l} alamat={[l.dari, ...hentian, l.ke].map(al)} tutup={() => setPilihan(false)} guna={guna1} />}
  </section>
}
/** Medan tempat dengan butang tempat berdaftar, dan carian yang terus mendaftarkan tempat baharu. */
function MedanTempat({ label, nilai, tukar }: { label: string; nilai: string; tukar: (s: string) => void }): ReactNode {
  const { tetapan, simpanTetapan } = guna(), [cari, setCari] = useState(false), ada = tetapan.lokasi.filter(x => x.nama.trim())
  const daftar = async (t: { alamat: string; koordinat?: string }) => {
    const nama = nilai.trim() || t.alamat.split(',')[0].slice(0, 40), i = tetapan.lokasi.findIndex(x => x.nama.trim().toLowerCase() === nama.toLowerCase())
    const baru = { jenis: 'lain' as const, ...tetapan.lokasi[i], nama: tetapan.lokasi[i]?.nama ?? nama, alamat: t.alamat, koordinat: t.koordinat }
    try { await simpanTetapan({ ...tetapan, lokasi: i < 0 ? [...tetapan.lokasi, baru] : tetapan.lokasi.map((x, n) => n === i ? baru : x) }); tukar(nama); setCari(false) } catch { /* dah ditunjuk */ }
  }
  return <div className="medan-tempat"><Medan label={label} nilai={nilai} tukar={tukar} /><div className="cip">{ada.map(x => <button key={x.nama} aria-pressed={x.nama === nilai} onClick={() => tukar(x.nama)}>{x.nama}</button>)}<button onClick={() => setCari(true)}><Search size={16} />Cari tempat</button></div>
    {cari && <CariTempat tajuk={nilai.trim() ? `Alamat untuk ${nilai.trim()}` : 'Cari tempat'} awal={cariAlamat(nilai, tetapan) ? tetapan.lokasi.find(x => x.nama === nilai)?.alamat ?? nilai : nilai} koordinat={tetapan.lokasi.find(x => x.nama === nilai)?.koordinat} tutup={() => setCari(false)} siap={daftar} />}</div>
}
