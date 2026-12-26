import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { ZUSTAENDE } from '../../src/daten/index.ts'
import type { Lauf } from '../../src/sim/typen.ts'
import { hundeort, zustandssymbol } from '../../src/ui/bild.ts'
import { HUNDEFOLGE } from '../../src/ui/fortschritt.ts'
import { GELIEHEN } from '../../src/ui/geliehen.ts'
import { voraus } from '../../src/ui/schirme/logik.ts'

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

it('Aktbild und Schlussbild: das eigene des Hundes, sonst das bisherige, und nie eines, das fehlt', () => {
  const da = ['akt1', 'akt1_hera', 'ende_schlaf']
  expect(hundeort('akt1', 'hera', da)).toBe('akt1_hera')
  expect(hundeort('akt1', 'ivy', da)).toBe('akt1')
  expect(hundeort('ende_schlaf', 'hera', da)).toBe('ende_schlaf')
  expect(hundeort('akt1', 'ronja', da)).toBe('akt1')
  const orte = join(import.meta.dirname, '../../public/assets/orte')
  for (const held of ['ronja', ...HUNDEFOLGE] as const)
    for (const ort of ['akt1', 'akt2', 'akt3', 'ende_schlaf']) {
      const eigenes = existsSync(join(orte, `${ort}_${held}.webp`))
      expect(hundeort(ort, held)).toBe(eigenes ? `${ort}_${held}` : ort)
      expect(existsSync(join(orte, `${hundeort(ort, held)}.webp`))).toBe(true)
    }
})

it('im Voraus kommt nur das Aktbild des Hundes, der gerade läuft', () => {
  const l = { held: 'hera', akt: 1, lohn: { boss: true, posten: [] } } as unknown as Lauf
  const orte = (x: string[]) => x.filter((p) => /akt\d/.test(p))
  expect(orte(voraus('lauf', l))).toEqual([`./assets/orte/${hundeort('akt2', 'hera')}.webp`])
  expect(orte(voraus('titel', l))).toEqual([`./assets/orte/${hundeort('akt1', 'hera')}.webp`])
  expect(orte(voraus('titel', null))).toEqual(['./assets/orte/akt1.webp'])
})
