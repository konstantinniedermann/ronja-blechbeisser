// Spec §13.3 für Etappe 2: Zufallsläufe mit allen Hunden, Gebieten, Stufen und Modi. Kein Fehler, kein Hänger, und
// zusammen kommt jeder Inhalt wirklich vor: gespielt, gegessen, besessen, gewählt, gehandelt.
import { expect, it } from 'vitest'
import {
  GEBIETE,
  HELDEN,
  KARTEN,
  LECKERLI,
  MASCHINEN,
  PAKETE,
  RELIKTE,
  SCHALTER,
  SPUREN,
} from '../../src/daten/index.ts'
import { spieleZuEnde, zuEnde } from '../../src/sim/bots/spiele.ts'
import { zufallsbot } from '../../src/sim/bots/zufallsbot.ts'
import { erlaubt, neuerLauf, tageslauf, tu, weiterHinauf } from '../../src/sim/lauf.ts'
import { gebietVon } from '../../src/sim/orte.ts'
import type { Befehl, Ereignis, HeldId, Lauf } from '../../src/sim/typen.ts'
import { pruefeLauf } from '../../src/ui/laufpruefung.ts'
import { frist } from '../../tools/grenzen.ts'

const HUNDE = Object.keys(HELDEN) as HeldId[]
const MODI = ['gewöhnlich', 'tag', 'endlos', 'eigen'] as const
const NEUE = Object.values(GEBIETE).flatMap((g) => (g.haken ? [g.id] : []))
const REGELN = Object.keys(SCHALTER)
const alleFrei = PAKETE.flatMap((p) => [...p.karten, ...p.relikte])
const LAEUFE = 2000
/** So weit geht ein Lauf im Endlos: über das Ende von Akt 5 hinaus */
const ENDLOS_BIS = 3

/** Hund, Stufe und Modus wechseln unabhängig voneinander: 7, 11 und 4 sind teilerfremd. */
function start(i: number): Lauf {
  const held = HUNDE[i % HUNDE.length]!
  const modus = MODI[i % MODI.length]!
  const schalter = REGELN.filter((_, n) => (i >> 2) & (1 << n))
  const l =
    modus === 'tag'
      ? tageslauf(`tag-${i}`, false)
      : neuerLauf({
          seed: `A${i}`,
          held,
          stufe: i % 11,
          frei: i % 3 ? alleFrei : [],
          ...(i % 5 ? { gebiete: NEUE } : {}),
          ...(modus === 'eigen' ? { modus, schalter, eigenerSeed: true } : {}),
        })
  // Zufall allein kommt selten weit: Der Endlos braucht zähe Hunde, sonst ist es jeder dritte.
  return modus === 'endlos' || i % 3 === 0 ? { ...l, kraft: 20_000, maxKraft: 20_000 } : l
}

