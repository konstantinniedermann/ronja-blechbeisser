// Wer zusammen auftritt. Leichte Gruppen kommen nur in den ersten drei Kämpfen eines Akts.
// Das Laufband steht immer rechts: Sein Tempo gilt dann erst ab der nächsten Runde, und man kann darauf antworten.
import type { GruppeDef } from '../sim/typen.ts'

const ORTE: Record<number, [string, string]> = {
  1: ['garten', 'obst'],
  2: ['markt', 'gassen'],
  3: ['berg', 'hof'],
}
/** Kraft der verstärkten Fassungen in Akt 3 */
const VERSTAERKT = 1.6

const akt = (nr: number) => {
  const ort = ORTE[nr] ?? ['', '']
  const mache =
    (art: GruppeDef['art'], mehr: Partial<GruppeDef>) =>
    (id: string, maschinen: string[], staerke?: number): GruppeDef => ({
      id,
      akt: nr,
      art,
      maschinen,
      ...mehr,
      ...(staerke ? { staerke } : {}),
    })
  return {
    leicht: mache('normal', { leicht: true, ort: ort[0] }),
    normal: mache('normal', { ort: ort[0] }),
    hart: mache('hart', { ort: ort[0] }),
    boss: mache('boss', { ort: ort[1] }),
  }
}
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
  eins.normal('zweiDrohnen', ['drohne', 'drohne']),
  eins.normal('waescheMitToast', ['waschmaschine', 'toaster']),
  eins.normal('tumblerMitDrohne', ['tumbler', 'drohne']),
  eins.normal('fruehstueck', ['toaster', 'toaster', 'drohne']),
  eins.normal('tumblerMitToaster', ['tumbler', 'toaster']),
  eins.hart('hartMaehroboter', ['maehroboter']),
  eins.hart('hartMikrowelle', ['mikrowelle']),
  eins.hart('hartWaschtag', ['waschmaschine', 'tumbler']),
  eins.boss('bossSchnitter', ['schnitter']),

  zwei.leicht('einGeschirrspueler', ['geschirrspueler']),
  zwei.leicht('boilerMitToaster', ['boiler', 'toaster']),
  zwei.leicht('einBackofen', ['backofen']),
  zwei.leicht('drohnenMitToaster', ['toaster', 'drohne', 'drohne']),
  zwei.normal('abwasch', ['geschirrspueler', 'toaster', 'toaster']),
  zwei.normal('zweiBoiler', ['boiler', 'boiler']),
  zwei.normal('backstube', ['toaster', 'toaster', 'backofen']),
  zwei.normal('drohnenMitMikrowelle', ['mikrowelle', 'drohne', 'drohne']),
  zwei.normal('waschkueche', ['waschmaschine', 'geschirrspueler']),
  zwei.normal('kueche', ['backofen', 'drohne']),
  zwei.normal('trockenraum', ['tumbler', 'boiler']),
  zwei.hart('hartKuehlschrank', ['kuehlschrank']),
  zwei.hart('hartHerdplatte', ['mikrowelle', 'geschirrspueler']),
  zwei.hart('hartRasen', ['maehroboter', 'boiler']),
  zwei.boss('bossKehrmaschine', ['kehrmaschine']),

  drei.leicht('presseMitToaster', ['presse', 'toaster']),
  drei.leicht('heisseToaster', ['toaster', 'toaster', 'toaster'], VERSTAERKT),
  drei.leicht('schwereWaesche', ['waschmaschine', 'drohne'], VERSTAERKT),
  drei.leicht('schnelleToaster', ['toaster', 'toaster', 'laufband']),
  drei.normal('presswerk', ['presse', 'laufband']),
  drei.normal('luftraum', ['drohne', 'drohne', 'drohne', 'laufband']),
  drei.normal('schwereKueche', ['geschirrspueler', 'backofen'], VERSTAERKT),
  drei.normal('kesselhaus', ['boiler', 'presse']),
  drei.normal('schleudergang', ['tumbler', 'tumbler', 'laufband']),
  drei.normal('schwereDrohnen', ['mikrowelle', 'drohne', 'drohne'], VERSTAERKT),
  drei.normal('schwererDampf', ['boiler', 'tumbler'], VERSTAERKT),
  drei.hart('hartDoppelschicht', ['schichtofen', 'schichtboiler']),
  drei.hart('hartKuehlhaus', ['kuehlschrank'], VERSTAERKT),
  drei.hart('hartNachtmahd', ['maehroboter', 'mikrowelle'], VERSTAERKT),
  drei.boss('bossWerk', ['werk']),
]
