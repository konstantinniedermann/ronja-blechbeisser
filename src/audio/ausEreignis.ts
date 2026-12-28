// Welches Geräusch zu welchem Ereignis der Simulation gehört. `null` heisst bewusst stumm.
import { GRUPPEN, KARTEN, MASCHINEN, ZUSTAENDE } from '../daten/index.ts'
import type { Ereignis, Kampf, Kartenart, Zustand, ZustandDef } from '../sim/typen.ts'
import type { Klang } from './klaenge.ts'

/** Was die Ereignisse selbst nicht sagen */
export interface Lage {
  kartenArt(id: string): Kartenart | undefined
  zustandArt(z: Zustand): ZustandDef['art'] | undefined
  /** Ist der Gegner mit dieser Nummer der Boss? */
  istBoss(nr: number): boolean
  /** Zählt die Maschine mit diesem Zug herunter, bis es knallt? */
  zaehltHerunter(nr: number, zug: string): boolean
}

/**
 * Lage aus den Inhaltslisten. `kampf` ist der Stand **vor** dem Befehl: Nach dem letzten Treffer ist der Kampf schon
 * aufgeräumt.
 */
export function lageAus(kampf: Kampf | null): Lage {
  const gruppe = kampf ? GRUPPEN[kampf.gruppe] : undefined
  const idVon = (nr: number) => kampf?.gegner.find((g) => g.nr === nr)?.id
  return {
    kartenArt: (id) => KARTEN[id]?.art,
    zustandArt: (z) => ZUSTAENDE[z]?.art,
    istBoss: (nr) => {
      const id = idVon(nr)
      return gruppe?.art === 'boss' && id !== undefined && gruppe.maschinen.includes(id)
    },
    zaehltHerunter: (nr, zug) => {
      const def = MASCHINEN[idVon(nr) ?? '']
      return def?.abbruchAb !== undefined && Boolean(def.zuege[zug]?.absicht.includes('laden'))
    },
  }
}

/** Ab so viel Schaden klingt ein Treffer mittel oder gross. */
const MITTEL = 8
const GROSS = 18

const JE_ART: Record<Kartenart, Klang> = {
  angriff: 'karteAngriff',
  trick: 'karteTrick',
  talent: 'karteTalent',
  schrott: 'schrott',
  fluch: 'schrott',
}
const stoert = (art: Kartenart | undefined) => art === 'schrott' || art === 'fluch'

type Tafel = {
  [A in Ereignis['art']]: (e: Extract<Ereignis, { art: A }>, lage: Lage) => Klang | null
}
const stumm = () => null

/** Der Typ erzwingt für jede Ereignisart eine Entscheidung. */
const KLAENGE: Tafel = {
  kampfBeginn: () => 'bellen',
  zugBeginn: stumm,
  zugEnde: () => 'zugEnde',
  gezogen: () => 'karteZiehen',
  handVoll: () => 'knopfNein',
  gemischt: () => 'mischen',
  gespielt: (e, lage) => JE_ART[lage.kartenArt(e.karte.id) ?? 'trick'],
  // Das Zugende und die gespielte Karte klingen schon.
  abgeworfen: stumm,
  verbraucht: stumm,
  karteNeu: (e, lage) => (stoert(lage.kartenArt(e.karte.id)) ? 'schrott' : 'karteZiehen'),
  karteZurueck: () => 'karteZiehen',
  puste: (e) => (e.n > 0 ? 'puste' : null),
  schwung: (e) => (e.n > 0 ? 'schwung' : null),
  entladen: () => 'pirouette',
  // Der Einschlag klingt beim Schaden.
  angriff: stumm,
  schaden: (e) => {
    if (e.kraft <= 0) return e.schutz > 0 ? 'schutzBlock' : null
    if (e.wer === 'held') return 'heldTreffer'
    if (e.schutz > 0) return 'schutzBruch'
    return e.kraft >= GROSS ? 'trefferGross' : e.kraft >= MITTEL ? 'trefferMittel' : 'trefferKlein'
  },
  schutz: (e) => (e.n > 0 ? 'schutz' : null),
  schutzWeg: () => 'schutzBruch',
  heilen: (e) => (e.n > 0 ? 'heilen' : null),
  // Der Klang kommt von `heilen` oder `schaden`, die mitfolgen.
  maxKraft: stumm,
  // Aus Sicht des Spielers: Eine geschwächte Maschine ist gut.
  zustand: (e, lage) => {
    if (e.n <= 0) return null
    const schlecht = lage.zustandArt(e.z) === 'schlecht'
    return schlecht === (e.wer === 'held') ? 'zustandSchlecht' : 'zustandGut'
  },
  abgewehrt: () => 'schutzBlock',
  ausgeloest: (e) => (e.quelle === 'relikt' ? 'relikt' : null),
  // Sonst klingt, was die Maschine tut.
  rempelt: (e) => (e.wucht > 0 ? 'trefferGross' : null),
  ballLiegt: stumm,
  ballZurueck: () => 'karteAufnehmen',
  kurzschluss: () => 'platzen',
  schwelle: stumm,
  eingefroren: () => 'zustandGut',
  aufgetaut: () => 'schutzBruch',
  echoWartet: stumm,
  echoHallt: () => 'bellen',
  vergraben: () => 'karteTrick',
  aufgetaucht: () => 'karteZiehen',
  gegnerZug: (e, lage) => (lage.zaehltHerunter(e.nr, e.zug) ? 'countdown' : null),
  // Es klingt, was danach folgt.
  attribut: stumm,
  gegnerNeu: () => 'schrott',
  gegnerPhase: () => 'countdown',
  abgebrochen: () => 'zustandGut',
  geplatzt: () => 'platzen',
  eingesaugt: () => 'einsaugen',
  besiegt: (e, lage) => (lage.istBoss(e.nr) ? 'bossKo' : 'maschineKo'),
  wahlOffen: () => 'karteAufnehmen',
  zugObergrenze: () => 'knopfNein',
  aufgestanden: () => 'aufstehen',
  kampfEnde: (e) => (e.sieg ? 'sieg' : 'einschlafen'),
  gegangen: (e) => (e.ort === 'kiste' ? 'kiste' : 'schritt'),
  aktBeginn: () => 'bellen',
  knochen: (e) => (e.n !== 0 ? 'knochen' : null),
  erhalten: (e) => (e.was === 'karte' ? 'karteAufnehmen' : e.was),
  entfernt: () => 'schrott',
  ausgebaut: () => 'ausbauen',
  laufEnde: (e) => (e.sieg ? 'sieg' : 'niederlage'),
}

export function klangZu(e: Ereignis, lage: Lage): Klang | null {
  return (KLAENGE[e.art] as (e: Ereignis, lage: Lage) => Klang | null)(e, lage)
}

/** Stärke für `spiele`: beim Schwung die Höhe, bei der Pirouette der entladene Schwung */
export function staerkeZu(e: Ereignis): number | undefined {
  if (e.art === 'schwung') return e.jetzt
  if (e.art === 'entladen') return e.schwung
  return undefined
}
