// Ronjas Schwung und alle Karten aus Spec §5 und docs/inhalt.md
import { describe, expect, it, vi } from 'vitest'
import { probe } from './hilfe-kampf.ts'

vi.mock('../../src/sim/lohn.ts', () => ({
  nachSieg: vi.fn((l: { phase: string }) => {
    l.phase = 'lohn'
  }),
}))

describe('Schwung', () => {
  it('jede Karte gibt danach 1, höchstens 10, und er bleibt zwischen den Zügen', () => {
    const p = probe({ hand: ['pfotenhieb', 'pfotenhieb'], schwung: 9 }).spiele('pfotenhieb')
    expect(p.finde('schwung')).toEqual([{ art: 'schwung', n: 1, jetzt: 10 }])
    expect(p.spiele('pfotenhieb').zugEnde().k.schwung).toBe(10)
  })

  it('beginnt bei 0 und gehört nur Ronja', () => {
    const p = probe({ held: 'gaius', hand: ['anlauf', 'pirouette'], leckerli: ['drehwurm'] }).spiele('anlauf')
    p.tu({ art: 'leckerli', platz: 0 })
    expect(p.k.schwung).toBe(0)
    expect(p.spiele('pirouette').k.schwung).toBe(0)
  })

  it('Pirouette wirkt je Schwung an alle, setzt auf 0 und gibt selbst keinen', () => {
    const p = probe({ gegner: ['puppe', 'puppe'], hand: ['pirouette'], schwung: 4 }).spiele('pirouette')
    expect(p.g.map((g) => g.kraft)).toEqual([92, 92])
    expect(p.k.schwung).toBe(0)
  })

  it('In Fahrt prüft den Schwung vor dem Zuwachs der Karte', () => {
    expect(probe({ hand: ['hakenSchlagen'], schwung: 4 }).spiele('hakenSchlagen').k.schutz).toBe(7)
    expect(probe({ hand: ['hakenSchlagen'], schwung: 5 }).spiele('hakenSchlagen').k.schutz).toBe(10)
  })
})

describe('Reihenfolge beim Spielen', () => {
  it('Kosten → Wirkung → Haken → Schwung → Ablage', () => {
    const p = probe({ hand: ['schnapper'], zustaende: { zugluftPlus: 1 } })
    p.k.haken['z:zugluftPlus:0'] = 2
    p.spiele('schnapper')
    expect(p.arten()).toEqual([
      ...['puste', 'gespielt', 'angriff', 'schaden', 'ausgeloest', 'schaden', 'schwung', 'abgeworfen'],
    ])
  })

  it('Verbrauchte Karten lösen ihre Haken ganz am Schluss aus', () => {
    const p = probe({ hand: ['anknurren'], zustaende: { leitwoelfin: 5 } }).spiele('anknurren')
    expect(p.arten()).toEqual([...['gespielt', 'zustand', 'schwung', 'verbraucht', 'ausgeloest', 'schwung']])
    expect(p.k.schwung).toBe(6)
  })
})

