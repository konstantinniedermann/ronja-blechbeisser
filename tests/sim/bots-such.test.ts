// Suchbot: spielt ordentlich, kennt aber nur, was auf dem Bildschirm steht.
import { describe, expect, it } from 'vitest'
import { karte, KARTEN, PAKETE } from '../../src/daten/index.ts'
import { spieleZuEnde } from '../../src/sim/bots/spiele.ts'
import { suchbot } from '../../src/sim/bots/suchbot.ts'
import { type Neigung, SPIELWEISEN, spielweise } from '../../src/sim/bots/wert.ts'
import { suche, verdecke } from '../../src/sim/bots/zugsuche.ts'
import { zufallsbot } from '../../src/sim/bots/zufallsbot.ts'
import { starteKampf } from '../../src/sim/kampf.ts'
import { neuerLauf } from '../../src/sim/lauf.ts'
import type { Kampf, Lauf } from '../../src/sim/typen.ts'
import { mische, stroeme } from '../../src/sim/zufall.ts'

const alleFrei = PAKETE.flatMap((p) => [...p.karten, ...p.relikte])
const neu = (seed: string, stufe = 0, frei: string[] = []) => neuerLauf({ seed, held: 'ronja', stufe, frei })

/** Sieht genau gleich aus, aber der Nachziehstapel liegt anders und jeder künftige Wurf fällt anders. */
function anders(l: Lauf, n: number): Lauf {
  const w = { zufall: stroeme(`ANDERS${n}`) }
  const kampf = l.kampf && { ...l.kampf, zug: mische(w, 'kampf', l.kampf.zug) }
  return { ...l, seed: `ANDERS${n}`, zufall: w.zufall, kampf }
}

function kampf(hand: string[], mehr: Partial<Kampf> = {}, gruppe = 'eineWaschmaschine'): Lauf {
  const l = neu('KAMPF')
  // Dazu ein übliches Deck: Der Bot schätzt daran ab, wie oft er dreht und wie fest er zubeisst.
  l.deck = [...hand, ...l.deck.map((c) => c.id)].map((id, i) => ({ nr: i + 1, id, plus: false }))
  l.naechsteNr = 100
  starteKampf(l, gruppe, [])
  l.kampf = { ...l.kampf!, hand: l.deck.slice(0, hand.length), zug: [], schutz: 0, zustaende: {}, ...mehr }
  return l
}
const gespielt = (l: Lauf) =>
  suche(l).befehle.map((b) => (b.art === 'spiele' ? l.deck.find((c) => c.nr === b.nr)!.id : b.art))

describe('kennt nur, was der Spieler sieht', () => {
  it('andere Reihenfolge im Stapel und anderer Zufall ändern keinen Entscheid', () => {
    let imKampf = 0
    let unterwegs = 0
    let mitZiehen = 0
    for (let i = 0; i < 8; i++) {
      const neigung = (['frei', ...SPIELWEISEN] as Neigung[])[i % 4]!
      let n = 0
      spieleZuEnde(neu(`SICHT${i}`, i % 6, i % 2 ? alleFrei : []), suchbot(neigung, `${i}`), {
        sieh(l, _b, _nachher, ereignisse) {
          if (ereignisse.some((e) => e.art === 'gezogen') && l.kampf) mitZiehen++
          if (++n % 3 !== 0) return
          // Frische Bots, damit kein alter Plan mitredet
          const wahl = suchbot(neigung, `${i}`).waehle(l)
          for (let v = 0; v < 2; v++)
            expect(suchbot(neigung, `${i}`).waehle(anders(l, v)), `Lauf ${i}, Schritt ${n}`).toEqual(wahl)
          if (l.kampf) imKampf++
          else unterwegs++
        },
      })
    }
    expect(imKampf).toBeGreaterThan(300)
    expect(unterwegs).toBeGreaterThan(100)
    expect(mitZiehen).toBeGreaterThan(200)
  }, 60_000)

  it('die verdeckte Kopie ist für gleich aussehende Läufe dieselbe und nennt keine Karte des Stapels', () => {
    const l = neu('VERDECKT')
    starteKampf(l, 'zweiToaster', [])
    expect(verdecke(l)).toEqual(verdecke(anders(l, 1)))
    expect(new Set(verdecke(l).kampf!.zug.map((c) => c.id))).toEqual(new Set(['schraube']))
    expect(verdecke(l).kampf!.hand).toEqual(l.kampf!.hand)
  })

  it('der Plan endet, sobald etwas Neues aufgedeckt wird', () => {
    const l = kampf(['schwanzjagd'], { zug: [{ nr: 50, id: 'schnapper', plus: false }] })
    const { befehle } = suche(l)
    expect(befehle.map((b) => b.art)).toEqual(['spiele'])
  })
})

