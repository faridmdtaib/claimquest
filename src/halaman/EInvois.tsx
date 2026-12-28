import { useEffect, useRef, useState } from 'react'
import { Check, ClipboardCopy, Copy, ExternalLink, FileText, ImageUp, QrCode, Trash2 } from 'lucide-react'
import { guna } from '../konteks'
import { dataBorang, hos, NEGERI, PENANDA, pilihPautan, semakPembeli, tekaInvois } from '../lib/einvois'
import { keBlob, keKanvas } from '../lib/imej'
import { pembeliKosong, type EInvoisResit, type Pembeli, type Resit, type Tetapan, type Untuk } from '../lib/model'
import { ocr } from '../lib/ocr'
import { bukaPdf, lukisMuka } from '../lib/pdfjs'
import { bacaQr } from '../lib/qr'
import { dmy } from '../lib/tarikh'
import { Dialog, Gambar, Medan, Pilih, PilihFail, Senarai } from '../ui'

export const UNTUK: [Untuk, string][] = [['syarikat', 'Syarikat'], ['individu', 'Individu']]
const STATUS = { belum: 'Belum diminta', diminta: 'Dah diminta', siap: 'Dah terima' }
export const PilEInvois = ({ r }: { r: Resit }) => r.einvois && r.einvois.status !== 'belum' ? <span className={'pil ' + (r.einvois.status === 'siap' ? 's-sedia' : 's-perlu-semakan')}>E-invoice: {STATUS[r.einvois.status].toLowerCase()}</span> : null

