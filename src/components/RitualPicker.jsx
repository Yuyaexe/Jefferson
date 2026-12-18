import { useEffect, useMemo, useState } from 'react'
import {
  RITUAL_ELEMENTS,
  RITUAL_CIRCLES,
  listRituals,
  ritualPeCost
} from '../data/ordemParanormalRituals.js'

const ELEMENT_FILTERS = [{ id: 'todos', label: 'Todos' }, ...RITUAL_ELEMENTS]

const ELEMENT_CHIP_CLASS = {
  conhecimento: 'ritual-chip--conhecimento',
  energia: 'ritual-chip--energia',
  morte: 'ritual-chip--morte',
  sangue: 'ritual-chip--sangue',
  medo: 'ritual-chip--medo'
}

/**
 * @param {{
 *   open: boolean
 *   onClose: () => void
 *   onAdd: (ritual: object) => void
 *   ownedIds?: string[]
 * }} props
 */
export default function RitualPicker({ open, onClose, onAdd, ownedIds = [] }) {
  const [elementId, setElementId] = useState('todos')
  const [circle, setCircle] = useState(null)
  const [query, setQuery] = useState('')
  const [expanded, setExpanded] = useState(() => new Set())

  useEffect(() => {
    if (!open) return undefined
    setElementId('todos')
    setCircle(null)
    setQuery('')
    setExpanded(new Set())
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const rituals = useMemo(
    () =>
      listRituals({
        element: elementId,
        circle: circle ?? undefined,
        query
      }),
    [elementId, circle, query]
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

  const elementLabel = (id) => RITUAL_ELEMENTS.find((e) => e.id === id)?.label || id

  return (
    <div
      className="ab-picker-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Adicionar ritual"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="ab-picker">
        <header className="ab-picker__head">
          <h2 className="ab-picker__title">Adicionar Ritual</h2>
          <button type="button" className="ab-picker__close" onClick={onClose} aria-label="Fechar">
            ×
          </button>
        </header>

        <nav className="ab-picker__tabs" aria-label="Elementos">
          {ELEMENT_FILTERS.map((el) => (
            <button
              key={el.id}
              type="button"
              className={`ab-picker__tab${el.id === elementId ? ' is-active' : ''}${
                ELEMENT_CHIP_CLASS[el.id] ? ` ${ELEMENT_CHIP_CLASS[el.id]}` : ''
              }`}
              onClick={() => setElementId(el.id)}
            >
              {el.label}
            </button>
          ))}
        </nav>

        <div className="ab-picker__subs" role="tablist" aria-label="Círculos">
          <button
            type="button"
            role="tab"
            aria-selected={circle === null}
            className={`ab-picker__chip${circle === null ? ' is-active' : ''}`}
            onClick={() => setCircle(null)}
          >
            Todos
          </button>
          {RITUAL_CIRCLES.map((c) => (
            <button
              key={c}
              type="button"
              role="tab"
              aria-selected={circle === c}
              className={`ab-picker__chip${circle === c ? ' is-active' : ''}`}
              onClick={() => setCircle(c)}
            >
              {c}º ({ritualPeCost(c)} PE)
            </button>
          ))}
        </div>

        <div className="ab-picker__search-wrap">
          <input
            type="search"
            className="ab-picker__search"
            placeholder="Buscar ritual…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Buscar ritual"
          />
        </div>

        <ul className="ab-picker__list">
          {rituals.length === 0 && (
            <li className="ab-picker__empty">Nenhum ritual encontrado.</li>
          )}
          {rituals.map((ritual) => {
            const isOpen = expanded.has(ritual.id)
            const has = owned.has(ritual.id)
            return (
              <li key={ritual.id} className={`ab-picker__item${isOpen ? ' is-expanded' : ''}`}>
                <div className="ab-picker__item-head">
                  <button
                    type="button"
                    className="ab-picker__expand"
                    onClick={() => toggleExpand(ritual.id)}
                    aria-expanded={isOpen}
                  >
                    <span className="ab-picker__chevron" aria-hidden />
                    <span className="ab-picker__name">{ritual.name}</span>
                    <span className="ab-picker__meta-line">
                      {elementLabel(ritual.element)} · {ritual.circle}º círculo · {ritual.pe} PE
                      {ritual.execucao ? ` · ${ritual.execucao}` : ''}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="ab-picker__add"
                    disabled={has}
                    title={has ? 'Já adicionado' : 'Adicionar'}
                    onClick={() => onAdd(ritual)}
                  >
                    +
                  </button>
                </div>
                {isOpen && (
                  <div className="ab-picker__body">
                    <ul className="ab-picker__meta-list">
                      {ritual.execucao && (
                        <li>
                          <strong>Execução:</strong> {ritual.execucao}
                        </li>
                      )}
                      {ritual.alcance && (
                        <li>
                          <strong>Alcance:</strong> {ritual.alcance}
                        </li>
                      )}
                      {ritual.alvo && (
                        <li>
                          <strong>Alvo:</strong> {ritual.alvo}
                        </li>
                      )}
                      {ritual.duracao && (
                        <li>
                          <strong>Duração:</strong> {ritual.duracao}
                        </li>
                      )}
                      {ritual.resistencia && (
                        <li>
                          <strong>Resistência:</strong> {ritual.resistencia}
                        </li>
                      )}
                    </ul>
                    <p className="ab-picker__desc">{ritual.description}</p>
                    {ritual.trueForm && (
                      <p className="ab-picker__prereq">
                        <strong>Formas avançadas:</strong> {ritual.trueForm}
                      </p>
                    )}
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