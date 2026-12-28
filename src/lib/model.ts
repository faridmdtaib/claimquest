import { asingMasa } from './tng'
import { hariIni } from './tarikh'
import { nilaiJarak, rm, km } from './wang'

export type Arah = 'P' | 'B'
export type Halaman = 'ringkasan' | 'tuntutan' | 'borang' | 'laluan' | 'tol' | 'resit' | 'eksport' | 'tetapan'
export interface Kenderaan { jenis: string; plat: string; model: string }
export type JenisLokasi = 'rumah' | 'pejabat' | 'lain'
/** koordinat "lat,lng" menang atas alamat bila ada, sebab pin lebih tepat. */
export interface Lokasi { nama: string; alamat: string; jenis?: JenisLokasi; koordinat?: string }
/** Titik "lalu jalan ini". pada = bilangan hentian sebelum titik ini. Tak dicetak dalam borang. */
export interface Lalu { pada: number; lat: number; lng: number }
export interface LaluanBiasa { id: string; dari: string; hentian: string[]; ke: string; lalu?: Lalu[]; meter: number }
export interface Tetapan {
  /** Garisan tandatangan, lihat lib/tanda.ts. */
  tandatangan?: string
  /** Maklumat pembeli untuk minta e-invoice. Tak pernah dihantar ke AI. */
  einvois?: { utama: Untuk; individu: Pembeli; syarikat: Pembeli }
  nama: string; idPekerja: string; emel: string; jabatan: string; pelulus: string; kenderaan: Kenderaan; kadar: number; lokasi: Lokasi[]; garaj: Kenderaan[]; laluanBiasa: LaluanBiasa[] }
export interface Borang {
  nama: string; idPekerja: string; emel: string; jabatan: string; tujuan: string; pelulus: string; tarikh: string
  tripHours: string; tripDates: string; hours: string; howSpent: string; tarikhTandatangan: string
}
export interface Laluan {
  id: string; tarikh: string; dari: string; hentian: string[]; ke: string; arah: Arah; meter: number
  sumber: 'manual' | 'google'; googleMeter?: number; googleMinit?: number; melalui?: string; semakPada?: string; lalu?: Lalu[]
  peta?: string; petaSumber?: 'google' | 'muat naik'
}
export interface Tol { id: string; tarikh: string; masa: string; plaza: string; arah: Arah; sen: number; ref: string; penyata?: string; baris?: string }
export type JenisMakan = 'Breakfast' | 'Lunch' | 'Tea' | 'Dinner' | 'Supper'
export const JENIS_MAKAN: JenisMakan[] = ['Breakfast', 'Lunch', 'Tea', 'Dinner', 'Supper']
export type Untuk = 'individu' | 'syarikat'
/** id: no. IC (individu) atau BRN (syarikat). */
export interface Pembeli { nama: string; id: string; tin: string; sst?: string; alamat: string; poskod: string; bandar: string; negeri: string; emel: string; tel: string }
export const pembeliKosong = (): Pembeli => ({ nama: '', id: '', tin: '', alamat: '', poskod: '', bandar: '', negeri: '', emel: '', tel: '' })
/** muka: gambar setiap halaman untuk PDF claim. asal: PDF e-invoice asal. */
export interface EInvoisResit { untuk: Untuk; status: 'belum' | 'diminta' | 'siap'; pautan?: string; noInvois?: string; idKedai?: string; masa?: string; muka: string[]; asal?: string; dalamPdf?: boolean }
export const failResit = (r: Resit) => [...r.muka.flatMap(m => m.asal ? [m.fail, m.asal] : [m.fail]), ...(r.einvois?.muka ?? []), ...(r.einvois?.asal ? [r.einvois.asal] : [])]
export interface Muka { fail: string; asal?: string }
export type Kategori = 'makan' | 'parking' | 'hotel'
/** Hotel: tarikh = daftar masuk, keluar = daftar keluar, kedai = nama hotel. */
export interface Resit {
  id: string; kategori: Kategori; keluar?: string; bilik?: number; tarikh: string; kedai: string; jenisMakan: JenisMakan; tempoh: string
  sen: number; pecahan: { nama: string; sen: number }[]; muka: Muka[]; einvois?: EInvoisResit
}
export interface Kotak { jenis: 'dompet' | 'baki' | 'tx'; baris?: string; x: number; y: number; w: number; h: number }
export interface Penyata { id: string; nama: string; muka: { fail: string; kotak: Kotak[] }[] }
export interface Tuntutan {
  id: string; versi: number; dibuat: string; dikemas: string; arkib: boolean; dieksport?: string
  /** true = biar ruang tandatangan kosong untuk ditandatangan dengan pen. */
  tanpaTanda?: boolean
  /** PDF akhir dalam folder claim. lapuk = claim diubah selepas PDF dijana. */
  pdfDrive?: { fail: string; pada: string; lapuk?: boolean }; bayaran?: Bayaran
  borang: Borang; kenderaan: Kenderaan; kadar: number
  laluan: Laluan[]; tol: Tol[]; resit: Resit[]; penyata: Penyata[]; bayaranSyarikat: number
  susunan: string[]; privasi: { dompet: boolean; baki: boolean; lain: boolean }
}
export interface Bayaran { tarikh: string; sen: number; rujukan: string; resit: string[] }
export type Status = 'Dibayar' | 'Draf' | 'Perlu semakan' | 'Sedia' | 'Dieksport'
export interface Ringkas { id: string; tarikh: string; tujuan: string; status: Status; jumlah: number; arkib: boolean; versi: number; dikemas: string }

