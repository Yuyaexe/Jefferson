import React, { useEffect, useMemo, useState } from 'react'
import { CLASSES, ORIGINS } from '../data/ordemParanormalRules'
import {
  getBookMeta,
  getTextIndex,
  searchPages
} from '../services/localBookService'

/**
 * Aba Regras na ficha: resumo da classe/origem + busca no PDF local.
 * @param {{ sheet: object, onOpenBook?: (page?: number) => void }} props
 */
export function SheetRulesPanel({ sheet, onOpenBook }) {
  const [meta, setMeta] = useState(null)
  const [pagesIndex, setPagesIndex] = useState(null)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(true)

  const classInfo = useMemo(
    () => CLASSES.find((c) => c.id === sheet?.classe) || null,
    [sheet?.classe]
  )
  const originInfo = useMemo(
    () => ORIGINS.find((o) => o.id === sheet?.origem) || null,
    [sheet?.origem]
  )

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      setLoading(true)
      try {
        const m = await getBookMeta()
        const idx = await getTextIndex()
        if (cancelled) return
        setMeta(m)
        setPagesIndex(idx?.pages || null)
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!query.trim() || !pagesIndex?.length) {
      setResults([])
      return undefined
    }
    const t = window.setTimeout(() => {
      setResults(searchPages(query, pagesIndex, { limit: 24 }))
    }, 160)
    return () => window.clearTimeout(t)
  }, [query, pagesIndex])

  const openPage = (page) => {
    onOpenBook?.(page)
  }

  return (
    <div className="cs-rules-panel">
      <section className="cs-rules-card">
        <h3>Neste agente</h3>
        {classInfo ? (
          <div className="cs-rules-block">
            <strong>{classInfo.name}</strong>
            {classInfo.note ? <p>{classInfo.note}</p> : null}
            {classInfo.ability ? (
              <p>
                <em>{classInfo.ability.nome}:</em> {classInfo.ability.descricao}
              </p>
            ) : null}
            {classInfo.base && classInfo.perNex ? (
              <p className="cs-rules-meta">
                Vitais base PV {classInfo.base.pv} / PE {classInfo.base.pe} / SAN{' '}
                {classInfo.base.san} · por +5% NEX +{classInfo.perNex.pv}/
                {classInfo.perNex.pe}/{classInfo.perNex.san}
              </p>
            ) : null}
          </div>
        ) : (
          <p className="cs-rules-empty">Escolha uma classe na ficha.</p>
        )}
        {originInfo ? (
          <div className="cs-rules-block">
            <strong>Origem · {originInfo.name}</strong>
            <p>{originInfo.ability}</p>
          </div>
        ) : null}
      </section>

      <section className="cs-rules-card">
        <div className="cs-rules-card-head">
          <h3>Buscar no livro local</h3>
          {meta ? (
            <button type="button" className="cs-ghost-btn" onClick={() => openPage(1)}>
              Abrir livro
            </button>
          ) : null}
        </div>
        {loading ? (
          <p className="cs-rules-empty">Carregando índice…</p>
        ) : !meta ? (
          <p className="cs-rules-empty">
            Nenhum PDF neste browser.{' '}
            <button type="button" className="cs-link-btn" onClick={() => openPage()}>
              Carregar livro
            </button>
          </p>
        ) : !pagesIndex?.length ? (
          <p className="cs-rules-empty">
            PDF salvo, mas ainda sem índice. Abra o livro uma vez para indexar.
            <button type="button" className="cs-link-btn" onClick={() => openPage(1)}>
              Abrir livro
            </button>
          </p>
        ) : (
          <>
            <p className="cs-rules-meta">
              {meta.name} · {pagesIndex.length} págs indexadas · só neste PC
            </p>
            <label className="cs-rules-search">
              <span className="sr-only">Pesquisar regras</span>
              <input
                type="search"
                placeholder="Ex.: defesa, ritual, sanidade…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <ul className="cs-rules-results">
              {!query.trim() ? (
                <li className="cs-rules-empty">Digite para buscar no seu PDF.</li>
              ) : results.length === 0 ? (
                <li className="cs-rules-empty">Nenhum resultado.</li>
              ) : (
                results.map((r) => (
                  <li key={`${r.page}-${r.snippet.slice(0, 20)}`}>
                    <button type="button" onClick={() => openPage(r.page)}>
                      <strong>pág. {r.page}</strong>
                      <span>{r.snippet}</span>
                    </button>
                  </li>
                ))
              )}
            </ul>
          </>
        )}
      </section>
    </div>
  )
}

export default SheetRulesPanel
