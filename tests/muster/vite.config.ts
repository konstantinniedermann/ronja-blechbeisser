// Baut die Musterseite für Browsertests und Bildschirmfotos. Sie gehört nicht zum Spiel und wird nie ausgeliefert.
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import { csp } from '../../tools/csp-plugin.ts'
import { ortsbilder } from '../../tools/ortsbilder.ts'

const root = import.meta.dirname
export default defineConfig({
  root,
  base: './',
  publicDir: resolve(root, '../../public'),
  define: { __BAU__: '"muster"', __ORTE__: JSON.stringify(ortsbilder(resolve(root, '../..'))) },
  plugins: [csp()],
  build: {
    target: ['es2022', 'safari17'],
    outDir: resolve(root, '../../test-results/muster'),
    emptyOutDir: true,
  },
})
