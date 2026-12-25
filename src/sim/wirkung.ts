// Führt Bausteine aus. Hält eine Wahl an, liegt alles Übrige als Auftrag in kampf.rest, die innerste Folge zuerst.
import { karte as karteDef, ZUSTAENDE } from '../daten/index.ts'
import { loeseAus } from './haken.ts'
import { type Lage, lebende, lebender, melde } from './lage.ts'
import { HAND_HOECHSTENS, IN_FAHRT, regel, SCHWUNG_HOECHSTENS, schutzGerechnet, zahlWert } from './rechnen.ts'
import { aufDieHand, neueKarte, nimmAus, verbrauche, wirfAb, ziehe } from './stapel.ts'
import {
  ersterAngriffVorbei,
  gibSchutz,
  greifeAn,
  heile,
  heldVerliert,
  legeZustand,
  nimmSchutz,
  verletze,
} from './treffer.ts'
import type {
  Auftrag,
  Baustein,
  Bedingung,
  Gegner,
  Karte,
  KarteDef,
  OffeneWahl,
  Regel,
  Ziel,
} from './typen.ts'
import { mische, waehleAus } from './zufall.ts'

export { schadenGerechnet, schutzGerechnet, zahlWert } from './rechnen.ts'

/** Wirkungen, für die es keinen Baustein gibt. Etappe 1 braucht keine. */
export const EIGEN: Record<string, (x: Lage, a: Auftrag, n: number) => void> = {}

export function fuehre(x: Lage, a: Auftrag): void {
  if (x.ende) return
  const { k } = x
  if (k.wahl) {
    k.rest.push(a)
    return
  }
  if (a.abschluss) {
    schliesseAb(x, a.abschluss, a.ziel)
    return
  }
  for (let i = 0; i < a.tu.length; i++) {
    wirke(x, a.tu[i] as Baustein, a)
    if (x.ende) return
    if (k.wahl) {
      if (i + 1 < a.tu.length) k.rest.push({ ...a, tu: a.tu.slice(i + 1) })
      return
    }
  }
}

function wirke(x: Lage, b: Baustein, a: Auftrag): void {
  const { k, l } = x
  const wert = (z: Parameters<typeof zahlWert>[1]) => zahlWert(l, z, a.plus, a)
  switch (b.t) {
    case 'schaden':
      return schaden(x, b.ziel, wert(b.wert), b.mal ? wert(b.mal) : 1, a)
    case 'selbstschaden':
      return heldVerliert(x, wert(b.wert), 'sonst', { durchSchutz: b.durchSchutz ?? false })
    case 'schutz':
      return gibSchutz(x, null, a.karte ? schutzGerechnet(l, wert(b.wert)) : wert(b.wert))
    case 'schutzWeg':
      for (const g of ziele(x, b.ziel, a.ziel)) nimmSchutz(x, g)
      return
    case 'zustand': {
      const n = wert(b.wert)
      for (const g of ziele(x, b.ziel, a.ziel)) legeZustand(x, g, b.z, n)
      return
    }
    case 'ziehen':
      return ziehe(x, wert(b.wert))
    case 'puste': {
      const n = Math.max(-k.puste, wert(b.wert))
      if (n === 0) return
      k.puste += n
      melde(x, { art: 'puste', n })
      return
    }
    case 'heilen':
      return heile(x, null, wert(b.wert))
    case 'schwung':
      return gibSchwung(x, wert(b.wert))
    case 'entladen':
      return entlade(x, b.tu, a)
    case 'karte':
      for (let i = wert(b.anzahl); i > 0; i--) neueKarte(x, b.id, b.nach)
      return
    case 'waehlen':
      return waehlen(x, b, wert(b.anzahl))
    case 'wenn': {
      const tu = bedingung(x, b.bed, a.ziel, a.schwung) ? b.dann : b.sonst
      if (tu) fuehre(x, { ...a, tu })
      return
    }
    case 'eigen': {
      const eigen = EIGEN[b.id]
      if (!eigen) throw new Error(`Eigene Wirkung «${b.id}» gibt es nicht`)
      return eigen(x, a, b.wert ? wert(b.wert) : 0)
    }
  }
}

export function bedingung(
  x: Lage,
  bed: Bedingung,
  ziel: number | null,
  schwung: number | null = null,
): boolean {
  const { k, l } = x
  switch (bed.art) {
    case 'inFahrt':
      return (schwung ?? k.schwung) >= IN_FAHRT
    case 'zielHat':
      return (lebender(k, ziel)?.zustaende[bed.z] ?? 0) > 0
    case 'ersteKarte':
      return k.gespieltImZug === 0
    case 'kraftUnter':
      return l.kraft < l.maxKraft * bed.anteil
    case 'keinSchutz':
      return k.schutz === 0
    case 'schutzUebrig':
      return k.schutz > 0
  }
}

