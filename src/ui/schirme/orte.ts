// Lohn, Marktstand, Schlafplatz, Kiste und Spur
import { karte as karteDef, leckerli, relikt, SPUREN } from '../../daten/index.ts'
import { alsText, folgetext, leckerlitext, moeglichkeitstext, relikttext } from '../../daten/kartentext.ts'
import { entfernKosten } from '../../sim/orte.ts'
import type { Folge, LohnPosten, Moeglichkeit, Textzeile, Ware } from '../../sim/typen.ts'
import { bild, bildpfad, symbol } from '../bild.ts'
import { el, knopf, type Kind } from '../dom.ts'
import { kleineKarte, textzeile } from '../karte.ts'
import { reliktbild, reliktrahmen } from '../relikt.ts'
import { ALLG, EIGEN, fuerHund, KISTE, LOHN, RAST, SPUR, STAND, trenne } from '../texte.ts'
import { frage, kartenFenster, leckerliFenster, reliktFenster } from './fenster.ts'
import { hinweisTafel } from './hinweise.ts'
import { kopf } from './kopf.ts'
import {
  darf,
  geschehen,
  hatPlatz,
  heiltUmsonst,
  hundename,
  reliktMit,
  schlafBringt,
  spurGrund,
  spurbild,
  wareGrund,
  type Zeile,
} from './logik.ts'
import { aktmusik, aktort, laufschirm, marke, type App, type Schirmbau } from './schirm.ts'

const ort = (app: App, e: HTMLElement): Schirmbau => ({
  ort: aktort(app.lauf()),
  dunkel: 'stark',
  musik: aktmusik(app.lauf()),
  e,
})

/** Zeile mit Bild, Name und kleinem Text, als Knopf */
function zeile(o: {
  bild: string | HTMLElement
  text: string
  klein?: Kind | Kind[]
  rechts?: Kind
  f: string
  grund?: string | null
  tipp(): void
}): HTMLElement {
  return knopf(
    [
      typeof o.bild === 'string' ? symbol(o.bild, 'zeilenbild') : o.bild,
      el(
        'span',
        '',
        o.text,
        o.klein ? el('small', '', ...(Array.isArray(o.klein) ? o.klein : [o.klein])) : null,
        o.grund ? el('small', 'grund', o.grund) : null,
      ),
      o.rechts,
    ],
    o.tipp,
    { klasse: 'blank zeile', attr: { 'data-f': o.f, disabled: Boolean(o.grund) } },
  )
}

/** Was hier gerade geschah. Neues und Ausgebautes lässt sich antippen und nachlesen. */
function ergebnis(app: App): HTMLElement | null {
  const zeilen = geschehen(app.geschehen())
  if (zeilen.length === 0) return null
  const lies = ({ was, id }: NonNullable<Zeile['lesen']>) => {
    if (was === 'relikt') return reliktFenster(app, id)
    if (was === 'leckerli') return leckerliFenster(app, id)
    // Das Ereignis nennt nur die Karte. Die ausgebaute steht im Deck, bei mehreren gleichen zählt die letzte.
    const gleiche = app.lauf().deck.filter((k) => k.id === id)
    const ausgebaut = app.geschehen().some((e) => e.art === 'ausgebaut' && e.id === id)
    kartenFenster(app, { id, plus: ausgebaut || (gleiche.at(-1)?.plus ?? false) })
  }
  return el(
    'ul',
    'ergebnis',
    ...zeilen.map(({ symbol: bildchen, text, lesen }, i) => {
      const teile = [lesen?.was === 'relikt' ? reliktbild(lesen.id) : symbol(bildchen), el('span', '', text)]
      if (!lesen) return el('li', '', ...teile)
      const tipp = () => lies(lesen)
      return el('li', '', knopf(teile, tipp, { klasse: 'blank', attr: { 'data-f': `lesen-${i}` } }))
    }),
  )
}