describe('Angriffe', () => {
  it.each([
    ['schnapper', 6, 8],
    ['doppelschnapper', 8, 10],
    ['rempler', 13, 17],
    ['pfotenhieb', 4, 6],
    ['wadenbeisser', 6, 8],
    ['ausVollemLauf', 8, 11],
    ['imVorbeirennen', 4, 6],
    ['schuetteln', 6, 9],
    ['zerren', 11, 14],
    ['wirbelwind', 18, 21],
    ['ueberschlag', 11, 14],
    ['deckenwurf', 5, 7],
    ['rufHera', 12, 18],
    ['rufYuki', 6, 9],
    ['letzteRunde', 24, 30],
    ['pirouette', 6, 9],
    ['alterKnochen', 11, 15],
    ['ausreisser', 8, 11],
  ])('%s macht %i, ausgebaut %i Schaden', (id, normal, plus) => {
    const mit = (karte: string) => probe({ hand: [karte], schwung: 3, schutz: 7 }).spiele(id).g0.kraft
    expect([mit(id), mit(`${id}+`)]).toEqual([100 - normal, 100 - plus])
  })

  it('Rempler markiert, Wadenbeisser macht matt oder holt am matten Ziel Schwung', () => {
    const p = probe({ hand: ['rempler', 'wadenbeisser+'] })
      .spiele('rempler')
      .spiele('wadenbeisser')
    expect(p.g0.zustaende).toEqual({ markiert: 1, matt: 1 })
    expect([p.g0.kraft, p.k.schwung]).toEqual([100 - 13 - 12, 2])
    const matt = (karte: string) => {
      const q = probe({ hand: [karte] })
      q.g0.zustaende.matt = 1
      q.spiele('wadenbeisser')
      return [q.g0.zustaende.matt, q.k.schwung]
    }
    expect([matt('wadenbeisser'), matt('wadenbeisser+')]).toEqual([
      [1, 4],
      [1, 5],
    ])
  })
  it('Schnapper und Ducken geben ausgebaut 1 Schwung dazu', () => {
    const p = probe({ hand: ['schnapper', 'ducken'] })
      .spiele('schnapper')
      .spiele('ducken')
    const q = probe({ hand: ['schnapper+', 'ducken+'] })
      .spiele('schnapper')
      .spiele('ducken')
    expect([p.k.schwung, q.k.schwung]).toEqual([2, 4])
  })

  it('Aus vollem Lauf und Überschlag geben in Fahrt mehr', () => {
    const p = probe({ hand: ['ausVollemLauf', 'ueberschlag'], zug: ['ducken', 'ducken'], schwung: 5 })
    p.spiele('ausVollemLauf')
    expect(p.ids('hand')).toEqual(['ueberschlag', 'ducken'])
    p.spiele('ueberschlag')
    expect([p.k.puste, p.ids('verbraucht')]).toEqual([3, ['ueberschlag']])
  })

  it('Zerren zieht mit Schutz fester und holt sonst Schwung', () => {
    const zerre = (karte: string, schutz: number) => {
      const p = probe({ hand: [karte], schutz }).spiele('zerren')
      return [p.g0.kraft, p.k.schwung]
    }
    expect([zerre('zerren', 1), zerre('zerren', 0), zerre('zerren+', 0)]).toEqual([
      [89, 1],
      [94, 3],
      [92, 3],
    ])
  })
  it('Schutz wegreissen wirkt vor dem Schaden derselben Karte', () => {
    const p = probe({ hand: ['aufreissen'] })
    p.g0.schutz = 20
    p.spiele('aufreissen')
    expect([p.g0.schutz, p.g0.kraft]).toEqual([0, 92])
  })

  it('Ruf: Yuki trifft alle und markiert sie in Fahrt', () => {
    const p = probe({ gegner: ['puppe', 'puppe'], hand: ['rufYuki'], schwung: 5 }).spiele('rufYuki')
    expect(p.g.map((g) => [g.kraft, g.zustaende.markiert])).toEqual([
      [94, 2],
      [94, 2],
    ])
  })
})

