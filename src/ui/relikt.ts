// Rahmen der Relikte: Farbe und Form kommen allein aus der Stufe (karte.css, «Seltenheit»).
import { relikt } from '../daten/index.ts'
import type { ReliktDef } from '../sim/typen.ts'
import { symbol } from './bild.ts'
import { el } from './dom.ts'

/** Klassen für eine Kachel, die selbst der Rahmen ist */
export const reliktrahmen = (d: Pick<ReliktDef, 'stufe'>) => `reliktrahmen stufe-${d.stufe}`

/** Symbol im Rahmen seiner Stufe */
export const reliktbild = (id: string, klasse = ''): HTMLElement =>
  el('span', `reliktbild ${reliktrahmen(relikt(id))} ${klasse}`.trim(), symbol(`relikt_${id}`))
