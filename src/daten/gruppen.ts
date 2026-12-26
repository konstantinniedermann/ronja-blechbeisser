// Wer zusammen auftritt. Leichte Gruppen kommen nur in den ersten drei Kämpfen eines Akts.
// Das Laufband steht immer rechts: Sein Tempo gilt dann erst ab der nächsten Runde, und man kann darauf antworten.
import type { GruppeDef } from '../sim/typen.ts'
import { VERSTAERKT } from './maschinen/bau.ts'

const ORTE: Record<number, [string, string]> = {
  1: ['garten', 'obst'],
  2: ['markt', 'gassen'],
  3: ['berg', 'hof'],
}
/** Startstellen im Muster: Gleiche Maschinen handeln versetzt statt im Gleichschritt. */
const versetzt = (...versatz: number[]): Partial<GruppeDef> => ({ versatz })

const akt = (nr: number) => {
  const ort = ORTE[nr] ?? ['', '']
  const mache =
    (art: GruppeDef['art'], mehr: Partial<GruppeDef>) =>
    (id: string, maschinen: string[], staerke?: number, extra?: Partial<GruppeDef>): GruppeDef => ({
      id,
      akt: nr,
      art,
      maschinen,
      ...mehr,
      ...(staerke ? { staerke } : {}),
      ...extra,
    })
  return {
    leicht: mache('normal', { leicht: true, ort: ort[0] }),
    normal: mache('normal', { ort: ort[0] }),
    hart: mache('hart', { ort: ort[0] }),
    boss: mache('boss', { ort: ort[1] }),
  }
}
/** Bekannte Maschinen aus Akt 1 sind im Dorf kräftiger, in den ersten Kämpfen und neben dem Backofen nur wenig. */
const IM_DORF = 1.25
const AM_DORFRAND = 1.1
/** Grosse Maschinen aus dem Dorf brauchen im Werk weniger Zuschlag. */
const SCHWER = 1.55
const eins = akt(1)
const zwei = akt(2)
const drei = akt(3)

export const GRUPPENLISTE: readonly GruppeDef[] = [
  eins.leicht('zweiToaster', ['toaster', 'toaster']),
  eins.leicht('eineWaschmaschine', ['waschmaschine']),
  eins.leicht('drohneMitToaster', ['toaster', 'drohne']),
  eins.leicht('einTumbler', ['tumbler']),
  eins.normal('dreiToaster', ['toaster', 'toaster', 'toaster']),
  eins.normal('vierToaster', ['toaster', 'toaster', 'toaster', 'toaster']),
  eins.normal('zweiDrohnen', ['drohne', 'drohne'], undefined, versetzt(0, 1)),
  eins.normal('waescheMitToast', ['waschmaschine', 'toaster']),
  eins.normal('tumblerMitDrohne', ['tumbler', 'drohne']),
  eins.normal('fruehstueck', ['toaster', 'toaster', 'drohne']),
  eins.normal('tumblerMitToaster', ['tumbler', 'toaster']),
  eins.hart('hartMaehroboter', ['maehroboter']),
  eins.hart('hartMikrowelle', ['mikrowelle']),
  eins.hart('hartWaschtag', ['waschmaschine', 'tumbler']),
  eins.boss('bossSchnitter', ['schnitter']),

  zwei.leicht('einGeschirrspueler', ['geschirrspueler']),
  zwei.leicht('boilerMitToaster', ['boiler', 'toaster'], AM_DORFRAND),
  zwei.leicht('einBackofen', ['backofen']),
  zwei.leicht('drohnenMitToaster', ['toaster', 'drohne', 'drohne'], AM_DORFRAND, versetzt(0, 0, 1)),
  zwei.normal('abwasch', ['geschirrspueler', 'toaster', 'toaster'], IM_DORF),
  zwei.normal('zweiBoiler', ['boiler', 'boiler'], undefined, versetzt(0, 1)),
  zwei.normal('backstube', ['toaster', 'toaster', 'backofen'], AM_DORFRAND),
  zwei.normal('drohnenMitMikrowelle', ['mikrowelle', 'drohne', 'drohne'], IM_DORF, versetzt(0, 0, 1)),
  zwei.normal('waschkueche', ['waschmaschine', 'geschirrspueler'], IM_DORF),
  zwei.normal('kueche', ['backofen', 'drohne'], AM_DORFRAND),
  zwei.normal('trockenraum', ['tumbler', 'boiler'], IM_DORF),
  zwei.hart('hartKuehlschrank', ['kuehlschrank']),
  zwei.hart('hartHerdplatte', ['mikrowelle', 'geschirrspueler'], IM_DORF),
  zwei.hart('hartRasen', ['maehroboter', 'boiler'], 1.15),
  zwei.boss('bossKehrmaschine', ['kehrmaschine']),

  drei.leicht('presseMitToaster', ['presse', 'toaster'], VERSTAERKT),
  drei.leicht('heisseToaster', ['toaster', 'toaster', 'toaster'], VERSTAERKT),
  drei.leicht('schwereWaesche', ['waschmaschine', 'drohne'], VERSTAERKT),
  drei.leicht('schnelleToaster', ['toaster', 'toaster', 'laufband'], VERSTAERKT),
  drei.normal('presswerk', ['presse', 'laufband'], VERSTAERKT),
  drei.normal('luftraum', ['drohne', 'drohne', 'drohne', 'laufband'], VERSTAERKT, versetzt(0, 1, 2, 0)),
  drei.normal('schwereKueche', ['geschirrspueler', 'backofen'], SCHWER),
  drei.normal('kesselhaus', ['boiler', 'presse'], VERSTAERKT),
  drei.normal('schleudergang', ['tumbler', 'tumbler', 'laufband'], VERSTAERKT, versetzt(0, 2, 0)),
  drei.normal('schwereDrohnen', ['mikrowelle', 'drohne', 'drohne'], VERSTAERKT, versetzt(0, 0, 1)),
  drei.normal('schwererDampf', ['boiler', 'tumbler'], VERSTAERKT),
  drei.hart('hartDoppelschicht', ['schichtofen', 'schichtboiler']),
  drei.hart('hartKuehlhaus', ['kuehlschrank'], SCHWER),
  drei.hart('hartNachtmahd', ['maehroboter', 'mikrowelle'], VERSTAERKT),
  drei.boss('bossWerk', ['werk']),
]
