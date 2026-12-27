import { createContext, useContext } from 'react'
import type { Halaman, Ringkas, Tetapan, Tuntutan } from './lib/model'
import type { Stor } from './lib/stor'

export interface Konteks {
  stor: Stor; adaAi: boolean; tetapan: Tetapan; senarai: Ringkas[]; t: Tuntutan
  ubah(f: (t: Tuntutan) => void, kekalEksport?: boolean): void
  simpanSekarang(): Promise<void>
  tambahFail(b: Blob, nama: string): Promise<string>
  ambil(fail: string): Promise<Blob>
  buangFail(f: string[]): void
  simpanTetapan(s: Tetapan): Promise<void>
  buka(id: string): Promise<void>; baharu(asal?: Tuntutan): Promise<void>; arkib(id: string, v: boolean): Promise<void>; padam(id: string): Promise<void>; salin(id: string): Promise<void>
  daftar(): void
  pergi(h: Halaman): void
  mesej(s: string, undur?: () => void): void
  tanya(tajuk: string, isi: string, ya: string): Promise<boolean>
  imbas(sasaran?: { resit?: string; kamera?: boolean }): void
  bantu(mod?: 'isi' | 'semak'): void
}
export const Ktx = createContext<Konteks>(null!)
export const guna = () => useContext(Ktx)
