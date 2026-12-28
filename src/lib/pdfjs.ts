import type { PDFDocumentProxy } from 'pdfjs-dist'
import urlPekerja from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'
import { bacaMuka, type HasilMuka, type Lajur, type Sel } from './tng'

export class PerluKata extends Error { constructor(public salah: boolean) { super(salah ? 'Kata laluan PDF salah. Cuba lagi.' : 'PDF ini berkunci.') } }
async function lib() { const l = await import('pdfjs-dist/legacy/build/pdf.mjs'); l.GlobalWorkerOptions.workerSrc = urlPekerja; return l }

/** Buka PDF pada peranti. Kata laluan hanya diguna di sini dan tak disimpan. */
export async function bukaPdf(data: ArrayBuffer | Uint8Array, kata?: string): Promise<PDFDocumentProxy> {
  const l = await lib()
  try { return await l.getDocument({ data: new Uint8Array(data).slice(), password: kata }).promise }
  catch (e: any) { if (e?.name === 'PasswordException') throw new PerluKata(!!kata); throw new Error('Fail ini bukan PDF yang boleh dibaca.') }
}
export async function lukisMuka(doc: PDFDocumentProxy, n: number, lebarMaks: number, kanvas = document.createElement('canvas')) {
  const m = await doc.getPage(n), v0 = m.getViewport({ scale: 1 }), v = m.getViewport({ scale: Math.min(lebarMaks / v0.width, 4) })
  kanvas.width = Math.round(v.width); kanvas.height = Math.round(v.height)
  await m.render({ canvas: kanvas, canvasContext: kanvas.getContext('2d')!, viewport: v, background: '#fff' }).promise
  return kanvas
}
/** Teks asal PDF, disusun ikut baris. Kosong jika halaman itu hanya gambar imbasan. */
export async function teksMuka(doc: PDFDocumentProxy, n: number): Promise<string> {
  const m = await doc.getPage(n), v = m.getViewport({ scale: 1 }), l = await lib(), B: { y: number; a: { x: number; s: string }[] }[] = []
  for (const i of (await m.getTextContent()).items) if ('str' in i && i.str.trim()) { const t = l.Util.transform(v.transform, i.transform), b = B.find(b => Math.abs(b.y - t[5]) < 3); if (b) b.a.push({ x: t[4], s: i.str }); else B.push({ y: t[5], a: [{ x: t[4], s: i.str }] }) }
  const s = B.sort((a, b) => a.y - b.y).map(b => b.a.sort((p, q) => p.x - q.x).map(x => x.s.trim()).join(' ')).join('\n')
  return s.length > 40 ? s : ''
}
export async function bacaTng(doc: PDFDocumentProxy): Promise<HasilMuka[]> {
  const o: HasilMuka[] = []; let lajur: Lajur | undefined
  for (let n = 1; n <= Math.min(doc.numPages, 40); n++) {
    const m = await doc.getPage(n), v = m.getViewport({ scale: 1 }), l = await lib(), sel: Sel[] = []
    for (const i of (await m.getTextContent()).items) if ('str' in i && i.str.trim()) { const t = l.Util.transform(v.transform, i.transform); sel.push({ s: i.str, x: t[4], y: t[5], w: i.width, h: Math.hypot(t[2], t[3]) }) }
    const h = bacaMuka(sel, v.width, v.height, n - 1, lajur); lajur = h.lajur ?? lajur; o.push(h)
  }
  return o
}
