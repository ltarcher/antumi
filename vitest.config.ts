import { realpathSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { defineConfig, type UserConfig } from 'vitest/config'

const tempParent = path.dirname(realpathSync(tmpdir()))
// Git compares forward slashes on Windows even when an inherited empty entry disables normalization.
const gitTempParent = tempParent.split(path.sep).join('/')
// Git disregards a ceiling at its starting directory, and some fixtures run Git from tmpdir().
const gitCeilings = tempParent === path.parse(tempParent).root || tempParent.includes(path.delimiter)
  ? undefined
  : [process.env.GIT_CEILING_DIRECTORIES, gitTempParent].filter(Boolean).join(path.delimiter)

// Shared by the root config and packages/desktop/vitest.config.ts so running vitest from either
// directory uses the same JSX transform, environment and Git temp-directory settings.
export const baseConfig: UserConfig = {
  esbuild: { jsx: 'automatic' },
  test: {
    include: ['packages/*/src/**/*.test.ts', 'packages/desktop/scripts/**/*.test.mjs', 'packages/harmony/test/**/*.test.ts'],
    environment: 'node',
    ...(gitCeilings === undefined ? {} : { env: { GIT_CEILING_DIRECTORIES: gitCeilings } }),
    // Git for Windows starts several processes per worktree operation. Limit contention and
    // give those integration tests time to finish without relaxing their assertions.
    ...(process.platform === 'win32' ? { maxWorkers: 4, testTimeout: 30_000, hookTimeout: 30_000 } : {})
  }
}

export default defineConfig(baseConfig)
