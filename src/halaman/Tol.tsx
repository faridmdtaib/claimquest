import { useState, type FormEvent } from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { FileInput, Plus, Trash2 } from 'lucide-react'
import { guna } from '../konteks'
import { arahSilap, cadangArahTol, idBaru, jumlah, padanTol, susunTol, type Arah, type Tol } from '../lib/model'
import { bacaTng, bukaPdf, lukisMuka, PerluKata } from '../lib/pdfjs'
import type { HasilMuka, Transaksi } from '../lib/tng'
import { keBlob } from '../lib/imej'
import { keSen, rm, teksSen } from '../lib/wang'
import { dmy } from '../lib/tarikh'
import { Dialog, Kosong, Medan, MedanNombor, Pilih, PilihFail } from '../ui'

export function TolHal() {
  const { t, ubah, mesej, tanya, tetapan } = guna(), silap = arahSilap(t, tetapan).tol
  const [kunci, setKunci] = useState<{ fail: File; ralat: string } | null>(null), [hasil, setHasil] = useState<{ nama: string; doc: PDFDocumentProxy; muka: HasilMuka[] } | null>(null), [sibuk, setSibuk] = useState(false)
  const buka = async (fail: File, kata?: string) => {
    if (fail.size > 20e6) return mesej('Fail terlalu besar (had 20 MB).')
    setSibuk(true)
    try { const doc = await bukaPdf(await fail.arrayBuffer(), kata), muka = await bacaTng(doc); setKunci(null); if (!muka.some(m => m.tx.length)) { void doc.loadingTask.destroy(); return mesej('Tiada transaksi dijumpai. Pastikan ini penyata transaksi eWallet TNG, atau tambah tol sendiri.') } setHasil({ nama: fail.name, doc, muka }) }
    catch (e: any) { if (e instanceof PerluKata) setKunci({ fail, ralat: e.salah ? e.message : '' }); else { setKunci(null); mesej(e.message) } } finally { setSibuk(false) }
  }
  const U = (id: string, f: (x: Tol) => void) => ubah(t => { f(t.tol.find(x => x.id === id)!) })
  return <>
    <div className="kepala"><h1>Tol TNG</h1><PilihFail terima="application/pdf,.pdf" pilih={([f]) => buka(f)} kelas="btn kuning" anak={<><FileInput />{sibuk && !kunci ? 'Membaca…' : 'Import PDF TNG'}</>} /></div>
    <p className="lembut">PDF dibuka pada peranti ini. Kata laluan PDF tak disimpan dan tak dihantar.</p>
    {silap.length > 0 && <div className="belon coral jemput"><span>{silap.map(x => x.plaza).join(', ')} ditanda Balik, tetapi masanya sebelum perjalanan balik.</span><button className="btn" onClick={() => { const id = silap.map(x => x.id), set = (a: Arah) => ubah(t => { for (const x of t.tol) if (id.includes(x.id)) x.arah = a }); set('P'); mesej('Ditukar kepada Pergi (P).', () => set('B')) }}>Tukar ke P</button></div>}
    {t.tol.length ? <section className="kad">{susunTol(t.tol).map(x => <div className="baris-tol" key={x.id}>
      <Medan label="Tarikh" jenis="date" nilai={x.tarikh} tukar={s => U(x.id, y => { y.tarikh = s })} /><Medan label="Masa" jenis="time" nilai={x.masa} tukar={s => U(x.id, y => { y.masa = s })} /><Medan label="Lebuh raya - plaza" nilai={x.plaza} tukar={s => U(x.id, y => { y.plaza = s })} />
      <Pilih label="Arah" nilai={x.arah} pilihan={[['P', 'P'], ['B', 'B']]} tukar={(v: Arah) => U(x.id, y => { y.arah = v })} /><MedanNombor label="Amaun" awal="RM" nilai={x.sen} format={teksSen} urai={keSen} tukar={n => U(x.id, y => { y.sen = n })} />
      <span className={'pil ' + (x.penyata ? 's-sedia' : 's-perlu-semakan')}>{x.penyata ? 'Ada penyata' : 'Tiada bukti'}</span><button className="bulat" aria-label={'Padam tol ' + x.plaza} onClick={async () => { if (await tanya('Padam tol?', `${x.plaza} ${rm(x.sen)}`, 'Padam')) ubah(t => { t.tol = t.tol.filter(y => y.id !== x.id) }) }}><Trash2 /></button></div>)}</section>
      : <Kosong n="tng" tajuk="Belum ada tol"><p>Dalam apps TNG eWallet, eksport sejarah transaksi sebagai PDF, kemudian import di sini.</p></Kosong>}
    <button className="btn" onClick={() => ubah(t => { t.tol.push({ id: idBaru(), tarikh: t.borang.tarikh, masa: '', plaza: '', arah: 'P', sen: 0, ref: '' }) })}><Plus />Tambah tol sendiri</button>
    {!!t.tol.length && <p className="jalur-jumlah"><span>{t.tol.length} transaksi</span><b>{rm(jumlah(t).tol)}</b></p>}
    {kunci && <DialogKunci ralat={kunci.ralat} sibuk={sibuk} tutup={() => setKunci(null)} buka={k => buka(kunci.fail, k)} />}
    {hasil && <DialogPilih {...hasil} tutup={() => { void hasil.doc.loadingTask.destroy(); setHasil(null) }} />}
  </>
}
function DialogKunci({ ralat, sibuk, tutup, buka }: { ralat: string; sibuk: boolean; tutup: () => void; buka: (k: string) => void }) {
  const [k, setK] = useState('')
  return <Dialog tajuk="PDF berkunci" tutup={tutup}><form className="isi" onSubmit={(e: FormEvent) => { e.preventDefault(); if (k) buka(k) }}><p>Masukkan kata laluan penyata TNG. Ini bukan kata laluan log masuk ClaimQuest.</p><Medan label="Kata laluan PDF" jenis="password" auto="off" nilai={k} tukar={setK} ralat={ralat || undefined} /><button className="btn kuning besar" disabled={sibuk || !k}>{sibuk ? 'Membuka…' : 'Buka penyata'}</button></form></Dialog>
}
function DialogPilih({ nama, doc, muka, tutup }: { nama: string; doc: PDFDocumentProxy; muka: HasilMuka[]; tutup: () => void }) {
  const { t, ubah, tambahFail, mesej, buangFail } = guna(), semua = muka.flatMap(m => m.tx), hari = new Set([t.borang.tarikh, ...t.laluan.map(l => l.tarikh)])
  const sah = (x: Transaksi) => { const y = padanTol({ ...x, plaza: x.keterangan }, t.tol); return y }
  const [pilih, setPilih] = useState(() => new Set(semua.filter(x => x.tol && hari.has(x.tarikh) && !sah(x)?.penyata).map(x => x.baris)))
  // Cadangan sahaja. Pengguna boleh tukar di sini.
  const [arah, setArah] = useState<Record<string, Arah>>(() => { const a = semua.filter(x => x.tol), c = cadangArahTol(a); return Object.fromEntries(semua.map(x => [x.baris, sah(x)?.arah ?? c[a.indexOf(x)] ?? 'P'])) })
  const [lain, setLain] = useState(false), [sibuk, setSibuk] = useState(false)
  const papar = semua.filter(x => lain || x.tol && hari.has(x.tarikh)), P = semua.filter(x => pilih.has(x.baris)), jum = P.reduce((a, x) => a + x.sen, 0)
  const tambah = async () => {
    setSibuk(true); const naik: string[] = []
    try {
      const id = idBaru(), mukaGuna = [...new Set(P.map(x => x.muka))], simpan: { fail: string; kotak: HasilMuka['kotak'] }[] = []
      for (const n of mukaGuna) { const f = await tambahFail(await keBlob(await lukisMuka(doc, n + 1, 1700), 'image/png'), `Penyata TNG ${n + 1}`); naik.push(f); simpan.push({ fail: f, kotak: muka[n].kotak }) }
      const buang: string[] = []
      ubah(t => {
        t.penyata.push({ id, nama, muka: simpan })
        for (const x of P) { const y = padanTol({ ...x, plaza: x.keterangan }, t.tol); if (y) Object.assign(y, { ref: x.ref, masa: x.masa, penyata: id, baris: x.baris, arah: arah[x.baris] }); else t.tol.push({ id: idBaru(), tarikh: x.tarikh, masa: x.masa, plaza: x.keterangan, arah: arah[x.baris], sen: x.sen, ref: x.ref, penyata: id, baris: x.baris }) }
        for (const p of t.penyata) if (!t.tol.some(x => x.penyata === p.id)) buang.push(...p.muka.map(m => m.fail)); t.penyata = t.penyata.filter(p => t.tol.some(x => x.penyata === p.id))
      })
      if (buang.length) buangFail(buang); mesej(`${P.length} tol disimpan.`); tutup()
    } catch (e: any) { buangFail(naik); mesej(e.message); setSibuk(false) }
  }
  return <Dialog tajuk="Pilih transaksi" tutup={tutup}><div className="isi"><p className="lembut">{nama}: {semua.length} transaksi. Hanya tol yang berjaya pada tarikh perjalanan ({[...hari].filter(Boolean).map(dmy).join(', ')}) dicadangkan.</p>
    {papar.length ? <ul className="transaksi">{papar.map(x => { const s = sah(x), bukti = !!s?.penyata; return <li key={x.baris}><label><input type="checkbox" checked={pilih.has(x.baris)} disabled={bukti} onChange={e => setPilih(p => { const n = new Set(p); if (e.target.checked) n.add(x.baris); else n.delete(x.baris); return n })} /><span><b>{x.keterangan || x.jenis}</b><small>{dmy(x.tarikh)} {x.masa}{!x.tol && `, ${x.jenis}, bukan tol`}{bukti ? ', sudah ditambah' : s ? ', akan dipadankan dengan baris sedia ada' : ''}</small></span></label><button className="arah" aria-label={`Arah ${x.keterangan}: ${arah[x.baris] === 'P' ? 'pergi' : 'balik'}. Tekan untuk tukar.`} disabled={bukti} onClick={() => setArah(a => ({ ...a, [x.baris]: a[x.baris] === 'P' ? 'B' : 'P' }))}>{arah[x.baris]}</button><b className="wang">{rm(x.sen)}</b></li> })}</ul> : <p>Tiada tol pada tarikh perjalanan. Semak tarikh dalam Borang atau papar semua transaksi.</p>}
    <label className="tanda"><input type="checkbox" checked={lain} onChange={e => setLain(e.target.checked)} />Papar semua transaksi</label>
    <p className="jalur-jumlah"><span>P = pergi, B = balik. Tekan untuk tukar.</span><b>{rm(jum)}</b></p>
    <button className="btn kuning besar" disabled={!P.length || sibuk} onClick={tambah}>{sibuk ? 'Menyimpan…' : `Tambah ${P.length} tol`}</button></div></Dialog>
}
