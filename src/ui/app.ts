// Ablauf: welcher Schirm gerade dran ist, Befehle an die Simulation, Speichern nach jedem Befehl, Musik, Zurück-Taste.
import { erstelleTon } from '../audio/audio.ts'
import { lageAus } from '../audio/ausEreignis.ts'
import type { Stueck } from '../audio/musik.ts'
import { GRUPPEN } from '../daten/index.ts'
import { gibAuf, neuerLauf, tageslauf, tu, weiterHinauf } from '../sim/lauf.ts'
import { aktNummer } from '../sim/punkte.ts'
import type { Befehl, Ereignis, Lauf } from '../sim/typen.ts'
import { neuerSeed } from '../sim/zufall.ts'
import { ablageFuer } from './ablage.ts'
import { bilderDa, ladeGemach, ortsbild, tausche } from './bild.ts'
import { beobachteVerborgene, el, knopf, oeffneFenster, type Fenster } from './dom.ts'
import { haltFensterFest } from './festesfenster.ts'
import {
  einfuehrungGesehen,
  freieInhalte,
  hinweisGesehen,
  offeneGebiete,
  tagGespielt,
  tagSeed,
} from './fortschritt.ts'
import { hoereAufInstallation } from './homescreen.ts'
import { zeigeKampf, type Kampfschirm } from './kampf/ablauf.ts'
import type { Kampfeinstellungen } from './kampf/bewegung.ts'
import { kampfort } from './kampf/buehne.ts'
import { absturzSchirm } from './schirme/absturz.ts'
import { aktSchirm } from './schirme/akt.ts'
import { letzteSchirm, sammlungSchirm } from './schirme/archiv.ts'
import { deckwahlSchirm } from './schirme/deck.ts'
import { einstellungenSchirm } from './schirme/einstellungen.ts'
import { endeSchirm } from './schirme/ende.ts'
import { istZuEnde, tagesdatum, voraus } from './schirme/logik.ts'
import { menueFenster } from './schirme/menue.ts'
import { erstelleMerker } from './schirme/merker.ts'
import { kisteSchirm, lohnSchirm, rastSchirm, spurSchirm, standSchirm } from './schirme/orte.ts'
import { aktmusik, zeigeMehrUnten, type Ansicht, type App, type Schirmbau } from './schirme/schirm.ts'
import { gewonnen, testlauf, verloren } from './schirme/testzugang.ts'
import { frageNeu, titelSchirm } from './schirme/titel.ts'
import { heldenwahlSchirm, tagSchirm } from './schirme/wahl.ts'
import { wegSchirm } from './schirme/weg.ts'
import { erstelleSpeicher, type Einstellungen, type Stand } from './speicher.ts'
import { ALLG, HINWEISE, UEBERHOLT, VERWORFEN } from './texte.ts'

/** So lange (ms) und so nahe (px) gilt ein zweiter Tipp nach einem Wechsel als Doppeltipp und tut nichts. */
const DOPPELT = { zeit: 350, weite: 30 }
/**
 * Wer zügig spielt, tippt nach dem letzten Schlag schon die nächste Karte an, also anderswo. Darum nimmt der Schirm nach
 * dem Kampf so lange (ms) überhaupt nichts an; jeder verworfene Tipp verlängert um `DOPPELT.zeit`. Dasselbe gilt, wenn
 * es nach dem Lohn von selbst weitergeht: Dort will der Finger gerade auf «Weiter».
 */
const UNGEFRAGT = 700
const MELDUNG_MS = 4500

