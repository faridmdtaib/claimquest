import { describe, expect, it } from 'vitest'
import { keSen, keMeter, keKadar, nilaiJarak, rm, km, teksKadar } from '../src/lib/wang'
import { arahSilap, baikiTol, barisBorang, cadangArahTol, duplikasi, idBaru, jumlah, padanTol, semak, status, tetapanKosong, tuntutanBaru, pautanMaps, type Tuntutan } from '../src/lib/model'
import { bacaLL, dariDunia, dunia, muatkan, nyahkod, sisipLalu } from '../src/lib/geo'
import { cariAlamat, isiDariProfil, lengkapTetapan, profilLengkap } from '../src/lib/model'
import { tekaPeta } from '../src/lib/bacaPeta'
import { kotakTanda, laluanTanda, tambahGaris, tandaSah } from '../src/lib/tanda'
import { cariTempat, pecahAlamat } from '../src/lib/cari'
import { pilihPautan, semakPembeli, tekaInvois } from '../src/lib/einvois'
import { tekaResit, cariTarikh } from '../src/lib/bacaResit'
import { laluanTempatan, tapis } from '../src/lib/ai'
import { asingMasa, bacaMuka, ialahTol, type Sel } from '../src/lib/tng'

describe('wang', () => {
  it('tepat tanpa titik terapung', () => {
    expect([91600, 15100, 89800].map(m => nilaiJarak(m, 5000))).toEqual([4580, 755, 4490])
    expect(nilaiJarak(1010, 5000)).toBe(51) // 0.505 dibundar ke atas
    expect(keSen('1,234.5')).toBe(123450); expect(keSen('RM 0.07')).toBe(7); expect(keSen('abc')).toBeNull(); expect(keSen('1.234')).toBeNull(); expect(keSen('')).toBeNull()
    expect(keMeter('91.6 km')).toBe(91600); expect(keKadar('0.50')).toBe(5000); expect(teksKadar(5000)).toBe('0.50'); expect(teksKadar(5525)).toBe('0.5525')
    expect(rm(123456789)).toBe('RM 1,234,567.89'); expect(km(196500)).toBe('196.5'); expect(km(90000)).toBe('90.0'); expect(km(1050)).toBe('1.05')
  })
})

