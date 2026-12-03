import fs from 'fs'
import path from 'path'
import { createCanvas } from '@napi-rs/canvas'
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs'

const pdfPath = process.argv[2]
const outDir = process.argv[3]
if (!pdfPath || !outDir) {
  console.error('Usage: node pdf-to-png.mjs <pdf> <outDir>')
  process.exit(1)
}

fs.mkdirSync(outDir, { recursive: true })
const data = new Uint8Array(fs.readFileSync(pdfPath))
const doc = await pdfjs.getDocument({ data, verbosity: 0 }).promise
console.log('pages', doc.numPages)

for (let i = 1; i <= doc.numPages; i++) {
  const page = await doc.getPage(i)
  const viewport = page.getViewport({ scale: 2.5 })
  const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height))
  const ctx = canvas.getContext('2d')
  await page.render({ canvasContext: ctx, viewport }).promise
  const name = doc.numPages === 1 ? 'zuzu_ficha.png' : `zuzu_ficha_p${i}.png`
  const out = path.join(outDir, name)
  fs.writeFileSync(out, canvas.toBuffer('image/png'))
  console.log('wrote', out, `${canvas.width}x${canvas.height}`)
}