/** null steht für den Helden. Ein gefallenes Ziel ergibt keines. */
function ziele(x: Lage, art: Ziel, ziel: number | null): (Gegner | null)[] {
  if (art === 'selbst') return [null]
  return gegnerZiele(x, art, ziel)
}

function gegnerZiele(x: Lage, art: Ziel, ziel: number | null): Gegner[] {
  if (art === 'eins') {
    const g = lebender(x.k, ziel)
    return g ? [g] : []
  }
  const alle = lebende(x.k)
  if (art === 'alle' || alle.length <= 1) return alle
  // In der Vorschau bleibt offen, wen der Zufall trifft.
  return x.vorschau || x.voraus ? [] : [waehleAus(x.l, 'kampf', alle)]
}

/** Nur Schaden aus Karten ist ein Angriff mit Biss, Matt, Markiert und Struppig. */
function schaden(x: Lage, art: Ziel, grund: number, mal: number, a: Auftrag): void {
  if (art === 'selbst') return heldVerliert(x, grund, 'sonst')
  for (let i = 0; i < mal; i++) {
    const getroffen = gegnerZiele(x, art, a.ziel)
    for (const g of getroffen) {
      if (x.ende) return
      if (g.kraft <= 0) continue
      if (a.karte) greifeAn(x, g, grund, i === 0)
      else verletze(x, g, grund, 'sonst')
    }
    if (a.karte && getroffen.length > 0) ersterAngriffVorbei(x)
  }
}

// ---------- Schwung ----------
export function gibSchwung(x: Lage, n: number): void {
  if (x.l.held === 'ronja') setzeSchwung(x, Math.min(SCHWUNG_HOECHSTENS, x.k.schwung + n))
}

function setzeSchwung(x: Lage, jetzt: number): void {
  const n = Math.max(0, jetzt) - x.k.schwung
  if (n === 0) return
  x.k.schwung += n
  melde(x, { art: 'schwung', n, jetzt: x.k.schwung })
}

function entlade(x: Lage, tu: Baustein[], a: Auftrag): void {
  // Wirkt die Karte ein zweites Mal, gilt der Schwung vom ersten Mal, und gesetzt ist er schon.
  const schwung = a.schwung ?? x.k.schwung
  melde(x, { art: 'entladen', schwung })
  if (a.schwung === null && x.l.held === 'ronja') {
    const haelfte = verbraucheRegel(x, 'halberSchwungBleibt') ? Math.floor(schwung / 2) : 0
    setzeSchwung(x, Math.max(haelfte, regel(x.l, 'schwungRest')))
  }
  fuehre(x, { ...a, tu, schwung })
}

/** Nimmt einen Stapel des Zustands weg, der die Regel trägt. false: Es gibt keinen. */
export function verbraucheRegel(x: Lage, r: Regel): boolean {
  for (const z in x.k.zustaende) {
    if (!ZUSTAENDE[z]?.regeln?.[r]) continue
    legeZustand(x, null, z, -1)
    return true
  }
  return false
}

// ---------- Wahl ----------
const ausbaubar = (c: Karte) => !c.plus && !['schrott', 'fluch'].includes(karteDef(c.id).art)

function waehlen(x: Lage, b: Extract<Baustein, { t: 'waehlen' }>, verlangt: number): void {
  const { k } = x
  let anzahl = verlangt
  if (b.tat === 'aufDieHand') {
    const platz = HAND_HOECHSTENS - k.hand.length
    if (platz <= 0) return melde(x, { art: 'handVoll' })
    anzahl = Math.min(anzahl, platz)
  }
  if (anzahl <= 0) return
  const moeglich = b.tat === 'ausbauen' ? k[b.aus].filter(ausbaubar) : k[b.aus]
  // Nach Nummern: Die Reihenfolge im Stapel verrät sonst, was als Nächstes kommt.
  const nrn = moeglich.map((c) => c.nr).sort((p, q) => p - q)
  const wahl: OffeneWahl = { aus: b.aus, nrn, anzahl, tat: b.tat }
  if (b.gratis) wahl.gratis = true
  if (x.voraus && (b.aus === 'zug' || nrn.length > anzahl)) return
  if (nrn.length <= anzahl) return vollzieheWahl(x, wahl, nrn)
  if (x.automatisch) return vollzieheWahl(x, wahl, mische(x.l, 'kampf', nrn).slice(0, anzahl))
  k.wahl = wahl
  melde(x, { art: 'wahlOffen' })
}

