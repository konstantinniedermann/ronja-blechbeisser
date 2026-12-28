// Der Speicher mit der echten Simulation: Was sie erzeugt, kommt nach jedem Befehl genau gleich zurück.
import { expect, it } from 'vitest'
import { GRUPPEN, KARTEN, LECKERLI, MASCHINEN, RELIKTE, SPUREN } from '../../src/daten/index.ts'
import { erlaubt, neuerLauf, tu } from '../../src/sim/lauf.ts'
import type { Auftrag, Lauf } from '../../src/sim/typen.ts'
import { ganz, stroeme, waehleAus } from '../../src/sim/zufall.ts'
import { erstelleSpeicher, type Ablage } from '../../src/ui/speicher.ts'
import { probe } from '../sim/hilfe-kampf.ts'
import { GRUPPENLISTE, KARTENLISTE, LECKERLILISTE, MASCHINENLISTE, RELIKTLISTE } from '../sim/inhalt-kampf.ts'
import { frist } from '../../tools/grenzen.ts'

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

it('zufällige Kämpfe mit allen Karten, Relikten und Maschinen', { timeout: frist(60_000) }, () => {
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
      relikte: [...new Set(zieh(Object.keys(RELIKTE), 4))],
      leckerli: zieh(Object.keys(LECKERLI), 2),
    })
    for (const g of l.kampf!.gegner) g.kraft = Math.ceil(g.kraft / ganz(w, 'weg', 1, 8))
    // Ohne nächsten Knoten ist nach dem Lohn Schluss.
    l.weg = { knoten: [{ reihe: 1, spalte: 0, art: 'kampf', nach: [] }], boss: 'bossSchnitter' }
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
})

it('ganze Läufe über Weg, Lohn, Orte und Spuren mit den echten Inhalten', { timeout: frist(60_000) }, () => {
  // Die Proben aus hilfe-kampf dürfen hier nicht in Beute und Laden kommen.
  for (const d of KARTENLISTE) delete KARTEN[d.id]
  for (const d of RELIKTLISTE) delete RELIKTE[d.id]
  for (const d of LECKERLILISTE) delete LECKERLI[d.id]
  for (const d of MASCHINENLISTE) delete MASCHINEN[d.id]
  for (const d of GRUPPENLISTE) delete GRUPPEN[d.id]
  // Legt probe() an; sie käme sonst als gewöhnliche Gruppe in Akt 1 vor.
  delete GRUPPEN.probe
  const w = { zufall: stroeme('WEGE') }
  const gesehen = new Set<string>()
  const spuren = new Set<string>()
  for (let i = 0; i < 12; i++) {
    const ende = spiele(
      // Zäh genug für alle drei Akte
      { ...neuerLauf({ seed: `W${i}`, held: 'ronja', stufe: 0, frei: [] }), kraft: 20_000, maxKraft: 20_000 },
      (liste) => {
        // Im Kampf stark spielen, damit die Läufe weit kommen
        const karten = liste.filter((b) => ['spiele', 'waehle'].includes((b as { art: string }).art))
        return karten[0] ?? waehleAus(w, 'weg', liste)
      },
      (l) => {
        gesehen.add(l.phase)
        if (l.spur) spuren.add(l.spur.id)
      },
      5000,
    )
    // Geprüft wird das Speichern bis zum Ende. Mit schwachem Deck können Kehrmaschine und Werk
    // trotzdem gewinnen: Ihr Biss wächst. Mindestens ein Sieg muss dabei sein (gesehen).
    expect(['sieg', 'niederlage']).toContain(ende.phase)
    expect(ende.akt).toBeGreaterThanOrEqual(2)
  }
  for (const was of ['weg', 'kampf', 'lohn', 'rast', 'stand', 'kiste', 'spur', 'sieg'])
    expect(gesehen).toContain(was)
  expect(spuren.size).toBeGreaterThan(Object.keys(SPUREN).length / 2)
})
