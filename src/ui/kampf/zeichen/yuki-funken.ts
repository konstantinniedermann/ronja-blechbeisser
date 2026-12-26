// Yuki: Funken zwischen den Maschinen, die ein Kurzschluss trifft. Aussehen in yuki.css.
import { karte as karteDef } from '../../../daten/index.ts'
import { lebende } from '../../../sim/lage.ts'
import { vorschau, type Vorschau } from '../../../sim/kampf.ts'
import type { Baustein, Karte, Lauf } from '../../../sim/typen.ts'
import type { Bewegung } from '../bewegung.ts'
import type { Punkt } from '../hand.ts'
import { symbol } from '../../bild.ts'
import { el } from '../../dom.ts'
import { ZEICHEN } from '../../texte.ts'

const hatKurzschluss = (tu: readonly Baustein[]): boolean =>
  tu.some(
    (b) =>
      b.t === 'kurzschluss' ||
      ((b.t === 'entladen' || b.t === 'rempeln') && hatKurzschluss(b.tu)) ||
      (b.t === 'wenn' && (hatKurzschluss(b.dann) || hatKurzschluss(b.sonst ?? []))),
  )

/** Wen die gewählte Karte über Funken verbindet. Ohne Ziel (`v` fehlt) alle nassen. */
export function verbundene(l: Lauf, c: Karte, v: Vorschau | null): number[] {
  if (!l.kampf || !hatKurzschluss(karteDef(c.id, c.plus).tu)) return []
  if (v) return v.gegner.filter((g) => g.kraft + g.schutz > 0).map((g) => g.nr)
  return lebende(l.kampf)
    .filter((g) => (g.zustaende.nass ?? 0) > 0)
    .map((g) => g.nr)
}

/** Vor der Wahl des Ziels: was ein Schlag auf jede Maschine an allen zusammen anrichtet, auch am Schutz. Leer bei Karten
 * ohne Kurzschluss. */
export function schlaege(l: Lauf, c: Karte): Map<number, number> {
  if (!l.kampf || !hatKurzschluss(karteDef(c.id, c.plus).tu)) return new Map()
  return new Map(
    lebende(l.kampf).map(({ nr }) => [
      nr,
      vorschau(l, c.nr, nr).gegner.reduce((summe, g) => summe + g.kraft + g.schutz, 0),
    ]),
  )
}

/** Marke in der Zeile der Zustände. Ohne `summe` verschwindet sie. */
export function zeigeSchlag(maschine: HTMLElement, zeile: HTMLElement, summe: number | undefined): void {
  zeile.querySelector('.schlag')?.remove()
  zeile.classList.toggle('mit-schlag', summe !== undefined)
  if (summe === undefined) return maschine.removeAttribute('aria-description')
  zeile.append(el('span', `schlag${summe ? '' : ' nichts'}`, symbol('gewitter'), el('b', '', summe)))
  maschine.setAttribute('aria-description', ZEICHEN.yuki.schlag(summe))
}

/** So weit neben und über der Mitte ihrer Absicht laufen die Funken an einer trockenen Maschine vorbei. */
const BOGEN = { x: 38, y: 21 }
/** Von der ersten bis zur letzten Getroffenen. Wer dazwischen trocken ist, wird sichtbar umgangen. */
export function leitung(maschinen: (Punkt & { dran: boolean })[]): Punkt[] {
  const von = maschinen.findIndex((m) => m.dran)
  const bis = maschinen.findLastIndex((m) => m.dran)
  return maschinen
    .slice(Math.max(0, von), bis + 1)
    .flatMap(({ x, y, dran }) =>
      dran ? [{ x, y }] : [-1, 1].map((s) => ({ x: x + s * BOGEN.x, y: y - BOGEN.y })),
    )
}

/** Zickzack durch alle Punkte, bei gleichen Punkten immer gleich */
export function blitzpfad(punkte: Punkt[]): string {
  return punkte
    .map((p, i) => {
      const von = punkte[i - 1]
      if (!von) return `M${Math.round(p.x)} ${Math.round(p.y)}`
      const [dx, dy] = [p.x - von.x, p.y - von.y]
      const lang = Math.hypot(dx, dy) || 1
      return [1, 2, 3, 4, 5, 6]
        .map((n) => {
          const quer = n === 6 ? 0 : (n % 2 ? 1 : -1) * (5 + ((n * 3 + i) % 4))
          const x = von.x + (dx * n) / 6 - (dy / lang) * quer
          const y = von.y + (dy * n) / 6 + (dx / lang) * quer
          return `L${Math.round(x)} ${Math.round(y)}`
        })
        .join('')
    })
    .join('')
}

const NS = 'http://www.w3.org/2000/svg'
export function erstelleFunken(wohin: HTMLElement) {
  const e = document.createElementNS(NS, 'svg')
  e.setAttribute('class', 'k-funken')
  e.setAttribute('aria-hidden', 'true')
  const pfade = ['rand', 'kern'].map((klasse) => {
    const p = document.createElementNS(NS, 'path')
    p.setAttribute('class', klasse)
    return p
  })
  e.append(...pfade)
  wohin.append(e)
  function zeige(punkte: Punkt[]) {
    e.classList.toggle('an', punkte.length > 1)
    const d = blitzpfad(punkte)
    for (const p of pfade) p.setAttribute('d', d)
  }
  let laeuft = 0
  return {
    /** Bleibt stehen, bis das Nächste kommt; leer räumt alles weg. */
    zeige,
    /** Zuckt einmal auf. Mehrere hintereinander teilen sich die Funken, das letzte räumt sie weg. */
    zucke(punkte: Punkt[], bewegung: Bewegung) {
      zeige(punkte)
      const dieser = ++laeuft
      bewegung.spiele(e, [{ opacity: 1 }, { opacity: 0.4 }, { opacity: 1 }, { opacity: 0 }], 380, {
        art: 'blitz',
        danach: () => {
          if (dieser === laeuft) zeige([])
        },
      })
    },
  }
}
export type Funken = ReturnType<typeof erstelleFunken>