export const idBaru = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join('')
export const tetapanKosong = (): Tetapan => ({ nama: '', idPekerja: '', emel: '', jabatan: '', pelulus: '', kenderaan: { jenis: 'Own Vehicle', plat: '', model: '' }, kadar: 5000, lokasi: [], garaj: [], laluanBiasa: [] })
/** Tetapan lama tiada garaj, jenis lokasi atau laluan biasa. */
export function lengkapTetapan(s?: Partial<Tetapan> | null): Tetapan {
  const x = { ...tetapanKosong(), ...s }
  if (!x.garaj.length && x.kenderaan.plat.trim()) x.garaj = [{ ...x.kenderaan }]
  if (!x.garaj.length) x.garaj = [{ jenis: 'Own Vehicle', plat: '', model: '' }]
  const teka = (j: JenisLokasi, re: RegExp) => { if (!x.lokasi.some(l => l.jenis === j)) { const i = x.lokasi.findIndex(l => !l.jenis && re.test(l.nama.trim())); if (i >= 0) x.lokasi = x.lokasi.map((l, n) => n === i ? { ...l, jenis: j } : l) } }
  teka('rumah', /^(rumah|home)$/i); teka('pejabat', /^(hq|pejabat|office)$/i)
  return x
}
export const profilLengkap = (s: Tetapan) => !!s.nama.trim() && !!s.idPekerja.trim() && !!s.kenderaan.plat.trim() && s.lokasi.some(l => l.jenis === 'rumah')
/** Isi medan yang masih kosong dalam tuntutan semasa bila profil baru didaftar. Pulang true kalau ada yang berubah. */
export function isiDariProfil(t: Tuntutan, s: Tetapan): boolean {
  let ubah = false
  for (const k of ['nama', 'idPekerja', 'emel', 'jabatan', 'pelulus'] as const) if (!t.borang[k].trim() && s[k].trim()) { t.borang[k] = s[k]; ubah = true }
  if (!t.kenderaan.plat.trim() && s.kenderaan.plat.trim()) { t.kenderaan = { ...s.kenderaan }; t.kadar = s.kadar; ubah = true }
  return ubah
}

