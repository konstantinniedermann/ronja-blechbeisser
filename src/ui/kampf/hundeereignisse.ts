// Vorführung der Ereignisse, die es nur bei den sechs anderen Hunden gibt
import type { Ereignis, Wer } from '../../sim/typen.ts'
import { symbol } from '../bild.ts'
import { el } from '../dom.ts'
import { KAMPF } from '../texte.ts'
import type { Bewegung } from './bewegung.ts'
import type { Funken } from './funken.ts'
import type { Punkt } from './hand.ts'

interface Maschine {
  baelle: number
  schwelle: number
  stand: HTMLElement
}
export interface Werkzeug<A extends Maschine> {
  bewegung: Bewegung
  finde(nr: number): A | undefined
  mitte(wer: Wer): Punkt
  /** Mitte des Zeichens, sonst des Hundes */
  zeichenort(): Punkt
  schwebe(wer: Wer, klasse: string, ...inhalt: (Node | string)[]): void
  wackle(e: Element, weite: number): void
  blitze(e: Element): void
  zeichne(a: A): void
  /** Lässt das Zeichen hüpfen */
  huepfe(): void
  funken: Funken
  schweben: HTMLElement
}

let letzter: Ereignis | null = null

/** Wie `zeige` der Bühne; null: kein solches Ereignis */
export function zeigeHundeereignis<A extends Maschine>(
  e: Ereignis,
  nurEffekt: boolean,
  w: Werkzeug<A>,
): number | null {
  const fliege = (name: string, von: Punkt, nach: Punkt) => {
    const ding = el('span', 'schwebt ding', symbol(name))
    w.schweben.append(ding)
    const bei = (p: Punkt, s: number) => `translate(${p.x}px, ${p.y}px) translate(-50%, -50%) scale(${s})`
    const oben = { x: (von.x + nach.x) / 2, y: Math.min(von.y, nach.y) - 30 }
    w.bewegung.spiele(
      ding,
      [{ transform: bei(von, 1) }, { transform: bei(oben, 1.3), offset: 0.5 }, { transform: bei(nach, 0.9) }],
      320,
      { danach: () => ding.remove() },
    )
  }
  const maschine = (nr: number, tu: (a: A) => void) => {
    const a = w.finde(nr)
    if (!a) return
    if (!nurEffekt) tu(a)
    w.zeichne(a)
  }
  switch (e.art) {
    case 'rempelt':
      w.schwebe('held', 'wort', symbol('wucht'), KAMPF.wucht(e.wucht))
      return 150
    case 'ballLiegt':
      maschine(e.ziel, (a) => a.baelle++)
      return 90
    case 'ballZurueck':
      if (!e.bleibt) maschine(e.ziel, (a) => (a.baelle = Math.max(0, a.baelle - 1)))
      fliege('ball', w.mitte(e.ziel), w.zeichenort())
      return 170
    case 'kurzschluss':
      w.funken.zeige(e.getroffen.map(w.mitte))
      letzter = e
      w.bewegung.spiele(w.funken.e, [{ opacity: 1 }, { opacity: 0.4 }, { opacity: 1 }, { opacity: 0 }], 380, {
        art: 'blitz',
        // Mehrere hintereinander teilen sich die Funken.
        danach: () => letzter === e && w.funken.zeige([]),
      })
      w.schwebe(e.ziel, 'zust', symbol('zustand_nass'), `−${e.nass}`)
      return 220
    case 'schwelle':
      maschine(e.nr, (a) => (a.schwelle = e.jetzt))
      return 0
    case 'eingefroren': {
      const a = w.finde(e.nr)
      if (a) w.blitze(a.stand)
      w.schwebe(e.nr, 'wort', symbol('zustand_eingefroren'), KAMPF.eingefroren)
      return 280
    }
    case 'aufgetaut': {
      const a = w.finde(e.nr)
      if (a) w.wackle(a.stand, 5)
      w.schwebe(e.nr, 'wort', KAMPF.aufgetaut)
      return 260
    }
    case 'echoWartet':
    case 'vergraben':
      w.huepfe()
      return 60
    case 'echoHallt':
      fliege('echo', w.zeichenort(), w.mitte(e.ziel ?? 'held'))
      return 200
    case 'aufgetaucht':
      fliege('huegel', w.mitte('held'), w.zeichenort())
      return 90
    default:
      return null
  }
}
