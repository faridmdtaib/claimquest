import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent, type PointerEvent } from 'react'
import { ClipboardPaste, LocateFixed, MapPin, Minus, Plus, Search, Undo2 } from 'lucide-react'
import { guna } from '../konteks'
import { bacaLL, dariDunia, dekat, dunia, muatkan, nyahkod, SAIZ, sisipLalu, teksLL, type LL } from '../lib/geo'
import { cariAlamat, type Lalu, type Laluan } from '../lib/model'
import { cariTempat, pecahAlamat, type TempatJumpa } from '../lib/cari'
import type { LaluanGoogle } from '../lib/stor'
import { km } from '../lib/wang'
import { Dialog, Medan } from '../ui'

const WARNA = ['#1f6bff', '#d9480f', '#8a3ffc', '#0b7a55'], HURUF = 'ABCDEFGHIJ'
interface Paparan { pusat: LL; zum: number }
interface Garis { titik: LL[]; warna: string; dipilih: boolean }

/** Peta Google (gambar daripada Apps Script) yang boleh diseret, dizum dan diketik. Garisan dilukis di atasnya. */
function PetaKetik({ awal, garis = [], penanda = [], lalu = [], ketik, label }: { awal: Paparan; garis?: Garis[]; penanda?: LL[]; lalu?: LL[]; ketik: (p: LL, hampir: (g: LL[]) => number) => void; label: string }) {
  const { stor } = guna(), [v, setV] = useState(awal), [imej, setImej] = useState<(Paparan & { url: string }) | null>(null), [ralat, setRalat] = useState(''), [muat, setMuat] = useState(true), [cuba, setCuba] = useState(0)
  const svg = useRef<SVGSVGElement>(null), tekan = useRef<{ x: number; y: number; id: number; pusat: LL; gerak: boolean } | null>(null)
  useEffect(() => setV(awal), [awal])
  useEffect(() => {
    let hidup = true; setMuat(true); setRalat('')
    const j = setTimeout(() => stor.petaAsas(v.pusat, v.zum).then(b => { if (hidup) { setImej({ ...v, url: URL.createObjectURL(b) }); setMuat(false) } }, e => { if (hidup) { setRalat(e.message); setMuat(false) } }), imej ? 350 : 0)
    return () => { hidup = false; clearTimeout(j) }
  }, [v, cuba])
  useEffect(() => () => { if (imej) URL.revokeObjectURL(imej.url) }, [imej])
  const c = dunia(v.pusat, v.zum), P = (p: LL): [number, number] => { const q = dunia(p, v.zum); return [q[0] - c[0] + SAIZ / 2, q[1] - c[1] + SAIZ / 2] }
  const skrin = (e: PointerEvent) => { const r = svg.current!.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * SAIZ, (e.clientY - r.top) / r.height * SAIZ] as [number, number] }
  const hantar = (x: number, y: number) => ketik(dariDunia([c[0] + x - SAIZ / 2, c[1] + y - SAIZ / 2], v.zum), g => dekat([x, y], g.map(P)).jarak)
  const alih = (pusat: LL, dx: number, dy: number) => { const q = dunia(pusat, v.zum); setV({ pusat: dariDunia([q[0] - dx, q[1] - dy], v.zum), zum: v.zum }) }
  const papan = (e: KeyboardEvent) => { const d = { ArrowLeft: [80, 0], ArrowRight: [-80, 0], ArrowUp: [0, 80], ArrowDown: [0, -80] }[e.key]; if (d) { e.preventDefault(); alih(v.pusat, d[0], d[1]) } else if (e.key === 'Enter') { e.preventDefault(); hantar(SAIZ / 2, SAIZ / 2) } }
  const zum = (n: number) => setV({ ...v, zum: Math.max(3, Math.min(19, v.zum + n)) })
  const k = imej && 2 ** (v.zum - imej.zum) * SAIZ, tengah = imej && P(imej.pusat)
  return <div className="peta-ketik"><svg ref={svg} viewBox={`0 0 ${SAIZ} ${SAIZ}`} tabIndex={0} role="application" aria-label={label + '. Anak panah untuk gerak, Enter untuk pilih titik tengah.'} onKeyDown={papan}
    onPointerDown={e => { if (tekan.current || !e.isPrimary) return; const [x, y] = skrin(e); tekan.current = { x, y, id: e.pointerId, pusat: v.pusat, gerak: false }; e.currentTarget.setPointerCapture(e.pointerId) }}
    onPointerMove={e => { const t = tekan.current; if (!t || t.id !== e.pointerId) return; const [x, y] = skrin(e); if (t.gerak || Math.hypot(x - t.x, y - t.y) > 10) { t.gerak = true; alih(t.pusat, x - t.x, y - t.y) } }}
    onPointerUp={e => { const t = tekan.current; if (!t || t.id !== e.pointerId) return; tekan.current = null; if (!t.gerak) hantar(t.x, t.y) }} onPointerCancel={() => { tekan.current = null }}>
    <rect width={SAIZ} height={SAIZ} fill="#dfe6ee" />{imej && <image href={imej.url} x={tengah![0] - k! / 2} y={tengah![1] - k! / 2} width={k!} height={k!} />}
    {[...garis].sort((a, b) => +a.dipilih - +b.dipilih).map((g, i) => { const d = g.titik.map(p => P(p).map(n => n.toFixed(1)).join()).join(' '); return <g key={i} fill="none" strokeLinejoin="round" strokeLinecap="round"><polyline points={d} stroke="#fff" strokeWidth={g.dipilih ? 13 : 10} /><polyline points={d} stroke={g.warna} strokeWidth={g.dipilih ? 8 : 5} opacity={g.dipilih ? 1 : .75} strokeDasharray={g.dipilih ? undefined : '14 9'} /></g> })}
    {lalu.map((p, i) => { const [x, y] = P(p); return <circle key={'l' + i} cx={x} cy={y} r="11" fill="#ffda32" stroke="#101630" strokeWidth="4" /> })}
    {penanda.map((p, i) => { const [x, y] = P(p); return <g key={i}><path d={`M${x} ${y}l-14 -20a17 17 0 1 1 28 0z`} fill="#101630" stroke="#fff" strokeWidth="2.5" /><text x={x} y={y - 23} fill="#fff" fontSize="18" fontWeight="800" textAnchor="middle">{penanda.length > 1 ? HURUF[i] : '•'}</text></g> })}
  </svg><div className="zum"><button type="button" className="bulat" aria-label="Zum masuk" onClick={() => zum(1)}><Plus /></button><button type="button" className="bulat" aria-label="Zum keluar" onClick={() => zum(-1)}><Minus /></button></div>
    {(muat || ralat) && <p className="status-peta" role="status">{muat ? 'Memuatkan peta…' : <>{ralat} <button type="button" className="pautan" onClick={() => setCuba(cuba + 1)}>Cuba lagi</button></>}</p>}</div>
}

