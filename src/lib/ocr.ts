import type { Worker } from 'tesseract.js'
let w: Promise<Worker> | null = null, lapor: ((p: number) => void) | undefined

/** OCR pada peranti. Gambar tak dihantar ke mana-mana. */
export async function ocr(b: Blob, kemajuan?: (p: number) => void): Promise<string> {
  lapor = kemajuan
  const asas = new URL('./ocr/', document.baseURI).href
  w ??= import('tesseract.js').then(({ createWorker }) => createWorker(['eng', 'msa'], 1, { workerPath: asas + 'worker.min.js', corePath: asas, langPath: asas, workerBlobURL: false, logger: m => { if (m.status === 'recognizing text') lapor?.(m.progress) } }))
  try { return (await (await w).recognize(b)).data.text.trim() } catch (e) { w = null; throw e }
}
export async function tutupOcr() { const x = w; w = null; try { await (await x)?.terminate() } catch { /* dah mati */ } }
