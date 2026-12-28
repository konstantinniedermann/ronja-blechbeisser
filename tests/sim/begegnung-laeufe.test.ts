// Ganze Zufallsläufe mit der echten Auswahl: gewöhnlich auf allen Stufen, mit Eigenen Regeln, als Tageslauf und im Endlos
import { expect, it } from 'vitest'
import { ATTRIBUTE, GEBIETE, GRUPPEN, HELDEN, PAKETE, SCHALTER } from '../../src/daten/index.ts'
import { absichttext, alsText } from '../../src/daten/kartentext.ts'
import { imBand, imWeitenBand } from '../../src/daten/ziele.ts'
import { fassungen, zielHier } from '../../src/sim/begegnung.ts'
import { zufallsbot } from '../../src/sim/bots/zufallsbot.ts'
import { darfHinauf, neuerLauf, tageslauf, tu, weiterHinauf } from '../../src/sim/lauf.ts'
import type { HeldId, Lauf } from '../../src/sim/typen.ts'
import { pruefeLauf } from '../../src/ui/laufpruefung.ts'

const ARTEN = ['gewoehnlich', 'eigen', 'tag', 'endlos'] as const
const HUNDE = Object.keys(HELDEN) as HeldId[]
const NEU = Object.values(GEBIETE).flatMap((g) => (g.haken ? [g.id] : []))
const ALLES = PAKETE.flatMap((p) => [...p.karten, ...p.relikte])
const REGELN = Object.keys(SCHALTER)
/** So weit geht es im Endlos, dann ist Schluss. */
const ENDLOS_BIS = 3

function beginne(i: number, art: (typeof ARTEN)[number]): Lauf {
  const seed = `W${i}`
  if (art === 'tag') return tageslauf(seed, true)
  return neuerLauf({
    seed,
    held: HUNDE[i % HUNDE.length]!,
    stufe: i % 11,
    frei: i % 3 ? ALLES : [],
    gebiete: i % 5 ? NEU : [],
    ...(art === 'eigen'
      ? { modus: 'eigen' as const, schalter: REGELN.filter((_, k) => (i >> (k % 6)) & 1) }
      : {}),
  })
}

/** Beim Beginn stehen die Maschinen da, wie die Gruppe sie nennt: Ist das eine gemessene Fassung im Band? */
function pruefeBeginn(l: Lauf): void {
  const k = l.kampf!
  const g = GRUPPEN[k.gruppe]!
  const attribute = g.maschinen.map((_, i) => k.gegner[i]!.attribute ?? [])
  if (g.art === 'boss') return void expect(attribute.flat()).toEqual([])
  const f = fassungen(l, g).find((x) => JSON.stringify(x.attribute) === JSON.stringify(attribute))
  const name = `${l.seed} Akt ${l.akt} Reihe ${l.reihe} ${g.id} ${JSON.stringify(attribute)} ${f?.wert}`
  const passt = l.endlos ? imWeitenBand : imBand
  expect(f !== undefined && passt(f.wert, zielHier(l, g.art)), name).toBe(true)
}

it(
  '300 ganze Zufallsläufe, nach jedem Befehl gespeichert und geladen, alle Kämpfe im Band',
  { timeout: 900_000 },
  () => {
    const kaempfe = { gewoehnlich: 0, eigen: 0, tag: 0, endlos: 0 }
    const attribute = new Set<string>()
    const enden = { sieg: 0, niederlage: 0, hoch: 0 }
    let stufe10 = 0
    for (let i = 0; i < 300; i++) {
      const art = ARTEN[i % ARTEN.length]!
      let a = beginne(i, art)
      // Zufall allein kommt selten weit: Wer in den Endlos soll und jeder zweite andere ist zäh genug.
      if (art === 'endlos' || i % 8 >= 4) Object.assign(a, { kraft: 100_000, maxKraft: 100_000 })
      let b = a
      const bot = zufallsbot(`W${i}`, 0.95)
      for (let n = 0; ; n++) {
        if (n > 40_000) throw new Error(`Lauf ${i} endet nicht: ${a.kampf?.gruppe ?? a.phase}`)
        if (art === 'endlos' && darfHinauf(a)) a = b = weiterHinauf(a)
        if (a.phase === 'sieg' || a.phase === 'niederlage' || (a.endlos ?? 0) > ENDLOS_BIS) break
        const befehl = bot.waehle(a)
        const vorher = a
        a = tu(a, befehl).lauf
        if (a === vorher) throw new Error(`Lauf ${i}: erlaubter Befehl ging nicht`)
        // Einmal am Stück gespielt, einmal nach jedem Befehl gespeichert und geladen
        b = tu(JSON.parse(JSON.stringify(b)) as Lauf, befehl).lauf
        if (a.phase !== vorher.phase) {
          expect(pruefeLauf(b)).toBeNull()
          expect(b).toEqual(a)
        }
        if (a.kampf && !vorher.kampf) {
          pruefeBeginn(a)
          kaempfe[a.endlos ? 'endlos' : art === 'endlos' ? 'gewoehnlich' : art]++
          if (a.stufe === 10) stufe10++
          for (const g of a.kampf.gegner) {
            g.attribute?.forEach((x) => attribute.add(x))
            expect(alsText(absichttext(a, g.nr))).toMatch(/^.+: .+\.$/)
          }
        }
      }
      expect(b).toEqual(a)
      if (a.phase === 'sieg' || a.phase === 'niederlage') enden[a.phase]++
      else enden.hoch++
    }
    expect([...attribute].sort()).toEqual(Object.keys(ATTRIBUTE).sort())
    for (const n of [...Object.values(kaempfe), stufe10]) expect(n).toBeGreaterThan(100)
    for (const n of Object.values(enden)) expect(n).toBeGreaterThan(20)
  },
)
