import js from '@eslint/js'
import { defineConfig, globalIgnores } from 'eslint/config'
import tseslint from 'typescript-eslint'

// The import rules from ARCHITECTURE.md.
const noFrontend = [
  { group: ['**/web', '**/web/**'], message: 'core must not import from web.' },
  { group: ['react', 'react/*', 'react-dom', 'react-dom/*'], message: 'core must not use React.' },
]
const noDexie = [
  {
    group: ['dexie', 'dexie-*', '**/dexie', '**/dexie/**'],
    message: 'Only core/storage/dexie may use Dexie.',
  },
]
const noOuterLayers = [
  {
    group: ['**/services', '**/services/**', '**/storage', '**/storage/**'],
    message: 'domain must not import services or storage.',
  },
]
const restrictImports = (...patterns) => ({
  'no-restricted-imports': ['error', { patterns: patterns.flat() }],
})

const noClock = {
  'no-restricted-syntax': [
    'error',
    {
      selector: "NewExpression[callee.name='Date'][arguments.length=0]",
      message: 'domain must not read the clock. Pass the date in.',
    },
    {
      selector: "CallExpression[callee.object.name='Date'][callee.property.name='now']",
      message: 'domain must not read the clock. Pass the date in.',
    },
  ],
}

export default defineConfig([
  globalIgnores(['dist', 'coverage', '.claude', '.impeccable']),
  js.configs.recommended,
  tseslint.configs.recommended,
  { files: ['src/core/**/*.ts'], rules: restrictImports(noFrontend, noDexie) },
  { files: ['src/core/storage/dexie/**/*.ts'], rules: restrictImports(noFrontend) },
  {
    files: ['src/core/domain/**/*.ts'],
    rules: { ...restrictImports(noFrontend, noDexie, noOuterLayers), ...noClock },
  },
])
