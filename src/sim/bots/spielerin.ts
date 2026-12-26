// Zwei feste Messlatten für Akt 1: Menschen, die nicht rechnen, sondern nach einfachen Regeln spielen. Sie sollen
// gleich bleiben, damit Messungen vergleichbar sind. Weg, Lohn und Stand entscheiden sie wie der Suchbot.
import { karte } from '../../daten/index.ts'
import { absichten, brauchtZiel, kostenVon, vorschau } from '../kampf.ts'
import { istRempler } from '../kartenart.ts'
import { lebende } from '../lage.ts'
import { erlaubt } from '../lauf.ts'
import type { Baustein, Befehl, Kampf, Karte, KarteDef, Lauf } from '../typen.ts'
import { istPirouette } from '../wirkung.ts'
import type { Bot } from './spiele.ts'
import { flach } from './mechanik.ts'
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

/** Karten, die zuerst etwas auf dem Tisch brauchen: Bälle holen, Echos wecken, ausbuddeln, kurzschliessen. Ohne das
 * bleiben sie liegen. Ronja hat keine davon. */
function lohntJetzt(k: Kampf, d: KarteDef, baelle = 2, nass = 4): boolean {
  const braucht = d.tu.flatMap((b) => {
    if (b.t === 'holen') return [(k.baelle?.length ?? 0) >= baelle]
    if (b.t === 'hallen') return [(k.echos?.length ?? 0) >= 1]
    if (b.t === 'ausbuddeln') return [(k.gruben?.length ?? 0) >= 1]
    if (b.t === 'kurzschluss') return [nassestes(k).nass >= nass]
    return []
  })
  // Was daneben noch Schaden oder Schutz macht, lohnt sich immer.
  const auchSonst = flach(d.tu).some((b) => b.t === 'schaden' || b.t === 'schutz' || b.t === 'ziehen')
  return braucht.length === 0 || auchSonst || braucht.some((ja) => ja)
}
const nassestes = (k: Kampf) =>
  lebende(k)
    .map((g) => ({ nr: g.nr, nass: g.zustaende.nass ?? 0 }))
    .sort((a, b) => b.nass - a.nass)[0]!

/** Vergraben wird, was am meisten kostet: Es kommt gratis und stärker wieder. */
function vergrabe(l: Lauf, befehle: Befehl[]): Befehl {
  const k = l.kampf!
  const kosten = (b: Befehl) =>
    b.art !== 'waehle'
      ? -1
      : b.nrn.reduce((s, nr) => {
          const c = [...k.hand, ...k.ablage].find((x) => x.nr === nr)
          return s + ((c && karte(c.id, c.plus).kosten) ?? -1)
        }, 0)
  return befehle.reduce((a, b) => (kosten(b) > kosten(a) ? b : a))
}

interface Moeglich {
  c: Karte
  d: KarteDef
  kosten: number
}

function imKampf(l: Lauf, art: Spielerin): Befehl {
  const k = l.kampf!
  const befehle = erlaubt(l)
  if (k.wahl) return k.wahl.tat === 'vergraben' ? vergrabe(l, befehle) : befehle[0]!
  const droht = [...absichten(l).values()].reduce(
    (s, a) => s + (a ? (a.treffer?.reduce((n, t) => n + t, 0) ?? a.schaden * a.mal) : 0),
    0,
  )
  const offen = droht - k.schutz

  const umsichtig = art === 'umsichtig'
  const not = l.kraft < l.maxKraft * (umsichtig ? 0.5 : 0.4) || (umsichtig && k.art === 'boss')
  const leckerli = befehle.find((b) => b.art === 'leckerli')
  if (leckerli && not && offen > 0) return leckerli

  const bezahlbar = k.hand.flatMap((c): Moeglich[] => {
    const kosten = kostenVon(l, c)
    const d = karte(c.id, c.plus)
    return kosten === null || kosten > k.puste || d.art === 'schrott' ? [] : [{ c, d, kosten }]
  })
  const spielbar = bezahlbar.filter((x) => lohntJetzt(k, x.d))
  const steht = lebende(k)
  const spiele = ({ c, d }: Moeglich, wen: number): Befehl => {
    const ziel = d.tu.some((b) => b.t === 'kurzschluss') ? nassestes(k).nr : wen
    return brauchtZiel(c) ? { art: 'spiele', nr: c.nr, ziel } : { art: 'spiele', nr: c.nr }
  }

  if (umsichtig)
    for (const x of spielbar)
      if (x.d.art === 'angriff')
        for (const { nr } of steht)
          if (vorschau(l, x.c.nr, nr).gegner.some((g) => g.nr === nr && g.ko)) return spiele(x, nr)

  const schwach = [...steht].sort((a, b) => a.kraft + a.schutz - b.kraft - b.schutz)[0]!
  const dreht = (x: Moeglich) => istPirouette(x.d)
  const deckt = (x: Moeglich) => nenntSchutz(x.d.tu) && vorschau(l, x.c.nr, schwach.nr).schutz > 0
  // Ein Rempler kostet den halben Schutz: erst, wenn der Rest noch reicht oder ohnehin zu wenig da ist.
  const gibtDeckungAuf = (x: Moeglich) => istRempler(x.d) && offen < 4 && offen + k.schutz / 2 >= 4
  const regeln: ((x: Moeglich) => boolean)[] = [
    (x) => x.kosten === 0 && !dreht(x),
    (x) => x.d.art === 'talent',
    (x) => offen >= 4 && (!dreht(x) || k.schwung >= 4) && deckt(x),
    (x) => k.schwung >= 5 && dreht(x) && x.d.art === 'angriff',
    (x) => x.d.art === 'angriff' && !dreht(x),
    (x) => !dreht(x) || k.schwung >= 3,
  ]
  for (const passt of regeln) {
    const [teuerste] = spielbar
      .filter((x) => passt(x) && !gibtDeckungAuf(x))
      .sort((a, b) => b.kosten - a.kosten)
    if (teuerste) return spiele(teuerste, schwach.nr)
  }
  // Bleibt Puste übrig, holt sie auch einen einzelnen Ball und nimmt wenig Nass.
  const rest = bezahlbar.find((x) => !lohntJetzt(k, x.d) && lohntJetzt(k, x.d, 1, 1))
  return rest ? spiele(rest, schwach.nr) : { art: 'zugEnde' }
}

export const spielerin = (art: Spielerin, geschmack = ''): Bot => ({
  waehle: (l) => (l.phase === 'kampf' ? imKampf(l, art) : unterwegs(l, { neigung: 'frei', geschmack })),
})