export function tuntutanBaru(s: Tetapan): Tuntutan {
  const kini = new Date().toISOString()
  return {
    id: idBaru(), versi: 0, dibuat: kini, dikemas: kini, arkib: false,
    borang: { nama: s.nama, idPekerja: s.idPekerja, emel: s.emel, jabatan: s.jabatan, pelulus: s.pelulus, tujuan: '', tarikh: hariIni(), tripHours: '', tripDates: '', hours: '', howSpent: '', tarikhTandatangan: '' },
    kenderaan: { ...s.kenderaan }, kadar: s.kadar, laluan: [], tol: [], resit: [], penyata: [], bayaranSyarikat: 0,
    susunan: [], privasi: { dompet: true, baki: true, lain: true },
  }
}
/** Salin borang dan laluan sahaja. Tol, resit, peta dan bukti lama tak ikut. */
export function duplikasi(t: Tuntutan, s: Tetapan): Tuntutan {
  const n = tuntutanBaru(s), hari = n.borang.tarikh
  n.borang = { ...t.borang, tarikh: hari, tripDates: '', tarikhTandatangan: '' }
  n.kenderaan = { ...t.kenderaan }
  n.laluan = t.laluan.map(l => ({ id: idBaru(), tarikh: hari, dari: l.dari, hentian: [...l.hentian], ke: l.ke, arah: l.arah, meter: l.meter, sumber: 'manual' as const }))
  return n
}

export const senLaluan = (t: Tuntutan, l: Laluan) => nilaiJarak(l.meter, t.kadar)
export const senResit = (r: Resit) => r.pecahan.length ? r.pecahan.reduce((a, p) => a + p.sen, 0) : r.sen
const tambah = (a: number[]) => a.reduce((x, y) => x + y, 0)
export function jumlah(t: Tuntutan) {
  const mileage = tambah(t.laluan.map(l => senLaluan(t, l))), tol = tambah(t.tol.map(x => x.sen))
  const makan = tambah(t.resit.filter(r => r.kategori === 'makan').map(senResit)), parking = tambah(t.resit.filter(r => r.kategori === 'parking').map(senResit)), hotel = tambah(t.resit.filter(r => r.kategori === 'hotel').map(senResit))
  const subtotal = mileage + tol + makan + parking + hotel
  return { mileage, tol, makan, parking, hotel, subtotal, bersih: subtotal - t.bayaranSyarikat, meter: tambah(t.laluan.map(l => l.meter)) }
}

