import { useEffect, useRef, useState } from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { ArrowDown, ArrowUp, CircleAlert, CircleCheck, Download, FileText, Pencil, Printer, Share2, ZoomIn, ZoomOut } from 'lucide-react'
import { guna } from '../konteks'
import { jumlah, semak, type Halaman } from '../lib/model'
import { binaPdf, namaPdf, senaraiBukti } from '../lib/eksport'
import { bukaPdf, lukisMuka } from '../lib/pdfjs'
import { tandaSah } from '../lib/tanda'
import { dmy, hariIni } from '../lib/tarikh'
import { rm } from '../lib/wang'
import { Dialog, Ikon } from '../ui'
import robot from '../aset/robot.png'

type Drive = null | 'jalan' | 'ok' | 'demo' | { ralat: string }
const iso = (s: string) => { const d = new Date(s); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10) }
export function Eksport() {
  const { t, tetapan, ubah, ambil, mesej, bantu, stor, tambahFail, buangFail } = guna(), J = jumlah(t), isu = semak(t, tetapan), ralat = isu.filter(i => i.tahap === 'ralat'), amaran = isu.filter(i => i.tahap === 'amaran'), bukti = senaraiBukti(t)
  const [maju, setMaju] = useState(''), [pdf, setPdf] = useState<{ u: Uint8Array; draf: boolean } | null>(null), [sahkan, setSahkan] = useState(false), [drive, setDrive] = useState<Drive>(null)
  // PDF akhir masuk ke folder claim dalam Drive; versi lama diganti selepas yang baharu selamat.
  const keDrive = async (u: Uint8Array) => {
    if (stor.demo) return setDrive('demo')
    setDrive('jalan'); const lama = t.pdfDrive?.fail
    try { const f = await tambahFail(new Blob([u as BlobPart], { type: 'application/pdf' }), namaPdf(t).replace(/\.pdf$/, '')); ubah(t => { t.pdfDrive = { fail: f, pada: new Date().toISOString() } }, true); if (lama) buangFail([lama]); setDrive('ok') } catch (e: any) { setDrive({ ralat: e.message }) }
  }
  const jana = async (draf: boolean) => { setSahkan(false); setMaju('Menyediakan PDF…'); try { const x = structuredClone(t); if (!draf && !t.tanpaTanda && tandaSah(tetapan.tandatangan) && !t.borang.tarikhTandatangan) { x.borang.tarikhTandatangan = hariIni(); ubah(t => { t.borang.tarikhTandatangan = x.borang.tarikhTandatangan }) } const u = await binaPdf(x, tetapan, ambil, { draf, kemajuan: (i, n) => setMaju(`Menyusun bukti ${i + 1} daripada ${n}…`) }); setPdf({ u, draf }); setDrive(null); if (!draf) void keDrive(u) } catch (e: any) { mesej('PDF gagal dijana. ' + (e.message ?? '')) } finally { setMaju('') } }
  const bil = (h: Halaman, re?: RegExp) => isu.filter(i => i.ke === h && (!re || re.test(i.mesej))).length
  const senarai: [string, string, Halaman, number, boolean][] = [['Borang tuntutan', 'borang', 'borang', bil('borang'), true], ['Peta laluan', 'peta', 'laluan', bil('laluan'), !!t.laluan.length], ['Tol TNG', 'tol', 'tol', bil('tol'), !!t.tol.length], ['Resit makan', 'makan', 'resit', t.resit.filter(r => r.kategori === 'makan').length ? bil('resit', /^(?!.*parking|Resit hotel ).*/) : 0, t.resit.some(r => r.kategori === 'makan')], ['Resit parking', 'parking', 'resit', bil('resit', /parking/), t.resit.some(r => r.kategori === 'parking')], ['Resit hotel', 'hotel', 'resit', bil('resit', /^Resit hotel /), t.resit.some(r => r.kategori === 'hotel')]]
  const gerak = (i: number, d: number) => ubah(t => { const a = bukti.map(b => b.kunci); [a[i], a[i + d]] = [a[i + d], a[i]]; t.susunan = a })
  const privasi = (k: 'dompet' | 'baki' | 'lain', n: string) => <label className="tanda"><input type="checkbox" checked={t.privasi[k]} onChange={e => ubah(t => { t.privasi[k] = e.target.checked })} />{n}</label>
  return <>
    <div className="kepala"><h1>Semak tuntutan</h1><button className="btn biru" onClick={() => bantu('semak')}><Ikon n="bintang" z={1} />Semak dengan AI</button></div>
    <div className="dua eksport"><div>
      <ul className="semakan">{senarai.map(([n, i, h, b, ada]) => <li key={n} className={!ada ? '' : b ? 'coral' : 'mint'}><a href={'#/' + h}><Ikon n={i} z={1.5} /><b>{n}</b><span>{!ada ? 'Tiada item' : b ? <><CircleAlert />{b} perlu disemak</> : <><CircleCheck />Lengkap</>}</span><Pencil /></a></li>)}</ul>
      {isu.length > 0 && <section className="kad"><h2>Perlu disemak</h2><ul className="isu">{[...ralat, ...amaran].map((i, n) => <li key={n}><span className={'pil ' + (i.tahap === 'ralat' ? 's-ralat' : 's-perlu-semakan')}>{i.tahap === 'ralat' ? 'Wajib' : 'Semak'}</span><span>{i.mesej}</span><a href={'#/' + i.ke}>Betulkan</a></li>)}</ul></section>}
      {bukti.length > 0 && <details className="kad"><summary>Susunan bukti dalam PDF ({bukti.length})</summary><ol className="susun">{bukti.map((b, i) => <li key={b.kunci}><span>{b.nama}</span><button className="bulat kecil" aria-label={'Naikkan ' + b.nama} disabled={!i} onClick={() => gerak(i, -1)}><ArrowUp /></button><button className="bulat kecil" aria-label={'Turunkan ' + b.nama} disabled={i === bukti.length - 1} onClick={() => gerak(i, 1)}><ArrowDown /></button></li>)}</ol>{t.susunan.length > 0 && <button className="pautan" onClick={() => ubah(t => { t.susunan = [] })}>Kembali ke susunan borang</button>}</details>}
      {t.penyata.length > 0 && <details className="kad" open><summary>Privasi penyata TNG</summary>{privasi('dompet', 'Sembunyikan Wallet ID')}{privasi('baki', 'Sembunyikan baki dompet')}{privasi('lain', 'Sembunyikan transaksi yang tak dituntut')}</details>}
    </div><div>
      <dl className="jumlah kad"><div><dt>Subtotal</dt><dd>{rm(J.subtotal)}</dd></div><div><dt>Dibayar syarikat</dt><dd>{rm(t.bayaranSyarikat)}</dd></div><div className="akhir"><dt>Jumlah bersih</dt><dd>{rm(J.bersih)}</dd></div></dl>
      <div className="robot"><img className="px" src={robot} width={108} height={124} alt="" /><div className={'belon ' + (isu.length ? 'coral' : 'mint')}>{ralat.length ? `${ralat.length} perkara wajib belum lengkap.` : amaran.length ? `${amaran.length} perkara perlu disahkan sebelum eksport.` : 'Sedia untuk dicetak.'}</div></div>
      {maju ? <p role="status" className="sibuk">{maju}</p> : <><button className="btn kuning besar" disabled={ralat.length > 0} onClick={() => amaran.length ? setSahkan(true) : jana(false)}><Ikon n="pdf" z={1} />Jana PDF akhir</button><button className="btn besar" onClick={() => jana(true)}><FileText />Pratonton draf</button></>}
      {t.pdfDrive && <p className="lembut">{t.pdfDrive.lapuk ? 'Claim ini diubah selepas PDF disimpan dalam Drive. Jana PDF akhir semula untuk menggantikannya.' : `PDF akhir disimpan dalam folder claim di Drive pada ${dmy(iso(t.pdfDrive.pada))}.`}</p>}
    </div></div>
    {sahkan && <Pengesahan a={amaran.map(i => i.mesej)} tutup={() => setSahkan(false)} ya={() => jana(false)} />}
    {pdf && <Pratonton {...pdf} nama={(pdf.draf ? 'DRAF ' : '') + namaPdf(t)} tutup={() => setPdf(null)} drive={drive} cubaDrive={() => keDrive(pdf.u)} guna={() => { if (!pdf.draf) ubah(t => { t.dieksport = new Date().toISOString() }, true) }} />}
  </>
}
function Pengesahan({ a, tutup, ya }: { a: string[]; tutup: () => void; ya: () => void }) {
  const [v, setV] = useState(false)
  return <Dialog tajuk="Sahkan pengecualian" tutup={tutup}><div className="isi"><p>PDF akan dijana dengan perkara berikut masih terbuka:</p><ul className="catatan">{a.map((x, i) => <li key={i}>{x}</li>)}</ul><label className="tanda"><input type="checkbox" checked={v} onChange={e => setV(e.target.checked)} />Saya sudah semak dan mahu teruskan.</label><div className="butang"><button className="btn" onClick={tutup}>Kembali</button><button className="btn kuning" disabled={!v} onClick={ya}>Jana PDF akhir</button></div></div></Dialog>
}
function Pratonton({ u, draf, nama, tutup, drive, cubaDrive, guna: tanda }: { drive: Drive; cubaDrive: () => void; u: Uint8Array; draf: boolean; nama: string; tutup: () => void; guna: () => void }) {
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null), [z, setZ] = useState(1), [url, setUrl] = useState(''), fail = useRef(new File([u as BlobPart], nama, { type: 'application/pdf' })), bingkai = useRef<HTMLIFrameElement>(null)
  useEffect(() => { let d: PDFDocumentProxy | undefined, hidup = true; const x = URL.createObjectURL(fail.current); setUrl(x); void bukaPdf(u).then(y => { d = y; if (hidup) setDoc(y); else void y.loadingTask.destroy() }); return () => { hidup = false; void d?.loadingTask.destroy(); URL.revokeObjectURL(x) } }, [u])
  const cetak = () => {
    tanda()
    // Telefon tak boleh mencetak PDF dari iframe: buka fail yang sama dalam pemapar PDF peranti.
    if (matchMedia('(pointer: coarse)').matches || !navigator.pdfViewerEnabled) { if (!open(url, '_blank')) location.assign(url); return }
    const b = bingkai.current!; b.onload = () => { try { b.contentWindow!.focus(); b.contentWindow!.print() } catch { open(url, '_blank') } }; b.src = url
  }
  const kongsi = navigator.canShare?.({ files: [fail.current] })
  return <Dialog tajuk={draf ? 'Pratonton draf' : 'Pratonton PDF'} tutup={tutup} penuh><div className="pratonton">
    <div className="alat"><button className="bulat" aria-label="Kecilkan" disabled={z <= .5} onClick={() => setZ(z - .25)}><ZoomOut /></button><output>{Math.round(z * 100)}%</output><button className="bulat" aria-label="Besarkan" disabled={z >= 2.5} onClick={() => setZ(z + .25)}><ZoomIn /></button><span>{doc ? `${doc.numPages} halaman` : 'Memuatkan…'}</span></div>
    <div className="kertas" tabIndex={0} aria-label="Halaman PDF">{doc && Array.from({ length: doc.numPages }, (_, i) => <MukaPdf key={i} doc={doc} n={i + 1} z={z} />)}</div>
    <div className="kaki-pdf">{drive && <p role="status" className={typeof drive === 'object' ? 'teks-ralat' : 'lembut'}>{drive === 'jalan' ? 'Menyimpan salinan ke Google Drive…' : drive === 'ok' ? 'Salinan dah disimpan dalam folder claim di Google Drive.' : drive === 'demo' ? 'Mod demo: PDF tak dihantar ke Google Drive.' : <>PDF belum masuk Drive. {drive.ralat} <button className="pautan" onClick={cubaDrive}>Cuba lagi</button></>}</p>}<div className="butang"><a className="btn kuning" href={url} download={nama} onClick={tanda}><Download />Simpan PDF</a><button className="btn navy" onClick={cetak}><Printer />Cetak</button>{kongsi && <button className="btn" onClick={() => { tanda(); navigator.share({ files: [fail.current], title: nama }).catch(() => {}) }}><Share2 />Kongsi</button>}</div></div>
    <iframe ref={bingkai} title="Cetak PDF" className="sr" tabIndex={-1} /></div></Dialog>
}
function MukaPdf({ doc, n, z }: { doc: PDFDocumentProxy; n: number; z: number }) {
  const r = useRef<HTMLCanvasElement>(null)
  useEffect(() => { let hidup = true; lukisMuka(doc, n, 1300).then(k => { const c = r.current; if (!hidup || !c) return; c.width = k.width; c.height = k.height; c.getContext('2d')!.drawImage(k, 0, 0) }).catch(() => {}); return () => { hidup = false } }, [doc, n])
  return <canvas ref={r} role="img" aria-label={`Halaman ${n}`} style={{ width: `calc(min(100%, 760px) * ${z})` }} />
}
