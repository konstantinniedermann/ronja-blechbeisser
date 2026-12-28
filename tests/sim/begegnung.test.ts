// Auswahl der Gegner nach dem Zielwert der Stelle, mit den echten Gruppen und der gemessenen Tabelle
import { afterEach, describe, expect, it } from 'vitest'
import { ATTRIBUTE, GEBIETE, GRUPPEN, SPUREN } from '../../src/daten/index.ts'
import { VARIANTEN } from '../../src/daten/varianten.ts'
import { imBand, imWeitenBand } from '../../src/daten/ziele.ts'
import { type Begegnung, fassungen, waehleBegegnung, zielHier } from '../../src/sim/begegnung.ts'
import { spieleZuEnde } from '../../src/sim/bots/spiele.ts'
import { spielerin } from '../../src/sim/bots/spielerin.ts'
import { erlaubt, neuerLauf, tu, weiterHinauf } from '../../src/sim/lauf.ts'
import type { Kampfart, Lauf } from '../../src/sim/typen.ts'
import { baueWeg } from '../../src/sim/weg.ts'
import { pruefeLauf } from '../../src/ui/laufpruefung.ts'

const ORTE = Object.values(GEBIETE)
const an = (seed: string, akt: number, reihe: number, gebiet?: string): Lauf => {
  const l = neuerLauf({ seed, held: 'ronja', stufe: 0, frei: [] })
  Object.assign(l, { akt, reihe })
  l.gesehen.gruppen = []
  if (gebiet && GEBIETE[gebiet]!.haken) l.gebiet = gebiet
  return l
}
const wertVon = (l: Lauf, b: Begegnung): number | undefined =>
  fassungen(l, GRUPPEN[b.gruppe]!).find((f) => JSON.stringify(f.attribute) === JSON.stringify(b.attribute))
    ?.wert
const kampfAls = (l: Lauf): Begegnung => {
  const maschinen = GRUPPEN[l.kampf!.gruppe]!.maschinen
  // Beim Beginn stehen die Maschinen genau so da, wie die Gruppe sie nennt.
  return {
    gruppe: l.kampf!.gruppe,
    attribute: maschinen.map((_, i) => l.kampf!.gegner[i]!.attribute ?? []),
  }
}
const pruefeBand = (l: Lauf, b: Begegnung, art: Kampfart) => {
  const wert = wertVon(l, b)
  const name = `Akt ${l.akt} Reihe ${l.reihe} ${JSON.stringify(b)}: ${wert}`
  const passt = l.endlos ? imWeitenBand : imBand
  expect(wert !== undefined && passt(wert, zielHier(l, art)), name).toBe(true)
}

