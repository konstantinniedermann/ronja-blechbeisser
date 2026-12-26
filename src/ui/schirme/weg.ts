// Wegkarte: der ganze Akt, der Boss oben. Leuchtende Orte sind ein Tipp entfernt, alle anderen erklären sich.
import { GEBIETE, gruppe, maschine } from '../../daten/index.ts'
import { aktNummer } from '../../sim/punkte.ts'
import type { Knoten, Lauf, Ortsart } from '../../sim/typen.ts'
import { bild, bildpfad, maschinenbild, symbol } from '../bild.ts'
import { el, knopf } from '../dom.ts'
import { AKTE, ENDLOS, fuerHund, ORTSREGEL, WEG } from '../texte.ts'
import { ortsregelFenster } from './fenster.ts'
import { hinweisTafel } from './hinweise.ts'
import { kopf } from './kopf.ts'
import { gegangen, hundename, lagen, stelle, type Lage } from './logik.ts'
import { aktmusik, aktort, akttext, ueberschrift, type App, type Schirmbau } from './schirm.ts'

const SVG = 'http://www.w3.org/2000/svg'
const ARTEN: Ortsart[] = ['kampf', 'hart', 'rast', 'stand', 'kiste', 'spur']

/** Treten mehrere auf, steht die kräftigste für alle. */
const bossVon = (l: Lauf) =>
  gruppe(l.weg.boss)
    .maschinen.map(maschine)
    .reduce((a, b) => (b.kraft[1] > a.kraft[1] ? b : a))
const ortsname = (l: Lauf, k: Knoten) =>
  k.art === 'boss' ? (gruppe(l.weg.boss).name ?? bossVon(l).name) : WEG.ort[k.art]

const SAGT: Record<Lage, string> = {
  hier: WEG.hier,
  gegangen: WEG.gegangen,
  moeglich: WEG.moeglich,
  fern: '',
  gesperrt: '',
  vorbei: '',
}
const WARUM: Record<Lage, string> = {
  hier: WEG.hierText,
  gegangen: WEG.warst,
  moeglich: '',
  fern: WEG.fern,
  gesperrt: WEG.sperre,
  vorbei: WEG.vorbei,
}

const erklaerung = (l: Lauf, art: Knoten['art']) =>
  fuerHund(
    art !== 'boss'
      ? WEG.erklaerung[art]
      : l.endlos
        ? ENDLOS.boss
        : l.akt === AKTE.length
          ? WEG.bossLetzter
          : WEG.erklaerung.boss,
    hundename(l.held),
  )

function erklaere(app: App, k: Knoten, lage: Lage): void {
  const l = app.lauf()
  const boss = k.art === 'boss' ? bossVon(l) : null
  app.fenster({
    titel: ortsname(l, k),
    inhalt: [
      el(
        'div',
        'ding',
        boss
          ? bild(maschinenbild({ id: boss.id, phase: 0 }, '0'), 'ding-bild gross')
          : symbol(`ort_${k.art}`, 'ding-bild'),
        el(
          'div',
          '',
          boss?.tipp ? el('p', '', boss.tipp) : null,
          el('p', '', erklaerung(l, k.art)),
          el('p', 'leise', WARUM[lage]),
        ),
      ),
    ],
  })
}

function legendenFenster(app: App): void {
  app.fenster({
    titel: WEG.legende,
    inhalt: [
      el(
        'div',
        'scroll liste',
        ...[...ARTEN, 'boss' as const].map((art) =>
          el(
            'div',
            'zeile',
            symbol(`ort_${art}`, 'zeilenbild'),
            el('span', '', WEG.ort[art], el('small', '', erklaerung(app.lauf(), art))),
          ),
        ),
      ),
    ],
  })
}

