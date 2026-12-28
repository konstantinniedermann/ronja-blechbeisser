// Im Endlos entscheidet das Gebiet über Bilder, Text und Musik, nicht die Nummer des Akts.
import { expect, it } from 'vitest'
import { GEBIETE, GRUPPEN } from '../../src/daten/index.ts'
import { neuerLauf, tu, weiterHinauf } from '../../src/sim/lauf.ts'
import { gebietVon } from '../../src/sim/orte.ts'
import { aktNummer } from '../../src/sim/punkte.ts'
import type { Kampf, Lauf } from '../../src/sim/typen.ts'
import { waehleBegegnung } from '../../src/sim/begegnung.ts'
import { kampfort } from '../../src/ui/kampf/buehne.ts'
import { aktmusik, aktort, akttext } from '../../src/ui/schirme/schirm.ts'
import { ENDLOS } from '../../src/ui/texte.ts'
import { siege } from '../fixtures/orte.ts'

const SOLL = {
  garten: ['garten', 'obst', 'Der Garten', 'garten'],
  dorf: ['markt', 'gassen', 'Das Dorf', 'dorf'],
  werk: ['berg', 'hof', 'Das Werk', 'werk'],
  wald: ['wald', 'lichtung', 'Der Wald', 'wald'],
  bach: ['furt', 'muehle', 'Der Bach', 'bach'],
  pass: ['pass', 'pass', 'Der Pass', 'werk'],
}
const im = (l: Lauf, gruppe: string) =>
  kampfort({ ...l, kampf: { gruppe, art: GRUPPEN[gruppe]!.art } as Kampf })

it('Karte, Kampf, Boss, Name und Musik gehören in jedem Akt ab 4 zum gelosten Gebiet', () => {
  let l = neuerLauf({ seed: 'ENDLOS', held: 'ronja', stufe: 0, frei: [] })
  l.akt = 3
  siege(l, 'boss')
  l = weiterHinauf(l)
  const gesehen = new Set<string>()
  for (let akt = 4; akt < 44; akt++) {
    l = tu(l, { art: 'weiter' }).lauf
    expect(aktNummer(l)).toBe(akt)
    const id = gebietVon(l)
    gesehen.add(id)
    expect([aktort(l), im(l, l.weg.boss), akttext(l)?.name, aktmusik(l)], id).toEqual(
      SOLL[id as keyof typeof SOLL],
    )
    for (const art of ['normal', 'hart'] as const) {
      const g = waehleBegegnung(structuredClone(l), art).gruppe
      expect(im(l, g), g).toBe(GRUPPEN[g]!.ort ?? aktort(l))
    }
    siege(l, 'boss')
  }
  expect([...gesehen].sort()).toEqual(Object.keys(GEBIETE).sort())
})

it('jedes Gebiet hat im Endlos seinen eigenen Text, höchstens zwei Sätze', () => {
  expect(Object.keys(ENDLOS.akt).sort()).toEqual(Object.keys(GEBIETE).sort())
  expect(new Set(Object.values(ENDLOS.akt)).size).toBe(6)
  for (const text of Object.values(ENDLOS.akt))
    expect(text.split(/[.!?](?:\s|$)/).filter(Boolean).length).toBeLessThanOrEqual(2)
})
