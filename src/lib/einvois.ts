import kod from './isiBorang.js?raw'
import type { Pembeli, Resit, Untuk } from './model'
import { nilai } from './wang'

export const NEGERI = ['Johor', 'Kedah', 'Kelantan', 'Melaka', 'Negeri Sembilan', 'Pahang', 'Perak', 'Perlis', 'Pulau Pinang', 'Sabah', 'Sarawak', 'Selangor', 'Terengganu', 'Kuala Lumpur', 'Labuan', 'Putrajaya']
export const PENANDA = 'javascript:' + encodeURIComponent(kod.trim())

/** Semakan bentuk sahaja. Kesahan TIN hanya diketahui oleh LHDN. */
export function semakPembeli(p: Pembeli | undefined, u: Untuk): string[] {
  const o: string[] = [], x = (s?: string) => !s?.trim(), k = u === 'syarikat'
  if (!p || x(p.nama)) o.push(k ? 'Nama syarikat' : 'Nama penuh')
  if (!p || (k ? x(p.id) : !/^\d{12}$/.test(p.id.replace(/\D/g, '')))) o.push(k ? 'No. BRN' : 'No. IC (12 angka)')
  if (!p || !/^[A-Z]{1,2}\d{8,13}$/.test(p.tin.replace(/[\s-]/g, '').toUpperCase())) o.push('No. TIN')
  if (!p || x(p.alamat) || !/^\d{5}$/.test(p.poskod.trim()) || x(p.bandar) || x(p.negeri)) o.push('Alamat penuh')
  if (!p || !/^\S+@\S+\.\S+$/.test(p.emel.trim())) o.push('E-mel')
  if (!p || p.tel.replace(/\D/g, '').length < 9) o.push('No. telefon')
  return o
}
/** Pautan borang e-invoice didahulukan; QR kaji selidik dan promosi tidak. */
export function pilihPautan(qr: string[]): { utama?: string; lain: string[] } {
  const p = [...new Set(qr.map(s => s.trim()))].filter(s => { try { return /^https?:$/.test(new URL(s).protocol) } catch { return false } }), utama = p.find(s => /e-?inv|invois|lhdn/i.test(s))
  return { utama, lain: p.filter(s => s !== utama) }
}
export const hos = (s: string) => { try { return new URL(s).hostname } catch { return '' } }

/** No. invois, ID kedai dan masa daripada teks OCR. Cadangan sahaja. */
export function tekaInvois(t: string): { noInvois: string; idKedai: string; masa: string } {
  let noInvois = ''
  for (const k of ['(?:tax\\s*)?inv(?:oice|ois)?', 'receipt|resit|rcpt', 'bill|cheque|check', 'trans(?:action)?|trx|reference|order']) {
    const m = new RegExp(`\\b(?:${k})\\s*(?:no|number|num|id|#|:)[\\s.:#]*(?!\\d{1,2}[/-]\\d{1,2}[/-])(?=[A-Z/-]*\\d)([A-Z0-9][A-Z0-9/-]{2,40})`, 'i').exec(t); if (m) { noInvois = m[1]; break }
  }
  const idKedai = /\b(?:store|outlet|branch|shop)\s*(?:[i1l]d|code|no)[\s.:#]*(?=[A-Z-]*\d)([A-Z0-9-]{3,15}|\d+ \d{3,}(?![\d/:]))/i.exec(t)?.[1].replace(' ', '') ?? ''
  const m = /\b(\d{1,2}):([0-5]\d)(?::[0-5]\d)?\s*([ap]m)?\b/i.exec(t), j = m ? +m[1] % (m[3] ? 12 : 24) + (/pm/i.test(m[3] ?? '') ? 12 : 0) : 0
  return { noInvois, idKedai, masa: m ? `${String(j).padStart(2, '0')}:${m[2]}` : '' }
}
export function dataBorang(r: Resit, p: Pembeli, untuk: Untuk) {
  const e = r.einvois
  return { claimquest: 1, untuk, nama: p.nama.trim(), id: p.id.trim(), tin: p.tin.replace(/[\s-]/g, '').toUpperCase(), sst: p.sst?.trim() ?? '', alamat: p.alamat.trim(), poskod: p.poskod.trim(), bandar: p.bandar.trim(), negeri: p.negeri, emel: p.emel.trim(), tel: p.tel.trim(), noInvois: e?.noInvois ?? '', idKedai: e?.idKedai ?? '', tarikh: r.tarikh, masa: e?.masa ?? '', jumlah: r.sen ? nilai(r.sen).replace(/,/g, '') : '' }
}