describe('Tricks', () => {
  it.each([
    ['ducken', 5, 7],
    ['einrollen', 12, 16],
    ['unterDieDecke', 8, 11],
    ['sturkopf', 7, 10],
    ['deckenburg', 6, 9],
    ['rueckwaertsdreh', 15, 18],
    ['kurzAntaeuschen', 5, 8],
    ['rufGaius', 14, 19],
  ])('%s gibt %i, ausgebaut %i Schutz', (id, normal, plus) => {
    const mit = (karte: string) => probe({ hand: [karte], schwung: 3 }).spiele(id).k.schutz
    expect([mit(id), mit(`${id}+`)]).toEqual([normal, plus])
  })

  it('Einrollen gibt im nächsten Zug 1 Puste mehr, nur dort', () => {
    const p = probe({ hand: ['einrollen'] })
      .spiele('einrollen')
      .zugEnde()
    expect([p.k.puste, p.k.zustaende]).toEqual([4, {}])
    expect(p.zugEnde().k.puste).toBe(3)
  })

  it('Anlauf, Schwanzjagd, Freudentanz', () => {
    const p = probe({ hand: ['anlauf', 'schwanzjagd+', 'freudentanz'], zug: Array<string>(9).fill('ducken') })
    expect(p.spiele('anlauf').k.schwung).toBe(3)
    expect(p.spiele('schwanzjagd').k.schwung).toBe(8)
    p.spiele('freudentanz')
    expect([p.k.schwung, p.k.hand.length]).toEqual([0, 5])
  })

  it('Decke und Antäuschen legen Zustände an', () => {
    const p = probe({ hand: ['unterDieDecke', 'deckenburg'] })
      .spiele('unterDieDecke')
      .spiele('deckenburg')
    expect(p.k.zustaende).toEqual({ decke: 2 })
  })

  it('Unter die Decke: mit Schutz eine Kuscheldecke, ohne mehr Schutz', () => {
    const p = probe({ hand: ['unterDieDecke', 'unterDieDecke'] }).spiele('unterDieDecke')
    expect([p.k.schutz, p.k.zustaende]).toEqual([8, {}])
    p.spiele('unterDieDecke')
    expect([p.k.schutz, p.k.zustaende]).toEqual([12, { decke: 1 }])
  })

  it('in Fahrt: Doppelschnapper trifft dreimal, Schütteln schützt, Tief durchatmen gibt Puste', () => {
    const p = probe({ hand: ['doppelschnapper', 'schuetteln', 'tiefDurchatmen'], schwung: 5 })
    expect(p.spiele('doppelschnapper').g0.kraft).toBe(88)
    expect(p.spiele('schuetteln').k.schutz).toBe(4)
    expect(p.spiele('tiefDurchatmen').k.puste).toBe(3)
  })

  it('Schnüffeln: wirft zuerst ab, dann Schwung und zwei neue Karten', () => {
    const p = probe({ hand: ['schnueffeln', 'ducken', 'schnapper'], zug: ['anlauf', 'anlauf', 'anlauf'] })
    p.spiele('schnueffeln').waehle('ducken')
    expect(p.ids('hand')).toEqual(['schnapper', 'anlauf', 'anlauf'])
    expect([p.k.schwung, p.ids('ablage')]).toEqual([3, ['ducken', 'schnueffeln']])
  })

  it('Kurz antäuschen: Nur die nächste Pirouette behält die Hälfte', () => {
    const p = probe({ hand: ['kurzAntaeuschen', 'pirouette', 'pirouette'], schwung: 6 })
    p.spiele('kurzAntaeuschen').spiele('pirouette')
    expect([p.k.schwung, p.k.zustaende, p.g0.kraft]).toEqual([3, {}, 100 - 14])
    expect(p.spiele('pirouette').k.schwung).toBe(0)
  })

  it('Rufe: Ivy macht alle matt, Tschiggi holt eine Karte gratis', () => {
    const p = probe({ gegner: ['puppe', 'puppe'], hand: ['rufIvy+', 'rufTschiggi'], ablage: ['rempler'] })
    p.spiele('rufIvy')
    expect(p.g.map((g) => g.zustaende.matt)).toEqual([4, 4])
    p.spiele('rufTschiggi')
    p.spiele('rempler', p.g0)
    expect(p.k.puste).toBe(1)
    expect(p.k.ablage[0]).not.toHaveProperty('kostenJetzt')
  })

  it('neutrale Karten', () => {
    const p = probe({
      kraft: 50,
      hand: ['leckerliTeilen', 'bellen+', 'tiefDurchatmen', 'sturkopf', 'mittagsschlaf'],
    })
    p.spiele('leckerliTeilen')
      .spiele('bellen')
      .spiele('tiefDurchatmen')
      .spiele('sturkopf')
      .spiele('mittagsschlaf')
    expect([p.l.kraft, p.k.puste, p.k.schutz, p.k.schwung]).toEqual([53, 0, 7, 8])
    expect(p.g0.zustaende).toEqual({ matt: 2, markiert: 1 })
    expect(p.k.zustaende).toEqual({ blech: 1, erholung: 4 })
    expect(p.ids('verbraucht')).toEqual(['leckerliTeilen', 'tiefDurchatmen', 'mittagsschlaf'])
  })
})

describe('Ruf: Ava', () => {
  it('die nächste Karte wirkt zweimal, kostet und zählt aber einmal', () => {
    const p = probe({ hand: ['rufAva', 'schnapper', 'schnapper'] })
      .spiele('rufAva')
      .spiele('schnapper')
    expect([p.g0.kraft, p.k.puste, p.k.schwung, p.k.gespieltImZug]).toEqual([88, 2, 2, 2])
    expect(p.spiele('schnapper').g0.kraft).toBe(82)
  })

  it('eine Pirouette entlädt beide Male denselben Schwung', () => {
    const p = probe({ hand: ['rufAva', 'pirouette'], schwung: 4 })
      .spiele('rufAva')
      .spiele('pirouette')
    expect([p.g0.kraft, p.k.schwung]).toEqual([80, 0])
    expect(p.finde('entladen')).toHaveLength(2)
  })

  it('zusammen mit Antäuschen bleibt die Hälfte stehen', () => {
    const p = probe({ hand: ['pirouette'], schwung: 8, zustaende: { doppelt: 1, taeuschung: 1 } }).spiele(
      'pirouette',
    )
    expect([p.g0.kraft, p.k.schwung, p.k.zustaende]).toEqual([68, 4, {}])
  })

  it('ausgebaut wirken die nächsten 2 Karten zweimal; Verbraucht ist sie immer', () => {
    const p = probe({ hand: ['rufAva+', 'pfotenhieb', 'pfotenhieb', 'pfotenhieb'] }).spiele('rufAva')
    expect([p.ids('verbraucht'), p.k.puste]).toEqual([['rufAva'], 3])
    const kraft = [1, 2, 3].map(() => p.spiele('pfotenhieb').g0.kraft)
    expect(kraft).toEqual([92, 84, 80])
    expect(
      probe({ hand: ['rufAva'] })
        .spiele('rufAva')
        .ids('verbraucht'),
    ).toEqual(['rufAva'])
  })
})

