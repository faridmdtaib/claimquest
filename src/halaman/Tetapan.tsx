import { useState } from 'react'
import { Plus, Save, Trash2 } from 'lucide-react'
import { guna } from '../konteks'
import { keKadar, teksKadar } from '../lib/wang'
import { Medan, MedanNombor } from '../ui'

export function TetapanHal() {
  const { tetapan, simpanTetapan, mesej, adaAi, stor } = guna(), [s, setS] = useState(() => structuredClone(tetapan)), [sibuk, setSibuk] = useState(false)
  const U = (f: (x: typeof s) => void) => setS(a => { const x = structuredClone(a); f(x); return x })
  const simpan = async () => { setSibuk(true); try { const x = { ...s, lokasi: s.lokasi.filter(l => l.nama.trim()) }; await simpanTetapan(x); setS(x); mesej('Tetapan disimpan. Tuntutan baharu akan guna nilai ini.') } catch { /* dah ditunjuk */ } finally { setSibuk(false) } }
  return <>
    <div className="kepala"><h1>Tetapan</h1><button className="btn kuning" disabled={sibuk} onClick={simpan}><Save />{sibuk ? 'Menyimpan…' : 'Simpan tetapan'}</button></div>
    <section className="kad"><h2>Profil</h2><div className="grid"><Medan label="Nama" nilai={s.nama} tukar={v => U(x => { x.nama = v })} auto="name" /><Medan label="ID pekerja" nilai={s.idPekerja} tukar={v => U(x => { x.idPekerja = v })} /><Medan label="E-mel" jenis="email" nilai={s.emel} tukar={v => U(x => { x.emel = v })} /><Medan label="Jabatan" nilai={s.jabatan} tukar={v => U(x => { x.jabatan = v })} /><Medan label="Pelulus" nilai={s.pelulus} tukar={v => U(x => { x.pelulus = v })} /></div></section>
    <section className="kad"><h2>Kenderaan dan kadar</h2><div className="grid"><Medan label="Jenis" nilai={s.kenderaan.jenis} tukar={v => U(x => { x.kenderaan.jenis = v })} /><Medan label="No. pendaftaran" nilai={s.kenderaan.plat} tukar={v => U(x => { x.kenderaan.plat = v.toUpperCase() })} /><Medan label="Model" nilai={s.kenderaan.model} tukar={v => U(x => { x.kenderaan.model = v })} /><MedanNombor label="Kadar per km" awal="RM" nilai={s.kadar} format={teksKadar} urai={keKadar} tukar={n => U(x => { x.kadar = n })} /></div><p className="lembut">Perubahan di sini tak mengubah tuntutan yang sudah dibuat.</p></section>
    <section className="kad"><h2>Lokasi kegemaran</h2><p className="lembut">Beri alamat penuh untuk singkatan seperti Rumah atau HQ. Google Maps guna alamat ini, borang kekal guna nama pendek.</p>
      {s.lokasi.map((l, i) => <div className="lokasi" key={i}><Medan label="Nama pendek" nilai={l.nama} tukar={v => U(x => { x.lokasi[i].nama = v })} /><Medan label="Alamat penuh atau koordinat" nilai={l.alamat} tukar={v => U(x => { x.lokasi[i].alamat = v })} /><button className="bulat" aria-label={'Buang lokasi ' + l.nama} onClick={() => U(x => { x.lokasi.splice(i, 1) })}><Trash2 /></button></div>)}
      <button className="btn" onClick={() => U(x => { x.lokasi.push({ nama: '', alamat: '' }) })}><Plus />Tambah lokasi</button></section>
    <section className="kad"><h2>Sambungan</h2><ul className="catatan"><li>Storan: {stor.demo ? 'peranti ini sahaja (demo)' : 'Google Drive anda, folder ClaimQuest Data'}</li><li>DeepSeek: {stor.demo ? 'simulasi' : adaAi ? 'aktif' : 'belum aktif, tetapkan dalam menu ClaimQuest di Google Sheet'}</li><li>Google Maps: {stor.demo ? 'tak aktif dalam demo' : 'melalui Apps Script'}</li></ul></section>
  </>
}
