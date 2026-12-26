// Die einfache und die umsichtige Spielerin: feste Messlatten ohne Suche.
import { describe, expect, it } from 'vitest'
import { PAKETE } from '../../src/daten/index.ts'
import { spieleZuEnde, zuEnde } from '../../src/sim/bots/spiele.ts'
import { spielerin } from '../../src/sim/bots/spielerin.ts'
import { zufallsbot } from '../../src/sim/bots/zufallsbot.ts'
import { neuerLauf } from '../../src/sim/lauf.ts'
import { anders } from './hilfe-bots.ts'
import { type Aufbau, probe } from './hilfe-kampf.ts'
import { frist } from '../../tools/grenzen.ts'

const alleFrei = PAKETE.flatMap((p) => [...p.karten, ...p.relikte])
const neu = (seed: string, stufe = 0, frei: string[] = []) => neuerLauf({ seed, held: 'ronja', stufe, frei })
/** Was sie als Nächstes tut: Karte und Ziel (Stelle der Maschine) oder die Art des Befehls */
function wahl(art: 'einfach' | 'umsichtig', o: Aufbau, kraefte: number[] = []) {
  const p = probe(o)
  kraefte.forEach((n, i) => (p.g[i]!.kraft = n))
  const b = spielerin(art).waehle(p.l)
  if (b.art !== 'spiele') return b.art
  const id = p.k.hand.find((c) => c.nr === b.nr)!.id
  return b.ziel === undefined ? id : `${id} auf ${p.g.findIndex((g) => g.nr === b.ziel)}`
}

describe('Einfache Spielerin', () => {
  it('deckt sich, wenn 4 oder mehr durchkämen, und greift sonst an', () => {
    const hand = ['schnapper', 'ducken']
    expect(wahl('einfach', { gegner: ['hammer'], hand })).toBe('ducken')
    expect(wahl('einfach', { gegner: ['hammer'], hand, schutz: 7 })).toBe('schnapper auf 0')
  })
  it('zählt als Schutz nur, was jetzt wirklich schützt', () => {
    const o = { gegner: ['hammer'], hand: ['rempler', 'schuetteln'] }
    expect(wahl('einfach', { ...o, schwung: 2 })).toBe('rempler auf 0')
    expect(wahl('einfach', { ...o, schwung: 5 })).toBe('schuetteln')
  })
  it('spielt Kostenloses zuerst, Pirouetten erst in Fahrt und beendet sonst den Zug', () => {
    expect(wahl('einfach', { hand: ['schnapper', 'anlauf'] })).toBe('anlauf')
    expect(wahl('einfach', { hand: ['schnapper', 'pirouette'], schwung: 5 })).toBe('pirouette')
    expect(wahl('einfach', { hand: ['schnapper', 'pirouette'], schwung: 2 })).toBe('schnapper auf 0')
    expect(wahl('einfach', { hand: ['pirouette'], schwung: 1 })).toBe('zugEnde')
  })
  it('beisst die Maschine, der am wenigsten fehlt', () => {
    expect(wahl('einfach', { gegner: ['puppe', 'puppe'], hand: ['schnapper'] }, [50, 40])).toBe(
      'schnapper auf 1',
    )
  })
})

describe('Umsichtige Spielerin', () => {
  it('schaltet zuerst aus, was eine Karte schafft', () => {
    const o = { gegner: ['hammer', 'hammer'], hand: ['ducken', 'schnapper'] }
    expect(wahl('einfach', o, [50, 5])).toBe('ducken')
    expect(wahl('umsichtig', o, [50, 5])).toBe('schnapper auf 1')
  })
  it('isst ein Leckerli schon bei halber Kraft', () => {
    const o = { gegner: ['hammer'], hand: ['ducken'], leckerli: ['stock'], kraft: 33 }
    expect(wahl('einfach', o)).toBe('ducken')
    expect(wahl('umsichtig', o)).toBe('leckerli')
  })
})

it(
  'beide kennen nur, was man sieht: Anderer Stapel und anderer Zufall ändern keinen Entscheid',
  { timeout: frist(60_000) },
  () => {
    let imKampf = 0
    let unterwegs = 0
    for (let i = 0; i < 8; i++) {
      const art = i % 2 ? 'einfach' : 'umsichtig'
      spieleZuEnde(neu(`SICHT${i}`, i % 6, i % 4 > 1 ? alleFrei : []), spielerin(art, `${i}`), {
        sieh(l, wahl) {
          for (let v = 0; v < 2; v++)
            expect(spielerin(art, `${i}`).waehle(anders(l, v)), `Lauf ${i}, ${l.phase}`).toEqual(wahl)
          if (l.kampf) imKampf++
          else unterwegs++
        },
      })
    }
    expect(imKampf).toBeGreaterThan(300)
    expect(unterwegs).toBeGreaterThan(100)
  },
)

it(
  'beide spielen auf jeder Stufe zu Ende, gleich bei gleichem Seed und weiter als der Zufall',
  { timeout: frist(60_000) },
  () => {
    const reihen = { einfach: 0, umsichtig: 0, zufall: 0 }
    for (let i = 0; i < 30; i++) {
      const l = neu(`LATTE${i}`, i % 6, i % 2 ? alleFrei : [])
      for (const art of ['einfach', 'umsichtig'] as const) {
        const { lauf } = spieleZuEnde(l, spielerin(art, `${i}`))
        expect(zuEnde(lauf)).toBe(true)
        if (i < 3) expect(spieleZuEnde(l, spielerin(art, `${i}`)).lauf).toEqual(lauf)
        reihen[art] += lauf.zaehler.reihen
      }
      reihen.zufall += spieleZuEnde(l, zufallsbot(`${i}`)).lauf.zaehler.reihen
    }
    expect(Math.min(reihen.einfach, reihen.umsichtig)).toBeGreaterThan(reihen.zufall)
  },
)
