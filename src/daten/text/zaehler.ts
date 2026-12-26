// Zähler und Bedingungen in Worten.
import type { Bedingung, Zaehler, Zahl, Zustand } from '../../sim/typen.ts'
import { zustand } from '../index.ts'
import { mehrzahl } from './zahlen.ts'

type Formen = [eins: string, viele: string, ab?: string]
/** `ab`: wenn der dritte Fall Mehrzahl anders lautet, «Ab 2 Bällen» */
const ZAEHLER: Record<Exclude<Zaehler, 'beiDir' | 'amZiel' | 'maschinenMit'>, Formen> = {
  schwung: ['Schwung', 'Schwung'],
  schutz: ['Schutz', 'Schutz'],
  gespielt: ['gespielte Karte', 'gespielte Karten', 'gespielten Karten'],
  verbraucht: ['verbrauchte Karte', 'verbrauchte Karten', 'verbrauchten Karten'],
  hand: ['Handkarte', 'Handkarten'],
  fehlendeKraft: ['fehlende Kraft', 'fehlende Kraft', 'fehlender Kraft'],
  stapel: ['Stapel', 'Stapel'],
  oelfleck: ['Ölfleck', 'Ölflecke', 'Ölflecken'],
  wucht: ['Wucht', 'Wucht'],
  baelle: ['liegender Ball', 'liegende Bälle', 'Bällen'],
  echos: ['wartendes Echo', 'wartende Echos', 'Echos'],
  gruben: ['vergrabene Karte', 'vergrabene Karten', 'vergrabenen Karten'],
  maschinen: ['Maschine', 'Maschinen'],
}
/** «Ab 1 Echo» */
const AB_EINS: Partial<Record<Zaehler, string>> = {
  gespielt: 'gespielter Karte',
  verbraucht: 'verbrauchter Karte',
  baelle: 'Ball',
  echos: 'Echo',
  gruben: 'vergrabener Karte',
}
const EIGENSCHAFT: Record<string, string> = { nass: 'nasse', eingefroren: 'eingefrorene' }

function formen(was: Zaehler, z: Zustand = ''): Formen {
  if (was === 'beiDir') return [zustand(z).name, zustand(z).name]
  if (was === 'amZiel') return [`${zustand(z).name} am Ziel`, `${zustand(z).name} am Ziel`]
  if (was !== 'maschinenMit') return ZAEHLER[was]
  const wie = EIGENSCHAFT[z]
  if (wie) return [`${wie} Maschine`, `${wie} Maschinen`, `${wie}n Maschinen`]
  const mit = `mit ${zustand(z).name}`
  return [`Maschine ${mit}`, `Maschinen ${mit}`]
}

export const zaehlt = (z: Zahl) => z.je !== undefined && z.je !== 'stapel'
/** «je Wucht», «je 5 Schutz» */
export function jeZaehler(z: Zahl): string {
  const [eins, viele] = formen(z.je ?? 'stapel', z.z)
  const teiler = z.teiler ?? 1
  return teiler > 1 ? `je ${teiler} ${viele}` : `je ${eins}`
}

function abText({ was, n, z }: Extract<Bedingung, { art: 'ab' }>): string {
  const [eins, viele, ab = viele] = formen(was, z)
  return `ab ${n} ${mehrzahl(n, AB_EINS[was] ?? eins, ab)}`
}
const eineMaschine = (b: Bedingung) => b.art === 'ab' && b.was === 'maschinenMit' && b.n === 1

/** Vor dem Doppelpunkt: «Ab 10 Schutz» */
export function bedingungstext(b: Bedingung): string {
  switch (b.art) {
    case 'inFahrt':
      return 'In Fahrt'
    case 'zielHat':
      return b.z === 'frost' ? 'Hat das Ziel Frost' : `Ist das Ziel ${zustand(b.z).name}`
    case 'ersteKarte':
      return 'Als erste Karte im Zug'
    case 'kraftUnter':
      return `Unter ${Math.round(b.anteil * 100)} % Kraft`
    case 'keinSchutz':
      return 'Ohne Schutz'
    case 'schutzUebrig':
      return 'Mit Schutz'
    case 'ab':
      if (eineMaschine(b)) return `Ist eine Maschine ${zustand(b.z ?? '').name}`
      return `A${abText(b).slice(1)}`
    case 'fundstueck':
      return 'Als Fundstück'
  }
}

/** Hinter dem Anlass eines Hakens: «Zugende ab 15 Schutz». undefined: Das geht hier nicht. */
export function bedingungsanhang(b: Bedingung): string | undefined {
  if (b.art === 'inFahrt') return ' in Fahrt'
  if (b.art === 'keinSchutz') return ' ohne Schutz'
  if (b.art === 'schutzUebrig') return ' mit Schutz'
  return b.art === 'ab' && !eineMaschine(b) ? ` ${abText(b)}` : undefined
}
