// Ava: Echos (docs/spec-hunde.md §6)
import { describe, expect, it } from 'vitest'
import { ab, hallen, schaden, z, ziehen } from '../../../src/daten/bausteine.ts'
import { karte, maschine, probe } from './hilfe.ts'
import './proben.ts'

const ava = (o: Parameters<typeof probe>[0] = {}) => probe({ held: 'ava', ...o })

describe('Hallen zu Beginn des Zugs', () => {
  it('mit halber Kraft, aufgerundet, nach dem Ziehen; danach ist das Echo weg', () => {
    const p = ava({ hand: ['ruf5'] }).spiele('ruf5')
    expect([p.echos(), p.ids('ablage'), p.verlust()]).toEqual([['ruf5'], ['ruf5'], [5]])
    p.zugEnde()
    expect([p.echos(), p.verlust()]).toEqual([[], [8]])
    const arten = p.arten()
    expect(arten.lastIndexOf('gezogen')).toBeLessThan(arten.indexOf('echoHallt'))
  })

  it('der älteste zuerst, nach allen Haken; Schutz gilt für den ganzen Zug', () => {
    const p = ava({ hand: ['schutz5', 'ruf5'], relikte: ['trinknapf', 'muschelP'] })
    p.spiele('schutz5').spiele('ruf5').zugEnde()
    expect(p.finde('echoHallt').map((e) => e.id)).toEqual(['schutz5', 'ruf5'])
    expect(p.k.schutz).toBe(3 + 3)
  })

  it('je Treffer gerundet, vor Biss, Matt und Markiert, die im Augenblick gelten', () => {
    const p = ava({ hand: ['dreimal'] }).spiele('dreimal')
    p.g0.kraft = 100
    p.k.zustaende.biss = 1
    p.zugEnde()
    expect(p.verlust()).toEqual([9])
  })

  it('Karten, Puste, Folgen für den nächsten Zug und «sofort» fallen weg', () => {
    const p = ava({
      kraft: 50,
      gegner: ['puppe', 'puppe'],
      hand: ['allerlei'],
      zug: [...Array<string>(9).fill('ducken')],
    })
    p.spiele('allerlei')
    p.k.zustaende = {}
    for (const g of p.g) g.zustaende = {}
    p.zugEnde()
    expect([p.k.hand.length, p.k.puste, p.k.zustaende, p.l.kraft]).toEqual([5, 3, {}, 53 + 2])
    expect(p.g.map((g) => g.zustaende)).toEqual([{ matt: 1 }, { matt: 1 }])
  })

  it('reisst Schutz weg', () => {
    maschine('panzerer', 100, { panzern: [{ t: 'schutz', n: 9, ziel: 'selbst' }] })
    const p = ava({ gegner: ['panzerer'], hand: ['reissen'] })
      .spiele('reissen')
      .zugEnde()
    expect([p.g0.schutz, p.verlust()]).toEqual([0, [3]])
  })

  it('Bedingungen gelten im Augenblick des Hallens', () => {
    const p = ava({ hand: ['bedingt'], zug: [] }).spiele('bedingt')
    expect(p.verlust()).toEqual([0])
    p.g0.zustaende.markiert = 5
    p.zugEnde()
    // 10 × 0.5 × 1.5, ohne Karte
    expect([p.verlust(), p.k.puste]).toEqual([[7], 3])
  })

  it('trifft auch später gerufene Maschinen', () => {
    maschine('rufer', 100, { ruf: [{ t: 'ruf', maschine: 'puppe', anzahl: 1 }] })
    const p = ava({ gegner: ['rufer'], hand: ['alleRufen'] })
      .spiele('alleRufen')
      .zugEnde()
    expect(p.verlust()).toEqual([6, 2])
  })

  it('auch Verbrauchte hallen', () => {
    const p = ava({ hand: ['wegEcho'] }).spiele('wegEcho')
    expect([p.ids('verbraucht'), p.zugEnde().verlust()]).toEqual([['wegEcho'], [8]])
  })

  it('ist keine gespielte Karte und hallt nicht nochmals', () => {
    const p = ava({ hand: ['ruf5'] })
      .spiele('ruf5')
      .zugEnde()
    expect([p.k.gespieltImZug, p.k.gespieltImKampf, p.l.zaehler.karten]).toEqual([0, 1, 1])
    expect(p.zugEnde().verlust()).toEqual([8])
  })

  it('fällt das Ziel aus, geht das Echo auf die erste stehende Maschine über', () => {
    const p = ava({ gegner: ['klein6', 'puppe', 'puppe'], hand: ['ruf5', 'schnapper'] })
    p.spiele('ruf5', p.g[0]).spiele('schnapper', p.g[0])
    expect(p.k.echos?.[0]?.ziel).toBe(p.g[0]?.nr)
    expect(p.zugEnde().verlust()).toEqual([6, 3, 0])
  })

  it('gewinnt ein Echo, ist der Kampf sofort zu Ende', () => {
    const p = ava({ hand: ['ruf5', 'ruf5'] })
      .spiele('ruf5')
      .spiele('ruf5')
    p.g0.kraft = 3
    p.zugEnde()
    expect([p.l.phase, p.finde('echoHallt').length]).toEqual(['lohn', 1])
  })

  it('eine offene Wahl zu Zugbeginn hält die Echos an, auch über das Neuladen', () => {
    const p = ava({ hand: ['ruf5', 'ruf5'] })
      .spiele('ruf5')
      .spiele('ruf5')
    p.l.relikte = [{ id: 'zugwahl', stand: 0 }]
    p.zugEnde()
    expect([p.k.wahl?.tat, p.echos().length, p.verlust()]).toEqual(['abwerfen', 2, [10]])
    p.waehle('ruf5')
    expect([p.echos(), p.verlust(), p.k.rest]).toEqual([[], [16], []])
  })

  it('zweimal wirken heisst ein Echo', () => {
    const p = ava({ hand: ['ruf5'], zustaende: { doppelt: 1 } }).spiele('ruf5')
    expect([p.verlust(), p.echos()]).toEqual([[10], ['ruf5']])
  })
})

