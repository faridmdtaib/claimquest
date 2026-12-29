import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { ArrowLeft, Camera, Flashlight, Image, Maximize, Plus, RotateCw, Save, Scan, X } from 'lucide-react'
import { guna } from '../konteks'
import { idBaru, malam, type Resit } from '../lib/model'
import { tapis } from '../lib/ai'
import { tekaResit } from '../lib/bacaResit'
import { bukaPdf, lukisMuka, teksMuka } from '../lib/pdfjs'
import { bucuSah } from '../lib/kesan'
import { cariBucu, keBlob, keKanvas, penuh, proses, putar, type Kontras, type Titik } from '../lib/imej'
import { ocr } from '../lib/ocr'
import { keSen, nilai, rm } from '../lib/wang'
import { dmy } from '../lib/tarikh'
import { Pilih, PilihFail, Senarai } from '../ui'
import { BorangResit } from './BorangResit'
import robot from '../aset/robot-biasa.png'

interface Muka { siap: Blob; asal?: Blob; teks?: string }
/** teks: teks asal PDF, lebih tepat daripada OCR. */
type Giliran = { b: Blob; bucu: Titik[]; teks?: string; nota?: string }
const JUMPA = 'Bucu resit dijumpai. Tarik bucu jika perlu dibetulkan.', TIADA = 'Bucu tak dapat dipastikan. Tarik empat bucu ke hujung resit.'
export function Imbas({ resit: sasaran, kamera, tutup }: { resit?: string; kamera?: boolean; tutup: () => void }) {
  const { t, ubah, tambahFail, mesej, buangFail, tanya } = guna()
  const [tahap, setTahap] = useState<'kamera' | 'pilih' | 'sunting' | 'semak'>(kamera ? 'kamera' : 'pilih'), [g, setG] = useState<Giliran[]>([]), [muka, setMuka] = useState<Muka[]>([]), [sibuk, setSibuk] = useState('')
  const terima = async (f: File[]) => {
    setSibuk('Membuka fail…'); const o: Giliran[] = []
    for (const x of f.slice(0, 20)) try {
      if (x.size > 25e6) throw new Error('terlalu besar (had 25 MB)')
      if (x.type === 'application/pdf' || /\.pdf$/i.test(x.name)) { const d = await bukaPdf(await x.arrayBuffer()); for (let n = 1; n <= Math.min(d.numPages, 20); n++) o.push({ b: await keBlob(await lukisMuka(d, n, 1800), 'image/jpeg', .92), bucu: penuh(), teks: await teksMuka(d, n).catch(() => '') }); void d.loadingTask.destroy() }
      else { const k = await keKanvas(x), p = cariBucu(k, 480, 18, false); o.push({ b: await keBlob(k, 'image/jpeg', .9), bucu: p ?? penuh(), nota: p ? JUMPA : undefined }) }
    } catch (e: any) { mesej(`${x.name}: ${e.message}`) }
    setSibuk(''); if (o.length) { setG(a => [...o, ...a]); setTahap('sunting') }
  }
  const muatNaik = async (m: Muka[], nama: string) => { const naik: string[] = []; try { const o = []; for (const x of m) { const fail = await tambahFail(x.siap, nama); naik.push(fail); const asal = x.asal && await tambahFail(x.asal, nama + ' (asal)'); if (asal) naik.push(asal); o.push(asal ? { fail, asal } : { fail }) } return o } catch (e) { buangFail(naik); throw e } }
  const siapSunting = async (m: Muka) => {
    const semua = [...muka, { ...m, teks: g[0].teks }], baki = g.slice(1); setMuka(semua); setG(baki)
    if (!sasaran) return setTahap('semak')
    if (baki.length) return
    setSibuk('Menyimpan resit…')
    try { const o = await muatNaik(semua, 'Resit'); ubah(t => { t.resit.find(r => r.id === sasaran)?.muka.push(...o) }); mesej('Bukti dilampirkan pada baris sedia ada.'); tutup() } catch (e: any) { setSibuk(''); setMuka(muka); setG(g); mesej(e.message) }
  }
  const simpan = async (r: Resit, padan: string) => {
    setSibuk('Menyimpan resit…')
    try {
      const o = await muatNaik(muka, `Resit ${r.kategori} ${r.tarikh}`)
      ubah(t => { const lama = t.resit.find(x => x.id === padan); if (lama) Object.assign(lama, r, { id: lama.id, muka: [...lama.muka, ...o] }); else t.resit.push({ ...r, muka: o }) })
      setMuka([]); mesej(padan ? 'Resit dipautkan, tiada caj baharu ditambah.' : 'Resit disimpan.'); if (g.length) setTahap('sunting'); else tutup()
    } catch (e: any) { mesej(e.message) } finally { setSibuk('') }
  }
  const batal = async () => { if ((muka.length || g.length) && !await tanya('Tinggalkan imbasan?', 'Gambar yang belum disimpan akan dibuang.', 'Tinggalkan')) return; tutup() }
  useEffect(() => { document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = '' } }, [])
  if (tahap === 'kamera') return <Kamera tutup={batal} fail={terima} sibuk={sibuk} tangkap={x => { setG(a => [x, ...a]); setTahap('sunting') }} />
  return <div className="imbas"><header><button className="bulat" aria-label="Kembali" onClick={batal}><ArrowLeft /></button><h1>{tahap === 'sunting' ? 'Kemaskan gambar' : tahap === 'semak' ? 'Semak resit' : 'Tambah resit'}</h1>{g.length > (tahap === 'sunting' ? 1 : 0) && <span className="pil">{g.length - (tahap === 'sunting' ? 1 : 0)} lagi</span>}</header>
    {sibuk ? <p className="sibuk" role="status">{sibuk}</p> : null}
    <div className="imbas-isi" hidden={!!sibuk}>
      {tahap === 'pilih' && <div className="kad pilih-sumber"><PilihFail terima="image/*,application/pdf" banyak pilih={terima} kelas="btn kuning besar" anak={<><Image />Pilih gambar atau PDF</>} /><button className="btn besar" onClick={() => setTahap('kamera')}><Camera />Guna kamera</button><p className="lembut">Boleh pilih beberapa fail serentak. Setiap halaman PDF disemak sebagai satu resit.</p></div>}
      {tahap === 'sunting' && g[0] && <Sunting key={g.length + ':' + muka.length} {...g[0]} siap={siapSunting} semula={() => { setG(g.slice(1)); setTahap('kamera') }} />}
      {tahap === 'semak' && <Semak muka={muka} baki={g.length} simpan={simpan} semula={() => { setMuka([]); setTahap('kamera') }} tambah={() => setTahap(g.length ? 'sunting' : 'kamera')} t={t} />}
    </div></div>
}

