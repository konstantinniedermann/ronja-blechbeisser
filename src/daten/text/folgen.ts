// Folgen am Weg in Worten.
import type { Folge, Moeglichkeit, Seltenheit, Textzeile } from '../../sim/typen.ts'
import { gruppe, karte as karteDef, leckerli, maschine, relikt } from '../index.ts'
import { mitBegriffen } from './fachwoerter.ts'
import { steigt } from './haken.ts'
import { fest, gross, karten, marke, mehrzahl, reihe, stueck, zahlwort } from './zahlen.ts'

const SELTENHEIT: Record<Seltenheit, string> = {
  start: 'einfache ',
  klein: 'kleine ',
  mittel: 'mittlere ',
  selten: 'seltene ',
}
const STUFE = { start: '', klein: 'kleines ', mittel: 'mittleres ', selten: 'seltenes ', boss: 'grosses ' }
const TAT = {
  entfernen: 'entfernen',
  ausbauen: 'ausbauen',
  verwandeln: 'verwandeln',
  verdoppeln: 'verdoppeln',
}
const zurueckOderNicht = (n: number, was: string) =>
  `${marke(fest(Math.abs(n)))}${was} ${n < 0 ? 'verlieren' : 'zurück'}`

function folgensatz(f: Folge): string {
  switch (f.t) {
    case 'kraft':
      return zurueckOderNicht(f.n, ' Kraft')
    case 'kraftAnteil':
      return zurueckOderNicht(f.prozent, ' % Kraft')
    case 'maxKraft':
      return `volle Kraft ${steigt(f.n)} um ${marke(fest(Math.abs(f.n)))}`
    case 'knochen':
      return `${marke(fest(Math.abs(f.n)))} Knochen${f.n < 0 ? ' bezahlen' : ''}`
    case 'karte': {
      const d = karteDef(f.id)
      const art = d.art === 'fluch' ? 'Fluch' : d.art === 'schrott' ? 'Schrott' : 'Karte'
      return `${art} «${d.name}»${f.plus ? ' (ausgebaut)' : ''}`
    }
    case 'zufallskarte': {
      const n = fest(f.anzahl)
      const wie = f.selten ? `zufällige ${SELTENHEIT[f.selten]}` : 'zufällige '
      return `${marke(n)} ${wie}${mehrzahl(f.anzahl, 'Karte', 'Karten')}${f.plus ? ' (ausgebaut)' : ''}`
    }
    case 'relikt':
      if (f.id) return `Relikt «${relikt(f.id).name}»`
      return `${marke(fest(1))} ${f.stufe && f.stufe !== 'ereignis' ? STUFE[f.stufe] : ''}Relikt`
    case 'leckerli':
      return f.id ? `Leckerli «${leckerli(f.id).name}»` : `${marke(fest(1))} Leckerli`
    case 'deck':
      return `${karten(fest(f.anzahl))} ${TAT[f.tat]}`
    case 'ausbauenZufall':
      return `${zahlwort(fest(f.anzahl), 'zufällige Karte', 'zufällige Karten')} ausbauen`
    case 'kampf': {
      const { maschinen, art } = gruppe(f.gruppe)
      const ids = [...new Set(maschinen)]
      const wer = ids.map((id) => {
        const n = maschinen.filter((m) => m === id).length
        return n === 1 ? maschine(id).name : stueck(fest(n), maschine(id))
      })
      return `${art === 'normal' ? 'Kampf' : 'harter Kampf'} gegen ${reihe(wer)}`
    }
    case 'chance':
      return `${marke(fest(f.prozent))} % Chance: ${gross(folgenliste(f.dann))}. Sonst: ${gross(folgenliste(f.sonst))}`
  }
}
const folgenliste = (liste: Folge[]) => liste.map(folgensatz).join(', ')

/** Eine Folge in Worten, ohne Punkt */
export const folgetext = (f: Folge): Textzeile => mitBegriffen(gross(folgensatz(f)))
/** Alle Folgen einer Möglichkeit als ein Satz */
export const moeglichkeitstext = (m: Moeglichkeit): Textzeile =>
  mitBegriffen(`${gross(folgenliste(m.folgen))}.`)