const ikutMasa = <T extends { tarikh: string }>(a: T[]) => [...a].sort((x, y) => x.tarikh.localeCompare(y.tarikh))
export interface Baris { tarikh: string; butiran: string; km?: string; arah?: Arah; sen: number }
export function barisBorang(t: Tuntutan): { mileage: Baris[]; tol: Baris[]; parking: Baris[]; hotel: Baris[]; makan: Baris[] } {
  return {
    mileage: ikutMasa(t.laluan).map(l => ({ tarikh: l.tarikh, butiran: `${l.dari} - ${l.ke}`, km: `(${km(l.meter)}km)`, arah: l.arah, sen: senLaluan(t, l) })),
    tol: susunTol(t.tol).map(x => ({ tarikh: x.tarikh, butiran: x.plaza, arah: x.arah, sen: x.sen })),
    parking: ikutMasa(t.resit.filter(r => r.kategori === 'parking')).flatMap(r => (r.pecahan.length ? r.pecahan : [{ nama: '', sen: r.sen }]).map(p => ({ tarikh: r.tarikh, butiran: r.kedai + (r.tempoh ? ` (${r.tempoh})` : '') + (p.nama ? ` (${p.nama})` : ''), sen: p.sen }))),
    hotel: susunHotel(t.resit).map(r => ({ tarikh: r.tarikh, butiran: r.kedai + teksInap(r), sen: senResit(r) })),
    makan: susunMakan(t.resit).flatMap(r => (r.pecahan.length ? r.pecahan : [{ nama: '', sen: r.sen }]).map(p => ({ tarikh: r.tarikh, butiran: `${r.jenisMakan}: ${r.kedai}` + (p.nama ? ` (${p.nama})` : ''), sen: p.sen }))),
  }
}
export const susunTol = (a: Tol[]) => [...a].sort((x, y) => (x.tarikh + x.masa).localeCompare(y.tarikh + y.masa))
/** Cadangan arah: tol selepas rehat panjang terakhir (90 minit) pada hari itu ialah perjalanan balik. */
export function cadangArahTol(a: { tarikh: string; masa: string }[]): Arah[] {
  const m = (s: string) => +s.slice(0, 2) * 60 + +s.slice(3)
  return a.map(x => {
    const h = a.filter(y => y.tarikh === x.tarikh && y.masa).map(y => m(y.masa)).sort((p, q) => p - q); let mula = -1
    for (let i = 1; i < h.length; i++) if (h[i] - h[i - 1] >= 90) mula = h[i]
    if (!x.masa) return 'P'
    return mula >= 0 ? m(x.masa) >= mula ? 'B' : 'P' : h[0] < 720 ? 'P' : 'B'
  })
}
const sama = (a: string, b?: string) => !!b?.trim() && a.trim().toLowerCase() === b.trim().toLowerCase()
export const keRumah = (ke: string, s: Tetapan) => sama(ke, s.lokasi.find(l => l.jenis === 'rumah')?.nama)
/** Arah yang nampak tersilap: laluan ke rumah bertanda P, dan tol bertanda B sebelum perjalanan balik bermula. */
export function arahSilap(t: Tuntutan, s: Tetapan) {
  const c = cadangArahTol(t.tol)
  return { laluan: t.laluan.filter(l => l.arah === 'P' && keRumah(l.ke, s)), tol: t.tol.filter((x, i) => x.masa && x.arah === 'B' && c[i] === 'P' && t.tol.some((y, j) => y.tarikh === x.tarikh && y.masa && c[j] === 'B')) }
}
/** Rekod lama: masa yang tercantum pada nama plaza dipindahkan ke medan masa. */
export function baikiTol(t: Tuntutan): Tuntutan {
  for (const x of t.tol) if (!x.masa) { const p = asingMasa(x.plaza); if (p.masa) { x.plaza = p.nama; x.masa = p.masa } }
  return t
}
export const susunHotel = (a: Resit[]) => ikutMasa(a.filter(r => r.kategori === 'hotel'))
export const malam = (r: Resit) => { const n = (Date.parse(r.keluar ?? '') - Date.parse(r.tarikh)) / 864e5; return n > 0 ? Math.round(n) : 0 }
/** " (3D2N)" atau " (3D2N, 2 rooms)". */
export const teksInap = (r: Resit) => { const n = malam(r), a = [...n ? [`${n + 1}D${n}N`] : [], ...(r.bilik ?? 1) > 1 ? [`${r.bilik} rooms`] : []]; return a.length ? ` (${a.join(', ')})` : '' }
/** Semua hari dalam claim: tarikh perjalanan, laluan, dan setiap hari menginap. */
export function hariClaim(t: Tuntutan): Set<string> {
  const h = new Set([t.borang.tarikh, ...t.laluan.map(l => l.tarikh)])
  for (const r of susunHotel(t.resit)) for (let i = 0, n = Math.min(malam(r), 60); n && i <= n; i++) h.add(new Date(Date.parse(r.tarikh) + i * 864e5).toISOString().slice(0, 10))
  return h
}
export const susunMakan = (a: Resit[]) => a.filter(r => r.kategori === 'makan').sort((x, y) => x.tarikh.localeCompare(y.tarikh) || JENIS_MAKAN.indexOf(x.jenisMakan) - JENIS_MAKAN.indexOf(y.jenisMakan))
export const tajukLaluan = (l: Laluan) => [l.dari, ...l.hentian, l.ke].join(' - ') + ` (${km(l.meter)}km)`

