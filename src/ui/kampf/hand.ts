// Der Fächer. Jede Karte steckt in einer Hülle, die nur mit transform bewegt wird.
import { karte as karteDef } from '../../daten/index.ts'
import type { Karte, Lauf } from '../../sim/typen.ts'
import { el, setzeStil } from '../dom.ts'
import { kleineKarte } from '../karte.ts'
import { KAMPF } from '../texte.ts'
import type { Bewegung } from './bewegung.ts'
import type { Masse } from './masse.ts'
import { verfolgeFinger, type Fingerziele, type Fremd } from './ziehen.ts'

export interface Punkt {
  x: number
  y: number
}
export interface Platz extends Punkt {
  grad: number
}
interface Huelle {
  nr: number
  id: string
  plus: boolean
  e: HTMLElement
  karte: HTMLElement
  ragt: Ueberstand
}

/** Luft zwischen Karte und Bildschirmrand */
const LUFT = 3
/** So hoch steigt die gewählte Karte. */
const HUB = 18
/** Bis zu so vielen Karten bleiben alle Namen ganz sichtbar, und nichts muss zur Seite. */
const BEQUEM = 5
/** So weit rücken die Nachbarn der gewählten Karte höchstens, in Streifenbreiten. Unter einem halben: Dann liegt jede
 * Streifenmitte vorher und nachher auf derselben Karte, und niemand tippt daneben. */
const RUECKEN = 0.35
/** Ein zweiter Tipp so nah am ersten gilt derselben Karte, auch über den Rand ihres Streifens hinaus. */
const NAH = 10

/** Linke obere Ecken der Karten, von links nach rechts. Die gewählte steigt; ab sechs Karten rücken die anderen etwas. */
export function faecher(n: number, m: Pick<Masse, 'b' | 'kb' | 'kh' | 'hand'>, wahl = -1): Platz[] {
  const mitte = (n - 1) / 2
  const drehung = n > 1 ? Math.min(2.2, (n > BEQUEM ? 6 : 3) / mitte) : 0
  // Gedrehte Karten ragen oben hinaus, dazu kommt der Überstand der Kostenmarke.
  const rand = LUFT + m.kb * 0.05 + m.kh * Math.sin((mitte * drehung * Math.PI) / 180)
  const platz = m.b - 2 * rand - m.kb
  const schritt = n > 1 ? Math.min(m.kb * (n > BEQUEM ? 0.8 : 1.04), platz / (n - 1)) : 0
  const links = (m.b - m.kb - schritt * (n - 1)) / 2
  const rueckt = (i: number) => {
    if (wahl < 0 || i === wahl || n <= BEQUEM) return 0
    const hinter = i > wahl ? n - 1 - i : i
    const alle = i > wahl ? n - 1 - wahl : wahl
    return (Math.sign(i - wahl) * RUECKEN * schritt * hinter) / alle
  }
  return Array.from({ length: n }, (_, i) => {
    const t = mitte ? (i - mitte) / Math.max(mitte, 2) : 0
    const x = links + i * schritt + rueckt(i)
    // Die gewählte behält ihre Neigung: Sonst wiche ihr Rand unter dem zweiten Tipp weg.
    return { x, y: m.hand + t * t * 5 - (i === wahl ? HUB : 0), grad: (i - mitte) * drehung }
  })
}

export interface Handwerk {
  bewegung: Bewegung
  masse(): Masse
  /** Mitte eines Stapels */
  stapel(welcher: 'zug' | 'ablage' | 'verbraucht'): Punkt
  /** Sind die Karten gerade bedienbar? */
  bereit(): boolean
  finger: Omit<Fingerziele, 'trifft' | 'streift' | 'gewaehlt' | 'grenze' | 'zieht'> & {
    zieht(nr: number, von: Punkt, x: number, y: number, abbruch: boolean): void
  }
}

/** Was links über die Karte hinausragt (karte.css). Nicht jede Karte hat beides. */
export interface Ueberstand {
  kosten: boolean
  zahl: boolean
}

