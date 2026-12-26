// Kein Deck darf mit begrenzter Puste unbegrenzt viele Karten spielen.
import { describe, expect, it } from 'vitest'
import { KARTEN, karte, LECKERLI, RELIKTE, ZUSTAENDE } from '../../src/daten/index.ts'
import { befehlKampf, erlaubtKampf, kostenVon } from '../../src/sim/kampf.ts'
import type { Baustein, Haken, KarteDef, Karte } from '../../src/sim/typen.ts'
import { type Aufbau, probe } from '../sim/hilfe-kampf.ts'
import { frist } from '../../tools/grenzen.ts'

const echte = <T extends { id: string; name: string }>(tafel: Record<string, T>) =>
  Object.values(tafel).filter((d) => d.name !== d.id)
const flach = (tu: readonly Baustein[]): Baustein[] =>
  tu.flatMap((b) => [
    b,
    ...(b.t === 'entladen' ? flach(b.tu) : []),
    ...(b.t === 'wenn' ? [...flach(b.dann), ...flach(b.sonst ?? [])] : []),
  ])
const formen = echte(KARTEN).flatMap((k) => [k.id, `${k.id}+`])
const def = (name: string): KarteDef => karte(name.replace('+', ''), name.endsWith('+'))
const bringt = (tu: readonly Baustein[], was: (b: Baustein) => boolean) => flach(tu).some(was)
const bringtPuste = (b: Baustein) => b.t === 'puste' && (b.wert.n > 0 || b.wert.je !== undefined)
const bringtKarten = (b: Baustein) =>
  b.t === 'ziehen' || (b.t === 'waehlen' && b.tat === 'aufDieHand') || (b.t === 'karte' && b.nach === 'hand')

describe('Bauregeln', () => {
  it('was Karten bringt und wiederkommt, kostet Puste, auch mit Megafon', () => {
    for (const name of formen) {
      const d = def(name)
      if (d.verbraucht || d.kosten === null || !bringt(d.tu, bringtKarten)) continue
      expect(d.kosten - (d.ruf ? 1 : 0), name).toBeGreaterThan(0)
    }
  })

  it('was Puste bringt oder Karten verbilligt, kommt nicht wieder', () => {
    for (const name of formen) {
      const d = def(name)
      if (bringt(d.tu, bringtPuste) || bringt(d.tu, (b) => b.t === 'waehlen' && !!b.gratis))
        expect(d.verbraucht, name).toBe(true)
    }
  })

  it('Haken mit Puste oder Karten: einmal je Zug, zu festen Zeiten, oder nur nach bezahlten Pirouetten', () => {
    const haken: [string, Haken][] = [...echte(RELIKTE), ...echte(ZUSTAENDE)].flatMap((d) =>
      (d.haken ?? []).map((h): [string, Haken] => [d.id, h]),
    )
    for (const [id, h] of haken) {
      if (!bringt(h.tu, (b) => bringtPuste(b) || bringtKarten(b))) continue
      const fest = ['kampfBeginn', 'zugBeginn', 'zugEnde'].includes(h.wann) || h.jeZugEinmal === true
      // Drei Pirouetten kosten mindestens 3 Puste und bringen höchstens 1 zurück.
      const bezahlt = h.wann === 'pirouette' && (h.jede ?? 1) >= 3
      expect(fest || bezahlt, id).toBe(true)
    }
    for (const name of formen)
      if (bringt(def(name).tu, (b) => b.t === 'entladen')) expect(def(name).kosten, name).toBeGreaterThan(0)
    for (const l of echte(LECKERLI)) expect(l.tu.length).toBeGreaterThan(0)
  })
})