export function EInvois({ r, tutup }: { r: Resit; tutup: () => void }) {
  const { tetapan, ubah, ambil, tambahFail, buangFail, mesej, tanya } = guna(), p = tetapan.einvois, e: EInvoisResit = r.einvois ?? { untuk: p?.utama ?? 'syarikat', status: 'belum', muka: [] }, pembeli = p?.[e.untuk], kurang = semakPembeli(pembeli, e.untuk)
  const [sibuk, setSibuk] = useState(''), [ralat, setRalat] = useState(''), [lain, setLain] = useState<string[]>([]), [salin, setSalin] = useState(''), dah = useRef(false)
  /** kekal: maklumat ini tak dicetak, jadi PDF yang dah dijana masih sah. */
  const T = (f: (e: EInvoisResit) => void, kekal = true) => ubah(t => { const x = t.resit.find(x => x.id === r.id); if (x) { x.einvois ??= { ...e, muka: [...e.muka] }; f(x.einvois) } }, kekal)
  const guna1 = (qr: string[]) => { const h = pilihPautan(qr); setLain(h.lain); if (h.utama) T(e => { e.pautan ||= h.utama }); return h }
  useEffect(() => {
    if (dah.current || !r.muka.length || e.status === 'siap') return
    dah.current = true; let hidup = true
    void (async () => {
      try {
        const b = await Promise.all(r.muka.map(m => ambil(m.asal ?? m.fail)))
        if (!e.pautan) { setSibuk('Mencari kod QR…'); const q = (await Promise.all(b.map(x => bacaQr(x).catch(() => [])))).flat(); if (!hidup) return; guna1(q) }
        if (!e.noInvois) { setSibuk('Membaca no. invois…'); const h = tekaInvois((await ocr(await ambil(r.muka[0].fail)))); if (hidup) T(e => { e.noInvois ||= h.noInvois; e.idKedai ||= h.idKedai; e.masa ||= h.masa }) }
      } catch { /* boleh diisi sendiri */ } finally { if (hidup) setSibuk('') }
    })()
    return () => { hidup = false }
  }, [])
  const keKlip = async (s: string, k: string) => { try { await navigator.clipboard.writeText(s); setSalin(k) } catch { setRalat('Pelayar tak benarkan salin. Tekan lama pada teks untuk salin.') } }
  const qrSendiri = async (f: File) => { setRalat(''); setSibuk('Mencari kod QR…'); try { const h = guna1(await bacaQr(await keBlob(await keKanvas(f, 3000), 'image/jpeg', .95))); if (!h.utama && !h.lain.length) setRalat('Tiada QR yang boleh dibaca. Ambil gambar QR itu sahaja, dekat dan rata.') } catch (x: any) { setRalat(x.message) } finally { setSibuk('') } }
  const terima = async (f: File) => {
    setRalat(''); setSibuk('Menyimpan e-invoice…'); const naik: string[] = []
    try {
      if (f.size > 25e6) throw new Error('Fail terlalu besar (had 25 MB).')
      const pdf = f.type === 'application/pdf' || /\.pdf$/i.test(f.name), b: Blob[] = []
      if (pdf) { const d = await bukaPdf(await f.arrayBuffer()); if (d.numPages > 10) throw new Error('E-invoice lebih 10 halaman. Semak fail yang dipilih.'); for (let n = 1; n <= d.numPages; n++) b.push(await keBlob(await lukisMuka(d, n, 1800), 'image/jpeg', .9)); void d.loadingTask.destroy() } else b.push(await keBlob(await keKanvas(f), 'image/jpeg', .9))
      let asal: string | undefined; if (pdf) naik.push(asal = await tambahFail(new Blob([await f.arrayBuffer()], { type: 'application/pdf' }), 'E-invoice ' + (r.kedai || 'resit')))
      const muka: string[] = []; for (const x of b) { const id = await tambahFail(x, 'E-invoice halaman'); naik.push(id); muka.push(id) }
      const lama = [...e.muka, ...(e.asal ? [e.asal] : [])]
      T(e => { e.muka = muka; if (asal) e.asal = asal; else delete e.asal; e.status = 'siap'; e.dalamPdf ??= e.untuk === 'syarikat' }, false); buangFail(lama); mesej('E-invoice disimpan bersama resit ini.')
    } catch (x: any) { buangFail(naik); setRalat(x.message) } finally { setSibuk('') }
  }
  const baris = (n: string, v: string) => v ? <button className="salin" key={n} onClick={() => keKlip(v, n)} aria-label={`Salin ${n}`}><small>{n}</small><b>{v}</b>{salin === n ? <Check /> : <Copy />}</button> : null
  const d = pembeli && dataBorang(r, pembeli, e.untuk)
  return <Dialog tajuk={'E-invoice: ' + (r.kedai || 'resit')} tutup={tutup}><div className="isi einvois">
    <Pilih label="Minta atas nama" nilai={e.untuk} pilihan={UNTUK} tukar={v => T(e => { e.untuk = v })} />
    {kurang.length > 0 && <p className="belon coral">Profil {e.untuk} belum lengkap: {kurang.join(', ')}. <a href="#/tetapan" onClick={tutup}>Isi dalam Profil saya</a></p>}
    <h3>1. Buka borang kedai</h3>
    {sibuk && <p role="status">{sibuk}</p>}
    {e.pautan ? <><a className="btn kuning besar" href={e.pautan} target="_blank" rel="noopener noreferrer"><ExternalLink />Buka {hos(e.pautan)}</a><button className="pautan" onClick={() => T(e => { delete e.pautan })}>Link salah? Buang</button></>
      : !sibuk && <>{lain.length > 0 ? <><p>QR ini dijumpai, tapi mungkin bukan borang e-invoice:</p>{lain.map(s => <button key={s} className="btn" onClick={() => T(e => { e.pautan = s })}>Guna {hos(s)}</button>)}</> : <p className="lembut">Link e-invoice tak dijumpai pada resit ini.</p>}
        <PilihFail terima="image/*" pilih={([f]) => qrSendiri(f)} kelas="btn biru" anak={<><QrCode />Ambil gambar QR dari dekat</>} /><Medan label="Atau tampal link borang" nilai="" contoh="https://" tukar={s => { const h = pilihPautan([s]), u = h.utama ?? h.lain[0]; if (u) T(e => { e.pautan = u }) }} /></>}
    <h3>2. Semak maklumat resit</h3>
    <p className="lembut">Bacaan automatik boleh silap satu angka. Padankan dengan resit.</p>
    <div className="grid"><Medan label="No. invois / resit" nilai={e.noInvois ?? ''} tukar={s => T(e => { e.noInvois = s })} /><Medan label="ID kedai (jika ada)" nilai={e.idKedai ?? ''} tukar={s => T(e => { e.idKedai = s })} /><Medan label="Masa" jenis="time" nilai={e.masa ?? ''} tukar={s => T(e => { e.masa = s })} /></div>
    {d && <><h3>3. Isi borang</h3>
      <button className="btn mint" onClick={() => keKlip(JSON.stringify(d), 'auto')}>{salin === 'auto' ? <Check /> : <ClipboardCopy />}{salin === 'auto' ? 'Disalin. Buka borang, tekan penanda' : 'Salin untuk isi automatik'}</button>
      <p className="lembut">Perlu penanda <b>ClaimQuest isi</b>. Cara pasang ada dalam Profil saya. Tanpa penanda, ketik untuk salin satu-satu:</p>
      <div className="salinan">{baris('No. invois', d.noInvois)}{baris('ID kedai', d.idKedai)}{baris('Tarikh', dmy(d.tarikh))}{baris('Masa', d.masa)}{baris('Jumlah', d.jumlah)}{baris(e.untuk === 'syarikat' ? 'Nama syarikat' : 'Nama', d.nama)}{baris(e.untuk === 'syarikat' ? 'No. BRN' : 'No. IC', d.id)}{baris('No. TIN', d.tin)}{baris('No. SST', d.sst)}{baris('Alamat', d.alamat)}{baris('Poskod', d.poskod)}{baris('Bandar', d.bandar)}{baris('Negeri', d.negeri)}{baris('E-mel', d.emel)}{baris('Telefon', d.tel)}</div></>}
    <h3>4. Rekod</h3>
    <Pilih label="Status e-invoice" nilai={e.status} pilihan={Object.entries(STATUS) as [EInvoisResit['status'], string][]} tukar={v => T(e => { e.status = v })} />
    {e.muka.length > 0 && <><div className="muka">{e.muka.map((f, i) => <div key={f}><Gambar fail={f} alt={`E-invoice halaman ${i + 1}`} /></div>)}</div>
      <label className="tanda"><input type="checkbox" checked={!!e.dalamPdf} onChange={x => T(e => { e.dalamPdf = x.target.checked }, false)} />Masukkan dalam PDF claim</label>{e.untuk === 'individu' && <p className="lembut">E-invoice individu biasanya memaparkan no. IC dan alamat rumah.</p>}
      <button className="pautan" onClick={async () => { if (await tanya('Buang e-invoice ini?', 'Resit asal dan amaun kekal.', 'Buang')) { const f = [...e.muka, ...(e.asal ? [e.asal] : [])]; T(e => { e.muka = []; delete e.asal; e.status = 'diminta' }, false); buangFail(f) } }}><Trash2 />Buang fail e-invoice</button></>}
    <PilihFail terima="image/*,application/pdf" pilih={([f]) => terima(f)} kelas="btn" anak={<>{e.muka.length ? <FileText /> : <ImageUp />}{e.muka.length ? 'Ganti fail e-invoice' : 'Upload e-invoice yang diterima'}</>} />
    {ralat && <p className="teks-ralat" role="alert">{ralat}</p>}
  </div></Dialog>
}

