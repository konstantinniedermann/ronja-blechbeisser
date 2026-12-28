// Ein offener Marktstand, wie ihn das Spiel vor der Stufe `stand` und den neuen Preisen geschrieben hat. Er lädt unverändert,
// verkauft zu seinen alten Preisen, und der nächste Stand ist neu.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { relikt } from '../../src/daten/index.ts'
import { erhalteRelikt } from '../../src/sim/orte.ts'
import { tu } from '../../src/sim/lauf.ts'
import type { Lauf } from '../../src/sim/typen.ts'
import { erstelleSpeicher, SCHLUESSEL } from '../../src/ui/speicher.ts'

const datei = JSON.parse(
  readFileSync(join(import.meta.dirname, '../fixtures/vor-haendler/stand.json'), 'utf8'),
) as Record<string, { lauf: Lauf }>

function lade(): Lauf {
  const daten = new Map(Object.entries(datei).map(([k, w]) => [k, JSON.stringify(w)]))
  const s = erstelleSpeicher({
    ablage: () => ({ getItem: (k) => daten.get(k) ?? null, setItem: (k, w) => void daten.set(k, w) }),
    fenster: new EventTarget(),
  })
  const geladen = s.ladeLauf() as { lauf: Lauf }
  expect(geladen).toEqual({ lauf: datei[SCHLUESSEL.lauf]!.lauf })
  return geladen.lauf
}

it('lädt, verkauft jede Ware zum alten Preis und geht weiter', () => {
  const l = { ...lade(), knochen: 5000 }
  expect(l.phase).toBe('stand')
  const { waren } = l.stand!
  expect(waren.filter((w) => w.art === 'relikt' && relikt(w.id).stufe !== 'stand')).toHaveLength(3)
  waren.forEach((w, i) => {
    if (w.art === 'leckerli') return
    expect(tu(l, { art: 'kaufe', was: `${i}` }).lauf.knochen).toBe(5000 - w.preis)
  })
  expect(tu(l, { art: 'weiter' }).lauf.phase).toBe('weg')
})

it('Rabattmarken wirken auch auf den alten Stand', () => {
  const l = structuredClone(lade())
  const vorher = l.stand!.waren.map((w) => w.preis)
  erhalteRelikt(l, 'rabattmarken', [])
  expect(l.stand!.waren.map((w) => w.preis)).toEqual(vorher.map((n) => Math.round((n * 70) / 100)))
})
