// Spielstände, die das veröffentlichte Spiel der Etappe 1 selbst geschrieben hat (Tag etappe-1, Inhalt des Speichers).
// Sie laden unverändert und lassen sich bis zum Ende spielen.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { zufallsbot } from '../../src/sim/bots/zufallsbot.ts'
import { erlaubt, tu } from '../../src/sim/lauf.ts'
import type { Lauf } from '../../src/sim/typen.ts'
import { heldStand, hoechsteStufe, offenePakete } from '../../src/ui/fortschritt.ts'
import { erstelleSpeicher, SCHLUESSEL, type Ablage } from '../../src/ui/speicher.ts'
import { frist } from '../../tools/grenzen.ts'

const lies = (name: string) =>
  JSON.parse(readFileSync(join(import.meta.dirname, `../fixtures/etappe-1/${name}.json`), 'utf8')) as Record<
    string,
    unknown
  >
function speicher(name: string) {
  const daten = new Map(Object.entries(lies(name)).map(([k, w]) => [k, JSON.stringify(w)]))
  const ablage: Ablage = {
    getItem: (k) => daten.get(k) ?? null,
    setItem: (k, w) => void daten.set(k, w),
  }
  return { s: erstelleSpeicher({ ablage: () => ablage, fenster: new EventTarget() }), daten }
}

describe('Läufe', () => {
  for (const [name, da] of Object.entries({
    weg: (l) => l.phase === 'weg' && l.reihe >= 3,
    wahl: (l) => l.kampf?.wahl != null && l.kampf.rest.length > 0,
    lohn: (l) => l.phase === 'lohn' && l.lohn !== null,
  } satisfies Record<string, (l: Lauf) => boolean>))
    it(`${name}: lädt und geht bis zum Ende`, { timeout: frist(30_000) }, () => {
      const { s } = speicher(name)
      const geladen = s.ladeLauf()
      expect(geladen).toEqual({ lauf: (lies(name)[SCHLUESSEL.lauf] as { lauf: Lauf }).lauf })
      let { lauf: l } = geladen as { lauf: Lauf }
      expect(da(l)).toBe(true)
      const bot = zufallsbot(name, 0.95)
      while (erlaubt(l).length > 0) {
        const neu = tu(l, bot.waehle(l)).lauf
        expect(neu).not.toBe(l)
        l = neu
        expect(s.speichereLauf(l)).toBe('gut')
        expect(s.ladeLauf()).toEqual({ lauf: l })
      }
      expect(['sieg', 'niederlage']).toContain(l.phase)
      expect(s.beendeLauf(l, 1_800_000_000_000)?.fortschritt.helden.ronja?.laeufe).toBe(1)
    })
})

it('Fortschritt mit Siegen: Siege, Stufen und Pakete bleiben, die neuen Hunde beginnen bei null', () => {
  const { s, daten } = speicher('fortschritt')
  const f = s.fortschritt()
  expect(s.hinweis()).toBeNull()
  expect(heldStand(f, 'ronja')).toMatchObject({ laeufe: 6, siege: 5, gewonnen: 3 })
  expect(hoechsteStufe(f, 'ronja')).toBe(4)
  expect(offenePakete(f)).toHaveLength(5)
  expect(f.letzte).toHaveLength(6)
  expect(heldStand(f, 'gaius')).toMatchObject({ laeufe: 0, siege: 0 })
  // Schreiben verliert nichts.
  const vorher = JSON.parse(daten.get(SCHLUESSEL.fortschritt)!) as Record<string, unknown>
  s.aendereFortschritt((alt) => ({ ...alt }))
  expect(JSON.parse(daten.get(SCHLUESSEL.fortschritt)!)).toMatchObject(vorher)
})
