import js from '@eslint/js'
import prettier from 'eslint-config-prettier'
import tseslint from 'typescript-eslint'

const REIN = 'Regeln und Daten bleiben frei von Browser, Uhr und Oberfläche.'
// DOM und Node meldet schon die Typprüfung mit tsconfig.rein.json; hier steht, was sie durchlässt, und das Häufigste.
const VERBOTEN = [
  ...['window', 'document', 'navigator', 'location', 'globalThis', 'self', 'process'],
  ...['Date', 'Intl', 'performance', 'crypto', 'fetch', 'localStorage', 'sessionStorage', 'indexedDB'],
  ...['setTimeout', 'setInterval', 'requestAnimationFrame', 'queueMicrotask'],
]

export default tseslint.config(
  {
    ignores: [
      'dist/',
      'node_modules/',
      'public/assets/',
      '.claude/',
      '.superpowers/',
      'test-results/',
      'playwright-report/',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  { rules: { '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }] } },
  {
    files: ['src/sim/**', 'src/daten/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [{ regex: '(^|/)(ui|audio)(/|$)|^node:|/main(\\.ts)?$', message: REIN }] },
      ],
      'no-restricted-syntax': ['error', { selector: 'ImportExpression', message: REIN }],
      'no-restricted-globals': ['error', ...VERBOTEN.map((name) => ({ name, message: REIN }))],
      'no-restricted-properties': [
        'error',
        { object: 'Math', property: 'random', message: 'Nicht wiederholbar: src/sim/zufall.ts benutzen.' },
      ],
    },
  },
  {
    files: ['tools/**', 'public/sw.js'],
    languageOptions: {
      globals: {
        console: 'readonly',
        process: 'readonly',
        Buffer: 'readonly',
        URL: 'readonly',
        self: 'readonly',
        caches: 'readonly',
        fetch: 'readonly',
        Response: 'readonly',
        // Läuft in der Seite (tools/schau.mjs)
        window: 'readonly',
        document: 'readonly',
        localStorage: 'readonly',
        performance: 'readonly',
        requestAnimationFrame: 'readonly',
        setTimeout: 'readonly',
        Event: 'readonly',
      },
    },
  },
  prettier,
)