function Kamera({ tutup, tangkap, fail, sibuk }: { tutup: () => void; tangkap: (g: Giliran) => void; fail: (f: File[]) => void; sibuk: string }) {
  const v = useRef<HTMLVideoElement>(null), p = useRef<HTMLDivElement>(null), s = useRef<MediaStream | null>(null), [ralat, setRalat] = useState(''), [sedia, setSedia] = useState(false), [lampu, setLampu] = useState<boolean | null>(null), [nampak, setNampak] = useState<Titik[] | null>(null), [ambilan, setAmbilan] = useState(false), kini = useRef<Titik[] | null>(null)
  // Video dipapar object-fit: cover; kira kedudukan sebenar gambar pada skrin.
  const papar = () => { const e = v.current!, w = e.clientWidth, h = e.clientHeight, z = Math.max(w / e.videoWidth, h / e.videoHeight); return { z, w, h, ox: (w - e.videoWidth * z) / 2, oy: (h - e.videoHeight * z) / 2, W: e.videoWidth * z, H: e.videoHeight * z } }
  useEffect(() => {
    let hidup = true
    ;(async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw 0
        const m = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 2560 }, height: { ideal: 1440 } }, audio: false })
        if (!hidup) return m.getTracks().forEach(x => x.stop())
        s.current = m; v.current!.srcObject = m; await v.current!.play(); setSedia(true)
        if ((m.getVideoTracks()[0].getCapabilities?.() as any)?.torch) setLampu(false)
      } catch (e: any) { if (hidup) setRalat(e?.name === 'NotAllowedError' ? 'Akses kamera ditolak. Benarkan kamera dalam tetapan pelayar, atau pilih gambar.' : 'Kamera tak dapat dibuka pada peranti ini. Pilih gambar atau PDF.') }
    })()
    return () => { hidup = false; s.current?.getTracks().forEach(x => x.stop()) }
  }, [])
  // Cari resit beberapa kali sesaat. Peranti perlahan dapat rehat lebih lama antara cubaan.
  useEffect(() => {
    if (!sedia || sibuk || ambilan) return; let id = 0, tiada = 0
    const cari = () => {
      const mula = performance.now(); let p: Titik[] | null = null; if (!document.hidden) try { p = cariBucu(v.current!, 400) } catch { /* bingkai belum sedia */ }
      const l = kini.current
      if (p) { tiada = 0; const dekat = l?.every((q, i) => Math.hypot(q.x - p![i].x, q.y - p![i].y) < .08); kini.current = dekat ? p.map((q, i) => ({ x: l![i].x + (q.x - l![i].x) * .55, y: l![i].y + (q.y - l![i].y) * .55 })) : p }
      else if (++tiada > 2) kini.current = null
      if (kini.current !== l) setNampak(kini.current && (({ W, H, ox, oy }) => kini.current!.map(q => ({ x: q.x * W + ox, y: q.y * H + oy })))(papar()))
      id = window.setTimeout(cari, Math.max(140, (performance.now() - mula) * 2))
    }
    id = window.setTimeout(cari, 200); return () => clearTimeout(id)
  }, [sedia, sibuk, ambilan])
  const suluh = async () => { const n = !lampu; try { await s.current!.getVideoTracks()[0].applyConstraints({ advanced: [{ torch: n } as any] }); setLampu(n) } catch { setLampu(null) } }
  const ambil = async () => {
    setAmbilan(true); const e = v.current!, k = document.createElement('canvas'), q = Math.min(1, 2400 / Math.max(e.videoWidth, e.videoHeight)); k.width = e.videoWidth * q; k.height = e.videoHeight * q; k.getContext('2d')!.drawImage(e, 0, 0, k.width, k.height)
    const p0 = cariBucu(k) ?? kini.current; if (p0) return tangkap({ b: await keBlob(k, 'image/jpeg', .9), bucu: p0, nota: JUMPA })
    // Tak jumpa: guna bingkai panduan pada skrin.
    const V = e.getBoundingClientRect(), G = p.current!.getBoundingClientRect(), { ox, oy, W, H } = papar(), had = (n: number) => Math.min(1, Math.max(0, n)), f = (x: number, y: number) => ({ x: had((x - V.left - ox) / W), y: had((y - V.top - oy) / H) })
    tangkap({ b: await keBlob(k, 'image/jpeg', .9), bucu: [f(G.left, G.top), f(G.right, G.top), f(G.right, G.bottom), f(G.left, G.bottom)], nota: TIADA })
  }
  return <div className="kamera" role="dialog" aria-modal="true" aria-label="Imbas resit"><header><button className="bulat" aria-label="Tutup kamera" onClick={tutup}><X /></button><h1>Imbas resit</h1><span /></header>
    <div className="pandangan">{(ralat || sibuk) && <p role="alert">{sibuk || ralat}</p>}{!ralat && <><video ref={v} playsInline muted />{nampak && <svg className="garis-resit" aria-hidden="true"><polygon points={nampak.map(q => q.x + ',' + q.y).join(' ')} />{nampak.map((q, i) => <circle key={i} cx={q.x} cy={q.y} r={9} />)}</svg>}<div className="panduan" ref={p} style={{ visibility: nampak ? 'hidden' : undefined }}><i /><i /><i /><i /></div><p className="petua" role="status"><Scan size={20} />{nampak ? 'Resit dijumpai. Tangkap sekarang.' : 'Halakan ke resit, nampak semua bucu'}</p></>}</div>
    <footer><PilihFail terima="image/*,application/pdf" banyak pilih={fail} kelas="kawalan" anak={<><Image />Galeri / PDF</>} /><button className="tangkap" aria-label="Tangkap gambar" disabled={!sedia || ambilan} onClick={ambil} />{lampu === null ? <span className="kawalan" /> : <button className="kawalan" aria-pressed={lampu} onClick={suluh}><Flashlight />Lampu suluh</button>}</footer></div>
}