export interface Isu { tahap: 'ralat' | 'amaran'; bukti?: boolean; mesej: string; ke: Halaman }
/** Semakan dibuat dalam kod sahaja, bukan oleh AI. */
export function semak(t: Tuntutan, s?: Tetapan): Isu[] {
  const o: Isu[] = [], b = t.borang
  const r = (mesej: string, ke: Halaman) => o.push({ tahap: 'ralat', mesej, ke })
  const a = (mesej: string, ke: Halaman, bukti = false) => o.push({ tahap: 'amaran', mesej, ke, bukti })
  if (!b.nama.trim()) r('Nama belum diisi.', 'borang')
  if (!b.idPekerja.trim()) r('ID pekerja belum diisi.', 'borang')
  if (!b.tujuan.trim()) r('Tujuan perjalanan belum diisi.', 'borang')
  if (!b.tarikh) r('Tarikh perjalanan belum diisi.', 'borang')
  if (t.laluan.length && !t.kenderaan.plat.trim()) r('No. pendaftaran kenderaan belum diisi.', 'borang')
  if (!t.laluan.length && !t.tol.length && !t.resit.length) r('Belum ada sebarang item tuntutan.', 'laluan')
  const kabur = new Set<string>()
  for (const l of t.laluan) {
    const n = `${l.dari || '?'} → ${l.ke || '?'}`
    if (!l.dari.trim() || !l.ke.trim()) r(`Laluan ${n} belum lengkap.`, 'laluan')
    if (!l.tarikh) r(`Laluan ${n} tiada tarikh.`, 'laluan')
    if (!l.meter) r(`Laluan ${n} belum ada jarak.`, 'laluan')
    if (!l.peta) a(`Peta untuk ${n} belum dilampirkan.`, 'laluan', true)
    if (l.googleMeter && Math.abs(l.googleMeter - l.meter) > Math.max(1000, l.googleMeter * 0.05)) a(`Jarak ${n} ialah ${km(l.meter)} km, Google Maps ${km(l.googleMeter)} km.`, 'laluan')
    if (s) for (const x of [l.dari, ...l.hentian, l.ke]) if (/^[A-Z]{2,5}$/.test(x.trim()) && !cariAlamat(x, s)) kabur.add(x.trim())
  }
  if (s) { const x = arahSilap(t, s); for (const l of x.laluan) a(`${l.dari} → ${l.ke} ditanda Pergi (P), sepatutnya Balik (B)?`, 'laluan'); for (const y of x.tol) a(`Tol ${y.plaza} ${y.masa} ditanda Balik (B), sepatutnya Pergi (P)?`, 'tol') }
  for (const k of kabur) a(`Alamat untuk singkatan "${k}" belum disahkan.`, 'tetapan')
  const nampak = new Set<string>()
  for (const x of t.tol) {
    if (!x.plaza.trim() || !x.tarikh) r('Ada baris tol tanpa plaza atau tarikh.', 'tol')
    if (!x.sen) r(`Tol ${x.plaza} belum ada amaun.`, 'tol')
    if (!x.penyata) a(`Tol ${x.plaza} ${rm(x.sen)} tiada bukti penyata.`, 'tol', true)
    const k = kunciTol(x); if (nampak.has(k)) a(`Tol ${x.plaza} ${x.masa} mungkin berulang.`, 'tol'); nampak.add(k)
  }
  for (const x of t.resit) {
    const jenis = x.kategori, n = x.kedai || '(tanpa nama)'
    if (!x.kedai.trim() || !x.tarikh) r(`Resit ${jenis} ${n} belum lengkap.`, 'resit')
    if (!senResit(x)) r(`Resit ${jenis} ${n} belum ada amaun.`, 'resit')
    if (x.kategori === 'hotel' && x.tarikh && !malam(x)) r(`Resit hotel ${n}: tarikh daftar keluar mesti selepas daftar masuk.`, 'resit')
    if (!x.muka.length) a(`Resit ${jenis} ${n} ${rm(senResit(x))} belum dilampirkan.`, 'resit', true)
    if (x.pecahan.length && senResit(x) > x.sen) r(`Pecahan ${n} melebihi jumlah resit.`, 'resit')
    else if (x.pecahan.length && senResit(x) < x.sen) a(`Pecahan ${n} kurang ${rm(x.sen - senResit(x))} daripada jumlah resit.`, 'resit')
    const k = [x.kategori, x.tarikh, x.kedai.toLowerCase().trim(), x.sen].join('|'); if (nampak.has(k)) a(`Resit ${n} ${rm(x.sen)} mungkin berulang.`, 'resit'); nampak.add(k)
  }
  const hari = hariClaim(t)
  for (const x of t.tol) if (x.tarikh && !hari.has(x.tarikh)) a(`Tarikh tol ${x.plaza} tak sama dengan tarikh perjalanan.`, 'tol')
  const trip = [b.tarikh, ...t.laluan.map(l => l.tarikh)].filter(Boolean).sort()
  for (const x of susunHotel(t.resit)) if (malam(x) && trip.length && (x.tarikh > trip[trip.length - 1] || x.keluar! < trip[0])) a(`Resit hotel ${x.kedai || ''}: tarikh menginap di luar tarikh perjalanan.`, 'resit')
  for (const x of t.resit) if (x.kategori !== 'hotel' && x.tarikh && !hari.has(x.tarikh)) a(`Tarikh resit ${x.kedai} tak sama dengan tarikh perjalanan.`, 'resit')
  if (t.bayaranSyarikat > jumlah(t).subtotal) r('Bayaran syarikat melebihi subtotal.', 'eksport')
  return o
}
export const kunciTol = (x: { tarikh: string; masa: string; plaza: string; sen: number }) => [x.tarikh, x.masa, x.plaza.toUpperCase().replace(/[^A-Z0-9]/g, ''), x.sen].join('|')
/** Padankan transaksi penyata dengan baris tol sedia ada. */
export function padanTol(x: { ref: string; tarikh: string; masa: string; plaza: string; sen: number }, tol: Tol[]) {
  return tol.find(y => x.ref && y.ref ? x.ref === y.ref : kunciTol({ ...x, masa: y.masa && x.masa }) === kunciTol({ ...y, masa: x.masa && y.masa }))
}
export function status(t: Tuntutan, s?: Tetapan): Status {
  if (t.bayaran) return 'Dibayar'
  if (t.dieksport) return 'Dieksport'
  if (!t.laluan.length && !t.tol.length && !t.resit.length || !t.borang.tujuan.trim()) return 'Draf'
  return semak(t, s).length ? 'Perlu semakan' : 'Sedia'
}
export function cariAlamat(nama: string, s: Tetapan) {
  const l = s.lokasi.find(l => (l.koordinat || l.alamat.trim()) && l.nama.trim().toLowerCase() === nama.trim().toLowerCase())
  return l && (l.koordinat || l.alamat)
}
export function pautanMaps(l: Laluan, s: Tetapan) {
  const al = (x: string) => cariAlamat(x, s) ?? x
  const q = new URLSearchParams({ api: '1', origin: al(l.dari), destination: al(l.ke), travelmode: 'driving' })
  if (l.hentian.length) q.set('waypoints', l.hentian.map(al).join('|'))
  return 'https://www.google.com/maps/dir/?' + q
}
export const ringkas = (t: Tuntutan, s?: Tetapan): Ringkas => ({ id: t.id, tarikh: t.borang.tarikh, tujuan: t.borang.tujuan, status: status(t, s), jumlah: jumlah(t).bersih, arkib: t.arkib, versi: t.versi, dikemas: t.dikemas })