describe('waehleBegegnung', () => {
  it('nimmt überall nur gemessene Fassungen im Band, aus dem Gebiet des Laufs', () => {
    for (const { id, akt } of ORTE)
      for (const reihe of [1, 2, 3, 4, 6, 7, 8])
        for (const art of ['normal', 'hart'] as const) {
          if (art === 'hart' && reihe < 4) continue
          for (let i = 0; i < 20; i++) {
            const l = an(`B${i}`, akt, reihe, id)
            const b = waehleBegegnung(l, art)
            pruefeBand(l, b, art)
            expect(GRUPPEN[b.gruppe]).toMatchObject({ akt, art })
            expect(GRUPPEN[b.gruppe]!.gebiet).toBe(l.gebiet)
            expect(l.gesehen.gruppen).toEqual([b.gruppe])
          }
        }
  })

  it('würfelt nur aus dem Strom des Wegs und gibt beim gleichen Stand das Gleiche', () => {
    const l = an('STROM', 2, 4)
    const vorher = structuredClone(l)
    const b = waehleBegegnung(l, 'normal')
    expect(waehleBegegnung(vorher, 'normal')).toEqual(b)
    const neu = an('STROM', 2, 4).zufall
    expect({ ...l.zufall, weg: 0 }).toEqual({ ...neu, weg: 0 })
    expect(l.zufall.weg).not.toBe(neu.weg)
  })

  it('bringt nichts Gesehenes, solange es Neues gibt, und nie zweimal nacheinander dasselbe', () => {
    for (let i = 0; i < 100; i++) {
      const l = an(`G${i}`, 1, 4)
      const g = Array.from({ length: 12 }, () => waehleBegegnung(l, 'normal').gruppe)
      expect(new Set(g.slice(0, 4)).size).toBe(4)
      for (let k = 1; k < g.length; k++) expect(g[k]).not.toBe(g[k - 1])
    }
  })

  it('der Boss steht von Anfang an fest und kommt ohne Attribute', () => {
    for (const { id, akt } of ORTE) {
      const l = an('BOSS', akt, 0, id)
      const { gruppe, attribute } = waehleBegegnung(l, 'boss')
      expect(GRUPPEN[gruppe]).toMatchObject({ akt, art: 'boss' })
      expect(attribute.flat()).toEqual([])
    }
  })

  it('60 bis 75 % der gewöhnlichen Kämpfe haben Attribute; ohne vor allem früh, erst Schwächendes, dann Stärkendes', () => {
    const je = [1, 2, 3].map(() => ({ n: 0, mit: 0, stark: 0 }))
    for (let i = 0; i < 400; i++)
      for (const { id, akt } of ORTE) {
        const z = je[akt - 1]!
        const l = an(`A${i}`, akt, 1, id)
        for (l.reihe = 1; l.reihe <= 8; l.reihe++) {
          if (l.reihe === 5) continue
          const ids = waehleBegegnung(l, 'normal').attribute.flat()
          z.n++
          if (ids.length === 0) continue
          z.mit++
          z.stark += ids.filter((a) => ATTRIBUTE[a]!.art !== 'schwach').length / ids.length
        }
      }
    const summe = (f: (z: (typeof je)[number]) => number) => je.reduce((s, z) => s + f(z), 0)
    const anteil = summe((z) => z.mit) / summe((z) => z.n)
    expect(anteil).toBeGreaterThan(0.6)
    expect(anteil).toBeLessThan(0.75)
    const [mit1, , mit3] = je.map((z) => z.mit / z.n)
    expect(mit1!).toBeLessThan(mit3!)
    const [stark1, , stark3] = je.map((z) => z.stark / z.mit)
    expect(stark1!).toBeLessThan(0.5)
    expect(stark3!).toBeGreaterThan(0.5)
  })
})

describe('ohne passende Messung', () => {
  const alt = { ...VARIANTEN }
  afterEach(() => {
    for (const id of Object.keys(GRUPPEN)) if (id.startsWith('neu')) delete GRUPPEN[id]
    Object.assign(VARIANTEN, alt)
    for (const id of Object.keys(VARIANTEN)) if (!(id in alt)) delete VARIANTEN[id]
  })
  const vierter = (id: string) => {
    GRUPPEN[id] = { id, akt: 1, art: 'normal', maschinen: ['toaster'], gebiet: 'neu' }
  }
  const l = () => ({ ...an('X', 1, 4), gebiet: 'neu' })

  it('gilt eine Gruppe ohne Eintrag als passend, und ohne jede Gruppe fällt es auf', () => {
    expect(() => waehleBegegnung(l(), 'normal')).toThrow('Akt 1')
    vierter('neuA')
    expect(waehleBegegnung(l(), 'normal')).toEqual({ gruppe: 'neuA', attribute: [[]] })
  })
  it('kommt die Fassung, die dem Ziel am nächsten liegt', () => {
    vierter('neuA')
    vierter('neuB')
    VARIANTEN.neuA = [['', [90, 90, 90]]]
    VARIANTEN.neuB = [
      ['', [60, 60, 60]],
      ['stumpf', [40, 40, 40]],
    ]
    expect(waehleBegegnung(l(), 'normal')).toEqual({ gruppe: 'neuB', attribute: [['stumpf']] })
  })
})

describe('im Endlos ohne passenden Endlos-Wert', () => {
  const alt = { ...VARIANTEN }
  afterEach(() => void Object.assign(VARIANTEN, alt))
  const imEndlos = () => ({ ...an('X', 1, 8), endlos: 1 })
  const hart = Object.values(GRUPPEN).filter((g) => g.akt === 1 && g.art === 'hart' && !g.gebiet)

  it('gilt die Gruppe mit dem nächstliegenden Wert, statt dass der Lauf hängen bleibt', () => {
    hart.forEach((g, i) => (VARIANTEN[g.id] = [['', [10 + i, 10 + i, 10 + i]]]))
    expect(waehleBegegnung(imEndlos(), 'hart').gruppe).toBe(hart.at(-1)!.id)
  })
  it('auch wenn gar nichts gemessen ist', () => {
    for (const g of hart) VARIANTEN[g.id] = []
    expect(hart.map((g) => g.id)).toContain(waehleBegegnung(imEndlos(), 'hart').gruppe)
  })
})

