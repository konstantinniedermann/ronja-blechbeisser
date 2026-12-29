// Fenster, die mehrere Schirme brauchen: Karte lesen, Relikt, Leckerli, Fachwort, Rückfrage.
import { leckerli, relikt } from '../../daten/index.ts'
import { begriff, gebiettext, leckerlitext, relikttext } from '../../daten/kartentext.ts'
import type { GebietDef, Textzeile } from '../../sim/typen.ts'
import { symbol } from '../bild.ts'
import { el, knopf, type Kind } from '../dom.ts'
import { begriffsbild, grosseKarte, kartenname, textzeile } from '../karte.ts'
import { reliktbild } from '../relikt.ts'
import { DECK, fuerHund, LECKERLITEXT, ORTSREGEL, RELIKTTEXT } from '../texte.ts'
import { ausbaubar, darf, hundename, type Deckkarte } from './logik.ts'
import type { App } from './schirm.ts'

export interface Handlung {
  text: string
  tipp(): void
  /** Warum es nicht geht; der Knopf ist dann gesperrt und der Grund steht darüber. */
  grund?: string | null
  art?: 'haupt' | 'leise'
}

/** Knöpfe einer Handlung; das Fenster schliesst vorher. */
function fussVon(handlungen: Handlung[], zu: () => void): { gruende: Kind[]; knoepfe: HTMLElement[] } {
  const gruende = [...new Set(handlungen.flatMap((h) => (h.grund ? [h.grund] : [])))]
  return {
    gruende: gruende.map((g) => el('p', 'grund', g)),
    knoepfe: handlungen.map((h) =>
      knopf(
        h.text,
        () => {
          zu()
          h.tipp()
        },
        { klasse: `knopf ${h.art ?? 'haupt'}`, attr: { disabled: Boolean(h.grund) } },
      ),
    ),
  }
}

export function begriffFenster(app: App, id: string): void {
  const b = begriff(id)
  app.fenster({ titel: b.name, inhalt: [el('p', '', begriffsbild(id), b.text)] })
}

/** Lesekarte im Fenster. `vergleich` stellt die ausgebaute Fassung daneben. */
export function kartenFenster(
  app: App,
  k: Deckkarte,
  o: { titel?: string; handlungen?: Handlung[]; vergleich?: boolean } = {},
): void {
  const zu = () => f.schliesse()
  const { gruende, knoepfe } = fussVon(o.handlungen ?? [], zu)
  const platz = el('div', 'lesen')
  if (o.vergleich) {
    platz.classList.add('vergleich')
    platz.append(
      el('div', '', el('h3', '', DECK.vorher), grosseKarte({ karte: k })),
      el('div', '', el('h3', '', DECK.nachher), grosseKarte({ karte: { ...k, plus: true } })),
    )
  } else platz.append(grosseKarte({ karte: k }))
  let plus = k.plus
  const schalter =
    !o.vergleich && !k.plus && ausbaubar(k.id)
      ? knopf(
          DECK.ausgebaut,
          () => {
            plus = !plus
            schalter?.setAttribute('aria-pressed', String(plus))
            platz.replaceChildren(grosseKarte({ karte: { ...k, plus } }))
          },
          { klasse: 'knopf schalter', attr: { 'aria-pressed': 'false' } },
        )
      : null
  const f = app.fenster({
    titel: o.titel ?? kartenname(k),
    klasse: o.vergleich ? 'breit' : '',
    inhalt: [el('div', 'scroll', platz), schalter, ...gruende],
    fuss: knoepfe,
  })
}

/** Symbol gross, Name im Titel, Text darunter */
function dingFenster(
  app: App,
  o: { titel: string; bild: HTMLElement; art?: string; text: Kind[]; handlungen: Handlung[] },
): void {
  const { gruende, knoepfe } = fussVon(o.handlungen, () => f.schliesse())
  const f = app.fenster({
    titel: o.titel,
    inhalt: [
      el(
        'div',
        'ding',
        o.bild,
        el('div', '', o.art ? el('p', 'leise', o.art) : null, el('p', '', ...o.text)),
      ),
      ...gruende,
    ],
    fuss: knoepfe,
  })
}

const mitBegriffen = (app: App, zeile: Textzeile) => textzeile(zeile, (id) => begriffFenster(app, id))

export function reliktFenster(app: App, id: string, handlungen: Handlung[] = []): void {
  const d = relikt(id)
  dingFenster(app, {
    titel: d.name,
    bild: reliktbild(id, 'ding-bild'),
    art: RELIKTTEXT[d.stufe],
    text: mitBegriffen(app, relikttext(id)),
    handlungen,
  })
}

/** Ortsregel des Gebiets */
export function ortsregelFenster(app: App, { id, name, regel = '' }: GebietDef): void {
  dingFenster(app, {
    titel: ORTSREGEL.titel(name, regel),
    bild: symbol(`gebiet_${id}`, 'ding-bild'),
    art: ORTSREGEL.art,
    text: mitBegriffen(app, gebiettext(id)),
    handlungen: [],
  })
}

export function leckerliFenster(app: App, id: string, handlungen: Handlung[] = []): void {
  dingFenster(app, {
    titel: leckerli(id).name,
    bild: symbol(`leckerli_${id}`, 'ding-bild'),
    text: mitBegriffen(app, leckerlitext(id)),
    handlungen,
  })
}

/** Ein Leckerli aus dem eigenen Vorrat: essen oder wegwerfen */
export function vorratFenster(app: App, platz: number): void {
  const l = app.lauf()
  const id = l.leckerli[platz]
  if (!id) return
  const essen = darf(l, { art: 'leckerli', platz })
  const satt = leckerli(id).ueberall && l.kraft >= l.maxKraft
  leckerliFenster(app, id, [
    {
      text: LECKERLITEXT.wegwerfen,
      art: 'leise',
      tipp: () => app.tu({ art: 'leckerliWeg', platz }),
    },
    {
      text: LECKERLITEXT.essen,
      grund: essen ? null : satt ? fuerHund(LECKERLITEXT.satt, hundename(l.held)) : LECKERLITEXT.nurKampf,
      tipp: () => app.tu({ art: 'leckerli', platz }),
    },
  ])
}

/** Einmal nachfragen. Das Harmlose steht links und ist die Hauptsache. */
export function frage(
  app: App,
  o: { titel: string; text: string; ja: string; nein: string; tu(): void },
): void {
  const f = app.fenster({
    titel: o.titel,
    inhalt: [el('p', '', o.text)],
    fuss: [
      knopf(o.nein, () => f.schliesse(), { klasse: 'knopf haupt' }),
      knopf(o.ja, () => {
        f.schliesse()
        o.tu()
      }),
    ],
  })
}
