// Perkhidmatan Google olok-olok supaya gas/Code.gs sebenar boleh diuji dalam Node.
import { readFileSync } from 'node:fs'
import { createHash, randomUUID } from 'node:crypto'
import vm from 'node:vm'

export function hidupkan(opsyen: { deepseek?: (badan: any) => [number, string] } = {}) {
  const sifat = new Map<string, string>(), cache = new Map<string, string>(), semua = new Map<string, any>()
  let bil = 0
  const iter = (a: any[]) => { let i = 0; return { hasNext: () => i < a.length, next: () => a[i++] } }
  const blob = (b: Uint8Array | string, jenis = 'text/plain', nama = '') => { const u = typeof b === 'string' ? Buffer.from(b) : Buffer.from(b); return { getBytes: () => [...u].map(x => x > 127 ? x - 256 : x), getContentType: () => jenis, getName: () => nama, getDataAsString: () => u.toString('utf8') } }
  const entri = (nama: string, induk: any) => { const o: any = { buang: false, nama, getId: () => o.id, getName: () => o.nama, isTrashed: () => o.buang, setTrashed: (v: boolean) => { o.buang = v }, getParents: () => iter(induk ? [induk] : []), id: 'fail_olok_' + String(++bil).padStart(6, '0') }; semua.set(o.id, o); return o }
  const folder = (nama: string, induk: any): any => {
    const f = entri(nama, induk), anak: any[] = []
    f.createFolder = (n: string) => folder(n, f)
    f.createFile = (a: any, isi?: string, jenis?: string) => { const b = typeof a === 'string' ? blob(isi!, jenis, a) : a; const x = entri(b.getName(), f); x.b = b; x.getBlob = () => x.b; x.setContent = (s: string) => { x.b = blob(s, b.getContentType()) }; anak.push(x); return x }
    f.getFilesByName = (n: string) => iter(anak.filter(x => x.nama === n && !x.buang))
    return f
  }
  const dapat = (id: string) => { const x = semua.get(id); if (!x) throw new Error('tiada'); return x }
  const baris: any[][] = []
  const helaian = { getLastRow: () => baris.length, setFrozenRows() {}, deleteRow: (n: number) => { baris.splice(n - 1, 1) }, getRange: (r: number, c: number, n: number, l: number) => { const o: any = { setNumberFormats: () => o, setValues: (v: any[][]) => { v.forEach((x, i) => { baris[r - 1 + i] = x.map(s => typeof s === 'string' && s[0] === "'" ? s.slice(1) : s) }); return o }, getValues: () => baris.slice(r - 1, r - 1 + n).map(x => x.slice(c - 1, c - 1 + l)) }; return o } }
  let ada = false
  const kunci = { tryLock: () => true, releaseLock() {} }
  const g: any = {
    console: { log() {}, error() {} }, JSON, Math, Date,
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k: string) => sifat.get(k) ?? null, setProperty: (k: string, v: string) => { sifat.set(k, v) }, setProperties: (o: any) => { for (const k in o) sifat.set(k, o[k]) }, deleteProperty: (k: string) => { sifat.delete(k) } }) },
    CacheService: { getScriptCache: () => ({ get: (k: string) => cache.get(k) ?? null, put: (k: string, v: string) => { cache.set(k, v) }, remove: (k: string) => { cache.delete(k) } }) },
    LockService: { getScriptLock: () => kunci },
    SpreadsheetApp: { flush() {}, getActiveSpreadsheet: () => ({ getSheetByName: () => ada ? helaian : null, insertSheet: () => { ada = true; return helaian }, getSpreadsheetTimeZone: () => 'Asia/Kuala_Lumpur' }) },
    DriveApp: { createFolder: (n: string) => folder(n, null), getFolderById: dapat, getFileById: dapat },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (s: string) => ({ setMimeType: () => s }) },
    Utilities: { getUuid: randomUUID, sleep() {}, DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 }, computeDigest: (_: any, s: string) => createHash('sha256').update(s).digest(), base64Encode: (b: any) => Buffer.from(b).toString('base64'), base64Decode: (s: string) => [...Buffer.from(s, 'base64')].map(x => x > 127 ? x - 256 : x), newBlob: blob, formatDate: (d: Date) => d.toISOString().slice(0, 10) },
    UrlFetchApp: { fetch: (_: string, o: any) => { const [k, s] = opsyen.deepseek?.(JSON.parse(o.payload)) ?? [500, '']; return { getResponseCode: () => k, getHeaders: () => ({}), getContentText: () => JSON.stringify({ choices: [{ message: { content: s } }] }) } } },
    Maps: {
      DirectionFinder: { Mode: { DRIVING: 'driving' } }, StaticMap: { Format: { PNG: 'png' }, MarkerSize: { MID: 'mid' } },
      newDirectionFinder: () => { const h: string[] = []; const o: any = { getDirections: () => ({ routes: [{ summary: 'Lebuhraya Contoh', overview_polyline: { points: 'abcd' }, legs: [...h, 'z'].map((_, i) => ({ distance: { value: 10000 + i }, duration: { value: 600 }, start_location: { lat: 3, lng: 101 }, end_location: { lat: 3.1, lng: 101.1 }, start_address: 'Mula', end_address: 'Akhir' })) }] }), addWaypoint: (x: string) => { h.push(x); return o } }; for (const k of ['setOrigin', 'setDestination', 'setMode', 'setRegion', 'setLanguage', 'setAlternatives']) o[k] = () => o; return o },
      newGeocoder: () => { const r = (s: string) => ({ results: [{ formatted_address: 'Alamat ' + s, geometry: { location: { lat: 3.05, lng: 101.5 } } }] }), o: any = { geocode: (q: string) => r(q), reverseGeocode: (a: number, b: number) => r(a + ',' + b) }; for (const k of ['setRegion', 'setLanguage']) o[k] = () => o; return o },
      newStaticMap: () => { const o: any = { getBlob: () => blob(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'), 'image/png') }; for (const k of ['setSize', 'setLanguage', 'setFormat', 'setPathStyle', 'addPath', 'setMarkerStyle', 'addMarker', 'setCenter', 'setZoom']) o[k] = () => o; return o },
    },
  }
  const ctx = vm.createContext(g)
  vm.runInContext(readFileSync(new URL('../gas/Code.gs', import.meta.url), 'utf8'), ctx)
  return { ctx: ctx as any, sifat, cache, semua, baris, hantar: (o: any) => JSON.parse((ctx as any).doPost({ postData: { contents: JSON.stringify(o) } })) }
}