function contoh(): Tuntutan {
  const t = tuntutanBaru({ ...tetapanKosong(), nama: 'Ali', idPekerja: '0012', kenderaan: { jenis: 'Own Vehicle', plat: 'ABC1', model: 'X' } })
  Object.assign(t.borang, { tarikh: '2026-01-05', tujuan: 'Mesyuarat' })
  const l = (dari: string, ke: string, meter: number, arah: 'P' | 'B', hentian: string[] = []) => ({ id: idBaru(), tarikh: '2026-01-05', dari, ke, hentian, arah, meter, sumber: 'manual' as const, peta: 'f' })
  t.laluan = [l('Rumah', 'Pejabat B', 91600, 'P', ['Pejabat A']), l('Pejabat B', 'Klien', 15100, 'P'), l('Klien', 'Rumah', 89800, 'B', ['Pejabat A'])]
  t.tol = [369, 105, 100, 246].map((sen, i) => ({ id: idBaru(), tarikh: '2026-01-05', masa: `1${i}:00`, plaza: 'P' + i, arah: 'P' as const, sen, ref: 'r' + i, penyata: 'p' }))
  const r = (kategori: 'makan' | 'parking', kedai: string, sen: number) => ({ id: idBaru(), kategori, kedai, sen, tarikh: '2026-01-05', jenisMakan: 'Lunch' as const, tempoh: '', pecahan: [], muka: [{ fail: 'x' }] })
  t.resit = [r('makan', 'A', 860), r('makan', 'B', 1750), r('makan', 'C', 3068), r('parking', 'D', 512)]
  return t
}
describe('tuntutan', () => {
  it('jumlah penerimaan', () => {
    const t = contoh()
    expect(jumlah(t)).toMatchObject({ mileage: 9825, tol: 820, makan: 5678, parking: 512, subtotal: 16835, bersih: 16835, meter: 196500 })
    t.bayaranSyarikat = 2000; expect(jumlah(t).bersih).toBe(14835)
    expect(status(t)).toBe('Sedia')
  })
  it('pecahan tak dikira dua kali', () => {
    const t = contoh(); t.resit[2].pecahan = [{ nama: 'Ali', sen: 1534 }, { nama: 'Abu', sen: 1534 }]
    expect(jumlah(t).makan).toBe(5678); expect(barisBorang(t).makan).toHaveLength(4)
    t.resit[2].pecahan[0].sen = 9999; expect(semak(t).some(i => i.tahap === 'ralat' && /melebihi/.test(i.mesej))).toBe(true)
  })
  it('bukti hilang, pendua, tarikh, singkatan', () => {
    const t = contoh(); t.resit[3].muka = []; t.tol.push({ ...t.tol[0], id: 'z' }); t.tol[1].tarikh = '2026-01-09'; t.laluan[0].hentian = ['HQ']
    const m = semak(t, tetapanKosong()).map(i => i.mesej).join('\n')
    expect(m).toMatch(/parking D .*belum dilampirkan/); expect(m).toMatch(/P0 .*berulang/); expect(m).toMatch(/P1 tak sama/); expect(m).toMatch(/"HQ"/); expect(status(t)).toBe('Perlu semakan')
  })
  it('duplikasi buang bukti, kadar profil baharu tak ubah tuntutan lama', () => {
    const t = contoh(), d = duplikasi(t, { ...tetapanKosong(), kadar: 6000 })
    expect([d.tol, d.resit, d.penyata]).toEqual([[], [], []]); expect(d.laluan.every(l => !l.peta)).toBe(true); expect(d.kadar).toBe(6000); expect(t.kadar).toBe(5000); expect(d.borang.idPekerja).toBe('0012')
  })
  it('import dua kali dipadankan', () => {
    const t = contoh(), x = { ref: 'r0', tarikh: '2026-01-05', masa: '10:00', plaza: 'P0', sen: 369 }
    expect(padanTol(x, t.tol)?.id).toBe(t.tol[0].id)
    t.tol[0].ref = ''; expect(padanTol(x, t.tol)?.id).toBe(t.tol[0].id); t.tol[0].masa = ''; expect(padanTol(x, t.tol)?.id).toBe(t.tol[0].id)
    expect(padanTol({ ...x, sen: 1 }, t.tol)).toBeUndefined()
  })
  it('pautan Google Maps guna alamat dan hentian', () => {
    const u = new URL(pautanMaps({ ...contoh().laluan[0], hentian: ['HQ'] }, { ...tetapanKosong(), lokasi: [{ nama: 'hq', alamat: '1 Jalan A' }] }))
    expect(u.searchParams.get('waypoints')).toBe('1 Jalan A'); expect(u.searchParams.get('origin')).toBe('Rumah')
  })
})
describe('resit', () => {
  it('restoran', () => {
    const r = tekaResit('WARUNG BISTRO\n(2024 1-K) NO 9 JALAN\nTAX INVOICE\n05012026 07:46:24\nMasala 3.90\nSUB TOTAL 8.10\nTOTAL AMOUNT RM 8.60\nCash Tendered 9.00\nChange 0.40')
    expect(r).toMatchObject({ kategori: 'makan', kedai: 'Warung Bistro', tarikh: '2026-01-05', sen: 860, jenisMakan: 'Breakfast' })
  })
  it('kiosk dan parking', () => {
    expect(tekaResit('#231\nKFC Mall Contoh\n05/01/2026 2:59 PM\nSubtotal/Item sold: 1 16.50\nService Tax 6% 0.99\nEI-KioskCash Total 17.50\nCash 20.00\n2.50 Change')).toMatchObject({ sen: 1750, jenisMakan: 'Lunch', kedai: 'KFC Mall Contoh' })
    expect(tekaResit('PARKING\n05/01/2026\nTempoh : 1 jam 48 min\nJumlah RM 5.12')).toMatchObject({ kategori: 'parking', sen: 512, tempoh: '1 jam 48 min' })
    expect(tekaResit('')).toMatchObject({ sen: 0, tarikh: '', kedai: '' })
  })
  it('tarikh', () => { expect(cariTarikh('32/01/2026 5 Dis 2026')).toBe('2026-12-05'); expect(cariTarikh('5-1-26')).toBe('2026-01-05') })
})
describe('geo', () => {
  it('polyline dan unjuran', () => {
    expect(nyahkod('_p~iF~ps|U_ulLnnqC_mqNvxq`@')).toEqual([[38.5, -120.2], [40.7, -120.95], [43.252, -126.453]])
    const p = dariDunia(dunia([3.07, 101.52], 14), 14); expect(p[0]).toBeCloseTo(3.07, 8); expect(p[1]).toBeCloseTo(101.52, 8)
    const m = muatkan([[3, 101], [3.2, 101.7]]); for (const q of [[3, 101], [3.2, 101.7]] as const) expect(Math.abs(dunia([q[0], q[1]], m.zum)[0] - dunia(m.pusat, m.zum)[0])).toBeLessThan(320)
    expect(bacaLL('3.1, 101.5')).toEqual([3.1, 101.5]); expect(bacaLL('Jalan 3')).toBeNull()
  })
  it('titik lalu disisip ikut turutan laluan', () => {
    const g: [number, number][] = [[3, 101], [3, 101.1], [3, 101.2], [3, 101.3]], h: [number, number][] = [[3, 101.15]]
    let l = sisipLalu([3.01, 101.25], g, h, []); expect(l[0].pada).toBe(1)
    l = sisipLalu([3.01, 101.05], g, h, l); expect(l.map(x => x.pada)).toEqual([0, 1])
    l = sisipLalu([3.01, 101.2], g, h, l); expect(l.map(x => x.lng)).toEqual([101.05, 101.2, 101.25])
  })
})
describe('screenshot Google Maps', () => {
  it('tempat dan jarak, bukan skala peta', () => {
    const h = tekaPeta('® Your location ...\nO Work\nLA.\n© Klinik Contoh Sdn Bhd', '5 mi\n10 km\n8 1hr 50 min-90 km wom XxX\nG Ask Maps')
    expect(h).toMatchObject({ meter: 90000, minit: 110 }); expect(h.tempat).toEqual([{ teks: 'Your location', jenis: 'peranti' }, { teks: 'Work', jenis: 'pejabat' }, { teks: 'Klinik Contoh Sdn Bhd' }])
    expect(tekaPeta('Rumah\nTambah hentian\nHQ', '18 min (15.1 km)').tempat.map(x => x.teks)).toEqual(['Rumah']) // HQ dua huruf: pengguna isi
    expect(tekaPeta('', '18 min (15.1 km)\n25 min 17,4 km\n20 km').calon).toEqual([15100, 17400]); expect(tekaPeta('', '5 km\n10 km').meter).toBe(0); expect(tekaPeta('', '2 jam 5 min 1,204 km')).toMatchObject({ meter: 1204000, minit: 125 })
  })
})
describe('e-invoice', () => {
  const p = { nama: 'Ali Contoh', id: '900101-01-1234', tin: 'IG 12345678901', alamat: '1, Jalan Rekaan', poskod: '40000', bandar: 'Shah Alam', negeri: 'Selangor', emel: 'ali@contoh.my', tel: '012-3456789' }
  it('no. invois, ID kedai dan masa', () => {
    expect(tekaInvois('[Store 1D: 1010978)\nHost: Kiosk2 24/12/2026\n2:59 PM\nTax Invoice #\n330046\nOrder Type: X')).toEqual({ noInvois: '330046', idKedai: '1010978', masa: '14:59' })
    expect(tekaInvois('TAX INVOICE\nDate: 24/12/2026 07:46:24\nReceipt No: A-00123')).toEqual({ noInvois: 'A-00123', idKedai: '', masa: '07:46' }); expect(tekaInvois('Invoice No: 24/12/2026').noInvois).toBe('')
    expect(tekaInvois('Store ID: 10 10978]').idKedai).toBe('1010978'); expect(tekaInvois('Store ID: 123 24/12/2026').idKedai).toBe('123'); expect(tekaInvois('(Store ID: 10 9 2').idKedai).toBe('')
  })
  it('QR e-invoice didahulukan, bukan kaji selidik', () => {
    expect(pilihPautan(['https://survey.contoh.my/x', 'https://einvoice.contoh.my/?key=a+b', 'javascript:alert(1)', 'teks'])).toEqual({ utama: 'https://einvoice.contoh.my/?key=a+b', lain: ['https://survey.contoh.my/x'] })
  })
  it('semakan pembeli', () => { expect(semakPembeli(p, 'individu')).toEqual([]); expect(semakPembeli({ ...p, id: '123', poskod: '4' }, 'individu')).toEqual(['No. IC (12 angka)', 'Alamat penuh']); expect(semakPembeli(undefined, 'syarikat')).toHaveLength(6) })
})
describe('carian tempat', () => {
  const A = 'Syarikat Contoh Sdn Bhd, 9, Jalan Rekaan N 1/N, Seksyen 1, 40000 Shah Alam', T = (alamat: string, lat = 3, lng = 101) => ({ alamat, lat, lng })
  const olok = (cari: Record<string, any[]>, jarak?: any, pautan: any = { tempat: [] }) => { const q: string[] = []; return { q, s: { cari: async (x: string) => { q.push(x); return cari[x] ?? [] }, pautan: async (x: string) => { q.push(x); return pautan }, jarak: async () => { if (!jarak) throw new Error('tiada'); return { semakPada: '', laluan: [jarak] } } } as any } }
  it('pecah nama, alamat dan kawasan', () => {
    expect(pecahAlamat(A)).toEqual({ teks: A.replace('N 1/N', 'N1/N'), alamat: '9, Jalan Rekaan N1/N, Seksyen 1, 40000 Shah Alam', jalan: 'Jalan Rekaan N1/N', kawasan: 'Seksyen 1, 40000 Shah Alam' })
    expect(pecahAlamat('Klinik Contoh\nIpoh https://maps.app.goo.gl/x').teks).toBe('Klinik Contoh, Ipoh')
  })
  it('nama syarikat dijumpai melalui Directions', async () => {
    const h = await cariTempat(olok({}, { titik: [[3.05, 101.5]], alamat: ['9, Jalan Rekaan N1/N, Shah Alam'] }).s, A); expect(h).toEqual([{ alamat: pecahAlamat(A).teks, lat: 3.05, lng: 101.5 }])
  })
  it('alamat tanpa nama didahulukan daripada kawasan', async () => {
    const h = await cariTempat(olok({ [pecahAlamat(A).teks]: [T('Shah Alam', 3.1)], [pecahAlamat(A).alamat]: [T('9, Jln Rekaan N1/N, Shah Alam', 3.05)] }).s, A); expect(h.map(x => [x.lat, !!x.anggaran])).toEqual([[3.05, false], [3.1, true]])
  })
  it('link telefon tanpa koordinat dicari mengikut nama; link laluan ditolak', async () => {
    const L = 'https://maps.app.goo.gl/x'; expect(await cariTempat(olok({}, { titik: [[3.05, 101.5]], alamat: ['9, Jalan Rekaan N1/N'] }, { tempat: [], nama: A }).s, L)).toEqual([{ alamat: pecahAlamat(A).teks, lat: 3.05, lng: 101.5 }])
    expect(await cariTempat(olok({}, undefined, { tempat: [T('X')] }).s, L)).toEqual([T('X')]); await expect(cariTempat(olok({}, undefined, { tempat: [], jenis: 'laluan' }).s, L)).rejects.toThrow(/laluan/)
  })
  it('kawasan sahaja ditanda anggaran; pautan gagal guna teks', async () => {
    const o = olok({ [pecahAlamat(A).kawasan]: [T('Seksyen 1, Shah Alam')] }); expect(await cariTempat(o.s, A + ' https://maps.app.goo.gl/x')).toEqual([{ ...T(pecahAlamat(A).teks), anggaran: true, dekat: 'Seksyen 1, Shah Alam' }]); expect(o.q[0]).toBe('https://maps.app.goo.gl/x')
    await expect(cariTempat(olok({}).s, 'https://maps.app.goo.gl/x')).rejects.toThrow(/Link/); const s = olok({ Ipoh: [T('Ipoh')] }); expect(await cariTempat(s.s, 'Ipoh')).toEqual([T('Ipoh')]); expect(s.q).toEqual(['Ipoh'])
  })
})
describe('tandatangan', () => {
  it('garisan diringkaskan dan disahkan', () => {
    expect(tambahGaris('', [[0, 0], [5, 0], [10, 0], [10, 10]])).toBe('0,0 10,0 10,10'); const s = tambahGaris('0,0 10,10', [[50, 20]]); expect(s).toBe('0,0 10,10;50,20')
    expect(tandaSah(s)).toBe(true); expect(kotakTanda(s)).toEqual({ x: 0, y: 0, w: 50, h: 20 }); expect(laluanTanda('0,0 10,0 10,10')).toBe('M0,0 Q10,0 10,5 L10,10'); for (const x of ['', '1,2 <', '1,2;', undefined]) expect(tandaSah(x)).toBe(false)
  })
})
describe('profil', () => {
  it('tetapan lama dinaik taraf dan tuntutan kosong diisi', () => {
    const s = lengkapTetapan({ nama: 'A', idPekerja: '1', kenderaan: { jenis: 'Own Vehicle', plat: 'ABC1', model: 'X' }, lokasi: [{ nama: 'HQ', alamat: 'a' }, { nama: 'Rumah', alamat: 'b', koordinat: '3.1,101.5' }] })
    expect(s.garaj).toHaveLength(1); expect(s.lokasi.map(l => l.jenis)).toEqual(['pejabat', 'rumah']); expect(profilLengkap(s)).toBe(true); expect(profilLengkap(lengkapTetapan(null))).toBe(false)
    expect(cariAlamat('rumah', s)).toBe('3.1,101.5'); expect(cariAlamat('HQ', s)).toBe('a')
    const t = tuntutanBaru(lengkapTetapan(null)); expect(isiDariProfil(t, s)).toBe(true); expect(t.borang.nama).toBe('A'); expect(t.kenderaan.plat).toBe('ABC1'); t.borang.nama = 'B'; expect(isiDariProfil(t, s)).toBe(false); expect(t.borang.nama).toBe('B')
  })
})
describe('AI', () => {
  it('tapis maklumat peribadi', () => {
    const s = tapis('Ali Bakar ali@x.com 900101-01-1234 012-345 6789 dompet 1000001234567890 05012026 RM 5.12', ['Ali Bakar'])
    expect(s).not.toMatch(/Ali|@|1234/); expect(s).toContain('05012026'); expect(s).toContain('RM 5.12')
  })
  it('laluan tempatan', () => {
    expect(laluanTempatan('Dari rumah singgah HQ, ke Shah Alam kemudian Putrajaya dan balik ikut HQ')).toEqual([
      { dari: 'rumah', hentian: ['HQ'], ke: 'Shah Alam', arah: 'P' }, { dari: 'Shah Alam', hentian: [], ke: 'Putrajaya', arah: 'P' }, { dari: 'Putrajaya', hentian: ['HQ'], ke: 'rumah', arah: 'B' }])
    expect(laluanTempatan('hello')).toEqual([])
  })
})
describe('TNG', () => {
  const c = (s: string, x: number, y: number, w = s.length * 5): Sel => ({ s, x, y, w, h: 9 })
  const kepala = [c('Date', 40, 100), c('Status', 90, 100), c('Transaction Type', 150, 100), c('Reference', 230, 100), c('Description', 290, 100), c('Details', 430, 100), c('Amount (RM)', 600, 100, 60), c('Wallet Balance', 700, 100, 70)]
  const tx = (y: number, jenis: string, ket: string, am: string) => [c('05/01/2026', 40, y), c('Success', 90, y), c(jenis, 150, y), c('2026010510', 230, y), c('ABC' + y, 230, y + 10), c(ket, 290, y), c('05/01/2026 09:23 PM', 430, y), c(am, 660 - am.length * 5, y), c('RM99.00', 735, y, 35)]
  it('lajur, rujukan berbilang baris, amaun lawan baki, bukan tol', () => {
    const h = bacaMuka([c('Wallet ID', 40, 50), c('1234567890', 150, 50), ...kepala, ...tx(120, 'RFID Payment', 'LEBUH - PLAZA A', 'RM3.69'), ...tx(150, 'Reload', 'BANK', 'RM1,250.00'), ...tx(180, 'RFID Fuel Payment', 'SHELL', 'RM50.00'), c('*This is a system', 40, 400)], 800, 600, 0)
    expect(h.tx.map(x => [x.sen, x.baki, x.tol, x.masa, x.ref])).toEqual([[369, 9900, true, '21:23', '2026010510ABC120'], [125000, 9900, false, '21:23', '2026010510ABC150'], [5000, 9900, false, '21:23', '2026010510ABC180']])
    expect(h.kotak.filter(k => k.jenis === 'tx')).toHaveLength(3); expect(h.kotak.filter(k => k.jenis === 'dompet')).toHaveLength(1)
    expect(bacaMuka(tx(30, 'RFID Payment', 'B', 'RM1.00'), 800, 600, 1, h.lajur).tx).toHaveLength(1) // halaman 2 tanpa kepala
  })
  it('masa yang tercantum pada nama plaza dipisahkan', () => {
    expect(asingMasa('LEBUH - PLAZA SANGAT PANJANG 05/01/2026 04:48 PM')).toEqual({ nama: 'LEBUH - PLAZA SANGAT PANJANG', masa: '16:48' }); expect(asingMasa('LEBUH - PLAZA 2')).toEqual({ nama: 'LEBUH - PLAZA 2', masa: '' })
    const t = contoh(); t.tol[0] = { ...t.tol[0], masa: '', plaza: 'LEBUH - PANJANG 05/01/2026 04:48 PM' }; expect(baikiTol(t).tol[0]).toMatchObject({ plaza: 'LEBUH - PANJANG', masa: '16:48' })
  })
  it('arah: tol selepas rehat panjang terakhir ialah balik', () => {
    const a = (m: string[]) => cadangArahTol(m.map(masa => ({ tarikh: '2026-01-05', masa }))).join('')
    expect(a(['06:42', '07:17', '11:53', '12:07', '16:48', '16:57'])).toBe('PPPPBB'); expect(a(['09:00', '09:20'])).toBe('PP'); expect(a(['15:00'])).toBe('B')
    const s = tetapanKosong(); s.lokasi = [{ nama: 'Rumah', alamat: '', jenis: 'rumah' }]; const t = contoh(); t.laluan = [{ ...t.laluan[0], dari: 'A', ke: 'rumah', arah: 'P' }]; expect(arahSilap(t, s).laluan).toHaveLength(1)
  })
  it('gagal bukan tol', () => { expect(ialahTol('Failed', 'RFID Payment', 'PLUS')).toBe(false) })
})
import { binaPdf, susunBorang, balut } from '../src/lib/eksport'
import { PDFDocument } from 'pdf-lib'
import { homografi } from '../src/lib/imej'
describe('PDF', () => {
  it('halaman sambungan, semua item sekali sahaja, jumlah pada halaman akhir', async () => {
    const t = contoh(); t.laluan.forEach(l => { delete l.peta }); t.resit.forEach(r => { r.muka = [] }); t.tol = Array.from({ length: 33 }, (_, i) => ({ ...t.tol[0], id: 't' + i, masa: '10:' + String(i).padStart(2, '0'), plaza: `PLAZA${String(i).padStart(2, '0')}`, penyata: undefined }))
    t.borang.tujuan = 'panjang → "petikan" 漢字 '.repeat(20)
    expect(susunBorang(barisBorang(t)).muka).toBe(3)
    const u = await binaPdf(t, tetapanKosong(), async () => { throw 0 }, { draf: true }); expect((await PDFDocument.load(u)).getPageCount()).toBe(3)
    const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs'); const d = await getDocument({ data: u }).promise
    let s = ''; for (let i = 1; i <= 3; i++) s += (await (await d.getPage(i)).getTextContent()).items.map((x: any) => x.str).join(' ') + '\f'
    for (let i = 0; i < 33; i++) expect(s.split(`PLAZA${String(i).padStart(2, '0')}`)).toHaveLength(2)
    expect(s.split('Subtotal')).toHaveLength(2); expect(s.split('\f')[2]).toContain('Subtotal'); expect(s).toContain('Page 3 of 3')
  })
  it('tujuh tol kekal satu muka', async () => {
    const t = contoh(), g = barisBorang(t); t.laluan.forEach(l => { delete l.peta }); t.resit.forEach(r => { r.muka = [] }); expect(susunBorang(g)).toMatchObject({ muka: 1, tinggi: 17.5 })
    for (const n of [4, 5, 7, 12, 20]) { t.tol = Array.from({ length: n }, (_, i) => ({ ...t.tol[0], id: 't' + i, penyata: undefined })); const b = susunBorang(barisBorang(t)); expect(b.muka).toBe(1); expect(b.muat.tol).toBeGreaterThan(n); expect((await PDFDocument.load(await binaPdf(t, tetapanKosong(), async () => { throw 0 }, { draf: true }))).getPageCount()).toBe(1) }
  })
  it('balut perkataan panjang', () => { expect(balut({ widthOfTextAtSize: s => s.length }, 'abcdefgh ij', 1, 5)).toEqual(['abcde', 'fgh', 'ij']) })
  it('homografi tepat pada bucu', () => { const p = [{ x: 1, y: 2 }, { x: 9, y: 1 }, { x: 8, y: 9 }, { x: 2, y: 7 }], f = homografi(p); [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([u, v], i) => { const [x, y] = f(u, v); expect(x).toBeCloseTo(p[i].x); expect(y).toBeCloseTo(p[i].y) }) })
})

