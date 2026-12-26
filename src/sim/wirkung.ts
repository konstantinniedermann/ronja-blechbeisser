// Führt Bausteine aus. Hält eine Wahl an, liegt alles Übrige als Auftrag in kampf.rest, die innerste Folge zuerst.
import { karte as karteDef, ZUSTAENDE } from '../daten/index.ts'
import { hole, legeBall } from './baelle.ts'
import { hallen, legeEcho } from './echo.ts'
import { verschiebeSchwelle } from './frost.ts'
import { buddleAus, vergrabe } from './gruben.ts'
import { loeseAus } from './haken.ts'
import { type Lage, lebende, lebender, melde } from './lage.ts'
import { istBall, istPirouette, istRempler } from './kartenart.ts'
import { kurzschluss } from './kurzschluss.ts'
import {
  erfuellt,
  fundFaktor,
  mitFaktor,
  regel,
  SCHWUNG_HOECHSTENS,
  schutzGerechnet,
  verstaerkt,
  wuchtJetzt,
  zahlWert,
} from './rechnen.ts'
import { tuSchritt } from './schritte.ts'
import { neueKarte, nimmAus, verbrauche, verlaesstHand, wirfAb, ziehe } from './stapel.ts'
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
import type { Auftrag, Baustein, Gegner, Karte, Kartenart, Regel, Zahl, Ziel } from './typen.ts'
import { waehlen } from './wahl.ts'
import { waehleAus } from './zufall.ts'

export { istPirouette, wirktAufEins, zieltAufEins } from './kartenart.ts'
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
  if (a.schritt) {
    tuSchritt(x, a.schritt, a.ziel)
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
  const wert = (z: Zahl) => zahlWert(l, z, a.plus, a)
  const anzahl = (z: Zahl | undefined) => (z ? wert(z) : Infinity)
  switch (b.t) {
    case 'schaden':
      return schaden(x, b.ziel, verstaerkt(l, 'schaden', wert(b.wert), a), b.mal ? wert(b.mal) : 1, a)
    case 'selbstschaden':
      return heldVerliert(x, wert(b.wert), 'sonst', { durchSchutz: b.durchSchutz ?? false })
    case 'schutz': {
      const n = verstaerkt(l, 'schutz', wert(b.wert), a)
      return gibSchutz(x, null, a.karte ? schutzGerechnet(l, n) : n)
    }
    case 'schutzWeg':
      for (const g of ziele(x, b.ziel, a.ziel)) nimmSchutz(x, g)
      return
    case 'zustand': {
      // Talente und Kartenfolgen tragen in der Höhe keine Stärke.
      const n = ZUSTAENDE[b.z]?.erklaerung ? mitFaktor(wert(b.wert), a.faktor) : wert(b.wert)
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
      return heile(x, null, mitFaktor(wert(b.wert), a.faktor))
    case 'schwung':
      return gibSchwung(x, wert(b.wert))
    case 'entladen':
      return entlade(x, b.tu, a)
    case 'rempeln':
      return remple(x, b.tu, a)
    case 'holen':
      return hole(x, anzahl(b.anzahl), b.bleiben ?? false)
    case 'kurzschluss':
      return kurzschluss(x, b, wert(b.wert), a, (n) => verstaerkt(l, 'schaden', n, a))
    case 'schwelle': {
      const n = wert(b.wert)
      for (const g of gegnerZiele(x, b.ziel, a.ziel)) verschiebeSchwelle(x, g, n)
      return
    }
    case 'hallen':
      return hallen(x, anzahl(b.anzahl), b.mal)
    case 'ausbuddeln':
      return buddleAus(x, anzahl(b.anzahl))
    case 'karte':
      for (let i = wert(b.anzahl); i > 0; i--) neueKarte(x, b.id, b.nach)
      return
    case 'waehlen':
      return waehlen(x, b, wert(b.anzahl))
    case 'wenn': {
      const tu = erfuellt(l, b.bed, a) ? b.dann : b.sonst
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
      // Zählt ein Haken nichts, trifft er auch niemanden.
      else if (grund > 0) verletze(x, g, grund, 'sonst')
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

/** Bezahlt wird einmal, auch wenn die Karte ein zweites Mal wirkt oder mehrere trifft. */
function remple(x: Lage, tu: Baustein[], a: Auftrag): void {
  let { wucht } = a
  if (wucht === undefined) {
    const jetzt = wuchtJetzt(x.l)
    wucht = jetzt.wucht
    melde(x, { art: 'rempelt', wucht })
    nimmSchutz(x, null, x.k.schutz - jetzt.schutz)
  }
  fuehre(x, { ...a, tu, wucht })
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

// ---------- Karte spielen ----------
const HALLT: readonly Kartenart[] = ['angriff', 'trick']

/** Kosten zahlen → Hand verlassen → Wirkung → Echo → Haken → Schwung → Ablage, Boden oder beim Ziel. Erlaubt ist es schon geprüft. */
export function spieleKarte(x: Lage, c: Karte, kosten: number, ziel: number | null): void {
  const { k, l } = x
  const def = karteDef(c.id, c.plus)
  if (kosten > 0) {
    k.puste -= kosten
    melde(x, { art: 'puste', n: -kosten })
  }
  nimmAus(k.hand, c.nr)
  const fund = c.fund
  verlaesstHand(c)
  l.zaehler.karten++
  for (const g of k.gegner) delete g.schadenJeKarte
  melde(x, { art: 'gespielt', karte: { ...c }, ziel })
  const pirouette = istPirouette(def)
  const einmal: Auftrag = { tu: def.tu, plus: c.plus, ziel, schwung: null, stapel: 0, karte: true }
  if (fund) einmal.faktor = fundFaktor(l)
  // Beim zweiten Mal gelten Schwung und Wucht vom ersten.
  const nochmals: Partial<Auftrag> = { schwung: pirouette ? k.schwung : null }
  if (istRempler(def)) nochmals.wucht = wuchtJetzt(l).wucht
  const doppelt = verbraucheRegel(x, 'naechsteDoppelt')
  // «Die nächste Karte hat Echo» ist auch dann vergeben, wenn sie schon eines hat.
  const geschenkt = HALLT.includes(def.art) && verbraucheRegel(x, 'naechsteEcho')
  const abschluss: NonNullable<Auftrag['abschluss']> = { karte: c, pirouette }
  if (def.echo || geschenkt) abschluss.echo = true
  fuehre(x, einmal)
  if (doppelt) fuehre(x, { ...einmal, ...nochmals })
  fuehre(x, { tu: [], plus: c.plus, ziel, schwung: null, stapel: 0, abschluss })
}

function schliesseAb(x: Lage, s: NonNullable<Auftrag['abschluss']>, ziel: number | null): void {
  const { k } = x
  const def = karteDef(s.karte.id, s.karte.plus)
  if (s.echo) legeEcho(x, s.karte, ziel)
  k.gespieltImZug++
  k.gespieltImKampf++
  if (def.art === 'angriff') k.angriffeImKampf++
  loeseAus(x, 'karteGespielt', { art: def.art, ziel })
  if (s.pirouette) loeseAus(x, 'pirouette', { art: def.art, ziel })
  if (istRempler(def)) loeseAus(x, 'rempler', { art: def.art, ziel })
  if (x.ende) return
  if (!s.pirouette) gibSchwung(x, 1)
  if (def.verbraucht) verbrauche(x, s.karte)
  else if (istBall(def)) legeBall(x, s.karte, ziel)
  else if (def.vergraebtSich) vergrabe(x, s.karte)
  else if (def.art !== 'talent') wirfAb(x, s.karte)
}