it(
  `${LAEUFE} Zufallsläufe über alle Hunde, Gebiete, Stufen und Modi, und jeder Inhalt kommt vor`,
  { timeout: frist(300_000) },
  () => {
    const da = {
      karten: new Set<string>(),
      relikte: new Set<string>(),
      leckerli: new Set<string>(),
      spuren: new Set<string>(),
      handlungen: new Set<string>(),
      lagen: new Set<string>(),
    }
    const enden: Record<string, number> = {}
    let befehle = 0
    const sieh = (vorher: Lauf, b: Befehl, nachher: Lauf, ereignisse: Ereignis[]) => {
      befehle++
      if (b.art === 'leckerli') da.leckerli.add(vorher.leckerli[b.platz]!)
      if (b.art === 'option') da.spuren.add(`${vorher.spur!.id} ${b.nr}`)
      for (const e of ereignisse) {
        if (e.art === 'gespielt') da.karten.add(e.karte.id)
        if (e.art === 'gegnerZug') {
          const id = (nachher.kampf ?? vorher.kampf)!.gegner.find((g) => g.nr === e.nr)?.id
          if (id) da.handlungen.add(`${id} ${e.zug}`)
        }
      }
      if (nachher.kampf && !vorher.kampf) {
        for (const r of nachher.relikte) da.relikte.add(r.id)
        da.lagen.add(`${nachher.held} ${gebietVon(nachher)}`)
        da.lagen.add(`${nachher.held} Stufe ${nachher.stufe}`)
        da.lagen.add(`${nachher.held} ${nachher.modus ?? 'gewöhnlich'}`)
      }
    }
    for (let i = 0; i < LAEUFE; i++) {
      const bot = zufallsbot(`A${i}`, 0.9)
      let { lauf } = spieleZuEnde(start(i), bot, { sieh })
      let art = lauf.phase as string
      if (MODI[i % MODI.length] === 'endlos' && lauf.phase === 'sieg') {
        lauf = weiterHinauf(lauf)
        for (let n = 0; !zuEnde(lauf) && lauf.endlos! < ENDLOS_BIS; n++) {
          if (n > 20_000) throw new Error(`Lauf A${i} endet nicht im Endlos`)
          const b = bot.waehle(lauf)
          const { lauf: neu, ereignisse } = tu(lauf, b)
          if (neu === lauf) throw new Error(`Lauf A${i}: unerlaubt ${JSON.stringify(b)}`)
          sieh(lauf, b, neu, ereignisse)
          lauf = neu
        }
        art = 'endlos'
      }
      enden[art] = (enden[art] ?? 0) + 1
      expect(pruefeLauf(JSON.parse(JSON.stringify(lauf))), `A${i}`).toBeNull()
    }
    console.info(`${LAEUFE} Läufe, ${befehle} Befehle, ${JSON.stringify(enden)}`)

    const fehlt = (soll: string[], ist: Set<string>) => soll.filter((x) => !ist.has(x))
    // Ausgebaut spielt sie wirkung.test.ts und hunde/, hier genügt eine Fassung.
    const spielbar = Object.values(KARTEN).filter((k) => k.kosten !== null)
    expect(
      fehlt(
        spielbar.map((k) => k.id),
        da.karten,
      ),
    ).toEqual([])
    expect(fehlt(Object.keys(RELIKTE), da.relikte)).toEqual([])
    expect(fehlt(Object.keys(LECKERLI), da.leckerli)).toEqual([])
    expect(
      fehlt(
        Object.values(SPUREN).flatMap((s) => s.wahl.map((_, nr) => `${s.id} ${nr}`)),
        da.spuren,
      ),
    ).toEqual([])
    expect(
      fehlt(
        Object.values(MASCHINEN).flatMap((m) => Object.keys(m.zuege).map((z) => `${m.id} ${z}`)),
        da.handlungen,
      ),
    ).toEqual([])
    const stufen = Array.from({ length: 11 }, (_, n) => `Stufe ${n}`)
    expect(
      fehlt(
        HUNDE.flatMap((h) => [...Object.keys(GEBIETE), ...stufen, ...MODI].map((x) => `${h} ${x}`)),
        da.lagen,
      ),
    ).toEqual([])
  },
)

it.each(HUNDE)('%s: Jede Möglichkeit jeder Spur führt weiter', (held) => {
  for (const s of Object.values(SPUREN))
    for (const nr of s.wahl.keys())
      for (let i = 0; i < 3; i++) {
        const l = neuerLauf({ seed: `S${i}`, held, stufe: 0, frei: alleFrei })
        const vor: Lauf = {
          ...{ ...l, akt: s.akte[0]!, reihe: 3, kraft: 40, knochen: 300 },
          ...{ phase: 'spur', spur: { id: s.id, ergebnis: null } },
        }
        let { lauf } = tu(vor, { art: 'option', nr })
        expect(lauf, `${s.id} ${nr}`).not.toBe(vor)
        const bot = zufallsbot(`${s.id}${nr}${i}`)
        for (let n = 0; lauf.phase === 'spur'; n++) {
          expect(n, `${s.id} ${nr}`).toBeLessThan(6)
          expect(erlaubt(lauf).length, `${s.id} ${nr}`).toBeGreaterThan(0)
          lauf = tu(lauf, bot.waehle(lauf)).lauf
        }
        expect(['weg', 'kampf'], `${s.id} ${nr}`).toContain(lauf.phase)
        expect(pruefeLauf(lauf), `${s.id} ${nr}`).toBeNull()
      }
})