import { hariClaim, malam, susunHotel, teksInap } from '../src/lib/model'
import { tekaHotel } from '../src/lib/bacaResit'
describe('hotel', () => {
  const agoda = (hotel = 'Hotel Name Hotel Contoh Indah') => `Booking No. 1234567890 Payment Date February 6, 2026\nAddress: Agoda Company Pte, Ltd.\nReceipt\nName Faris Contoh\nDescription Amount\n${hotel}\nPeriod February 4, 2026 - February 9, 2026 (5\nnight(s))\nRoom Type Standard Room\n# of Rms. 1\n# of Extra 0\nBeds\nTotal Charge MYR 602.30\nThis receipt is automatically generated.`
  it('baca resit Agoda: tarikh menginap, bukan tarikh bayar', () => {
    expect(tekaResit(agoda())).toMatchObject({ kategori: 'hotel', kedai: 'Hotel Contoh Indah', tarikh: '2026-02-04', keluar: '2026-02-09', bilik: 1, sen: 60230 })
  })
  it('baca pengesahan gaya Booking.com', () => {
    expect(tekaResit('Booking.com\nBooking confirmation\nResort Contoh Damai\nAddress: 1 Jalan Contoh\nCheck-in\nWednesday, 30 December 2026\nCheck-out\nFriday, 1 January 2027\n2 nights, 2 rooms\nPrice\nRM 400.00\nTotal price RM 424.00')).toMatchObject({ kategori: 'hotel', kedai: 'Resort Contoh Damai', tarikh: '2026-12-30', keluar: '2027-01-01', bilik: 2, sen: 42400 })
    expect(tekaResit('Booking.com\nHotel Contoh\nCHECK-IN CHECK-OUT ROOMS / NIGHTS\n14 19 1 / 5\nDECEMBER DECEMBER\n2026\nTotal Price MYR 1,250.50')).toMatchObject({ tarikh: '2026-12-14', keluar: '2026-12-19', bilik: 1, sen: 125050 })
  })
  it('mata wang asing dibiarkan kosong; resit makan di hotel bukan penginapan', () => {
    expect(tekaHotel('Agoda\nHotel Name Hotel Contoh\nPeriod February 4, 2026 - February 5, 2026\nTotal Charge USD 50.00')).toMatchObject({ sen: 0 })
    expect(tekaResit('HOTEL CONTOH CAFE\n05/01/2026\nNasi 12.00\nTOTAL RM 12.00').kategori).toBe('makan')
  })
  const ada = () => { const t = contoh(); t.resit.push({ id: 'h', kategori: 'hotel', tarikh: t.borang.tarikh, keluar: new Date(Date.parse(t.borang.tarikh) + 2 * 864e5).toISOString().slice(0, 10), kedai: 'Hotel Contoh', bilik: 2, jenisMakan: 'Lunch', tempoh: '', sen: 30000, pecahan: [], muka: [{ fail: 'x' }] }); return t }
  it('masuk jumlah, borang dan hari claim', () => {
    const a = jumlah(contoh()), t = ada(), j = jumlah(t), h = susunHotel(t.resit)[0]
    expect([j.hotel, j.subtotal - a.subtotal, malam(h), teksInap(h), hariClaim(t).size >= 3]).toEqual([30000, 30000, 2, ' (3D2N, 2 rooms)', true])
    expect(barisBorang(t).hotel).toEqual([{ tarikh: h.tarikh, butiran: 'Hotel Contoh (3D2N, 2 rooms)', sen: 30000 }])
    expect(susunBorang(barisBorang(contoh())).muat.hotel).toBe(0); expect(susunBorang(barisBorang(t)).muat.hotel).toBe(3)
  })
  it('amaran jika hotel di luar tarikh perjalanan', () => {
    const luar = (t: Tuntutan) => semak(t).some(i => /^Resit hotel .*luar tarikh/.test(i.mesej)), t = ada(); expect(luar(t)).toBe(false)
    Object.assign(t.resit.at(-1)!, { tarikh: '2024-01-01', keluar: '2024-01-03' }); expect(luar(t)).toBe(true)
  })
  it('daftar keluar tak sah ialah ralat', () => { const t = ada(); t.resit.at(-1)!.keluar = t.borang.tarikh; expect(semak(t).some(i => /^Resit hotel .*daftar keluar/.test(i.mesej) && i.tahap === 'ralat')).toBe(true) })
})

