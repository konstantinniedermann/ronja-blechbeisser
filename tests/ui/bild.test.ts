import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { ZUSTAENDE } from '../../src/daten/index.ts'
import { zustandssymbol } from '../../src/ui/bild.ts'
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

it('jeder Zustand hat ein Bild, und die Oberfläche fragt überall nach demselben', () => {
  const datei = (id: string) => GELIEHEN[zustandssymbol(id)] ?? zustandssymbol(id)
  expect(Object.keys(ZUSTAENDE).filter((id) => !gibt(datei(id)))).toEqual([])
  expect(['denkmalPlus', 'zugluftPlus', 'biss'].map(datei)).toEqual([
    'zustand_denkmal',
    'zustand_zugluft',
    'zustand_biss',
  ])
  // Bringt Karten, nicht Puste: Das geliehene Bild sagt mehr als das vom Vorrat.
  expect(datei('nachschub')).toBe('nachziehen')
  // Wer den Namen selbst zusammensetzt, vergisst ZustandDef.bild.
  const ui = join(import.meta.dirname, '../../src/ui')
  const selbst = readdirSync(ui, { recursive: true, encoding: 'utf8' }).filter(
    (d) => d.endsWith('.ts') && d !== 'bild.ts' && readFileSync(join(ui, d), 'utf8').includes('`zustand_$'),
  )
  expect(selbst).toEqual([])
})
