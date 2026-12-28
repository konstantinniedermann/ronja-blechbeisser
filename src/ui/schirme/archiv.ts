// Sammlung und letzte Läufe
import { KARTEN, MASCHINEN, PAKETE, RELIKTE } from '../../daten/index.ts'
import { AUFGEGEBEN } from '../../sim/lauf.ts'
import type { HeldId, KarteDef, MaschineDef, ReliktDef } from '../../sim/typen.ts'
import { bild, bildpfad, kartenbild, maschinenbild, symbol } from '../bild.ts'
import { el, knopf, type Kind } from '../dom.ts'
import { heldStand, HUNDEFOLGE, zeigbareLaeufe, type LaufEintrag } from '../fortschritt.ts'
import { kleineKarte } from '../karte.ts'
import { reliktbild, reliktrahmen } from '../relikt.ts'
import { ALLG, ENDE, KOPF, LETZTE, MENUE, MODUS, SAMMLUNG, trenne, WAHL } from '../texte.ts'
import { deckFenster, reiterleiste } from './deck.ts'
import { kartenFenster, reliktFenster } from './fenster.ts'
import { hundename, modusname } from './logik.ts'
import { marke, menueschirm, type App, type Schirmbau } from './schirm.ts'

type Abteilung = keyof typeof SAMMLUNG.arten
let abteilung: Abteilung = 'karten'

const HUNDE: readonly HeldId[] = ['ronja', ...HUNDEFOLGE]
const KARTENGRUPPEN: [string, (d: KarteDef) => boolean][] = [
  ...HUNDE.map((h): [string, (d: KarteDef) => boolean] => [hundename(h), (d) => d.held === h]),
  [SAMMLUNG.gruppe.neutral, (d) => d.held === 'neutral'],
  [SAMMLUNG.gruppe.last, (d) => d.held === 'schrott' || d.held === 'fluch'],
]

export function sammlungSchirm(app: App): Schirmbau {
  const f = app.speicher.fortschritt()
  const paketVon = (id: string) =>
    PAKETE.find((p) => !f.pakete.includes(p.id) && (p.karten.includes(id) || p.relikte.includes(id)))
  const unbekannt = (id: string, umriss: HTMLElement) => {
    const paket = paketVon(id)
    return knopf(
      [umriss, el('span', 'fragezeichen', '?')],
      () =>
        app.fenster({
          titel: SAMMLUNG.unbekannt,
          inhalt: [el('p', '', paket ? SAMMLUNG.paket(paket.name) : SAMMLUNG.offen)],
        }),
      { klasse: 'blank umriss', sagt: ALLG.unbekannt },
    )
  }
  const karte = (d: KarteDef) =>
    f.gesehen.karten.includes(d.id)
      ? kleineKarte({
          karte: { id: d.id, plus: false },
          tipp: () => kartenFenster(app, { id: d.id, plus: false }),
        })
      : unbekannt(d.id, bild(kartenbild(d)))
  const relikt = (d: ReliktDef) =>
    f.gesehen.relikte.includes(d.id)
      ? knopf([symbol(`relikt_${d.id}`), el('span', '', trenne(d.name))], () => reliktFenster(app, d.id), {
          klasse: `blank warending ${reliktrahmen(d)}`,
        })
      : unbekannt(d.id, symbol(`relikt_${d.id}`))
  const maschine = (d: MaschineDef) => {
    const b = bild(maschinenbild({ id: d.id, phase: 0 }, '0'))
    return f.gesehen.maschinen.includes(d.id)
      ? knopf([b, el('span', '', trenne(d.name))], () => maschinenFenster(app, d), {
          klasse: 'blank warending',
        })
      : unbekannt(d.id, b)
  }
  const gruppe = (titel: string | null, kinder: HTMLElement[]) =>
    kinder.length === 0
      ? null
      : el(
          'section',
          'auswahl',
          titel ? el('h2', '', titel) : null,
          el('div', 'rasterplatz', el('div', 'raster', ...kinder)),
        )

  const inhalt: Record<Abteilung, () => { von: string[]; gesehen: string[]; teile: Kind[] }> = {
    karten: () => ({
      von: Object.keys(KARTEN),
      gesehen: f.gesehen.karten,
      teile: KARTENGRUPPEN.map(([titel, passt]) =>
        gruppe(titel, Object.values(KARTEN).filter(passt).map(karte)),
      ),
    }),
    relikte: () => ({
      von: Object.keys(RELIKTE),
      gesehen: f.gesehen.relikte,
      teile: [undefined, ...HUNDE].map((h) =>
        gruppe(
          h ? hundename(h) : SAMMLUNG.gruppe.neutral,
          Object.values(RELIKTE)
            .filter((d) => d.held === h)
            .map(relikt),
        ),
      ),
    }),
    maschinen: () => ({
      von: Object.keys(MASCHINEN),
      gesehen: f.gesehen.maschinen,
      teile: [gruppe(null, Object.values(MASCHINEN).map(maschine))],
    }),
  }
  const platz = el('div', 'stapel')
  const fuelle = () => {
    const { von, gesehen, teile } = inhalt[abteilung]()
    platz.replaceChildren(
      el('p', 'leise mitte', SAMMLUNG.stand(von.filter((id) => gesehen.includes(id)).length, von.length)),
      ...(teile.filter(Boolean) as Node[]),
    )
  }
  fuelle()
  const e = menueschirm(app, SAMMLUNG.titel, platz)
  e.querySelector('.menuekopf')!.after(
    reiterleiste({
      sagt: SAMMLUNG.titel,
      werte: SAMMLUNG.arten,
      jetzt: abteilung,
      tipp: (w) => {
        abteilung = w
        fuelle()
        e.querySelector('.menueinhalt')!.scrollTop = 0
      },
    }),
  )
  return { ort: 'titel', dunkel: 'stark', musik: 'menue', e }
}