describe('spielt ordentlich', () => {
  it('beendet den Kampf, wenn es geht, statt weiter zu sammeln', () => {
    const l = kampf(['kuschelkoenigin', 'ducken', 'schnapper'])
    l.kampf!.gegner[0]!.kraft = 6
    expect(gespielt(l)[0]).toBe('schnapper')
  })
  it('schützt sich vor einem Schlag, der es sonst beendet', () => {
    const l = kampf(['schnapper', 'schnapper', 'schnapper', 'ducken'])
    // 3× 5 Schaden: Ohne Ducken ist Schluss, mit bleiben 2 Kraft.
    l.kraft = 12
    expect(gespielt(l)).toContain('ducken')
  })
  it('dreht bei vollem Schwung zuerst, ohne Schwung nicht', () => {
    const hand = ['pirouette', 'schnapper', 'schnapper', 'schnapper']
    expect(gespielt(kampf(hand, { schwung: 10 }, 'bossSchnitter'))[0]).toBe('pirouette')
    expect(gespielt(kampf(hand, { schwung: 0 }, 'bossSchnitter'))[0]).toBe('schnapper')
  })
  it('lehnt schwache Karten ab und nimmt gute', () => {
    const l = neu('LOHN')
    const posten = (id: string) => ({
      posten: [{ art: 'karte' as const, wahl: [{ id, plus: false }] }],
      boss: false,
    })
    const bei = (id: string) => suchbot().waehle({ ...l, phase: 'lohn', lohn: posten(id) })
    expect(bei('ducken')).toEqual({ art: 'weiter' })
    expect(bei('letzteRunde')).toEqual({ art: 'nimm', was: '0:0' })
  })
  it('schläft mit wenig Kraft und übt mit viel', () => {
    const l: Lauf = { ...neu('RAST'), phase: 'rast', rast: { getan: false } }
    expect(suchbot().waehle({ ...l, kraft: 20 })).toEqual({ art: 'rast', tat: 'schlafen' })
    expect(suchbot().waehle(l)).toEqual({ art: 'rast', tat: 'ueben' })
  })
  it('kommt weiter als der Zufall, auf jeder Stufe und ohne Fehler', () => {
    let such = 0
    let zufall = 0
    for (let i = 0; i < 30; i++) {
      const l = neu(`WEIT${i}`, i % 6, i % 2 ? alleFrei : [])
      such += spieleZuEnde(l, suchbot('frei', `${i}`)).lauf.zaehler.reihen
      zufall += spieleZuEnde(l, zufallsbot(`${i}`)).lauf.zaehler.reihen
    }
    expect(such).toBeGreaterThan(1.5 * zufall)
  }, 300_000)
})

describe('Neigung', () => {
  it('jede Spielweise hat eigene Karten, und die Neigung erzwingt sie', () => {
    const anteil = (neigung: Neigung, weise: string) => {
      let n = 0
      for (let i = 0; i < 12; i++) {
        const { lauf } = spieleZuEnde(neu(`NEIGUNG${i}`, 0, alleFrei), suchbot(neigung, `${i}`))
        n += lauf.deck.filter(
          (c) => karte(c.id).selten !== 'start' && spielweise(karte(c.id)) === weise,
        ).length
      }
      return n
    }
    for (const w of SPIELWEISEN) {
      expect(Object.values(KARTEN).filter((k) => spielweise(k) === w).length).toBeGreaterThanOrEqual(4)
      const andere = SPIELWEISEN.filter((x) => x !== w).map((x) => anteil(x, w))
      // Gute Karten nehmen auch die anderen: Gemessen ist Wirbel mit gut 1.4 am knappsten.
      expect(anteil(w, w), w).toBeGreaterThan(1.25 * Math.max(...andere))
    }
  }, 600_000)
  it('gleicher Seed, gleicher Lauf', () => {
    const spiele = () => spieleZuEnde(neu('GLEICH'), suchbot('ruf', 'G')).lauf
    expect(spiele()).toEqual(spiele())
  })
})
