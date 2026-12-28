import type { Lalu, Ringkas, Tetapan, Tuntutan } from './model'
import { lengkapTetapan } from './model'
import { laluanTempatan, type CadanganBorang, type CadanganResit } from './ai'
import { tekaResit } from './bacaResit'
import { nilai } from './wang'
import { contohDemo } from './demo'

export interface LaluanGoogle { melalui: string; meter: number; minit: number; garis: string; titik: [number, number][]; alamat: string[] }
export interface TempatGoogle { alamat: string; lat: number; lng: number }
export interface HasilAi { isi: CadanganBorang; resit: CadanganResit; semak: { catatan: string[] } }
export interface Stor {
  demo: boolean
  data(): Promise<{ tetapan: Tetapan; ai: boolean; senarai: Ringkas[] }>
  baca(id: string): Promise<Tuntutan>
  simpan(t: Tuntutan, r: Ringkas): Promise<{ versi: number; dikemas: string }>
  padam(id: string): Promise<void>
  simpanTetapan(s: Tetapan): Promise<void>
  failSimpan(id: string, b: Blob, nama: string): Promise<string>
  failBaca(id: string, fail: string): Promise<Blob>
  failPadam(id: string, fail: string): Promise<void>
  cari(q: string): Promise<TempatGoogle[]>
  /** Buka pautan Kongsi Google Maps. nama ada bila pautan tiada koordinat. */
  pautan(u: string): Promise<{ tempat: TempatGoogle[]; nama?: string; jenis?: 'laluan' }>
  petaAsas(pusat: [number, number], zum: number): Promise<Blob>
  jarak(dari: string, hentian: string[], ke: string, lalu?: Lalu[]): Promise<{ semakPada: string; laluan: LaluanGoogle[] }>
  peta(l: LaluanGoogle): Promise<Blob>
  ai<M extends keyof HasilAi>(mod: M, teks: string): Promise<HasilAi[M]>
  keluar(): Promise<void>
}
export class RalatStor extends Error { constructor(m: string, public kod: 'sesi' | 'konflik' | 'ralat' | 'rangkaian' = 'ralat') { super(m) } }

/* ===== Produksi: Apps Script ===== */
const K_URL = 'cq_url', K_SESI = 'cq_sesi'
export const urlTetap = (import.meta.env.VITE_API_URL ?? '').trim()
export const dapatUrl = () => urlTetap || localStorage.getItem(K_URL) || ''
export const urlSah = (u: string) => /^https:\/\/script\.google\.com\/(a\/macros\/[^/]+|macros)\/s\/[\w-]+\/exec$/.test(u)
export const simpanUrl = (u: string) => localStorage.setItem(K_URL, u)
export const adaSesi = () => !!sessionStorage.getItem(K_SESI) && !!dapatUrl()

const LAMA = 'Backend anda versi lama. Tampal Code.gs terkini dalam Apps Script, kemudian Deploy > Manage deployments > Edit > New version.'
async function panggil(tindakan: string, isi: object = {}): Promise<any> {
  let j
  try {
    const r = await fetch(dapatUrl(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ ...isi, tindakan, token: sessionStorage.getItem(K_SESI) }), referrerPolicy: 'no-referrer', credentials: 'omit' })
    j = await r.json()
  } catch { throw new RalatStor('Tak dapat hubungi pelayan. Semak internet dan URL Apps Script.', 'rangkaian') }
  if (j.status !== 'ok') { if (j.status === 'sesi') sessionStorage.removeItem(K_SESI); if (j.mesej === 'Tindakan tidak dikenali.') throw new RalatStor(LAMA); throw new RalatStor(j.mesej ?? 'Ralat pelayan.', j.status) }
  return j
}
export async function masuk(id: string, kata: string) { sessionStorage.setItem(K_SESI, (await panggil('MASUK', { id, kata })).token) }

async function ke64(b: Blob): Promise<string> {
  return new Promise((ok, x) => { const r = new FileReader(); r.onload = () => ok((r.result as string).split(',')[1]); r.onerror = () => x(r.error); r.readAsDataURL(b) })
}
const dari64 = (s: string, jenis: string) => new Blob([Uint8Array.from(atob(s), c => c.charCodeAt(0))], { type: jenis })

