import fs from 'fs'
import path from 'path'
import { createRequire } from 'module'
import { pathToFileURL } from 'url'

const pdfPath =
  process.argv[2] ||
  'C:/Users/Administrator/Downloads/ordem-paranormal-rpg-v1-3.pdf'

const require = createRequire(import.meta.url)
const pdfjsPath = path.join(
  path.dirname(require.resolve('pdfjs-dist/package.json')),
  'legacy/build/pdf.mjs'
)
const pdfjs = await import(pathToFileURL(pdfjsPath).href)

const data = new Uint8Array(fs.readFileSync(pdfPath))
const doc = await pdfjs.getDocument({ data, disableWorker: true, useSystemFonts: true }).promise

async function pageColumns(n) {
  const page = await doc.getPage(n)
  const viewport = page.getViewport({ scale: 1 })
  const mid = viewport.width / 2
  const tc = await page.getTextContent()
  const items = tc.items
    .filter((it) => it.str && String(it.str).trim())
    .map((it) => ({
      str: it.str,
      x: it.transform?.[4] ?? 0,
      y: it.transform?.[5] ?? 0,
      w: it.width || 0
    }))

  const left = items.filter((it) => it.x + it.w / 2 < mid + 10)
  const right = items.filter((it) => it.x + it.w / 2 >= mid + 10)

  function joinColumn(col) {
    col.sort((a, b) => b.y - a.y || a.x - b.x)
    let out = ''
    let lastY = null
    for (const it of col) {
      if (lastY != null && Math.abs(lastY - it.y) > 3.5) out += '\n'
      else if (out && !out.endsWith('\n') && !out.endsWith('-') && !out.endsWith(' ')) out += ' '
      out += it.str
      lastY = it.y
    }
    return out
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .replace(/­/g, '')
      .replace(/(\w)-\n(\w)/g, '$1$2')
  }

  return { left: joinColumn(left), right: joinColumn(right) }
}

async function extractRange(start, end, label) {
  let blob = ''
  for (let p = start; p <= end; p++) {
    const { left, right } = await pageColumns(p)
    blob += `\n\n===== PAGE ${p} LEFT =====\n${left}`
    blob += `\n\n===== PAGE ${p} RIGHT =====\n${right}`
    console.error(`${label} page`, p)
  }
  return blob
}

console.error('total pages', doc.numPages)

const itemsBlob =
  (await extractRange(64, 76, 'items')) + (await extractRange(154, 160, 'cursed'))
const ritualsBlob = await extractRange(127, 153, 'rituals')

const itemsOut = path.join(process.cwd(), 'scripts', 'items-extract.txt')
const ritualsOut = path.join(process.cwd(), 'scripts', 'rituals-extract.txt')
fs.writeFileSync(itemsOut, itemsBlob, 'utf8')
fs.writeFileSync(ritualsOut, ritualsBlob, 'utf8')
console.error('wrote', itemsOut, itemsBlob.length)
console.error('wrote', ritualsOut, ritualsBlob.length)