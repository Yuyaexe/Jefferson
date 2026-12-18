import { useEffect, useMemo, useState } from 'react'
import { ITEM_CATEGORIES, listItems } from '../data/ordemParanormalItems.js'

/**
 * @param {{
 *   open: boolean
 *   onClose: () => void
 *   onAdd: (item: object) => void
 *   ownedIds?: string[]
 * }} props
 */
export default function ItemPicker({ open, onClose, onAdd, ownedIds = [] }) {
  const [categoryId, setCategoryId] = useState(ITEM_CATEGORIES[0]?.id || '')
  const [query, setQuery] = useState('')
  const [expanded, setExpanded] = useState(() => new Set())

  useEffect(() => {
    if (!open) return undefined
    setCategoryId(ITEM_CATEGORIES[0]?.id || '')
    setQuery('')
    setExpanded(new Set())
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const items = useMemo(
    () => listItems({ category: categoryId, query }),
    [categoryId, query]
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
      aria-label="Adicionar itens"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="ab-picker">
        <header className="ab-picker__head">
          <h2 className="ab-picker__title">Adicionar Itens</h2>
          <button type="button" className="ab-picker__close" onClick={onClose} aria-label="Fechar">
            ×
          </button>
        </header>

        <nav className="ab-picker__tabs" aria-label="Categorias">
          {ITEM_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={`ab-picker__tab${cat.id === categoryId ? ' is-active' : ''}`}
              onClick={() => setCategoryId(cat.id)}
            >
              {cat.label}
            </button>
          ))}
        </nav>

        <div className="ab-picker__search-wrap">
          <input
            type="search"
            className="ab-picker__search"
            placeholder="Buscar item…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Buscar item"
          />
        </div>

        <ul className="ab-picker__list">
          {items.length === 0 && (
            <li className="ab-picker__empty">Nenhum item encontrado.</li>
          )}
          {items.map((item) => {
            const isOpen = expanded.has(item.id)
            const has = owned.has(item.id)
            return (
              <li key={item.id} className={`ab-picker__item${isOpen ? ' is-expanded' : ''}`}>
                <div className="ab-picker__item-head">
                  <button
                    type="button"
                    className="ab-picker__expand ab-picker__expand--item"
                    onClick={() => toggleExpand(item.id)}
                    aria-expanded={isOpen}
                  >
                    <span className="ab-picker__chevron" aria-hidden />
                    <span className="ab-picker__name-block">
                      <span className="ab-picker__name">{item.name}</span>
                      {item.summary && (
                        <span className="ab-picker__meta-line">{item.summary}</span>
                      )}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="ab-picker__add"
                    disabled={has}
                    title={has ? 'Já adicionado' : 'Adicionar'}
                    onClick={() => onAdd(item)}
                  >
                    +
                  </button>
                </div>
                {isOpen && item.description && (
                  <div className="ab-picker__body">
                    <p className="ab-picker__desc">{item.description}</p>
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