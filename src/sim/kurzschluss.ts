// Yuki: Ein Kurzschluss verbraucht das Nass am Ziel, der Schaden springt auf alle nassen Maschinen über.
import { type Lage, lebende, melde } from './lage.ts'
import { hatZustand, regel, regelHoechstens } from './rechnen.ts'
import { reiheEin } from './schritte.ts'
import { ersterAngriffVorbei, greifeAn, setzeZustand, verletze } from './treffer.ts'
import type { Auftrag, Baustein } from './typen.ts'

/** `verstaerke`: Fundstück, Echo und Rückweg, vor Biss und so weiter */
export function kurzschluss(
  x: Lage,
  b: Extract<Baustein, { t: 'kurzschluss' }>,
  wert: number,
  a: Auftrag,
  verstaerke: (n: number) => number,
): void {
  // Wen es trifft, steht vor dem ersten Schlag fest.
  const nasse = lebende(x.k).filter((g) => hatZustand(g, 'nass'))
  const ziele = b.ziel === 'alle' ? nasse : nasse.filter((g) => g.nr === a.ziel)
  const jeNass = wert + regel(x.l, 'kurzschlussPlus')
  let geschlagen = false
  for (const z of ziele) {
    const nass = z.zustaende.nass ?? 0
    if (z.kraft <= 0 || nass === 0) continue
    const haelfte = b.rest === 'haelfte' ? Math.floor(nass / 2) : 0
    const getroffen = nasse.filter((g) => g.kraft > 0)
    melde(x, { art: 'kurzschluss', ziel: z.nr, nass, getroffen: getroffen.map((g) => g.nr) })
    setzeZustand(x, z, 'nass', Math.min(nass, Math.max(haelfte, regelHoechstens(x.l, 'nassRest'))))
    for (const g of getroffen) {
      if (x.ende) return
      if (g.kraft <= 0) continue
      const schaden = verstaerke(nass * jeNass)
      if (a.karte) greifeAn(x, g, schaden, !geschlagen)
      else verletze(x, g, schaden, 'sonst')
    }
    if (a.karte) ersterAngriffVorbei(x)
    geschlagen = true
  }
  if (geschlagen) reiheEin(x, { art: 'haken', wann: 'kurzschluss' }, a.ziel)
}
