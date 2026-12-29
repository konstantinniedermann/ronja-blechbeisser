// Wort und Symbol gehören fest zusammen: auf der kleinen Karte, im Kartentext und in der Hilfe.
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { KARTEN, ZUSTAENDE } from '../../src/daten/index.ts'
import { wirkungen } from '../../src/daten/kartentext.ts'
import { symbolpfad } from '../../src/ui/bild.ts'
import {
  begriffssymbol,
  EIGENHEITEN,
  eigenheitssymbole,
  kartenworte,
  wirkungssymbol,
} from '../../src/ui/kartenzeichen.ts'

const symbole = (id: string, plus = false) => {
  const d = KARTEN[id]!
  const links = wirkungen(d, plus)
  return { links: links.map(wirkungssymbol), rechts: eigenheitssymbole(d, plus, links) }
}

describe('Eigenheiten der Hunde auf der kleinen Karte', () => {
  it('jede Karte, deren Text davon spricht, trägt das Zeichen genau auf einer Seite', () => {
    for (const { id } of Object.values(KARTEN))
      for (const plus of [false, true]) {
        const { links, rechts } = symbole(id, plus)
        const worte = kartenworte(KARTEN[id]!, plus)
        for (const reihe of EIGENHEITEN) {
          const zeichen = reihe.map(begriffssymbol)
          const da = (s: string[]) => s.some((x) => zeichen.includes(x))
          const gemeint = reihe.some((w) => worte.has(w))
          expect(da(links) !== da(rechts), `${id}${plus ? '+' : ''}: ${reihe[0]}`).toBe(gemeint)
        }
      }
  })
  it('wer rempelt, entlädt, kurzschliesst oder hallt, zeigt genau dieses Zeichen', () => {
    for (const { id } of Object.values(KARTEN))
      for (const plus of [false, true])
        for (const wort of ['rempeln', 'entladen', 'kurzschluss', 'echo'])
          if (kartenworte(KARTEN[id]!, plus).has(wort)) {
            const { links, rechts } = symbole(id, plus)
            expect([...links, ...rechts], `${id}: ${wort}`).toContain(begriffssymbol(wort))
          }
  })
  it('Beispiele', () => {
    expect(symbole('schulterstoss')).toEqual({ links: ['art_angriff', 'wucht'], rechts: [] })
    expect(symbole('uebergewicht').rechts).toEqual(['wucht'])
    expect(symbole('refrain').rechts).toEqual(['echo'])
    expect(symbole('schnapper').rechts).toEqual([])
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