/** Cari satu tempat: alamat, nama, pautan Google Maps, atau lokasi semasa. Pin boleh dibetulkan atas peta. */
export function CariTempat({ tajuk, awal = '', koordinat, siap, tutup }: { tajuk: string; awal?: string; koordinat?: string; siap: (t: { alamat: string; koordinat?: string }) => void; tutup: () => void }) {
  const { stor, tetapan } = guna(), [q, setQ] = useState(awal), [hasil, setHasil] = useState<TempatJumpa[] | null>(null), taip = pecahAlamat(q).teks, [sibuk, setSibuk] = useState(''), [ralat, setRalat] = useState('')
  const [pin, setPin] = useState<TempatJumpa | null>(() => { const p = bacaLL(koordinat); return p && { alamat: awal, lat: p[0], lng: p[1] } }), [mula, setMula] = useState<Paparan | null>(() => { const p = bacaLL(koordinat); return p && { pusat: p, zum: 16 } })
  const pilih = (t: TempatJumpa) => { setPin(t); setMula({ pusat: [t.lat, t.lng], zum: t.anggaran ? 15 : 16 }); setHasil(null) }
  const sendiri = () => { const d = hasil?.[0], r = bacaLL(tetapan.lokasi.find(l => l.koordinat)?.koordinat); setPin(null); setHasil(null); setRalat(''); setMula(d ? { pusat: [d.lat, d.lng], zum: 14 } : { pusat: r ?? [3.139, 101.687], zum: 11 }) }
  const jalan = async (s: string, f: () => Promise<void>) => { setSibuk(s); setRalat(''); try { await f() } catch (e: any) { setRalat(e.message) } finally { setSibuk('') } }
  const kotak = useRef<HTMLInputElement>(null)
  const mulaCari = (q: string) => jalan(/https?:/i.test(q) ? 'Membuka link Google Maps…' : 'Mencari…', async () => { setPin(null); setMula(null); setHasil(null); const h = await cariTempat(stor, q); if (h.length === 1) pilih(h[0]); else setHasil(h) })
  const cari = (e: FormEvent) => { e.preventDefault(); void mulaCari(q) }
  const tampal = async () => {
    let s = ''; try { s = (await navigator.clipboard.readText()).trim() } catch { /* tak dibenarkan: tampal sendiri */ }
    if (/https?:\/\//i.test(s)) { setQ(s); return mulaCari(s) }
    setRalat(s ? 'Tiada link dalam salinan anda. Dalam Google Maps: buka tempat itu, Kongsi, Salin.' : 'Tekan lama dalam kotak di bawah dan pilih Tampal.'); kotak.current?.focus()
  }
  const gps = () => jalan('Mencari lokasi anda…', async () => {
    const p = await new Promise<GeolocationPosition>((ok, x) => navigator.geolocation ? navigator.geolocation.getCurrentPosition(ok, e => x(new Error(e.code === 1 ? 'Akses lokasi ditolak. Benarkan lokasi dalam tetapan pelayar, atau cari alamat.' : 'Lokasi tak dapat dikesan. Cari alamat sebaliknya.')), { enableHighAccuracy: true, timeout: 15000 }) : x(new Error('Pelayar ini tak menyokong lokasi.')))
    const ll: LL = [p.coords.latitude, p.coords.longitude]; pilih((await stor.cari(teksLL(ll)))[0] ?? { alamat: teksLL(ll), lat: ll[0], lng: ll[1] })
  })
  return <Dialog tajuk={tajuk} tutup={tutup}><div className="isi">
    {stor.demo ? <p className="belon coral">Carian Google Maps tak aktif dalam mod demo. Alamat masih boleh ditaip.</p> : <button className="btn biru" disabled={!!sibuk} onClick={gps}><LocateFixed />Saya di sini sekarang (GPS)</button>}
    {!stor.demo && <button className="btn mint" disabled={!!sibuk} onClick={tampal}><ClipboardPaste />Tampal link Google Maps</button>}
    <form onSubmit={cari}><div className="medan"><label htmlFor="cari-tempat">Alamat, nama tempat atau link Google Maps</label><div className="input"><input ref={kotak} id="cari-tempat" value={q} onPaste={e => { const s = e.clipboardData.getData('text').trim(); if (/https?:\/\//i.test(s) && !stor.demo) { e.preventDefault(); setQ(s); void mulaCari(s) } }} autoComplete="off" onChange={e => setQ(e.target.value)} placeholder="Contoh: No 1, Jalan Contoh, Shah Alam" /></div></div>
      <div className="butang">{!stor.demo && <button className="btn kuning" disabled={!!sibuk || q.trim().length < 3}><Search />Cari</button>}{!pin && <button type="button" className="btn" disabled={!taip} onClick={() => siap({ alamat: taip })}>Guna teks ini sahaja</button>}</div></form>
    {!stor.demo && !mula && !sibuk && <button type="button" className="btn" onClick={sendiri}><MapPin />Pilih sendiri atas peta</button>}
    {!stor.demo && !mula && !hasil && !sibuk && <p className="lembut">Guna link: buka tempat itu dalam Google Maps, tekan Kongsi, Salin, kemudian kembali ke sini.</p>}
    {sibuk && <p role="status">{sibuk}</p>}{ralat && <p className="teks-ralat" role="alert">{ralat}</p>}
    {hasil && (hasil.length ? <ul className="hasil-cari">{hasil.map((h, i) => <li key={i}><button className="btn" onClick={() => pilih(h)}>{h.anggaran ? <span>{h.dekat}<small>Kawasan sahaja. Anda tetapkan pin.</small></span> : h.alamat}</button></li>)}</ul> : <p>Tiada hasil. Tampal link Google Maps, atau pilih sendiri atas peta.</p>)}
    {mula && <>{pin && <p><b>{pin.alamat || taip || teksLL([pin.lat, pin.lng])}</b></p>}{!pin ? <p className="belon mint">Seret dan zum peta, kemudian ketik tempat yang sebenar.</p> : pin.anggaran ? <p className="belon coral">Google cuma jumpa kawasannya: {pin.dekat}. Zum masuk dan ketik tempat yang sebenar.</p> : <p className="lembut">Pin tak tepat? Ketik tempat yang betul atas peta.</p>}<PetaKetik label="Peta lokasi" awal={mula} penanda={pin && !pin.anggaran ? [[pin.lat, pin.lng]] : []} ketik={p => setPin({ alamat: pin?.alamat || taip, lat: p[0], lng: p[1] })} />
      <button className="btn kuning besar" disabled={!pin || pin.anggaran} onClick={() => pin && siap({ alamat: pin.alamat || taip || teksLL([pin.lat, pin.lng]), koordinat: teksLL([pin.lat, pin.lng]) })}>Guna tempat ini</button></>}
  </div></Dialog>
}

/** Pilih laluan sebenar: ketik garisan, atau ketik jalan yang dilalui supaya laluan dikira semula. */
export function PilihLaluan({ l, alamat, tutup, guna: terima }: { l: Laluan; alamat: string[]; tutup: () => void; guna: (g: LaluanGoogle, lalu: Lalu[], tukarKm: boolean, pada: string) => void }) {
  const { stor } = guna(), [r, setR] = useState<{ semakPada: string; laluan: LaluanGoogle[] } | null>(null), [n, setN] = useState(0), [lalu, setLalu] = useState<Lalu[]>(l.lalu ?? []), [sejarah, setSejarah] = useState<Lalu[][]>([]), [sibuk, setSibuk] = useState(true), [ralat, setRalat] = useState(''), giliran = useRef(0)
  const [awal, setAwal] = useState<Paparan | null>(null)
  const kira = async (x: Lalu[], undur = false) => {
    const g = ++giliran.current; setSibuk(true); setRalat('')
    try { const h = await stor.jarak(alamat[0], alamat.slice(1, -1), alamat.at(-1)!, x); if (g !== giliran.current) return; if (r && !undur) setSejarah(s => [...s, lalu]); setR(h); setN(0); setLalu(x); if (!r) setAwal(muatkan(h.laluan.flatMap(y => nyahkod(y.garis)))) }
    catch (e: any) { if (g === giliran.current) setRalat(e.message) } finally { if (g === giliran.current) setSibuk(false) }
  }
  useEffect(() => { void kira(lalu); return () => { giliran.current++ } }, [])
  const garis = useMemo(() => r?.laluan.map(x => nyahkod(x.garis)) ?? [], [r]), pilihan = r?.laluan[n]
  const ketik = (p: LL, hampir: (g: LL[]) => number) => {
    if (sibuk || !pilihan) return
    const buang = lalu.findIndex(x => hampir([[x.lat, x.lng], [x.lat, x.lng]]) < 20); if (buang >= 0) return void kira(lalu.filter((_, i) => i !== buang))
    const j = garis.map(hampir), lain = j.reduce((a, x, i) => i !== n && x < 18 && (a < 0 || x < j[a]) ? i : a, -1)
    if (lain >= 0 && j[lain] < j[n]) return setN(lain)
    if (lalu.length >= 6) return setRalat('Had 6 titik. Undur satu titik dahulu.')
    void kira(sisipLalu(p, garis[n], pilihan.titik.slice(1, -1), lalu))
  }
  const beza = pilihan && l.meter ? Math.round((pilihan.meter - l.meter) / 100) * 100 : 0
  return <Dialog tajuk="Pilih laluan" tutup={tutup}><div className="isi pilih-laluan">
    {!r && (sibuk ? <p role="status">Mencari laluan di Google Maps…</p> : <><p className="teks-ralat" role="alert">{ralat}</p><button className="btn" onClick={() => kira(lalu)}>Cuba lagi</button></>)}
    {r && awal && <><p>{r.laluan.length > 1 ? 'Ketik garisan laluan yang anda guna. Jalan anda tiada? ' : 'Bukan jalan ini? '}<b>Ketik jalan yang anda lalu</b> atas peta, dan laluan akan ikut situ.</p>
      <PetaKetik label="Peta laluan" awal={awal} garis={r.laluan.map((_, i) => ({ titik: garis[i], warna: WARNA[i], dipilih: i === n }))} penanda={pilihan!.titik} lalu={lalu.map(x => [x.lat, x.lng])} ketik={ketik} />
      {sibuk && <p role="status">Mengira semula laluan…</p>}{ralat && <p className="teks-ralat" role="alert">{ralat}</p>}
      {sejarah.length > 0 && <button className="btn" disabled={sibuk} onClick={() => { const x = sejarah.at(-1)!; setSejarah(sejarah.slice(0, -1)); void kira(x, true) }}><Undo2 />Undur titik terakhir</button>}
      <div className="pilihan-laluan" role="radiogroup" aria-label="Laluan">{r.laluan.map((g, i) => <button key={i} role="radio" aria-checked={i === n} disabled={sibuk} onClick={() => setN(i)}><i style={{ background: WARNA[i] }} /><span><b>{km(Math.round(g.meter / 100) * 100)} km</b><small>{g.minit} min{g.melalui && `, ikut ${g.melalui}`}</small></span></button>)}</div>
      <button className="btn kuning besar" disabled={sibuk} onClick={() => terima(pilihan!, lalu, true, r.semakPada)}>Guna laluan ini ({km(Math.round(pilihan!.meter / 100) * 100)} km)</button>
      {beza !== 0 && <button className="btn" disabled={sibuk} onClick={() => terima(pilihan!, lalu, false, r.semakPada)}>Ambil peta sahaja, kekal {km(l.meter)} km</button>}
      <details><summary>Alamat yang diguna Google</summary><ol className="alamat">{pilihan!.alamat.map((a, i) => <li key={i}>{a}</li>)}</ol><p className="lembut">Alamat salah? Betulkan dalam Profil saya.</p></details></>}
  </div></Dialog>
}

/** Medan tempat dengan butang tempat berdaftar, dan carian yang terus mendaftarkan tempat baharu. */
export function MedanTempat({ label, nilai, tukar }: { label: string; nilai: string; tukar: (s: string) => void }) {
  const { tetapan, simpanTetapan } = guna(), [cari, setCari] = useState(false), ada = tetapan.lokasi.filter(x => x.nama.trim())
  const daftar = async (t: { alamat: string; koordinat?: string }) => {
    const nama = nilai.trim() || t.alamat.split(',')[0].slice(0, 40), i = tetapan.lokasi.findIndex(x => x.nama.trim().toLowerCase() === nama.toLowerCase())
    const baru = { jenis: 'lain' as const, ...tetapan.lokasi[i], nama: tetapan.lokasi[i]?.nama ?? nama, alamat: t.alamat, koordinat: t.koordinat }
    try { await simpanTetapan({ ...tetapan, lokasi: i < 0 ? [...tetapan.lokasi, baru] : tetapan.lokasi.map((x, n) => n === i ? baru : x) }); tukar(nama); setCari(false) } catch { /* dah ditunjuk */ }
  }
  return <div className="medan-tempat"><Medan label={label} nilai={nilai} tukar={tukar} /><div className="cip">{ada.map(x => <button key={x.nama} aria-pressed={x.nama === nilai} onClick={() => tukar(x.nama)}>{x.nama}</button>)}<button onClick={() => setCari(true)}><Search size={16} />Cari tempat</button></div>
    {cari && <CariTempat tajuk={nilai.trim() ? `Alamat untuk ${nilai.trim()}` : 'Cari tempat'} awal={cariAlamat(nilai, tetapan) ? tetapan.lokasi.find(x => x.nama === nilai)?.alamat ?? nilai : nilai} koordinat={tetapan.lokasi.find(x => x.nama === nilai)?.koordinat} tutup={() => setCari(false)} siap={daftar} />}</div>
}
