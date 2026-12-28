// Schaden, Schutz, Heilung und Zustände an Held und Maschinen, samt Ausfall und Niederlage.
import { maschine, RELIKTE, ZUSTAENDE, zustand } from '../daten/index.ts'
import { beginneMuster, maschineTut } from './gegner.ts'
import { loeseAus } from './haken.ts'
import { pruefeAlleSchwellen, pruefeFrost } from './frost.ts'
import { type Lage, lebende, lenkeUm, melde } from './lage.ts'
import { kartenZurueck } from './stapel.ts'
import {
  ERSTER_ANGRIFF,
  maschinenSchaden,
  nachAbbau,
  neueHoehe,
  regelAus,
  schadenGerechnet,
  schadenOhneAngriff,
  type Zeitpunkt,
} from './rechnen.ts'
import type { Gegner, Zustand } from './typen.ts'

type Quelle = 'angriff' | 'struppig' | 'sonst'

// ---------- Held ----------
/** `von`: Maschine, die daran schuld ist. Ist der Held danach weg, steht x.ende und nichts wirkt mehr. */
export function heldVerliert(
  x: Lage,
  n: number,
  quelle: Quelle,
  o: { durchSchutz?: boolean; von?: string } = {},
): void {
  if (x.ende) return
  const { k, l } = x
  const schutz = o.durchSchutz ? 0 : Math.min(k.schutz, n)
  const kraft = Math.min(l.kraft, n - schutz)
  k.schutz -= schutz
  l.kraft -= kraft
  melde(x, { art: 'schaden', wer: 'held', kraft, schutz, quelle })
  if (x.voraus) {
    if (l.kraft <= 0 && !stehtAuf(x)) l.kraft = 1
    return
  }
  if (l.kraft > 0 || stehtAuf(x)) return
  x.ende = 'niederlage'
  l.ende = o.von ?? lebende(k)[0]?.id ?? k.gegner[0]?.id ?? null
}

/** Notfallkeks: einmal je Lauf, danach steht der Zähler des Relikts auf -1. */
function stehtAuf(x: Lage): boolean {
  for (const r of x.l.relikte) {
    const prozent = RELIKTE[r.id]?.regeln?.aufstehen
    if (!prozent || r.stand === -1) continue
    r.stand = -1
    x.l.kraft = Math.max(1, Math.floor((x.l.maxKraft * prozent) / 100))
    melde(x, { art: 'aufgestanden', kraft: x.l.kraft })
    return true
  }
  return false
}

export function heile(x: Lage, wer: Gegner | null, n: number): void {
  const wo = wer ?? x.l
  const mehr = Math.min(n, wo.maxKraft - wo.kraft)
  if (mehr <= 0) return
  wo.kraft += mehr
  melde(x, { art: 'heilen', wer: wer ? wer.nr : 'held', n: mehr })
}

export function gibSchutz(x: Lage, wer: Gegner | null, n: number): void {
  if (n <= 0) return
  ;(wer ?? x.k).schutz += n
  melde(x, { art: 'schutz', wer: wer ? wer.nr : 'held', n })
}

/** Senkt den Schutz auf `rest`. */
export function nimmSchutz(x: Lage, wer: Gegner | null, rest = 0): void {
  const wo = wer ?? x.k
  const n = wo.schutz - rest
  if (n <= 0) return
  wo.schutz = rest
  melde(x, { art: 'schutzWeg', wer: wer ? wer.nr : 'held', n })
}

// ---------- Zustände ----------
export function legeZustand(x: Lage, wer: Gegner | null, z: Zustand, n: number): void {
  zustand(z) // Unbekannte Kennung ist ein Fehler in den Daten
  const hoehe = neueHoehe((wer ?? x.k).zustaende, z, n)
  if (hoehe === 'abgewehrt') {
    melde(x, { art: 'abgewehrt', wer: wer ? wer.nr : 'held', z })
    legeZustand(x, wer, 'blech', -1)
    return
  }
  setzeZustand(x, wer, z, hoehe)
  if (wer) {
    if (z === 'frost' && n > 0) pruefeFrost(x, wer)
  } else if (ZUSTAENDE[z]?.regeln?.schwellePlus) pruefeAlleSchwellen(x)
}

export function setzeZustand(x: Lage, wer: Gegner | null, z: Zustand, hoehe: number): void {
  const { zustaende } = wer ?? x.k
  const n = hoehe - (zustaende[z] ?? 0)
  if (n === 0) return
  if (hoehe === 0) delete zustaende[z]
  else zustaende[z] = hoehe
  melde(x, { art: 'zustand', wer: wer ? wer.nr : 'held', z, n, jetzt: hoehe })
}

