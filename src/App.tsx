import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Camera, Check, CloudOff, Eye, EyeOff, Loader, Menu, Save } from 'lucide-react'
import { Ktx, type Konteks } from './konteks'
import { baikiTol, duplikasi, isiDariProfil, ringkas, tetapanKosong, tuntutanBaru, type Halaman, type Ringkas, type Tetapan, type Tuntutan } from './lib/model'
import { adaSesi, dapatUrl, masuk, padamDemo, simpanUrl, storDemo, storGas, urlSah, urlTetap, type Stor } from './lib/stor'
import { tutupOcr } from './lib/ocr'
import { Dialog, Ikon, Logo, Medan } from './ui'
import { Ringkasan } from './halaman/Ringkasan'
import { SenaraiTuntutan } from './halaman/SenaraiTuntutan'
import { Borang } from './halaman/Borang'
import { LaluanHal } from './halaman/Laluan'
import { TolHal } from './halaman/Tol'
import { ResitHal } from './halaman/Resit'
import { Eksport } from './halaman/Eksport'
import { Daftar, TetapanHal } from './halaman/Tetapan'
import { Imbas } from './halaman/Imbas'
import { Pembantu } from './halaman/Pembantu'

const HAL: [Halaman, string, string][] = [['ringkasan', 'Ringkasan', 'rumah'], ['borang', 'Borang', 'borang'], ['laluan', 'Laluan', 'peta'], ['tol', 'Tol TNG', 'tng'], ['resit', 'Resit', 'resit'], ['eksport', 'Eksport PDF', 'pdf']]
const hash = (): Halaman => { const h = location.hash.replace(/^#\/?/, '') as Halaman; return ['tuntutan', 'tetapan', ...HAL.map(x => x[0])].includes(h) ? h : 'ringkasan' }
type Simpan = 'ok' | 'tunggu' | 'jalan' | 'gagal' | 'konflik'

export function App() {
  const [stor, setStor] = useState<Stor | null>(() => adaSesi() ? storGas() : null)
  const keluar = useCallback(async (s: Stor) => { setStor(null); location.hash = ''; void tutupOcr(); try { await s.keluar() } catch { /* sesi dah tamat */ } }, [])
  return stor ? <Dalam stor={stor} keluar={() => keluar(stor)} key={String(stor.demo)} /> : <Masuk siap={() => setStor(storGas())} demo={async () => setStor(await storDemo())} />
}

function BorangMasuk({ siap }: { siap: () => void }) {
  const [id, setId] = useState(''), [kata, setKata] = useState(''), [url, setUrl] = useState(dapatUrl()), [nampak, setNampak] = useState(false), [ralat, setRalat] = useState(''), [sibuk, setSibuk] = useState(false)
  const [mintaUrl, setMintaUrl] = useState(!dapatUrl())
  const hantar = async (e: FormEvent) => {
    e.preventDefault(); setRalat('')
    if (mintaUrl && !urlTetap) { if (!urlSah(url.trim())) return setRalat('URL mesti bermula https://script.google.com/macros/s/ dan berakhir /exec.'); simpanUrl(url.trim()) }
    if (!id.trim() || !kata) return setRalat('Isi ID pengguna dan kata laluan.')
    setSibuk(true)
    try { await masuk(id, kata); siap() } catch (x: any) { setRalat(x.message); setKata('') } finally { setSibuk(false) }
  }
  return <form onSubmit={hantar} noValidate>
    <Medan label="ID pengguna" nilai={id} tukar={setId} auto="username" contoh="Masukkan ID pengguna" />
    <div className="medan"><label htmlFor="kata">Kata laluan</label><div className="input"><input id="kata" type={nampak ? 'text' : 'password'} autoComplete="current-password" value={kata} onChange={e => setKata(e.target.value)} placeholder="Masukkan kata laluan" /><button type="button" className="mata" aria-label={nampak ? 'Sembunyi kata laluan' : 'Tunjuk kata laluan'} onClick={() => setNampak(!nampak)}>{nampak ? <EyeOff /> : <Eye />}</button></div></div>
    {mintaUrl ? !urlTetap && <Medan label="URL Apps Script (sekali sahaja)" nilai={url} tukar={setUrl} jenis="url" contoh="https://script.google.com/macros/s/…/exec" /> : !urlTetap && <button type="button" className="pautan" onClick={() => setMintaUrl(true)}>Tukar URL Apps Script</button>}
    {ralat && <p className="teks-ralat" role="alert">{ralat}</p>}
    <button className="btn kuning besar" disabled={sibuk}>{sibuk ? 'Sekejap…' : 'Masuk'}</button>
    <details><summary>Kali pertama? Belum ada ID?</summary><p className="lembut">Buka Google Sheet ClaimQuest anda, menu ClaimQuest, kemudian Tetapkan ID dan kata laluan. Lepas log masuk, anda akan daftar nama, kenderaan, rumah dan pejabat.</p></details>
  </form>
}
function Masuk({ siap, demo }: { siap: () => void; demo: () => void }) {
  return <main className="masuk"><div className="masuk-atas"><Logo /></div><section className="kad"><h1>Log masuk</h1><BorangMasuk siap={siap} /><hr /><button className="btn" onClick={demo}>Cuba mod demo</button><small>Demo guna data rekaan pada peranti ini sahaja. Tiada apa dihantar ke internet.</small></section></main>
}

function Dalam({ stor, keluar }: { stor: Stor; keluar: () => void }) {
  const [hal, setHal] = useState(hash), [t, setT] = useState<Tuntutan | null>(null), [tetapan, setTetapan] = useState<Tetapan>(tetapanKosong), [senarai, setSenarai] = useState<Ringkas[]>([]), [adaAi, setAi] = useState(false)
  const [simpan, setSimpan] = useState<Simpan>('ok'), [muat, setMuat] = useState(''), [sesiTamat, setSesi] = useState(false), [menu, setMenu] = useState(false)
  const [toast, setToast] = useState<{ s: string; undur?: () => void } | null>(null), [soal, setSoal] = useState<{ tajuk: string; isi: string; ya: string; jawab: (v: boolean) => void } | null>(null)
  const [daftar, setDaftar] = useState(false), [imbas, setImbas] = useState<{ resit?: string; kamera?: boolean } | null>(null), [bantu, setBantu] = useState<'isi' | 'semak' | null>(null)
  const kini = useRef<Tuntutan | null>(null), kotor = useRef(false), masa = useRef(0), baris = useRef<Promise<void>>(Promise.resolve()), tetap = useRef(tetapan); tetap.current = tetapan
  const tMasa = useRef(0)

  const mesej = useCallback((s: string, undur?: () => void) => { clearTimeout(tMasa.current); setToast({ s, undur }); tMasa.current = window.setTimeout(() => setToast(null), undur ? 9000 : 4500) }, [])
  const letak = (x: Tuntutan | null) => { kini.current = x; setT(x) }
  const ralat = (e: any) => { if (e?.kod === 'sesi') setSesi(true); else mesej(e?.message ?? 'Ralat tidak dijangka.') }

  // Satu simpanan pada satu masa. Perubahan semasa menyimpan dihantar pada pusingan berikutnya.
  const simpanSekarang = useCallback((): Promise<void> => {
    clearTimeout(masa.current)
    const p = baris.current.catch(() => {}).then(async () => {
      while (kotor.current && kini.current) {
        const x = kini.current; kotor.current = false; setSimpan('jalan')
        try {
          const n = await stor.simpan(x, ringkas(x, tetap.current))
          if (kini.current?.id === x.id) letak({ ...kini.current, ...n })
          setSenarai(s => [{ ...ringkas({ ...x, ...n }, tetap.current) }, ...s.filter(r => r.id !== x.id)])
        } catch (e: any) { kotor.current = true; setSimpan(e.kod === 'konflik' ? 'konflik' : 'gagal'); if (e.kod === 'sesi') setSesi(true); throw e }
      }
      setSimpan('ok')
    })
    baris.current = p; return p
  }, [stor])
  const ubah = useCallback((f: (t: Tuntutan) => void, kekal?: boolean) => {
    const x = structuredClone(kini.current!); f(x); if (!kekal) { delete x.dieksport; if (x.pdfDrive) x.pdfDrive.lapuk = true }
    letak(x); kotor.current = true; setSimpan(s => s === 'konflik' ? s : 'tunggu'); clearTimeout(masa.current); masa.current = window.setTimeout(() => { simpanSekarang().catch(() => {}) }, 1200)
  }, [simpanSekarang])

  const pergi = useCallback((h: Halaman) => { location.hash = '/' + h; setMenu(false) }, [])
  const mulaBaharu = (x: Tuntutan) => { letak(x); kotor.current = true; return simpanSekarang() }
  const bukaId = async (id: string) => letak(baikiTol(await stor.baca(id)))
  const muatData = useCallback(async () => {
    setMuat('')
    try {
      const d = await stor.data(); setTetapan(d.tetapan); tetap.current = d.tetapan; if ((!d.tetapan.nama.trim() || !d.tetapan.kenderaan.plat.trim()) && !sessionStorage.getItem('cq_nanti')) setDaftar(true); setAi(d.ai); setSenarai(d.senarai)
      const a = d.senarai.filter(r => !r.arkib).sort((x, y) => y.dikemas.localeCompare(x.dikemas))[0]
      if (a) await bukaId(a.id); else await mulaBaharu(tuntutanBaru(d.tetapan))
    } catch (e: any) { if (e.kod === 'sesi') setSesi(true); else setMuat(e.message) }
  }, [stor])
  useEffect(() => { void muatData() }, [muatData])
  useEffect(() => {
    const h = () => { setDaftar(false); setHal(hash()); scrollTo(0, 0) }, b = (e: BeforeUnloadEvent) => { if (kotor.current) { e.preventDefault(); void simpanSekarang().catch(() => {}) } }, v = () => { if (document.hidden && kotor.current) void simpanSekarang().catch(() => {}) }
    addEventListener('hashchange', h); addEventListener('beforeunload', b); document.addEventListener('visibilitychange', v)
    return () => { removeEventListener('hashchange', h); removeEventListener('beforeunload', b); document.removeEventListener('visibilitychange', v); clearTimeout(masa.current); clearTimeout(tMasa.current) }
  }, [simpanSekarang])

  const tanya = useCallback((tajuk: string, isi: string, ya: string) => new Promise<boolean>(jawab => setSoal({ tajuk, isi, ya, jawab: v => { setSoal(null); jawab(v) } })), [])
  const logKeluar = async () => {
    setMenu(false)
    if (kotor.current) try { await simpanSekarang() } catch { if (!await tanya('Perubahan belum disimpan', 'Simpanan terakhir gagal. Kalau keluar sekarang, perubahan itu hilang.', 'Keluar juga')) return }
    kotor.current = false; letak(null); keluar()
  }

  if (!t) return <main className="tunggu">{sesiTamat ? <Dialog tajuk="Log masuk semula" tutup={keluar}><div className="isi"><BorangMasuk siap={() => { setSesi(false); void muatData() }} /></div></Dialog> : muat ? <div className="kad"><p>{muat}</p><button className="btn kuning" onClick={muatData}>Cuba lagi</button><button className="btn" onClick={keluar}>Kembali ke log masuk</button></div> : <><Logo /><p>Memuatkan tuntutan…</p></>}</main>

  const cuba = <A extends unknown[]>(f: (...a: A) => Promise<void>) => async (...a: A) => { try { await f(...a) } catch (e) { ralat(e); throw e } }
  const k: Konteks = {
    stor, adaAi, tetapan, senarai, t, ubah, simpanSekarang, pergi, mesej, tanya,
    tambahFail: async (b, nama) => { if (!kini.current!.versi) { kotor.current = true; await simpanSekarang() } return stor.failSimpan(kini.current!.id, b, nama) },
    ambil: f => stor.failBaca(kini.current!.id, f),
    buangFail: f => { const id = kini.current!.id; f.forEach(x => stor.failPadam(id, x).catch(() => {})) },
    simpanTetapan: cuba(async s => { await stor.simpanTetapan(s); setTetapan(s); tetap.current = s; if (isiDariProfil(structuredClone(kini.current!), s)) ubah(t => { isiDariProfil(t, s) }) }),
    daftar: () => { setDaftar(true); scrollTo(0, 0) },
    buka: cuba(async id => { if (kotor.current) await simpanSekarang(); await bukaId(id); pergi('ringkasan') }),
    baharu: cuba(async () => { if (kotor.current) await simpanSekarang(); await mulaBaharu(tuntutanBaru(tetap.current)); pergi('borang') }),
    salin: cuba(async id => { if (kotor.current) await simpanSekarang(); await mulaBaharu(duplikasi(await stor.baca(id), tetap.current)); pergi('borang'); mesej('Disalin. Bukti, tol dan resit lama tak dibawa.') }),
    arkib: cuba(async (id, v) => {
      if (id === kini.current!.id) { ubah(x => { x.arkib = v }, true); return simpanSekarang() }
      const x = await stor.baca(id); x.arkib = v; const n = await stor.simpan(x, ringkas(x, tetap.current)); setSenarai(s => s.map(r => r.id === id ? { ...r, ...n, arkib: v } : r))
    }),
    bayar: async (id, b, fail, arkib) => {
      try {
        if (kotor.current) await simpanSekarang(); await baris.current.catch(() => {})
        const x = structuredClone(id === kini.current!.id ? kini.current! : await stor.baca(id)), lama = x.bayaran?.resit ?? [], baru: string[] = []
        try {
          for (const f of fail) baru.push(await stor.failSimpan(id, f, 'Resit bayaran'))
          if (b) x.bayaran = { ...b, resit: [...b.resit, ...baru] }; else delete x.bayaran
          x.arkib = arkib; Object.assign(x, await stor.simpan(x, ringkas(x, tetap.current)))
        } catch (e) { baru.forEach(f => stor.failPadam(id, f).catch(() => {})); throw e }
        if (id === kini.current!.id) letak(x)
        setSenarai(s => s.map(r => r.id === id ? ringkas(x, tetap.current) : r)); lama.filter(f => !x.bayaran?.resit.includes(f)).forEach(f => stor.failPadam(id, f).catch(() => {}))
      } catch (e: any) { if (e?.kod === 'sesi') setSesi(true); throw e }
    },
    padam: cuba(async id => {
      if (id === kini.current!.id) { clearTimeout(masa.current); await baris.current.catch(() => {}); kotor.current = false }
      await stor.padam(id); const baki = senarai.filter(r => r.id !== id); setSenarai(baki)
      if (id === kini.current!.id) { const a = baki.find(r => !r.arkib); if (a) await bukaId(a.id); else await mulaBaharu(tuntutanBaru(tetap.current)) }
    }),
    imbas: s => setImbas(s ?? {}), bantu: m => setBantu(m ?? 'isi'),
  }
  const Hal = { ringkasan: Ringkasan, tuntutan: SenaraiTuntutan, borang: Borang, laluan: LaluanHal, tol: TolHal, resit: ResitHal, eksport: Eksport, tetapan: TetapanHal }[hal]
  const S = { ok: ['Disimpan', Check], tunggu: ['Belum disimpan', Save], jalan: ['Menyimpan…', Loader], gagal: ['Gagal simpan. Cuba lagi', CloudOff], konflik: ['Diubah di peranti lain', CloudOff] }[simpan] as [string, typeof Check]
  const Tanda = S[1]
  const nav = (h: Halaman, n: string, i: string) => <a key={h} href={'#/' + h} aria-current={hal === h ? 'page' : undefined} onClick={() => { setMenu(false); setDaftar(false) }}><Ikon n={i} z={1.5} />{n}</a>
  const pautan = <><nav aria-label="Utama">{HAL.map(x => nav(...x))}</nav><nav aria-label="Akaun">{nav('tuntutan', 'Semua tuntutan', 'bintang')}{nav('tetapan', 'Profil saya', 'gear')}<button onClick={logKeluar}><Ikon n="keluar" z={1.5} />Log keluar</button></nav></>
  return <Ktx value={k}>
    <div className="rangka-app" inert={!!imbas}>
      <aside><Logo />{pautan}</aside>
      <header className="atas-telefon"><button className="bulat" aria-label="Buka menu" onClick={() => setMenu(true)}><Menu /></button><Logo kecil /><button className="bulat ai" aria-label="Pembantu AI" onClick={() => setBantu('isi')}><Ikon n="bintang" z={1} /></button></header>
      <main id="isi">
        {stor.demo && <div className="jalur-demo" role="note"><b>MOD DEMO</b> Data rekaan, disimpan pada peranti ini sahaja. AI ialah simulasi.<button className="pautan" onClick={async () => { if (await tanya('Padam data demo?', 'Semua perubahan demo pada peranti ini akan dibuang.', 'Padam')) { kotor.current = false; clearTimeout(masa.current); await stor.keluar(); await padamDemo(); location.hash = ''; location.reload() } }}>Mula semula</button></div>}
        <div className={'status-simpan s-' + simpan} role="status"><Tanda size={16} />{simpan === 'gagal' ? <button className="pautan" onClick={() => simpanSekarang().catch(ralat)}>{S[0]}</button> : simpan === 'konflik' ? <button className="pautan" onClick={async () => { if (await tanya('Muat versi terkini?', 'Perubahan di sini yang belum disimpan akan diganti dengan versi dari peranti lain.', 'Muat semula')) { kotor.current = false; setSimpan('ok'); await muatData() } }}>{S[0]}. Muat semula</button> : S[0]}</div>
        {daftar ? <Daftar tutup={() => { sessionStorage.setItem('cq_nanti', '1'); setDaftar(false) }} /> : <Hal key={hal === 'tuntutan' || hal === 'tetapan' ? hal : hal + t.id} />}
      </main>
      <nav className="bar-bawah" aria-label="Pantas">
        {([['ringkasan', 'Ringkasan', 'rumah'], ['laluan', 'Laluan', 'peta']] as const).map(([h, n, i]) => <a key={h} href={'#/' + h} aria-current={hal === h ? 'page' : undefined}><Ikon n={i} z={1} />{n}</a>)}
        <button onClick={() => k.imbas({ kamera: true })}><Camera size={26} />Imbas</button>
        {([['resit', 'Resit', 'resit'], ['eksport', 'PDF', 'pdf']] as const).map(([h, n, i]) => <a key={h} href={'#/' + h} aria-current={hal === h ? 'page' : undefined}><Ikon n={i} z={1} />{n}</a>)}
      </nav>
    </div>
    {menu && <Dialog tajuk="Menu" tutup={() => setMenu(false)}><div className="menu">{pautan}</div></Dialog>}
    {imbas && <Imbas {...imbas} tutup={() => setImbas(null)} />}
    {bantu && <Pembantu mod={bantu} tutup={() => setBantu(null)} />}
    {soal && <Dialog tajuk={soal.tajuk} tutup={() => soal.jawab(false)}><div className="isi"><p>{soal.isi}</p><div className="butang"><button className="btn" onClick={() => soal.jawab(false)}>Batal</button><button className="btn navy" onClick={() => soal.jawab(true)}>{soal.ya}</button></div></div></Dialog>}
    {sesiTamat && <Dialog tajuk="Sesi tamat" tutup={() => mesej('Log masuk semula untuk menyimpan perubahan.')}><div className="isi"><p>Log masuk semula. Perubahan di skrin masih ada.</p><BorangMasuk siap={() => { setSesi(false); simpanSekarang().catch(ralat) }} /></div></Dialog>}
    {toast && <div className="toast" role="status" popover="manual" key={toast.s} ref={e => { if (e?.isConnected && !e.matches(':popover-open')) e.showPopover() }}>{toast.s}{toast.undur && <button onClick={() => { toast.undur!(); setToast(null) }}>Undur</button>}</div>}
  </Ktx>
}
