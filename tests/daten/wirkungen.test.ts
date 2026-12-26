// Die Symbole der kleinen Karte: Sie entstehen aus denselben Bausteinen wie der Text und dürfen ihm nie widersprechen.
import { describe, expect, it } from 'vitest'
import { KARTEN, karte } from '../../src/daten/index.ts'
import {
  alsText,
  kartentext,
  kurzzahl,
  type Wirkung,
  WIRKUNGEN_HOECHSTENS,
  wirkungen,
} from '../../src/daten/kartentext.ts'
import type { Lauf } from '../../src/sim/typen.ts'
import { probe } from '../sim/hilfe-kampf.ts'

const kurz = (w: Wirkung) =>
  [
    w.bedingt ? '?' : '',
    w.art === 'zustand' ? w.z : w.art,
    w.zahl ? ` ${w.zahl.mal > 1 ? `${w.zahl.mal}x` : ''}${w.zahl.wert}` : '',
    w.dazu ? '+' : '',
    w.zahl?.je ? ` je ${w.zahl.je}` : '',
    w.alle ? ' alle' : '',
  ].join('')
const zeigt = (id: string, l?: Lauf, ziel?: number) => wirkungen(karte(id), false, l, ziel).map(kurz)
const echte = Object.values(KARTEN).filter((k) => k.name !== k.id)

describe('Wirkungen auf der kleinen Karte', () => {
  it('nennen das Wichtigste zuerst und Bedingtes zuletzt', () => {
    expect(zeigt('rempler')).toEqual(['schaden 13', 'markiert 1'])
    expect(zeigt('schuetteln')).toEqual(['schaden 6 alle', '?schutz 4'])
    expect(zeigt('imVorbeirennen')).toEqual(['schaden 4', 'schutz 3', 'schwung 3'])
    expect(zeigt('pirouette')).toEqual(['schaden 2 je schwung alle', 'pirouette'])
    expect(zeigt('schulterstoss')).toEqual(['schaden 4+', 'rempler'])
    expect(zeigt('deckenwurf')).toEqual(['schaden 2+ alle'])
    expect(zeigt('abklopfen')).toEqual(['schaden 9', '?schutz 5'])
    expect(zeigt('flohstich')).toEqual(['?selbstschaden 1'])
  })

  it('sind im Kampf ausgerechnet, und erfüllte Bedingungen gelten', () => {
    expect(zeigt('schuetteln', probe({ schwung: 0 }).l)).toEqual(['schaden 6 alle', '?schutz 4'])
    expect(zeigt('schuetteln', probe({ schwung: 6 }).l)).toEqual(['schaden 6 alle', 'schutz 4'])
    expect(zeigt('pirouette', probe({ schwung: 4 }).l)[0]).toBe('schaden 8 alle')
  })

  it('jede Karte hat höchstens drei, und nur reiner Schrott hat keine', () => {
    const leer: string[] = []
    for (const k of echte)
      for (const plus of [false, true]) {
        const w = wirkungen(k, plus)
        expect(w.length, k.id).toBeLessThanOrEqual(WIRKUNGEN_HOECHSTENS)
        if (w.length === 0) leer.push(k.id)
      }
    for (const id of leer) expect(['schrott', 'fluch'], id).toContain(karte(id).art)
  })

  it('jede Zahl steht auch im Text, und die Hauptzahl stimmt', () => {
    const p = probe({ schwung: 7, schutz: 12, zustaende: { biss: 2, flink: 1 } })
    for (const k of echte)
      for (const plus of [false, true])
        for (const l of [undefined, p.l]) {
          const text = kartentext(k, plus, l).map(alsText).join(' ')
          const zahlen = (text.match(/\d+/g) ?? []).map(Number)
          const alle = wirkungen(k, plus, l)
          for (const { zahl } of alle)
            // «Je 5 Schutz» rechnet die Marke im Kampf schon zusammen; ohne Kampf muss jede Zahl dastehen.
            if (zahl && !l) expect(zahlen, `${k.id}: ${text}`).toContain(Math.abs(zahl.wert))
          const haupt = kurzzahl(k, plus, l)
          if (haupt)
            expect(alle[0], k.id).toMatchObject({
              art: haupt.art,
              zahl: { wert: haupt.wert, basis: haupt.basis, mal: haupt.mal },
            })
        }
  })
})
