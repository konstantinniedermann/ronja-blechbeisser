// Wort und Symbol gehören fest zusammen: auf der kleinen Karte, im Kartentext und in der Hilfe.
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { KARTEN, ZUSTAENDE } from '../../src/daten/index.ts'
import { wirkungen, WIRKUNGEN_HOECHSTENS } from '../../src/daten/kartentext.ts'
import { symbolpfad } from '../../src/ui/bild.ts'
import {
  begriffssymbol,
  EIGENHEITEN,
  kartenworte,
  randzeichen,
  wirkungssymbol,
} from '../../src/ui/kartenzeichen.ts'

const symbole = (id: string, plus = false) => {
  const d = KARTEN[id]!
  const r = randzeichen(d, plus, wirkungen(d, plus))
  return { kann: r.wirkungen.map(wirkungssymbol), dazu: r.eigenheiten }
}

describe('Eigenheiten der Hunde auf der kleinen Karte', () => {
  it('jede Karte, deren Text davon spricht, trägt das Zeichen genau einmal', () => {
    for (const { id } of Object.values(KARTEN))
      for (const plus of [false, true]) {
        const { kann, dazu } = symbole(id, plus)
        expect(kann.length + dazu.length, id).toBeLessThanOrEqual(WIRKUNGEN_HOECHSTENS)
        const worte = kartenworte(KARTEN[id]!, plus)
        for (const reihe of EIGENHEITEN) {
          const zeichen = reihe.map(begriffssymbol)
          const da = (s: string[]) => s.some((x) => zeichen.includes(x))
          const gemeint = reihe.some((w) => worte.has(w))
          expect(da(kann) !== da(dazu), `${id}${plus ? '+' : ''}: ${reihe[0]}`).toBe(gemeint)
        }
      }
  })
  it('wer rempelt, entlädt, kurzschliesst oder hallt, zeigt genau dieses Zeichen', () => {
    for (const { id } of Object.values(KARTEN))
      for (const plus of [false, true])
        for (const wort of ['rempeln', 'entladen', 'kurzschluss', 'echo'])
          if (kartenworte(KARTEN[id]!, plus).has(wort)) {
            const { kann, dazu } = symbole(id, plus)
            expect([...kann, ...dazu], `${id}: ${wort}`).toContain(begriffssymbol(wort))
          }
  })
  it('Beispiele', () => {
    expect(symbole('schulterstoss')).toEqual({ kann: ['art_angriff', 'wucht'], dazu: [] })
    expect(symbole('uebergewicht').dazu).toEqual(['wucht'])
    expect(symbole('refrain').dazu).toEqual(['echo'])
    expect(symbole('schwerpunkt').dazu).toEqual(['mauer'])
    expect(symbole('ueberschlag')).toEqual({ kann: ['art_angriff', 'puste'], dazu: ['schwung'] })
    expect(symbole('schnapper').dazu).toEqual([])
  })
})

it('Schutz, Hunde-Eigenheiten und alle erklärten Zustände haben ein Symbol, und die Datei gibt es', () => {
  const erklaert = Object.values(ZUSTAENDE).flatMap((d) => (d.erklaerung ? [d.id] : []))
  for (const id of ['schutz', 'puste', 'verbraucht', ...EIGENHEITEN.flat(), ...erklaert]) {
    const name = begriffssymbol(id)
    expect(name, id).not.toBeNull()
    expect(existsSync(join(import.meta.dirname, '../../public', symbolpfad(name!))), id).toBe(true)
  }
  expect(begriffssymbol('angeboren')).toBeNull()
})