function linien(l: Lauf, lage: Map<Knoten, Lage>): SVGSVGElement {
  const svg = document.createElementNS(SVG, 'svg')
  svg.setAttribute('viewBox', '0 0 100 100')
  svg.setAttribute('preserveAspectRatio', 'none')
  svg.setAttribute('aria-hidden', 'true')
  const war = (k: Knoten) => ['hier', 'gegangen'].includes(lage.get(k) ?? '')
  for (const a of l.weg.knoten)
    for (const b of l.weg.knoten) {
      if (b.reihe !== a.reihe + 1 || !a.nach.includes(b.spalte)) continue
      const von = stelle(a)
      const bis = stelle(b)
      const strich = document.createElementNS(SVG, 'line')
      for (const [k, v] of Object.entries({ x1: von.x, y1: von.y, x2: bis.x, y2: bis.y }))
        strich.setAttribute(k, String(v))
      const offen = lage.get(a) === 'hier' && lage.get(b) === 'moeglich'
      const tot = ['vorbei', 'gesperrt'].includes(lage.get(a) ?? '') || lage.get(b) === 'vorbei'
      strich.setAttribute('class', war(a) && war(b) ? 'war' : offen ? 'offen' : tot ? 'tot' : '')
      svg.append(strich)
    }
  return svg
}

/** Schild neben dem Boss: Hier gilt eine Ortsregel. */
function ortsschild(app: App): HTMLElement | null {
  const gebiet = GEBIETE[app.lauf().gebiet ?? '']
  if (!gebiet?.haken) return null
  const regel = gebiet.regel ?? gebiet.name
  return knopf([symbol(`gebiet_${gebiet.id}`), el('span', '', regel)], () => ortsregelFenster(app, gebiet), {
    klasse: 'blank ortsschild',
    sagt: `${ORTSREGEL.titel(gebiet.name, regel)}. ${ORTSREGEL.art}`,
    attr: { 'data-f': 'ortsregel' },
  })
}

/** Das Ziel des Akts, immer im Blick: Der Boss oben am Weg liegt beim Beginn weit ausserhalb. */
function zielleiste(app: App): HTMLElement | null {
  const l = app.lauf()
  const k = l.weg.knoten.find((x) => x.art === 'boss')
  if (!k) return null
  const boss = bossVon(l)
  return knopf(
    [
      bild(maschinenbild({ id: boss.id, phase: 0 }, '0')),
      el(
        'span',
        '',
        WEG.ziel(ortsname(l, k)),
        el('small', '', l.endlos ? ENDLOS.zielText : l.akt === AKTE.length ? WEG.zielLetzter : WEG.zielText),
      ),
    ],
    () => erklaere(app, k, 'fern'),
    { klasse: 'blank zielleiste', attr: { 'data-f': 'ziel' } },
  )
}

export function wegSchirm(app: App): Schirmbau {
  const l = app.lauf()
  const lage = lagen(l, gegangen(l, app.merker.hole(l).spalten))
  const orte = [...lage].map(([k, wie]) => {
    const { x, y } = stelle(k)
    const name = ortsname(l, k)
    return knopf(
      [
        symbol(`ort_${k.art}`),
        wie === 'hier' ? bild(bildpfad('karten', `${l.held}_lauf`), 'weg-held') : null,
        k.art === 'boss' ? el('span', 'weg-boss', name) : null,
      ],
      () =>
        wie === 'moeglich'
          ? app.tu({ art: 'gehe', reihe: k.reihe, spalte: k.spalte })
          : erklaere(app, k, wie),
      {
        klasse: `blank ort ${wie} ort-${k.art}`,
        sagt: [WEG.sagt(name, k.reihe), SAGT[wie]].filter(Boolean).join(', '),
        attr: { 'data-ort': `${k.reihe}-${k.spalte}`, 'data-lage': wie },
        stil: { left: `${x}%`, top: `${y}%` },
      },
    )
  })
  // Vorlesehilfen und Tabulator gehen von unten nach oben.
  const e = el(
    'main',
    'schirm laufschirm wegschirm',
    kopf(app),
    ueberschrift(WEG.titel(aktNummer(l), akttext(l)?.name ?? ''), 'nur-vorlesen'),
    zielleiste(app),
    hinweisTafel(app, 'weg'),
    el(
      'div',
      { klasse: 'scroll wegplatz', attr: { 'data-scroll': `weg-${l.akt}`, 'data-ziel': '.moeglich' } },
      el('div', 'wegkarte', linien(l, lage), ...orte, ortsschild(app)),
    ),
    knopf(
      ARTEN.map((art) => el('span', '', symbol(`ort_${art}`), WEG.ort[art])),
      () => legendenFenster(app),
      { klasse: 'blank legende', attr: { 'aria-description': WEG.legende, 'data-f': 'legende' } },
    ),
  )
  return { ort: aktort(l), dunkel: 'halb', musik: aktmusik(l), e }
}
