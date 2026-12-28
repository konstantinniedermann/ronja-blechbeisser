// Der Kampfschirm. Der Zustand gehört dem Aufrufer: Jede Eingabe wird am echten, neusten Zustand geprüft und sofort
// ausgeführt. Die Anzeige führt danach die Ereignisse vor und gleicht sich am Ende an. Kommt vorher ein neuer Befehl,
// springt sie vor.
import '../stil/kampf.css'
import type { Ton } from '../../audio/audio.ts'
import { lageAus } from '../../audio/ausEreignis.ts'
import { heldDef, karte as karteDef, leckerli } from '../../daten/index.ts'
import { brauchtZiel, erlaubtKampf, kommtDurch, kostenVon, vorschau } from '../../sim/kampf.ts'
import type { Befehl, Ereignis, Karte, Lauf } from '../../sim/typen.ts'
import { wirktAufEins } from '../../sim/wirkung.ts'
import { symbol } from '../bild.ts'
import { beobachteVerborgene, el, knopf, schliesseFenster, schreibe, type Fenster } from '../dom.ts'
import { fuerHund, KAMPF } from '../texte.ts'
import { geberAmRundenende } from './attribute.ts'
import { erstelleBewegung, type Kampfeinstellungen } from './bewegung.ts'
import { erstelleBuehne } from './buehne.ts'
import {
  beginneEinfuehrung,
  type Einfuehrung,
  type Hinweis,
  type Kampftipp,
  type Stelle,
  type Tippblase,
  zeigeTipp,
} from './einfuehrung.ts'
import { zeigeGegner, zeigeHeld, zeigeKarten, zeigeLeckerli, zeigeWahl } from './fenster.ts'
import { erstelleHand, type Punkt } from './hand.ts'
import { erstelleKopfzeile } from './kopfzeile.ts'
import { erstelleLesekarte } from './lesekarte.ts'
import { messe, type Masse } from './masse.ts'
import { horcheAufTasten } from './tastatur.ts'
import type { Verlust } from './teile.ts'
import { schlaege, verbundene } from './zeichen/yuki-funken.ts'
import { erstelleZiellinie } from './ziehen.ts'

export interface Kampfangaben {
  lauf: Lauf
  /** Führt den Befehl aus und speichert. Unerlaubtes gibt denselben Lauf und keine Ereignisse zurück. */
  fuehreAus(befehl: Befehl): { lauf: Lauf; ereignisse: Ereignis[] }
  /** Darf sich während des Kampfs ändern (dasselbe Objekt) */
  einstellungen: Kampfeinstellungen
  ton?: Pick<Ton, 'spiele' | 'ereignis'>
  /** Einführung zeigen; `erledigt` kommt nach dem letzten Hinweis oder beim Überspringen. */
  hinweise?: { erledigt(): void }
  /** Einzelne Erklärungen, jede nur einmal. `an` darf sich während des Kampfs ändern und gilt auch für die Einführung. */
  tipps?: { an(): boolean; offen(id: string): boolean; gesehen(id: string): void; aus(): void }
  /** Knopf oben rechts; ohne ihn fehlt der Knopf. */
  menue?(): void
  /** Sieg oder Niederlage ist zu Ende gezeigt. Kommt genau einmal. */
  beendet(): void
  /** Ein Fehler hat die Vorführung abgebrochen. Der Kampf zeigt danach nichts mehr. */
  absturz?(fehler: unknown): void
}
export interface Kampfschirm {
  /** Räumt den Schirm weg */
  schliesse(): void
}

/** Nach dem neuen Zug nimmt «Zug beenden» so lange (ms) keinen Tipp an: gegen zwei verlorene Züge beim Trommeln. */
const ZUG_SPERRE = 450
/** So lange (ms) darf eine gespielte Karte, ein Leckerli oder eine Wahl die Vorführung aufhalten. Mit der letzten Bewegung bleibt sie unter 900. */
const KARTE_HOECHSTENS = 560
/** Dasselbe für alles, was nach dem Zugbeginn noch geschieht: Die Karten sind da schon spielbar. */
const ZUGBEGINN_HOECHSTENS = 900
/** So lange (ms) nach dem Loslassen kann der Klick eines Fingers noch kommen. */
const KLICK_FRIST = 700
/** Bis zu so vielen Pixeln Weg hält ein Browser eine Berührung höchstens für einen Tipp, mit Reserve. */
const KEIN_TIPP = 24
/** Ereignisse, die beim Vorführen Zeit brauchen */
const LANGSAM = new Set<Ereignis['art']>([
  ...(['gespielt', 'entladen', 'angriff', 'schaden', 'schutz', 'schutzWeg', 'heilen', 'zustand'] as const),
  ...(['abgewehrt', 'besiegt', 'geplatzt', 'karteNeu', 'abgebrochen', 'gegnerPhase', 'rempelt'] as const),
  ...(['ballLiegt', 'ballZurueck', 'kurzschluss', 'eingefroren', 'echoWartet', 'echoHallt'] as const),
  ...(['vergraben', 'aufgetaucht'] as const),
])
/** Liegt über den Handkarten und behält seine Berührungen. */
const UEBER_DER_HAND = '.k-lese, .vorhang, .k-hinweis, .k-zurueck'
const UMSTELLUNG = ['click', 'change', 'input'] as const

