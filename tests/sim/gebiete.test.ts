// Wald, Bach und Pass im Lauf: Wahl zu Beginn eines Akts, Ende nach der Vorhut, ganze Läufe mit den Bots
import { expect, it } from 'vitest'
import { GEBIETE, GRUPPEN, PAKETE } from '../../src/daten/index.ts'
import { type Bot, spieleZuEnde } from '../../src/sim/bots/spiele.ts'
import { spielerin } from '../../src/sim/bots/spielerin.ts'
import { zufallsbot } from '../../src/sim/bots/zufallsbot.ts'
import { starteKampf } from '../../src/sim/kampf.ts'
import { neuerLauf } from '../../src/sim/lauf.ts'
import { nachSieg } from '../../src/sim/lohn.ts'
import type { Lauf } from '../../src/sim/typen.ts'
import { waehleBegegnung } from '../../src/sim/begegnung.ts'
import { baueWeg } from '../../src/sim/weg.ts'
import { stroeme } from '../../src/sim/zufall.ts'
import { aktmusik } from '../../src/ui/schirme/schirm.ts'
import { pruefeLauf } from '../../src/ui/laufpruefung.ts'
import { frist } from '../../tools/grenzen.ts'

const NEU = ['wald', 'bach', 'pass']
const alleFrei = PAKETE.filter((p) => !p.held).flatMap((p) => [...p.karten, ...p.relikte])
const neu = (seed: string, stufe = 0, frei: string[] = []) => neuerLauf({ seed, held: 'ronja', stufe, frei })

it('jeder Akt lost sein eigenes offenes Gebiet, etwa in der Hälfte der Läufe', () => {
  for (const [i, ort] of NEU.entries()) {
    let anzahl = 0
    for (let n = 0; n < 300; n++) {
      const l: Lauf = { ...neu('LOS'), zufall: stroeme(`${ort}${n}`), akt: i + 1, gebiete: NEU }
      l.weg = baueWeg(l)
      expect([undefined, ort]).toContain(l.gebiet)
      if (l.gebiet) anzahl++
      for (const g of [l.weg.boss, waehleBegegnung(l, 'normal').gruppe, waehleBegegnung(l, 'hart').gruppe])
        expect(GRUPPEN[g]).toMatchObject({ akt: i + 1, ...(l.gebiet ? { gebiet: ort } : {}) })
      expect(pruefeLauf(l)).toBeNull()
    }
    expect(anzahl).toBeGreaterThan(115)
    expect(anzahl).toBeLessThan(185)
  }
})

it('ohne offenes Gebiet dieses Akts wird nicht gewürfelt, auch nicht für die gewohnten', () => {
  const weg = (gebiete?: string[]) => {
    const l: Lauf = { ...neu('LOS'), zufall: stroeme('OHNE'), ...(gebiete ? { gebiete } : {}) }
    l.weg = baueWeg(l)
    return [l.weg, l.zufall, l.gebiet]
  }
  const ohne = weg()
  for (const gebiete of [[], ['bach', 'pass'], ['garten', 'dorf', 'werk'], ['gibtsNicht']])
    expect(weg(gebiete)).toEqual(ohne)
})

it('nach der Vorhut ist der Lauf gewonnen wie nach dem Werk', () => {
  for (const [gruppe, gebiet] of [
    ['bossWerk', undefined],
    ['bossVorhut', 'pass'],
  ] as const) {
    const l = neu('ENDE')
    l.akt = 3
    if (gebiet) l.gebiet = gebiet
    starteKampf(l, gruppe, [])
    nachSieg(l, [])
    expect([l.phase, l.zaehler.bosse]).toEqual(['sieg', 1])
  }
})

it('Wald und Bach haben ihr eigenes Stück, am Pass spielt das Werk', () => {
  expect(NEU.map((gebiet, i) => aktmusik({ akt: i + 1, gebiet }))).toEqual(['wald', 'bach', 'werk'])
  expect([1, 2, 3].map((akt) => aktmusik({ akt }))).toEqual(['garten', 'dorf', 'werk'])
})

/** Spielt jeden Akt im neuen Gebiet: Kommt das gewohnte, wird nochmals gelost. */
const imNeuen = (bot: Bot): Bot => ({
  waehle(l) {
    while (l.phase === 'weg' && l.reihe === 0 && !l.gebiet) {
      l.gebiete = NEU
      l.weg = baueWeg(l)
    }
    return bot.waehle(l)
  },
})
const BOTS: [string, (i: number) => Bot][] = [
  ['Zufallsbot', (i) => zufallsbot(`N${i}`, i % 3 ? 0.9 : 0.6)],
  ['Spielerin', (i) => spielerin(i % 2 ? 'einfach' : 'umsichtig', `${i}`)],
]
it.each(BOTS)(
  '%s: 200 Läufe durch Wald, Bach und Pass enden ohne Fehler und sehen alle neuen Gruppen',
  { timeout: frist(120_000) },
  (_, bot) => {
    const gesehen = new Set<string>()
    const ausgeloest = new Set<string>()
    let siege = 0
    for (let i = 0; i < 200; i++) {
      const l = neu(`N${i}`, i % 6, i % 2 ? alleFrei : [])
      // Jeder zweite ist zäh genug für alle drei Akte.
      if (i % 2) Object.assign(l, { kraft: 5000, maxKraft: 5000 })
      const { lauf } = spieleZuEnde(l, imNeuen(bot(i)), {
        sieh(vorher, _b, nachher, ereignisse) {
          if (nachher.kampf) gesehen.add(nachher.kampf.gruppe)
          for (const e of ereignisse) if (e.art === 'ausgeloest' && e.quelle === 'ort') ausgeloest.add(e.id)
          if (nachher.phase !== vorher.phase) expect(pruefeLauf(nachher)).toBeNull()
        },
      })
      if (lauf.phase === 'sieg') siege++
    }
    const alle = Object.values(GRUPPEN).filter((g) => g.gebiet)
    expect(alle.map((g) => g.id).filter((id) => !gesehen.has(id))).toEqual([])
    expect([...ausgeloest].sort()).toEqual([...NEU].sort())
    expect(siege).toBeGreaterThan(60)
    expect(NEU.every((id) => GEBIETE[id]?.haken)).toBe(true)
  },
)
