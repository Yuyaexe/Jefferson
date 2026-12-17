/**
 * Livro PDF só no browser (IndexedDB).
 * Nunca sobe ao servidor — uso pessoal do PDF que o usuário já possui.
 */

const DB_NAME = 'rpg-maestro-local-book'
const DB_VERSION = 1
const STORE_NAME = 'records'

const BOOK_ID = 'book'
const INDEX_ID = 'text-index'
const NOTES_ID = 'notes'

/** @type {Map<string, any>} */
const memory = new Map()

function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB indisponível'))
      return
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error || new Error('Falha ao abrir IndexedDB'))
  })
}

function idbRequest(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function putRecord(record) {
  memory.set(record.id, record)
  try {
    const db = await openDb()
    const tx = db.transaction(STORE_NAME, 'readwrite')
    await idbRequest(tx.objectStore(STORE_NAME).put(record))
    db.close()
  } catch {
    // memória basta em testes / sem IDB
  }
  return record
}

async function getRecord(id) {
  if (memory.has(id)) return memory.get(id)
  try {
    const db = await openDb()
    const tx = db.transaction(STORE_NAME, 'readonly')
    const record = await idbRequest(tx.objectStore(STORE_NAME).get(id))
    db.close()
    if (record) memory.set(id, record)
    return record || null
  } catch {
    return null
  }
}

async function deleteRecord(id) {
  memory.delete(id)
  try {
    const db = await openDb()
    const tx = db.transaction(STORE_NAME, 'readwrite')
    await idbRequest(tx.objectStore(STORE_NAME).delete(id))
    db.close()
  } catch {
    /* ignore */
  }
}

/**
 * @returns {Promise<{ name: string, pageCount: number, size: number, savedAt: number }|null>}
 */
export async function getBookMeta() {
  const record = await getRecord(BOOK_ID)
  if (!record?.blob) return null
  return {
    name: record.name || 'livro.pdf',
    pageCount: record.pageCount || 0,
    size: record.blob.size || 0,
    savedAt: record.savedAt || 0
  }
}

/** @returns {Promise<Blob|null>} */
export async function getBookBlob() {
  const record = await getRecord(BOOK_ID)
  return record?.blob || null
}

/**
 * Salva o PDF localmente (só neste browser).
 * @param {File|Blob} file
 * @param {{ name?: string, pageCount?: number }} [meta]
 */
export async function saveBookFile(file, meta = {}) {
  if (!file) throw new Error('Nenhum PDF selecionado.')
  const name = meta.name || (file instanceof File ? file.name : 'livro.pdf')
  const mime = file.type || 'application/pdf'
  if (!/\.pdf$/i.test(name) && mime !== 'application/pdf') {
    throw new Error('Selecione um arquivo .pdf.')
  }
  const blob = file instanceof Blob ? file : new Blob([file], { type: 'application/pdf' })
  await putRecord({
    id: BOOK_ID,
    name,
    mimeType: 'application/pdf',
    blob,
    pageCount: meta.pageCount || 0,
    savedAt: Date.now()
  })
  // Novo livro → limpa índice antigo
  await deleteRecord(INDEX_ID)
  return getBookMeta()
}

/** Atualiza só o pageCount depois de abrir o PDF. */
export async function updateBookPageCount(pageCount) {
  const record = await getRecord(BOOK_ID)
  if (!record) return null
  record.pageCount = pageCount
  await putRecord(record)
  return getBookMeta()
}

/** Remove livro, índice e anotações deste browser. */
export async function clearLocalBook() {
  await deleteRecord(BOOK_ID)
  await deleteRecord(INDEX_ID)
  await deleteRecord(NOTES_ID)
}

/**
 * @returns {Promise<{ pages: Array<{ page: number, text: string }>, indexedAt: number, pageCount: number }|null>}
 */
export async function getTextIndex() {
  const record = await getRecord(INDEX_ID)
  if (!record?.pages) return null
  return {
    pages: record.pages,
    indexedAt: record.indexedAt || 0,
    pageCount: record.pageCount || record.pages.length
  }
}

/**
 * @param {Array<{ page: number, text: string }>} pages
 */
export async function saveTextIndex(pages) {
  const record = {
    id: INDEX_ID,
    pages,
    pageCount: pages.length,
    indexedAt: Date.now()
  }
  await putRecord(record)
  return record
}

/**
 * @returns {Promise<{ byPage: Record<string, string>, updatedAt: number }>}
 */
export async function getNotes() {
  const record = await getRecord(NOTES_ID)
  return {
    byPage: record?.byPage && typeof record.byPage === 'object' ? { ...record.byPage } : {},
    updatedAt: record?.updatedAt || 0
  }
}

/**
 * @param {number} page
 * @param {string} text
 */
export async function setPageNote(page, text) {
  const current = await getNotes()
  const byPage = { ...current.byPage }
  const key = String(page)
  const trimmed = String(text || '').trim()
  if (!trimmed) delete byPage[key]
  else byPage[key] = trimmed
  const record = { id: NOTES_ID, byPage, updatedAt: Date.now() }
  await putRecord(record)
  return record
}

/**
 * Busca no índice de texto.
 * @param {string} query
 * @param {Array<{ page: number, text: string }>} pages
 * @param {{ limit?: number }} [opts]
 * @returns {Array<{ page: number, snippet: string, score: number }>}
 */
export function searchPages(query, pages, opts = {}) {
  const q = String(query || '').trim().toLowerCase()
  if (!q || !Array.isArray(pages) || !pages.length) return []
  const terms = q.split(/\s+/).filter(Boolean)
  const limit = opts.limit || 40
  const results = []

  for (const entry of pages) {
    const text = String(entry.text || '')
    const lower = text.toLowerCase()
    let score = 0
    let firstIdx = -1
    for (const term of terms) {
      const idx = lower.indexOf(term)
      if (idx === -1) {
        score = 0
        break
      }
      score += 1
      if (firstIdx < 0 || idx < firstIdx) firstIdx = idx
      // bônus por match exato da frase
      if (terms.length > 1 && lower.includes(q)) score += 2
    }
    if (score <= 0) continue
    const start = Math.max(0, firstIdx - 48)
    const end = Math.min(text.length, firstIdx + q.length + 80)
    let snippet = text.slice(start, end).replace(/\s+/g, ' ').trim()
    if (start > 0) snippet = `…${snippet}`
    if (end < text.length) snippet = `${snippet}…`
    results.push({ page: entry.page, snippet, score })
  }

  results.sort((a, b) => b.score - a.score || a.page - b.page)
  return results.slice(0, limit)
}

/** Só para testes. */
export function clearLocalBookMemory() {
  memory.clear()
}

export const localBookService = {
  getBookMeta,
  getBookBlob,
  saveBookFile,
  updateBookPageCount,
  clearLocalBook,
  getTextIndex,
  saveTextIndex,
  getNotes,
  setPageNote,
  searchPages
}

export default localBookService