export function zeigeKampf(wurzel: HTMLElement, o: Kampfangaben): Kampfschirm {
  let lauf = o.lauf
  let masse: Masse = messe({ b: 390, h: 844, oben: 0, unten: 0 })
  /** Was gerade vorgeführt wird. `gegner`: Die Maschinen handeln, der nächste Tipp springt nur vor. */
  let spielt: null | 'karte' | 'gegner' = null
  let gang = 0
  let zu = false
  /** Der Kampf ist entschieden, es fehlt nur noch der Schluss der Vorführung. */
  let entschieden = false
  let ziel: number | null = null
  /** Leckerli, das noch ein Ziel braucht */
  let leckerliPlatz: number | null = null
  let zugFrei = 0
  /** Bälle, die beim letzten Zeichnen lagen: Was davon auf der Hand auftaucht, fliegt vom Hund herein. */
  let baelleVorher = new Set<number>()
  let wahlFenster: Fenster | null = null
  let einfuehrung: Einfuehrung | null = null
  let tipp: Tippblase | null = null
  /** Runde der letzten Erklärung: Mehr als eine je Runde liest niemand. */
  let tippRunde = 0
  /** Was das Zugende kostet, ohne die gewählte Karte */
  let durch: ReturnType<typeof kommtDurch> = { verlust: 0, schlaeftEin: false }

  const bewegung = erstelleBewegung(() => o.einstellungen)
  const schirm = el('section', { klasse: 'kampf', sagt: KAMPF.kampf, attr: { 'data-spielt': 'nein' } })
  const rand = el('div', { klasse: 'k-rand', attr: { 'aria-hidden': true } })
  const buehne = erstelleBuehne(schirm, {
    held: lauf.held,
    bewegung,
    masse: () => masse,
    tippGegner,
    tippHeld: () => zeigeHeld(schirm, lauf, buehne.zeichenfenster(lauf)),
  })

  const kopf = erstelleKopfzeile(schirm, {
    lauf: () => lauf,
    menue: o.menue && (() => o.menue?.()),
    tippLeckerli,
  })

  // ---------- Fusszeile ----------
  const pusteZahl = el('b', '')
  const puste = el('div', { klasse: 'k-puste', attr: { role: 'img' } }, symbol('puste'), pusteZahl)
  const zugKnopf = knopf(
    KAMPF.zugEnde.map((w) => el('span', {}, w)),
    () => beendeZug(),
    { klasse: 'knopf k-zugende', sagt: KAMPF.zugEndeSagt },
  )
  const stapel = (['zug', 'verbraucht', 'ablage'] as const).map((name) => {
    const zahl = el('b', '')
    const e = knopf(
      [symbol({ zug: 'nachziehen', verbraucht: 'verbraucht', ablage: 'ablage' }[name]), zahl],
      () => {
        const hinweis = { zug: KAMPF.stapelOrdnung, verbraucht: KAMPF.verbrauchtHinweis, ablage: '' }[name]
        zeigeKarten(schirm, { titel: KAMPF.stapel[name], hinweis, karten: lauf.kampf?.[name] ?? [], lauf })
      },
      { klasse: `blank k-stapel ${name}` },
    )
    return { name, e, zahl }
  })
  const meldung = el('p', { klasse: 'k-meldung', attr: { role: 'status', hidden: true } })
  /** Was als Nächstes zu tun ist, solange eine Karte oder ein Leckerli darauf wartet */
  const leitsatz = el('p', { klasse: 'k-leitsatz', attr: { role: 'status', hidden: true } })
  const drohtZahl = el('span', '')
  const droht = el(
    'span',
    { klasse: 'k-droht', attr: { role: 'img', hidden: true } },
    symbol('kraft'),
    drohtZahl,
  )
  const ansage = el('p', { klasse: 'nur-vorlesen', attr: { 'aria-live': 'polite' } })

  schirm.append(rand, kopf.e, puste, zugKnopf, droht)
  const hand = erstelleHand(schirm, {
    bewegung,
    masse: () => masse,
    stapel: (welcher) => mitteVon(stapel.find((s) => s.name === welcher)!.e),
    bereit: () => spielt !== 'gegner' && !entschieden,
    finger: {
      waehle(nr) {
        o.ton?.spiele('karteAufnehmen')
        waehle(nr)
        einfuehrung?.getan('lesen')
      },
      nochmals: tippNochmals,
      darfZiehen(nr) {
        const nein = warumNicht(nr)
        if (nein) lehneAb(nr, nein)
        return !nein
      },
      zieht(nr, von, x, y, abbruch) {
        const c = handkarte(nr)
        if (!c) return hand.fallenLassen()
        lese.verstecke()
        const linie = brauchtZiel(c) && lebende().length > 1
        const nah = linie && !abbruch ? buehne.gegnerBei(x, y, lebt) : null
        if (linie) ziellinie.zeige(von, { x, y }, nah !== null)
        else hand.folge(nr, x, y, true)
        if (nah !== ziel || !schirm.classList.contains('zieht')) {
          ziel = nah
          schirm.classList.add('zieht')
          zeigeAuswahl(linie)
        }
      },
      losgelassen(nr, x, y) {
        const c = handkarte(nr)
        const nah = c && brauchtZiel(c) ? buehne.gegnerBei(x, y, lebt) : null
        raeumeZiehen()
        if (!c || (brauchtZiel(c) && lebende().length > 1 && nah === null)) return waehle(null)
        spiele(nr, nah)
      },
      abgebrochen() {
        raeumeZiehen()
        waehle(null)
      },
    },
  })
  const ziellinie = erstelleZiellinie(schirm)
  schirm.append(...stapel.map((s) => s.e))
  const lese = erstelleLesekarte(schirm)
  // Die Lesekarte ist die gewählte Karte in gross: Ein Tipp darauf ist der zweite Tipp. Fachwörter fangen ihren selbst ab.
  lese.platz.addEventListener('click', () => {
    if (aufLese && dran() && hand.gewaehlt !== null) tippNochmals(hand.gewaehlt)
  })
  schirm.append(leitsatz, meldung, ansage)

  // ---------- Hilfen ----------
  const mitteVon = (e: Element): Punkt => {
    const a = e.getBoundingClientRect()
    const b = schirm.getBoundingClientRect()
    return { x: a.left - b.left + a.width / 2, y: a.top - b.top + a.height / 2 }
  }
  const handkarte = (nr: number | null): Karte | null => lauf.kampf?.hand.find((c) => c.nr === nr) ?? null
  const lebende = () => (lauf.kampf?.gegner ?? []).filter((g) => g.kraft > 0)
  const lebt = (nr: number) => lebende().some((g) => g.nr === nr)
  const einzige = (): number | null => {
    const [a, b] = lebende()
    return a && !b ? a.nr : null
  }
  /** Bedienbar: Kampf läuft, keine Wahl offen, die Maschinen sind fertig */
  const dran = () => !zu && !entschieden && spielt !== 'gegner' && lauf.kampf !== null && !lauf.kampf.wahl

  function warumNicht(nr: number): string | null {
    const c = handkarte(nr)
    if (!c || !lauf.kampf || !dran()) return ' '
    const kosten = kostenVon(lauf, c)
    if (kosten === null) return KAMPF.unspielbar
    return kosten > lauf.kampf.puste ? KAMPF.zuWenigPuste : null
  }
  function lehneAb(nr: number, warum: string) {
    if (warum.trim()) melde(warum)
    hand.wackle(nr)
    o.ton?.spiele('knopfNein')
  }
  let meldeUhr = 0
  function melde(text: string, art = '') {
    meldung.textContent = text
    meldung.className = `k-meldung ${art}`.trim()
    meldung.hidden = false
    clearTimeout(meldeUhr)
    meldeUhr = window.setTimeout(() => (meldung.hidden = true), 1500)
  }

  // ---------- Auswahl ----------
  function waehle(nr: number | null) {
    ziel = null
    leckerliPlatz = null
    hand.waehle(nr)
    zeigeAuswahl()
  }
  function raeumeZiehen() {
    ziellinie.weg()
    schirm.classList.remove('zieht')
    ziel = null
  }

  /** Braucht das Gewählte ein Ziel, stehen Marken über den Maschinen und der Satz bleibt da, bis es eines hat. */
  function zeigeLeitsatz(c: Karte | null) {
    const geht = c !== null && !warumNicht(c.nr)
    const zielen = lebende().length > 1 && (leckerliPlatz !== null || (geht && brauchtZiel(c)))
    buehne.zeigeZiele(zielen, c ? (ziel ?? (brauchtZiel(c) ? einzige() : null)) : null)
    const satz = zielen
      ? KAMPF.zielNoetig
      : geht && einfuehrung && ['lesen', 'spielen'].includes(einfuehrung.jetzt() ?? '')
        ? KAMPF.hinweise.spielen
        : ''
    schreibe(leitsatz, satz)
    leitsatz.hidden = !satz || schirm.classList.contains('zieht')
  }

  /** Lesekarte, Vorschau und Ziele zur gewählten Karte. `nurZiel`: beim Ziehen zählt nur die Maschine unter dem Finger. */
  function zeigeAuswahl(nurZiel = false) {
    const c = dran() ? handkarte(hand.gewaehlt) : null
    if (!c) {
      lese.verstecke()
      buehne.zeigeVorschau(null)
      buehne.verbinde([])
      zeigeLeitsatz(null)
      zeigeDroht()
      return
    }
    const aufEins = brauchtZiel(c)
    const gezielt = ziel ?? (aufEins ? einzige() : null)
    if (!schirm.classList.contains('zieht')) {
      lese.zeige({ karte: c, lauf, ziel: gezielt ?? einzige(), kosten: kostenVon(lauf, c) })
    }
    zeigeLeitsatz(c)
    if (kostenVon(lauf, c) === null) {
      buehne.verbinde([])
      zeigeDroht()
      return buehne.zeigeVorschau(null)
    }
    const gegner = new Map<number, Verlust>()
    /** Ohne Ziel je Maschine einer: Der Schutz kann vom Ziel abhängen. */
    const schutz: number[] = []
    if (aufEins && gezielt === null) {
      // Noch kein Ziel: Jede Maschine zeigt, was sie als Ziel verlöre.
      if (!nurZiel) {
        for (const g of lebende()) {
          const v = vorschau(lauf, c.nr, g.nr)
          schutz.push(v.schutz)
          const eigen = v.gegner.find((e) => e.nr === g.nr)
          if (eigen) gegner.set(g.nr, eigen)
        }
      }
      if (nurZiel) buehne.verbinde([])
      else buehne.verbinde(verbundene(lauf, c, null), schlaege(lauf, c))
    } else {
      const v = vorschau(lauf, c.nr, gezielt ?? undefined)
      schutz.push(v.schutz)
      for (const e of v.gegner) gegner.set(e.nr, e)
      buehne.verbinde(verbundene(lauf, c, v))
    }
    buehne.zeigeVorschau({ gegner, schutz })
    // Nur was sich noch spielen lässt, hilft.
    zeigeDroht(warumNicht(c.nr) || schutz.length === 0 ? 0 : Math.min(...schutz))
  }

  /** Über «Zug beenden»: was er kostet. `dazu`: Schutz, den die gewählte Karte noch brächte. */
  function zeigeDroht(dazu = 0) {
    const { verlust: n, schlaeftEin: toedlich } = dazu > 0 ? kommtDurch(lauf, dazu) : durch
    droht.hidden = n === 0 || !dran()
    droht.classList.toggle('toedlich', toedlich)
    schreibe(drohtZahl, `−${n}`)
    droht.setAttribute('aria-label', KAMPF.droht(n, toedlich))
  }

  function tippNochmals(nr: number) {
    const c = handkarte(nr)
    if (!c) return
    const nein = warumNicht(nr)
    if (nein) return lehneAb(nr, nein)
    if (brauchtZiel(c) && ziel === null && einzige() === null) {
      // Der Satz steht schon da: Er und die Marken melden sich nochmals.
      o.ton?.spiele('knopfNein')
      bewegung.spiele(
        leitsatz,
        [1, 1.06, 1].map((s) => ({ transform: `translateX(-50%) scale(${s})` })),
        260,
      )
      return
    }
    spiele(nr, ziel)
  }

  function tippGegner(nr: number) {
    if (!dran() || !lebt(nr)) return
    if (leckerliPlatz !== null) {
      const platz = leckerliPlatz
      leckerliPlatz = null
      fuehre({ art: 'leckerli', platz, ziel: nr })
      return
    }
    const c = handkarte(hand.gewaehlt)
    if (c && (brauchtZiel(c) || karteDef(c.id, c.plus).art === 'angriff')) {
      const nein = warumNicht(c.nr)
      if (nein) return lehneAb(c.nr, nein)
      return spiele(c.nr, nr)
    }
    waehle(null)
    const g = lauf.kampf?.gegner.find((e) => e.nr === nr)
    if (g) zeigeGegner(schirm, lauf, g)
  }

  // ---------- Befehle ----------
  function spiele(nr: number, wen: number | null) {
    const c = handkarte(nr)
    if (!c || warumNicht(nr)) return waehle(null)
    const nach = brauchtZiel(c) ? (wen ?? einzige()) : null
    // Fiel das Ziel inzwischen aus, geschieht nichts.
    if (nach !== null && !lebt(nach)) return waehle(null)
    fuehre(nach === null ? { art: 'spiele', nr } : { art: 'spiele', nr, ziel: nach })
    einfuehrung?.getan('lesen')
    einfuehrung?.getan('spielen')
  }
  function beendeZug() {
    if (!dran() || performance.now() < zugFrei) return
    einfuehrung?.getan('zugEnde')
    // Wer weiterspielt, hat die Erklärung gesehen.
    schliesseTipp(true)
    fuehre({ art: 'zugEnde' })
  }

  function fuehre(befehl: Befehl) {
    if (zu || entschieden) return
    if (spielt) springeVor()
    const vorher = lauf
    const r = o.fuehreAus(befehl)
    if (r.lauf === vorher) {
      o.ton?.spiele('knopfNein')
      return gleicheAn()
    }
    lauf = r.lauf
    entschieden = lauf.phase !== 'kampf' || !lauf.kampf
    hand.fallenLassen()
    raeumeZiehen()
    leckerliPlatz = null
    lese.verstecke()
    // «Tippe die Maschine an …» ist damit erledigt.
    leitsatz.hidden = true
    meldung.hidden = true
    buehne.zeigeVorschau(null)
    buehne.verbinde([])
    buehne.zeigeZiele(false, null)
    fuehreVor(vorher, befehl, r.ereignisse).catch(scheitere)
  }

  /** Der Befehl gilt und ist gespeichert, nur zeigen lässt er sich nicht. */
  function scheitere(fehler: unknown) {
    if (!o.absturz) throw fehler
    // Steht der Kampf nicht mehr da, stört es niemanden.
    if (zu) return console.error(fehler)
    zu = true
    o.absturz(fehler)
  }

  async function fuehreVor(vorher: Lauf, befehl: Befehl, ereignisse: Ereignis[]) {
    const mein = ++gang
    const lage = lageAus(vorher.kampf)
    const zugwechsel = ereignisse.some((e) => e.art === 'zugEnde')
    merkeSpiel(zugwechsel ? 'gegner' : 'karte')
    schirm.classList.toggle('gegner-dran', zugwechsel)
    if (befehl.art === 'spiele') {
      const c = vorher.kampf?.hand.find((k) => k.nr === befehl.nr)
      const art = c ? karteDef(c.id, c.plus) : null
      const weg = art?.verbraucht ? 'verbraucht' : 'ablage'
      // Ein Ball bleibt bei der Maschine, eine vergrabene Karte im Boden.
      const ball = ereignisse.find((e) => e.art === 'ballLiegt' && e.karte.nr === befehl.nr)
      const imBoden = ereignisse.some((e) => e.art === 'vergraben' && e.karte.nr === befehl.nr)
      hand.spiele(
        befehl.nr,
        art?.art === 'talent'
          ? buehne.mitte('held')
          : ball?.art === 'ballLiegt'
            ? buehne.mitte(ball.ziel)
            : imBoden
              ? buehne.zeichenort()
              : mitteVon(stapel.find((s) => s.name === weg)!.e),
      )
    } else if (!zugwechsel) hand.waehle(null)
    // Hand, Puste und Stapel stimmen sofort: Wer schnell ist, spielt gleich weiter.
    if (!zugwechsel && lauf.kampf) zeichneFuss(true)
    else sperreFuss()
    kopf.zeichne(!zugwechsel)

    /** Nach dem Zugbeginn stimmt die Anzeige schon, der Rest sind nur noch Effekte. */
    let nurEffekt = false
    // Viele Treffer teilen sich die Zeit einer Karte.
    const frist = (ms: number) => performance.now() + ms * bewegung.tempo()
    let bis = ['spiele', 'leckerli', 'waehle'].includes(befehl.art) ? frist(KARTE_HOECHSTENS) : Infinity
    let offen = ereignisse.filter((e) => LANGSAM.has(e.art)).length
    const geber = zugwechsel ? geberAmRundenende(vorher.kampf?.gegner ?? [], ereignisse) : null
    let zuletzt = ''
    for (const [i, e] of ereignisse.entries()) {
      const von = geber?.get(i)
      // Einmal je Maschine und Attribut, nicht für jede, der sie hilft
      if (von && zuletzt !== `${von.nr} ${von.attribut}`) {
        zuletzt = `${von.nr} ${von.attribut}`
        await bewegung.warte(buehne.zeigeGeber(von))
        if (gang !== mein) return
      }
      o.ton?.ereignis(e, lage)
      let ms = buehne.zeige(e, nurEffekt)
      if (e.art === 'zugEnde') {
        hand.lege()
        ms = 260
      } else if (e.art === 'zugBeginn' && zugwechsel && !entschieden) {
        nurEffekt = true
        merkeSpiel('karte')
        beginneZug()
        // Der Zug der Maschinen darf dauern, der eigene hat wieder eine Frist. `offen` zählt nur noch den Rest.
        bis = frist(ZUGBEGINN_HOECHSTENS)
      } else if (e.art === 'gezogen') ms = nurEffekt ? 45 : 0
      else if (e.art === 'karteNeu') {
        const nach = e.nach === 'hand' ? { x: masse.b / 2, y: masse.hand } : mitteVon(stapelVon(e.nach))
        if (!nurEffekt || e.nach !== 'hand')
          hand.zeigeNeue(e.karte.id, { x: masse.b / 2, y: masse.boden * 0.8 }, nach)
        ms = 240
      } else if (e.art === 'ausgeloest') huepfe(e.quelle, e.id)
      else if (e.art === 'gemischt') wackleStapel()
      else if (e.art === 'handVoll') melde(KAMPF.handVoll)
      else if (e.art === 'zugObergrenze') melde(fuerHund(KAMPF.zugObergrenze, heldDef(lauf.held).name))
      else if (e.art === 'aufgestanden') melde(KAMPF.aufgestanden)
      else if (e.art === 'kampfEnde') {
        kopf.zeichne()
        melde(
          e.sieg ? KAMPF.gewonnen : fuerHund(KAMPF.verloren, heldDef(lauf.held).name),
          e.sieg ? 'sieg' : 'gross',
        )
        if (e.sieg) buehne.feiere()
        if (!e.sieg) buehne.pose('muede')
        ms = e.sieg ? 700 : 1300
      }
      if (e.art !== 'kampfEnde') {
        ms = Math.min(ms, Math.max(0, bis - performance.now()) / bewegung.tempo() / Math.max(1, offen))
      }
      if (LANGSAM.has(e.art)) offen--
      if (ms > 0) await bewegung.warte(ms)
      if (gang !== mein) return
    }
    schliesseAb()
  }

  /** Neuer Zug: Alles stimmt ab jetzt, die Karten fliegen noch herein. */
  function beginneZug() {
    schirm.classList.remove('gegner-dran')
    zugFrei = performance.now() + ZUG_SPERRE
    buehne.gleicheAn(lauf)
    zeichneFuss(true)
    kopf.zeichne()
    schreibe(ansage, KAMPF.runde(lauf.kampf?.runde ?? 0, lauf.kraft, lauf.kampf?.schutz ?? 0))
    einfuehrung?.verstecke(false)
    tipp?.verstecke(false)
  }

  function merkeSpiel(was: typeof spielt) {
    spielt = was
    schirm.dataset.spielt = was ?? 'nein'
  }

  function springeVor() {
    if (!spielt) return
    const gegnerDran = spielt === 'gegner'
    gang++
    bewegung.spuleVor()
    if (gegnerDran && !entschieden) beginneZug()
    schliesseAb()
  }

  function schliesseAb() {
    merkeSpiel(null)
    schirm.classList.remove('gegner-dran')
    if (entschieden) {
      if (zu) return
      zu = true
      // Wer den ersten Kampf gewonnen hat, braucht die übrigen Hinweise nicht mehr.
      if (einfuehrung && lauf.phase !== 'niederlage') o.hinweise?.erledigt()
      einfuehrung?.schliesse()
      schliesseTipp(true)
      o.beendet()
      return
    }
    gleicheAn()
  }

  function gleicheAn() {
    buehne.gleicheAn(lauf)
    zeichneFuss(false)
    kopf.zeichne()
    zeigeAuswahl()
    oeffneWahl()
    einfuehrung?.richte()
    erklaereNeues()
  }

  function oeffneWahl() {
    const wahl = lauf.kampf?.wahl
    if (!wahl || wahlFenster) return
    hand.waehle(null)
    lese.verstecke()
    wahlFenster = zeigeWahl(schirm, lauf, wahl, (nrn) => {
      wahlFenster = null
      fuehre({ art: 'waehle', nrn })
    })
  }

  // ---------- Zeichnen ----------
  const stapelVon = (name: 'zug' | 'ablage' | 'verbraucht') => stapel.find((s) => s.name === name)!.e

  function zeichneFuss(gezeigt: boolean) {
    const k = lauf.kampf
    if (!k) return
    hand.zeichne(k.hand, lauf, {
      ziel: einzige(),
      kosten: (c) => kostenVon(lauf, c),
      gezeigt,
      herkunft: (c) => (c.fund ? buehne.zeichenort() : baelleVorher.has(c.nr) ? buehne.mitte('held') : null),
    })
    baelleVorher = new Set(k.baelle?.map((b) => b.karte.nr))
    buehne.zeichneZeichen(lauf)
    schreibe(pusteZahl, k.puste)
    puste.setAttribute('aria-label', KAMPF.puste(k.puste))
    puste.classList.toggle('leer', k.puste === 0)
    for (const { name, e, zahl } of stapel) {
      schreibe(zahl, k[name].length)
      e.setAttribute('aria-label', KAMPF.stapelSagt(KAMPF.stapel[name], k[name].length))
      e.classList.toggle('leer', k[name].length === 0)
    }
    stapelVon('verbraucht').hidden = k.verbraucht.length === 0
    const bereit = !k.wahl && !erlaubtKampf(lauf).some((b) => b.art === 'spiele')
    zugKnopf.classList.toggle('haupt', bereit)
    zugKnopf.disabled = k.wahl !== null
    zugKnopf.setAttribute('aria-label', bereit ? KAMPF.zugEndeBereit : KAMPF.zugEndeSagt)
    durch = k.wahl ? { verlust: 0, schlaeftEin: false } : kommtDurch(lauf)
    zeigeDroht()
  }
  function sperreFuss() {
    zugKnopf.classList.remove('haupt')
    zugKnopf.disabled = true
    droht.hidden = true
    einfuehrung?.verstecke(true)
    tipp?.verstecke(true)
  }

  function tippLeckerli(id: string, platz: number) {
    if (!dran()) return
    waehle(null)
    zeigeLeckerli(schirm, id, {
      iss() {
        if (wirktAufEins(leckerli(id).tu) && einzige() === null) {
          leckerliPlatz = platz
          return zeigeAuswahl()
        }
        fuehre({ art: 'leckerli', platz })
      },
      wirfWeg: () => fuehre({ art: 'leckerliWeg', platz }),
    })
  }

  function huepfe(quelle: 'relikt' | 'zustand' | 'ort', id: string) {
    const e =
      quelle === 'relikt'
        ? kopf.relikt(id)
        : quelle === 'ort'
          ? schirm.querySelector('[data-ort]')
          : buehne.tafel.querySelector(`[data-z="${id}"]`)
    if (!e) return
    bewegung.spiele(
      e,
      [
        { transform: 'none' },
        { transform: 'translateY(-4px) scale(1.35)', offset: 0.35 },
        { transform: 'none' },
      ],
      380,
    )
  }
  function wackleStapel() {
    bewegung.spiele(
      stapelVon('zug'),
      [0, -8, 8, -4, 0].map((g) => ({ transform: `rotate(${g}deg)` })),
      300,
      { art: 'wackeln' },
    )
  }

  // ---------- Eingaben ----------
  /** Während die Maschinen handeln, springt jede Berührung nur vor. Sie löst sonst nichts aus, auch ihren Klick nicht. */
  let schluckt = false
  /**
   * Zur Berührung der Hand kommt noch ein Klick, er landet je nach Browser auf dem Schirm dahinter. Nur dieser eine
   * gehört dem Finger, jeder andere kommt von der Tastatur oder einem Hilfsmittel und zählt.
   */
  let klickKommt: { id: number; x: number; y: number; bis: number } | null = null
  let vomFinger = false
  /** Nur ein Tipp, der auch auf der Lesekarte begann: Sie erscheint unter dem Finger erst durch den ersten. */
  let aufLese = false
  const beruehrt = (e: PointerEvent) => {
    schluckt = false
    let aufHand = e.target instanceof Element && e.target.closest('.k-hand') !== null
    aufLese = e.target instanceof Element && e.target.closest('.k-lese') !== null
    if (spielt === 'gegner' || (entschieden && spielt)) {
      schluckt = true
      e.preventDefault()
      e.stopPropagation()
      springeVor()
    } else if (!aufHand && e.target instanceof Element && !e.target.closest(UEBER_DER_HAND)) {
      // Chromium gibt einen Finger gern dem nächsten Knopf, auch wenn er auf der Karte daneben liegt. Und unter der
      // gewählten Karte liegt an ihrer alten Unterkante nichts mehr. Darum entscheidet hier der Ort, nicht das Ziel.
      aufHand = hand.uebernimm(e, e.target.closest('button') ? 'knopf' : 'leere')
    }
    klickKommt = aufHand
      ? { id: e.pointerId, x: e.clientX, y: e.clientY, bis: performance.now() + KLICK_FRIST }
      : null
  }
  /** Nach einem Abbruch oder einem weiten Weg schickt der Browser zu einem Finger keinen Klick mehr. */
  const bewegt = (e: PointerEvent) => {
    if (klickKommt?.id !== e.pointerId || e.pointerType === 'mouse') return
    if (Math.hypot(e.clientX - klickKommt.x, e.clientY - klickKommt.y) > KEIN_TIPP) klickKommt = null
  }
  const abgebrochen = (e: PointerEvent) => {
    if (klickKommt?.id === e.pointerId) klickKommt = null
  }
  const losgelassen = (e: PointerEvent) => {
    if (klickKommt?.id !== e.pointerId) return
    const dieser = klickKommt
    dieser.bis = performance.now() + KLICK_FRIST
    // Der Klick der Maus folgt unmittelbar oder gar nicht.
    if (e.pointerType === 'mouse') window.setTimeout(() => klickKommt === dieser && (klickKommt = null))
  }
  const geklickt = (e: MouseEvent) => {
    // Die gespielte Karte ist beim Klick schon weg: Er träfe sonst den Stapel darunter.
    vomFinger = klickKommt !== null && performance.now() < klickKommt.bis
    klickKommt = null
    const daneben = vomFinger && e.target instanceof Node && !hand.flaeche.contains(e.target)
    if (!(schluckt || daneben) || e.detail === 0) return
    schluckt = false
    e.preventDefault()
    e.stopImmediatePropagation()
  }
  /** Tipp ins Leere: Auswahl aufheben oder vorspulen */
  const insLeere = (e: MouseEvent) => {
    if (!(e.target instanceof Element)) return
    if (e.target.closest('button, .k-hand, .k-lese, .vorhang, .k-hinweis')) return
    if (hand.gewaehlt !== null || leckerliPlatz !== null) waehle(null)
    else if (spielt) springeVor()
  }
  /** Tastatur und Vorlesehilfen lösen auf den Karten nur einen Klick aus, ohne Finger. */
  const klickAufKarte = (e: MouseEvent) => {
    if (vomFinger || !(e.target instanceof Element)) return
    const nr = Number(e.target.closest<HTMLElement>('[data-nr]')?.dataset.nr)
    if (nr) tippKarte(nr)
  }
  function tippKarte(nr: number) {
    if (!dran()) return
    if (hand.gewaehlt === nr) tippNochmals(nr)
    else {
      waehle(nr)
      einfuehrung?.getan('lesen')
    }
  }
  /** Maus über einer Maschine: Vorschau für dieses Ziel */
  const ueber = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || e.buttons || !(e.target instanceof Element)) return
    const c = handkarte(hand.gewaehlt)
    if (!c || !brauchtZiel(c)) return
    const nr = Number(e.target.closest<HTMLElement>('.gegner')?.dataset.nr) || null
    if (nr === ziel) return
    ziel = nr !== null && lebt(nr) ? nr : null
    zeigeAuswahl()
  }
  function wechsleZiel(um: number) {
    const c = handkarte(hand.gewaehlt)
    if (!c || !brauchtZiel(c)) return
    const alle = lebende().map((g) => g.nr)
    const i =
      ziel === null ? (um > 0 ? 0 : alle.length - 1) : (alle.indexOf(ziel) + um + alle.length) % alle.length
    ziel = alle[i] ?? null
    zeigeAuswahl()
  }

  schirm.addEventListener('pointerdown', beruehrt, true)
  schirm.addEventListener('click', geklickt, true)
  schirm.addEventListener('click', insLeere)
  schirm.addEventListener('pointerover', ueber)
  schirm.addEventListener('pointermove', bewegt, true)
  schirm.addEventListener('pointerup', losgelassen, true)
  schirm.addEventListener('pointercancel', abgebrochen, true)
  hand.flaeche.addEventListener('click', klickAufKarte)
  schirm.addEventListener('contextmenu', (e) => e.preventDefault())
  const tastenWeg = horcheAufTasten(schirm, {
    gilt: () => !zu,
    /** Die Maschinen handeln: Jede Taste springt nur vor. */
    springtVor() {
      if (spielt !== 'gegner' && !(entschieden && spielt)) return false
      springeVor()
      return true
    },
    zurueck: () => waehle(null),
    zugEnde: beendeZug,
    karte(stelle) {
      const nr = hand.nummern()[stelle]
      const c = handkarte(nr ?? null)
      if (!nr || !c || !dran()) return
      // Braucht die gewählte Karte ein Ziel, wählt die Zahl zuerst das erste.
      const fehltZiel = brauchtZiel(c) && ziel === null && einzige() === null
      if (hand.gewaehlt === nr && fehltZiel && !warumNicht(nr)) return wechsleZiel(1)
      tippKarte(nr)
    },
    spiele: () => hand.gewaehlt !== null && tippNochmals(hand.gewaehlt),
    ziel: wechsleZiel,
    gewaehlt: () => hand.gewaehlt !== null,
  })

  // ---------- Masse ----------
  function richte() {
    if (!schirm.clientWidth) return
    const r = getComputedStyle(rand)
    masse = messe({
      b: schirm.clientWidth,
      h: schirm.clientHeight,
      oben: parseFloat(r.paddingTop) || 0,
      unten: parseFloat(r.paddingBottom) || 0,
    })
    for (const [k, v] of Object.entries({
      '--kb': masse.kb,
      '--zeile': masse.zeile,
      '--seite': masse.seite,
      '--hand': masse.hand,
      '--boden': masse.boden,
      '--kopfkante': masse.kopf,
    })) {
      schirm.style.setProperty(k, `${v}px`)
    }
    stelleEin()
    lese.richte(masse)
    buehne.richte()
    hand.ordne()
    einfuehrung?.richte()
    tipp?.richte()
  }
  const beobachter = new ResizeObserver(richte)

  /** Tempo und weniger Bewegung gelten sofort, auch wenn sie mitten im Kampf umgestellt werden. */
  function stelleEin() {
    schirm.classList.toggle('ruhig', bewegung.ruhig())
    schirm.style.setProperty('--tempo', String(bewegung.tempo()))
    if (o.tipps && !o.tipps.an()) {
      einfuehrung?.schliesse()
      einfuehrung = null
      schliesseTipp()
    }
  }
  // Das Einstellungsobjekt meldet sich nicht. Umgestellt wird es aber immer von einer Eingabe: danach nachsehen.
  const umgestellt = () => window.setTimeout(() => !zu && stelleEin())
  for (const art of UMSTELLUNG) document.addEventListener(art, umgestellt, true)
  const system = matchMedia('(prefers-reduced-motion: reduce)')
  system.addEventListener('change', stelleEin)

  // ---------- Hinweise ----------
  /** So schmal wie die Lesekarte: Puste und «Zug beenden» bleiben frei. */
  const ueberDerHand = (): Stelle => ({
    x: masse.b / 2,
    y: masse.hand - 14,
    darueber: true,
    breite: masse.lese.b,
  })
  const unter = (e: Element | null | undefined, abstand = 0): Stelle | null => {
    if (!e) return null
    const [a, b] = [e.getBoundingClientRect(), schirm.getBoundingClientRect()]
    return {
      x: a.left - b.left + a.width / 2,
      y: a.bottom - b.top + abstand,
      darueber: false,
      zeigt: [e],
    }
  }
  const ueberDerZeile = (e: Element, x: number): Stelle => ({
    x,
    y: masse.zeile,
    darueber: true,
    zeigt: [e],
  })
  /** So schmal, dass das Zeichen des Hunds am rechten Rand frei bleibt */
  const amHund = (): Stelle => ({ ...ueberDerZeile(buehne.tafel, masse.b / 2), breite: masse.lese.b })
  const anMaschine = (was: string, nr = lebende()[0]?.nr): Stelle =>
    unter(nr === undefined ? null : buehne.element(nr)?.querySelector(was), 2) ?? ueberDerHand()
  const zugknopfStelle = (e: Element) => ueberDerZeile(e, masse.b - masse.seite / 2 - 4)

  function stelle(h: Hinweis): Stelle {
    if (h === 'ziel') return anMaschine('.balken')
    if (h === 'absicht') return anMaschine('.absicht')
    if (h === 'puste') return ueberDerZeile(puste, masse.seite / 2 + 4)
    if (h === 'schutz') return amHund()
    if (h === 'zugEnde') return zugknopfStelle(zugKnopf)
    return ueberDerHand()
  }

  /** Erklärt höchstens eine Sache, die gerade zum ersten Mal vorkommt, das Dringendste zuerst. */
  function erklaereNeues() {
    const k = lauf.kampf
    if (!o.tipps?.an() || !k || einfuehrung || tipp || !dran() || k.runde === tippRunde) return
    const { tipps } = o
    const aufHand = k.hand.map((c) => karteDef(c.id, c.plus))
    const mitZustand = lebende().find((g) => Object.values(g.zustaende).some((n) => n > 0))
    const mitAttribut = lebende().find((g) => g.attribute?.length)
    const schrottKarte = hand.flaeche.querySelector('.art-schrott, .art-fluch')
    const da: [Kampftipp, boolean, () => Stelle][] = [
      ['droht', !droht.hidden, () => ({ ...zugknopfStelle(droht), y: masse.zeile - 28 })],
      ['mehrere', lebende().length > 1, () => anMaschine('.balken')],
      ['schwung', lauf.held === 'ronja' && k.schwung >= 2, () => amHund()],
      [
        'pirouette',
        lauf.held === 'ronja' && k.schwung >= 3 && aufHand.some((d) => d.tu.some((b) => b.t === 'entladen')),
        ueberDerHand,
      ],
      ['bedingt', hand.flaeche.querySelector('.bedingt') !== null, ueberDerHand],
      ['attribut', mitAttribut !== undefined, () => anMaschine('.g-attribute', mitAttribut?.nr)],
      ['zustand', mitZustand !== undefined, () => anMaschine('.zustaende', mitZustand?.nr)],
      ['schrott', schrottKarte !== null, ueberDerHand],
      [
        'leckerli',
        lauf.leckerli.some(Boolean),
        () => unter(schirm.querySelector('.fach.voll'), 2) ?? ueberDerHand(),
      ],
      ['stapel', k.zug.length === 0 && k.ablage.length > 0, ueberDerHand],
    ]
    const hund = `hund-${lauf.held}`
    if (lauf.held !== 'ronja' && tipps.offen(hund))
      return erklaere(hund, heldDef(lauf.held).mechanik, () => amHund())
    const neu = da.find(([id, gilt]) => gilt && tipps.offen(id))
    if (neu) erklaere(neu[0], fuerHund(KAMPF.tipps[neu[0]], heldDef(lauf.held).name), neu[2])
  }
  function erklaere(id: string, text: string, wo: () => Stelle) {
    tippRunde = lauf.kampf?.runde ?? 0
    tipp = zeigeTipp(schirm, {
      id,
      text,
      stelle: wo,
      verstanden: () => schliesseTipp(true),
      aus: () => {
        schliesseTipp()
        o.tipps?.aus()
      },
    })
  }
  function schliesseTipp(gesehen = false) {
    if (tipp && gesehen) o.tipps?.gesehen(tipp.id)
    tipp?.schliesse()
    tipp = null
  }

  wurzel.append(schirm)
  beobachteVerborgene(schirm)
  richte()
  // Der erste Aufruf des Beobachters kommt sofort und stört nicht: Er rechnet nur dieselben Masse nochmals.
  beobachter.observe(schirm)
  buehne.gleicheAn(lauf)
  zeichneFuss((lauf.kampf?.gespieltImKampf ?? 1) === 0)
  kopf.zeichne()
  void buehne.laden(lauf).then(() => !zu && buehne.richte())
  if (o.hinweise && lauf.kampf && (o.tipps?.an() ?? true)) {
    einfuehrung = beginneEinfuehrung(schirm, {
      stelle,
      text: (h) => fuerHund(KAMPF.hinweise[h], heldDef(lauf.held).name),
      erledigt: () => {
        einfuehrung = null
        tippRunde = lauf.kampf?.runde ?? 0
        o.hinweise?.erledigt()
      },
    })
  }
  if (lauf.kampf?.wahl) oeffneWahl()
  erklaereNeues()

  return {
    schliesse() {
      zu = true
      gang++
      bewegung.beende()
      beobachter.disconnect()
      tastenWeg()
      for (const art of UMSTELLUNG) document.removeEventListener(art, umgestellt, true)
      system.removeEventListener('change', stelleEin)
      wahlFenster?.schliesse()
      schliesseFenster(schirm)
      clearTimeout(meldeUhr)
      schirm.remove()
    },
  }
}
