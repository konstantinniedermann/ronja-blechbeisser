// Bühne: Ort, Maschinen, Ronja, ihre Anzeigen. Zeigt einzelne Ereignisse und gleicht sich danach dem Zustand an.
// Was hier steht, darf dem echten Zustand hinterherlaufen; entschieden wird nie anhand der Anzeige.
import { attribut, GEBIETE, GRUPPEN, heldDef, MASCHINEN } from '../../daten/index.ts'
import { maschinenname } from '../../daten/kartentext.ts'
import { absichten, type AbsichtSchaden } from '../../sim/kampf.ts'
import { SCHWELLE_ANFANG, schwelleVon, wartetNoch } from '../../sim/rechnen.ts'
import type { Ereignis, Gegner, HeldId, Lauf, Wer } from '../../sim/typen.ts'
import {
  bild,
  heldenbild,
  ladeVor,
  maschinenbild,
  ortsbild,
  symbol,
  symbolpfad,
  tausche,
  zustandssymbol,
  type Heldenbild,
} from '../bild.ts'
import { el, schreibe, setzeStil } from '../dom.ts'
import { KAMPF } from '../texte.ts'
import { attributschilder } from './attribute.ts'
import type { Bewegung } from './bewegung.ts'
import type { Punkt } from './hand.ts'
import { zeigeHundeereignis } from './hundeereignisse.ts'
import { TAFEL_H, type Masse } from './masse.ts'
import { erstelleBalken, zeichneZustaende, type Balken, type Verlust } from './teile.ts'
import { BALL_H, zeichneBaelle } from './zeichen/hera-baelle.ts'
import { HUNDEZEICHEN } from './zeichen/index.ts'
import { THERMOMETER_H, zeichneThermometer } from './zeichen/ivy-frost.ts'
import { erstelleFunken, leitung, zeigeSchlag } from './zeichen/yuki-funken.ts'

interface Ansicht {
  nr: number
  id: string
  /** Voller Name mit Attributen */
  name: string
  phase: number
  kraft: number
  max: number
  schutz: number
  zustaende: Record<string, number>
  e: HTMLButtonElement
  stand: HTMLElement
  bilder: Record<'0' | '1' | 'ko', HTMLImageElement>
  tafel: HTMLElement
  absicht: HTMLElement
  balken: Balken
  zeile: HTMLElement
  /** Bälle, die bei ihr liegen */
  baelle: number
  ballreihe: HTMLElement
  schwelle: number
  thermometer: HTMLElement
  /** Attribute, unter der Tafel; leer ohne */
  schilder: HTMLElement
  /** Breite für die Zustände, ohne die Nachbarin zu berühren */
  platz: number
  /** Mitte und Masse der Figur */
  x: number
  oben: number
  b: number
  h: number
}

const RONJA: Heldenbild[] = [
  ...(['ruhe', 'ausholen', 'angriff', 'treffer', 'muede'] as const),
  ...(['dreh0', 'dreh1', 'dreh2', 'dreh3', 'dreh4', 'dreh5'] as const),
]
const ORTE = [
  ['garten', 'obst'],
  ['markt', 'gassen'],
  ['berg', 'hof'],
] as const
export function kampfort(l: Lauf): string {
  const g = GRUPPEN[l.kampf?.gruppe ?? '']
  const gebiet = GEBIETE[l.gebiet ?? '']?.bilder[g?.art === 'boss' ? 'boss' : 'kampf']
  return g?.ort ?? gebiet ?? ORTE[l.akt - 1]?.[g?.art === 'boss' ? 1 : 0] ?? 'garten'
}

/** Breite eines Zustands auf der Tafel */
const MARKE = 27.5
/** Mitte der Absicht ab Oberkante der Tafel */
const ABSICHT_MITTE = 12
/** Schmalste Spalte je Maschine, solange der Schirm reicht */
const SPALTE = 84
/** Unter so viel Luft zwischen vier Maschinen rücken Absicht und Schutz zusammen. */
const ENG = 18
/** Impuls der Maschine, die den anderen am Rundenende hilft */
const GEBER_MS = 360