export function vollzieheWahl(x: Lage, w: OffeneWahl, nrn: number[]): void {
  const stapel = x.k[w.aus]
  if (w.tat === 'ausbauen') {
    for (const c of stapel) {
      if (!nrn.includes(c.nr)) continue
      c.plus = true
      melde(x, { art: 'ausgebaut', id: c.id })
    }
    return
  }
  // Zuerst alle herausnehmen: Haken beim Verbrauchen dürfen sie nicht mehr anfassen.
  const karten = nrn.map((nr) => nimmAus(stapel, nr)).filter((c) => c !== null)
  for (const c of karten) {
    if (w.tat === 'abwerfen') wirfAb(x, c)
    else if (w.tat === 'verbrauchen') verbrauche(x, c)
    else {
      if (w.gratis) c.kostenJetzt = 0
      aufDieHand(x, c)
    }
  }
}

// ---------- Karte spielen ----------
const pirouetten = new WeakMap<KarteDef, boolean>()
const mitZiel = new WeakMap<KarteDef, boolean>()

/** Trifft die Prüfung auf einen Baustein zu, auch in einer Verzweigung? */
function enthaelt(tu: Baustein[], pruefe: (b: Baustein) => boolean): boolean {
  return tu.some(
    (b) =>
      pruefe(b) ||
      (b.t === 'entladen' && enthaelt(b.tu, pruefe)) ||
      (b.t === 'wenn' && (enthaelt(b.dann, pruefe) || enthaelt(b.sonst ?? [], pruefe))),
  )
}

const gemerkt = (merke: WeakMap<KarteDef, boolean>, d: KarteDef, rechne: () => boolean): boolean => {
  let w = merke.get(d)
  if (w === undefined) merke.set(d, (w = rechne()))
  return w
}

export const istPirouette = (d: KarteDef) =>
  gemerkt(pirouetten, d, () => enthaelt(d.tu, (b) => b.t === 'entladen'))

export const wirktAufEins = (tu: Baustein[]) =>
  enthaelt(tu, (b) => (b.t === 'wenn' && b.bed.art === 'zielHat') || ('ziel' in b && b.ziel === 'eins'))

export const zieltAufEins = (d: KarteDef) => gemerkt(mitZiel, d, () => wirktAufEins(d.tu))

/** Kosten zahlen → Hand verlassen → Wirkung → Haken → Schwung → Ablage. Erlaubt ist es schon geprüft. */
export function spieleKarte(x: Lage, c: Karte, kosten: number, ziel: number | null): void {
  const { k, l } = x
  const def = karteDef(c.id, c.plus)
  if (kosten > 0) {
    k.puste -= kosten
    melde(x, { art: 'puste', n: -kosten })
  }
  nimmAus(k.hand, c.nr)
  delete c.kostenJetzt
  l.zaehler.karten++
  for (const g of k.gegner) delete g.schadenJeKarte
  melde(x, { art: 'gespielt', karte: { ...c }, ziel })
  const pirouette = istPirouette(def)
  const einmal: Auftrag = { tu: def.tu, plus: c.plus, ziel, schwung: null, stapel: 0, karte: true }
  const schwung = pirouette ? k.schwung : null
  const doppelt = verbraucheRegel(x, 'naechsteDoppelt')
  fuehre(x, einmal)
  if (doppelt) fuehre(x, { ...einmal, schwung })
  fuehre(x, { tu: [], plus: c.plus, ziel, schwung: null, stapel: 0, abschluss: { karte: c, pirouette } })
}

function schliesseAb(x: Lage, s: NonNullable<Auftrag['abschluss']>, ziel: number | null): void {
  const { k } = x
  const def = karteDef(s.karte.id, s.karte.plus)
  k.gespieltImZug++
  k.gespieltImKampf++
  if (def.art === 'angriff') k.angriffeImKampf++
  loeseAus(x, 'karteGespielt', { art: def.art, ziel })
  if (s.pirouette) loeseAus(x, 'pirouette', { art: def.art, ziel })
  if (x.ende) return
  if (!s.pirouette) gibSchwung(x, 1)
  if (def.verbraucht) verbrauche(x, s.karte)
  else if (def.art !== 'talent') wirfAb(x, s.karte)
}