/** `ganz`: nur Zustände, die ganz verschwinden, oder nur solche, die um 1 sinken; ohne Angabe beide */
export function baueAb(x: Lage, wer: Gegner | null, wann: Zeitpunkt, ganz?: boolean): void {
  const { zustaende } = wer ?? x.k
  for (const z of Object.keys(zustaende)) {
    if (ganz !== undefined && ganz !== zustand(z).abbau.startsWith('ganz')) continue
    setzeZustand(x, wer, z, nachAbbau(z, zustaende[z] ?? 0, wann))
  }
}

// ---------- Maschinen ----------
/** Ein Treffer einer Karte. Struppig trifft zurück, auch wenn die Maschine dabei ausfällt. */
export function greifeAn(x: Lage, g: Gegner, grund: number, ersterTreffer: boolean): void {
  const n = schadenGerechnet(x.l, grund, g, ersterTreffer)
  melde(x, { art: 'angriff', wer: 'held', ziel: g.nr })
  const kraft = maschineVerliert(x, g, n, 'angriff')
  const dornen = regelAus(g.zustaende, 'dornen')
  if (dornen) heldVerliert(x, dornen, 'struppig', { von: g.id })
  nachTreffer(x, g, kraft)
}

/** Der Zuschlag für den ersten Angriff im Kampf ist mit diesem Treffer vergeben. */
export function ersterAngriffVorbei(x: Lage): void {
  x.k.haken[ERSTER_ANGRIFF] = 1
}

/** Schaden, der kein Angriff einer Karte ist */
export function verletze(x: Lage, g: Gegner, grund: number, quelle: 'struppig' | 'sonst'): void {
  nachTreffer(x, g, maschineVerliert(x, g, schadenOhneAngriff(grund, g), quelle))
}

/** Kraftverlust ohne Schaden: Schutz, Ausweichen und Tarnung helfen nicht. */
export function verliertKraft(x: Lage, g: Gegner, n: number): void {
  const kraft = Math.min(g.kraft, n)
  g.kraft -= kraft
  melde(x, { art: 'schaden', wer: g.nr, kraft, schutz: 0, quelle: 'sonst' })
  nachTreffer(x, g, kraft)
}

/** Verlorene Kraft */
function maschineVerliert(x: Lage, g: Gegner, n: number, quelle: Quelle): number {
  const schutz = Math.min(g.schutz, n)
  let kraft = Math.min(g.kraft, n - schutz)
  const hoechstens = regelAus(g.zustaende, 'hoechstensJeKarte')
  if (hoechstens) {
    const schon = g.schadenJeKarte ?? 0
    kraft = Math.min(kraft, Math.max(0, hoechstens - schon))
    g.schadenJeKarte = schon + kraft
  }
  g.schutz -= schutz
  g.kraft -= kraft
  if (!x.gegnerzug) g.schadenImZug += kraft
  melde(x, { art: 'schaden', wer: g.nr, kraft, schutz, quelle })
  return kraft
}

function nachTreffer(x: Lage, g: Gegner, verloren: number): void {
  if (x.ende || verloren <= 0) return
  if (g.kraft <= 0) return faelltAus(x, g)
  const def = maschine(g.id)
  if (g.eingesaugt) {
    g.eingesaugt.rest -= verloren
    if (g.eingesaugt.rest <= 0) kartenZurueck(x, g)
  }
  // Steht das Muster schon am Anfang, gibt es nichts abzubrechen.
  if (!x.gegnerzug && def.abbruchAb && g.schadenImZug >= def.abbruchAb && g.stelle > 0) {
    melde(x, { art: 'abgebrochen', nr: g.nr })
    beginneMuster(x, g)
  }
  const phasen = def.phasen ?? []
  for (;;) {
    const naechste = phasen[g.phase]
    if (x.ende || g.kraft <= 0 || !naechste || g.kraft > g.maxKraft * naechste.bis) return
    g.phase++
    melde(x, { art: 'gegnerPhase', nr: g.nr, phase: g.phase })
    beginneMuster(x, g)
    if (naechste.tu) maschineTut(x, g, naechste.tu)
  }
}

function faelltAus(x: Lage, g: Gegner): void {
  g.schutz = 0
  melde(x, { art: 'besiegt', nr: g.nr })
  kartenZurueck(x, g)
  const { beimKo } = maschine(g.id)
  if (beimKo && (!beimKo.z || g.zustaende[beimKo.z])) {
    if (beimKo.schaden) {
      melde(x, { art: 'geplatzt', nr: g.nr })
      heldVerliert(x, maschinenSchaden(x.l, g.id, beimKo.schaden, g.attribute), 'sonst', { von: g.id })
    }
    if (beimKo.tu) maschineTut(x, g, beimKo.tu, true)
  }
  for (const o of lebende(x.k)) {
    const { wennAndereFaellt } = maschine(o.id)
    if (wennAndereFaellt) maschineTut(x, o, wennAndereFaellt)
  }
  lenkeUm(x.k, g.nr)
  loeseAus(x, 'gegnerBesiegt')
  if (!x.ende && lebende(x.k).length === 0) x.ende = 'sieg'
}
