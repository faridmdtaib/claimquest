import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { cpSync, mkdirSync } from 'node:fs'

// Enjin OCR dihos bersama laman, jadi imej resit dan enjinnya tak bergantung pada pelayan lain.
function salinOcr() {
  return {
    name: 'salin-ocr',
    buildStart() {
      if (process.env.VITEST) return
      const k = 'public/ocr/'
      mkdirSync(k, { recursive: true })
      cpSync('node_modules/tesseract.js/dist/worker.min.js', k + 'worker.min.js')
      for (const v of ['', '-simd', '-relaxedsimd']) cpSync(`node_modules/tesseract.js-core/tesseract-core${v}-lstm.wasm.js`, `${k}tesseract-core${v}-lstm.wasm.js`)
      for (const b of ['eng', 'msa']) cpSync(`node_modules/@tesseract.js-data/${b}/4.0.0_best_int/${b}.traineddata.gz`, `${k}${b}.traineddata.gz`)
    },
  }
}

export default defineConfig({
  base: './', // laluan relatif + hash routing: jalan di github.io/<mana-mana-nama-repo>/ dan selamat untuk refresh
  plugins: [react(), salinOcr()],
  build: { target: 'es2022', chunkSizeWarningLimit: 1500 },
})
