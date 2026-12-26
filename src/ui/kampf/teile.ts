// Kleine Anzeigen der Bühne: Balken mit Vorschau, Schwungleiste, Zustände.
import { ZUSTAENDE } from '../../daten/index.ts'
import { symbol } from '../bild.ts'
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

/** Bälle, die vor einer Maschine liegen. Ab dem vierten steht die Zahl da. */
export function zeichneBaelle(e: HTMLElement, n: number): void {
  if (e.dataset.n === String(n)) return
  e.dataset.n = String(n)
  e.replaceChildren(
    ...Array.from({ length: n > 3 ? 1 : n }, () => symbol('ball')),
    ...(n > 3 ? [el('b', '', n)] : []),
  )
}

/** Frost einer Maschine, gefüllt bis zur Schwelle. So breit wie zwei Zustände. */
function thermometer(frost: number, schwelle: number): HTMLElement {
  return el(
    'span',
    { klasse: 'thermometer', attr: { 'data-z': 'frost' } },
    symbol('zustand_frost', '', ZUSTAENDE.frost?.name ?? ''),
    el(
      'span',
      'thermometer-rohr',
      el('i', { stil: { transform: `translateX(${Math.min(1, frost / schwelle) * 100 - 100}%)` } }),
      el('b', '', `${frost}/${schwelle}`),
    ),
  )
}
/** Marken, deren Platz das Thermometer braucht */
const THERMOMETER = 2

/** Zustände als Symbole mit Höhe. Was nicht Platz hat, zählt die letzte Marke zusammen. An Maschinen steht Frost zuerst,
 * als Thermometer. */
export function zeichneZustaende(
  e: HTMLElement,
  zustaende: Record<string, number>,
  platz: number,
  frost?: { schwelle: number; immer: boolean },
): void {
  const kalt = frost && (frost.immer || (zustaende.frost ?? 0) > 0)
  const alle = Object.entries(zustaende).filter(([z, n]) => n > 0 && !(kalt && z === 'frost'))
  const hoechstens = Math.max(1, kalt ? platz - THERMOMETER : platz)
  const stand = `${hoechstens}|${alle.join()}|${kalt ? `${zustaende.frost ?? 0}/${frost.schwelle}` : ''}`
  if (e.dataset.stand === stand) return
  e.dataset.stand = stand
  const zeigt = alle.length > hoechstens ? alle.slice(0, hoechstens - 1) : alle
  e.replaceChildren(
    ...(kalt ? [thermometer(zustaende.frost ?? 0, frost.schwelle)] : []),
    ...zeigt.map(([id, n]) => {
      const d = ZUSTAENDE[id]
      return el(
        'span',
        { klasse: `zustand ${d?.art ?? ''}`, attr: { 'data-z': id, title: d?.name } },
        symbol(`zustand_${id}`, '', d?.name ?? id),
        d?.fest ? null : String(n),
      )
    }),
    ...(zeigt.length < alle.length ? [el('span', 'zustand mehr', `+${alle.length - zeigt.length}`)] : []),
  )
}