import { bucuSah, kesanBucu, latarRata, susunBucu } from '../src/lib/kesan'
describe('kesan bucu resit', () => {
  const W = 300, H = 400, P = [{ x: 70, y: 50 }, { x: 215, y: 70 }, { x: 200, y: 350 }, { x: 55, y: 335 }]
  const lukis = (meja: number, kertas: number | null) => {
    let s = 7; const hingar = () => (s = s * 16807 % 2147483647) / 2147483647 * 10 - 5, d = new Uint8ClampedArray(W * H * 4)
    const dalam = (x: number, y: number) => P.every((a, i) => { const b = P[(i + 1) % 4]; return (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x) >= 0 })
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = kertas !== null && dalam(x, y), tulis = k && y % 14 < 3 && x > 85 && x < 190 && x % 7 < 5, jalur = k && y > 200 && y < 206, v = (k ? tulis || jalur ? 40 : kertas! : meja) + x * .06 + hingar(), i = (y * W + x) * 4; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255 }
    return d
  }
  it('jumpa kertas senget, abaikan tulisan dan jalur hitam', () => {
    for (const meja of [40, 110, 185]) { const r = kesanBucu(lukis(meja, 225), W, H)!; expect(r).not.toBeNull(); r.bucu.forEach((q, i) => expect(Math.hypot(q.x * W - P[i].x, q.y * H - P[i].y)).toBeLessThan(5)) }
  })
  it('tiada kertas: null, bukan tekaan', () => { expect(kesanBucu(lukis(120, null), W, H)).toBeNull() })
  it('susunan, bentuk bersilang dan latar digital', () => {
    const q = [{ x: .1, y: .1 }, { x: .9, y: .1 }, { x: .9, y: .9 }, { x: .1, y: .9 }]; expect(susunBucu([q[2], q[0], q[3], q[1]])).toEqual(q)
    expect(bucuSah(q)).toBe(true); expect(bucuSah([q[2], q[1], q[0], q[3]])).toBe(false)
    expect(latarRata(new Uint8ClampedArray(W * H * 4).fill(250), W, H)).toBe(true); expect(latarRata(lukis(120, 225), W, H)).toBe(false)
  })
})
