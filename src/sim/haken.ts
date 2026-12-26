// Haken von Zuständen, Talenten und Relikten auslösen. Zähler liegen in kampf.haken.
import { GEBIETE, RELIKTE, ZUSTAENDE } from '../daten/index.ts'
import { type Lage, melde } from './lage.ts'
import { erfuellt } from './rechnen.ts'
import type { Anlass, Baustein, Haken, Kartenart } from './typen.ts'
import { fuehre } from './wirkung.ts'

/** Harte Grenzen gegen Ketten, die sich selbst auslösen: je Befehl und in der Tiefe. Danach bleibt es still. */
const HAKEN_JE_BEFEHL = 400
const TIEFE = 24

export interface Umstand {
  art?: Kartenart
  ziel?: number | null
}

/** Zuerst Zustände und Talente, dann Relikte in der Reihenfolge des Erhalts, zuletzt der Ort. */
export function loeseAus(x: Lage, wann: Anlass, u: Umstand = {}): void {
  if (x.ende) return
  const { k, l } = x
  for (const id of Object.keys(k.zustaende)) {
    const haken = ZUSTAENDE[id]?.haken
    if (!haken) continue
    haken.forEach((h, i) => {
      if (h.wann === wann) pruefe(x, h, 'zustand', id, `z:${id}:${i}`, k.zustaende[id] ?? 0, u)
    })
  }
  for (const r of l.relikte) {
    const haken = RELIKTE[r.id]?.haken
    if (!haken) continue
    haken.forEach((h, i) => {
      if (h.wann !== wann) return
      const schluessel = `r:${r.id}:${i}`
      pruefe(x, h, 'relikt', r.id, schluessel, 1, u)
      if (h.jede) r.stand = k.haken[schluessel] ?? 0
    })
  }
  if (!l.gebiet) return
  GEBIETE[l.gebiet]?.haken?.forEach((h, i) => {
    if (h.wann === wann) pruefe(x, h, 'ort', l.gebiet as string, `o:${l.gebiet}:${i}`, 1, u)
  })
}

function pruefe(
  x: Lage,
  h: Haken,
  quelle: 'relikt' | 'zustand' | 'ort',
  id: string,
  schluessel: string,
  stapel: number,
  u: Umstand,
): void {
  if (x.ende || stapel <= 0 || (h.art && h.art !== u.art)) return
  const ziel = u.ziel ?? null
  if (wirktNichts(x, h.tu, ziel, stapel)) return
  if (x.haken >= HAKEN_JE_BEFEHL || x.tiefe >= TIEFE) return
  const zaehler = x.k.haken
  if (h.jede) {
    const stand = (zaehler[schluessel] ?? 0) + 1
    zaehler[schluessel] = stand % h.jede
    if (stand < h.jede) return
  } else if (h.nurErste) {
    if (zaehler[schluessel]) return
    zaehler[schluessel] = 1
  } else if (h.jeZugEinmal) {
    if (zaehler[schluessel] === x.k.runde) return
    zaehler[schluessel] = x.k.runde
  }
  x.haken++
  x.tiefe++
  melde(x, { art: 'ausgeloest', quelle, id })
  fuehre(x, { tu: h.tu, plus: false, ziel, schwung: null, stapel })
  x.tiefe--
}

/** Steht alles unter Bedingungen, die gerade nicht erfüllt sind, löst der Haken gar nicht erst aus. */
function wirktNichts(x: Lage, tu: Baustein[], ziel: number | null, stapel: number): boolean {
  return tu.every((b) => b.t === 'wenn' && !b.sonst && !erfuellt(x.l, b.bed, { ziel, schwung: null, stapel }))
}
