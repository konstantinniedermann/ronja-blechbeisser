// Ganze Läufe mit den echten Inhalten, vom Start bis Sieg oder Niederlage
import { expect, it } from 'vitest'
import { GRUPPEN, KARTEN, MASCHINEN, PAKETE, SPUREN } from '../../src/daten/index.ts'
import { absichttext, alsText, kartentext, kurzzahl } from '../../src/daten/kartentext.ts'
import { angebot } from '../../src/sim/begegnung.ts'
import { starteKampf } from '../../src/sim/kampf.ts'
import { erlaubt, neuerLauf, tu } from '../../src/sim/lauf.ts'
import { type MitZufall, stroeme, waehleAus } from '../../src/sim/zufall.ts'
import type { Befehl, Lauf } from '../../src/sim/typen.ts'
import { baueWeg } from '../../src/sim/weg.ts'
import { pruefeLauf } from '../../src/ui/laufpruefung.ts'

const alleFrei = PAKETE.flatMap((p) => [...p.karten, ...p.relikte])

/** Zufällig, aber wer noch etwas spielen kann, beendet den Zug nicht und wirft nichts weg. */
function zufallsbefehl(l: Lauf, w: MitZufall): Befehl {
  const alle = erlaubt(l)
  const besser = alle.filter((b) => b.art !== 'zugEnde' && b.art !== 'leckerliWeg')
  return waehleAus(w, 'weg', besser.length > 0 ? besser : alle)
}

it('300 Zufallsläufe ohne Fehler, mit allen Gruppen, Maschinen und Spuren', () => {
  const w = { zufall: stroeme('INHALT') }
  const gesehen = { gruppen: new Set<string>(), maschinen: new Set<string>(), spuren: new Set<string>() }
  const enden = { sieg: 0, niederlage: 0 }
  for (let i = 0; i < 300; i++) {
    let l = neuerLauf({ seed: `Z${i}`, held: 'ronja', stufe: i % 11, frei: i % 2 ? alleFrei : [] })
    // Jeder dritte Lauf ist zäh genug für alle drei Akte: Zufall allein kommt selten so weit.
    if (i % 3 === 0) l = { ...l, kraft: 20_000, maxKraft: 20_000 }
    // Die neuen Gebiete sind bei der Hälfte offen.
    if (i % 6 < 3) {
      l.gebiete = ['wald', 'bach', 'pass']
      l.weg = baueWeg(l)
    }
    let schritte = 0
    while (l.phase !== 'sieg' && l.phase !== 'niederlage') {
      if (++schritte > 20_000) throw new Error(`Lauf ${i} endet nicht: ${l.kampf?.gruppe ?? l.phase}`)
      if (l.kampf) {
        gesehen.gruppen.add(l.kampf.gruppe)
        for (const g of l.kampf.gegner) {
          gesehen.maschinen.add(g.id)
          if (g.kraft > 0) expect(alsText(absichttext(l, g.nr))).toMatch(/^.+: .+\.$/)
        }
        for (const c of l.kampf.hand) {
          expect(kartentext(c, c.plus, l).map(alsText).join(' ')).not.toMatch(/NaN|undefined|⟦|-\d/)
          kurzzahl(c, c.plus, l)
        }
      }
      if (l.spur) gesehen.spuren.add(l.spur.id)
      const neu = tu(l, zufallsbefehl(l, w)).lauf
      if (neu === l) throw new Error(`Lauf ${i}: erlaubter Befehl ging nicht`)
      l = neu
    }
    enden[l.phase]++
    if (l.phase === 'niederlage') expect(MASCHINEN).toHaveProperty(l.ende ?? '?')
  }
  expect(enden.sieg).toBeGreaterThan(50)
  expect(enden.niederlage).toBeGreaterThan(50)
  expect([...gesehen.gruppen].sort()).toEqual(Object.keys(GRUPPEN).sort())
  expect([...gesehen.maschinen].sort()).toEqual(Object.keys(MASCHINEN).sort())
  expect([...gesehen.spuren].sort()).toEqual(Object.keys(SPUREN).sort())
  // Allein dauert das rund eine Minute, auf einem ausgelasteten Rechner viel länger.
}, 600_000)

it('der erste Kampf gelingt auch, wer Karten nur zufällig spielt', () => {
  const w = { zufall: stroeme('ERSTER') }
  const moeglich = [undefined, 'wald'].flatMap((gebiet) =>
    angebot({ akt: 1, reihe: 1, ...(gebiet ? { gebiet } : {}) }, 'normal').flatMap(({ id, fassungen }) =>
      fassungen.map(({ attribute }) => ({ id, attribute, name: `${id} ${JSON.stringify(attribute)}` })),
    ),
  )
  for (const g of moeglich) {
    const verloren: number[] = []
    for (let i = 0; i < 100; i++) {
      let l = neuerLauf({ seed: `E${i}`, held: 'ronja', stufe: 0, frei: [] })
      starteKampf(l, g.id, [], g.attribute)
      while (l.phase === 'kampf') l = tu(l, zufallsbefehl(l, w)).lauf
      expect(l.phase, `${g.name} ${i}`).toBe('lohn')
      verloren.push(72 - l.kraft)
    }
    expect(verloren.reduce((a, b) => a + b, 0) / 100, g.name).toBeLessThan(25)
  }
})

it('Flüche im Startdeck: ab Stufe 5 einer, ab Stufe 9 zwei', () => {
  const flueche = (stufe: number) =>
    neuerLauf({ seed: 'F', held: 'ronja', stufe, frei: [] })
      .deck.filter((c) => KARTEN[c.id]!.art === 'fluch')
      .map((c) => c.id)
  expect([4, 5, 8, 9, 10].map(flueche)).toEqual([
    [],
    ['schlechtesGewissen'],
    ['schlechtesGewissen'],
    ['schlechtesGewissen', 'verfilzt'],
    ['schlechtesGewissen', 'verfilzt'],
  ])
  const { deck, naechsteNr } = neuerLauf({ seed: 'F', held: 'ronja', stufe: 9, frei: [] })
  expect(deck.map((c) => c.nr)).toEqual(deck.map((_, i) => i + 1))
  expect(naechsteNr).toBe(deck.length + 1)
})

it('Karten tragen verschiedene Namen', () => {
  const namen = Object.values(KARTEN).map((k) => k.name)
  expect(new Set(namen).size).toBe(namen.length)
})

it('ein Lauf mit einem anderen Hund, der die Wärmflasche schon hat, bleibt ladbar und spielbar', () => {
  const l = neuerLauf({ seed: 'WARM', held: 'gaius', stufe: 0, frei: [] })
  l.relikte.push({ id: 'waermflasche', stand: 0 })
  expect(pruefeLauf(l)).toBeNull()
  starteKampf(l, 'zweiToaster', [])
  const nachher = tu(l, { art: 'zugEnde' }).lauf
  expect(nachher).not.toBe(l)
  expect(pruefeLauf(nachher)).toBeNull()
})
