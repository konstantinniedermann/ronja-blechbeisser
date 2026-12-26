// Zwei feste Messlatten für Akt 1: Menschen, die nicht rechnen, sondern nach einfachen Regeln spielen. Sie sollen
// gleich bleiben, damit Messungen vergleichbar sind. Weg, Lohn und Stand entscheiden sie wie der Suchbot.
import { karte } from '../../daten/index.ts'
import { absichten, brauchtZiel, kostenVon, vorschau } from '../kampf.ts'
import { lebende } from '../lage.ts'
import { erlaubt } from '../lauf.ts'
import type { Baustein, Befehl, Karte, KarteDef, Lauf } from '../typen.ts'
import { istPirouette } from '../wirkung.ts'
import type { Bot } from './spiele.ts'
import { unterwegs } from './unterwegs.ts'

/** 'einfach': deckt ab 4 ungedecktem Schaden, greift sonst an, Leckerli erst in Not.
 * 'umsichtig': schaltet zudem aus, was eine Karte schafft, und isst Leckerli beim Boss und ab halber Kraft. */
export type Spielerin = 'einfach' | 'umsichtig'

/** Ob irgendwo auf der Karte Schutz steht. Ob er jetzt auch kommt, sagt erst die Vorschau. */
const nenntSchutz = (tu: readonly Baustein[]): boolean =>
  tu.some(
    (b) =>
      b.t === 'schutz' ||
      ((b.t === 'entladen' || b.t === 'rempeln') && nenntSchutz(b.tu)) ||
      (b.t === 'wenn' && (nenntSchutz(b.dann) || nenntSchutz(b.sonst ?? []))),
  )

interface Moeglich {
  c: Karte
  d: KarteDef
  kosten: number
}

function imKampf(l: Lauf, art: Spielerin): Befehl {
  const k = l.kampf!
  const befehle = erlaubt(l)
  if (k.wahl) return befehle[0]!
  const droht = [...absichten(l).values()].reduce(
    (s, a) => s + (a ? (a.treffer?.reduce((n, t) => n + t, 0) ?? a.schaden * a.mal) : 0),
    0,
  )
  const offen = droht - k.schutz

  const umsichtig = art === 'umsichtig'
  const not = l.kraft < l.maxKraft * (umsichtig ? 0.5 : 0.4) || (umsichtig && k.art === 'boss')
  const leckerli = befehle.find((b) => b.art === 'leckerli')
  if (leckerli && not && offen > 0) return leckerli

  const spielbar = k.hand.flatMap((c): Moeglich[] => {
    const kosten = kostenVon(l, c)
    const d = karte(c.id, c.plus)
    return kosten === null || kosten > k.puste || d.art === 'schrott' ? [] : [{ c, d, kosten }]
  })
  const steht = lebende(k)
  const spiele = ({ c }: Moeglich, ziel: number): Befehl =>
    brauchtZiel(c) ? { art: 'spiele', nr: c.nr, ziel } : { art: 'spiele', nr: c.nr }

  if (umsichtig)
    for (const x of spielbar)
      if (x.d.art === 'angriff')
        for (const { nr } of steht)
          if (vorschau(l, x.c.nr, nr).gegner.some((g) => g.nr === nr && g.ko)) return spiele(x, nr)

  const schwach = [...steht].sort((a, b) => a.kraft + a.schutz - b.kraft - b.schutz)[0]!
  const dreht = (x: Moeglich) => istPirouette(x.d)
  const deckt = (x: Moeglich) => nenntSchutz(x.d.tu) && vorschau(l, x.c.nr, schwach.nr).schutz > 0
  const regeln: ((x: Moeglich) => boolean)[] = [
    (x) => x.kosten === 0 && !dreht(x),
    (x) => x.d.art === 'talent',
    (x) => offen >= 4 && (!dreht(x) || k.schwung >= 4) && deckt(x),
    (x) => k.schwung >= 5 && dreht(x) && x.d.art === 'angriff',
    (x) => x.d.art === 'angriff' && !dreht(x),
    (x) => !dreht(x) || k.schwung >= 3,
  ]
  for (const passt of regeln) {
    const [teuerste] = spielbar.filter(passt).sort((a, b) => b.kosten - a.kosten)
    if (teuerste) return spiele(teuerste, schwach.nr)
  }
  return { art: 'zugEnde' }
}

export const spielerin = (art: Spielerin, geschmack = ''): Bot => ({
  waehle: (l) => (l.phase === 'kampf' ? imKampf(l, art) : unterwegs(l, { neigung: 'frei', geschmack })),
})
