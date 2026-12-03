import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/tests/setup.js'],
    coverage: {
      reporter: ['text', 'json', 'html'],
      include: ['src/**/*.{js,jsx}', '!src/**/*.test.{js,jsx}'],
      exclude: ['src/**/*.d.ts', 'src/**/*.test.{js,jsx}']
    }
  }
})