function maschinenFenster(app: App, d: MaschineDef): void {
  app.fenster({
    titel: d.name,
    inhalt: [
      el(
        'div',
        'scroll stapel',
        bild(maschinenbild({ id: d.id, phase: 0 }, '0'), 'ortsbild'),
        marke('kraft', SAMMLUNG.kraft(...d.kraft)),
        d.tipp ? el('p', '', d.tipp) : null,
        el('h3', '', SAMMLUNG.kann),
        el(
          'ul',
          'ergebnis',
          ...Object.values(d.zuege).map((z) =>
            el('li', '', symbol(`absicht_${z.absicht[0] ?? 'pause'}`), el('span', '', z.name)),
          ),
        ),
      ),
    ],
  })
}

// ---------- Letzte Läufe ----------
const wie = (e: LaufEintrag): string => {
  if (e.sieg) return LETZTE.sieg
  if (e.ende === AUFGEGEBEN) return LETZTE.aufgegeben
  const d = e.ende === null ? undefined : MASCHINEN[e.ende]
  return d ? LETZTE.durch(d.name) : LETZTE.verloren
}
const wann = (zeit: number) =>
  new Date(zeit).toLocaleDateString('de-CH', { day: 'numeric', month: 'numeric', year: 'numeric' })

function laufFenster(app: App, e: LaufEintrag): void {
  app.fenster({
    titel: e.sieg ? LETZTE.sieg : LETZTE.weit(e.akt, e.reihe),
    inhalt: [
      el(
        'div',
        'scroll stapel',
        el('p', '', `${wie(e)}. ${LETZTE.punkte(e.punkte)}, ${WAHL.stufe(e.stufe)}.`),
        el('h3', '', KOPF.relikte),
        el(
          'div',
          'reliktreihe',
          ...e.relikte.map((id) =>
            knopf(reliktbild(id), () => reliktFenster(app, id), {
              klasse: 'blank kopf-ding',
              sagt: RELIKTE[id]?.name,
            }),
          ),
        ),
        el('p', 'leise seedzeile', `${MENUE.seed} `, el('b', 'seed', e.seed)),
      ),
    ],
    fuss: [knopf(`${ENDE.deck} (${e.deck.length})`, () => deckFenster(app, { karten: e.deck }))],
  })
}

export function letzteSchirm(app: App): Schirmbau {
  const f = app.speicher.fortschritt()
  const laeufe = zeigbareLaeufe(f)
  const gelaufen = HUNDE.map((h) => ({ h, s: heldStand(f, h) })).filter(({ s }) => s.laeufe > 0)
  const zahl = (name: string, n: number) => el('div', '', el('b', '', n), el('span', '', name))
  return {
    ort: 'titel',
    dunkel: 'stark',
    musik: 'menue',
    e: menueschirm(
      app,
      LETZTE.titel,
      ...gelaufen.map(({ h, s }) =>
        el(
          'section',
          { klasse: 'tafel', attr: { 'data-stand': h } },
          gelaufen.length > 1 ? el('h2', 'mitte', hundename(h)) : null,
          el(
            'div',
            'zahlen',
            zahl(LETZTE.laeufe, s.laeufe),
            zahl(LETZTE.siege, s.siege),
            zahl(LETZTE.beste, s.beste),
            s.endlos > 0 ? zahl(MODUS.endlos, s.endlos) : null,
          ),
        ),
      ),
      laeufe.length === 0
        ? el('p', 'mitte', LETZTE.leer)
        : el(
            'div',
            'liste',
            ...laeufe.map((e) =>
              knopf(
                [
                  bild(bildpfad('karten', `${e.held}_${e.sieg ? 'heulen' : 'liegen'}`), 'zeilenbild'),
                  el(
                    'span',
                    '',
                    e.sieg ? LETZTE.sieg : LETZTE.weit(e.akt, e.reihe),
                    e.sieg ? null : el('small', '', wie(e)),
                    el(
                      'small',
                      '',
                      [
                        hundename(e.held),
                        WAHL.stufe(e.stufe),
                        wann(e.zeit),
                        ...[modusname(e) ?? (e.eigenerSeed ? LETZTE.eigenerSeed : [])].flat(),
                      ].join(', '),
                    ),
                  ),
                  el('b', 'rechts', e.punkte),
                ],
                () => laufFenster(app, e),
                { klasse: 'blank zeile', attr: { 'data-lauf': e.kennung } },
              ),
            ),
          ),
    ),
  }
}