/** Kanta pembesar semasa menarik bucu. Duduk di sebelah bertentangan supaya jari tak menutupnya. */
function Kanta({ k, bucu, i, kotak }: { k: HTMLCanvasElement; bucu: Titik[]; i: number; kotak: HTMLElement }) {
  const c = useRef<HTMLCanvasElement>(null), S = 136, r = kotak.getBoundingClientRect(), p = bucu[i], tengah = r.left + r.width / 2
  const kiri = p.x < .5 ? Math.min(innerWidth - S - 10, Math.max(tengah, r.right - S)) : Math.max(10, Math.min(tengah - S, r.left)), Y = r.top + p.y * r.height, atas = Math.max(8, Math.min(innerHeight - S - 8, Y - S - 24))
  useLayoutEffect(() => {
    const e = c.current!, q = Math.min(3, devicePixelRatio || 1), n = e.width = e.height = Math.round(S * q), g = e.getContext('2d')!, z = 3 * r.width / k.width * q, x = p.x * k.width, y = p.y * k.height, T = (t: Titik): [number, number] => [(t.x * k.width - x) * z + n / 2, (t.y * k.height - y) * z + n / 2]
    g.fillStyle = '#101630'; g.fillRect(0, 0, n, n); g.drawImage(k, n / 2 - x * z, n / 2 - y * z, k.width * z, k.height * z)
    g.lineWidth = 2 * q; g.strokeStyle = '#13a06f'; g.beginPath(); g.moveTo(...T(bucu[(i + 3) % 4])); g.lineTo(n / 2, n / 2); g.lineTo(...T(bucu[(i + 1) % 4])); g.stroke()
    g.lineWidth = 1.5 * q; g.strokeStyle = '#e0302c'; g.beginPath(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(n / 2 + a * 4 * q, n / 2 + b * 4 * q); g.lineTo(n / 2 + a * 13 * q, n / 2 + b * 13 * q) } g.stroke()
  })
  return <canvas ref={c} className="kanta" aria-hidden="true" style={{ left: kiri, top: atas, width: S, height: S }} />
}
function Sunting({ b, bucu: awal, nota: nota0, siap, semula }: Giliran & { siap: (m: Muka) => void; semula: () => void }) {
  const [k, setK] = useState<HTMLCanvasElement | null>(null), [bucu, setBucu] = useState(awal), [kontras, setKontras] = useState<Kontras>('asal'), [url, setUrl] = useState(''), kotak = useRef<HTMLDivElement>(null), seret = useRef(-1), [sibuk, setSibuk] = useState(false), [pusing, setPusing] = useState(0), [nota, setNota] = useState(nota0), [aktif, setAktif] = useState(-1), beza = useRef({ x: 0, y: 0 }), sah = bucuSah(bucu)
  useEffect(() => { void keKanvas(b).then(setK) }, [b])
  useEffect(() => { if (!k) return; let u = '', hidup = true; void keBlob(k, 'image/jpeg', .8).then(x => { if (hidup) setUrl(u = URL.createObjectURL(x)) }); return () => { hidup = false; URL.revokeObjectURL(u) } }, [k])
  const alih = (e: PointerEvent) => { if (seret.current < 0) return; const r = kotak.current!.getBoundingClientRect(), i = seret.current, c = (n: number) => Math.min(1, Math.max(0, n)); setBucu(a => a.map((p, n) => n === i ? { x: c((e.clientX - beza.current.x - r.left) / r.width), y: c((e.clientY - beza.current.y - r.top) / r.height) } : p)) }
  const lepas = () => { seret.current = -1; setAktif(-1) }
  const auto = () => { const p = cariBucu(k!); if (p) setBucu(p); setNota(p ? JUMPA : TIADA) }
  const papan = (i: number, dx: number, dy: number) => setBucu(a => a.map((p, n) => n === i ? { x: Math.min(1, Math.max(0, p.x + dx)), y: Math.min(1, Math.max(0, p.y + dy)) } : p))
  const guna1 = async () => { setSibuk(true); await new Promise(r => setTimeout(r, 30)); const asli = !pusing && kontras === 'asal' && bucu.every((p, i) => p.x === penuh()[i].x && p.y === penuh()[i].y); siap(asli ? { siap: await keBlob(proses(k!, bucu, 'asal')) } : { siap: await keBlob(proses(k!, bucu, kontras)), asal: b }) }
  return <><div className="potong" ref={kotak} onPointerMove={alih} onPointerUp={lepas} onPointerCancel={lepas}>{url && <img src={url} alt="Gambar resit" draggable={false} style={{ filter: kontras === 'asal' ? undefined : `grayscale(1) contrast(${kontras === 'jelas' ? 1.5 : 2.6}) brightness(1.1)` }} />}
    {url && <><svg viewBox="0 0 1 1" preserveAspectRatio="none"><path d={`M0 0H1V1H0Z M${bucu.map(p => `${p.x} ${p.y}`).join('L')}Z`} fill="#101630a0" fillRule="evenodd" /><path d={`M${bucu.map(p => `${p.x} ${p.y}`).join('L')}Z`} className={sah ? 'sisi' : 'sisi silang'} /></svg>{bucu.map((p, i) => <button key={i} className="bucu" onBlur={() => setAktif(-1)} style={{ left: p.x * 100 + '%', top: p.y * 100 + '%' }} aria-label={`Bucu ${['kiri atas', 'kanan atas', 'kanan bawah', 'kiri bawah'][i]}. Guna anak panah untuk gerak.`} onPointerDown={e => { e.preventDefault(); e.currentTarget.focus({ preventScroll: true }); seret.current = i; setAktif(i); const r = kotak.current!.getBoundingClientRect(); beza.current = { x: e.clientX - r.left - p.x * r.width, y: e.clientY - r.top - p.y * r.height }; kotak.current!.setPointerCapture(e.pointerId) }} onKeyDown={e => { const d = { ArrowLeft: [-.01, 0], ArrowRight: [.01, 0], ArrowUp: [0, -.01], ArrowDown: [0, .01] }[e.key]; if (d) { e.preventDefault(); setAktif(i); papan(i, d[0] * (e.shiftKey ? 5 : .5), d[1] * (e.shiftKey ? 5 : .5)) } }} />)}</>}{aktif >= 0 && k && <Kanta k={k} bucu={bucu} i={aktif} kotak={kotak.current!} />}</div>
    <p className={sah ? 'lembut nota-bucu' : 'teks-ralat nota-bucu'} role="status">{sah ? nota ?? 'Tarik empat bucu ke hujung resit, atau tekan Auto bucu.' : 'Bucu bersilang. Betulkan sebelum guna.'}</p>
    <div className="butang"><button className="btn" onClick={() => { setK(putar(k!)); setPusing((pusing + 1) % 4); setBucu(([a, b, c, d]) => [d, a, b, c].map(p => ({ x: 1 - p.y, y: p.x }))) }} disabled={!k}><RotateCw />Putar</button><button className="btn" disabled={!k} onClick={auto}><Scan />Auto bucu</button><button className="btn" onClick={() => { setBucu(penuh()); setNota(undefined) }}><Maximize />Guna penuh</button><button className="btn" onClick={semula}><Camera />Ambil semula</button></div>
    <Pilih label="Kontras" nilai={kontras} pilihan={[['asal', 'Asal'], ['jelas', 'Jelas'], ['hitam putih', 'Hitam putih']]} tukar={setKontras} /><button className="btn kuning besar" disabled={!k || sibuk || !sah} onClick={guna1}>{sibuk ? 'Memproses…' : 'Guna gambar ini'}</button></>
}

