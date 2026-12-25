// Aufgeben: Niederlage mit eigenem Vermerk, durch Speicher und letzte Läufe hindurch.
import { expect, it } from 'vitest'
import { AUFGEGEBEN, erlaubt, gibAuf, neuerLauf, tu } from '../../src/sim/lauf.ts'
import { punkte } from '../../src/sim/punkte.ts'
import { beendeLauf, leererFortschritt, liesFortschritt, zeigbareLaeufe } from '../../src/ui/fortschritt.ts'
import { pruefeLauf } from '../../src/ui/laufpruefung.ts'
import { erstelleSpeicher } from '../../src/ui/speicher.ts'

const start = () => neuerLauf({ seed: 'AUFGABE', held: 'ronja', stufe: 0, frei: [] })
const imKampf = () => {
  const l = start()
  return tu(l, erlaubt(l)[0]!).lauf
}

it('beendet den Lauf auf dem Weg und mitten im Kampf, ohne das Original zu ändern', () => {
  for (const l of [start(), imKampf()]) {
    const vorher = structuredClone(l)
    const ende = gibAuf(l)
    expect(l).toEqual(vorher)
    expect(ende).toMatchObject({ phase: 'niederlage', ende: AUFGEGEBEN, kampf: null, wahl: null })
    expect(erlaubt(ende)).toEqual([])
    expect(punkte(ende)).toBe(punkte(l))
    expect(ende.deck).toEqual(l.deck)
  }
})

it('ein beendeter Lauf bleibt, wie er ist', () => {
  for (const phase of ['sieg', 'niederlage'] as const) {
    const l = { ...start(), phase }
    expect(gibAuf(l)).toBe(l)
  }
})

it('Prüfung und Speicher nehmen den Vermerk an, die letzten Läufe zeigen ihn', () => {
  const ende = gibAuf(imKampf())
  expect(pruefeLauf(JSON.parse(JSON.stringify(ende)))).toBeNull()

  const daten = new Map<string, string>()
  const ablage = {
    getItem: (k: string) => daten.get(k) ?? null,
    setItem: (k: string, wert: string) => void daten.set(k, wert),
  }
  const neu = () => erstelleSpeicher({ ablage: () => ablage, fenster: new EventTarget() })
  const s = neu()
  const { lauf } = s.beginneLauf(ende)
  expect(s.beendeLauf(lauf, 1)).toMatchObject({ gezaehlt: true, punkte: punkte(ende) })
  expect(punkte(ende)).toBeGreaterThan(0)
  expect(neu().ladeLauf()).toEqual({ lauf })
  expect(zeigbareLaeufe(neu().fortschritt())[0]).toMatchObject({ sieg: false, ende: AUFGEGEBEN })

  const f = beendeLauf(leererFortschritt(), ende, 1).fortschritt
  expect(liesFortschritt(JSON.parse(JSON.stringify(f)))).toMatchObject({ gerettet: false })
})
