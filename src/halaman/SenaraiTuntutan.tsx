import { useState } from 'react'
import { Archive, ArchiveRestore, BadgeCheck, Copy, FolderOpen, Plus, Trash2 } from 'lucide-react'
import { guna } from '../konteks'
import { cantik } from '../lib/tarikh'
import { rm } from '../lib/wang'
import type { Ringkas } from '../lib/model'
import { BayaranDialog } from './Bayaran'
import { Kosong, Medan, Pilih } from '../ui'

export function SenaraiTuntutan() {
  const { senarai, t, buka, baharu, salin, arkib, padam, tanya } = guna(), [dari, setDari] = useState(''), [hingga, setHingga] = useState(''), [q, setQ] = useState(''), [tab, setTab] = useState<'aktif' | 'arkib'>('aktif'), [sibuk, setSibuk] = useState(false), [byr, setByr] = useState<Ringkas | null>(null), tunggu = senarai.filter(r => r.status === 'Dieksport')
  const a = senarai.filter(r => r.arkib === (tab === 'arkib') && (!dari || r.tarikh >= dari) && (!hingga || r.tarikh <= hingga) && r.tujuan.toLowerCase().includes(q.toLowerCase())).sort((x, y) => y.tarikh.localeCompare(x.tarikh) || y.dikemas.localeCompare(x.dikemas))
  const buat = async (f: () => Promise<void>) => { setSibuk(true); try { await f() } catch { /* mesej dah ditunjuk */ } finally { setSibuk(false) } }
  return <>
    <div className="kepala"><h1>Semua tuntutan</h1><button className="btn kuning" disabled={sibuk} onClick={() => buat(baharu)}><Plus />Tuntutan baru</button></div>
    <section className="kad grid"><Medan label="Dari tarikh" jenis="date" nilai={dari} tukar={setDari} /><Medan label="Hingga tarikh" jenis="date" nilai={hingga} tukar={setHingga} /><Medan label="Cari tujuan" nilai={q} tukar={setQ} /><Pilih label="Papar" nilai={tab} pilihan={[['aktif', 'Aktif'], ['arkib', 'Arkib']]} tukar={setTab} /></section>
    {tunggu.length > 0 && <p className="belon mint">Menunggu bayaran: {tunggu.length} claim, <b>{rm(tunggu.reduce((x, r) => x + r.jumlah, 0))}</b></p>}
    {a.length ? <ul className="senarai">{a.map(r => <li key={r.id} className="kad"><div className="baris-tajuk"><span><b>{cantik(r.tarikh)}</b><span className={'pil s-' + r.status.replace(' ', '-').toLowerCase()}>{r.status}</span>{r.id === t.id && <span className="pil">Sedang dibuka</span>}</span><b className="wang">{rm(r.jumlah)}</b></div><p>{r.tujuan || 'Tujuan belum diisi'}</p>
      <div className="butang kiri"><button className="btn kuning" disabled={sibuk} onClick={() => buat(() => buka(r.id))}><FolderOpen />Buka</button><button className="btn" disabled={sibuk} onClick={() => buat(() => salin(r.id))}><Copy />Salin</button>{r.status !== 'Draf' && <button className={'btn' + (r.status === 'Dieksport' ? ' biru' : '')} disabled={sibuk} onClick={() => setByr(r)}><BadgeCheck />{r.status === 'Dibayar' ? 'Butiran bayaran' : 'Dah dibayar'}</button>}<button className="btn" disabled={sibuk} onClick={() => buat(() => arkib(r.id, !r.arkib))}>{r.arkib ? <><ArchiveRestore />Pulihkan</> : <><Archive />Arkib</>}</button><button className="btn" disabled={sibuk} onClick={async () => { if (await tanya('Padam tuntutan?', `Tuntutan ${cantik(r.tarikh)} berjumlah ${rm(r.jumlah)} dan semua buktinya akan dipadam.`, 'Padam')) await buat(() => padam(r.id)) }}><Trash2 />Padam</button></div></li>)}</ul>
      : <Kosong n="borang" tajuk="Tiada tuntutan dijumpai"><p>Tukar tarikh atau carian, atau cipta tuntutan baru.</p></Kosong>}
    {byr && <BayaranDialog r={byr} tutup={() => setByr(null)} />}
  </>
}