function Semak({ muka, baki, simpan, semula, tambah, t }: { muka: Muka[]; baki: number; simpan: (r: Resit, padan: string) => void; semula: () => void; tambah: () => void; t: ReturnType<typeof guna>['t'] }) {
  const { stor, adaAi, tetapan, mesej } = guna()
  const [r, setR] = useState<Resit>(() => ({ id: idBaru(), kategori: 'makan', tarikh: t.borang.tarikh, kedai: '', jenisMakan: 'Lunch', tempoh: '', sen: 0, pecahan: [], muka: [] })), [padan, setPadan] = useState(''), [teks, setTeks] = useState<string | null>(null), [maju, setMaju] = useState(0), [calon, setCalon] = useState<number[]>([]), [url, setUrl] = useState<string[]>([]), [izin, setIzin] = useState(''), [cad, setCad] = useState<[string, string, string, (r: Resit) => void][] | null>(null), [sibuk, setSibuk] = useState(false), sentuh = useRef(false)
  const tukar = (f: (r: Resit) => void) => { sentuh.current = true; setR(r => { const x = structuredClone(r); f(x); return x }) }
  const tanpaBukti = t.resit.filter(x => !x.muka.length)
  const pilihPadan = (id: string) => { setPadan(id); const x = t.resit.find(x => x.id === id); if (x) { sentuh.current = true; setR(structuredClone(x)) } }
  useEffect(() => { const u = muka.map(m => URL.createObjectURL(m.siap)); setUrl(u); return () => u.forEach(x => URL.revokeObjectURL(x)) }, [muka])
  useEffect(() => {
    let hidup = true; setTeks(null)
    ;(async () => {
      let s = ''; try { for (const [i, m] of muka.entries()) s += (m.teks || await ocr(m.siap, p => hidup && setMaju((i + p) / muka.length))) + '\n' } catch { s = '' }
      if (!hidup) return; s = s.trim(); setTeks(s); const x = tekaResit(s); setCalon(x.calon)
      if (s && !sentuh.current) {
        const sama = x.sen ? tanpaBukti.find(y => y.kategori === x.kategori && y.sen === x.sen) : undefined
        if (sama) pilihPadan(sama.id); else setR(r => ({ ...r, kategori: x.kategori, tarikh: x.tarikh || r.tarikh, kedai: x.kedai, sen: x.sen, jenisMakan: x.jenisMakan, tempoh: x.tempoh, ...x.kategori === 'hotel' && { keluar: x.keluar, bilik: x.bilik } }))
        sentuh.current = false
      }
    })(); return () => { hidup = false }
  }, [muka])
  const pendua = t.resit.find(x => x.id !== padan && x.kategori === r.kategori && x.tarikh === r.tarikh && x.sen === r.sen && r.sen > 0)
  const hantarAi = async () => {
    setSibuk(true)
    try {
      const h = await stor.ai('resit', izin), o: NonNullable<typeof cad> = [], sen = h.jumlah ? keSen(h.jumlah) : null
      if (h.kategori && h.kategori !== r.kategori && r.kategori !== 'hotel') o.push(['Kategori', r.kategori, h.kategori, r => { r.kategori = h.kategori! }])
      if (h.kedai && h.kedai !== r.kedai) o.push(['Kedai', r.kedai, h.kedai, r => { r.kedai = h.kedai! }])
      if (h.tarikh && h.tarikh !== r.tarikh && r.kategori !== 'hotel') o.push(['Tarikh', dmy(r.tarikh), dmy(h.tarikh), r => { r.tarikh = h.tarikh! }])
      if (sen && sen !== r.sen) o.push(['Jumlah', rm(r.sen), rm(sen), r => { r.sen = sen }])
      if (h.jenisMakan && h.jenisMakan !== r.jenisMakan && r.kategori !== 'hotel' && (h.kategori ?? r.kategori) === 'makan') o.push(['Jenis makan', r.jenisMakan, h.jenisMakan, r => { r.jenisMakan = h.jenisMakan as Resit['jenisMakan'] }])
      if (h.tempoh && h.tempoh !== r.tempoh && r.kategori !== 'hotel' && (h.kategori ?? r.kategori) === 'parking') o.push(['Tempoh', r.tempoh, h.tempoh, r => { r.tempoh = h.tempoh! }])
      setCad(o); setIzin('')
    } catch (e: any) { mesej(e.message); setIzin(''); setCad(null) } finally { setSibuk(false) }
  }
  const kurang = !r.kedai.trim() ? 'Isi nama kedai atau lokasi.' : !r.tarikh ? 'Isi tarikh.' : r.kategori === 'hotel' && !malam(r) ? 'Isi tarikh daftar keluar, selepas daftar masuk.' : !r.sen ? 'Isi jumlah resit.' : ''
  return <div className="semak-resit"><div className="muka besar">{url.map((u, i) => <img key={u} src={u} alt={`Resit muka ${i + 1}`} />)}</div><div>
    <div className="robot kecil"><img className="px" src={robot} width={54} height={62} alt="" /><div className={'belon ' + (teks === '' ? 'coral' : 'mint')} role="status">{teks === null ? `Membaca resit pada peranti ini… ${Math.round(maju * 100)}%` : teks === '' ? 'Tulisan tak dapat dibaca. Isi sendiri atau ambil semula gambar.' : 'Saya dah isi apa yang saya nampak. Semak dengan gambar, terutama jumlah.'}</div></div>
    {tanpaBukti.length > 0 && <Senarai label="Pautkan kepada" nilai={padan} pilihan={[['', 'Baris baharu'], ...tanpaBukti.map(x => [x.id, `${x.kedai || x.kategori}, ${rm(x.sen)} (tiada bukti)`] as const)]} tukar={pilihPadan} />}
    <BorangResit r={r} tukar={tukar} />
    {calon.length > 1 && <div className="calon"><small>Amaun dalam resit:</small>{calon.map(c => <button key={c} type="button" aria-pressed={c === r.sen} onClick={() => tukar(r => { if (r.pecahan.length === 1) r.pecahan[0].sen = c; r.sen = c })}>{nilai(c)}</button>)}</div>}
    {pendua && <p className="teks-ralat">Resit {pendua.kedai} dengan tarikh dan jumlah yang sama sudah ada. Pastikan ini bukan pendua.</p>}
    {!!teks && (adaAi || stor.demo) && !izin && !cad && <button className="btn biru" onClick={() => setIzin(tapis(teks, tetapan.nama.split(/\s+/).filter(x => !/^(bin|binti|md|a\/l|a\/p)$/i.test(x))).slice(0, 5500))}>Semak bacaan dengan AI{stor.demo && ' (simulasi)'}</button>}
    {izin && <div className="kad"><label htmlFor="izin"><b>Teks ini akan dihantar ke DeepSeek{stor.demo && ' (simulasi, tak dihantar)'}</b></label><p className="lembut">Gambar tak dihantar. Padam apa-apa yang peribadi.</p><textarea id="izin" rows={7} value={izin} onChange={e => setIzin(e.target.value)} /><div className="butang"><button className="btn" onClick={() => setIzin('')}>Batal</button><button className="btn kuning" disabled={sibuk || !izin.trim()} onClick={hantarAi}>{sibuk ? 'Menunggu…' : 'Setuju dan hantar'}</button></div></div>}
    {cad && <div className="kad"><b>Cadangan AI</b>{cad.length ? cad.map(([m, a, b, f], i) => <div className="cadangan" key={m}><span><small>{m}</small><del>{a || 'kosong'}</del> <ins>{b}</ins></span><span className="butang"><button className="btn" onClick={() => setCad(cad.filter((_, n) => n !== i))}>Tolak</button><button className="btn kuning" onClick={() => { tukar(f); setCad(cad.filter((_, n) => n !== i)) }}>Terima</button></span></div>) : <p className="lembut">Tiada lagi yang perlu diubah.</p>}</div>}
    {kurang && <p className="lembut">{kurang}</p>}
    <button className="btn kuning besar" disabled={!!kurang} onClick={() => simpan(r, padan)}><Save />Simpan resit</button>
    <div className="butang"><button className="btn" onClick={tambah}><Plus />{baki ? 'Gabung muka seterusnya' : 'Tambah muka'}</button><button className="btn" onClick={semula}><Scan />Imbas semula</button></div></div></div>
}
