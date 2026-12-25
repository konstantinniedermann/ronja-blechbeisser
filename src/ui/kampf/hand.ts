// Der Fächer. Jede Karte steckt in einer Hülle, die nur mit transform bewegt wird.
import { karte as karteDef } from '../../daten/index.ts'
import type { Karte, Lauf } from '../../sim/typen.ts'
import { el, setzeStil } from '../dom.ts'
import { kleineKarte } from '../karte.ts'
import { KAMPF } from '../texte.ts'
import type { Bewegung } from './bewegung.ts'
import type { Masse } from './masse.ts'
import { verfolgeFinger, type Fingerziele } from './ziehen.ts'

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
  e: HTMLElement
  karte: HTMLElement
}

const RAND = 11
/** Mindestens so viel bleibt von einer verdeckten Karte sichtbar. */
const STREIFEN = 14
/** Abstand der rechten Nachbarin zur gewählten Karte, in Kartenbreiten */
const ABSTAND = 1.06
/** So hoch steigt die gewählte Karte. */
const HUB = 18

/** Linke obere Ecken der Karten, von links nach rechts. Die gewählte schiebt die anderen zur Seite. */
export function faecher(n: number, m: Masse, wahl = -1): Platz[] {
  const platz = m.b - 2 * RAND - m.kb
  const schritt = n > 1 ? Math.min(m.kb * (n > 5 ? 0.8 : 0.94), platz / (n - 1)) : 0
  const links = (m.b - m.kb - schritt * (n - 1)) / 2
  const xs = Array.from({ length: n }, (_, i) => links + i * schritt)
  if (wahl >= 0 && schritt < m.kb * 0.9) {
    // Jede andere Karte behält einen Streifen, auch bei voller Hand: links ihren linken Rand, rechts ebenso.
    const letzte = m.b - RAND - m.kb
    const rechts = n - 1 - wahl
    const platzRechts = rechts ? (rechts - 1) * STREIFEN + m.kb * ABSTAND : 0
    const sx = Math.max(RAND + wahl * STREIFEN, Math.min(xs[wahl] as number, letzte - platzRechts))
    const verteile = (von: number, anzahl: number, a: number, b: number) => {
      for (let i = 0; i < anzahl; i++) xs[von + i] = anzahl > 1 ? a + ((b - a) * i) / (anzahl - 1) : b
    }
    const nah = Math.max(RAND + (wahl - 1) * STREIFEN, sx - m.kb * 0.62)
    verteile(0, wahl, Math.min(links, nah), nah)
    const ende = Math.max(xs[n - 1] as number, sx + platzRechts)
    if (rechts === 1) xs[n - 1] = Math.min(ende, Math.max(links + (n - 1) * schritt, sx + m.kb * ABSTAND))
    else verteile(wahl + 1, rechts, sx + m.kb * ABSTAND, ende)
    xs[wahl] = sx
  }
  const mitte = (n - 1) / 2
  const drehung = Math.min(3, 20 / Math.max(1, n))
  return xs.map((x, i) => {
    const t = mitte ? (i - mitte) / Math.max(mitte, 2) : 0
    return i === wahl
      ? { x, y: m.hand - HUB, grad: 0 }
      : { x, y: m.hand + t * t * 11, grad: (i - mitte) * drehung }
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

/** Liegt der Punkt auf der gedrehten Karte? Oben und unten mit etwas Spielraum. */
export function aufKarte(p: Platz, x: number, y: number, m: Pick<Masse, 'kb' | 'kh'>): boolean {
  const w = (-p.grad * Math.PI) / 180
  // Gedreht wird um die Mitte der Unterkante (transform-origin in kampf.css).
  const dx = x - (p.x + m.kb / 2)
  const dy = y - (p.y + m.kh)
  const quer = dx * Math.cos(w) - dy * Math.sin(w)
  const hoch = dx * Math.sin(w) + dy * Math.cos(w)
  return Math.abs(quer) <= m.kb / 2 && hoch <= 8 && hoch >= -m.kh - 8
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
      k.e.style.zIndex = String(k.nr === gewaehlt ? 30 : i + 1)
      k.e.classList.toggle('folgt', gezogen?.nr === k.nr && gezogen.frei)
      k.karte.classList.toggle('gewaehlt', k.nr === gewaehlt)
      k.karte.setAttribute('aria-pressed', String(k.nr === gewaehlt))
    })
  }

  function trifft(x: number, y: number): number | null {
    const m = h.masse()
    if (!h.bereit()) return null
    const drin = (p: Platz) => aufKarte(p, x, y, m)
    const oben = gewaehlt === null ? undefined : wo.get(gewaehlt)
    if (oben && drin(oben)) return gewaehlt
    for (let i = huellen.length - 1; i >= 0; i--) {
      const nr = (huellen[i] as Huelle).nr
      if (drin(wo.get(nr) as Platz)) return nr
    }
    return null
  }

  const fallenLassen = verfolgeFinger(flaeche, {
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
    fallenLassen,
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
      o: { ziel: number | null; kosten(k: Karte): number | null; gezeigt: boolean },
    ) {
      const m = h.masse()
      setzeStil(wohin, { '--kb': `${m.kb}px` })
      const alt = new Map(huellen.map((k) => [k.nr, k]))
      const neue: Huelle[] = []
      huellen = karten.map((c) => {
        const kosten = o.kosten(c)
        const karte = kleineKarte({ karte: c, lauf, ziel: o.ziel, kosten, tipp: () => {} })
        karte.classList.toggle('gesperrt', kosten === null || kosten > (lauf.kampf?.puste ?? 0))
        const da = alt.get(c.nr)
        if (da) {
          alt.delete(c.nr)
          const fokus = da.karte === document.activeElement
          da.karte.replaceWith(karte)
          if (fokus) karte.focus({ preventScroll: true })
          return { ...da, id: c.id, karte }
        }
        const k = { nr: c.nr, id: c.id, e: el('div', 'k-huelle', karte), karte }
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
      const s = h.stapel('zug')
      neue.forEach((k, i) => {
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
      const weg = huellen.filter((k) => !karteDef(k.id).bleibt)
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