/** Liegt der Punkt auf der gedrehten Karte? `hoehe` und `breite`: Spielraum an den Kanten. */
export function aufKarte(
  p: Platz,
  x: number,
  y: number,
  { kb }: Pick<Masse, 'kb'>,
  ragt: Ueberstand,
  hoehe = 8,
  breite = 0,
): boolean {
  // Wie in kampf.css; `Masse.kh` ist gerundet.
  const kh = kb * 1.4
  const w = (-p.grad * Math.PI) / 180
  // Gedreht wird um die Mitte der Unterkante (transform-origin in kampf.css).
  const dx = x - (p.x + kb / 2)
  const dy = y - (p.y + kh)
  // Ab der linken und der oberen Kante
  const quer = dx * Math.cos(w) - dy * Math.sin(w) + kb / 2
  const tief = dx * Math.sin(w) + dy * Math.cos(w) + kh
  if (quer >= -breite && quer <= kb + breite && tief >= -hoehe && tief <= kh + hoehe) return true
  // Die runde Kostenmarke: Mitte 0.12, Halbmesser 0.17 Kartenbreiten. Mehr als sie selbst gehört der Nachbarin.
  if (ragt.kosten && Math.hypot(quer - kb * 0.12, tief - kb * 0.12) <= kb * 0.17 + breite) return true
  const ueberNamen = (kh - tief) / kb
  return ragt.zahl && quer < 0 && quer >= -kb * 0.02 - breite && ueberNamen > 0.37 && ueberNamen < 0.6
}

const lage = (p: Platz, gross = 1) => `translate(${p.x}px, ${p.y}px) rotate(${p.grad}deg) scale(${gross})`

