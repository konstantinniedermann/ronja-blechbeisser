// Was für eine Karte ist das? Antworten aus den Bausteinen, je Definition einmal gerechnet.
import type { Baustein, KarteDef, Zahl } from './typen.ts'

/** Trifft die Prüfung auf einen Baustein zu, auch in einer Verzweigung? */
export function enthaelt(tu: readonly Baustein[], pruefe: (b: Baustein) => boolean): boolean {
  return tu.some(
    (b) =>
      pruefe(b) ||
      ((b.t === 'entladen' || b.t === 'rempeln') && enthaelt(b.tu, pruefe)) ||
      (b.t === 'wenn' && (enthaelt(b.dann, pruefe) || enthaelt(b.sonst ?? [], pruefe))),
  )
}

const gemerkt = (rechne: (d: KarteDef) => boolean) => {
  const merke = new WeakMap<KarteDef, boolean>()
  return (d: KarteDef): boolean => {
    let w = merke.get(d)
    if (w === undefined) merke.set(d, (w = rechne(d)))
    return w
  }
}

export const istPirouette = gemerkt((d) => enthaelt(d.tu, (b) => b.t === 'entladen'))
export const istRempler = gemerkt((d) => enthaelt(d.tu, (b) => b.t === 'rempeln'))
export const istBall = (d: KarteDef) => d.rueckweg !== undefined

const zahlen = (b: Baustein): (Zahl | undefined)[] => [
  'wert' in b ? b.wert : undefined,
  'mal' in b && typeof b.mal === 'object' ? b.mal : undefined,
  'anzahl' in b ? b.anzahl : undefined,
]
const fragtNachZiel = (b: Baustein) =>
  ('ziel' in b && b.ziel === 'eins') ||
  zahlen(b).some((n) => n?.je === 'amZiel') ||
  (b.t === 'wenn' && (b.bed.art === 'zielHat' || (b.bed.art === 'ab' && b.bed.was === 'amZiel')))

export const wirktAufEins = (tu: readonly Baustein[]) => enthaelt(tu, fragtNachZiel)
/** Ein Ball liegt immer bei einer Maschine. */
export const zieltAufEins = gemerkt((d) => istBall(d) || wirktAufEins(d.tu))
