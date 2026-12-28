// Attribute auf der Bühne: das Schild mit den Wörtern, ihr Zeichen und wer am Rundenende den anderen hilft.
import { attribut } from '../../daten/index.ts'
import type { AttributDef, Ereignis, Gegner, MaschinenBaustein } from '../../sim/typen.ts'
import { el } from '../dom.ts'

/** ▼ schwächt, ▲ stärkt, zwei verbundene Punkte helfen den anderen: ohne Farbe zu unterscheiden. Aussehen in kampf.css */
export const attributzeichen = (art: AttributDef['art']): HTMLElement =>
  el('i', { klasse: `attributzeichen ${art}`, attr: { 'aria-hidden': true } })

/** Ein Schild je Attribut. Ungebeugt, weil der Name der Maschine nicht dabeisteht. */
export const attributschilder = (ids: readonly string[]): HTMLElement[] =>
  ids.map((id) => {
    const { art, stamm } = attribut(id)
    return el(
      'span',
      { klasse: `attribut ${art}`, attr: { 'data-attribut': id } },
      attributzeichen(art),
      el('b', '', stamm),
    )
  })

export interface Geber {
  nr: number
  attribut: string
}

/** Kommt dieses Ereignis von diesem Baustein der Maschine `nr`? */
function stammtVon(e: Ereignis, b: MaschinenBaustein, nr: number): boolean {
  if (!('wer' in e) || e.wer === 'held') return false
  const andere = 'ziel' in b && b.ziel === 'andere'
  if ((e.wer !== nr) !== andere) return false
  if (e.art === 'zustand') return b.t === 'zustand' && b.z === e.z && e.n > 0
  if (e.art === 'schaden') return b.t === 'verlust'
  return (e.art === 'schutz' || e.art === 'heilen') && b.t === e.art
}

/**
 * Stelle in `ereignisse` → Maschine, deren Gruppen-Attribut dahintersteckt. Die Ereignisse nennen nur den Empfänger; die
 * Regeln lassen die Attribute aber immer in derselben Folge wirken (gegnerzug in sim/gegner.ts), daran geht das hier
 * entlang. `gegner`: die Maschinen vor dem Zugende.
 */
export function geberAmRundenende(
  gegner: readonly Gegner[],
  ereignisse: readonly Ereignis[],
): Map<number, Geber> {
  const ergebnis = new Map<number, Geber>()
  const ende = ereignisse.findIndex((e) => e.art === 'zugBeginn')
  const zug = ende < 0 ? ereignisse : ereignisse.slice(0, ende)
  // Davor handeln die Maschinen und ihre Zustände laufen ab, danach wirken nur noch die Attribute.
  const anfang =
    1 +
    zug.findLastIndex(
      (e) =>
        ['zugEnde', 'gegnerZug', 'angriff', 'aufgetaut'].includes(e.art) || (e.art === 'zustand' && e.n < 0),
    )
  const gefallen = new Set(gegner.filter((g) => g.kraft <= 0).map((g) => g.nr))
  const wirkungen = gegner.flatMap(({ nr, attribute = [] }) =>
    attribute.flatMap((id) => (attribut(id).rundenende ?? []).map((b) => ({ nr, id, b }))),
  )
  let i = 0
  let bedient = new Set<unknown>()
  for (const [stelle, e] of zug.entries()) {
    if (e.art === 'besiegt') gefallen.add(e.nr)
    if (stelle < anfang || !('wer' in e)) continue
    // Jede Wirkung trifft jede Maschine höchstens einmal: Kommt dieselbe nochmals, ist die nächste dran.
    const passt = (j: number) => {
      const w = wirkungen[j]!
      return !gefallen.has(w.nr) && stammtVon(e, w.b, w.nr) && !(j === i && bedient.has(e.wer))
    }
    let j = i
    while (j < wirkungen.length && !passt(j)) j++
    const w = wirkungen[j]
    if (!w) continue
    if (j !== i) bedient = new Set()
    i = j
    bedient.add(e.wer)
    if (attribut(w.id).art === 'gruppe') ergebnis.set(stelle, { nr: w.nr, attribut: w.id })
  }
  return ergebnis
}
