import { defineConfig } from 'vitest/config'
import { bauKennung } from './tools/bau-kennung.ts'
import { csp } from './tools/csp-plugin.ts'
import { STANDARDFRIST } from './tools/grenzen.ts'
import { offline } from './tools/offline-plugin.ts'
import { ortsbilder } from './tools/ortsbilder.ts'
import { strengeEinheiten } from './tools/streng.ts'

// Relative Pfade: Das Spiel liegt auf GitHub Pages unter /ronja-blechbeisser/.
export default defineConfig({
  base: './',
  define: {
    __BAU__: JSON.stringify(bauKennung(import.meta.dirname)),
    __ORTE__: JSON.stringify(ortsbilder(import.meta.dirname)),
  },
  plugins: [csp(), offline()],
  build: { target: ['es2022', 'safari17'] },
  test: {
    include: ['tests/**/*.test.ts'],
    testTimeout: STANDARDFRIST,
    reporters: ['default', strengeEinheiten()],
  },
})