export function erstelleBuehne(
  wohin: HTMLElement,
  o: { held: HeldId; bewegung: Bewegung; masse(): Masse; tippGegner(nr: number): void; tippHeld(): void },
) {
  const { bewegung } = o
  const ort = bild('', 'k-ort')
  const reihe = el('div', { klasse: 'k-gegner', sagt: KAMPF.gegner, attr: { role: 'group' } })
  const ronja = new Map<Heldenbild, HTMLImageElement>()
  for (const b of RONJA) ronja.set(b, bild(heldenbild(o.held, b)))
  const heldStand = el('span', 'stand', ...ronja.values())
  const held = el(
    'button',
    { klasse: 'k-held blank', attr: { type: 'button', tabindex: -1 }, tipp: () => o.tippHeld() },
    el('span', 'schatten'),
    heldStand,
  )
  const heldBalken = erstelleBalken('gross')
  const zeichen = HUNDEZEICHEN[o.held]()
  reihe.classList.toggle('kalt', zeichen.thermometer === true)
  const heldZustaende = el('span', 'zustaende')
  const gewinnZahl = el('span', '')
  const gewinn = el('span', { klasse: 'schutz-plus', attr: { hidden: true } }, symbol('schutz'), gewinnZahl)
  const tafel = el(
    'button',
    {
      klasse: `k-tafel blank${zeichen.leiste ? '' : ' ohne-leiste'}`,
      attr: { type: 'button' },
      tipp: () => o.tippHeld(),
    },
    heldBalken.e,
    zeichen.leiste,
    heldZustaende,
  )
  const schild =
    zeichen.schild &&
    el(
      'button',
      { klasse: 'k-zeichen blank', attr: { type: 'button' }, tipp: () => o.tippHeld() },
      zeichen.schild,
    )
  /** Vorlesetext des Zeichens */
  let zeichenSagt = ''
  const schweben = el('div', { klasse: 'k-schweben', attr: { 'aria-hidden': true } })
  wohin.append(ort, el('div', 'k-dunkel'))
  // Hinter den Tafeln: Sie verbinden die Absichten, dort verdeckt die Lesekarte nichts.
  const vorfunken = erstelleFunken(wohin)
  wohin.append(reihe, held)
  const funken = erstelleFunken(wohin)
  wohin.append(schweben, tafel, ...(schild ? [schild] : []), gewinn)

  let ansichten: Ansicht[] = []
  let ich = { kraft: 0, max: 1, schutz: 0, zustaende: {} as Record<string, number>, schwung: 0 }
  let pose: Heldenbild = 'ruhe'
  /** Ziele des laufenden Angriffs, damit Ronja nicht für jede Maschine neu ausholt */
  let imSprung = false
  let letztesZiel: Wer | null = null
  /** Die Karte ist eine Pirouette: Ihre Treffer fallen in die Drehung, danach springt Ronja nicht nochmals. */
  let dreht = false
  let versatz = 0

  const finde = (nr: number) => ansichten.find((a) => a.nr === nr)

  // ---------- Aufbau ----------
  function baue(g: Gegner): Ansicht {
    const name = maschinenname(g.id, g.attribute)
    const bilder = {
      '0': bild(maschinenbild(g, '0'), 'g0'),
      '1': bild(maschinenbild(g, '1'), 'g1'),
      ko: bild(maschinenbild(g, 'ko'), 'gko'),
    }
    const stand = el('span', 'stand', bilder['0'], bilder['1'], bilder.ko)
    const absicht = el('span', 'absicht')
    const balken = erstelleBalken()
    const zeile = el('span', 'zustaende')
    const marke = el('span', { klasse: 'zielmarke', attr: { 'aria-hidden': true } })
    const tafelE = el('span', 'g-tafel', absicht, balken.e, zeile, marke)
    const ballreihe = el('span', 'g-baelle')
    const thermometer = el('span', { klasse: 'thermometer', attr: { 'data-z': 'frost' } })
    const schilder = el('span', 'g-attribute', ...attributschilder(g.attribute ?? []))
    const e = el(
      'button',
      {
        klasse: 'gegner blank',
        sagt: name,
        attr: { type: 'button', 'data-nr': g.nr },
        tipp: () => o.tippGegner(g.nr),
      },
      el('span', 'g-figur', el('span', 'schatten'), stand),
      tafelE,
      thermometer,
      schilder,
      ballreihe,
    )
    for (const b of Object.values(bilder)) b.addEventListener('load', () => richte())
    return {
      nr: g.nr,
      id: g.id,
      name,
      phase: g.phase,
      kraft: g.kraft,
      max: g.maxKraft,
      schutz: g.schutz,
      zustaende: {},
      e,
      stand,
      bilder,
      tafel: tafelE,
      absicht,
      balken,
      zeile,
      baelle: 0,
      ballreihe,
      schwelle: g.schwelle ?? SCHWELLE_ANFANG,
      thermometer,
      schilder,
      platz: SPALTE,
      x: 0,
      oben: 0,
      b: 0,
      h: 0,
    }
  }

  function richte() {
    const m = o.masse()
    const n = ansichten.length
    const natur = ansichten.map((a) => ({
      b: a.bilder['0'].naturalWidth || 300,
      h: a.bilder['0'].naturalHeight || 280,
    }))
    const platz = m.b - 12
    const hoch = m.boden * 1.03 - (m.kopf + TAFEL_H) + 8
    const summe = natur.reduce((s, x) => s + x.b * m.skala * 0.9, 0)
    const hoechste = Math.max(1, ...natur.map((x) => x.h * m.skala))
    const s = m.skala * Math.min(1, platz / summe, hoch / hoechste)
    const breiten = natur.map((x) => Math.max(SPALTE, x.b * s * 0.9))
    const gesamt = breiten.reduce((a, b) => a + b, 0)
    // Reicht es nicht, geben die breiten Spalten ab, die schmalsten zuletzt.
    const mindest = Math.min(SPALTE, platz / Math.max(1, n))
    const enger = gesamt > platz ? (platz - mindest * n) / (gesamt - mindest * n) : 1
    const spalten = breiten.map((b) => mindest + (b - mindest) * enger)
    const belegt = spalten.reduce((a, b) => a + b, 0)
    const luft = Math.min(26, Math.max(0, platz - belegt) / (n + 1))
    // Ein einzelner Gegner steht etwas rechts, gegenüber von Ronja.
    let x = (m.b - belegt - luft * (n - 1)) / 2 + (n === 1 ? Math.min(26, (platz - gesamt) / 4) : 0)
    reihe.classList.toggle('eng', n > 3 && luft < ENG)
    const hh = 454 * m.heldSkala
    const unterTafel = zeichen.thermometer ? THERMOMETER_H : 0
    ansichten.forEach((a, i) => {
      const spalte = spalten[i] as number
      a.platz = spalte + luft - 3
      const { b, h } = natur[i] as { b: number; h: number }
      a.b = b * s
      a.h = h * s
      a.x = x + spalte / 2
      const boden = m.boden * (n > 2 && i % 2 ? 1.045 : 1.01)
      a.oben = boden - a.h
      // Ein bis zwei Zeilen, je nachdem, was in der Spalte nebeneinander Platz hat.
      setzeStil(a.schilder, { 'max-width': `${n === 1 ? m.b * 0.6 : a.platz}px` })
      const schilderH = a.schilder.offsetHeight
      const tafelUnten = Math.max(m.kopf + TAFEL_H, Math.min(a.oben + 4, m.tafelBis) - unterTafel - schilderH)
      const oben = tafelUnten - TAFEL_H
      setzeStil(a.e, {
        left: `${x}px`,
        top: `${oben}px`,
        width: `${spalte}px`,
        height: `${boden - oben + 6}px`,
        '--fb': `${a.b}px`,
        '--fh': `${a.h}px`,
        '--tiefe': boden > m.boden * 1.02 ? '2' : '1',
        // Oben auf der Maschine: Weiter unten stünde der Hund davor.
        '--ball': `${Math.min(Math.max(a.oben, tafelUnten + THERMOMETER_H + schilderH) + 2, m.heldBoden - hh - BALL_H - 2) - oben}px`,
      })
      x += spalte + luft
    })
    const hb = 664 * m.heldSkala
    setzeStil(held, {
      left: `${m.b * 0.36 - hb / 2}px`,
      top: `${m.heldBoden - hh}px`,
      width: `${hb}px`,
      height: `${hh}px`,
    })
    setzeStil(tafel, {
      left: `${m.seite + 8}px`,
      top: `${m.zeile}px`,
      width: `${m.b - 2 * m.seite - 16}px`,
    })
    for (const a of ansichten) zeichneGegner(a)
    zeichneHeld()
  }

  // ---------- Anzeigen ----------
  function zeichneGegner(a: Ansicht) {
    a.balken.setze(a.kraft, a.max, a.schutz)
    const spalte = Math.max(SPALTE, parseFloat(a.e.style.width) || SPALTE)
    const aus = a.kraft <= 0
    const eis = !aus && (a.zustaende.eingefroren ?? 0) > 0
    const { frost = 0, ...sonst } = a.zustaende
    zeichneThermometer(a.thermometer, !aus && (zeichen.thermometer || frost > 0) ? frost : null, a.schwelle)
    zeichneZustaende(a.zeile, sonst, {
      ...{ marken: Math.floor(spalte / MARKE), breite: a.platz, vorn: zeichen.vorn },
    })
    zeichneBaelle(a.ballreihe, a.baelle)
    a.e.classList.toggle('eis', eis)
    a.e.classList.toggle('aus', aus)
    a.e.disabled = aus
    const { name } = a
    a.e.setAttribute(
      'aria-label',
      [
        aus ? `${name}, ${KAMPF.ausgefallen}` : KAMPF.gegnerSagt(name, a.kraft, a.max),
        a.schutz > 0 ? KAMPF.schutz(a.schutz) : '',
        aus ? '' : eis ? KAMPF.laesstAus : (a.absicht.getAttribute('aria-label') ?? ''),
        a.baelle > 0 ? KAMPF.baelle(a.baelle) : '',
      ]
        .filter(Boolean)
        .join('. '),
    )
  }
  function zeichneHeld() {
    heldBalken.setze(ich.kraft, ich.max, ich.schutz)
    zeichen.laufend?.(ich)
    const breite = parseFloat(tafel.style.width) || 200
    zeichneZustaende(heldZustaende, ich.zustaende, { marken: Math.floor(breite / 32) })
    tafel.setAttribute(
      'aria-label',
      [
        `${heldDef(o.held).name}. ${KAMPF.kraft(ich.kraft, ich.max)}, ${KAMPF.schutz(ich.schutz)}`,
        ...(zeichenSagt && !schild ? [zeichenSagt] : []),
      ].join('. '),
    )
  }
  function zeichneZeichen(l: Lauf) {
    zeichenSagt = zeichen.zeichne?.(l) ?? ''
    schild?.setAttribute('aria-label', zeichenSagt)
  }
  /** `wartet`: Eine träge Maschine tut diese Runde nichts, ihre Handlung kommt erst nächste. */
  function zeichneAbsicht(a: Ansicht, g: Gegner, schaden: AbsichtSchaden | null, wartet: boolean) {
    const zug = MASCHINEN[g.id]?.zuege[g.absicht.zug]
    const arten = wartet ? ['pause'] : (zug?.absicht ?? []).slice(0, 2)
    // Ungleiche Treffer stehen als Summe da, die Reihe hätte neben drei anderen Maschinen nicht Platz.
    const einzeln = schaden?.treffer
    const zahl = !schaden
      ? ''
      : einzeln
        ? String(einzeln.reduce((a, b) => a + b, 0))
        : `${schaden.mal > 1 ? `${schaden.mal}×` : ''}${schaden.schaden}`
    const sagt = einzeln ? einzeln.join(', ') : zahl
    a.absicht.replaceChildren(
      ...arten.map((art) => symbol(`absicht_${art}`)),
      ...(zahl ? [el('b', '', zahl)] : []),
    )
    a.absicht.classList.toggle('angriff', Boolean(schaden))
    a.absicht.classList.remove('vorbei')
    a.absicht.hidden = arten.length === 0
    a.absicht.setAttribute(
      'aria-label',
      wartet ? KAMPF.wartetNoch : zug ? `${KAMPF.hatVor}: ${zug.name}${sagt ? ` ${sagt}` : ''}` : '',
    )
  }

  function stelleHeld(b: Heldenbild) {
    if (pose === b && ronja.get(b)?.classList.contains('an')) return
    ronja.get(pose)?.classList.remove('an')
    pose = b
    ronja.get(b)?.classList.add('an')
    heldStand.classList.toggle('atmet', b === 'ruhe')
  }

  // ---------- Bewegungen ----------
  const mitte = (wer: Wer): Punkt => {
    if (wer !== 'held') {
      const a = finde(wer)
      if (a) return { x: a.x, y: a.oben + a.h * 0.4 }
    }
    const m = o.masse()
    return { x: m.b * 0.36, y: m.heldBoden - 454 * m.heldSkala * 0.5 }
  }
  /** Schwebende Zahl oder kurzes Wort über einer Figur */
  function schwebe(wer: Wer, klasse: string, ...inhalt: (Node | string)[]) {
    const p = mitte(wer)
    versatz = (versatz + 1) % 3
    const e = el('span', `schwebt ${klasse}`, ...inhalt)
    const x = Math.max(34, Math.min(o.masse().b - 34, p.x + (versatz - 1) * 20))
    schweben.append(e)
    const bei = (y: number, s: number) => ({
      transform: `translate(${x}px, ${p.y + y}px) translate(-50%, -50%) scale(${s})`,
    })
    bewegung.spiele(
      e,
      [
        { ...bei(6, 0.6), opacity: 0 },
        { ...bei(-14, 1.18), opacity: 1, offset: 0.14 },
        { ...bei(-20, 1), opacity: 1, offset: 0.6 },
        { ...bei(-44, 0.95), opacity: 0 },
      ],
      850,
      { kurve: 'ease-out', danach: () => e.remove() },
    )
  }
  function wackle(e: Element, weite: number) {
    bewegung.spiele(
      e,
      [0, 1, -0.8, 0.5, -0.3, 0].map((f) => ({ transform: `translateX(${f * weite}px)` })),
      240,
      { art: 'wackeln' },
    )
  }
  function blitze(e: Element) {
    bewegung.spiele(e, [{ opacity: 0.8 }, { opacity: 1 }], 110, {
      art: 'blitz',
    })
  }
  /** Kurzer Stern an der Stelle des Treffers */
  function schlageEin(wer: Wer, gross: number) {
    if (bewegung.ruhig()) return
    const p = mitte(wer)
    const e = el('span', 'einschlag')
    schweben.append(e)
    const bei = (s: number, grad: number) => ({
      transform: `translate(${p.x}px, ${p.y}px) translate(-50%, -50%) rotate(${grad}deg) scale(${s})`,
    })
    bewegung.spiele(
      e,
      [
        { ...bei(gross * 0.3, -20), opacity: 1 },
        { ...bei(gross, 8), opacity: 1, offset: 0.35 },
        { ...bei(gross * 1.25, 16), opacity: 0 },
      ],
      260,
      { danach: () => e.remove() },
    )
  }
  /** Schrauben und Blech fliegen weg. */
  function streue(p: Punkt, anzahl: number, weite: number) {
    if (bewegung.ruhig()) return
    for (let i = 0; i < anzahl; i++) {
      const e = el('span', `splitter s${i % 3}`)
      schweben.append(e)
      const w = (i / anzahl) * 2 * Math.PI + 0.4
      const f = weite * (0.7 + 0.3 * ((i * 7) % 5) * 0.4)
      const bei = (x: number, y: number, grad: number) =>
        `translate(${p.x + x}px, ${p.y + y}px) translate(-50%, -50%) rotate(${grad}deg)`
      bewegung.spiele(
        e,
        [
          { transform: bei(0, 0, 0), opacity: 1 },
          {
            transform: bei(Math.cos(w) * f, Math.sin(w) * f * 0.7 - weite * 0.4, 260),
            opacity: 1,
            offset: 0.55,
          },
          { transform: bei(Math.cos(w) * f * 1.25, Math.sin(w) * f * 0.7 + weite * 0.5, 420), opacity: 0 },
        ],
        620,
        { kurve: 'ease-out', danach: () => e.remove() },
      )
    }
  }
  function springe(ziel: Wer) {
    const von = mitte('held')
    const nach = mitte(ziel)
    const dx = (nach.x - von.x) * 0.3
    const dy = (nach.y - von.y) * 0.3
    stelleHeld('ausholen')
    bewegung.spiele(
      heldStand,
      [
        { transform: 'translate(0, 0)' },
        { transform: 'translate(-12px, 4px)', offset: 0.22 },
        { transform: `translate(${dx}px, ${dy}px)`, offset: 0.45 },
        { transform: 'translate(0, 0)' },
      ],
      420,
      {
        danach: () => {
          if (pose === 'angriff' || pose === 'ausholen') stelleHeld('ruhe')
        },
      },
    )
  }
  function drehe() {
    dreht = true
    const schritte = bewegung.ruhig() ? 1 : 6
    const bilder: Heldenbild[] = ['dreh0', 'dreh1', 'dreh2', 'dreh3', 'dreh4', 'dreh5']
    stelleHeld('dreh1')
    const a = bewegung.spiele(
      heldStand,
      [
        { transform: 'translateY(0)' },
        { transform: 'translateY(-16px)', offset: 0.5 },
        { transform: 'translateY(0)' },
      ],
      430,
      {
        danach: () => {
          if (pose.startsWith('dreh')) stelleHeld('ruhe')
        },
      },
    )
    if (!a || schritte === 1) return
    const lauf = () => {
      if (a.playState !== 'running' && a.playState !== 'paused') return
      const t = a.effect?.getComputedTiming().progress ?? 1
      stelleHeld(bilder[Math.min(11, Math.floor(t * 12)) % 6] as Heldenbild)
      requestAnimationFrame(lauf)
    }
    requestAnimationFrame(lauf)
  }

  const zeichenort = (): Punkt => {
    if (!schild) return mitte('held')
    const [a, b] = [schild.getBoundingClientRect(), wohin.getBoundingClientRect()]
    // Leer ist es ausgeblendet: Dann gilt die Stelle, an der es mit einem Ding stünde.
    if (!a.width) return { x: o.masse().b - 32, y: o.masse().zeile - 58 }
    return { x: a.left - b.left + a.width / 2, y: a.top - b.top + a.height / 2 }
  }
  const werkzeug = {
    bewegung,
    finde,
    mitte,
    zeichenort,
    schwebe,
    wackle,
    blitze,
    zeichne: zeichneGegner,
    huepfe() {
      if (!schild) return
      bewegung.spiele(
        schild,
        [
          { transform: 'none' },
          { transform: 'translateY(-4px) scale(1.12)', offset: 0.35 },
          { transform: 'none' },
        ],
        300,
      )
    },
    funken,
    schweben,
  }

  /** Führt ein Ereignis vor und gibt an, wie lange (ms) das nächste warten soll. `nurEffekt`: Der Stand stimmt schon. */
  function zeige(e: Ereignis, nurEffekt = false): number {
    const rechne = (
      wer: Wer,
      tu: (s: { kraft: number; schutz: number; zustaende: Record<string, number> }) => void,
    ) => {
      if (nurEffekt) return
      if (wer === 'held') {
        tu(ich)
        zeichneHeld()
      } else {
        const a = finde(wer)
        if (!a) return
        tu(a)
        zeichneGegner(a)
      }
    }
    switch (e.art) {
      case 'gespielt':
        imSprung = false
        dreht = false
        letztesZiel = null
        return 60
      case 'entladen':
        if (dreht) return 0
        drehe()
        return 120
      case 'gegnerZug': {
        const a = finde(e.nr)
        if (!a) return 0
        letztesZiel = null
        dreht = false
        a.absicht.classList.add('vorbei')
        bewegung.spiele(
          a.stand,
          [{ transform: 'none' }, { transform: 'translateY(-7px)' }, { transform: 'none' }],
          200,
        )
        return 170
      }
      // Schild und Maschine melden sich, kurz bevor sie den anderen hilft. Was nur sie selbst betrifft, sieht man an ihr.
      case 'attribut': {
        const a = finde(e.nr)
        if (!a || attribut(e.attribut).art !== 'gruppe' || bewegung.ruhig()) return 0
        const huepft = (was: Element | null, gross: string) =>
          was &&
          bewegung.spiele(
            was,
            ['none', gross, 'none'].map((transform) => ({ transform })),
            GEBER_MS,
          )
        huepft(a.schilder.querySelector(`[data-attribut="${e.attribut}"]`), 'scale(1.35)')
        huepft(a.stand, 'translateY(-6px) scale(1.05)')
        return GEBER_MS / 2
      }
      case 'angriff': {
        if (e.wer === 'held') {
          const nochmals = letztesZiel === e.ziel
          letztesZiel = e.ziel
          if (dreht) return 0
          if (imSprung && !nochmals) return 0
          imSprung = true
          springe(e.ziel)
          bewegung.nach(90, () => {
            if (pose === 'ausholen') stelleHeld('angriff')
          })
          return nochmals ? 130 : 160
        }
        const a = finde(e.wer)
        if (!a) return 0
        const nochmals = letztesZiel === e.wer
        letztesZiel = e.wer
        const von = mitte(e.wer)
        const nach = mitte('held')
        const kurz = nochmals ? 0.6 : 1
        bewegung.spiele(
          a.stand,
          [
            { transform: 'translate(0, 0)' },
            { transform: 'translate(6px, -8px)', offset: 0.25 },
            {
              transform: `translate(${(nach.x - von.x) * 0.2 * kurz}px, ${(nach.y - von.y) * 0.3 * kurz}px)`,
              offset: 0.5,
            },
            { transform: 'translate(0, 0)' },
          ],
          nochmals ? 260 : 380,
        )
        return nochmals ? 120 : 180
      }
      case 'schaden': {
        rechne(e.wer, (s) => {
          s.kraft = Math.max(0, s.kraft - e.kraft)
          s.schutz = Math.max(0, s.schutz - e.schutz)
        })
        if (e.schutz > 0) schwebe(e.wer, 'block', symbol('schutz'), `−${e.schutz}`)
        if (e.kraft > 0) schwebe(e.wer, e.kraft >= 15 ? 'treffer viel' : 'treffer', `−${e.kraft}`)
        if (e.kraft + e.schutz === 0) schwebe(e.wer, 'block', '0')
        if (e.wer === 'held') {
          if (e.kraft > 0 && !dreht) {
            stelleHeld('treffer')
            bewegung.spiele(
              heldStand,
              [
                { transform: 'none' },
                { transform: 'translate(-14px, 3px)', offset: 0.3 },
                { transform: 'none' },
              ],
              260,
              {
                danach: () => {
                  if (pose === 'treffer') stelleHeld('ruhe')
                },
              },
            )
            blitze(heldStand)
            schlageEin('held', Math.min(1.4, 0.7 + e.kraft / 25))
            if (e.kraft >= 15) wackle(wohin, 7)
          } else wackle(heldStand, 3)
          return 200
        }
        const a = finde(e.wer)
        if (a && e.kraft > 0) {
          bewegung.spiele(
            a.stand,
            [
              { transform: 'none' },
              { transform: 'translate(10px, -5px) rotate(2deg)', offset: 0.3 },
              { transform: 'none' },
            ],
            240,
          )
          blitze(a.stand)
          schlageEin(e.wer, Math.min(1.5, 0.7 + e.kraft / 25))
          if (e.kraft >= 15) wackle(wohin, 4)
        } else if (a) wackle(a.stand, 3)
        return dreht || (imSprung && letztesZiel !== e.wer) ? 70 : 110
      }
      case 'schutz':
        rechne(e.wer, (s) => (s.schutz += e.n))
        if (e.n <= 0) return 0
        schwebe(e.wer, 'schutz', symbol('schutz'), `+${e.n}`)
        return 130
      case 'schutzWeg':
        rechne(e.wer, (s) => (s.schutz = Math.max(0, s.schutz - e.n)))
        return 30
      case 'heilen':
        rechne(e.wer, (s) => (s.kraft += e.n))
        if (e.n <= 0) return 0
        schwebe(e.wer, 'heil', symbol('kraft'), `+${e.n}`)
        return 130
      case 'maxKraft':
        if (!nurEffekt) ich.max = e.jetzt
        return 0
      case 'zustand':
        rechne(e.wer, (s) => (s.zustaende = { ...s.zustaende, [e.z]: e.jetzt }))
        if (e.n <= 0) return 0
        schwebe(e.wer, 'zust', symbol(zustandssymbol(e.z)), `+${e.n}`)
        return 140
      case 'abgewehrt':
        schwebe(e.wer, 'wort', symbol('zustand_blech'), KAMPF.abgewehrt)
        return 160
      case 'schwung':
        if (!nurEffekt) {
          ich.schwung = e.jetzt
          zeichen.laufend?.(ich)
        }
        return 0
      case 'gegnerPhase': {
        const a = finde(e.nr)
        if (!a) return 0
        a.phase = e.phase
        tausche(a.bilder['0'], maschinenbild(a, '0'))
        tausche(a.bilder['1'], maschinenbild(a, '1'))
        wackle(a.stand, 9)
        blitze(a.stand)
        return 420
      }
      case 'abgebrochen': {
        const a = finde(e.nr)
        a?.absicht.classList.add('vorbei')
        schwebe(e.nr, 'wort', KAMPF.abgebrochen)
        return 260
      }
      case 'geplatzt':
        schwebe(e.nr, 'treffer viel', symbol('wucht'), KAMPF.geplatzt)
        wackle(wohin, 6)
        return 260
      case 'besiegt': {
        const a = finde(e.nr)
        if (!a) return 0
        if (!nurEffekt) {
          a.kraft = 0
          a.schutz = 0
          zeichneGegner(a)
        }
        bewegung.spiele(
          a.stand,
          [
            { transform: 'translateY(-16px) rotate(-6deg)', opacity: 1 },
            { transform: 'translateY(0) rotate(3deg)', opacity: 1, offset: 0.6 },
            { transform: 'none', opacity: 1 },
          ],
          300,
          { kurve: 'ease-in' },
        )
        streue(mitte(e.nr), 8, Math.max(50, a.b * 0.45))
        return 240
      }
      case 'eingesaugt':
        schwebe(e.nr, 'wort', KAMPF.eingesaugt(e.karten.length))
        return 420
      case 'aufgestanden':
        if (!nurEffekt) ich.kraft = e.kraft
        zeichneHeld()
        return 500
      default:
        return zeigeHundeereignis(e, nurEffekt, werkzeug) ?? 0
    }
  }

  stelleHeld('ruhe')
  return {
    tafel,
    richte,
    zeige,
    mitte,
    /** Dorthin fliegen vergrabene Karten, von dort kommen sie zurück. */
    zeichenort,
    /** Das Zeichen stimmt sofort, wie Hand und Stapel. */
    zeichneZeichen(l: Lauf) {
      zeichneZeichen(l)
      zeichneHeld()
    },
    zeichenfenster: (l: Lauf) => zeichen.fenster(l),
    /** Alle Bilder dieses Kampfs, damit beim Schlag nichts nachlädt */
    laden: (l: Lauf) =>
      ladeVor([
        ...RONJA.map((b) => heldenbild(o.held, b)),
        ...(l.kampf?.gegner ?? []).flatMap((g) =>
          (['0', '1', 'ko'] as const).map((b) => maschinenbild(g, b)),
        ),
        ...['kraft', 'schutz', 'wucht'].map(symbolpfad),
      ]),
    gleicheAn(l: Lauf) {
      ich = {
        kraft: l.kraft,
        max: l.maxKraft,
        schutz: l.kampf?.schutz ?? 0,
        zustaende: { ...l.kampf?.zustaende },
        schwung: l.kampf?.schwung ?? 0,
      }
      imSprung = false
      dreht = false
      zeichneZeichen(l)
      const { kampf } = l
      if (kampf) {
        tausche(ort, ortsbild(kampfort(l)))
        const alt = new Map(ansichten.map((a) => [a.nr, a]))
        const zahlen = absichten(l)
        const neu: Ansicht[] = []
        ansichten = kampf.gegner.map((g) => {
          let a = alt.get(g.nr)
          alt.delete(g.nr)
          if (!a) neu.push((a = baue(g)))
          a.kraft = g.kraft
          a.max = g.maxKraft
          a.schutz = g.schutz
          a.zustaende = { ...g.zustaende }
          a.schwelle = schwelleVon(l, g)
          a.baelle = (kampf.baelle ?? []).filter((b) => b.ziel === g.nr).length
          if (a.phase !== g.phase) {
            a.phase = g.phase
            tausche(a.bilder['0'], maschinenbild(g, '0'))
            tausche(a.bilder['1'], maschinenbild(g, '1'))
          }
          if (g.kraft > 0) zeichneAbsicht(a, g, zahlen.get(g.nr) ?? null, wartetNoch(kampf, g))
          return a
        })
        for (const a of alt.values()) a.e.remove()
        for (const a of neu) reihe.append(a.e)
        for (const a of neu) {
          bewegung.spiele(
            a.stand,
            [
              { transform: 'translate(70px, 0)', opacity: 0 },
              { transform: 'none', opacity: 1 },
            ],
            320,
          )
        }
      }
      richte()
    },
    pose: stelleHeld,
    /** Nach dem letzten Schlag: Der Hund hüpft, und es regnet Schrauben. */
    feiere() {
      const m = o.masse()
      stelleHeld('ruhe')
      bewegung.spiele(
        heldStand,
        [0, -18, 0, -11, 0].map((y) => ({ transform: `translateY(${y}px)` })),
        640,
        { art: 'wackeln' },
      )
      streue({ x: m.b / 2, y: m.boden * 0.7 }, 14, m.b * 0.42)
    },
    /** Kommender Verlust je Maschine und eigener Zuwachs an Schutz; null räumt alles weg. */
    zeigeVorschau(v: { gegner: Map<number, Verlust>; schutz: number[] } | null) {
      for (const a of ansichten) a.balken.vorschau((a.kraft > 0 && v?.gegner.get(a.nr)) || null)
      const [von, bis] = [Math.min(...(v?.schutz ?? [])), Math.max(0, ...(v?.schutz ?? []))]
      gewinn.hidden = !bis
      gewinn.classList.toggle('spanne', bis > von)
      schreibe(gewinnZahl, bis > von ? KAMPF.schutzSpanne(von, bis) : `+${bis}`)
    },
    /** Funken zwischen diesen Maschinen, solange die Karte gewählt ist; `schlaege`: Schaden im Ganzen je mögliches Ziel */
    verbinde(nrn: number[], schlaege?: Map<number, number>) {
      for (const a of ansichten) zeigeSchlag(a.e, a.zeile, schlaege?.get(a.nr))
      vorfunken.zeige(
        leitung(
          ansichten
            .filter((a) => a.kraft > 0 || nrn.includes(a.nr))
            .map((a) => ({
              x: a.x,
              y: parseFloat(a.e.style.top) + ABSICHT_MITTE,
              dran: nrn.includes(a.nr),
            })),
        ),
      )
    },
    /** `waehlbar`: Jede Maschine lässt sich als Ziel antippen. `nr`: das gerade gewählte Ziel. */
    zeigeZiele(waehlbar: boolean, nr: number | null) {
      reihe.classList.toggle('waehlbar', waehlbar)
      for (const a of ansichten) a.e.classList.toggle('ziel', a.nr === nr)
    },
    /** Maschine an dieser Stelle, mit etwas Spielraum; `lebt` prüft am echten Zustand. */
    gegnerBei(x: number, y: number, lebt: (nr: number) => boolean): number | null {
      if (y > o.masse().boden * 1.05 + 34) return null
      let beste: Ansicht | null = null
      for (const a of ansichten) {
        if (!lebt(a.nr)) continue
        if (!beste || Math.abs(a.x - x) < Math.abs(beste.x - x)) beste = a
      }
      if (!beste) return null
      const halb = Math.max(SPALTE, beste.b) / 2 + 24
      return Math.abs(beste.x - x) <= halb ? beste.nr : null
    },
    /** Stehende Maschinen von links nach rechts */
    element: (nr: number) => finde(nr)?.e ?? null,
  }
}
export type Buehne = ReturnType<typeof erstelleBuehne>
