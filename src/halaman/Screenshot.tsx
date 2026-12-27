import { useEffect, useState } from 'react'
import { Plus, X } from 'lucide-react'
import { guna } from '../konteks'
import { bacaPeta, type HasilPeta } from '../lib/bacaPeta'
import { keBlob, keKanvas } from '../lib/imej'
import { idBaru, type Arah } from '../lib/model'
import { keMeter, km } from '../lib/wang'
import { Dialog, MedanNombor, Pilih } from '../ui'
import { MedanTempat } from './Peta'

/** Jadikan tangkapan skrin Google Maps satu laluan: tempat dan km dibaca pada peranti, pengguna sahkan, gambar jadi bukti. */
export function DariScreenshot({ fail, tutup }: { fail: File; tutup: () => void }) {
  const { t, ubah, tetapan, tambahFail, mesej } = guna(), rumah = tetapan.lokasi.find(l => l.jenis === 'rumah')?.nama, pejabat = tetapan.lokasi.find(l => l.jenis === 'pejabat')?.nama
  const [url, setUrl] = useState(''), [h, setH] = useState<HasilPeta | null>(null), [tempat, setTempat] = useState<string[]>(['', '']), [meter, setMeter] = useState(0), [arah, setArah] = useState<Arah>('P'), [sibuk, setSibuk] = useState(false), [ralat, setRalat] = useState('')
  useEffect(() => { const u = URL.createObjectURL(fail); setUrl(u); return () => URL.revokeObjectURL(u) }, [fail])
  useEffect(() => {
    let hidup = true
    bacaPeta(fail).then(x => {
      if (!hidup) return
      const n = x.tempat.map(p => p.jenis === 'peranti' ? '' : (p.jenis === 'rumah' ? rumah : p.jenis === 'pejabat' ? pejabat : tetapan.lokasi.find(l => l.nama.trim().toLowerCase() === p.teks.toLowerCase())?.nama) ?? p.teks)
      while (n.length < 2) n.push('')
      setTempat(n); setMeter(x.meter); if (rumah && n.at(-1) === rumah) setArah('B'); setH(x)
    }, () => { if (hidup) { setH({ tempat: [], meter: 0, minit: 0, calon: [] }); setRalat('Gambar tak dapat dibaca. Isi sendiri di bawah.') } })
    return () => { hidup = false }
  }, [fail])
  const U = (i: number, s: string) => setTempat(a => a.map((x, n) => n === i ? s : x)), sedia = tempat.every(x => x.trim()) && meter > 0
  const simpan = async () => {
    setSibuk(true); setRalat('')
    try {
      const f = await tambahFail(await keBlob(await keKanvas(fail, 2200), 'image/jpeg', .9), 'Peta ' + (t.laluan.length + 1)), n = tempat.map(x => x.trim())
      ubah(t => { t.laluan.push({ id: idBaru(), tarikh: t.laluan.at(-1)?.tarikh || t.borang.tarikh, dari: n[0], hentian: n.slice(1, -1), ke: n.at(-1)!, arah, meter, sumber: 'manual', peta: f, petaSumber: 'muat naik' }) })
      mesej('Laluan ditambah dengan gambar peta.'); tutup()
    } catch (e: any) { setRalat(e.message); setSibuk(false) }
  }
  return <Dialog tajuk="Laluan dari screenshot" tutup={tutup}><div className="isi">
    {url && <img className="gambar-screenshot" src={url} alt="Screenshot Google Maps" />}
    {!h ? <p role="status">Membaca tempat dan km pada peranti ini…</p> : <>
      <p className={'belon ' + (h.meter ? 'mint' : 'coral')} role="status">{h.meter ? `Jumpa ${km(h.meter)} km${h.minit ? `, ${h.minit} min` : ''}. Semak dengan gambar sebelum simpan.` : 'Km tak dijumpai dalam gambar. Isi sendiri.'}</p>
      {tempat.map((x, i) => <div className="hentian" key={i}><i>{'ABCDEFGHIJ'[i]}</i><div><MedanTempat label={i === 0 ? 'Dari' : i === tempat.length - 1 ? 'Ke' : 'Singgah'} nilai={x} tukar={s => U(i, s)} />{!x.trim() && h.tempat[i]?.jenis === 'peranti' && <small className="teks-ralat">Google tulis “{h.tempat[i].teks}”. Pilih tempat sebenar.</small>}</div><span>{tempat.length > 2 && <button className="bulat kecil" aria-label={'Buang tempat ' + (x || i + 1)} onClick={() => { setTempat(a => a.filter((_, n) => n !== i)); setH({ ...h, tempat: h.tempat.filter((_, n) => n !== i) }) }}><X /></button>}</span></div>)}
      <div className="grid"><MedanNombor label="Jarak (km)" nilai={meter} format={n => n ? km(n).replace(/,/g, '') : ''} urai={keMeter} tukar={setMeter} /><Pilih label="Arah laluan" nilai={arah} pilihan={[['P', 'Pergi (P)'], ['B', 'Balik (B)']]} tukar={setArah} /></div>
      {h.calon.length > 1 && <div className="cip" role="group" aria-label="Km lain dalam gambar">{h.calon.map(c => <button key={c} aria-pressed={c === meter} onClick={() => setMeter(c)}>{km(c)} km</button>)}</div>}
      {ralat && <p className="teks-ralat" role="alert">{ralat}</p>}
      <button className="btn kuning besar" disabled={!sedia || sibuk} onClick={simpan}><Plus />{sibuk ? 'Menyimpan…' : 'Tambah laluan ini'}</button></>}
  </div></Dialog>
}
