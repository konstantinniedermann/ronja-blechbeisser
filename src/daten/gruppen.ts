// Wer zusammen auftritt. Wie schwer eine Gruppe ist, misst tools/schwierigkeit.mjs; danach entscheidet sich, in welcher
// Reihe sie vorkommt. Die Stärke (Zahl nach den Maschinen) ist so gesetzt, dass sie ohne Attribute ungefähr in die Mitte
// ihres Akts passt. Nach jeder Änderung hier: make schwierigkeit.
// Das Laufband steht immer rechts: Sein Tempo gilt dann erst ab der nächsten Runde, und man kann darauf antworten.
import type { GruppeDef } from '../sim/typen.ts'
import { GEBIETLISTE } from './gebiete.ts'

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
    normal: mache('normal', { ort: bilder.kampf }),
    hart: mache('hart', { ort: bilder.kampf }),
    boss: mache('boss', { ort: bilder.boss }),
  }
}
const eins = gebiet('garten')
const zwei = gebiet('dorf')
const drei = gebiet('werk')
const wald = gebiet('wald')
const bach = gebiet('bach')
const pass = gebiet('pass')

export const GRUPPENLISTE: readonly GruppeDef[] = [
  eins.normal('zweiToaster', ['toaster', 'toaster']),
  eins.normal('eineWaschmaschine', ['waschmaschine']),
  eins.normal('drohneMitToaster', ['toaster', 'drohne']),
  eins.normal('einTumbler', ['tumbler']),
  eins.normal('dreiToaster', ['toaster', 'toaster', 'toaster']),
  eins.normal('vierToaster', ['toaster', 'toaster', 'toaster', 'toaster'], 0.9),
  eins.normal('zweiDrohnen', ['drohne', 'drohne'], undefined, versetzt(0, 1)),
  eins.normal('waescheMitToast', ['waschmaschine', 'toaster']),
  eins.normal('tumblerMitDrohne', ['tumbler', 'drohne']),
  eins.normal('fruehstueck', ['toaster', 'toaster', 'drohne']),
  eins.normal('tumblerMitToaster', ['tumbler', 'toaster']),
  eins.normal('mikrowelleMitToastern', ['mikrowelle', 'toaster', 'toaster'], 0.75),
  eins.hart('hartMaehroboter', ['maehroboter']),
  eins.hart('hartMikrowelle', ['mikrowelle'], 1.45),
  eins.hart('hartWaschtag', ['waschmaschine', 'tumbler'], 0.85),
  eins.boss('bossSchnitter', ['schnitter']),

  zwei.normal('einGeschirrspueler', ['geschirrspueler'], 0.95),
  zwei.normal('boilerMitToaster', ['boiler', 'toaster'], 0.8),
  zwei.normal('einBackofen', ['backofen'], 0.85),
  zwei.normal('drohnenMitToaster', ['toaster', 'drohne', 'drohne'], undefined, versetzt(0, 0, 1)),
  zwei.normal('abwasch', ['geschirrspueler', 'toaster', 'toaster'], 0.85),
  zwei.normal('zweiBoiler', ['boiler', 'boiler'], 0.45, versetzt(0, 1)),
  zwei.normal('backstube', ['toaster', 'toaster', 'backofen'], 0.8),
  zwei.normal('drohnenMitMikrowelle', ['mikrowelle', 'drohne', 'drohne'], 0.85, versetzt(0, 0, 1)),
  zwei.normal('waschkueche', ['waschmaschine', 'geschirrspueler'], 0.85),
  zwei.normal('kueche', ['backofen', 'drohne'], 0.7),
  zwei.normal('trockenraum', ['tumbler', 'boiler'], 0.85),
  zwei.normal('kesselMitMikrowelle', ['boiler', 'mikrowelle'], 0.85),
  zwei.hart('hartKuehlschrank', ['kuehlschrank'], 0.9),
  zwei.hart('hartHerdplatte', ['mikrowelle', 'geschirrspueler']),
  zwei.hart('hartRasen', ['maehroboter', 'boiler'], 0.75),
  zwei.boss('bossKehrmaschine', ['kehrmaschine'], 1.15),

  drei.normal('presseMitToaster', ['presse', 'toaster'], 1.3),
  drei.normal('heisseToaster', ['toaster', 'toaster', 'toaster'], 2),
  drei.normal('schwereWaesche', ['waschmaschine', 'drohne'], 1.5),
  drei.normal('schnelleToaster', ['toaster', 'toaster', 'laufband'], 1.75),
  drei.normal('presswerk', ['presse', 'laufband'], 1.2),
  drei.normal('luftraum', ['drohne', 'drohne', 'drohne', 'laufband'], 1.15, versetzt(0, 1, 2, 0)),
  drei.normal('schwereKueche', ['geschirrspueler', 'backofen'], 0.8),
  drei.normal('kesselhaus', ['boiler', 'presse'], 0.9),
  drei.normal('schleudergang', ['tumbler', 'tumbler', 'laufband'], 1.05, versetzt(0, 2, 0)),
  drei.normal('schwereDrohnen', ['mikrowelle', 'drohne', 'drohne'], 1.35, versetzt(0, 0, 1)),
  drei.normal('schwererDampf', ['boiler', 'tumbler'], 1.2),
  drei.normal('toastAmLaufband', ['mikrowelle', 'toaster', 'laufband'], 1.6),
  drei.hart('hartDoppelschicht', ['schichtofen', 'schichtboiler'], 0.85),
  drei.hart('hartKuehlhaus', ['kuehlschrank'], 1.45),
  drei.hart('hartNachtmahd', ['maehroboter', 'mikrowelle'], 1.5),
  drei.boss('bossWerk', ['werk']),

  wald.normal('einHolzspalter', ['holzspalter']),
  wald.normal('laubMitToaster', ['toaster', 'laubblaeser']),
  wald.normal('zweiLaubblaeser', ['laubblaeser', 'laubblaeser'], 0.8, versetzt(0, 1)),
  wald.normal('holzUndLaub', ['holzspalter', 'laubblaeser']),
  wald.normal('spalterMitToastern', ['toaster', 'toaster', 'holzspalter']),
  wald.normal('laubMitDrohne', ['laubblaeser', 'drohne']),
  wald.normal('waldwaesche', ['waschmaschine', 'laubblaeser'], 0.8),
  wald.normal('dreiImLaub', ['toaster', 'toaster', 'laubblaeser']),
  wald.normal('unterholz', ['tumbler', 'holzspalter'], 0.8),
  wald.normal('spalterMitMikrowelle', ['holzspalter', 'mikrowelle'], 0.7),
  wald.hart('hartHolzplatz', ['holzspalter', 'holzspalter'], 0.8, versetzt(0, 1)),
  wald.hart('hartLichtung', ['maehroboter', 'toaster'], 0.8),
  wald.hart('hartGeblaese', ['laubblaeser', 'laubblaeser', 'drohne'], 0.75, versetzt(0, 1, 0)),
  wald.boss('bossHaecksler', ['haecksler'], 1.15),

  bach.normal('einHochdruck', ['hochdruckreiniger'], 0.7),
  bach.normal('siederMitToastern', ['toaster', 'toaster', 'tauchsieder'], 0.55),
  bach.normal('siederMitDrohne', ['tauchsieder', 'drohne'], 0.65),
  bach.normal('waschplatz', ['hochdruckreiniger', 'tauchsieder'], 0.57),
  bach.normal('zweiSieder', ['tauchsieder', 'tauchsieder'], 0.6, versetzt(0, 1)),
  bach.normal('bachwaesche', ['waschmaschine', 'tauchsieder'], 0.8),
  bach.normal('abwasser', ['geschirrspueler', 'tauchsieder'], 0.6),
  bach.normal('hochdruckMitToastern', ['toaster', 'toaster', 'hochdruckreiniger'], 0.78),
  bach.normal('treibholz', ['holzspalter', 'laubblaeser', 'drohne'], 0.83),
  bach.normal('waescheAnDerWinde', ['waschmaschine', 'seilwinde'], 1.05),
  bach.hart('hartKesselwagen', ['hochdruckreiniger', 'boiler'], 0.6),
  bach.hart('hartEisbach', ['kuehlschrank', 'drohne'], 0.6),
  bach.hart('hartSiedepunkt', ['tauchsieder', 'tauchsieder', 'tauchsieder'], 0.6, versetzt(0, 1, 2)),
  bach.boss('bossPumpe', ['pumpe']),

  pass.normal('schneeMitToaster', ['schneekanone', 'toaster'], 1.2),
  pass.normal('windeMitDrohne', ['drohne', 'seilwinde'], 1.3),
  pass.normal('schneeUndLaub', ['laubblaeser', 'schneekanone'], 1.05),
  pass.normal('bergstation', ['schneekanone', 'seilwinde']),
  pass.normal('lastenzug', ['presse', 'seilwinde'], 1.2),
  pass.normal('luftpost', ['drohne', 'drohne', 'seilwinde'], 1.3, versetzt(0, 1, 0)),
  pass.normal('dauerschnee', ['schneekanone', 'schneekanone'], 0.7, versetzt(0, 1)),
  pass.normal('holzfaeller', ['holzspalter', 'holzspalter', 'laubblaeser'], 1.05, versetzt(0, 1, 0)),
  pass.normal('schmelzwasser', ['hochdruckreiniger', 'tauchsieder'], 0.8),
  pass.normal('schneeAmLaufband', ['schneekanone', 'laufband'], 1.05),
  pass.hart('hartSteinschlag', ['holzspalter', 'presse'], 1.5),
  pass.hart('hartWintersturm', ['maehroboter', 'schneekanone']),
  pass.hart('hartGipfel', ['kuehlschrank', 'seilwinde'], 0.9),
  // Die Ramme beginnt mit Nachdrücken: So fällt Rammen auf die Runde, in der das Markiert des Spähers schon weg ist.
  pass.boss('bossVorhut', ['vorhutSpaeher', 'vorhutRamme', 'vorhutNachschub'], undefined, {
    name: 'Vorhut des Werks',
    ...versetzt(0, 2, 0),
  }),
]
