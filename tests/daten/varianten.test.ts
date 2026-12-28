// Die gemessene Tabelle: vollständig, gültig und überall genug Auswahl im Band
import { describe, expect, it } from 'vitest'
import { GEBIETE, GRUPPEN } from '../../src/daten/index.ts'
import { VARIANTEN } from '../../src/daten/varianten.ts'
import { imBand, imWeitenBand, zielwert } from '../../src/daten/ziele.ts'
import { passtAttribut, pruefeAttribute } from '../../src/sim/attribute.ts'
import { angebot, fassungen, gruppenHier, leseAttribute } from '../../src/sim/begegnung.ts'
import type { Kampfart } from '../../src/sim/typen.ts'

const REIHEN = { normal: [1, 2, 3, 4, 6, 7, 8], hart: [4, 6, 7, 8] }
const ARTEN = ['normal', 'hart'] as const
const orte = Object.values(GEBIETE).map((g) => ({ id: g.id, akt: g.akt, gebiet: g.haken && g.id }))
const stelle = (o: (typeof orte)[number], reihe: number, endlos?: number) => ({
  akt: o.akt,
  reihe,
  ...(o.gebiet ? { gebiet: o.gebiet } : {}),
  ...(endlos ? { endlos } : {}),
})
/** Gruppen, die hier mit einer gemessenen Fassung im Band liegen */
const imAngebot = (o: (typeof orte)[number], reihe: number, art: Kampfart, endlos?: number) => {
  const l = stelle(o, reihe, endlos)
  const ziel = zielwert(endlos ? 3 : o.akt, reihe, art)
  return gruppenHier(l, art).filter((g) => fassungen(l, g).some((f) => imBand(f.wert, ziel)))
}

it('jede Gruppe ist gemessen, zuerst ohne Attribute, und keine gibt es nicht mehr', () => {
  expect(Object.keys(VARIANTEN).sort()).toEqual(Object.keys(GRUPPEN).sort())
  for (const [id, liste] of Object.entries(VARIANTEN)) {
    expect(liste[0]![0], id).toBe('')
    expect(new Set(liste.map((v) => v[0])).size, id).toBe(liste.length)
    for (const [, ...werte] of liste)
      for (const w of werte.flatMap((x) => x ?? [])) expect(w >= 0 && w <= 100, id).toBe(true)
  }
})

it('Attribute sitzen nur, wo sie passen; der Boss hat keine', () => {
  for (const g of Object.values(GRUPPEN))
    for (const [text] of VARIANTEN[g.id]!) {
      if (g.art === 'boss') expect(text).toBe('')
      const je = leseAttribute(text, g.maschinen.length)
      expect(text.split('|').length, g.id).toBeLessThanOrEqual(g.maschinen.length)
      je.forEach((ids, i) => {
        pruefeAttribute(ids)
        ids.forEach((a, n) =>
          expect(
            passtAttribut(g.maschinen[i]!, a, g.maschinen.length, ids.slice(0, n)),
            `${g.id} ${text}`,
          ).toBe(true),
        )
      })
    }
})

describe.each(orte)('$id', (o) => {
  it.each(ARTEN)('%s: in jeder Reihe genug Gruppen im Band', (art) => {
    const [mitte, rand] = art === 'normal' ? [4, 3] : [3, 2]
    const reihen = REIHEN[art]
    const anzahl = reihen.map((r) => imAngebot(o, r, art).length)
    const genug = reihen.map((r) => (r === reihen[0] || r === 8 ? rand : mitte))
    expect(anzahl.map((n, i) => `Reihe ${reihen[i]}: ${n >= genug[i]! ? 'genug' : n}`)).toEqual(
      reihen.map((r) => `Reihe ${r}: genug`),
    )
  })

  it.each(ARTEN)('%s: jede Gruppe kommt irgendwo vor', (art) => {
    const da = new Set(REIHEN[art].flatMap((r) => imAngebot(o, r, art).map((g) => g.id)))
    expect(gruppenHier(stelle(o, 1), art).filter((g) => !da.has(g.id))).toEqual([])
  })

  it('im Endlos gelten die Ziele von Akt 3, auch hier gibt es in jeder Reihe etwas im Band', () => {
    for (const art of ARTEN)
      for (const r of REIHEN[art]) {
        const eng = imAngebot(o, r, art, 1).length
        const da = angebot(stelle(o, r, 1), art)
        expect(da.length, `${art} ${r}`).toBeGreaterThanOrEqual(art === 'normal' ? 3 : 1)
        // Das weite Band gilt nur, wo das enge zu wenig hergibt.
        const passt = eng >= 3 ? imBand : imWeitenBand
        for (const f of da.flatMap((a) => a.fassungen)) expect(passt(f.wert, zielwert(3, r, art))).toBe(true)
      }
  })
})
