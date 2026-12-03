// Setup para testes Vitest

import { expect, vi } from 'vitest'

// Node expõe um localStorage vazio. Os testes usam o storage do jsdom.
if (typeof window !== 'undefined' && window.localStorage?.setItem) {
  Object.defineProperty(globalThis, 'localStorage', {
    value: window.localStorage,
    configurable: true,
    writable: true
  })
}

// Globais de teste
global.expect = expect

// Mock de window.matchMedia (necessário para Three.js)
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
})

// Mock de ResizeObserver
global.ResizeObserver = class ResizeObserver {
  observe() { }
  unobserve() { }
  disconnect() { }
}