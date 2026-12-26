// Was gehört welchem Hund? Die gemeinsamen Tests prüfen Mengen und Wortlaut nur für das Übrige; jeder Hund prüft seine
// Inhalte in hunde/<hund>.test.ts selbst. So ändern sechs Hunde nie dieselbe Testdatei.
import * as ava from '../../src/daten/hunde/ava.ts'
import * as gaius from '../../src/daten/hunde/gaius.ts'
import * as hera from '../../src/daten/hunde/hera.ts'
import * as ivy from '../../src/daten/hunde/ivy.ts'
import * as tschiggi from '../../src/daten/hunde/tschiggi.ts'
import * as yuki from '../../src/daten/hunde/yuki.ts'
import type { Baustein, KarteDef } from '../../src/sim/typen.ts'

export const HUNDE = { gaius, hera, yuki, ivy, ava, tschiggi }
export type Hundename = keyof typeof HUNDE
export type Hundedatei = (typeof HUNDE)[Hundename]

const eigene = new Set<object>(
  Object.values(HUNDE).flatMap((h): object[] => [...h.KARTEN, ...h.RELIKTE, ...h.LECKERLI, ...h.ZUSTAENDE]),
)
/** Gehört einem der sechs Hunde */
export const istEigen = (d: object | undefined): boolean => d !== undefined && eigene.has(d)
/** Inhalte ohne die der sechs Hunde und ohne Proben (deren Name ist ihre Kennung) */
export const gemeinsame = <T extends { id: string; name: string }>(tafel: Record<string, T>): T[] =>
  Object.values(tafel).filter((d) => d.name !== d.id && !eigene.has(d))

/** Alle Bausteine samt denen in Verzweigungen */
export const flach = (tu: readonly Baustein[]): Baustein[] =>
  tu.flatMap((b) => [
    b,
    ...(b.t === 'entladen' || b.t === 'rempeln' ? flach(b.tu) : []),
    ...(b.t === 'wenn' ? [...flach(b.dann), ...flach(b.sonst ?? [])] : []),
  ])
export const bausteineVon = (k: KarteDef): Baustein[] =>
  flach([
    ...k.tu,
    ...(k.rueckweg ?? []),
    ...(k.plus?.tu ?? []),
    ...(k.plus?.rueckweg ?? []),
    ...(k.beimZiehen ?? []),
    ...(k.zugEndeHand ?? []),
  ])

/** Zeilen nach dem Umbruch an Wortgrenzen */
export function umbruch(texte: string[], breite = 34): string[] {
  return texte.flatMap((text) => {
    const fertig: string[] = []
    let zeile = ''
    for (const wort of text.split(' ')) {
      if (zeile && zeile.length + 1 + wort.length > breite) {
        fertig.push(zeile)
        zeile = wort
      } else zeile = zeile ? `${zeile} ${wort}` : wort
    }
    return [...fertig, zeile]
  })
}
