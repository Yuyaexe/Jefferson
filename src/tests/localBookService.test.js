import { describe, expect, it } from 'vitest'
import { searchPages } from '../services/localBookService'

describe('searchPages', () => {
  const pages = [
    { page: 1, text: 'O agente gasta PE para ativar poderes.' },
    { page: 2, text: 'Sanidade cai quando o personagem presencia o paranormal.' },
    { page: 3, text: 'Ritual de 1º círculo exige DT e PE.' }
  ]

  it('retorna resultados com snippet e página', () => {
    const hits = searchPages('sanidade', pages)
    expect(hits.length).toBe(1)
    expect(hits[0].page).toBe(2)
    expect(hits[0].snippet.toLowerCase()).toContain('sanidade')
  })

  it('exige todos os termos', () => {
    const hits = searchPages('ritual círculo', pages)
    expect(hits.length).toBe(1)
    expect(hits[0].page).toBe(3)
  })

  it('vazio sem query ou páginas', () => {
    expect(searchPages('', pages)).toEqual([])
    expect(searchPages('pe', [])).toEqual([])
  })
})
