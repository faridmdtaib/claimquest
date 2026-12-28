import { useMemo, useState } from 'react'
import { Camera } from 'lucide-react'
import { guna } from '../konteks'
import { tapis } from '../lib/ai'
import { barisBorang, idBaru, type Tuntutan } from '../lib/model'
import { dmy } from '../lib/tarikh'
import { rm } from '../lib/wang'
import { Dialog, Pilih } from '../ui'
import robot from '../aset/robot-biasa.png'

interface Cadangan { id: string; medan: string; lama: string; baru: string; sumber: string; keadaan: '' | 'terima' | 'tolak'; terap: (t: Tuntutan) => void }
type Tab = 'isi' | 'laluan' | 'resit' | 'semak'
export function Pembantu({ mod, tutup }: { mod: 'isi' | 'semak'; tutup: () => void }) {
  const { t, tetapan, stor, adaAi, ubah, pergi, imbas } = guna()
  const [tab, setTab] = useState<Tab>(mod), [teks, setTeks] = useState(''), [izin, setIzin] = useState<string | null>(null), [cad, setCad] = useState<Cadangan[] | null>(null), [catatan, setCatatan] = useState<string[] | null>(null), [sibuk, setSibuk] = useState(false), [ralat, setRalat] = useState(''), [undur, setUndur] = useState<{ id: string; t: Tuntutan }[]>([])
  const sulit = useMemo(() => [...new Set([tetapan.nama, t.borang.nama, ...(tetapan.nama + ' ' + t.borang.nama).split(/\s+/).filter(x => x.length > 2 && !/^(bin|binti)$/i.test(x)), ...t.resit.flatMap(r => r.pecahan.map(p => p.nama))].filter(Boolean))], [t, tetapan])
  const tukarTab = (x: Tab) => { setTab(x); setIzin(null); setCad(null); setCatatan(null); setRalat(''); setUndur([]) }
  const sediaSemak = () => { const g = barisBorang({ ...t, resit: t.resit.map(r => ({ ...r, pecahan: r.pecahan.map(p => ({ ...p, nama: '' })) })) }); return tapis([...g.mileage.map(b => `LALUAN ${dmy(b.tarikh)} ${b.butiran} ${b.km} ${b.arah}`), ...t.tol.map(x => `TOL ${dmy(x.tarikh)} ${x.masa} ${x.plaza} ${x.arah} ${rm(x.sen)}`), ...g.parking.map(b => `PARKING ${dmy(b.tarikh)} ${b.butiran} ${rm(b.sen)}`), ...g.hotel.map(b => `HOTEL ${dmy(b.tarikh)} ${b.butiran} ${rm(b.sen)}`), ...g.makan.map(b => `MAKAN ${dmy(b.tarikh)} ${b.butiran} ${rm(b.sen)}`)].join('\n'), sulit) }
  const hantar = async () => {
    setSibuk(true); setRalat('')
    try {
      if (tab === 'semak') { setCatatan((await stor.ai('semak', izin!)).catatan); setIzin(null); return }
      const h = await stor.ai('isi', izin!), o: Cadangan[] = [], C = (medan: string, lama: string, baru: string, sumber: string, terap: Cadangan['terap']) => o.push({ id: idBaru(), medan, lama, baru, sumber, keadaan: '', terap })
      if (tab === 'isi' && h.tujuan && h.tujuan !== t.borang.tujuan) C('Tujuan', t.borang.tujuan, h.tujuan, 'daripada teks anda', t => { t.borang.tujuan = h.tujuan! })
      if (tab === 'isi' && h.tarikh && h.tarikh !== t.borang.tarikh) C('Tarikh perjalanan', dmy(t.borang.tarikh), dmy(h.tarikh), 'daripada teks anda', t => { t.borang.tarikh = h.tarikh! })
      for (const l of h.laluan ?? []) {
        const n = [l.dari, ...l.hentian, l.ke].join(' → ') + (l.arah === 'P' ? ' (pergi)' : ' (balik)'), sama = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
        const ada = t.laluan.find(x => sama(x.dari, l.dari) && sama(x.ke, l.ke))
        if (ada && ada.arah === l.arah && ada.hentian.map(x => x.toLowerCase()).join() === l.hentian.map(x => x.toLowerCase()).join()) continue
        C('Laluan', ada ? [ada.dari, ...ada.hentian, ada.ke].join(' → ') : '', n, l.petikan ? `“${l.petikan}”` : 'daripada teks anda', t => {
          const x = ada && t.laluan.find(y => y.id === ada.id)
          if (x) { x.hentian = l.hentian; x.arah = l.arah; x.sumber = 'manual'; delete x.googleMeter; delete x.googleMinit; delete x.melalui; delete x.semakPada }
          else t.laluan.push({ id: idBaru(), tarikh: t.borang.tarikh, dari: l.dari, hentian: l.hentian, ke: l.ke, arah: l.arah, meter: 0, sumber: 'manual' })
        })
      }
      setCad(o); setIzin(null)
    } catch (e: any) { setRalat(e.message) } finally { setSibuk(false) }
  }
  const terima = (c: Cadangan) => { setUndur(u => [...u, { id: c.id, t: structuredClone(t) }]); ubah(c.terap); setCad(a => a!.map(x => x.id === c.id ? { ...x, keadaan: 'terima' } : x)) }
  const undurkan = () => { const u = undur.at(-1)!; setUndur(undur.slice(0, -1)); ubah(t => { t.borang = u.t.borang; t.laluan = u.t.laluan }); setCad(a => a!.map(x => x.id === u.id ? { ...x, keadaan: '' } : x)) }
  const tiada = !adaAi && !stor.demo, tanpaBukti = t.resit.filter(r => !r.muka.length)
  return <Dialog tajuk={'Pembantu AI' + (stor.demo ? ' (simulasi)' : '')} tutup={tutup}><div className="isi">
    <Pilih label="Tugas" nilai={tab} pilihan={[['isi', 'Isi borang'], ['laluan', 'Cadang laluan'], ['resit', 'Padankan resit'], ['semak', 'Semak tuntutan']]} tukar={tukarTab} />
    {tiada && tab !== 'resit' ? <p className="belon coral">DeepSeek belum aktif. Dalam Google Sheet: menu ClaimQuest, kemudian Tetapkan API key DeepSeek. Semua fungsi manual masih boleh digunakan.</p>
      : tab === 'resit' ? <><p>Resit yang belum ada bukti. Bila gambar diimbas, bacaan dan padanan amaun dibuat pada peranti ini dahulu, dan boleh disemak dengan AI.</p>{tanpaBukti.length ? tanpaBukti.map(r => <div className="cadangan" key={r.id}><span><b>{r.kedai || r.kategori}</b> {rm(r.sen)}</span><button className="btn kuning" onClick={() => { tutup(); imbas({ resit: r.id }) }}><Camera />Lampirkan</button></div>) : <p className="belon mint">Semua resit sudah ada bukti.</p>}<button className="btn" onClick={() => { tutup(); imbas() }}>Imbas resit baharu</button></>
      : <>
        {izin === null && !cad && !catatan && (tab === 'semak' ? <><p>AI akan cari perkara yang tak konsisten, contohnya arah tol. Jumlah dan bukti sentiasa disemak oleh kod, bukan AI.</p><button className="btn kuning besar" disabled={!t.laluan.length && !t.tol.length && !t.resit.length} onClick={() => setIzin(sediaSemak())}>Sediakan semakan</button></>
          : <><div className="robot kecil"><img className="px" src={robot} width={54} height={62} alt="" /><div className="belon mint">Ceritakan perjalanan macam biasa. Saya cadangkan, anda yang luluskan.</div></div><div className="medan"><label htmlFor="cerita">Cerita perjalanan</label><textarea id="cerita" rows={5} value={teks} onChange={e => setTeks(e.target.value)} placeholder="Contoh: Mesyuarat tender. Dari rumah singgah HQ, ke Shah Alam kemudian Putrajaya dan balik ikut HQ" /></div><button className="btn kuning besar" disabled={!teks.trim()} onClick={() => setIzin(tapis(teks, sulit))}>Teruskan</button></>)}
        {izin !== null && <><label htmlFor="izin2"><b>Hanya teks ini akan dihantar ke DeepSeek{stor.demo && ' (simulasi, tak dihantar)'}</b></label><p className="lembut">Nama, emel dan nombor panjang sudah ditapis. Ubah kalau perlu.</p><textarea id="izin2" rows={7} value={izin} onChange={e => setIzin(e.target.value)} /><div className="butang"><button className="btn" onClick={() => setIzin(null)}>Kembali</button><button className="btn kuning" disabled={sibuk || !izin.trim()} onClick={hantar}>{sibuk ? 'Menunggu…' : 'Setuju dan hantar'}</button></div></>}
        {cad && (cad.length ? <>{cad.map(c => <div className="cadangan" key={c.id}><span><small>{c.medan}, {c.sumber}</small>{c.lama && <del>{c.lama}</del>} <ins>{c.baru}</ins></span>{c.keadaan ? <span className={'pil ' + (c.keadaan === 'terima' ? 's-sedia' : '')}>{c.keadaan === 'terima' ? 'Diterima' : 'Ditolak'}</span> : <span className="butang"><button className="btn" onClick={() => setCad(cad.map(x => x.id === c.id ? { ...x, keadaan: 'tolak' } : x))}>Tolak</button><button className="btn kuning" onClick={() => terima(c)}>Terima</button></span>}</div>)}{undur.length > 0 && <button className="pautan" onClick={undurkan}>Undur terimaan terakhir</button>}<button className="btn navy besar" onClick={() => { tutup(); pergi('laluan') }}>Seterusnya: semak jarak dan peta</button></> : <><p>Tiada perubahan untuk dicadangkan. Cuba tulis dengan “dari”, “singgah”, “ke” dan “balik”.</p><button className="btn" onClick={() => setCad(null)}>Tulis semula</button></>)}
        {catatan && (catatan.length ? <ul className="catatan">{catatan.map(c => <li key={c}>{c}</li>)}</ul> : <p className="belon mint">AI tak jumpa perkara yang pelik.</p>)}{catatan && <p className="lembut">Ini pandangan AI sahaja. Semakan rasmi ada di Semak &amp; eksport.</p>}
        {ralat && <p className="teks-ralat" role="alert">{ralat}</p>}</>}
  </div></Dialog>
}