describe('Kämpfe aus Spuren', () => {
  const spurkampf = (akt: number, reihe: number, gruppe: string, gebiet?: string, seed = 'SPUR') => {
    const l = an(seed, akt, reihe, gebiet)
    const id = Object.values(SPUREN).find((s) => s.akte.includes(akt))!.id
    Object.assign(l, { phase: 'spur', spur: { id, ergebnis: 'Gut.', kampf: gruppe } })
    // Wie aus dem Speicher: `spur.kampf` ist eine Gruppe, auch in Ständen von früher.
    const geladen = JSON.parse(JSON.stringify(l)) as Lauf
    expect(pruefeLauf(geladen)).toBeNull()
    return tu(geladen, { art: 'weiter' }).lauf
  }
  it.each([
    [1, 'dreiToaster', undefined, 'toaster'],
    [1, 'dreiToaster', 'wald', 'toaster'],
    [2, 'trockenraum', undefined, null],
    [2, 'trockenraum', 'bach', null],
  ])('Akt %i, %s, Gebiet %s: im Band der Reihe', (akt, gruppe, gebiet, maschine) => {
    for (const reihe of [2, 3, 4, 6, 7, 8])
      for (let i = 0; i < 10; i++) {
        const l = spurkampf(akt, reihe, gruppe, gebiet, `S${i}`)
        expect([l.phase, l.spur]).toEqual(['kampf', null])
        pruefeBand(l, kampfAls(l), 'normal')
        expect(l.gesehen.gruppen).toEqual([l.kampf!.gruppe])
        // Aus dem Toaster im Gras wird immer ein Kampf gegen Toaster.
        if (maschine) expect(GRUPPEN[l.kampf!.gruppe]!.maschinen).toContain(maschine)
      }
  })
  it('kommt die Gruppe aus der Geschichte selbst, wenn sie passt', () => {
    const gruppen = [2, 3, 4, 6, 7, 8].map((r) => spurkampf(1, r, 'dreiToaster').kampf!.gruppe)
    expect(gruppen).toContain('dreiToaster')
  })
})

it('PKCYQYH mit Yuki: Auf keinem Weg liegt in Reihe 4 oder sonst etwas ausserhalb des Bands', () => {
  const start = neuerLauf({ seed: 'PKCYQYH', held: 'yuki', stufe: 0, frei: [] })
  Object.assign(start, { kraft: 5000, maxKraft: 5000 })
  let vierte = 0
  // Immer anders abbiegen: So kommen alle Orte der Reihe 4 dran.
  for (let weg = 0; weg < 40; weg++) {
    const bot = spielerin('umsichtig')
    spieleZuEnde(
      { ...start },
      {
        waehle(l) {
          const ziele = erlaubt(l).filter((b) => b.art === 'gehe')
          return ziele.length > 0 ? ziele[(weg + l.reihe * (weg >> 2)) % ziele.length]! : bot.waehle(l)
        },
      },
      {
        sieh(vorher, _b, nachher) {
          if (vorher.kampf || !nachher.kampf || nachher.kampf.art === 'boss') return
          pruefeBand(nachher, kampfAls(nachher), nachher.kampf.art)
          if (nachher.akt === 1 && nachher.reihe === 4) vierte++
        },
      },
    )
  }
  expect(vierte).toBeGreaterThan(0)
})

it('im Endlos zählen die Ziele von Akt 3, gleich aus welchem Akt das Gebiet stammt', () => {
  const l = an('ENDLOS', 3, 10)
  Object.assign(l, { phase: 'sieg' })
  const hoch = weiterHinauf(l)
  for (const { id, akt, haken } of ORTE) {
    const da: Lauf = { ...structuredClone(hoch), akt, endlos: 2, reihe: 6 }
    if (haken) da.gebiet = id
    expect(zielHier(da, 'normal')).toBe(31)
    da.weg = baueWeg(da)
    pruefeBand(da, waehleBegegnung(da, 'normal'), 'normal')
    pruefeBand(da, waehleBegegnung(da, 'hart'), 'hart')
  }
})
