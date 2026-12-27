import { defineConfig } from 'vitest/config'
import { baseConfig } from '../../vitest.config'

// vitest only looks for vitest.config/vite.config inside its root, so running it from this
// package needs a local config. Reuse the repository-root base config so the JSX transform,
// environment and Git settings never drift; narrow `include` to this package's tests.
export default defineConfig({
  ...baseConfig,
  test: {
    ...baseConfig.test,
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx']
  }
})
