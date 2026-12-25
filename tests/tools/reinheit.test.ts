// Die Regel aus eslint.config.js greift wirklich: Spiel, Bots und Tests brauchen dieselbe, wiederholbare Simulation.
import { ESLint } from 'eslint'
import { describe, expect, it } from 'vitest'

const eslint = new ESLint()
const regeln = async (code: string, filePath: string) =>
  (await eslint.lintText(code, { filePath }))[0]!.messages.map((m) => m.ruleId)

describe.each(['src/sim/probe.ts', 'src/daten/karten/probe.ts'])('%s bleibt rein', (datei) => {
  it.each([
    ['no-restricted-properties', 'export const x = Math.random()'],
    ['no-restricted-properties', 'export const { random } = Math'],
    ['no-restricted-globals', 'export const x = Date.now()'],
    ['no-restricted-globals', 'export const x = new Date()'],
    ['no-restricted-globals', 'export const x = document.title'],
    ['no-restricted-globals', 'export const x = globalThis.name'],
    ['no-restricted-imports', "export * from '../ui/texte.ts'"],
    ['no-restricted-imports', "export * from '../../ui/texte.ts'"],
    ['no-restricted-imports', "import { x } from '../audio/audio.ts'\nexport const y = x"],
    ['no-restricted-imports', "export * from 'node:fs'"],
  ])('%s: %s', async (regel, code) => {
    expect(await regeln(code, datei)).toEqual([regel])
  })

  it('erlaubt Rechnen und Importe untereinander', async () => {
    const code = "import { karte } from '../daten/index.ts'\nexport const x = Math.floor(karte.length / 2)"
    expect(await regeln(code, datei)).toEqual([])
  })
})

it('die Oberfläche darf die Uhr benutzen', async () => {
  expect(await regeln('export const x = Date.now()', 'src/ui/probe.ts')).toEqual([])
})