describe('Sofort', () => {
  it('das Echo hallt jetzt und ist weg; das eigene findet die Karte nicht', () => {
    karte('sofortMitEcho', [schaden(z(8)), hallen()], { echo: true, kosten: 0 })
    const p = ava({ hand: ['ruf5', 'sofortMitEcho'] })
      .spiele('ruf5')
      .spiele('sofortMitEcho')
    expect([p.verlust(), p.echos()]).toEqual([[5 + 8 + 3], ['sofortMitEcho']])
  })

  it('jedes Echo ist eine eigene Karte: Tarnung zählt für jedes neu, auch hinter der Karte, die es auslöst', () => {
    karte('schlagUndAlle', [schaden(z(8)), hallen()], { kosten: 0 })
    const p = ava({ hand: ['ruf5', 'ruf5', 'schlagUndAlle', 'ruf5', 'ruf5'], zustaende: {} })
    p.spiele('ruf5').spiele('ruf5')
    p.g0.zustaende.tarnung = 2
    expect(p.spiele('schlagUndAlle').verlust()).toEqual([10 + 2 + 2 + 2])
    p.spiele('ruf5').spiele('ruf5')
    expect(p.verlust()).toEqual([20])
    expect(p.zugEnde().verlust()).toEqual([24])
  })

  it('nur das älteste, ohne Echo geschieht nichts', () => {
    const p = ava({ hand: ['jetztEins', 'schutz5', 'ruf5', 'jetztEins'] }).spiele('jetztEins')
    expect(p.finde('echoHallt')).toEqual([])
    p.spiele('schutz5').spiele('ruf5')
    const vorher = p.k.schutz
    p.spiele('jetztEins')
    expect([p.k.schutz - vorher, p.echos()]).toEqual([4, ['ruf5']])
  })

  it('zweimal: verbraucht ein Echo, hallt zweimal und zählt zweimal', () => {
    const p = ava({ kraft: 50, hand: ['ruf5', 'jetztZweimal'], relikte: ['zaehlerP'] })
    p.spiele('ruf5').spiele('jetztZweimal')
    expect([p.verlust(), p.echos(), p.l.kraft]).toEqual([[11], [], 51])
  })
})

