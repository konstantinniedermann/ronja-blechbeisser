// Hera: die Bälle, die bei einer Maschine liegen. Aussehen in hera.css.
import { symbol } from '../../bild.ts'
import { el } from '../../dom.ts'

/** Höhe der Reihe, wie in hera.css */
export const BALL_H = 24

/** Bälle, die bei einer Maschine liegen. Ab dem vierten steht die Zahl da. */
export function zeichneBaelle(e: HTMLElement, n: number): void {
  if (e.dataset.n === String(n)) return
  e.dataset.n = String(n)
  e.replaceChildren(
    ...Array.from({ length: n > 3 ? 1 : n }, () => symbol('ball')),
    ...(n > 3 ? [el('b', '', n)] : []),
  )
}
