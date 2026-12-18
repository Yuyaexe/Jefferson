import { useEffect, useMemo, useState } from 'react'
import {
  ABILITY_CATEGORIES,
  listAbilities
} from '../data/ordemParanormalAbilities.js'

/**
 * @param {{
 *   open: boolean
 *   onClose: () => void
 *   onAdd: (ability: object) => void
 *   ownedIds?: string[]
 * }} props
 */
export default function AbilityPicker({ open, onClose, onAdd, ownedIds = [] }) {
  const [categoryId, setCategoryId] = useState(ABILITY_CATEGORIES[0]?.id || '')
  const [subcategoryId, setSubcategoryId] = useState('')
  const [query, setQuery] = useState('')
  const [expanded, setExpanded] = useState(() => new Set())

  const category = useMemo(
    () => ABILITY_CATEGORIES.find((c) => c.id === categoryId) || ABILITY_CATEGORIES[0],
    [categoryId]
  )

  const subs = category?.subs || []
  const activeSub =
    subs.find((s) => s.id === subcategoryId)?.id || subs[0]?.id || ''

  useEffect(() => {
    if (!open) return undefined
    const first = ABILITY_CATEGORIES[0]
    setCategoryId(first?.id || '')
    setSubcategoryId(first?.subs?.[0]?.id || '')
    setQuery('')
    setExpanded(new Set())
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  useEffect(() => {
    if (!subs.some((s) => s.id === subcategoryId)) {
      setSubcategoryId(subs[0]?.id || '')
    }
  }, [categoryId, subs, subcategoryId])

  const abilities = useMemo(
    () =>
      listAbilities({
        category: categoryId,
        subcategory: activeSub || undefined,
        query
      }),
    [categoryId, activeSub, query]
  )

  const owned = useMemo(() => new Set(ownedIds), [ownedIds])

  if (!open) return null

  const toggleExpand = (id) => {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <div
      className="ab-picker-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Adicionar habilidades"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="ab-picker">
        <header className="ab-picker__head">
          <h2 className="ab-picker__title">Adicionar Habilidades</h2>
          <button type="button" className="ab-picker__close" onClick={onClose} aria-label="Fechar">
            ×
          </button>
        </header>

        <nav className="ab-picker__tabs" aria-label="Categorias">
          {ABILITY_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={`ab-picker__tab${cat.id === categoryId ? ' is-active' : ''}`}
              onClick={() => {
                setCategoryId(cat.id)
                setSubcategoryId(cat.subs[0]?.id || '')
              }}
            >
              {cat.label}
            </button>
          ))}
        </nav>

        <div className="ab-picker__subs" role="tablist" aria-label="Subcategorias">
          {subs.map((sub) => (
            <button
              key={sub.id}
              type="button"
              role="tab"
              aria-selected={sub.id === activeSub}
              className={`ab-picker__chip${sub.id === activeSub ? ' is-active' : ''}`}
              onClick={() => setSubcategoryId(sub.id)}
            >
              {sub.label}
            </button>
          ))}
        </div>

        <div className="ab-picker__search-wrap">
          <input
            type="search"
            className="ab-picker__search"
            placeholder="Buscar habilidade…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Buscar habilidade"
          />
        </div>

        <ul className="ab-picker__list">
          {abilities.length === 0 && (
            <li className="ab-picker__empty">Nenhuma habilidade encontrada.</li>
          )}
          {abilities.map((ab) => {
            const isOpen = expanded.has(ab.id)
            const has = owned.has(ab.id)
            return (
              <li key={ab.id} className={`ab-picker__item${isOpen ? ' is-expanded' : ''}`}>
                <div className="ab-picker__item-head">
                  <button
                    type="button"
                    className="ab-picker__expand"
                    onClick={() => toggleExpand(ab.id)}
                    aria-expanded={isOpen}
                  >
                    <span className="ab-picker__chevron" aria-hidden />
                    <span className="ab-picker__name">{ab.name}</span>
                  </button>
                  <button
                    type="button"
                    className="ab-picker__add"
                    disabled={has}
                    title={has ? 'Já adicionada' : 'Adicionar'}
                    onClick={() => onAdd(ab)}
                  >
                    +
                  </button>
                </div>
                {isOpen && (
                  <div className="ab-picker__body">
                    {ab.prereq && (
                      <p className="ab-picker__prereq">
                        <strong>Pré-requisitos:</strong> {ab.prereq}
                      </p>
                    )}
                    <p className="ab-picker__desc">{ab.description}</p>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}