// ---------- Lohn ----------
export function lohnSchirm(app: App): Schirmbau {
  const l = app.lauf()
  const { posten, boss } = l.lohn!
  const weiter = () => app.tu({ art: 'weiter' })
  const nimm = (was: string) => () => {
    app.tu({ art: 'nimm', was })
    // Liegt nichts mehr da, braucht es dafür keinen Tipp.
    if (app.lauf().lohn?.posten.every((p) => p === null)) app.tu({ art: 'weiter' }, { vonSelbst: true })
  }
  const teil = (p: LohnPosten | null, i: number): HTMLElement => {
    const f = `posten-${i}`
    if (!p) return el('div', { klasse: 'zeile weg', attr: { 'data-posten': i } }, LOHN.genommen)
    if (p.art === 'knochen') return zeile({ bild: 'knochen', text: ALLG.knochen(p.n), f, tipp: nimm(`${i}`) })
    if (p.art === 'relikt')
      return zeile({
        bild: reliktbild(p.id),
        text: relikt(p.id).name,
        klein: textzeile(relikttext(p.id)),
        f,
        tipp: nimm(`${i}`),
      })
    if (p.art === 'leckerli')
      return zeile({
        bild: `leckerli_${p.id}`,
        text: leckerli(p.id).name,
        klein: textzeile(leckerlitext(p.id)),
        grund: hatPlatz(l) ? null : LOHN.keinPlatz,
        f,
        tipp: nimm(`${i}`),
      })
    if (p.art === 'reliktWahl')
      return el(
        'section',
        'auswahl',
        el('h2', '', LOHN.relikt),
        ...p.wahl.map((id, j) =>
          zeile({
            bild: reliktbild(id),
            text: relikt(id).name,
            klein: textzeile(relikttext(id)),
            f: `${f}-${j}`,
            tipp: () => reliktFenster(app, id, [{ text: ALLG.nehmen, tipp: nimm(`${i}:${j}`) }]),
          }),
        ),
      )
    return el(
      'section',
      'auswahl',
      el('h2', '', LOHN.karte),
      el(
        'div',
        'rasterplatz',
        el(
          'div',
          'raster drei',
          ...p.wahl.map((karte, j) => {
            const e = kleineKarte({
              karte,
              tipp: () =>
                kartenFenster(app, karte, { handlungen: [{ text: ALLG.nehmen, tipp: nimm(`${i}:${j}`) }] }),
            })
            e.dataset.f = `${f}-${j}`
            return e
          }),
        ),
      ),
    )
  }
  const leer = posten.every((p) => p === null)
  const unberuehrt = posten.length > 0 && posten.every((p) => p !== null)
  return ort(
    app,
    laufschirm(kopf(app), {
      titel: boss ? LOHN.boss : LOHN.titel,
      text: boss ? fuerHund(LOHN.bossText, hundename(l.held)) : LOHN.text,
      klasse: 'lohn',
      hinweis: hinweisTafel(
        app,
        'lohn',
        ...(posten.some((p) => p?.art === 'relikt' || p?.art === 'reliktWahl') ? ['relikt' as const] : []),
      ),
      inhalt: [el('div', 'liste', ...posten.map(teil))],
      fuss: [
        knopf(
          leer ? LOHN.weiter : unberuehrt ? LOHN.allesLiegen : LOHN.liegen,
          () => {
            if (!unberuehrt) return weiter()
            // Der Lohn ist danach unwiderruflich weg.
            frage(app, {
              titel: LOHN.frage,
              text: LOHN.frageText,
              ja: LOHN.frageJa,
              nein: LOHN.frageNein,
              tu: weiter,
            })
          },
          { klasse: leer ? 'knopf haupt' : 'knopf', attr: { 'data-weiter': true } },
        ),
      ],
    }),
  )
}

