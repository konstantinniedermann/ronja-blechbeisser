// Schlussbild: wer es war, Punkte, Leiste, Freigeschaltetes
import { GEBIETE, HELDEN, MASCHINEN, PAKETE, relikt } from '../../daten/index.ts'
import { AUFGEGEBEN, darfHinauf } from '../../sim/lauf.ts'
import { aktNummer, endlosReihen, punkteTeile } from '../../sim/punkte.ts'
import type { Lauf, PaketDef } from '../../sim/typen.ts'
import { bild, bildpfad, hundeort, symbol } from '../bild.ts'
import { el, knopf, type Kind } from '../dom.ts'
import {
  allesOffen,
  heldStand,
  HUNDEFOLGE,
  leiste,
  naechsterHund,
  neueHundeGezeigt,
  type Fortschritt,
} from '../fortschritt.ts'
import { kleineKarte } from '../karte.ts'
import { reliktrahmen } from '../relikt.ts'
import { EIGEN, ENDE, ENDLOS, fuerHund, HUNDE, TAG, trenne } from '../texte.ts'
import { deckFenster } from './deck.ts'
import { kartenFenster, reliktFenster } from './fenster.ts'
import { hinweisTafel } from './hinweise.ts'
import { hundename } from './logik.ts'
import type { Schluss } from './merker.ts'
import { ueberschrift, type App, type Schirmbau } from './schirm.ts'

export function paketinhalt(app: App, p: PaketDef): HTMLElement {
  return el(
    'div',
    'rasterplatz',
    el(
      'div',
      'raster drei',
      ...p.karten.map((id) =>
        kleineKarte({ karte: { id, plus: false }, tipp: () => kartenFenster(app, { id, plus: false }) }),
      ),
      ...p.relikte.map((id) =>
        knopf(
          [symbol(`relikt_${id}`), el('span', '', trenne(relikt(id).name))],
          () => reliktFenster(app, id),
          {
            klasse: `blank warending ${reliktrahmen(relikt(id))}`,
          },
        ),
      ),
    ),
  )
}

/** Neue Hunde. Kommen mehrere, stehen sie nebeneinander, damit alle ohne Scrollen Platz haben. */
function neueHunde(schluss: Schluss | null): HTMLElement | null {
  const hunde = HUNDEFOLGE.filter((h) => schluss?.hunde.includes(h))
  if (hunde.length === 0) return null
  const einer = hunde.length === 1
  return el(
    'div',
    `neue-hunde${einer ? '' : ' mehrere'}`,
    ...hunde.map((h) =>
      el(
        'section',
        { klasse: 'tafel geoeffnet hund', attr: { 'data-neuer-hund': h } },
        bild(bildpfad('karten', `${h}_sitz`)),
        el(
          'div',
          '',
          el('h2', '', HUNDE.neu(hundename(h))),
          einer ? el('p', '', HELDEN[h]?.spruch ?? HUNDE.neuText) : null,
        ),
      ),
    ),
  )
}

/** Wen man hier ganz gesehen hat, den stellt der Titel nicht nochmals vor. */
function merkeGesehene(app: App, hunde: HTMLElement): void {
  const waechter = new IntersectionObserver(
    (alle) => {
      const da = alle.filter((x) => x.isIntersecting).map((x) => x.target as HTMLElement)
      if (da.length === 0) return
      for (const e of da) waechter.unobserve(e)
      app.speicher.aendereFortschritt((f) =>
        neueHundeGezeigt(
          f,
          da.map((e) => e.dataset.neuerHund ?? ''),
        ),
      )
    },
    { threshold: 0.9 },
  )
  for (const e of hunde.children) waechter.observe(e)
}

function neueGebiete(schluss: Schluss | null): HTMLElement[] {
  return (schluss?.gebiete ?? []).flatMap((id) => {
    const d = GEBIETE[id]
    if (!d) return []
    return el(
      'section',
      { klasse: 'tafel geoeffnet hund', attr: { 'data-neues-gebiet': id } },
      symbol(`gebiet_${id}`),
      el('div', '', el('h2', '', HUNDE.gebiet(d.name)), el('p', '', HUNDE.gebietText)),
    )
  })
}

