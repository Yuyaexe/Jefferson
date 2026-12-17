import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  clearLocalBook,
  getBookBlob,
  getBookMeta,
  getNotes,
  getTextIndex,
  saveBookFile,
  saveTextIndex,
  searchPages,
  setPageNote,
  updateBookPageCount
} from '../services/localBookService'

function formatBytes(n) {
  if (!n || n < 1024) return `${n || 0} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / (1024 * 1024)).toFixed(1)} MB`
}

async function loadPdfJs() {
  const pdfjs = await import('pdfjs-dist')
  const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl
  return pdfjs
}

/**
 * Visualizador + busca do PDF local (só neste browser).
 * @param {{ open: boolean, onClose?: () => void, initialPage?: number|null }} props
 */
export function LocalBookViewer({ open, onClose, initialPage = null }) {
  const fileRef = useRef(null)
  const canvasRef = useRef(null)
  const canvasWrapRef = useRef(null)
  const renderTaskRef = useRef(null)
  const pdfDocRef = useRef(null)

  const [meta, setMeta] = useState(null)
  const [page, setPage] = useState(1)
  const [pageCount, setPageCount] = useState(0)
  const [loading, setLoading] = useState(false)
  const [indexing, setIndexing] = useState(false)
  const [indexProgress, setIndexProgress] = useState(0)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [pagesIndex, setPagesIndex] = useState(null)
  const [note, setNote] = useState('')
  const [notesMap, setNotesMap] = useState({})
  const [noteFlash, setNoteFlash] = useState(false)
  const [scale, setScale] = useState(1.15)

  const resetViewer = useCallback(() => {
    if (renderTaskRef.current) {
      try {
        renderTaskRef.current.cancel()
      } catch {
        /* ignore */
      }
      renderTaskRef.current = null
    }
    if (pdfDocRef.current) {
      try {
        pdfDocRef.current.destroy()
      } catch {
        /* ignore */
      }
      pdfDocRef.current = null
    }
  }, [])

  const loadNotes = useCallback(async () => {
    const n = await getNotes()
    setNotesMap(n.byPage || {})
  }, [])

  const openPdfFromBlob = useCallback(
    async (blob) => {
      const pdfjs = await loadPdfJs()
      const data = await blob.arrayBuffer()
      resetViewer()
      const doc = await pdfjs.getDocument({ data }).promise
      pdfDocRef.current = doc
      setPageCount(doc.numPages)
      await updateBookPageCount(doc.numPages)
      setPage(1)
      return doc
    },
    [resetViewer]
  )

  const ensureIndex = useCallback(
    async (doc, { force = false } = {}) => {
      if (!force) {
        const existing = await getTextIndex()
        if (existing?.pages?.length && existing.pageCount === doc.numPages) {
          setPagesIndex(existing.pages)
          return existing.pages
        }
      }

      setIndexing(true)
      setIndexProgress(0)
      const pages = []
      try {
        for (let i = 1; i <= doc.numPages; i += 1) {
          const pdfPage = await doc.getPage(i)
          const content = await pdfPage.getTextContent()
          const text = content.items
            .map((item) => ('str' in item ? item.str : ''))
            .join(' ')
            .replace(/\s+/g, ' ')
            .trim()
          pages.push({ page: i, text })
          setIndexProgress(Math.round((i / doc.numPages) * 100))
          // cede o event loop pra UI não travar
          if (i % 4 === 0) {
            await new Promise((r) => setTimeout(r, 0))
          }
        }
        await saveTextIndex(pages)
        setPagesIndex(pages)
        return pages
      } finally {
        setIndexing(false)
        setIndexProgress(100)
      }
    },
    []
  )

  const bootstrap = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const m = await getBookMeta()
      setMeta(m)
      await loadNotes()
      if (!m) {
        setPageCount(0)
        setPagesIndex(null)
        return
      }
      const blob = await getBookBlob()
      if (!blob) {
        setMeta(null)
        return
      }
      const doc = await openPdfFromBlob(blob)
      await ensureIndex(doc)
    } catch (err) {
      console.error(err)
      setError(err?.message || 'Falha ao abrir o PDF local.')
    } finally {
      setLoading(false)
    }
  }, [ensureIndex, loadNotes, openPdfFromBlob])

  useEffect(() => {
    if (!open) return undefined
    bootstrap()
    const onKey = (e) => {
      if (e.code === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        onClose?.()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      resetViewer()
    }
  }, [open, onClose, bootstrap, resetViewer])

  useEffect(() => {
    if (!open || !initialPage || !pageCount) return
    const p = Math.min(pageCount, Math.max(1, Number(initialPage) || 1))
    setPage(p)
  }, [open, initialPage, pageCount])

  /** Zoom com a roda; arrastar com clique segurado para pan. */
  useEffect(() => {
    if (!open) return undefined
    const el = canvasWrapRef.current
    if (!el) return undefined

    const onWheel = (e) => {
      e.preventDefault()
      const step = e.deltaY > 0 ? -0.1 : 0.1
      setScale((s) => Math.min(3, Math.max(0.5, Number((s + step).toFixed(2)))))
    }

    /** @type {{ x: number, y: number, left: number, top: number } | null} */
    let drag = null

    const onPointerDown = (e) => {
      if (e.button !== 0) return
      // só pan com botão principal; ignora inputs/botões da UI
      if (e.target.closest('button, input, textarea, a, label')) return
      drag = {
        x: e.clientX,
        y: e.clientY,
        left: el.scrollLeft,
        top: el.scrollTop
      }
      el.classList.add('is-panning')
      el.setPointerCapture?.(e.pointerId)
      e.preventDefault()
    }

    const onPointerMove = (e) => {
      if (!drag) return
      el.scrollLeft = drag.left - (e.clientX - drag.x)
      el.scrollTop = drag.top - (e.clientY - drag.y)
    }

    const endDrag = (e) => {
      if (!drag) return
      drag = null
      el.classList.remove('is-panning')
      try {
        el.releasePointerCapture?.(e.pointerId)
      } catch {
        /* ignore */
      }
    }

    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('pointerdown', onPointerDown)
    el.addEventListener('pointermove', onPointerMove)
    el.addEventListener('pointerup', endDrag)
    el.addEventListener('pointercancel', endDrag)
    el.addEventListener('lostpointercapture', endDrag)

    return () => {
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('pointerdown', onPointerDown)
      el.removeEventListener('pointermove', onPointerMove)
      el.removeEventListener('pointerup', endDrag)
      el.removeEventListener('pointercancel', endDrag)
      el.removeEventListener('lostpointercapture', endDrag)
      el.classList.remove('is-panning')
    }
  }, [open, meta])

  useEffect(() => {
    if (!open) return
    setNote(notesMap[String(page)] || '')
  }, [page, notesMap, open])

  useEffect(() => {
    if (!open || !pdfDocRef.current || !page) return undefined
    let cancelled = false

    ;(async () => {
      const canvas = canvasRef.current
      const doc = pdfDocRef.current
      if (!canvas || !doc) return
      try {
        if (renderTaskRef.current) {
          try {
            renderTaskRef.current.cancel()
          } catch {
            /* ignore */
          }
        }
        const pdfPage = await doc.getPage(page)
        if (cancelled) return
        const viewport = pdfPage.getViewport({ scale })
        const ctx = canvas.getContext('2d', { alpha: false })
        canvas.width = viewport.width
        canvas.height = viewport.height
        const task = pdfPage.render({ canvasContext: ctx, viewport })
        renderTaskRef.current = task
        await task.promise
      } catch (err) {
        if (err?.name === 'RenderingCancelledException') return
        if (!cancelled) setError(err?.message || 'Falha ao renderizar página.')
      }
    })()

    return () => {
      cancelled = true
    }
  }, [open, page, scale, pageCount, meta])

  useEffect(() => {
    if (!query.trim() || !pagesIndex?.length) {
      setResults([])
      return
    }
    const t = window.setTimeout(() => {
      setResults(searchPages(query, pagesIndex))
    }, 180)
    return () => window.clearTimeout(t)
  }, [query, pagesIndex])

  const onPickFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setLoading(true)
    setError('')
    setQuery('')
    setResults([])
    try {
      const m = await saveBookFile(file)
      setMeta(m)
      const blob = await getBookBlob()
      const doc = await openPdfFromBlob(blob)
      await ensureIndex(doc, { force: true })
      await loadNotes()
    } catch (err) {
      console.error(err)
      setError(err?.message || 'Não foi possível carregar o PDF.')
    } finally {
      setLoading(false)
    }
  }

  const onClear = async () => {
    if (!window.confirm('Remover o PDF e as anotações só deste browser?')) return
    setLoading(true)
    try {
      await clearLocalBook()
      resetViewer()
      setMeta(null)
      setPage(1)
      setPageCount(0)
      setPagesIndex(null)
      setResults([])
      setQuery('')
      setNote('')
      setNotesMap({})
      setError('')
    } finally {
      setLoading(false)
    }
  }

  const saveNote = async () => {
    await setPageNote(page, note)
    setNotesMap((prev) => {
      const next = { ...prev }
      const key = String(page)
      const trimmed = note.trim()
      if (!trimmed) delete next[key]
      else next[key] = trimmed
      return next
    })
    setNoteFlash(true)
    window.setTimeout(() => setNoteFlash(false), 900)
  }

  const goTo = (p) => {
    if (!pageCount) return
    setPage(Math.min(pageCount, Math.max(1, p)))
  }

  if (!open) return null

  return (
    <div className="lb-overlay" role="dialog" aria-modal="true" aria-label="Livro local">
      <div className="lb-panel">
        <header className="lb-header">
          <div>
            <h2>Livro local</h2>
            <p className="lb-sub">
              {meta
                ? `${meta.name} · ${meta.pageCount || pageCount || '?'} págs · ${formatBytes(meta.size)} · só neste PC`
                : 'Carregue o seu PDF — fica salvo só neste browser, sem subir ao servidor'}
            </p>
          </div>
          <div className="lb-header-actions">
            <input
              ref={fileRef}
              type="file"
              accept="application/pdf,.pdf"
              hidden
              onChange={onPickFile}
            />
            <button
              type="button"
              className="cs-primary-btn"
              disabled={loading || indexing}
              onClick={() => fileRef.current?.click()}
            >
              {meta ? 'Trocar PDF' : 'Abrir PDF'}
            </button>
            {meta ? (
              <button type="button" className="cs-ghost-btn" disabled={loading} onClick={onClear}>
                Remover
              </button>
            ) : null}
            <button type="button" className="cs-ghost-btn" onClick={onClose}>
              Fechar
            </button>
          </div>
        </header>

        {(error || loading || indexing) && (
          <div className="lb-status" role="status">
            {error ? <span className="lb-status-error">{error}</span> : null}
            {loading && !indexing ? <span>Carregando…</span> : null}
            {indexing ? <span>Indexando texto para busca… {indexProgress}%</span> : null}
          </div>
        )}

        <div className="lb-body">
          <aside className="lb-sidebar">
            <label className="lb-search">
              <span>Pesquisar no livro</span>
              <input
                type="search"
                placeholder={pagesIndex ? 'Ex.: ritual, NEX, sanidade…' : 'Abra um PDF para indexar'}
                value={query}
                disabled={!pagesIndex?.length || indexing}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>

            <div className="lb-results">
              {!query.trim() ? (
                <p className="lb-hint">Digite para buscar no texto do seu PDF.</p>
              ) : results.length === 0 ? (
                <p className="lb-hint">Nenhum resultado.</p>
              ) : (
                <ul>
                  {results.map((r) => (
                    <li key={`${r.page}-${r.snippet.slice(0, 24)}`}>
                      <button type="button" onClick={() => goTo(r.page)}>
                        <strong>pág. {r.page}</strong>
                        <span>{r.snippet}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="lb-notes">
              <div className="lb-notes-head">
                <h3>Anotação · pág. {page}</h3>
                {noteFlash ? <span className="lb-flash">Salva</span> : null}
              </div>
              <textarea
                rows={5}
                placeholder="Notas só neste browser…"
                value={note}
                disabled={!meta}
                onChange={(e) => setNote(e.target.value)}
              />
              <button type="button" className="cs-primary-btn" disabled={!meta} onClick={saveNote}>
                Salvar anotação
              </button>
            </div>
          </aside>

          <section className="lb-viewer">
            <div className="lb-toolbar">
              <button
                type="button"
                className="cs-ghost-btn"
                disabled={page <= 1}
                onClick={() => goTo(page - 1)}
              >
                ←
              </button>
              <label className="lb-page-jump">
                <span>Página</span>
                <input
                  type="number"
                  min={1}
                  max={pageCount || 1}
                  value={page}
                  disabled={!pageCount}
                  onChange={(e) => goTo(Number(e.target.value) || 1)}
                />
                <span>/ {pageCount || '—'}</span>
              </label>
              <button
                type="button"
                className="cs-ghost-btn"
                disabled={!pageCount || page >= pageCount}
                onClick={() => goTo(page + 1)}
              >
                →
              </button>
              <div className="lb-zoom">
                <button
                  type="button"
                  className="cs-ghost-btn"
                  disabled={scale <= 0.5}
                  onClick={() => setScale((s) => Math.max(0.5, Number((s - 0.15).toFixed(2))))}
                >
                  −
                </button>
                <span title="Scroll sobre a página para zoom">{Math.round(scale * 100)}%</span>
                <button
                  type="button"
                  className="cs-ghost-btn"
                  disabled={scale >= 3}
                  onClick={() => setScale((s) => Math.min(3, Number((s + 0.15).toFixed(2))))}
                >
                  +
                </button>
              </div>
            </div>

            <div
              className="lb-canvas-wrap"
              ref={canvasWrapRef}
              title="Scroll = zoom · clique e arraste = mover"
            >
              {!meta ? (
                <div className="lb-empty">
                  <p>Nenhum PDF neste browser.</p>
                  <button
                    type="button"
                    className="cs-primary-btn"
                    onClick={() => fileRef.current?.click()}
                  >
                    Escolher PDF do PC
                  </button>
                  <p className="lb-hint">
                    O arquivo fica só no IndexedDB local. Não é enviado ao servidor nem a outros
                    jogadores.
                  </p>
                </div>
              ) : (
                <canvas ref={canvasRef} className="lb-canvas" />
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}

export default LocalBookViewer
