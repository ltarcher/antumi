import { defineConfig } from 'vitest/config'

// Running `vitest` from this package must not depend on the repository-root config:
// vitest only looks for vitest.config/vite.config inside its root, so without this
// file the JSX transform falls back to the classic runtime and component tests fail
// with "React is not defined". The options mirror the root vitest.config.ts.
export default defineConfig({
  esbuild: { jsx: 'automatic' },
  test: {
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    environment: 'node'
  }
})