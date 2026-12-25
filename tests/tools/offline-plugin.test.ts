import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { raeumeAus, schreibeServiceWorker } from '../../tools/offline-plugin.ts'

let ordner: string
const lege = (pfad: string, inhalt = pfad) => {
  mkdirSync(dirname(join(ordner, pfad)), { recursive: true })
  writeFileSync(join(ordner, pfad), inhalt)
}
interface Stand {
  version: string
  kern: [string, string][]
  rest: [string, string][]
}
const stand = (): Stand => {
  schreibeServiceWorker(ordner, 'public/sw.js')
  return JSON.parse(/^const STAND = (.*)$/m.exec(readFileSync(join(ordner, 'sw.js'), 'utf8'))![1]!) as Stand
}
const pfade = (liste: [string, string][]) => liste.map(([p]) => p)
beforeEach(() => {
  ordner = mkdtempSync(join(tmpdir(), 'offline-'))
})
afterEach(() => rmSync(ordner, { recursive: true, force: true }))

const KERN = ['assets/index-1.css', 'assets/index-1.js', 'index.html', 'manifest.webmanifest']
const BILDER = ['assets/figuren/toaster.webp', 'assets/orte/garten.webp', 'icons/icon-192.png']
const MUSIK = ['assets/musik/boss.m4a', 'assets/musik/menue.m4a']

describe('Offline-Paket', () => {
  it('Kern sofort, dann Bilder, zuletzt Musik', () => {
    for (const d of [...MUSIK, ...BILDER, ...KERN, 'assets/.DS_Store']) lege(d)
    const s = stand()
    expect(pfade(s.kern)).toEqual(KERN)
    expect(pfade(s.rest)).toEqual([...BILDER, ...MUSIK])
  })

  it('Version und Hash hängen nur vom Inhalt ab', () => {
    for (const d of [...KERN, ...BILDER]) lege(d)
    const a = stand()
    expect(stand()).toEqual(a)
    lege(BILDER[0]!, 'anders')
    const b = stand()
    expect(b.version).not.toBe(a.version)
    expect(b.kern).toEqual(a.kern)
    expect(b.rest.filter(([p, h], i) => a.rest[i]![0] !== p || a.rest[i]![1] !== h)).toHaveLength(1)
  })

  it('Stücke für Etappe 2 werden nicht ausgeliefert', () => {
    for (const d of [...KERN, ...MUSIK, 'assets/musik/bach.m4a', 'assets/musik/wald.m4a']) lege(d)
    raeumeAus(ordner)
    expect(pfade(stand().rest)).toEqual(MUSIK)
  })
})