export function starteApp(wurzel: HTMLElement): void {
  const test = testlauf()
  const ablage = ablageFuer(test)
  const speicher = erstelleSpeicher({ ablage, beiUeberholt: () => queueMicrotask(zeigeUeberholt) })
  const merker = erstelleMerker(ablage)
  const { musik, klaenge } = speicher.einstellungen()
  const ton = erstelleTon({ musik, klaenge })

  // ---------- Gerüst ----------
  const hinter = el('img', { klasse: 'hinter', attr: { alt: '', draggable: 'false' } })
  hinter.addEventListener('load', () => hinter.classList.remove('fehlt'))
  hinter.addEventListener('error', () => hinter.classList.add('fehlt'))
  const schleier = el('div', 'schleier')
  const platz = el('div', 'platz')
  const meldung = el('div', { klasse: 'meldung', attr: { role: 'status', hidden: true } })
  const quer = el('div', 'quer', el('p', '', ALLG.drehen))
  wurzel.replaceChildren(hinter, schleier, platz, meldung, quer)

  let ansicht: Ansicht = 'titel'
  let lauf: Lauf | null = null
  let geschehen: Ereignis[] = []
  let schluessel = ''
  let kampf: Kampfschirm | null = null
  const fenster: Fenster[] = []

  let letzterWechsel = -Infinity
  /** Bis dahin gilt keine Eingabe, egal wo */
  let gesperrtBis = -Infinity
  let letzterTipp = { x: 0, y: 0, zeit: -Infinity }
  /** Die laufende Berührung: wann sie begann, und ob sie schon beim Aufsetzen nicht galt */
  let druck = { zeit: -Infinity, gilt: true }

  // ---------- Meldungen und Fenster ----------
  let meldeUhr = 0
  function melde(text: string): void {
    meldung.textContent = text
    meldung.hidden = false
    clearTimeout(meldeUhr)
    meldeUhr = window.setTimeout(() => (meldung.hidden = true), MELDUNG_MS)
  }
  meldung.addEventListener('click', () => (meldung.hidden = true))

  function oeffne(o: Parameters<App['fenster']>[0]): Fenster {
    // Dahinter ist nichts mehr erreichbar, auch nicht mit dem Tabulator. Darum merkt sich den Fokus diese Stelle.
    const fokus = document.activeElement
    letzterWechsel = performance.now()
    const dahinter = [...wurzel.children].filter((k) => !k.hasAttribute('inert') && k !== meldung)
    for (const k of dahinter) k.setAttribute('inert', '')
    const f = oeffneFenster(wurzel, {
      ...o,
      zu: ALLG.schliessen,
      geschlossen: () => {
        fenster.splice(fenster.indexOf(f), 1)
        for (const k of dahinter) k.removeAttribute('inert')
        if (fokus instanceof HTMLElement && fokus.isConnected) fokus.focus({ preventScroll: true })
        letzterWechsel = performance.now()
        o.geschlossen?.()
      },
    })
    fenster.push(f)
    schuetze()
    return f
  }
  const raeume = () => {
    for (const f of [...fenster].reverse()) f.schliesse()
  }

  // ---------- Speichern ----------
  let ueberholtOffen = false
  function zeigeUeberholt(): void {
    // Inzwischen vielleicht schon neu geladen
    if (!speicher.ueberholt()) return
    // Ohne laufendes Spiel genügt es, still den neuen Stand zu nehmen.
    if (ansicht !== 'lauf') return ladeStill()
    if (ueberholtOffen) return
    ueberholtOffen = true
    raeume()
    const f = oeffne({
      titel: UEBERHOLT.titel,
      fest: true,
      inhalt: [el('p', '', UEBERHOLT.text)],
      fuss: [
        knopf(
          UEBERHOLT.laden,
          () => {
            f.schliesse()
            ueberholtOffen = false
            ladeStill()
          },
          { klasse: 'knopf haupt' },
        ),
      ],
    })
  }
  function lade(): void {
    const x = speicher.ladeLauf()
    lauf = x && 'lauf' in x ? x.lauf : null
    const g = lauf && merker.hole(lauf).geschehen
    geschehen = lauf && g?.ort === ortVon(lauf) ? g.liste : []
    if (x && 'verworfen' in x) melde(VERWORFEN[x.verworfen])
    hinweise()
  }
  function ladeStill(): void {
    lade()
    // Die Wahl für den neuen Lauf bleibt stehen; `starte` fragt nach, wenn nun einer offen ist.
    if (['neu', 'eigen', 'tag'].includes(ansicht)) return
    schluessel = ''
    if (!lauf && ansicht === 'lauf') ansicht = 'titel'
    zeichne()
  }
  function hinweise(): void {
    const h = speicher.hinweis()
    if (h) melde(HINWEISE[h])
  }
  function gespeichert(stand: Stand): void {
    if (stand === 'ueberholt') zeigeUeberholt()
    hinweise()
  }

  // ---------- Befehle ----------
  function fuehreAus(b: Befehl): { lauf: Lauf; ereignisse: Ereignis[] } {
    const vorher = offenerLauf()
    if (ueberholtOffen) return { lauf: vorher, ereignisse: [] }
    let r: ReturnType<typeof tu>
    try {
      r = tu(vorher, b)
    } catch (f) {
      queueMicrotask(() => zeigeAbsturz(f))
      return { lauf: vorher, ereignisse: [] }
    }
    if (r.lauf === vorher) return r
    lauf = r.lauf
    for (const e of r.ereignisse) {
      if (e.art !== 'gegangen') continue
      const { spalten } = merker.hole(vorher)
      merker.setze(vorher, { spalten: [...spalten.slice(0, e.reihe - 1), e.spalte] })
    }
    gespeichert(speicher.speichereLauf(lauf))
    return r
  }
  const ortVon = (l: Lauf) => [l.phase, aktNummer(l), l.reihe, l.spalte].join()
  function befehl(b: Befehl, { vonSelbst = false } = {}): boolean {
    const vorher = offenerLauf()
    const { lauf: nachher, ereignisse } = fuehreAus(b)
    if (nachher === vorher) return false
    letzterWechsel = performance.now()
    geschehen = ortVon(vorher) === ortVon(nachher) ? [...geschehen, ...ereignisse] : ereignisse
    if (nachher.phase !== 'kampf')
      merker.setze(nachher, { geschehen: { ort: ortVon(nachher), liste: geschehen } })
    // Bis und mit Kampfbeginn; alles Weitere vertont der Kampfschirm.
    const bis = ereignisse.findIndex((e) => e.art === 'kampfBeginn')
    for (const e of bis < 0 ? ereignisse : ereignisse.slice(0, bis + 1)) ton.ereignis(e, lageAus(null))
    zeichne(false, vonSelbst)
    return true
  }
  function offenerLauf(): Lauf {
    if (!lauf) throw new Error('Kein offener Lauf')
    return lauf
  }
  /** Am Befehl vorbei, nur für Tests */
  function greifEin(neu: Lauf): void {
    lauf = neu
    geschehen = []
    gespeichert(speicher.speichereLauf(neu))
  }

  // ---------- Zeichnen ----------
  /** Immer die geltenden Werte: Der Kampf sieht mitten im Zug nach, wenn sie jemand umstellt. */
  const kampfEinstellungen: Kampfeinstellungen = {
    get schnell() {
      return speicher.einstellungen().schnell
    },
    get wenigerBewegung() {
      return speicher.einstellungen().wenigerBewegung
    },
  }
  function schliesseKampf(): void {
    kampf?.schliesse()
    kampf = null
  }

  function kampfSchirm(l: Lauf): void {
    const boss = GRUPPEN[l.kampf?.gruppe ?? '']?.art === 'boss'
    zeigeHintergrund({ ort: kampfort(l), dunkel: 'kaum' })
    ton.musik(boss ? 'boss' : aktmusik(l))
    const einfuehrung = !speicher.fortschritt().einfuehrung
    kampf = zeigeKampf(platz, {
      lauf: l,
      fuehreAus,
      einstellungen: kampfEinstellungen,
      ton,
      ...(einfuehrung
        ? { hinweise: { erledigt: () => void speicher.aendereFortschritt(einfuehrungGesehen) } }
        : {}),
      tipps: {
        an: () => speicher.einstellungen().hinweise,
        offen: (id) => !speicher.fortschritt().hinweise.includes(id),
        gesehen: (id) => void speicher.aendereFortschritt((f) => hinweisGesehen(f, id)),
        aus: () => app.setze({ hinweise: false }),
      },
      menue: () => menueFenster(app),
      absturz: zeigeAbsturz,
      beendet: () => {
        geschehen = []
        // Ein Menü über dem letzten Zug gälte einem beendeten Lauf.
        if (lauf && istZuEnde(lauf)) raeume()
        zeichne(true)
      },
    })
  }

  function zeigeHintergrund(s: Pick<Schirmbau, 'ort' | 'dunkel'>): void {
    tausche(hinter, ortsbild(s.ort))
    schleier.className = `schleier ${s.dunkel ?? 'halb'}`
  }

  function baue(): Schirmbau {
    if (ansicht === 'titel') return titelSchirm(app)
    if (ansicht === 'neu') return heldenwahlSchirm(app)
    if (ansicht === 'eigen') return heldenwahlSchirm(app, true)
    if (ansicht === 'tag') return tagSchirm(app)
    if (ansicht === 'sammlung') return sammlungSchirm(app)
    if (ansicht === 'letzte') return letzteSchirm(app)
    if (ansicht === 'einstellungen') return einstellungenSchirm(app)
    const l = offenerLauf()
    if (l.wahl) return deckwahlSchirm(app, l.wahl)
    switch (l.phase) {
      case 'lohn':
        return lohnSchirm(app)
      case 'stand':
        return standSchirm(app)
      case 'rast':
        return rastSchirm(app)
      case 'kiste':
        return kisteSchirm(app)
      case 'spur':
        return spurSchirm(app)
      case 'sieg':
      case 'niederlage':
        return endeSchirm(app)
      default:
        return l.reihe === 0 && !merker.hole(l).aktbild ? aktSchirm(app) : wegSchirm(app)
    }
  }
  const schluesselJetzt = (): string => {
    if (ansicht !== 'lauf' || !lauf) return ansicht
    const { phase, reihe, spalte, wahl, kennung } = lauf
    return [
      kennung,
      phase,
      aktNummer(lauf),
      reihe,
      spalte,
      wahl ? 'wahl' : '',
      merker.hole(lauf).aktbild,
    ].join()
  }

  /** Zählt die Neubauten: Überholt einer den anderen, erscheint nur der letzte. */
  let bauNr = 0
  /** Der alte Schirm steht noch da, gilt aber nicht mehr. */
  let wartet = false

  // ---------- Auffangnetz ----------
  /** Statt des Laufs steht der Hinweis da, dass er sich nicht zeigen lässt. */
  let abgestuerzt = false
  function versuche(f: () => void): void {
    try {
      f()
    } catch (fehler) {
      zeigeAbsturz(fehler)
    }
  }
  /** Der Lauf lässt sich nicht zeichnen. Er bleibt gespeichert, bis man ihn verwirft; der Fortschritt bleibt ohnehin. */
  function zeigeAbsturz(fehler: unknown): void {
    if (ansicht !== 'lauf') throw fehler
    console.error(fehler)
    abgestuerzt = true
    wartet = false
    bauNr++
    schluessel = ''
    raeume()
    const alter = kampf
    kampf = null
    try {
      alter?.schliesse()
    } catch {
      // Er ist ohnehin weg.
    }
    zeige(
      absturzSchirm({
        verwirf() {
          // Was der Lauf bis hierher verdient hat, bleibt. War er schon gebucht, zählt er nicht nochmals.
          try {
            if (lauf) speicher.beendeLauf(gibAuf(lauf), Date.now())
          } catch (f) {
            console.error(f)
          }
          vergissLauf()
          geh('titel')
        },
        zumTitel: () => geh('titel'),
      }),
      false,
    )
  }

  /**
   * Baut den Schirm neu. Bleibt es derselbe, bleiben auch Rollstand und Fokus, und nichts bewegt sich. Ein anderer
   * erscheint erst mit seinen Bildern, wartet aber nicht lange auf sie. So lange bleibt der alte stehen, ein Kampf nur,
   * wenn er fertig gespielt ist: Sonst hörte er weiter auf Tasten und Finger. Kommt der neue ungefragt, nimmt er erst
   * nach `UNGEFRAGT` etwas an.
   */
  function zeichne(kampfFertig = false, ungefragt = kampfFertig): void {
    abgestuerzt = false
    versuche(() => zeichneNeu(kampfFertig, ungefragt))
  }
  function zeichneNeu(kampfFertig: boolean, ungefragt: boolean): void {
    const neu = schluesselJetzt()
    const nr = ++bauNr
    wartet = false
    if (ansicht === 'lauf' && lauf?.phase === 'kampf') {
      letzterWechsel = performance.now()
      schluessel = neu
      schliesseKampf()
      platz.replaceChildren()
      kampfSchirm(lauf)
      return
    }
    if (!kampfFertig) schliesseKampf()
    const s = baue()
    if (neu === schluessel) return zeige(s, true)
    wartet = true
    letzterWechsel = performance.now()
    if (ungefragt) gesperrtBis = letzterWechsel + UNGEFRAGT
    void bilderDa(s.e, [ortsbild(s.ort)]).then(() => {
      if (nr !== bauNr) return
      wartet = false
      schluessel = neu
      letzterWechsel = performance.now()
      if (ungefragt) gesperrtBis = letzterWechsel + UNGEFRAGT
      versuche(() => zeige(s, false))
      window.setTimeout(() => ladeGemach(voraus(ansicht, lauf)), 200)
    })
  }

  function zeige(s: Schirmbau, gleich: boolean): void {
    const rollen = new Map(
      [...platz.querySelectorAll<HTMLElement>('[data-scroll]')].map((e) => [
        e.dataset.scroll,
        [e.scrollLeft, e.scrollTop] as const,
      ]),
    )
    const fokus = platz.contains(document.activeElement)
      ? (document.activeElement as HTMLElement).dataset.f
      : undefined
    schliesseKampf()
    zeigeHintergrund(s)
    ton.musik(s.musik satisfies Stueck)
    for (const b of s.e.querySelectorAll('img')) b.decoding = 'sync'
    if (!gleich) s.e.classList.add('neu')
    zeigeMehrUnten(s.e)
    platz.replaceChildren(s.e)
    beobachteVerborgene(s.e)
    s.gezeigt?.()
    for (const e of platz.querySelectorAll<HTMLElement>('[data-scroll]')) {
      const [x, y] = (gleich && rollen.get(e.dataset.scroll)) || [0, 0]
      if (gleich) e.scrollTo(x, y)
      else if (e.dataset.ziel) e.querySelector(e.dataset.ziel)?.scrollIntoView({ block: 'center' })
    }
    // Liegt schon ein Fenster darüber, behält es den Fokus.
    if (fenster.length > 0) return
    const ziel = (fokus && platz.querySelector<HTMLElement>(`[data-f="${fokus}"]`)) || null
    if (ziel) ziel.focus({ preventScroll: true })
    else if (!gleich || fokus)
      platz.querySelector<HTMLElement>('[data-anfang]')?.focus({ preventScroll: true })
  }

  // ---------- Zurück-Taste ----------
  // Ausserhalb des Titels liegt immer ein eigener Eintrag im Verlauf. «Zurück» nimmt ihn weg, wir deuten es und legen
  // ihn wieder hin. Der Eintrag merkt sich auch die Ansicht: Nach dem Neuladen geht es am selben Ort weiter.
  type Eintrag = { blech?: Ansicht } | null
  function schuetze(): void {
    if (ansicht === 'titel' && fenster.length === 0) {
      if ((history.state as Eintrag)?.blech) history.replaceState({ blech: 'titel' }, '')
      return
    }
    if ((history.state as Eintrag)?.blech) history.replaceState({ blech: ansicht }, '')
    else history.pushState({ blech: ansicht }, '')
  }
  addEventListener('popstate', () => {
    // Fenster des Kampfs kennt nur der Kampf; Escape schliesst sie, ausser der offenen Wahl.
    if (gesperrt()) return schuetze()
    if (abgestuerzt && fenster.length === 0) {
      geh('titel')
      return
    }
    const oben = [...wurzel.querySelectorAll('.vorhang')].at(-1)
    const wahlImKampf = fenster.length === 0 && lauf?.kampf?.wahl
    if (oben) document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    if (oben && !(wahlImKampf && oben.isConnected)) {
      // Das Fenster hat «Zurück» für sich verbraucht.
    } else if (ansicht === 'lauf' && lauf) {
      if (istZuEnde(lauf) && kampf) zeichne()
      else if (istZuEnde(lauf)) {
        vergissLauf()
        geh('titel')
      } else menueFenster(app)
    } else if (ansicht !== 'titel') geh('titel')
    schuetze()
  })

  // ---------- App ----------
  /** Kennung des offenen Laufs, dessen Ende der Titel gerade erfragt hat */
  let darfEnden: string | undefined
  function geh(a: Ansicht, zugestimmt = false): void {
    raeume()
    ansicht = a === 'lauf' && !lauf ? 'titel' : a
    // Gilt nur für diesen einen Besuch der Wahl: Wer sie verlässt, hat es sich anders überlegt.
    darfEnden = zugestimmt ? app.offen()?.kennung : undefined
    zeichne()
    schuetze()
  }
  function vergissLauf(): void {
    speicher.verwerfeLauf()
    lauf = null
    geschehen = []
  }
  function wendeEinstellungenAn(e: Einstellungen): void {
    const ruhig =
      e.wenigerBewegung === 'an' ||
      (e.wenigerBewegung === 'system' && matchMedia('(prefers-reduced-motion: reduce)').matches)
    document.documentElement.classList.toggle('ruhig', ruhig)
    document.documentElement.classList.toggle('schnell', e.schnell)
    ton.schalter({ musik: e.musik, klaenge: e.klaenge })
  }

  function beginne(baue: () => Lauf): Lauf {
    // Ein noch offener Lauf endet damit und zählt. Erst danach entsteht der neue: War es der Tageslauf, ist er Übung.
    if (lauf) speicher.beendeLauf(gibAuf(lauf), Date.now())
    const r = speicher.beginneLauf(baue())
    lauf = r.lauf
    geschehen = []
    geh('lauf')
    gespeichert(r.stand)
    return r.lauf
  }

  /** Fragt nach, wenn dadurch ein offener Lauf endet. */
  function beginneNeu(baue: () => Lauf): void {
    // Ein anderer Tab kann inzwischen einen Lauf begonnen haben.
    if (speicher.ueberholt()) lade()
    const los = () => void beginne(baue)
    const offen = app.offen()
    if (offen && offen.kennung !== darfEnden) frageNeu(app, offen, los)
    else los()
  }

  const app: App = {
    speicher,
    ton,
    merker,
    lauf: offenerLauf,
    offen: () => (lauf && !istZuEnde(lauf) ? lauf : null),
    tu: befehl,
    geschehen: () => geschehen,
    geh,
    zeichne: () => zeichne(),
    fenster: oeffne,
    raeume,
    melde,
    starte: ({ held, stufe, seed, schalter }) =>
      beginneNeu(() => {
        const f = speicher.fortschritt()
        return neuerLauf({
          seed: seed ?? neuerSeed(Math.random()),
          held,
          stufe,
          frei: freieInhalte(f),
          gebiete: offeneGebiete(f).map((g) => g.id),
          eigenerSeed: seed !== null || schalter !== undefined,
          ...(schalter ? { modus: 'eigen', schalter } : {}),
        })
      }),
    starteTag(datum) {
      if (tagesdatum(new Date()) !== datum) return zeichne()
      beginneNeu(() => tageslauf(tagSeed(datum), tagGespielt(speicher.fortschritt(), datum)))
    },
    hinauf() {
      const sieg = offenerLauf()
      const neu = weiterHinauf(sieg)
      if (neu === sieg) return
      // Der Sieg muss gebucht sein, bevor es weitergeht. Doppelt zählt er nie.
      speicher.beendeLauf(sieg, Date.now())
      lauf = neu
      geschehen = []
      merker.setze(neu, { schluss: null, geschehen: null })
      gespeichert(speicher.speichereLauf(neu))
      zeichne()
    },
    gibAuf() {
      lauf = gibAuf(offenerLauf())
      geschehen = []
      gespeichert(speicher.speichereLauf(lauf))
      zeichne()
    },
    vergissLauf,
    einstellungen: () => speicher.einstellungen(),
    setze(teil) {
      wendeEinstellungenAn(speicher.setzeEinstellungen(teil))
      hinweise()
    },
  }

  // ---------- Berührungen ----------
  const gesperrt = () => performance.now() < gesperrtBis
  /** Gilt dem alten Schirm oder ist die zweite Hälfte eines Doppeltipps, dessen erste ihn gewechselt hat */
  const zuFrueh = ({ clientX: x, clientY: y, target }: MouseEvent) =>
    gesperrt() ||
    (wartet && platz.contains(target as Node)) ||
    (letzterTipp.zeit <= letzterWechsel &&
      Math.hypot(x - letzterTipp.x, y - letzterTipp.y) < DOPPELT.weite &&
      performance.now() - letzterWechsel < DOPPELT.zeit)
  function schlucke(e: MouseEvent): void {
    // Wer weitertrommelt, wartet länger: Erst eine Pause gibt den Schirm frei.
    letzterWechsel = performance.now()
    if (gesperrt()) gesperrtBis = Math.max(gesperrtBis, letzterWechsel + DOPPELT.zeit)
    e.stopPropagation()
    e.preventDefault()
  }
  // Der Kampf hört auf Zeiger, nicht auf Klicks. Darum gilt die Sperre schon beim Aufsetzen.
  wurzel.addEventListener(
    'pointerdown',
    (e) => {
      const zeit = performance.now()
      const gilt = !zuFrueh(e)
      if (!gilt) schlucke(e)
      druck = { zeit, gilt }
      letzterTipp = { x: e.clientX, y: e.clientY, zeit }
    },
    true,
  )
  wurzel.addEventListener(
    'click',
    (e) => {
      // Tastatur und Vorlesehilfen lösen ohne Zähler aus, dort gibt es keinen Doppeltipp auf Verrutschtes. Wechselte
      // der Schirm unter dem Finger, galt der Tipp noch dem alten.
      const daneben = e.detail > 0 && (!druck.gilt || druck.zeit < letzterWechsel)
      if (daneben || gesperrt() || (wartet && platz.contains(e.target as Node))) return schlucke(e)
      // Im Kampf klingen die Karten selbst.
      const imKampf = ansicht === 'lauf' && lauf?.phase === 'kampf' && fenster.length === 0
      if (!imKampf && (e.target as Element).closest('button')) ton.spiele('knopf')
    },
    true,
  )
  for (const art of ['pointerup', 'keydown'])
    addEventListener(art, () => ton.beruehrt(), { capture: true, passive: true })
  document.addEventListener('visibilitychange', () => ton.sicht(!document.hidden))
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () =>
    wendeEinstellungenAn(speicher.einstellungen()),
  )

  // ---------- Start ----------
  haltFensterFest()
  hoereAufInstallation(ablage)
  wendeEinstellungenAn(speicher.einstellungen())
  lade()
  const zuletzt = (history.state as Eintrag)?.blech
  // Ein beendeter Lauf zeigt sein Schlussbild, bis man es verlässt.
  if (lauf && istZuEnde(lauf)) ansicht = 'lauf'
  else ansicht = zuletzt && (zuletzt !== 'lauf' || lauf) ? zuletzt : 'titel'
  zeichne()
  schuetze()

  if (test)
    window.__blech = {
      lauf: () => structuredClone(lauf),
      tu: befehl,
      setze(l) {
        const kennung = lauf?.kennung ?? l.kennung
        if (!lauf) lauf = speicher.beginneLauf(l).lauf
        greifEin({ ...l, kennung: kennung ?? lauf.kennung })
        schluessel = ''
        geh('lauf')
      },
      neu: ({ seed, stufe = 0, held = 'ronja', frei }) =>
        beginne(() => neuerLauf({ seed, held, stufe, frei: frei ?? freieInhalte(speicher.fortschritt()) })),
      gewinne() {
        greifEin(gewonnen(offenerLauf()))
        zeichne()
      },
      verliere() {
        greifEin(verloren(offenerLauf()))
        zeichne()
      },
    }
}