/** Nach dem Endlos zählt nur, wie weit es ging. */
function endlosTeil(l: Lauf, f: Fortschritt, rekord: boolean): HTMLElement {
  const name = hundename(l.held)
  return el(
    'div',
    { klasse: 'fortgang', attr: { 'data-endlos': endlosReihen(l) } },
    el('p', '', el('b', '', ENDLOS.reihen(endlosReihen(l)))),
    el(
      'p',
      '',
      l.eigenerSeed
        ? ENDLOS.ohneRekord
        : rekord
          ? ENDLOS.rekord(name)
          : ENDLOS.bisher(heldStand(f, l.held).endlos, name),
    ),
    el('p', 'leise', ENDLOS.gebucht),
  )
}

/** Warum dieser Lauf nichts brachte */
const ohneWertung = (l: Lauf): string =>
  l.modus === 'tag' ? TAG.uebungEnde : l.modus === 'eigen' ? EIGEN.ende : ENDE.eigenerSeed

export function endeSchirm(app: App): Schirmbau {
  const l = app.lauf()
  const sieg = l.phase === 'sieg'
  const endlos = l.modus === 'endlos'
  const name = hundename(l.held)
  const akt = aktNummer(l)
  const vorherF = app.speicher.fortschritt()
  const a = app.speicher.beendeLauf(l, Date.now())
  // Beim zweiten Zeichnen (Neuladen) ist schon gezählt; gefeiert wird, was der Merker noch weiss.
  if (a?.gezaehlt)
    app.merker.setze(l, {
      schluss: {
        vorher: vorherF.punkte,
        pakete: a.pakete,
        stufe: a.stufe,
        hunde: a.hunde,
        gebiete: a.gebiete,
        rekord: a.endlos?.rekord ?? false,
      },
    })
  const schluss = app.merker.hole(l).schluss
  const f = app.speicher.fortschritt()
  const teile = punkteTeile(l)
  const pakete = PAKETE.filter((p) => schluss?.pakete.includes(p.id))

  const posten: [string, number][] = [
    [ENDE.reihen(l.zaehler.reihen), teile.reihen],
    [ENDE.harte(l.zaehler.harte), teile.harte],
    [ENDE.bosse(l.zaehler.bosse), teile.bosse],
    [ENDE.siegpunkte, teile.sieg],
    [ENDE.stufe(l.stufe), teile.stufe],
  ]
  // Vom Tageslauf zählt nur der erste, auch wenn ein anderer Tab schneller war.
  const leer = l.eigenerSeed || f.letzte.some((e) => e.kennung === l.kennung && e.eigenerSeed)
  const naechste = endlos ? null : leiste(f)
  const eigene = l.held === 'ronja' ? null : leiste(f, l.held)
  const vorher = schluss && !pakete.length ? leiste({ ...f, punkte: schluss.vorher }) : null
  const fuell = el('span', { klasse: 'fuellung' })
  const setze = (anteil: number) => fuell.style.setProperty('transform', `scaleX(${anteil})`)
  setze(vorher?.anteil ?? 0)
  const fortgang: Kind[] = endlos
    ? [endlosTeil(l, f, schluss?.rekord ?? false)]
    : leer
      ? [el('p', 'fortgang', ohneWertung(l))]
      : [
          ...neueGebiete(schluss),
          ...pakete.map((p) =>
            el(
              'section',
              { klasse: 'tafel geoeffnet', attr: { 'data-paket': p.id } },
              el('h2', '', ENDE.paket(p.name)),
              el('p', '', ENDE.paketText),
              paketinhalt(app, p),
            ),
          ),
          typeof schluss?.stufe === 'number'
            ? el('p', 'tafel geoeffnet', symbol('krone', 'imtext'), ENDE.stufeOffen(schluss.stufe))
            : null,
          naechste
            ? el(
                'div',
                'fortgang',
                el('p', '', ENDE.naechstes(naechste.paket.name)),
                el('div', { klasse: 'leiste', attr: { 'aria-hidden': true } }, fuell),
                el('p', 'leise', ENDE.noch(Math.max(0, naechste.bis - f.punkte))),
              )
            : allesOffen(f, l.held)
              ? el('p', 'leise', ENDE.allesOffen)
              : null,
          eigene
            ? el(
                'p',
                'fortgang',
                HUNDE.paket(eigene.paket.name, Math.max(0, eigene.bis - eigene.stand), name),
              )
            : null,
          l.modus === 'tag' ? el('p', 'fortgang', TAG.gewertet) : null,
        ]

  const hunde = endlos || leer ? null : neueHunde(schluss)
  const kommt = endlos || leer ? null : naechsterHund(f)
  const wer = l.ende === null ? undefined : MASCHINEN[l.ende]
  const text = sieg
    ? ENDE.siegText
    : l.ende === AUFGEGEBEN
      ? l.reihe === 0
        ? ENDE.aufgegebenVorher(akt)
        : ENDE.aufgegebenText(akt, l.reihe)
      : wer
        ? ENDE.gegen(wer.name, akt, l.reihe)
        : ENDE.selbst(akt, l.reihe)
  const titel = sieg ? ENDE.sieg : l.ende === AUFGEGEBEN ? ENDE.aufgegeben : fuerHund(ENDE.schlaf, name)
  const wieder = l.modus === 'tag' ? 'tag' : l.modus === 'eigen' ? 'eigen' : 'neu'
  const nach = (a: 'neu' | 'eigen' | 'tag' | 'titel') => () => {
    app.vergissLauf()
    app.geh(a)
  }
  return {
    ort: sieg ? 'ende_sieg' : hundeort('ende_schlaf', l.held),
    dunkel: 'kaum',
    musik: 'menue',
    // Die Leiste füllt sich erst, wenn man sie sieht: einmal mit dem alten Stand zeichnen, dann der neue.
    gezeigt() {
      if (hunde) merkeGesehene(app, hunde)
      if (naechste && fuell.isConnected)
        requestAnimationFrame(() => requestAnimationFrame(() => setze(naechste.anteil)))
    },
    e: el(
      'main',
      'schirm endeschirm',
      el(
        'div',
        { klasse: 'scroll endeinhalt', attr: { 'data-scroll': 'ende' } },
        el('div', `endeluft${hunde ? ' knapp' : ''}`),
        hunde,
        el(
          'div',
          'tafel erzaehlt',
          ueberschrift(titel),
          el('p', '', fuerHund(text, name)),
          darfHinauf(l) ? el('p', '', ENDLOS.frage) : null,
        ),
        sieg || endlos ? null : hinweisTafel(app, 'ende'),
        kommt
          ? el(
              'div',
              { klasse: 'fortgang bald', attr: { 'data-bald': kommt.held } },
              bild(bildpfad('karten', `${kommt.held}_wache`)),
              el(
                'div',
                '',
                el('p', '', HUNDE.bald(hundename(kommt.held))),
                el('p', 'leise', HUNDE.baldText(kommt.laeufe)),
              ),
            )
          : null,
        ...fortgang,
        el(
          'section',
          'tafel punkte',
          endlos ? null : el('h2', '', ENDE.punkte),
          endlos
            ? null
            : el(
                'dl',
                '',
                ...posten
                  .filter(([, n]) => n > 0)
                  .flatMap(([was, n]) => [el('dt', '', was), el('dd', '', n)]),
                el('dt', 'summe', ENDE.summe),
                el('dd', { klasse: 'summe', attr: { 'data-summe': true } }, teile.summe),
              ),
          knopf(ENDE.deck, () => deckFenster(app, { karten: l.deck }), { klasse: 'knopf leise' }),
        ),
      ),
      el(
        'footer',
        'fuss',
        ...(darfHinauf(l)
          ? [
              knopf(ENDLOS.schluss, nach('titel')),
              knopf(ENDLOS.weiter, () => app.hinauf(), { klasse: 'knopf haupt' }),
            ]
          : [
              knopf(ENDE.zumTitel, nach('titel')),
              knopf(ENDE.nochmals, nach(wieder), {
                klasse: 'knopf haupt',
              }),
            ]),
      ),
    ),
  }
}
