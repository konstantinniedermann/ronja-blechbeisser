// Je Hund eine Lage, in der die richtige Karte feststeht: Der Suchbot muss die Mechanik kennen, um sie zu finden.
import { describe, expect, it } from 'vitest'
import { HELDEN, KARTEN, PAKETE } from '../../src/daten/index.ts'
import { spieleZuEnde, zuEnde } from '../../src/sim/bots/spiele.ts'
import { spielerin } from '../../src/sim/bots/spielerin.ts'
import { suchbot } from '../../src/sim/bots/suchbot.ts'
import { deckbild, grundwert } from '../../src/sim/bots/wert.ts'
import { suche } from '../../src/sim/bots/zugsuche.ts'
import { starteKampf } from '../../src/sim/kampf.ts'
import { neuerLauf } from '../../src/sim/lauf.ts'
import type { HeldId, Kampf, Karte, Lauf } from '../../src/sim/typen.ts'

const HUNDE = Object.keys(HELDEN).filter((h) => h !== 'ronja') as HeldId[]
const neu = (held: HeldId, seed = 'PROBE', frei: string[] = []) => neuerLauf({ seed, held, stufe: 0, frei })
const karten = (ids: string[], ab: number): Karte[] => ids.map((id, i) => ({ nr: ab + i, id, plus: false }))

/** Mitten im Kampf mit dem Startdeck und dieser Hand */
function lage(held: HeldId, hand: string[], mehr: Partial<Kampf> = {}, gruppe = 'bossSchnitter'): Lauf {
  const l = neu(held)
  starteKampf(l, gruppe, [])
  l.kampf = { ...l.kampf!, hand: karten(hand, 100), zug: [], schutz: 0, zustaende: {}, ...mehr }
  l.deck = [...l.deck, ...karten(hand, 100)]
  return l
}
/** Alle Karten des Plans der Reihe nach */
const plan = (l: Lauf) =>
  suche(l).befehle.map((b) => (b.art === 'spiele' ? l.kampf!.hand.find((c) => c.nr === b.nr)!.id : b.art))

describe('Suchbot kennt die Mechanik', () => {
  it('Gaius rempelt mit viel Schutz und ohne Gefahr, statt den Stoss zu verschenken', () => {
    const l = lage('gaius', ['kopfVoran', 'alterKnochen'], { schutz: 40, puste: 2 })
    expect(plan(l)[0]).toBe('kopfVoran')
  })
  it('Gaius baut Schutz auf, auch wenn gerade nichts kommt', () => {
    const l = lage('gaius', ['hinsetzen'], { puste: 1 })
    l.kampf!.gegner[0]!.zustaende.eingefroren = 1
    expect(plan(l)[0]).toBe('hinsetzen')
  })
  it('Hera wirft zuerst und holt dann alles zurück', () => {
    const l = lage('hera', ['bring', 'medizinball'], { puste: 3 })
    l.kampf!.baelle = karten(['gelberBall', 'gelberBall'], 200).map((k) => ({ karte: k, ziel: ziel(l) }))
    const p = plan(l)
    expect(p.indexOf('medizinball')).toBeGreaterThanOrEqual(0)
    expect(p.indexOf('medizinball')).toBeLessThan(p.indexOf('bring'))
  })
  it('Hera ruft nicht, wenn nichts liegt', () => {
    expect(plan(lage('hera', ['bring', 'wegducken'], { puste: 1 }, 'eineWaschmaschine'))[0]).toBe('wegducken')
  })
  it('Yuki macht zuerst nass und schliesst dann kurz', () => {
    const l = lage('yuki', ['funkenschlag', 'pfuetze'], { puste: 1 })
    expect(plan(l).slice(0, 2)).toEqual(['pfuetze', 'funkenschlag'])
  })
  it('Yuki spart Nass für später, statt es liegen zu lassen', () => {
    const l = lage('yuki', ['pfuetze'], { puste: 0 })
    expect(plan(l)[0]).toBe('pfuetze')
  })
  it('Ivy friert die Maschine vor dem Schlag ein', () => {
    const l = lage('ivy', ['alterKnochen', 'eishauch'], { puste: 1 })
    const schnitter = l.kampf!.gegner[0]!
    schnitter.zustaende.frost = 3
    schnitter.absicht = { zug: 'sprint' }
    schnitter.stelle = 2
    expect(plan(l)[0]).toBe('eishauch')
  })
  it('Ava legt ihr Echo auf die starke Karte', () => {
    const l = lage('ava', ['vorsingen', 'klaeffen', 'alterKnochen'], { puste: 1 })
    const p = plan(l)
    expect(p.indexOf('alterKnochen') - p.indexOf('vorsingen')).toBe(1)
  })
  it('Tschiggi vergräbt die Karte, für die keine Puste mehr da ist, und zwar die beste', () => {
    const l = lage('tschiggi', ['einbuddeln', 'dinoknochen', 'schraube'], { puste: 0 })
    expect(plan(l)[0]).toBe('einbuddeln')
    const wahl = { aus: 'hand' as const, nrn: [101, 102], anzahl: 1, tat: 'vergraben' as const }
    l.kampf!.hand.shift()
    l.kampf!.wahl = wahl
    expect(suche(l).befehle[0]).toEqual({ art: 'waehle', nrn: [101] })
  })
})
const ziel = (l: Lauf) => l.kampf!.gegner[0]!.nr