export function erstelleHand(wohin: HTMLElement, h: Handwerk) {
  const flaeche = el('div', { klasse: 'k-hand', sagt: KAMPF.hand, attr: { role: 'group' } })
  const flug = el('div', { klasse: 'k-flug', attr: { 'aria-hidden': true } })
  wohin.append(flaeche, flug)
  let huellen: Huelle[] = []
  let gewaehlt: number | null = null
  let gezogen: { nr: number; x: number; y: number; frei: boolean } | null = null
  const wo = new Map<number, Platz>()

  const stelle = (nr: number | null) => huellen.findIndex((k) => k.nr === nr)
  const ruhe = () => faecher(huellen.length, h.masse())

  function ordne() {
    const m = h.masse()
    const wahl = stelle(gewaehlt)
    const plaetze = faecher(huellen.length, m, wahl)
    wo.clear()
    huellen.forEach((k, i) => {
      let p = plaetze[i] as Platz
      let gross = 1
      if (gezogen?.nr === k.nr && gezogen.frei) {
        p = { x: gezogen.x - m.kb / 2, y: gezogen.y - m.kh * 0.8, grad: 0 }
        gross = 0.92
      }
      wo.set(k.nr, p)
      k.e.style.transform = lage(p, gross)
      // Auch die gewählte bleibt unter ihrer rechten Nachbarin: Was man sieht, lässt sich antippen.
      k.e.style.zIndex = String(gezogen?.nr === k.nr ? 30 : i + 1)
      const naechste = plaetze[i + 1]
      const streifen =
        naechste && huellen.length <= BEQUEM ? Math.min(m.kb, naechste.x - (plaetze[i] as Platz).x) : m.kb
      k.e.style.setProperty('--streifen', `${streifen}px`)
      k.e.classList.toggle('folgt', gezogen?.nr === k.nr && gezogen.frei)
      k.e.classList.toggle('oben', k.nr === gewaehlt)
      k.karte.classList.toggle('gewaehlt', k.nr === gewaehlt)
      k.karte.setAttribute('aria-pressed', String(k.nr === gewaehlt))
    })
  }

  /**
   * Welcher Karte gilt der Tipp? Es zählt die Ruhelage, nicht, wohin die Karten für die gewählte gerückt sind: Sonst
   * träfe ein Tipp auf die Nachbarin die eben gewählte. Diese gilt nur an ihrer eigenen Stelle, auf ihrem angehobenen
   * oberen Rand oder gleich neben dem ersten Tipp. `nochmals`: Er ist der zweite Tipp auf die gewählte.
   */
  function trifft(
    x: number,
    y: number,
    erster: Punkt | null,
    fremd: Fremd | null,
  ): { nr: number; nochmals: boolean } | null {
    if (!h.bereit()) return null
    const m = h.masse()
    const plaetze = ruhe()
    const rand = fremd === null ? 8 : fremd === 'leere' ? 2 : 0
    const auf = (p: Platz, i: number, hoehe: number, breite: number) =>
      aufKarte(p, x, y, m, (huellen[i] as Huelle).ragt, hoehe, breite)
    const oberste = (breite: number) => plaetze.findLastIndex((p, i) => auf(p, i, rand, breite))
    let i = oberste(0)
    // WebKit schneidet die Stelle des Fingers auf ganze Pixel ab: Der äusserste Pixel läge sonst neben der Karte. Nur
    // dort, wo keine andere liegt, sonst verlöre die Nachbarin ihren Rand.
    if (i < 0 && fremd !== 'knopf') i = oberste(1)
    const nr = huellen[i]?.nr ?? null
    const wahl = stelle(gewaehlt)
    const oben = gewaehlt === null ? undefined : wo.get(gewaehlt)
    if (gewaehlt !== null && oben) {
      const schritt = plaetze.length > 1 ? (plaetze[1] as Platz).x - (plaetze[0] as Platz).x : m.kb
      const weg = erster ? Math.hypot(x - erster.x, y - erster.y) : Infinity
      const nah = weg <= Math.min(NAH, schritt * 0.25)
      const aufOben = auf(oben, wahl, Math.min(rand, 2), rand ? 5 : 0)
      const alteStelle = auf(plaetze[wahl] as Platz, wahl, rand, fremd === 'knopf' ? 0 : 1)
      // Was hier zu sehen ist, seit die gewählte gestiegen ist: Weiter weg vom ersten Tipp gilt er dieser Karte.
      const jetzt = (breite: number) =>
        huellen.findLast((k, j) => auf(wo.get(k.nr) as Platz, j, 0, breite))?.nr
      const sichtbar = jetzt(0) ?? jetzt(1) ?? gewaehlt
      const nochmals = nah
        ? aufOben || alteStelle
        : aufOben
          ? sichtbar === gewaehlt && (nr === gewaehlt || y < m.hand - 5)
          : nr === gewaehlt && weg <= NAH
      if (nochmals) return { nr: gewaehlt, nochmals }
      if (nr === gewaehlt) return { nr: sichtbar, nochmals: false }
    }
    return nr === null ? null : { nr, nochmals: false }
  }

  const finger = verfolgeFinger(flaeche, {
    trifft,
    streift(x) {
      const plaetze = ruhe()
      if (!plaetze.length) return null
      let i = plaetze.findLastIndex((p) => x >= p.x)
      if (i < 0) i = 0
      return (huellen[i] as Huelle).nr
    },
    gewaehlt: () => gewaehlt,
    grenze: () => h.masse().hand,
    ...h.finger,
    zieht(nr, x, y, abbruch) {
      const m = h.masse()
      const p = faecher(huellen.length, m, stelle(nr))[stelle(nr)] as Platz
      h.finger.zieht(nr, { x: p.x + m.kb / 2, y: p.y + 6 }, x, y, abbruch)
    },
  })

  /** Karte, die die Hand verlässt oder nur vorbeifliegt */
  function fliege(e: HTMLElement, bilder: Keyframe[], ms: number, warte = 0) {
    flug.append(e)
    h.bewegung.spiele(e, bilder, ms, { warte, danach: () => e.remove() })
  }
  function bahn(von: Platz, nach: Punkt, m: Masse): Keyframe[] {
    const ziel: Platz = { x: nach.x - m.kb / 2, y: nach.y - m.kh / 2, grad: 20 }
    return [
      { transform: lage(von), opacity: 1 },
      { transform: lage(ziel, 0.25), opacity: 0.5 },
    ]
  }

  return {
    flaeche,
    ...finger,
    /** Reihenfolge der Kartennummern, wie sie daliegen */
    nummern: () => huellen.map((k) => k.nr),
    get gewaehlt() {
      return gewaehlt
    },
    waehle(nr: number | null) {
      gewaehlt = stelle(nr) >= 0 ? nr : null
      gezogen = null
      ordne()
    },
    /** `frei`: Die Karte folgt dem Finger, sonst bleibt sie als Anfang der Linie liegen. */
    folge(nr: number, x: number, y: number, frei: boolean) {
      gezogen = { nr, x, y, frei }
      ordne()
    },
    ordne,
    /** Gleicht die Hand ab. Neue Karten fliegen vom Nachziehstapel herein, wenn `gezeigt`. */
    zeichne(
      karten: Karte[],
      lauf: Lauf,
      o: {
        ziel: number | null
        kosten(k: Karte): number | null
        gezeigt: boolean
        /** Woher eine neue Karte kommt, wenn nicht vom Nachziehstapel */
        herkunft?(k: Karte): Punkt | null
      },
    ) {
      const m = h.masse()
      setzeStil(wohin, { '--kb': `${m.kb}px` })
      const alt = new Map(huellen.map((k) => [k.nr, k]))
      const neue: Huelle[] = []
      huellen = karten.map((c) => {
        const kosten = o.kosten(c)
        const karte = kleineKarte({ karte: c, lauf, ziel: o.ziel, kosten, tipp: () => {} })
        karte.classList.toggle('gesperrt', kosten === null || kosten > (lauf.kampf?.puste ?? 0))
        const ragt = {
          kosten: karte.querySelector('.karte-kosten') !== null,
          zahl: karte.querySelector('.karte-haupt') !== null,
        }
        const da = alt.get(c.nr)
        if (da) {
          alt.delete(c.nr)
          const fokus = da.karte === document.activeElement
          da.karte.replaceWith(karte)
          if (fokus) karte.focus({ preventScroll: true })
          return { ...da, id: c.id, plus: c.plus, karte, ragt }
        }
        const k = { nr: c.nr, id: c.id, plus: c.plus, e: el('div', 'k-huelle', karte), karte, ragt }
        neue.push(k)
        return k
      })
      for (const k of alt.values()) k.e.remove()
      // Reihenfolge im Dokument = Lesereihenfolge
      huellen.forEach((k, i) => {
        if (flaeche.children[i] !== k.e) flaeche.insertBefore(k.e, flaeche.children[i] ?? null)
      })
      if (stelle(gewaehlt) < 0) gewaehlt = null
      ordne()
      if (!o.gezeigt) return
      neue.forEach((k, i) => {
        const c = karten.find((x) => x.nr === k.nr)
        const s = (c && o.herkunft?.(c)) ?? h.stapel('zug')
        const p = wo.get(k.nr) as Platz
        const von: Platz = { x: s.x - m.kb / 2, y: s.y - m.kh / 2, grad: -25 }
        h.bewegung.spiele(
          k.e,
          [
            { transform: lage(von, 0.25), opacity: 0.2 },
            { transform: lage(p), opacity: 1 },
          ],
          260,
          { warte: i * 55 },
        )
      })
    },
    /** Die gespielte Karte steigt kurz auf und fliegt dann weg; Talente bleiben bei Ronja. */
    spiele(nr: number, wohinDann: Punkt) {
      const i = stelle(nr)
      if (i < 0) return
      const m = h.masse()
      const [k] = huellen.splice(i, 1) as [Huelle]
      const von = wo.get(nr) as Platz
      k.karte.classList.remove('gewaehlt')
      k.e.classList.remove('folgt')
      const oben: Platz = { x: von.x, y: Math.min(von.y, m.hand - m.kh * 0.55), grad: 0 }
      const [, ende] = bahn(von, wohinDann, m) as [Keyframe, Keyframe]
      fliege(
        k.e,
        [{ transform: lage(von) }, { transform: lage(oben, 1.04), opacity: 1, offset: 0.35 }, ende],
        420,
      )
      if (gewaehlt === nr) gewaehlt = null
      gezogen = null
      ordne()
    },
    /** Zugende: Alles bis auf bleibende Karten geht in die Ablage. */
    lege() {
      const m = h.masse()
      const weg = huellen.filter((k) => !karteDef(k.id, k.plus).bleibt)
      huellen = huellen.filter((k) => !weg.includes(k))
      weg.forEach((k, i) => {
        k.karte.classList.remove('gewaehlt')
        fliege(k.e, bahn(wo.get(k.nr) as Platz, h.stapel('ablage'), m), 240, i * 25)
      })
      gewaehlt = null
      gezogen = null
      ordne()
    },
    /** Eine fremde Karte erscheint in der Mitte und fliegt in einen Stapel. */
    zeigeNeue(id: string, von: Punkt, nach: Punkt) {
      const m = h.masse()
      const e = el('div', 'k-huelle', kleineKarte({ karte: { id, plus: false } }))
      const p: Platz = { x: von.x - m.kb / 2, y: von.y - m.kh / 2, grad: 0 }
      const mitte: Platz = { x: m.b / 2 - m.kb / 2, y: m.hand - m.kh - 60, grad: 0 }
      const [, ende] = bahn(p, nach, m) as [Keyframe, Keyframe]
      fliege(
        e,
        [
          { transform: lage(p, 0.3), opacity: 0 },
          { transform: lage(mitte, 1.05), opacity: 1, offset: 0.35 },
          { transform: lage(mitte, 1.05), opacity: 1, offset: 0.65 },
          ende,
        ],
        620,
      )
    },
    wackle(nr: number) {
      const k = huellen[stelle(nr)]
      if (!k) return
      h.bewegung.spiele(
        k.karte,
        [0, -5, 5, -3, 0].map((x) => ({ transform: `translateX(${x}px)` })),
        220,
        { art: 'wackeln' },
      )
    },
  }
}
export type Hand = ReturnType<typeof erstelleHand>
