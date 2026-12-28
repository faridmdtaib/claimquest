import wasm from 'zxing-wasm/reader/zxing_reader.wasm?url'
/** Baca semua kod QR dalam gambar, pada peranti ini. Enjinnya dihos bersama laman. */
export async function bacaQr(b: Blob): Promise<string[]> {
  const { prepareZXingModule, readBarcodes } = await import('zxing-wasm/reader')
  prepareZXingModule({ overrides: { locateFile: () => new URL(wasm, document.baseURI).href } })
  return (await readBarcodes(b, { formats: ['QRCode'], tryHarder: true, maxNumberOfSymbols: 8 })).filter(x => x.isValid && x.text).map(x => x.text)
}
