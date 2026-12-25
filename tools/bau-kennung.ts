// Kennung der Fassung, in der ein Zwischenstand entstanden ist: Hash über alles, was den Laufzustand und seine
// Bedeutung bestimmt. Die Bots gehören nicht dazu.
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

const QUELLEN = ['src/sim', 'src/daten']
const OHNE = 'src/sim/bots/'

export function bauKennung(wurzel: string): string {
  const inhalt = QUELLEN.map((q) => join(wurzel, q))
    .filter((ordner) => existsSync(ordner))
    .flatMap((ordner) => readdirSync(ordner, { recursive: true, withFileTypes: true }))
    .filter((d) => d.isFile() && d.name !== '.DS_Store')
    .map((d) => join(d.parentPath, d.name))
    .map((d) => [relative(wurzel, d).split(sep).join('/'), readFileSync(d, 'utf8')] as const)
    .filter(([pfad]) => !pfad.startsWith(OHNE))
    .sort(([a], [b]) => (a < b ? -1 : 1))
  return createHash('sha256').update(JSON.stringify(inhalt)).digest('hex').slice(0, 16)
}
