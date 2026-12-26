// Entscheide ausserhalb des Kampfs: Weg, Lohn, Stand, Schlafplatz, Spur, Leckerli.
import { karte, spur } from '../../daten/index.ts'
import { erlaubt } from '../lauf.ts'
import { entfernKosten, schlafProzent } from '../orte.ts'
import type { Befehl, Knoten, Lauf } from '../typen.ts'
import {
  ausbauwert,
  deckbild,
  folgenwert,
  kartenschwelle,
  kartenwert,
  lastwert,
  type Vorliebe,
  reliktwert,
} from './wert.ts'

function bestes<T>(liste: readonly T[], wert: (x: T) => number): { x: T; wert: number } | null {
  let b: { x: T; wert: number } | null = null
  for (const x of liste) {
    const w = wert(x)
    if (!b || w > b.wert) b = { x, wert: w }
  }
  return b
}

// ---------- Weg ----------
/** Kraft, die ein Kampf etwa kostet, je Akt */
const KOSTET = { kampf: [7, 11, 14], hart: [18, 24, 28] }

function wegwert(l: Lauf, k: Knoten, kraft: number, knochen: number): number {
  const a = l.akt - 1
  const mal = l.maxKraft
  let w = 0
  switch (k.art) {
    case 'kampf':
      kraft -= KOSTET.kampf[a] ?? 14
      knochen += 15
      w += 6
      break
    case 'hart':
      kraft -= KOSTET.hart[a] ?? 28
      knochen += 30
      w += 17
      break
    case 'rast':
      if (kraft < mal * 0.6) kraft += (schlafProzent(l) / 100) * mal
      else w += 8
      w += 1
      break
    case 'stand':
      w += Math.min(300, knochen) * 0.07
      knochen = Math.max(0, knochen - 150)
      break
    case 'spur':
      kraft -= 2
      w += 6
      break
    case 'kiste':
      w += 12
      break
    case 'boss':
      return Math.min(kraft, mal) * 0.5
  }
  kraft = Math.min(mal, kraft)
  if (kraft < mal * 0.1) w -= 60
  else if (kraft < mal * 0.3) w -= 12
  const weiter = l.weg.knoten.filter((n) => n.reihe === k.reihe + 1 && k.nach.includes(n.spalte))
  return w + (bestes(weiter, (n) => wegwert(l, n, Math.max(1, kraft), knochen))?.wert ?? 0)
}

// ---------- Orte ----------
/** Was ein Knochen am Stand wert ist */
const JE_KNOCHEN = 0.05

function lohn(l: Lauf, moeglich: Befehl[], v: Vorliebe): Befehl {
  const nimm = moeglich.filter((b) => b.art === 'nimm')
  const bild = deckbild(l)
  for (const b of nimm) {
    const [stelle = 0] = b.was.split(':').map(Number)
    const p = l.lohn!.posten[stelle]!
    if (p.art === 'karte') {
      const wahl = p.wahl.map((c, i) => ({ i, w: kartenwert(l, c.id, c.plus, v, bild) }))
      const gut = bestes(wahl, (x) => x.w)
      if (gut && gut.wert >= kartenschwelle(bild)) return { art: 'nimm', was: `${stelle}:${gut.x.i}` }
    } else if (p.art === 'reliktWahl') {
      const gut = bestes(
        p.wahl.map((id, i) => ({ id, i })),
        (x) => reliktwert(l, x.id, v, bild),
      )!
      return { art: 'nimm', was: `${stelle}:${gut.x.i}` }
    } else return b
  }
  return { art: 'weiter' }
}

function stand(l: Lauf, moeglich: Befehl[], v: Vorliebe): Befehl {
  const bild = deckbild(l)
  const wert = (b: Befehl): number => {
    if (b.art !== 'kaufe') return 0
    if (b.was === 'entfernen') {
      const last = bestes(
        l.deck.filter((c) => !karte(c.id).fest),
        (c) => lastwert(c, bild),
      )
      return last ? last.wert - entfernKosten(l) * JE_KNOCHEN : -1
    }
    const w = l.stand!.waren[Number(b.was)]!
    if (w.art === 'relikt') return reliktwert(l, w.id, v, bild) - w.preis * JE_KNOCHEN
    if (w.art === 'leckerli') return 5.5 - w.preis * JE_KNOCHEN
    return kartenwert(l, w.id, w.plus, v, bild) - kartenschwelle(bild) - w.preis * JE_KNOCHEN
  }
  const gut = bestes(moeglich, wert)
  return gut && gut.wert > 0 ? gut.x : { art: 'weiter' }
}

function rast(l: Lauf, moeglich: Befehl[]): Befehl {
  const kann = (tat: 'schlafen' | 'ueben') => moeglich.find((b) => b.art === 'rast' && b.tat === tat)
  const schlafen = kann('schlafen')
  const ueben = kann('ueben')
  // Vor dem Boss lieber ausgeschlafen
  const grenze = l.reihe >= 9 ? 0.7 : 0.55
  if (schlafen && (l.kraft < l.maxKraft * grenze || (!ueben && l.kraft < l.maxKraft))) return schlafen
  return ueben ?? { art: 'weiter' }
}

function deckwahl(l: Lauf, v: Vorliebe): Befehl {
  const { tat, nrn, anzahl } = l.wahl!
  const bild = deckbild(l)
  const karten = l.deck.filter((c) => nrn.includes(c.nr))
  const wert = (c: (typeof karten)[number]) =>
    tat === 'ausbauen'
      ? ausbauwert(c, bild, v)
      : tat === 'verdoppeln'
        ? kartenwert(l, c.id, c.plus, v, bild)
        : lastwert(c, bild)
  const sortiert = karten.map((c) => ({ c, w: wert(c) })).sort((a, b) => b.w - a.w || a.c.nr - b.c.nr)
  return { art: 'waehle', nrn: sortiert.slice(0, anzahl).map((x) => x.c.nr) }
}

export function unterwegs(l: Lauf, v: Vorliebe): Befehl {
  if (l.wahl) return deckwahl(l, v)
  const moeglich = erlaubt(l)
  const essen = moeglich.find((b) => b.art === 'leckerli')
  if (essen && l.phase === 'weg' && l.kraft < l.maxKraft * 0.45) return essen
  switch (l.phase) {
    case 'weg': {
      const ziele = l.weg.knoten.filter((k) =>
        moeglich.some((b) => b.art === 'gehe' && b.reihe === k.reihe && b.spalte === k.spalte),
      )
      const { reihe, spalte } = bestes(ziele, (k) => wegwert(l, k, l.kraft, l.knochen))!.x
      return { art: 'gehe', reihe, spalte }
    }
    case 'lohn':
      return lohn(l, moeglich, v)
    case 'stand':
      return stand(l, moeglich, v)
    case 'rast':
      return rast(l, moeglich)
    case 'kiste':
      return moeglich.find((b) => b.art === 'nimm') ?? { art: 'weiter' }
    case 'spur': {
      const wahl = moeglich.filter((b) => b.art === 'option')
      const gut = bestes(wahl, (b) =>
        spur(l.spur!.id).wahl[b.nr]!.folgen.reduce((s, f) => s + folgenwert(l, f, v), 0),
      )
      return gut?.x ?? { art: 'weiter' }
    }
    default:
      throw new Error(`Nichts zu entscheiden in Phase ${l.phase}`)
  }
}