export function storGas(): Stor {
  const ingat = new Map<string, Blob>() // dalam memori sahaja; hilang bila log keluar
  return {
    demo: false,
    async data() { const j = await panggil('DATA'); return { tetapan: lengkapTetapan(j.tetapan), ai: j.ai, senarai: j.senarai } },
    async baca(id) { return (await panggil('BACA', { id })).tuntutan },
    simpan: (t, r) => panggil('SIMPAN', { tuntutan: t, ringkas: { status: r.status, jumlah: r.jumlah } }),
    async padam(id) { await panggil('PADAM', { id }) },
    async simpanTetapan(tetapan) { await panggil('TETAPAN', { tetapan }) },
    async failSimpan(id, b, nama) {
      const f = (await panggil('FAIL_SIMPAN', { id, nama, jenis: b.type, data: await ke64(b) }).catch(e => { throw b.type === 'application/pdf' && /Jenis fail/.test(e.message) ? new RalatStor(LAMA) : e })).fail; ingat.set(f, b); return f },
    async failBaca(id, fail) { let b = ingat.get(fail); if (!b) { const j = await panggil('FAIL_BACA', { id, fail }); b = dari64(j.data, j.jenis); ingat.set(fail, b) } return b },
    async failPadam(id, fail) { ingat.delete(fail); await panggil('FAIL_PADAM', { id, fail }) },
    async cari(q) { return (await panggil('CARI', { q })).tempat },
    pautan: u => panggil('CARI', { q: u }),
    async petaAsas(pusat, zum) { const j = await panggil('PETA_ASAS', { pusat, zum }); return dari64(j.data, j.jenis) },
    jarak: (dari, hentian, ke, lalu = []) => panggil('JARAK', { dari, hentian, ke, lalu }),
    async peta(l) { const j = await panggil('PETA', { garis: l.garis, titik: l.titik }); return dari64(j.data, j.jenis) },
    async ai(mod, teks) { return (await panggil('AI', { mod, teks })).hasil },
    async keluar() { ingat.clear(); try { await panggil('KELUAR') } finally { sessionStorage.removeItem(K_SESI) } },
  }
}

/* ===== Demo: IndexedDB pada peranti ini sahaja, tiada rangkaian ===== */
function pangkalan(): Promise<IDBDatabase> {
  return new Promise((ok, x) => { const r = indexedDB.open('claimquest-demo', 1); r.onupgradeneeded = () => { r.result.createObjectStore('t'); r.result.createObjectStore('f'); r.result.createObjectStore('s') }; r.onsuccess = () => ok(r.result); r.onerror = () => x(r.error) })
}
export async function storDemo(): Promise<Stor> {
  const db = await pangkalan()
  const buat = <T,>(s: string, m: IDBTransactionMode, f: (o: IDBObjectStore) => IDBRequest<T>) => new Promise<T>((ok, x) => { const r = f(db.transaction(s, m).objectStore(s)); r.onsuccess = () => ok(r.result); r.onerror = () => x(new RalatStor('Storan peranti gagal atau penuh.')) })
  if (!await buat('s', 'readonly', o => o.get('tetapan'))) {
    const c = contohDemo()
    await buat('s', 'readwrite', o => o.put(c.tetapan, 'tetapan')); await buat('t', 'readwrite', o => o.put({ t: c.tuntutan, r: c.ringkas }, c.tuntutan.id))
  }
  const tiada = async (): Promise<never> => { throw new RalatStor('Google Maps tidak aktif dalam mod demo. Isi km sendiri dan muat naik gambar peta.') }
  return {
    demo: true,
    async data() { return { tetapan: lengkapTetapan(await buat('s', 'readonly', o => o.get('tetapan'))), ai: true, senarai: (await buat('t', 'readonly', o => o.getAll())).map((x: any) => x.r) } },
    async baca(id) { return (await buat('t', 'readonly', o => o.get(id))).t },
    async simpan(t, r) { const n = { versi: t.versi + 1, dikemas: new Date().toISOString() }; await buat('t', 'readwrite', o => o.put({ t: { ...t, ...n }, r: { ...r, ...n } }, t.id)); return n },
    async padam(id) { await buat('t', 'readwrite', o => o.delete(id)) },
    async simpanTetapan(s) { await buat('s', 'readwrite', o => o.put(s, 'tetapan')) },
    async failSimpan(_, b) { const id = crypto.randomUUID(); await buat('f', 'readwrite', o => o.put(b, id)); return id },
    async failBaca(_, f) { const b = await buat('f', 'readonly', o => o.get(f)); if (!b) throw new RalatStor('Fail tak dijumpai.'); return b },
    async failPadam(_, f) { await buat('f', 'readwrite', o => o.delete(f)) },
    cari: tiada, pautan: tiada, petaAsas: tiada, jarak: tiada, peta: tiada,
    // Simulasi: peraturan mudah pada peranti, bukan DeepSeek
    async ai(mod, teks): Promise<any> {
      if (mod === 'isi') { const m = /(?:tujuan|untuk|sebab)\s*:?\s*([^.\n]+)/i.exec(teks); return { tujuan: m?.[1].trim(), laluan: laluanTempatan(teks) } }
      if (mod === 'resit') { const r = tekaResit(teks); return { kategori: r.kategori, kedai: r.kedai, tarikh: r.tarikh, jumlah: r.sen ? nilai(r.sen) : '', jenisMakan: r.jenisMakan, tempoh: r.tempoh } }
      return { catatan: ['Simulasi demo: DeepSeek sebenar akan memberi catatan di sini.'] }
    },
    async keluar() { db.close() },
  }
}
export const padamDemo = () => new Promise<void>(ok => { const r = indexedDB.deleteDatabase('claimquest-demo'); r.onsuccess = r.onerror = r.onblocked = () => ok() })
