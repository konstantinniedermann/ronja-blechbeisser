import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { GELIEHEN } from '../../src/ui/geliehen.ts'

const gibt = (name: string) =>
  existsSync(join(import.meta.dirname, '../../public/assets/symbole', `${name}.webp`))

it('geliehen wird nur, was fehlt, und nur von einem Bild, das es gibt', () => {
  for (const [name, von] of Object.entries(GELIEHEN)) {
    expect(gibt(von), von).toBe(true)
    // Schlägt das fehl, ist das eigene Bild da: Zeile in src/ui/geliehen.ts löschen.
    expect(gibt(name), name).toBe(false)
  }
})