// ---------- Marktstand ----------
export function standSchirm(app: App): Schirmbau {
  const l = app.lauf()
  const { waren, entfernt } = l.stand!
  const preis = (w: Ware) => {
    if (w.verkauft) return el('span', 'preis weg', STAND.verkauft)
    return el('span', `preis${w.preis > l.knochen ? ' zuviel' : ''}`, symbol('knochen'), String(w.preis))
  }
  const ware = (w: Ware, i: number): HTMLElement => {
    const handlungen = [
      {
        text: STAND.kaufen(w.preis),
        grund: wareGrund(l, w),
        tipp: () => app.tu({ art: 'kaufe', was: `${i}` }),
      },
    ]
    const f = `ware-${i}`
    const klasse = `ware${w.verkauft ? ' verkauft' : ''}`
    if (w.art === 'karte') {
      const e = kleineKarte({
        karte: w,
        tipp: () => kartenFenster(app, w, { titel: STAND.titel, handlungen }),
      })
      e.dataset.f = f
      if (w.verkauft) e.setAttribute('disabled', '')
      return el('div', { klasse, attr: { 'data-ware': i } }, e, preis(w))
    }
    const name = w.art === 'relikt' ? relikt(w.id).name : leckerli(w.id).name
    const oeffne = w.art === 'relikt' ? reliktFenster : leckerliFenster
    return el(
      'div',
      { klasse, attr: { 'data-ware': i } },
      knopf([symbol(`${w.art}_${w.id}`), el('span', '', trenne(name))], () => oeffne(app, w.id, handlungen), {
        klasse: `blank warending${w.art === 'relikt' ? ` ${reliktrahmen(relikt(w.id))}` : ''}`,
        attr: { 'data-f': f, disabled: w.verkauft },
      }),
      preis(w),
    )
  }
  const abteilung = (art: Ware['art'], titel: string) => {
    const teile = waren.flatMap((w, i) => (w.art === art ? [ware(w, i)] : []))
    if (teile.length === 0) return null
    return el(
      'section',
      'auswahl',
      el('h2', '', titel),
      el('div', 'rasterplatz', el('div', 'raster drei', ...teile)),
    )
  }
  const kosten = entfernKosten(l)
  const entfernbar = l.deck.some((k) => !karteDef(k.id).fest)
  const grund = entfernt
    ? STAND.entferntText
    : !entfernbar
      ? STAND.keineKarte
      : kosten > l.knochen
        ? STAND.fehlt(kosten - l.knochen)
        : null
  return ort(
    app,
    laufschirm(kopf(app), {
      titel: STAND.titel,
      text: STAND.text,
      klasse: 'standschirm',
      hinweis: hinweisTafel(app, 'stand'),
      inhalt: [
        abteilung('karte', STAND.karten),
        abteilung('relikt', STAND.relikte),
        abteilung('leckerli', STAND.leckerli),
        el(
          'section',
          'auswahl',
          el('h2', '', STAND.dienst),
          zeile({
            bild: 'verbraucht',
            text: STAND.entfernen,
            klein: STAND.entfernenText,
            rechts: entfernt ? null : marke('knochen', kosten, STAND.preis(kosten)),
            grund,
            f: 'entfernen',
            tipp: () => app.tu({ art: 'kaufe', was: 'entfernen' }),
          }),
        ),
      ],
      fuss: [
        knopf(STAND.weiter, () => app.tu({ art: 'weiter' }), {
          klasse: 'knopf haupt',
          attr: { 'data-weiter': true },
        }),
      ],
    }),
  )
}

// ---------- Schlafplatz ----------
export function rastSchirm(app: App): Schirmbau {
  const l = app.lauf()
  const getan = l.rast!.getan
  const plus = schlafBringt(l)
  const verbot = reliktMit(l, 'keinUeben')
  const uebenGrund = darf(l, { art: 'rast', tat: 'ueben' })
    ? null
    : verbot
      ? RAST.uebenVerbot(relikt(verbot.id).name)
      : RAST.nichtsZuUeben
  const geuebt = app.geschehen().some((e) => e.art === 'ausgebaut')
  return ort(
    app,
    laufschirm(kopf(app), {
      titel: RAST.titel,
      text: getan ? (geuebt ? RAST.geuebt : RAST.geschlafen) : RAST.text,
      klasse: 'mittig rastschirm',
      hinweis: getan ? null : hinweisTafel(app, 'rast'),
      inhalt: [
        bild(bildpfad('karten', `${l.held}_${getan && !geuebt ? 'schmusen' : 'liegen'}`), 'ortsbild'),
        ergebnis(app),
        getan
          ? null
          : el(
              'div',
              'liste',
              zeile({
                bild: 'ort_rast',
                text: RAST.schlafen,
                klein:
                  plus === 0
                    ? fuerHund(RAST.voll, hundename(l.held))
                    : plus
                      ? RAST.schlafenText(plus, l.kraft, l.kraft + plus)
                      : null,
                grund:
                  plus === null
                    ? reliktMit(l, 'keinSchlafen')
                      ? RAST.schlafVerbot
                      : EIGEN.schlafVerbot
                    : null,
                f: 'schlafen',
                tipp: () => app.tu({ art: 'rast', tat: 'schlafen' }),
              }),
              zeile({
                bild: 'pirouette',
                text: RAST.ueben,
                klein: RAST.uebenText,
                grund: uebenGrund,
                f: 'ueben',
                tipp: () => app.tu({ art: 'rast', tat: 'ueben' }),
              }),
            ),
      ],
      fuss: [
        knopf(getan ? RAST.weiter : RAST.ohne, () => app.tu({ art: 'weiter' }), {
          klasse: getan ? 'knopf haupt' : 'knopf leise',
          attr: { 'data-weiter': true },
        }),
      ],
    }),
  )
}

