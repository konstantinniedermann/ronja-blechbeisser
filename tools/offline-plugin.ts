// Trägt beim Build alle Dateien mit Inhalts-Hash in den Service Worker ein. Die Bilder aus public/ haben keinen Hash
// im Namen; erst diese Liste zeigt, was sich in einer neuen Fassung geändert hat.
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import type { Plugin, ResolvedConfig } from 'vite'

const STAND = /^const STAND = .*$/m
const hash = (inhalt: string | Buffer) => createHash('sha256').update(inhalt).digest('hex').slice(0, 16)

/**
 * Bilder, die der Titel zeigt: Sie gehören zum Kern und sind schon beim ersten Start da. Kurz halten, der ganze Kern
 * darf höchstens 2 MB haben (tools/pages-check.mjs).
 */
const TITELBILDER: string[] = [
  'assets/orte/titel.webp',
  ...['stern', 'krone', 'ort_kampf'].map((name) => `assets/symbole/${name}.webp`),
]

/** Liegt in public/ für Etappe 2 bereit (Orte Wald und Bach), wird aber noch nicht veröffentlicht. */
const SPAETER = ['assets/musik/bach.m4a', 'assets/musik/wald.m4a']

export function raeumeAus(ordner: string): void {
  for (const pfad of SPAETER) rmSync(join(ordner, pfad), { force: true })
}

/** 0: Kern, sofort und vollständig. 1: Bilder und Übriges. 2: Musik, ganz zuletzt. */
export function rang(pfad: string): 0 | 1 | 2 {
  if (/\.(html|js|css|webmanifest|woff2)$/.test(pfad) || TITELBILDER.includes(pfad)) return 0
  return pfad.startsWith('assets/musik/') ? 2 : 1
}

export function schreibeServiceWorker(ordner: string, vorlage: string): void {
  const sw = readFileSync(vorlage, 'utf8')
  if (!STAND.test(sw)) throw new Error(`${vorlage}: Zeile «const STAND = …» fehlt`)
  const pfade = readdirSync(ordner, { recursive: true, withFileTypes: true })
    .filter((d) => d.isFile() && d.name !== '.DS_Store')
    .map((d) => relative(ordner, join(d.parentPath, d.name)).split(sep).join('/'))
    .filter((pfad) => pfad !== 'sw.js')
    .sort()
  const [kern, bilder, musik] = [0, 1, 2].map((r) =>
    pfade.filter((p) => rang(p) === r).map((p) => [p, hash(readFileSync(join(ordner, p)))]),
  )
  const listen = { kern, rest: [...bilder!, ...musik!] }
  const stand = { version: hash(sw + JSON.stringify(listen)), ...listen }
  writeFileSync(
    join(ordner, 'sw.js'),
    sw.replace(STAND, () => `const STAND = ${JSON.stringify(stand)}`),
  )
}

export function offline(): Plugin {
  let config: ResolvedConfig
  return {
    name: 'blechbeisser-offline',
    apply: 'build',
    configResolved(c) {
      config = c
    },
    closeBundle() {
      const ordner = resolve(config.root, config.build.outDir)
      // Nach einem gescheiterten Build gibt es nichts einzutragen.
      if (!existsSync(join(ordner, 'index.html'))) return
      raeumeAus(ordner)
      schreibeServiceWorker(ordner, join(config.publicDir, 'sw.js'))
    },
  }
}