/** Karten je Zug über zehn Züge. Der Spieler nimmt immer die Karte, die in `reihenfolge` zuerst kommt. */
function kartenJeZug(deck: string[], ziehkarteZuerst: boolean, o: Aufbau = {}): number[] {
  const { l } = probe({ deck, seed: deck.join(), ...o })
  const k = l.kampf!
  for (const g of k.gegner) g.kraft = g.maxKraft = 1_000_000
  const rang = (c: Karte) => {
    const d = karte(c.id, c.plus)
    const zieht = bringt(d.tu, bringtKarten)
    const pirouette = bringt(d.tu, (b) => b.t === 'entladen')
    // Gratis vor bezahlt, Schwung sammeln vor dem Entladen
    return (kostenVon(l, c) ?? 9) * 10 + (pirouette ? 5 : 0) + (zieht === ziehkarteZuerst ? 0 : 2)
  }
  const jeZug: number[] = []
  while (jeZug.length < 10) {
    const { runde } = k
    const vorher = k.gespieltImKampf
    while (k.runde === runde) {
      const befehle = erlaubtKampf(l)
      const wahl = befehle.find((b) => b.art === 'waehle')
      const hand = [...k.hand].sort((a, b) => rang(a) - rang(b))
      const spiel = hand.flatMap((c) => befehle.find((b) => b.art === 'spiele' && b.nr === c.nr) ?? [])[0]
      befehlKampf(l, wahl ?? spiel ?? { art: 'zugEnde' }, null)
    }
    jeZug.push(k.gespieltImKampf - vorher)
  }
  return jeZug
}
const oft = (n: number, ...ids: string[]) => ids.flatMap((id) => Array<string>(n).fill(id))

describe('Kleine Decks', () => {
  it.each([
    ['Schwanzjagd', oft(6, 'schwanzjagd')],
    ['Schwanzjagd mit Pfotenhieb', oft(5, 'schwanzjagd+', 'pfotenhieb')],
    ['Freudentanz mit Anlauf', oft(4, 'freudentanz+', 'anlauf+')],
    ['Freudentanz mit Schwanzjagd', oft(4, 'freudentanz+', 'schwanzjagd+')],
    ['Schnüffeln', oft(6, 'schnueffeln+')],
    ['Schnüffeln mit Pfotenhieb', oft(4, 'schnueffeln+', 'pfotenhieb')],
  ])('%s läuft nicht im Kreis', (_, deck) => {
    for (const zuerst of [true, false])
      expect(kartenJeZug(deck, zuerst).filter((n) => n > 25).length).toBeLessThanOrEqual(1)
  })

  it('Ruf: Ava+ mit Freudentanz+, Anlauf+ und sechs Relikten läuft nicht im Kreis', () => {
    const relikte = ['megafon', 'trillerpfeife', 'adressbuch', 'windrad', 'batterie', 'kette']
    for (const zuerst of [true, false]) {
      const n = kartenJeZug(oft(4, 'rufAva+', 'freudentanz+', 'anlauf+'), zuerst, { relikte })
      // 5 Puste und die Trillerpfeife erlauben rund 32 Karten je Zug, auch ohne Ava. Mehr darf es nicht werden.
      expect(Math.max(...n), n.join(' ')).toBeLessThan(40)
    }
  })

  // Alles, was nichts kostet (Rufkarten: mit Megafon) oder Karten und Puste bringt
  const pool = formen.filter((name) => {
    const d = def(name)
    return (
      d.kosten !== null &&
      (d.kosten - (d.ruf ? 1 : 0) <= 0 || bringt(d.tu, (b) => bringtKarten(b) || bringtPuste(b)))
    )
  })

  it(
    'Suche: in zehn Zügen höchstens einmal mehr als 25 Karten in einem Zug',
    { timeout: frist(120_000) },
    () => {
      expect(pool.length).toBeGreaterThan(15)
      const schlimm: string[] = []
      for (let a = 0; a < pool.length; a++)
        for (let b = a; b < pool.length; b++)
          for (let c = b; c < pool.length; c++) {
            const deck = oft(4, pool[a]!, pool[b]!, pool[c]!)
            const n = kartenJeZug(deck, true)
            if (n.filter((x) => x > 25).length > 1) schlimm.push(`${deck.join()}: ${n.join(' ')}`)
          }
      expect(schlimm).toEqual([])
    },
  )

  it(
    'auch mit allen passenden Relikten und Talenten erreicht kein Zug die Notbremse von 60 Karten',
    { timeout: frist(120_000) },
    () => {
      const o: Aufbau = {
        relikte: [
          'trillerpfeife',
          'adressbuch',
          'windrad',
          'megafon',
          'discokugel',
          'thermosflasche',
          'batterie',
        ],
        zustaende: { dauerdreher: 1, leitwoelfin: 5, nichtZuBremsen: 1 },
      }
      let meiste = 0
      for (let a = 0; a < pool.length; a++)
        for (let b = a; b < pool.length; b++) {
          const deck = oft(5, pool[a]!, pool[b]!)
          meiste = Math.max(meiste, ...kartenJeZug(deck, true, o), ...kartenJeZug(deck, false, o))
        }
      expect(meiste).toBeLessThan(60)
    },
  )
})