describe('Talente', () => {
  it('verschwinden beim Spielen und gelten bis zum Schluss', () => {
    const p = probe({ hand: ['zottelfell+'] }).spiele('zottelfell')
    expect([p.ids('ablage'), p.ids('verbraucht'), p.k.zustaende]).toEqual([[], [], { struppig: 2, decke: 1 }])
  })

  it('Leitwölfin: je verbrauchte Karte Schwung, auch bei flüchtigen am Zugende', () => {
    const p = probe({ hand: ['leitwoelfin+', 'anknurren', 'russ'] })
      .spiele('leitwoelfin')
      .spiele('anknurren')
    expect(p.k.schwung).toBe(5)
    p.zugEnde()
    expect(p.k.schwung).toBe(8)
  })

  it('Dauerdreher setzt auf 2, auch doppelt gelegt', () => {
    const p = probe({ hand: ['dauerdreher+', 'dauerdreher+', 'pirouette'], schwung: 5 })
    p.spiele('dauerdreher').spiele('dauerdreher').spiele('pirouette')
    expect(p.k.schwung).toBe(2)
  })

  it('Nicht zu bremsen gibt nur in Fahrt Puste und 5 Schutz', () => {
    expect(probe({ zustaende: { nichtZuBremsen: 1 }, schwung: 5 }).zugEnde().k).toMatchObject({
      puste: 4,
      schutz: 5,
    })
    expect(probe({ zustaende: { nichtZuBremsen: 1 }, schwung: 4 }).zugEnde().k.puste).toBe(3)
    expect(probe({ zustaende: { nichtZuBremsen: 2 }, schwung: 5 }).zugEnde().k.puste).toBe(5)
  })

  it.each([
    ['zugluft', 4],
    ['zugluft+', 3],
  ])('%s trifft bei jeder %i. Karte alle', (karte, jede) => {
    const p = probe({ gegner: ['puppe', 'puppe'], hand: [karte, ...Array<string>(jede).fill('anlauf')] })
    p.spiele('zugluft')
    // Die Karte selbst zählt mit: Ihr Haken steht schon, wenn sie fertig gespielt ist.
    for (let i = 0; i < jede - 2; i++) p.spiele('anlauf')
    expect(p.g0.kraft).toBe(100)
    p.spiele('anlauf')
    expect(p.g.map((g) => g.kraft)).toEqual([97, 97])
  })

  it('Kuschelkönigin: Schutz am Zugende, bis zu 8 verfallen nie', () => {
    const p = probe({ hand: ['kuschelkoenigin'] })
      .spiele('kuschelkoenigin')
      .zugEnde()
    expect(p.k.schutz).toBe(3)
    for (let i = 0; i < 6; i++) p.zugEnde()
    expect(p.k.schutz).toBe(8)
  })
})

describe('Schrott und Flüche', () => {
  it('Ölfleck trifft den Schutz, Flohstich geht daran vorbei', () => {
    const p = probe({ hand: ['oelfleck', 'flohstich'], schutz: 1 }).zugEnde()
    expect(p.l.kraft).toBe(70)
    expect(p.finde('schaden').map((e) => [e.kraft, e.schutz])).toEqual([
      [1, 1],
      [1, 0],
    ])
  })

  it('Ölfleck: für 1 Puste wird man ihn los', () => {
    const p = probe({ hand: ['oelfleck'] }).spiele('oelfleck')
    expect([p.k.puste, p.ids('verbraucht')]).toEqual([2, ['oelfleck']])
    expect(p.zugEnde().l.kraft).toBe(72)
  })

  it('Kurzschluss kostet beim Ziehen Puste, nie unter 0', () => {
    const p = probe({ hand: ['schwanzjagd', 'schwanzjagd'], zug: ['kurzschluss', 'kurzschluss'], puste: 1 })
    expect(p.spiele('schwanzjagd').k.puste).toBe(0)
    expect(p.spiele('schwanzjagd').k.puste).toBe(0)
  })
})

it('Bedingungen: Ziel hat, erste Karte, wenig Kraft', () => {
  const p = probe({ hand: ['jagd', 'jagd'], kraft: 20 }).spiele('jagd')
  expect([p.g0.kraft, p.k.puste, p.l.kraft]).toEqual([99, 4, 22])
  p.g0.zustaende.markiert = 1
  p.l.kraft = 36
  p.spiele('jagd')
  expect([p.g0.kraft, p.k.puste, p.l.kraft]).toEqual([84, 4, 36])
})

it('neue Karten bei voller Hand landen in der Ablage', () => {
  const p = probe({ hand: ['muell', ...Array<string>(9).fill('ducken')] }).spiele('muell')
  expect([p.k.hand.length, p.ids('ablage')]).toEqual([10, ['schraube', 'muell']])
  expect(p.finde('karteNeu').map((e) => e.nach)).toEqual(['hand', 'ablage'])
})
