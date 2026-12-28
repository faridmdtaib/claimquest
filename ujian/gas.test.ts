import { describe, expect, it } from 'vitest'
import { hidupkan } from './gas-olok'
import { tetapanKosong, tuntutanBaru, ringkas } from '../src/lib/model'

const KATA = 'kereta-merah-88'
function sedia(o = {}) { const g = hidupkan(o); expect(g.ctx.tetapAkaun_('Pemilik', KATA)).toBe(''); const token = g.hantar({ tindakan: 'MASUK', id: 'pemilik', kata: KATA }).token; return { ...g, token, h: (tindakan: string, x = {}) => g.hantar({ tindakan, token, ...x }) } }
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='

describe('capaian', () => {
  it('semua tindakan ditolak tanpa sesi', () => {
    const g = sedia()
    for (const t of ['DATA', 'BACA', 'SIMPAN', 'PADAM', 'TETAPAN', 'FAIL_SIMPAN', 'FAIL_BACA', 'FAIL_PADAM', 'JARAK', 'PETA', 'AI', 'KELUAR', 'X']) for (const token of [undefined, 'a'.repeat(64), {}]) expect(g.hantar({ tindakan: t, token }).status).toBe('sesi')
  })
  it('kata laluan salah, kunci selepas 5 kali, log keluar', () => {
    const g = sedia()
    expect(g.h('KELUAR').status).toBe('ok'); expect(g.h('DATA').status).toBe('sesi')
    expect(g.hantar({ tindakan: 'MASUK', id: 'orang.lain', kata: KATA }).status).toBe('ralat')
    for (let i = 0; i < 4; i++) g.hantar({ tindakan: 'MASUK', id: 'pemilik', kata: 'x' })
    expect(g.hantar({ tindakan: 'MASUK', id: 'pemilik', kata: KATA }).mesej).toMatch(/Terlalu banyak/)
  })
  it('tukar akaun membatalkan sesi lama; kata laluan tak disimpan', () => {
    const g = sedia(); expect(JSON.stringify([...g.sifat])).not.toContain(KATA)
    g.ctx.tetapAkaun_('lain', 'kunci-baharu-99'); expect(g.h('DATA').status).toBe('sesi')
    expect(g.ctx.tetapAkaun_('abc', 'pendek')).not.toBe('')
  })
  it('tiada akaun', () => { expect(hidupkan().hantar({ tindakan: 'MASUK', id: 'a', kata: 'b' }).mesej).toMatch(/belum disediakan/) })
})
describe('storan', () => {
  it('simpan, baca, konflik, padam', () => {
    const g = sedia(), t = tuntutanBaru(tetapanKosong()); t.borang.tujuan = '=IMPORTXML("x")'
    const s = g.h('SIMPAN', { tuntutan: t, ringkas: ringkas(t) }); expect(s).toMatchObject({ status: 'ok', versi: 1 })
    expect(g.h('BACA', { id: t.id }).tuntutan.borang.tujuan).toBe(t.borang.tujuan)
    expect(g.h('SIMPAN', { tuntutan: t }).status).toBe('konflik') // versi 0 lama
    expect(g.h('SIMPAN', { tuntutan: { ...t, versi: 1 }, ringkas: { jumlah: 16835, status: 'Sedia' } }).versi).toBe(2)
    expect(g.h('DATA').senarai).toMatchObject([{ id: t.id, jumlah: 16835, status: 'Sedia', versi: 2 }])
    expect(g.h('PADAM', { id: t.id }).status).toBe('ok'); expect(g.h('DATA').senarai).toEqual([])
    expect(g.h('SIMPAN', { tuntutan: { ...t, versi: 2 } }).status).toBe('konflik')
  })
  it('fail: jenis disahkan dan hanya dari folder tuntutan', () => {
    const g = sedia(), t = tuntutanBaru(tetapanKosong()), u = tuntutanBaru(tetapanKosong()); g.h('SIMPAN', { tuntutan: t }); g.h('SIMPAN', { tuntutan: u })
    expect(g.h('FAIL_SIMPAN', { id: t.id, jenis: 'text/html', data: PNG }).status).toBe('ralat')
    expect(g.h('FAIL_SIMPAN', { id: t.id, jenis: 'image/jpeg', data: PNG }).status).toBe('ralat')
    expect(g.h('FAIL_SIMPAN', { id: t.id, jenis: 'application/pdf', data: PNG }).status).toBe('ralat')
    const pdf = g.h('FAIL_SIMPAN', { id: t.id, jenis: 'application/pdf', nama: 'Claim 01.01.2027 ALI', data: Buffer.from('%PDF-1.7 x').toString('base64') }); expect(g.semua.get(pdf.fail).nama).toBe('Claim 01.01.2027 ALI.pdf'); expect(g.h('FAIL_BACA', { id: t.id, fail: pdf.fail }).jenis).toBe('application/pdf')
    const f = g.h('FAIL_SIMPAN', { id: t.id, jenis: 'image/png', data: PNG, nama: '../x' }).fail
    expect(g.h('FAIL_BACA', { id: t.id, fail: f })).toMatchObject({ jenis: 'image/png', data: PNG })
    expect(g.h('FAIL_BACA', { id: u.id, fail: f }).status).toBe('ralat')
    const luar = g.ctx.DriveApp.createFolder('Rahsia').createFile('gaji.txt', 'x', 'text/plain'); expect(g.h('FAIL_BACA', { id: t.id, fail: luar.getId() }).status).toBe('ralat')
    expect(g.h('FAIL_PADAM', { id: t.id, fail: f }).status).toBe('ok'); expect(g.semua.get(f).buang).toBe(true)
  })
  it('tandatangan disimpan berasingan dan boleh dibuang', () => {
    const g = sedia(), s = { ...tetapanKosong(), nama: 'Ali' }, tt = Array(900).fill('100,200').join(' ')
    expect(g.h('TETAPAN', { tetapan: { ...s, tandatangan: tt } }).status).toBe('ok'); expect(g.h('DATA').tetapan).toEqual({ ...s, tandatangan: tt })
    for (const x of ['<svg>', 5, '1'.repeat(8001)]) expect(g.h('TETAPAN', { tetapan: { ...s, tandatangan: x } }).status).toBe('ralat')
    expect(g.h('TETAPAN', { tetapan: { ...s, tandatangan: '' } }).status).toBe('ok'); expect(g.h('DATA').tetapan).toEqual(s)
  })
  it('tetapan', () => { const g = sedia(), s = { ...tetapanKosong(), nama: 'Ali' }; expect(g.h('TETAPAN', { tetapan: s }).status).toBe('ok'); expect(g.h('DATA').tetapan).toEqual(s); expect(g.h('TETAPAN', { tetapan: [] }).status).toBe('ralat') })
})
describe('peta dan AI', () => {
  it('jarak dijumlah semua kaki', () => {
    const g = sedia(); expect(g.h('JARAK', { dari: 'A', hentian: ['B'], ke: 'C' }).laluan[0]).toMatchObject({ meter: 20001, minit: 20 })
    expect(g.h('JARAK', { dari: '', ke: 'C' }).status).toBe('ralat'); expect(g.h('PETA', { garis: 'abcd', titik: [[3, 101], [3.1, 101.1]] }).jenis).toBe('image/png')
  })
  it('titik lalu tak jadi hentian', () => {
    const g = sedia(), a = g.h('JARAK', { dari: 'A', hentian: ['B'], ke: 'C', lalu: [{ pada: 0, lat: 3.02, lng: 101.2 }, { pada: 1, lat: 3.04, lng: 101.3 }] }).laluan[0]
    expect(a.meter).toBe(40006); expect(a.titik).toHaveLength(3); expect(a.alamat).toHaveLength(3)
    expect(g.h('JARAK', { dari: 'A', ke: 'C', lalu: [{ pada: 0, lat: 'x', lng: 1 }] }).status).toBe('ralat')
  })
  it('cari tempat, pautan dan peta asas', () => {
    const g = sedia(); let diminta: string[] = []
    expect(g.h('CARI', { q: 'Shah Alam' }).tempat).toEqual([{ alamat: 'Alamat Shah Alam', lat: 3.05, lng: 101.5 }])
    expect(g.h('CARI', { q: '3.1, 101.6' }).tempat[0]).toMatchObject({ lat: 3.1, lng: 101.6 })
    g.ctx.UrlFetchApp.fetch = (u: string) => { diminta.push(u); return { getHeaders: () => ({ Location: 'https://www.google.com/maps/place/Klinik+Contoh/@3.0,101.0,17z/data=!3d3.123456!4d101.654321' }) } }
    expect(g.h('CARI', { q: 'https://maps.app.goo.gl/abc' }).tempat[0]).toMatchObject({ lat: 3.123456, lng: 101.654321, alamat: expect.stringContaining('Klinik Contoh') }); expect(diminta).toHaveLength(1)
    const ke = (Location: string) => { g.ctx.UrlFetchApp.fetch = () => ({ getHeaders: () => ({ Location }) }); return g.h('CARI', { q: 'https://maps.app.goo.gl/abc' }) }
    expect(ke('https://maps.google.com/?q=Klinik+Contoh,+1+Jalan+Rekaan&ftid=0x1:0x2')).toMatchObject({ tempat: [], nama: 'Klinik Contoh, 1 Jalan Rekaan' }); expect(ke('https://www.google.com/maps/place/Klinik+Contoh/data=!4m2!3m1!1s0x1:0x2')).toMatchObject({ tempat: [], nama: 'Klinik Contoh' })
    expect(ke('https://www.google.com/maps/dir/A/B/@3.0,101.0,12z')).toMatchObject({ tempat: [], jenis: 'laluan' })
    g.ctx.UrlFetchApp.fetch = (u: string) => { diminta.push(u); return { getHeaders: () => ({}) } }
    diminta = []; for (const q of ['https://jahat.example/maps', 'http://maps.app.goo.gl/x', 'https://maps.app.goo.gl.jahat.example/x', 'https://google.com/url?q=x']) expect(g.h('CARI', { q }).status).toBe('ralat'); expect(diminta).toEqual([])
    g.ctx.UrlFetchApp.fetch = (u: string) => { diminta.push(u); return { getHeaders: () => ({ Location: 'http://169.254.169.254/' }) } }
    expect(g.h('CARI', { q: 'https://maps.app.goo.gl/abc' }).status).toBe('ralat'); expect(diminta).toHaveLength(1)
    expect(g.h('PETA_ASAS', { pusat: [3, 101], zum: 12 }).jenis).toBe('image/png'); expect(g.h('PETA_ASAS', { pusat: [3, 101], zum: 40 }).status).toBe('ralat')
    expect(g.hantar({ tindakan: 'CARI', q: 'Shah Alam' }).status).toBe('sesi')
  })
  it('AI: nilai yang tiada dalam teks dibuang, emel ditapis, ralat mesra', () => {
    let dihantar = ''
    const g = sedia({ deepseek: (b: any) => { dihantar = b.messages[1].content; return [200, JSON.stringify({ kategori: 'makan', kedai: 'Warung', tarikh: '2026-01-05', jumlah: '99.00', jenisMakan: 'Brunch', kelulusan: 'ya' })] } })
    expect(g.h('AI', { mod: 'resit', teks: 'x' }).mesej).toMatch(/belum dipasang/)
    g.sifat.set('DEEPSEEK_API_KEY', 'k'); const r = g.h('AI', { mod: 'resit', teks: 'Warung a@b.com 05/01/2026 TOTAL 8.60' })
    expect(r.hasil).toEqual({ kategori: 'makan', kedai: 'Warung', tarikh: '2026-01-05' }); expect(dihantar).not.toContain('a@b.com'); expect(JSON.stringify(r)).not.toContain('"k"')
  })
  it('AI: laluan, tempat rekaan dibuang', () => {
    const g = sedia({ deepseek: () => [200, JSON.stringify({ tujuan: 'Mesyuarat', laluan: [{ dari: 'rumah', hentian: ['HQ', 'Ipoh'], ke: 'Shah Alam', arah: 'P', km: 90 }, { dari: 'Shah Alam', ke: 'Johor' }] })] }); g.sifat.set('DEEPSEEK_API_KEY', 'k')
    expect(g.h('AI', { mod: 'isi', teks: 'Mesyuarat. Dari rumah singgah HQ ke Shah Alam' }).hasil).toEqual({ tujuan: 'Mesyuarat', laluan: [{ dari: 'rumah', hentian: ['HQ'], ke: 'Shah Alam', arah: 'P', petikan: '' }] })
  })
  it('AI gagal', () => { const g = sedia({ deepseek: () => [402, ''] }); g.sifat.set('DEEPSEEK_API_KEY', 'k'); expect(g.h('AI', { mod: 'isi', teks: 'x' })).toMatchObject({ status: 'ralat', mesej: expect.stringMatching(/Baki/) }) })
})
