// Schlussbild: wer es war, Punkte, Leiste, Freigeschaltetes
import { MASCHINEN, PAKETE, relikt } from '../../daten/index.ts'
import { AUFGEGEBEN } from '../../sim/lauf.ts'
import { punkteTeile } from '../../sim/punkte.ts'
import type { PaketDef } from '../../sim/typen.ts'
import { symbol } from '../bild.ts'
import { el, knopf, type Kind } from '../dom.ts'
import { leiste } from '../fortschritt.ts'
import { kleineKarte } from '../karte.ts'
import { ENDE, trenne } from '../texte.ts'
import { deckFenster } from './deck.ts'
import { kartenFenster, reliktFenster } from './fenster.ts'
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
            klasse: 'blank warending',
          },
        ),
      ),
    ),
  )
}

export function endeSchirm(app: App): Schirmbau {
  const l = app.lauf()
  const sieg = l.phase === 'sieg'
  const vorherF = app.speicher.fortschritt()
  const a = app.speicher.beendeLauf(l, Date.now())
  // Beim zweiten Zeichnen (Neuladen) ist schon gezählt; gefeiert wird, was der Merker noch weiss.
  if (a?.gezaehlt)
    app.merker.setze(l, { schluss: { vorher: vorherF.punkte, pakete: a.pakete, stufe: a.stufe } })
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
  const naechste = leiste(f)
  const vorher = schluss && !pakete.length ? leiste({ ...f, punkte: schluss.vorher }) : null
  const fuell = el('span', { klasse: 'fuell' })
  const setze = (anteil: number) => fuell.style.setProperty('transform', `scaleX(${anteil})`)
  if (naechste) {
    setze(vorher?.anteil ?? 0)
    // Der Schirm wartet vielleicht noch auf Bilder. Die Leiste füllt sich erst, wenn man sie sieht.
    const fuelle = (): void =>
      void requestAnimationFrame(() =>
        fuell.isConnected ? requestAnimationFrame(() => setze(naechste.anteil)) : fuelle(),
      )
    fuelle()
  }
  const fortgang: Kind[] = l.eigenerSeed
    ? [el('p', 'fortgang', ENDE.eigenerSeed)]
    : [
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
          : el('p', 'leise', ENDE.allesOffen),
      ]

  const wer = l.ende === null ? undefined : MASCHINEN[l.ende]
  const text = sieg
    ? ENDE.siegText
    : l.ende === AUFGEGEBEN
      ? l.reihe === 0
        ? ENDE.aufgegebenVorher(l.akt)
        : ENDE.aufgegebenText(l.akt, l.reihe)
      : wer
        ? ENDE.gegen(wer.name, l.akt, l.reihe)
        : ENDE.selbst(l.akt, l.reihe)
  const titel = sieg ? ENDE.sieg : l.ende === AUFGEGEBEN ? ENDE.aufgegeben : ENDE.schlaf
  const nach = (a: 'neu' | 'titel') => () => {
    app.vergissLauf()
    app.geh(a)
  }
  return {
    ort: sieg ? 'ende_sieg' : 'ende_schlaf',
    dunkel: 'kaum',
    musik: 'menue',
    e: el(
      'main',
      'schirm endeschirm',
      el(
        'div',
        { klasse: 'scroll endeinhalt', attr: { 'data-scroll': 'ende' } },
        el('div', 'endeluft'),
        el('div', 'tafel erzaehlt', ueberschrift(titel), el('p', '', text)),
        ...fortgang,
        el(
          'section',
          'tafel punkte',
          el('h2', '', ENDE.punkte),
          el(
            'dl',
            '',
            ...posten.filter(([, n]) => n > 0).flatMap(([was, n]) => [el('dt', '', was), el('dd', '', n)]),
            el('dt', 'summe', ENDE.summe),
            el('dd', { klasse: 'summe', attr: { 'data-summe': true } }, teile.summe),
          ),
          knopf(ENDE.deck, () => deckFenster(app, { karten: l.deck }), { klasse: 'knopf leise' }),
        ),
      ),
      el(
        'footer',
        'fuss',
        knopf(ENDE.zumTitel, nach('titel')),
        knopf(ENDE.nochmals, nach('neu'), { klasse: 'knopf haupt' }),
      ),
    ),
  }
}
