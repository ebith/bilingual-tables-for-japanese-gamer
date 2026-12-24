import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

Object.defineProperty(window, 'scrollTo', {
  value: vi.fn<typeof window.scrollTo>(),
  writable: true,
})

afterEach(() => {
  cleanup()
})
