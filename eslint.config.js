import js from '@eslint/js'
import { defineConfig, globalIgnores } from 'eslint/config'
import reactHooks from 'eslint-plugin-react-hooks'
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
// Type imports from core are fine anywhere, so these use the TypeScript version of the rule.
const coreOnlyThroughHooks = {
  group: ['**/core', '**/core/**'],
  allowTypeImports: true,
  message: 'Only web/hooks may use core code. Import types only, or add a hook.',
}
const features = ['add-entry', 'history', 'overview', 'settings']
const noOtherFeature = (feature) => ({
  group: features
    .filter((other) => other !== feature)
    .flatMap((other) => [`**/${other}`, `**/${other}/**`]),
  message: 'A feature must not import another feature. Share through web/ui or web/hooks.',
})
const restrictWebImports = (...patterns) => ({
  '@typescript-eslint/no-restricted-imports': ['error', { patterns: [...noDexie, ...patterns] }],
})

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
  globalIgnores(['dist', 'coverage', '.github', '.claude', '.impeccable']),
  js.configs.recommended,
  tseslint.configs.recommended,
  { files: ['src/core/**/*.ts'], rules: restrictImports(noFrontend, noDexie) },
  { files: ['src/core/storage/dexie/**/*.ts'], rules: restrictImports(noFrontend) },
  {
    files: ['src/core/domain/**/*.ts'],
    rules: { ...restrictImports(noFrontend, noDexie, noOuterLayers), ...noClock },
  },
  { files: ['src/web/**/*.{ts,tsx}'], extends: [reactHooks.configs.flat.recommended] },
  { files: ['src/web/hooks/**/*.{ts,tsx}'], rules: restrictWebImports() },
  {
    files: ['src/web/ui/**/*.{ts,tsx}'],
    rules: restrictWebImports(coreOnlyThroughHooks, {
      group: ['**/features/**', '**/hooks/**', '**/app/**'],
      message: 'ui must not know about features, hooks or the app.',
    }),
  },
  ...features.map((feature) => ({
    files: [`src/web/features/${feature}/**/*.{ts,tsx}`],
    rules: restrictWebImports(coreOnlyThroughHooks, noOtherFeature(feature)),
  })),
])
