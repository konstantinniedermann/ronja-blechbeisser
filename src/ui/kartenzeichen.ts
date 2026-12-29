// Welches Symbol für welches Wort steht. Kleine Karte, Kartentext, Erklärung und Hilfe fragen alle hier: Nur so lernt
// man Wort und Symbol zusammen.
import { ZUSTAENDE } from '../daten/index.ts'
import { kartentext, type Wirkung, WIRKUNGEN_HOECHSTENS } from '../daten/kartentext.ts'
import type { KarteDef } from '../sim/typen.ts'
import { zustandssymbol } from './bild.ts'

const WIRKUNGSSYMBOL: Record<Exclude<Wirkung['art'], 'zustand'>, string> = {
  schaden: 'art_angriff',
  schutz: 'schutz',
  ziehen: 'nachziehen',
  puste: 'puste',
  heilen: 'kraft',
  schwung: 'schwung',
  selbstschaden: 'kraft',
  pirouette: 'pirouette',
  rempler: 'wucht',
  holen: 'baelle',
  hallen: 'echo',
  ausbuddeln: 'schaufel',
  karte: 'deck',
  schrott: 'art_schrott',
  echo: 'echo',
  ball: 'ball',
  verbraucht: 'verbraucht',
  abwerfen: 'ablage',
  verbrauchen: 'verbraucht',
  aufDieHand: 'nase',
  ausbauen: 'stern',
  vergraben: 'huegel',
}
export const wirkungssymbol = (w: Wirkung): string =>
  w.art === 'zustand' ? zustandssymbol(w.z ?? '') : WIRKUNGSSYMBOL[w.art]

const BEGRIFFSSYMBOL: Record<string, string> = {
  kraft: 'kraft',
  puste: 'puste',
  schutz: 'schutz',
  angriff: 'art_angriff',
  trick: 'art_trick',
  talent: 'art_talent',
  schrott: 'art_schrott',
  fluch: 'art_fluch',
  verbraucht: 'verbraucht',
  ablage: 'ablage',
  nachziehstapel: 'nachziehen',
  schwung: 'schwung',
  inFahrt: 'schwung',
  entladen: 'pirouette',
  pirouette: 'pirouette',
  rempeln: 'wucht',
  wucht: 'wucht',
  standfest: 'mauer',
  ball: 'ball',
  rueckweg: 'baelle',
  kurzschluss: 'gewitter',
  schwelle: 'flocke',
  echo: 'echo',
  vergraben: 'huegel',
  vergraebtSich: 'huegel',
  fundstueck: 'huegel',
  ausbuddeln: 'schaufel',
}
/** Symbol eines Fachworts oder Zustands; null: Es hat keines, etwa «Angeboren». */
export const begriffssymbol = (id: string): string | null =>
  BEGRIFFSSYMBOL[id] ?? (id in ZUSTAENDE ? zustandssymbol(id) : null)

/** Die Eigenheiten der Hunde, je Reihe eine. Vorne steht das Wort, das am meisten sagt. */
export const EIGENHEITEN: readonly (readonly string[])[] = [
  ['entladen', 'pirouette', 'inFahrt', 'schwung'],
  ['rempeln', 'wucht'],
  ['standfest'],
  ['ball', 'rueckweg'],
  ['kurzschluss', 'nass'],
  ['eingefroren', 'frost', 'schwelle'],
  ['echo'],
  ['vergraben', 'vergraebtSich', 'ausbuddeln', 'fundstueck'],
]

/** Fachwörter im Text der Karte */
export const kartenworte = (d: KarteDef, plus: boolean): Set<string> =>
  new Set(kartentext(d, plus).flatMap((z) => z.flatMap((t) => (t.art === 'begriff' ? [t.id] : []))))

/**
 * Symbole der Eigenheiten, von denen der Kartentext spricht, die unter den gezeigten Wirkungen aber fehlen. So trägt jede
 * Karte, die etwa mit Rempeln zu tun hat, irgendwo dessen Zeichen, und keine trägt es doppelt.
 */
function eigenheitssymbole(d: KarteDef, plus: boolean, gezeigt: readonly Wirkung[]): string[] {
  const worte = kartenworte(d, plus)
  const da = new Set(gezeigt.map(wirkungssymbol))
  return EIGENHEITEN.flatMap((reihe) => {
    const wort = reihe.find((id) => worte.has(id))
    if (!wort || reihe.some((id) => da.has(begriffssymbol(id) ?? ''))) return []
    return [begriffssymbol(wort) ?? '']
  })
}

/**
 * Was am linken Rand der kleinen Karte steht, zusammen höchstens so viel wie sonst Wirkungen: Mehr hat dort nicht Platz,
 * und nur dieser Rand bleibt im Fächer sichtbar. Fehlt eine Eigenheit, weicht ihr die unwichtigste Wirkung.
 */
export function randzeichen(
  d: KarteDef,
  plus: boolean,
  alle: readonly Wirkung[],
): { wirkungen: Wirkung[]; eigenheiten: string[] } {
  for (let n = alle.length; n > 0; n--) {
    const wirkungen = alle.slice(0, n)
    const eigenheiten = eigenheitssymbole(d, plus, wirkungen)
    if (n + eigenheiten.length <= WIRKUNGEN_HOECHSTENS) return { wirkungen, eigenheiten }
  }
  return { wirkungen: [], eigenheiten: eigenheitssymbole(d, plus, []) }
}
