import { useState } from 'react'
import { ArrowDown, ArrowUp, ExternalLink, ImageUp, MapPin, Plus, Route, Trash2, X } from 'lucide-react'
import { guna } from '../konteks'
import { cariAlamat, idBaru, jumlah, pautanMaps, senLaluan, type Laluan } from '../lib/model'
import type { LaluanGoogle } from '../lib/stor'
import { keBlob, keKanvas } from '../lib/imej'
import { keMeter, km, rm, teksKadar } from '../lib/wang'
import { dmy } from '../lib/tarikh'
import { Dialog, Gambar, Kosong, Medan, MedanNombor, Pilih, PilihFail } from '../ui'

export function LaluanHal() {
  const { t, ubah, bantu } = guna(), J = jumlah(t)
  const tambah = () => ubah(t => { const a = t.laluan.at(-1); t.laluan.push({ id: idBaru(), tarikh: a?.tarikh || t.borang.tarikh, dari: a?.ke ?? '', hentian: [], ke: '', arah: 'P', meter: 0, sumber: 'manual' }) })
  return <>
    <div className="kepala"><h1>Laluan</h1><button className="btn biru" onClick={() => bantu('isi')}>Cadang laluan dengan AI</button></div>
    {t.laluan.length ? t.laluan.map((l, i) => <KadLaluan key={l.id} l={l} i={i} />) : <Kosong n="peta" tajuk="Belum ada laluan"><p>Tambah satu entri untuk setiap destinasi. Contoh: Rumah ke pejabat pelanggan, singgah HQ.</p></Kosong>}
    <button className="btn kuning besar" onClick={tambah}><Plus />Tambah laluan</button>
    {!!t.laluan.length && <p className="jalur-jumlah"><span>{km(J.meter)} km × RM {teksKadar(t.kadar)}</span><b>{rm(J.mileage)}</b></p>}
  </>
}
function KadLaluan({ l, i }: { l: Laluan; i: number }) {
  const { t, ubah, tetapan, stor, tambahFail, buangFail, mesej, tanya } = guna(), [sibuk, setSibuk] = useState(''), [pilihan, setPilihan] = useState<{ semakPada: string; laluan: LaluanGoogle[] } | null>(null), [besar, setBesar] = useState(false)
  const U = (f: (l: Laluan) => void) => ubah(t => { const x = t.laluan.find(x => x.id === l.id); if (x) f(x) })
  // Tukar tempat: jarak Google dan peta lama tak lagi sah
  const tempat = (f: (l: Laluan) => void) => U(x => { f(x); x.sumber = 'manual'; delete x.googleMeter; delete x.googleMinit; delete x.melalui; delete x.semakPada })
  const lokasi = tetapan.lokasi.map(x => x.nama), al = (s: string) => cariAlamat(s, tetapan) ?? s
  const semakGoogle = async () => { setSibuk('Menyemak Google Maps…'); try { setPilihan(await stor.jarak(al(l.dari), l.hentian.filter(Boolean).map(al), al(l.ke))) } catch (e: any) { mesej(e.message) } finally { setSibuk('') } }
  const letakPeta = async (b: Blob, sumber: 'google' | 'muat naik') => { const f = await tambahFail(b, `Peta ${i + 1}`), lama = l.peta; U(x => { x.peta = f; x.petaSumber = sumber }); if (lama) buangFail([lama]) }
  const guna1 = async (g: LaluanGoogle, tukarKm: boolean) => {
    const pada = pilihan!.semakPada; setPilihan(null)
    U(x => { x.googleMeter = g.meter; x.googleMinit = g.minit; x.melalui = g.melalui; x.semakPada = pada; if (tukarKm) { x.meter = Math.round(g.meter / 100) * 100; x.sumber = 'google' } })
    setSibuk('Menjana gambar peta…'); try { await letakPeta(await stor.peta(g), 'google') } catch (e: any) { mesej(e.message) } finally { setSibuk('') }
  }
  const muatNaik = async ([f]: File[]) => { setSibuk('Memuat naik peta…'); try { await letakPeta(await keBlob(await keKanvas(f, 2200), 'image/jpeg', .9), 'muat naik') } catch (e: any) { mesej(e.message) } finally { setSibuk('') } }
  const gerak = (n: number, d: number) => tempat(x => { [x.hentian[n], x.hentian[n + d]] = [x.hentian[n + d], x.hentian[n]] })
  const H = 'BCDEFGHIJ'
  return <section className="kad laluan">
    <div className="baris-tajuk"><h2><i className="nombor">{i + 1}</i>{l.dari || 'Dari'} → {l.ke || 'Ke'}</h2><span className="butang">{i > 0 && <button className="bulat" aria-label="Naikkan laluan" onClick={() => ubah(t => { [t.laluan[i - 1], t.laluan[i]] = [t.laluan[i], t.laluan[i - 1]] })}><ArrowUp /></button>}{i < t.laluan.length - 1 && <button className="bulat" aria-label="Turunkan laluan" onClick={() => ubah(t => { [t.laluan[i + 1], t.laluan[i]] = [t.laluan[i], t.laluan[i + 1]] })}><ArrowDown /></button>}<button className="bulat" aria-label="Padam laluan" onClick={async () => { if (await tanya('Padam laluan?', `${l.dari} ke ${l.ke} dan petanya akan dibuang.`, 'Padam')) { ubah(t => { t.laluan = t.laluan.filter(x => x.id !== l.id) }); if (l.peta) buangFail([l.peta]) } }}><Trash2 /></button></span></div>
    <div className="laluan-isi"><div>
      <div className="hentian"><i>A</i><Medan label="Dari" nilai={l.dari} senarai={lokasi} tukar={s => tempat(x => { x.dari = s })} /></div>
      {l.hentian.map((h, n) => <div className="hentian" key={n}><i>{H[n]}</i><Medan label="Singgah" nilai={h} senarai={lokasi} tukar={s => tempat(x => { x.hentian[n] = s })} /><span>{n > 0 && <button className="bulat kecil" aria-label="Naikkan hentian" onClick={() => gerak(n, -1)}><ArrowUp /></button>}<button className="bulat kecil" aria-label="Buang hentian" onClick={() => tempat(x => { x.hentian.splice(n, 1) })}><X /></button></span></div>)}
      <div className="hentian"><i>{H[l.hentian.length]}</i><Medan label="Ke" nilai={l.ke} senarai={lokasi} tukar={s => tempat(x => { x.ke = s })} /></div>
      {l.hentian.length < 8 && <button className="pautan" onClick={() => tempat(x => { x.hentian.push('') })}><Plus size={18} />Tambah hentian</button>}
      <div className="grid"><Medan label="Tarikh" jenis="date" nilai={l.tarikh} tukar={s => U(x => { x.tarikh = s })} /><Pilih label="Arah" nilai={l.arah} pilihan={[['P', 'Pergi (P)'], ['B', 'Balik (B)']]} tukar={v => U(x => { x.arah = v })} /><MedanNombor label="Jarak (km)" nilai={l.meter} format={n => n ? km(n).replace(/,/g, '') : ''} urai={keMeter} tukar={n => U(x => { x.meter = n; x.sumber = 'manual' })} /><div className="medan"><span className="label">Nilai</span><output className="nilai">{rm(senLaluan(t, l))}</output></div></div>
    </div>
    <div className="peta">{l.peta ? <button className="gambar-peta" aria-label="Besarkan peta" onClick={() => setBesar(true)}><Gambar fail={l.peta} alt={`Peta ${l.dari} ke ${l.ke}`} /></button> : <div className="tiada-peta"><MapPin /><span>Belum ada peta untuk PDF</span></div>}
      {l.googleMeter && <p className="lembut">Google Maps: {km(l.googleMeter)} km, {l.googleMinit} min{l.melalui && `, ikut ${l.melalui}`}. Disemak {dmy(l.semakPada!.slice(0, 10))}.</p>}
      {sibuk ? <p role="status" className="lembut">{sibuk}</p> : <div className="butang kiri"><button className="btn kuning" disabled={!l.dari.trim() || !l.ke.trim()} onClick={semakGoogle}><Route />Semak jarak &amp; peta</button><a className="btn" href={pautanMaps(l, tetapan)} target="_blank" rel="noopener noreferrer"><ExternalLink />Buka Google Maps</a><PilihFail terima="image/*" pilih={muatNaik} anak={<><ImageUp />{l.peta ? 'Ganti gambar peta' : 'Muat naik peta'}</>} /></div>}</div></div>
    {besar && l.peta && <Dialog tajuk={`${l.dari} → ${l.ke}`} tutup={() => setBesar(false)} penuh><div className="isi"><Gambar fail={l.peta} alt="Peta laluan" kelas="besar" /></div></Dialog>}
    {pilihan && <Dialog tajuk="Pilih laluan Google Maps" tutup={() => setPilihan(null)}><div className="isi"><p className="lembut">Pastikan alamat betul. Kalau salah, betulkan dalam Tetapan &gt; Lokasi kegemaran.</p><ol className="alamat">{pilihan.laluan[0].alamat.map((a, n) => <li key={n}>{a}</li>)}</ol>
      {pilihan.laluan.map((g, n) => { const beza = Math.round((g.meter - l.meter) / 100) * 100; return <div className="pilihan" key={n}><div><b>{km(Math.round(g.meter / 100) * 100)} km</b><span>{g.minit} min{g.melalui && ` ikut ${g.melalui}`}</span>{!!l.meter && <small>{beza === 0 ? 'Sama dengan km asal' : `${km(Math.abs(beza))} km ${beza > 0 ? 'lebih jauh' : 'lebih dekat'} daripada km asal (${km(l.meter)} km)`}</small>}</div><span className="butang"><button className="btn kuning" onClick={() => guna1(g, true)}>Guna km ini</button>{!!l.meter && <button className="btn" onClick={() => guna1(g, false)}>Kekal km asal</button>}</span></div> })}</div></Dialog>}
  </section>
}
