import { idBaru, ringkas, tuntutanBaru, type Resit, type Tetapan } from './model'
import { hariIni } from './tarikh'

// Data rekaan sepenuhnya untuk mod demo.
export function contohDemo() {
  const tetapan: Tetapan = {
    nama: 'AHMAD FARIS BIN RAZAK', idPekerja: '0012', emel: 'faris@contoh.my', jabatan: 'OPERASI', pelulus: '', kadar: 5000,
    kenderaan: { jenis: 'Own Vehicle', plat: 'ABC1234', model: 'PERODUA MYVI' },
    lokasi: [{ nama: 'Rumah', alamat: 'Taman Tasik Titiwangsa, Kuala Lumpur', jenis: 'rumah' }, { nama: 'HQ', alamat: 'Dataran Merdeka, Kuala Lumpur', jenis: 'pejabat' }, { nama: 'Putrajaya', alamat: 'Dataran Putra, Putrajaya', jenis: 'lain' }],
    garaj: [{ jenis: 'Own Vehicle', plat: 'ABC1234', model: 'PERODUA MYVI' }, { jenis: 'Own Vehicle', plat: 'DEF5678', model: 'HONDA CITY' }],
    laluanBiasa: [{ id: 'demo', dari: 'Rumah', hentian: [], ke: 'HQ', meter: 5200 }],
  }
  const t = tuntutanBaru(tetapan), tarikh = hariIni()
  t.borang.tujuan = 'Mesyuarat tapak dan lawatan pelanggan'
  const l = (dari: string, hentian: string[], ke: string, arah: 'P' | 'B', meter: number) => ({ id: idBaru(), tarikh, dari, hentian, ke, arah, meter, sumber: 'manual' as const })
  t.laluan = [l('Rumah', ['HQ'], 'Shah Alam', 'P', 42300), l('Shah Alam', [], 'Putrajaya', 'P', 38700), l('Putrajaya', ['HQ'], 'Rumah', 'B', 40500)]
  t.tol = ([['08:12', 'NKVE - SHAH ALAM', 'P', 210], ['13:40', 'ELITE - PUTRAJAYA', 'P', 345], ['17:25', 'MEX - SALAK SELATAN', 'B', 350]] as const).map(([masa, plaza, arah, sen]) => ({ id: idBaru(), tarikh, masa, plaza, arah, sen, ref: '' }))
  const r = (kategori: Resit['kategori'], kedai: string, jenisMakan: Resit['jenisMakan'], sen: number, nama: string, tempoh = ''): Resit => ({ id: idBaru(), kategori, tarikh, kedai, jenisMakan, tempoh, sen, pecahan: nama ? [{ nama, sen }] : [], muka: [] })
  t.resit = [r('makan', 'Warung Pagi', 'Breakfast', 740, 'Faris'), r('makan', 'Restoran Contoh', 'Lunch', 2130, 'Faris'), r('parking', 'Parkir Awam Putrajaya', 'Lunch', 400, '', '2 jam')]
  return { tetapan, tuntutan: t, ringkas: ringkas(t, tetapan) }
}
