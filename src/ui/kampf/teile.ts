// Kleine Anzeigen der Bühne: Balken mit Vorschau, Schwungleiste, Zustände.
import { ZUSTAENDE } from '../../daten/index.ts'
import { symbol, zustandssymbol } from '../bild.ts'
import { el, schreibe } from '../dom.ts'
import { KAMPF } from '../texte.ts'

export interface Verlust {
  kraft: number
  schutz: number
  ko: boolean
}

/** Balken für Kraft und Schutz. Die Vorschau zeigt gestreift, was gleich fehlt. */
export function erstelleBalken(klasse = '') {
  const spur = el('span', 'spur')
  const fuell = el('span', 'fuell')
  const verlust = el('span', { klasse: 'verlust', attr: { hidden: true } })
  const text = el('span', 'balken-text')
  const schutzzahl = el('span', '')
  const schutz = el('span', { klasse: 'balken-schutz', attr: { hidden: true } }, symbol('schutz'), schutzzahl)
  const e = el(
    'span',
    { klasse: `balken ${klasse}`.trim() },
    el('span', 'rille', spur, fuell, verlust, text),
    schutz,
  )
  let jetzt = { kraft: 0, max: 1, schutz: 0 }
  let vor: Verlust | null = null

  function zeichne() {
    const teil = (n: number) => Math.max(0, Math.min(1, n / jetzt.max)) * 100
    const lage = `translateX(${teil(jetzt.kraft) - 100}%)`
    fuell.style.transform = lage
    spur.style.transform = lage
    const rest = Math.max(0, jetzt.kraft - (vor?.kraft ?? 0))
    verlust.hidden = !vor?.kraft
    verlust.style.left = `${teil(rest)}%`
    verlust.style.width = `${teil(jetzt.kraft) - teil(rest)}%`
    e.classList.toggle('mit-schutz', jetzt.schutz > 0)
    e.classList.toggle('vorschau', Boolean(vor && (vor.kraft || vor.schutz)))
    schutz.hidden = jetzt.schutz <= 0
    const schutzRest = jetzt.schutz - (vor?.schutz ?? 0)
    schreibe(schutzzahl, vor?.schutz ? schutzRest : jetzt.schutz)
    schreibe(
      text,
      vor?.ko ? KAMPF.ko : vor?.kraft ? `${jetzt.kraft} → ${rest}` : `${jetzt.kraft}/${jetzt.max}`,
    )
  }
  return {
    e,
    setze(kraft: number, max: number, schutzwert: number) {
      jetzt = { kraft, max: Math.max(1, max), schutz: schutzwert }
      zeichne()
    },
    vorschau(v: Verlust | null) {
      vor = v
      zeichne()
    },
  }
}
export type Balken = ReturnType<typeof erstelleBalken>

const IN_FAHRT = 5
export function erstelleSchwungleiste() {
  const striche = Array.from({ length: 10 }, (_, i) => el('i', i + 1 === IN_FAHRT ? 'schwelle' : ''))
  const zahl = el('b', '')
  const e = el(
    'span',
    { klasse: 'schwungleiste', attr: { role: 'img' } },
    symbol('schwung'),
    el('span', 'striche', ...striche),
    zahl,
  )
  return {
    e,
    setze(n: number) {
      striche.forEach((s, i) => s.classList.toggle('an', i < n))
      const fahrt = n >= IN_FAHRT
      e.classList.toggle('fahrt', fahrt)
      e.setAttribute('aria-label', KAMPF.schwung(n, fahrt))
      schreibe(zahl, n)
    },
  }
}

/** Breite einer Marke samt Abstand: Symbol, dann je Ziffer 9 Pixel */
const markenbreite = (id: string, n: number) => 21 + (ZUSTAENDE[id]?.fest ? 0 : 9 * String(n).length)
/** Breite von «+3» */
const MEHR = 25

/** Zustände als Symbole mit Höhe, `vorn` zuerst. Was nicht Platz hat, zählt die letzte Marke zusammen; eine steht immer
 * ganz da. */
export function zeichneZustaende(
  e: HTMLElement,
  zustaende: Record<string, number>,
  o: { marken: number; breite?: number; vorn?: string | undefined },
): void {
  const { marken, breite = Infinity, vorn } = o
  const alle = Object.entries(zustaende)
    .filter(([, n]) => n > 0)
    .sort(([a], [b]) => Number(b === vorn) - Number(a === vorn))
  const passt = (k: number) =>
    k + (k < alle.length ? 1 : 0) <= marken &&
    alle.slice(0, k).reduce((s, [id, n]) => s + markenbreite(id, n), k < alle.length ? MEHR : -3) <= breite
  let k = alle.length
  while (k > 1 && !passt(k)) k--
  const stand = `${k}|${alle.join()}`
  if (e.dataset.stand === stand) return
  e.dataset.stand = stand
  e.replaceChildren(
    ...alle.slice(0, k).map(([id, n]) => {
      const d = ZUSTAENDE[id]
      return el(
        'span',
        { klasse: `zustand ${d?.art ?? ''}`, attr: { 'data-z': id, title: d?.name } },
        symbol(zustandssymbol(id), '', d?.name ?? id),
        d?.fest ? null : String(n),
      )
    }),
    ...(k < alle.length ? [el('span', 'zustand mehr', `+${alle.length - k}`)] : []),
  )
}
