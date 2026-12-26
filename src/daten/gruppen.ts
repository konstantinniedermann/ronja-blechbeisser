// Wer zusammen auftritt. Leichte Gruppen kommen nur in den ersten drei Kämpfen eines Akts.
// Das Laufband steht immer rechts: Sein Tempo gilt dann erst ab der nächsten Runde, und man kann darauf antworten.
import type { GruppeDef } from '../sim/typen.ts'
import { GEBIETLISTE } from './gebiete.ts'
import { VERSTAERKT } from './maschinen/bau.ts'

/** Startstellen im Muster: Gleiche Maschinen handeln versetzt statt im Gleichschritt. */
const versetzt = (...versatz: number[]): Partial<GruppeDef> => ({ versatz })

const gebiet = (ort: string) => {
  const d = GEBIETLISTE.find((g) => g.id === ort)
  if (!d) throw new Error(`Gebiet «${ort}» gibt es nicht`)
  const { akt, bilder } = d
  // Die Gruppen der gewohnten Orte tragen kein Gebiet: So kennt sie auch ein Lauf aus Etappe 1.
  const hier = d.haken ? { gebiet: ort } : {}
  const mache =
    (art: GruppeDef['art'], mehr: Partial<GruppeDef>) =>
    (id: string, maschinen: string[], staerke?: number, extra?: Partial<GruppeDef>): GruppeDef => ({
      id,
      akt,
      art,
      maschinen,
      ...hier,
      ...mehr,
      ...(staerke ? { staerke } : {}),
      ...extra,
    })
  return {
    leicht: mache('normal', { leicht: true, ort: bilder.kampf }),
    normal: mache('normal', { ort: bilder.kampf }),
    hart: mache('hart', { ort: bilder.kampf }),
    boss: mache('boss', { ort: bilder.boss }),
  }
}
/** Bekannte Maschinen aus Akt 1 sind im Dorf kräftiger, in den ersten Kämpfen und neben dem Backofen nur wenig. */
const IM_DORF = 1.3
const AM_DORFRAND = 1.1
/** Grosse Maschinen aus dem Dorf brauchen im Werk weniger Zuschlag. */
const SCHWER = 1.35
const eins = gebiet('garten')
const zwei = gebiet('dorf')
const drei = gebiet('werk')
const wald = gebiet('wald')
const bach = gebiet('bach')
const pass = gebiet('pass')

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
  zwei.hart('hartHerdplatte', ['mikrowelle', 'geschirrspueler'], AM_DORFRAND),
  zwei.hart('hartRasen', ['maehroboter', 'boiler']),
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

  wald.leicht('einHolzspalter', ['holzspalter']),
  wald.leicht('laubMitToaster', ['toaster', 'laubblaeser']),
  wald.leicht('zweiLaubblaeser', ['laubblaeser', 'laubblaeser'], 0.75, versetzt(0, 1)),
  wald.normal('holzUndLaub', ['holzspalter', 'laubblaeser']),
  wald.normal('spalterMitToastern', ['toaster', 'toaster', 'holzspalter']),
  wald.normal('laubMitDrohne', ['laubblaeser', 'drohne']),
  wald.normal('waldwaesche', ['waschmaschine', 'laubblaeser']),
  wald.normal('dreiImLaub', ['toaster', 'toaster', 'laubblaeser']),
  wald.normal('unterholz', ['tumbler', 'holzspalter'], 0.9),
  wald.hart('hartHolzplatz', ['holzspalter', 'holzspalter'], undefined, versetzt(0, 1)),
  wald.hart('hartLichtung', ['maehroboter', 'toaster'], 0.9),
  wald.hart('hartGeblaese', ['laubblaeser', 'laubblaeser', 'drohne'], undefined, versetzt(0, 1, 0)),
  wald.boss('bossHaecksler', ['haecksler']),

  bach.leicht('einHochdruck', ['hochdruckreiniger']),
  bach.leicht('siederMitToastern', ['toaster', 'toaster', 'tauchsieder'], 1.1),
  bach.leicht('siederMitDrohne', ['tauchsieder', 'drohne'], 1.1),
  bach.normal('waschplatz', ['hochdruckreiniger', 'tauchsieder']),
  bach.normal('zweiSieder', ['tauchsieder', 'tauchsieder'], undefined, versetzt(0, 1)),
  bach.normal('bachwaesche', ['waschmaschine', 'tauchsieder'], 1.3),
  bach.normal('abwasser', ['geschirrspueler', 'tauchsieder']),
  bach.normal('hochdruckMitToastern', ['toaster', 'toaster', 'hochdruckreiniger'], 1.1),
  bach.normal('treibholz', ['holzspalter', 'laubblaeser', 'drohne'], 1.2),
  bach.hart('hartKesselwagen', ['hochdruckreiniger', 'boiler']),
  bach.hart('hartEisbach', ['kuehlschrank', 'drohne'], 0.7),
  bach.hart('hartSiedepunkt', ['tauchsieder', 'tauchsieder', 'tauchsieder'], undefined, versetzt(0, 1, 2)),
  bach.boss('bossPumpe', ['pumpe']),

  pass.leicht('schneeMitToaster', ['schneekanone', 'toaster'], VERSTAERKT),
  pass.leicht('windeMitDrohne', ['drohne', 'seilwinde'], VERSTAERKT),
  pass.leicht('schneeUndLaub', ['laubblaeser', 'schneekanone'], VERSTAERKT),
  pass.normal('bergstation', ['schneekanone', 'seilwinde'], VERSTAERKT),
  pass.normal('lastenzug', ['presse', 'seilwinde'], VERSTAERKT),
  pass.normal('luftpost', ['drohne', 'drohne', 'seilwinde'], VERSTAERKT, versetzt(0, 1, 0)),
  pass.normal('dauerschnee', ['schneekanone', 'schneekanone'], VERSTAERKT, versetzt(0, 1)),
  pass.normal('holzfaeller', ['holzspalter', 'holzspalter', 'laubblaeser'], VERSTAERKT, versetzt(0, 1, 0)),
  pass.normal('schmelzwasser', ['hochdruckreiniger', 'tauchsieder'], SCHWER),
  pass.hart('hartSteinschlag', ['holzspalter', 'presse'], VERSTAERKT),
  pass.hart('hartWintersturm', ['maehroboter', 'schneekanone'], VERSTAERKT),
  pass.hart('hartGipfel', ['kuehlschrank', 'seilwinde'], SCHWER),
  // Die Ramme beginnt mit Nachdrücken: So fällt Rammen auf die Runde, in der das Markiert des Spähers schon weg ist.
  pass.boss('bossVorhut', ['vorhutSpaeher', 'vorhutRamme', 'vorhutNachschub'], undefined, {
    name: 'Vorhut des Werks',
    ...versetzt(0, 2, 0),
  }),
]
