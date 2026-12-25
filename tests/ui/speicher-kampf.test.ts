// Der Speicher mit der echten Simulation: Was sie erzeugt, kommt nach jedem Befehl genau gleich zurück.
import { beforeEach, expect, it } from 'vitest'
import { GRUPPEN, HELDEN, KARTEN, MASCHINEN } from '../../src/daten/index.ts'
import { erlaubt, neuerLauf, tu } from '../../src/sim/lauf.ts'
import type { Auftrag, Lauf } from '../../src/sim/typen.ts'
import { ganz, stroeme, waehleAus } from '../../src/sim/zufall.ts'
import { erstelleSpeicher, type Ablage } from '../../src/ui/speicher.ts'
import { probe } from '../sim/hilfe-kampf.ts'
import { LECKERLILISTE, RELIKTLISTE } from '../sim/inhalt-kampf.ts'

beforeEach(() => {
  for (const id of Object.keys(GRUPPEN)) delete GRUPPEN[id]
  const setze = (id: string, akt: number, art: 'normal' | 'hart' | 'boss', maschinen: string[]) => {
    GRUPPEN[id] = { id, akt, art, maschinen }
  }
  setze('boss', 1, 'boss', ['schnitter'])
  for (const akt of [1, 2, 3]) {
    setze(`n${akt}`, akt, 'normal', ['toaster', 'drohne'])
    setze(`h${akt}`, akt, 'hart', ['mikrowelle', 'kuehlschrank'])
    setze(`b${akt}`, akt, 'boss', ['kehrmaschine'])
  }
  HELDEN.ronja = {
    id: 'ronja',
    name: 'Ronja',
    kraft: 72,
    deck: Array.from({ length: 10 }, (_, i) => ['wucht', 'schnapper', 'ducken'][i % 3]!),
    relikt: 'kuscheldecke',
    spruch: '',
    mechanik: '',
  }
})

/** Spielt bis zum Ende oder so viele Befehle. Jeder Befehl geht vom frisch geladenen Lauf aus. */
function spiele(
  start: Lauf,
  waehle: <T>(liste: readonly T[]) => T,
  sieh: (l: Lauf) => void,
  hoechstens: number,
): Lauf {
  const daten = new Map<string, string>()
  const ablage: Ablage = {
    getItem: (k) => daten.get(k) ?? null,
    setItem: (k, wert) => void daten.set(k, wert),
  }
  const neuGeladen = () => {
    const s = erstelleSpeicher({ ablage: () => ablage, fenster: new EventTarget() })
    return { s, stand: s.ladeLauf() }
  }
  let { s } = neuGeladen()
  let l = s.beginneLauf(start).lauf
  for (let i = 0; ; i++) {
    const geladen = neuGeladen()
    expect(geladen.stand).toEqual({ lauf: l })
    sieh(l)
    const befehle = erlaubt(l)
    if (befehle.length === 0 || i === hoechstens) return l
    s = geladen.s
    l = tu((geladen.stand as { lauf: Lauf }).lauf, waehle(befehle)).lauf
    expect(s.speichereLauf(l)).toBe('gut')
  }
}

it('zufällige Kämpfe mit allen Karten, Relikten und Maschinen', () => {
  const w = { zufall: stroeme('SPEICHER') }
  const zieh = <T>(liste: readonly T[], n: number) =>
    Array.from({ length: n }, () => waehleAus(w, 'weg', liste))
  const karten = Object.keys(KARTEN).filter((id) => !id.startsWith('wucht'))
  const maschinen = Object.values(MASCHINEN)
    .filter((m) => Object.values(m.zuege).some((zug) => zug.tu.some((b) => b.t === 'angriff')))
    .map((m) => m.id)
  const gesehen = new Set<string>()
  const auftrag = (a: Auftrag) => {
    gesehen.add('rest')
    if (a.karte) gesehen.add('karte')
    if (a.abschluss) gesehen.add('abschluss')
  }
  for (let i = 0; i < 100; i++) {
    const { l } = probe({
      seed: `S${i}`,
      deck: zieh(karten, 15).map((id) => (ganz(w, 'weg', 0, 2) === 0 ? `${id}+` : id)),
      gegner: zieh(maschinen, ganz(w, 'weg', 1, 3)),
      relikte: [...new Set(zieh(RELIKTLISTE, 4).map((r) => r.id))],
      leckerli: zieh(LECKERLILISTE, 2).map((d) => d.id),
    })
    for (const g of l.kampf!.gegner) g.kraft = Math.ceil(g.kraft / ganz(w, 'weg', 1, 8))
    // Ohne nächsten Knoten ist nach dem Lohn Schluss.
    l.weg.knoten = [{ reihe: 1, spalte: 0, art: 'kampf', nach: [] }]
    spiele(
      l,
      (liste) => waehleAus(w, 'weg', liste),
      ({ phase, kampf }) => {
        gesehen.add(phase)
        if (kampf?.wahl) gesehen.add('wahl')
        kampf?.rest.forEach(auftrag)
        for (const g of kampf?.gegner ?? []) {
          if (g.eingesaugt) gesehen.add('eingesaugt')
          if (g.schadenJeKarte !== undefined) gesehen.add('schadenJeKarte')
        }
      },
      // Ohne Angriffskarten kann ein Kampf ewig dauern.
      300,
    )
  }
  for (const was of ['wahl', 'rest', 'karte', 'abschluss', 'eingesaugt', 'schadenJeKarte'])
    expect(gesehen).toContain(was)
  for (const phase of ['kampf', 'lohn', 'niederlage']) expect(gesehen).toContain(phase)
}, 60_000)

it('ganze Läufe über Weg, Lohn und Orte', () => {
  const w = { zufall: stroeme('WEGE') }
  const gesehen = new Set<string>()
  for (let i = 0; i < 6; i++) {
    const ende = spiele(
      neuerLauf({ seed: `W${i}`, held: 'ronja', stufe: 0, frei: [] }),
      (liste) => {
        // Im Kampf stark spielen, damit die Läufe weit kommen
        const karten = liste.filter((b) => ['spiele', 'waehle'].includes((b as { art: string }).art))
        return karten[0] ?? waehleAus(w, 'weg', liste)
      },
      (l) => gesehen.add(l.phase),
      5000,
    )
    gesehen.add(`akt${ende.akt}`)
    expect(['sieg', 'niederlage']).toContain(ende.phase)
  }
  for (const was of ['weg', 'kampf', 'lohn', 'rast', 'stand', 'kiste', 'sieg']) expect(gesehen).toContain(was)
}, 60_000)
