// Zeigt einen einzelnen Kampf: index.html?m={"gegner":["toaster"],"hand":["schnapper"]}. Nach dem Neuladen geht er
// weiter, wo er war. Browsertests lesen und steuern ihn über `window.muster`.
import '../../src/ui/stil/grund.css'
import '../../src/ui/stil/karte.css'
import { absichten } from '../../src/sim/kampf.ts'
import { tu } from '../../src/sim/lauf.ts'
import type { Befehl, Ereignis, Lauf } from '../../src/sim/typen.ts'
import { zeigeKampf } from '../../src/ui/kampf/ablauf.ts'
import { baueLauf, tragGruppeEin, type Muster } from './lauf.ts'

export interface Musterfenster {
  lauf: Lauf
  /** Befehle, die etwas bewirkt haben */
  befehle: Befehl[]
  /** Befehle, die die Simulation abgelehnt hat */
  abgelehnt: Befehl[]
  ereignisse: Ereignis[]
  beendet: number
  hinweiseErledigt: number
  /** Erklärte Neuigkeiten; `tippsAn` schaltet sie samt Einführung ab. */
  tipps: string[]
  tippsAn: boolean
  /** Dasselbe Objekt wie im Kampf: Änderungen gelten mitten drin. */
  einstellungen: { schnell: boolean; wenigerBewegung: 'system' | 'an' | 'aus' }
  schliesse(): void
  /** Ein anderer Kampf auf derselben Seite, ohne sie neu zu laden */
  zeige(m: Muster): void
  /** Schaden je Maschine laut Simulation */
  absichten(): [number, number | null][]
}
declare global {
  interface Window {
    muster: Musterfenster
  }
}

const SCHLUESSEL = 'ronja-blechbeisser:muster'
let m = JSON.parse(new URLSearchParams(location.search).get('m') ?? '{}') as Muster
tragGruppeEin(m)
const alt = sessionStorage.getItem(SCHLUESSEL)
const muster: Musterfenster = {
  lauf: alt ? (JSON.parse(alt) as Lauf) : baueLauf(m),
  befehle: [],
  abgelehnt: [],
  ereignisse: [],
  beendet: 0,
  hinweiseErledigt: 0,
  tipps: [],
  tippsAn: true,
  einstellungen: { schnell: m.schnell ?? false, wenigerBewegung: m.wenigerBewegung ?? 'system' },
  schliesse: () => schirm.schliesse(),
  zeige(neu) {
    schirm.schliesse()
    m = neu
    tragGruppeEin(m)
    Object.assign(muster, { lauf: baueLauf(m), befehle: [], abgelehnt: [], ereignisse: [], beendet: 0 })
    muster.einstellungen.schnell = m.schnell ?? false
    muster.einstellungen.wenigerBewegung = m.wenigerBewegung ?? 'system'
    sessionStorage.removeItem(SCHLUESSEL)
    schirm = baue()
  },
  absichten: () => [...absichten(muster.lauf)].map(([nr, a]) => [nr, a && a.schaden]),
}
window.muster = muster

const baue = () =>
  zeigeKampf(document.getElementById('app')!, {
    lauf: muster.lauf,
    fuehreAus(befehl) {
      const r = tu(muster.lauf, befehl)
      if (r.lauf === muster.lauf) muster.abgelehnt.push(befehl)
      else {
        muster.befehle.push(befehl)
        muster.ereignisse.push(...r.ereignisse)
        muster.lauf = r.lauf
        sessionStorage.setItem(SCHLUESSEL, JSON.stringify(r.lauf))
      }
      return r
    },
    einstellungen: muster.einstellungen,
    ...(m.hinweise ? { hinweise: { erledigt: () => muster.hinweiseErledigt++ } } : {}),
    ...(m.tipps
      ? {
          tipps: {
            an: () => muster.tippsAn,
            offen: (id) => (m.tipps === true || m.tipps!.includes(id)) && !muster.tipps.includes(id),
            gesehen: (id) => void muster.tipps.push(id),
            aus: () => (muster.tippsAn = false),
          },
        }
      : {}),
    menue: () => {},
    beendet: () => {
      muster.beendet++
      document.body.dataset.beendet = String(muster.beendet)
    },
  })
let schirm = baue()