/** Bahagian profil: maklumat pembeli bagi individu dan syarikat. */
export function ProfilEInvois({ s, U }: { s: Tetapan; U: (f: (x: Tetapan) => void) => void }) {
  const [u, setU] = useState<Untuk>('syarikat'), p = s.einvois?.[u] ?? pembeliKosong(), k = u === 'syarikat', kurang = semakPembeli(s.einvois?.[u], u), ada = Object.values(p).some(Boolean), a = useRef<HTMLAnchorElement>(null), [salin, setSalin] = useState(false)
  useEffect(() => { a.current?.setAttribute('href', PENANDA) }, [])
  const T = (f: (p: Pembeli) => void) => U(x => { x.einvois ??= { utama: 'syarikat', individu: pembeliKosong(), syarikat: pembeliKosong() }; f(x.einvois[u]) })
  const m = (n: keyof Pembeli, label: string, x: Partial<Parameters<typeof Medan>[0]> = {}) => <Medan label={label} nilai={p[n] ?? ''} tukar={v => T(p => { p[n] = v })} {...x} />
  return <><Pilih label="Maklumat untuk" nilai={u} pilihan={UNTUK} tukar={setU} />
    <div className="grid">{m('nama', k ? 'Nama syarikat' : 'Nama penuh (ikut IC)')}{m('id', k ? 'No. pendaftaran syarikat (BRN)' : 'No. IC', { contoh: k ? 'Contoh: 202001012345' : '12 angka' })}{m('tin', 'No. TIN', { contoh: k ? 'Bermula dengan C' : 'Bermula dengan IG' })}{k && m('sst', 'No. SST (jika ada)')}{m('alamat', 'Alamat', { lebar: true })}{m('poskod', 'Poskod')}{m('bandar', 'Bandar')}<Senarai label="Negeri" nilai={p.negeri} pilihan={[['', 'Pilih negeri'], ...NEGERI.map(n => [n, n] as const)]} tukar={v => T(p => { p.negeri = v })} />{m('emel', 'E-mel untuk terima e-invoice', { jenis: 'email' })}{m('tel', 'No. telefon', { jenis: 'tel' })}</div>
    {!k && !p.nama && s.nama && <button className="btn" onClick={() => T(p => { p.nama = s.nama; p.emel ||= s.emel })}>Guna nama dan e-mel profil</button>}
    {ada && (kurang.length ? <p className="teks-ralat">Belum lengkap: {kurang.join(', ')}</p> : <p className="lembut">Lengkap</p>)}
    <Pilih label="Biasanya minta atas nama" nilai={s.einvois?.utama ?? 'syarikat'} pilihan={UNTUK} tukar={v => U(x => { x.einvois ??= { utama: v, individu: pembeliKosong(), syarikat: pembeliKosong() }; x.einvois.utama = v })} />
    <details><summary>Pasang penanda isi automatik (sekali sahaja)</summary><ol className="catatan"><li><b>Komputer:</b> tunjukkan bar penanda (Ctrl+Shift+B), kemudian seret butang ini ke situ: <a ref={a} className="btn kuning" onClick={e => e.preventDefault()}>ClaimQuest isi</a></li><li><b>Telefon:</b> simpan mana-mana halaman sebagai penanda bernama ClaimQuest isi, kemudian edit alamatnya dan tampal kod ini: <button className="btn" onClick={() => navigator.clipboard.writeText(PENANDA).then(() => setSalin(true), () => {})}>{salin ? <Check /> : <Copy />}{salin ? 'Disalin' : 'Salin kod penanda'}</button></li><li>Pada borang e-invoice kedai, tekan penanda itu. Ia isi medan yang dikenali dan tak pernah menghantar borang.</li></ol></details></>
}
