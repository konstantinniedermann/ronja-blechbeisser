// Die Regeln aus eslint.config.js und tsconfig.rein.json greifen wirklich: Spiel, Bots und Tests brauchen dieselbe,
// wiederholbare Simulation.
import { resolve } from 'node:path'
import { ESLint } from 'eslint'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'

const eslint = new ESLint()
const regeln = async (code: string, filePath: string) =>
  (await eslint.lintText(code, { filePath }))[0]!.messages.map((m) => m.ruleId)

/** Typfehler einer gedachten Datei, geprüft mit tsconfig.rein.json */
function typfehler(code: string, datei: string): string[] {
  const { config } = ts.readConfigFile('tsconfig.rein.json', ts.sys.readFile)
  const rein = ts.parseJsonConfigFileContent(config, ts.sys, resolve('.'))
  const pfad = resolve(datei)
  const host = ts.createCompilerHost(rein.options)
  const { fileExists, getSourceFile } = host
  host.fileExists = (f) => f === pfad || fileExists(f)
  host.getSourceFile = (f, ziel) => (f === pfad ? ts.createSourceFile(f, code, ziel) : getSourceFile(f, ziel))
  const programm = ts.createProgram(
    [...rein.fileNames.filter((f) => f.endsWith('.d.ts')), pfad],
    rein.options,
    host,
  )
  return programm
    .getSemanticDiagnostics(programm.getSourceFile(pfad))
    .map((d) => ts.flattenDiagnosticMessageText(d.messageText, ' '))
}

describe.each(['src/sim/probe.ts', 'src/daten/karten/probe.ts'])('%s bleibt rein', (datei) => {
  it.each([
    ['no-restricted-properties', 'export const x = Math.random()'],
    ['no-restricted-properties', 'export const { random } = Math'],
    ['no-restricted-globals', 'export const x = Date.now()'],
    ['no-restricted-globals', 'export const x = new Date()'],
    ['no-restricted-globals', 'export const x = new Intl.DateTimeFormat()'],
    ['no-restricted-globals', 'export const x = document.title'],
    ['no-restricted-globals', 'export const x = globalThis.name'],
    ['no-restricted-imports', "export * from '../ui/texte.ts'"],
    ['no-restricted-imports', "export * from '../../ui/texte.ts'"],
    ['no-restricted-imports', "export * from '../ui'"],
    ['no-restricted-imports', "import '../../audio'"],
    ['no-restricted-imports', "import { x } from '../audio/audio.ts'\nexport const y = x"],
    ['no-restricted-imports', "export * from 'node:fs'"],
    ['no-restricted-syntax', "export const x = import('../ui/texte.ts')"],
  ])('ESLint, %s: %s', async (regel, code) => {
    expect(await regeln(code, datei)).toEqual([regel])
  })

  it.each([
    "matchMedia('(x)')",
    "addEventListener('x', () => {})",
    'new Image()',
    'innerWidth',
    'history.length',
    'screen.width',
    'caches.keys()',
    "alert('x')",
    'setTimeout(() => {}, 1)',
    'process.env',
  ])('Typprüfung: %s', (ausdruck) => {
    expect(typfehler(`export const x = ${ausdruck}`, datei)).toEqual([
      expect.stringContaining('Cannot find name'),
    ])
  })

  it('erlaubt Rechnen, structuredClone und Importe untereinander', async () => {
    const wurzel = datei.startsWith('src/sim') ? '..' : '../..'
    const code = `import { KARTEN } from '${wurzel}/daten/index.ts'\nexport const x = structuredClone(Object.keys(KARTEN)).length + Math.floor(1.5)`
    expect(await regeln(code, datei)).toEqual([])
    expect(typfehler(code, datei)).toEqual([])
  })
})

it('die Oberfläche darf die Uhr benutzen', async () => {
  expect(await regeln('export const x = Date.now()', 'src/ui/probe.ts')).toEqual([])
})
