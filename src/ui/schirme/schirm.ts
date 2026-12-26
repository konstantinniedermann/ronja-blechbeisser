// Was die Schirme von der App brauchen. Ein Schirm ist eine Funktion, die aus dem Zustand ein Element baut; nach jedem
// Befehl wird neu gebaut. Entschieden wird nur in der Simulation.
import type { Stueck } from '../../audio/musik.ts'
import type { Ton } from '../../audio/audio.ts'
import { GEBIETE } from '../../daten/index.ts'
import type { Befehl, Ereignis, HeldId, Lauf } from '../../sim/typen.ts'
import { symbol } from '../bild.ts'
import { el, knopf, type Kind } from '../dom.ts'
import type { Fenster, oeffneFenster } from '../dom.ts'
import type { Einstellungen, Speicher } from '../speicher.ts'
import { AKTE, ALLG, GEBIETSTEXT } from '../texte.ts'
import type { Merker } from './merker.ts'

/** `lauf`: der Schirm, den der offene Lauf verlangt */
export type Ansicht = 'titel' | 'neu' | 'eigen' | 'tag' | 'sammlung' | 'letzte' | 'einstellungen' | 'lauf'
export type Fensterwahl = Omit<Parameters<typeof oeffneFenster>[1], 'zu'>

export interface App {
  speicher: Speicher
  ton: Ton
  merker: Merker
  /** Der jetzige Lauf, auch am Schlussbild; wirft, wenn keiner da ist */
  lauf(): Lauf
  /** Lauf, der sich weiterspielen lässt */
  offen(): Lauf | null
  /** Befehl ausführen, speichern, vertonen, neu zeichnen. `vonSelbst`: Der Wechsel folgt nicht aus einem Tipp darauf. */
  tu(b: Befehl, wie?: { vonSelbst?: boolean }): void
  /** Was seit der Ankunft an diesem Ort geschah */
  geschehen(): readonly Ereignis[]
  /** `zugestimmt`: Der offene Lauf darf dort ohne weitere Frage enden. */
  geh(a: Ansicht, zugestimmt?: boolean): void
  zeichne(): void
  fenster(o: Fensterwahl): Fenster
  /** Schliesst alle Fenster */
  raeume(): void
  melde(text: string): void
  /** `schalter`: Eigene Regeln, auch ohne einen einzigen Schalter */
  starte(o: { held: HeldId; stufe: number; seed: string | null; schalter?: string[] }): void
  /** Tageslauf dieses Datums. Ist es inzwischen ein anderer Tag, zeigt sich zuerst der neue. */
  starteTag(datum: string): void
  /** Nach dem Sieg in den Endlos */
  hinauf(): void
  /** Beendet den offenen Lauf vorzeitig und zeigt das Schlussbild. */
  gibAuf(): void
  /** Nach dem Schlussbild oder beim Löschen: Es gibt keinen Lauf mehr. */
  vergissLauf(): void
  einstellungen(): Einstellungen
  setze(teil: Partial<Einstellungen>): void
}

export interface Schirmbau {
  /** Der ganze Schirm */
  e: HTMLElement
  /** Bild dahinter, Name in assets/orte */
  ort: string
  /** Wie dunkel es über dem Bild ist */
  dunkel?: 'kaum' | 'halb' | 'stark'
  musik: Stueck
  /** Kommt, sobald der Schirm im Dokument hängt; nie, wenn er vorher verworfen wurde */
  gezeigt?(): void
}

// ---------- Bauteile ----------
export const aktort = ({ akt, gebiet }: Pick<Lauf, 'akt' | 'gebiet'>) =>
  GEBIETE[gebiet ?? '']?.bilder.kampf ?? ['garten', 'markt', 'berg'][akt - 1] ?? 'garten'
export const akttext = ({ akt, gebiet }: Pick<Lauf, 'akt' | 'gebiet'>) =>
  GEBIETSTEXT[gebiet ?? ''] ?? AKTE[akt - 1]
/** Wald und Bach haben ein eigenes Stück, am Pass klingt schon das Werk. */
export const aktmusik = ({ akt, gebiet }: Pick<Lauf, 'akt' | 'gebiet'>): Stueck =>
  gebiet === 'wald' || gebiet === 'bach'
    ? gebiet
    : ((['garten', 'dorf', 'werk'] as const)[akt - 1] ?? 'garten')

/** Überschrift, die beim Wechsel den Fokus bekommt */
export const ueberschrift = (text: string, klasse = '') =>
  el('h1', { klasse, attr: { tabindex: -1, 'data-anfang': true } }, text)

/** Schirm mit Zurück-Knopf und Titel, alles darunter scrollt */
export function menueschirm(app: App, titel: string, ...kinder: Kind[]): HTMLElement {
  return el(
    'main',
    'schirm menueschirm',
    el(
      'header',
      'menuekopf',
      knopf('', () => app.geh('titel'), { klasse: 'knopf rund pfeil', sagt: ALLG.zurueck }),
      ueberschrift(titel),
    ),
    el('div', { klasse: 'scroll menueinhalt', attr: { 'data-scroll': titel } }, ...kinder),
  )
}

/** Verlauf mit Pfeil über der Fusszeile, solange darunter noch etwas kommt */
export function zeigeMehrUnten(schirm: HTMLElement): void {
  const fuss = schirm.querySelector(':scope > .fuss')
  const rolle = schirm.querySelector(':scope > .scroll')
  if (!fuss || !rolle) return
  const hinweis = el('div', { klasse: 'mehr-unten', attr: { hidden: true, 'aria-hidden': true } })
  fuss.before(hinweis)
  const pruefe = () => {
    hinweis.hidden = rolle.scrollHeight - rolle.clientHeight - rolle.scrollTop < 12
  }
  rolle.addEventListener('scroll', pruefe, { passive: true })
  const waechter = new ResizeObserver(pruefe)
  for (const e of [rolle, ...rolle.children]) waechter.observe(e)
}

/** Marke mit Symbol und Zahl */
export const marke = (name: string, text: Kind, sagt?: string, klasse = '') =>
  el(
    'span',
    { klasse: `marke ${klasse}`.trim(), ...(sagt ? { sagt, attr: { role: 'img' } } : {}) },
    symbol(name),
    el('span', {}, text),
  )

/** Schirm an einem Ort des Laufs: Kopfzeile, Titel und Satz, scrollender Inhalt, Knöpfe unten */
export function laufschirm(
  oben: HTMLElement,
  o: { titel: string; text?: string; klasse?: string; hinweis?: Kind; inhalt: Kind[]; fuss: Kind[] },
): HTMLElement {
  return el(
    'main',
    `schirm laufschirm ${o.klasse ?? ''}`.trim(),
    oben,
    el(
      'div',
      { klasse: 'scroll ortsinhalt', attr: { 'data-scroll': 'ort' } },
      el('div', 'ortskopf', ueberschrift(o.titel), o.text ? el('p', '', o.text) : null),
      o.hinweis,
      ...o.inhalt,
    ),
    el('footer', 'fuss', ...o.fuss),
  )
}