describe('Kartenwert aus Bausteinen', () => {
  // Darunter nimmt der Bot eine Karte nie. Ein ganzer Zweig mit solchen Werten hiesse: Der Baustein fehlt.
  it.each(HUNDE)('%s: Die meisten eigenen Karten sind im passenden Deck etwas wert', (held) => {
    const l = neu(held)
    const eigene = Object.values(KARTEN).filter((k) => k.held === held && k.selten !== 'start')
    l.deck.push(...karten(eigene.map((k) => k.id).slice(0, 10), 50))
    const bild = deckbild(l)
    const werte = eigene.map((k) => grundwert(k.id, false, bild))
    expect(werte.filter((w) => w > 1.5).length).toBeGreaterThan(0.6 * werte.length)
    for (const w of werte) expect(Number.isFinite(w)).toBe(true)
  })
  it('zählt von zwei Zweigen einer Karte nie beide', () => {
    // Je Runde drei Karten zu 1 Puste: Schaden im Deckbild ist dreimal der einer Karte.
    const jeKarte = (held: HeldId, id: string) => {
      const l = neu(held)
      l.relikte = []
      l.deck = karten(Array<string>(10).fill(id), 1)
      return deckbild(l).schaden / 3
    }
    // 13 als erste Karte, sonst 6
    expect(jeKarte('ronja', 'ersterSein')).toBeGreaterThan(6)
    expect(jeKarte('ronja', 'ersterSein')).toBeLessThan(13)
    expect(jeKarte('ivy', 'eispickel')).toBeGreaterThan(6.9)
    expect(jeKarte('ivy', 'eispickel')).toBeLessThan(16)
    for (const id of ['abklopfen', 'schlittern']) expect(jeKarte('ivy', id), id).toBeLessThan(10)
  })
  it('Kurzschluss ist ohne Nass nichts wert, mit Nass viel', () => {
    const trocken = neu('yuki')
    trocken.deck = karten(Array<string>(10).fill('alterKnochen'), 1)
    expect(grundwert('volleLadung', false, deckbild(trocken))).toBeLessThan(0)
    expect(grundwert('volleLadung', false, deckbild(neu('yuki')))).toBeGreaterThan(8)
  })
})

describe('Ganze Läufe', () => {
  const alleFrei = PAKETE.flatMap((p) => [...p.karten, ...p.relikte])
  it.each(HUNDE)(
    '%s: Suchbot und Spielerin kommen ohne Fehler zu Ende',
    (held) => {
      for (let i = 0; i < 2; i++)
        for (const bot of [suchbot('frei', `${i}`), spielerin('umsichtig', `${i}`)])
          expect(zuEnde(spieleZuEnde(neu(held, `ENDE${i}`, alleFrei), bot).lauf)).toBe(true)
    },
    120_000,
  )
  it('hört nicht auf, wenn der Maschine nur noch ein Frost zum Einfrieren fehlt', () => {
    const l = lage('ivy', ['schneeball', 'kalteSchnauze'], { runde: 40 }, 'hartWaschtag')
    for (const g of l.kampf!.gegner) {
      g.zustaende.frost = 8
      g.schwelle = 9
    }
    expect(plan(l)[0]).not.toBe('zugEnde')
  })
})