// ---------- Kiste ----------
export function kisteSchirm(app: App): Schirmbau {
  const id = app.lauf().kiste!.relikt
  return ort(
    app,
    laufschirm(kopf(app), {
      titel: KISTE.titel,
      text: id ? KISTE.text : KISTE.leer,
      klasse: 'mittig',
      hinweis: hinweisTafel(app, 'relikt'),
      inhalt: [
        symbol(id ? 'ort_kiste' : 'kiste_offen', 'ortsbild'),
        id
          ? el(
              'div',
              'liste',
              zeile({
                bild: reliktbild(id),
                text: relikt(id).name,
                klein: textzeile(relikttext(id)),
                f: 'relikt',
                tipp: () =>
                  reliktFenster(app, id, [
                    { text: ALLG.nehmen, tipp: () => app.tu({ art: 'nimm', was: '0' }) },
                  ]),
              }),
            )
          : ergebnis(app),
      ],
      fuss: id
        ? [
            knopf(KISTE.liegen, () => app.tu({ art: 'weiter' }), {
              klasse: 'knopf leise',
              attr: { 'data-weiter': true },
            }),
            knopf(ALLG.nehmen, () => app.tu({ art: 'nimm', was: '0' }), { klasse: 'knopf haupt' }),
          ]
        : [
            knopf(KISTE.weiter, () => app.tu({ art: 'weiter' }), {
              klasse: 'knopf haupt',
              attr: { 'data-weiter': true },
            }),
          ],
    }),
  )
}

// ---------- Spur ----------
/** Bekannte Karten und Relikte, die eine Möglichkeit bringt: Man darf vorher nachlesen. */
function nachlesbar(folgen: Folge[]): { art: 'karte' | 'relikt'; id: string }[] {
  return folgen.flatMap((f) => {
    if (f.t === 'karte') return [{ art: 'karte' as const, id: f.id }]
    if (f.t === 'relikt' && f.id) return [{ art: 'relikt' as const, id: f.id }]
    return f.t === 'chance' ? [...nachlesbar(f.dann), ...nachlesbar(f.sonst)] : []
  })
}

export function spurSchirm(app: App): Schirmbau {
  const l = app.lauf()
  const s = l.spur!
  const d = SPUREN[s.id]!
  const zeigt = spurbild(d, l.held)
  const offen = s.ergebnis === null
  const moeglich = (m: Moeglichkeit, nr: number) => {
    const folgen: Textzeile = moeglichkeitstext(m)
    const grund = spurGrund(l, m)
    return knopf(
      [
        el(
          'span',
          '',
          m.text,
          el('small', '', alsText(folgen)),
          grund ? el('small', 'grund', grund) : null,
          !grund && heiltUmsonst(l, m)
            ? el('small', 'umsonst', fuerHund(SPUR.schonVoll, hundename(l.held)))
            : null,
        ),
      ],
      () => app.tu({ art: 'option', nr }),
      { klasse: 'blank zeile moeglichkeit', attr: { 'data-option': nr, disabled: Boolean(grund) } },
    )
  }
  const lesen = offen ? d.wahl.flatMap((m) => nachlesbar(m.folgen)) : []
  const gesperrt = offen && d.wahl.every((m) => spurGrund(l, m))
  // Wer kommt, entscheidet erst die Auswahl beim Weitergehen: Hier steht dasselbe wie bei der Wahl.
  const kampf = s.kampf ? alsText(folgetext({ t: 'kampf', gruppe: s.kampf })) : ''
  return ort(
    app,
    laufschirm(kopf(app), {
      titel: d.name,
      text: offen ? d.text : s.ergebnis!,
      klasse: 'spurschirm',
      hinweis: offen ? hinweisTafel(app, 'spur') : null,
      inhalt: [
        zeigt ? bild(zeigt, 'ortsbild') : null,
        offen ? el('div', 'liste', ...d.wahl.map(moeglich)) : ergebnis(app),
        ...lesen.map(({ art, id }) =>
          knopf(
            SPUR.nachsehen(art === 'karte' ? karteDef(id).name : relikt(id).name),
            () => (art === 'karte' ? kartenFenster(app, { id, plus: false }) : reliktFenster(app, id)),
            { klasse: 'knopf leise' },
          ),
        ),
        kampf ? el('p', 'mitte', symbol('ort_kampf', 'imtext'), kampf) : null,
      ],
      fuss:
        offen && !gesperrt
          ? []
          : [
              knopf(s.kampf ? SPUR.kampf : SPUR.weiter, () => app.tu({ art: 'weiter' }), {
                klasse: 'knopf haupt',
                attr: { 'data-weiter': true },
              }),
            ],
    }),
  )
}