describe('Regeln', () => {
  it('die nächste Karte hat Echo: nicht Talent, sonst jede; auch wer schon eines hat, verbraucht es', () => {
    const p = ava({ hand: ['talentP', 'schnapper', 'ruf5', 'ducken'], zustaende: { naechstesP: 2 } })
    p.spiele('talentP')
    expect([p.k.zustaende.naechstesP, p.echos()]).toEqual([2, []])
    p.spiele('schnapper').spiele('ruf5')
    expect([p.k.zustaende.naechstesP, p.echos()]).toEqual([undefined, ['schnapper', 'ruf5']])
    expect(p.spiele('ducken').echos()).toHaveLength(2)
  })

  it('Schrott bekommt kein Echo', () => {
    const p = ava({ hand: ['oelfleck'], zustaende: { naechstesP: 1 } }).spiele('oelfleck')
    expect([p.echos(), p.k.zustaende.naechstesP]).toEqual([[], 1])
  })

  it('Zuschlag nach dem Faktor, je Treffer, auf Schaden und Schutz', () => {
    const p = ava({ hand: ['dreimal', 'schutz5'], relikte: ['gabelP'] })
      .spiele('dreimal')
      .spiele('schutz5')
    p.zugEnde()
    expect([p.verlust(), p.k.schutz]).toEqual([[9 + 12], 5])
  })

  it('mit voller Kraft: je Hallen ein Stapel, auch sofort', () => {
    const p = ava({ hand: ['ruf5', 'ruf5', 'jetztAlle'], zustaende: { vollP: 1 } })
    p.spiele('ruf5').spiele('ruf5').spiele('jetztAlle')
    expect([p.verlust(), p.k.zustaende]).toEqual([[10 + 5 + 3], {}])
  })

  it('mit voller Kraft: Was nichts bewirkt, verbraucht keinen Stapel, zählt aber als Echo', () => {
    karte('stummP', [ziehen(z(1))], { echo: true, kosten: 0 })
    karte('nieP', [ab('echos', 9, [schaden(z(9))])], { echo: true, kosten: 0 })
    const p = ava({ hand: ['stummP', 'nieP', 'ruf5'], zustaende: { vollP: 1 } })
    p.spiele('stummP').spiele('nieP').spiele('ruf5').zugEnde()
    expect([p.verlust(), p.k.zustaende, p.finde('echoHallt').length]).toEqual([[10], {}, 3])
  })

  it('einen Zug länger: hallt zweimal, «sofort» verbraucht eines davon; alte Echos bleiben kurz', () => {
    const p = ava({ hand: ['ruf5', 'ruf5', 'jetztAlle'] }).spiele('ruf5')
    p.k.zustaende.dauerP = 1
    p.spiele('ruf5')
    expect(p.k.echos?.map((e) => e.zuege)).toEqual([1, 2])
    p.spiele('jetztAlle')
    expect([p.verlust(), p.k.echos?.map((e) => e.zuege)]).toEqual([[16], [1]])
    expect(p.zugEnde().verlust()).toEqual([19])
    expect(p.zugEnde().verlust()).toEqual([19])
  })

  it('Zähler und «ab»: wartende Echos im Augenblick des Spielens', () => {
    const p = ava({ kraft: 50, hand: ['ruf5', 'abZwei', 'ruf5', 'abZwei', 'jeEcho'] })
    p.spiele('ruf5').spiele('abZwei')
    expect(p.l.kraft).toBe(50)
    p.spiele('ruf5').spiele('abZwei')
    expect(p.l.kraft).toBe(51)
    p.g0.kraft = 100
    expect(p.spiele('jeEcho').verlust()).toEqual([10])
  })

  it('Haken zu Zugbeginn sehen die Echos noch warten', () => {
    const p = ava({ kraft: 50, hand: ['ruf5', 'ruf5'], zustaende: { buehneP: 1 } })
    expect(p.spiele('ruf5').spiele('ruf5').zugEnde().l.kraft).toBe(51)
  })
})
