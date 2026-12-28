// Kartentexte: Länge, Wortlaut, Teile und laufende Zahlen
import { describe, expect, it } from 'vitest'
import {
  GRUPPEN,
  KARTEN,
  karte,
  LECKERLI,
  MASCHINEN,
  RELIKTE,
  SPUREN,
  ZUSTAENDE,
} from '../../src/daten/index.ts'
import {
  absichttext,
  alsText,
  BEGRIFFE,
  begriff,
  eigenschaften,
  kartentext,
  kurzzahl,
  leckerlitext,
  mitBegriffen,
  moeglichkeitstext,
  relikttext,
  zustandstext,
} from '../../src/daten/kartentext.ts'
import type { Lauf, Textzeile, TextTeil } from '../../src/sim/typen.ts'
import { probe } from '../sim/hilfe-kampf.ts'
import { gemeinsame, umbruch } from './herkunft.ts'

/** Echte Inhalte: ohne die Proben, die hilfe-kampf.ts einträgt, und ohne die der sechs Hunde (hunde/<hund>.test.ts) */
const karten = gemeinsame(KARTEN)
const relikte = gemeinsame(RELIKTE)
const leckerli = gemeinsame(LECKERLI)
const maschinen = Object.values(MASCHINEN).filter((m) => m.name !== m.id)

const text = (id: string, plus = false, l?: Lauf, ziel?: number) =>
  kartentext(karte(id), plus, l, ziel).map(alsText).join(' ')
const zahlen = (zeilen: Textzeile[]) =>
  zeilen.flat().filter((t): t is Extract<TextTeil, { art: 'zahl' }> => t.art === 'zahl')

describe('Länge', () => {
  it('jede Karte, normal und ausgebaut, in Ruhe und im Kampf: höchstens drei Zeilen zu 34 Zeichen', () => {
    expect(karten).toHaveLength(67)
    const p = probe({ schwung: 10, schutz: 99, zustaende: { biss: 12, flink: 12 } })
    for (const k of karten)
      for (const plus of [false, true])
        for (const l of [undefined, p.l]) {
          const zeilen = umbruch(kartentext(k, plus, l).map(alsText))
          expect(zeilen.length, `${k.id}: ${zeilen.join(' / ')}`).toBeLessThanOrEqual(3)
          for (const z of zeilen) expect(z.length, z).toBeLessThanOrEqual(34)
        }
  })

  it('Relikte und Leckerli bleiben unter 80 Zeichen', () => {
    for (const r of relikte) expect(alsText(relikttext(r.id)).length, r.id).toBeLessThanOrEqual(80)
    for (const l of leckerli) expect(alsText(leckerlitext(l.id)).length, l.id).toBeLessThanOrEqual(80)
  })
})

describe('Wortlaut', () => {
  it('Karten', () => {
    const liste = karten.map((k) => {
      const [normal, plus] = [false, true].map((p) => kartentext(k, p).map(alsText).join(' / '))
      const kosten = [k.kosten ?? '-', karte(k.id, true).kosten ?? '-']
      return `${k.name} (${kosten[0] === kosten[1] ? kosten[0] : kosten.join(', ausgebaut ')}): ${normal}${
        plus === normal ? '' : `  +  ${plus}`
      }`
    })
    expect(liste.join('\n')).toMatchSnapshot()
  })

  it('Relikte, Leckerli, Zustände', () => {
    expect(relikte.map((r) => `${r.name}: ${alsText(relikttext(r.id))}`).join('\n')).toMatchSnapshot()
    expect(leckerli.map((l) => `${l.name}: ${alsText(leckerlitext(l.id))}`).join('\n')).toMatchSnapshot()
    expect(
      gemeinsame(ZUSTAENDE)
        .map(
          ({ id }) =>
            `${ZUSTAENDE[id]!.name}: ${alsText(zustandstext(id, 1))}  3:  ${alsText(zustandstext(id, 3))}`,
        )
        .join('\n'),
    ).toMatchSnapshot()
  })

  it('Absichten', () => {
    const liste = maschinen.flatMap((m) =>
      Object.keys(m.zuege).map((zug) => {
        const p = probe({ gegner: [m.id, 'puppe'], ablage: ['oelfleck'] })
        p.g0.absicht = { zug }
        return `${m.name} – ${alsText(absichttext(p.l, p.g0.nr))}`
      }),
    )
    expect(liste.join('\n')).toMatchSnapshot()
  })

  it('Spuren', () => {
    const liste = Object.values(SPUREN).map((s) =>
      [
        `${s.name}: ${s.text}`,
        ...s.wahl.map(
          (m) =>
            `  ${m.text} [${alsText(moeglichkeitstext(m))}] ${m.danach}${m.danachSonst ? ` | ${m.danachSonst}` : ''}`,
        ),
      ].join('\n'),
    )
    expect(liste.join('\n')).toMatchSnapshot()
  })

  it('Einzahl und Mehrzahl', () => {
    expect(text('schnueffeln')).toBe('Wirf 1 Karte ab, dazu 2 Schwung. Ziehe 2 Karten.')
    expect(text('schnueffeln', true)).toBe('Wirf 1 Karte ab, dazu 2 Schwung. Ziehe 3 Karten.')
    expect(text('schwanzjagd')).toBe('Ziehe 1 Karte, dazu 3 Schwung. Verbraucht.')
    expect(alsText(zustandstext('matt', 1))).toBe('Macht 25\u00a0% weniger Schaden. Noch 1 Zug.')
    expect(alsText(zustandstext('matt', 2))).toBe('Macht 25\u00a0% weniger Schaden. Noch 2 Züge.')
    expect(alsText(zustandstext('doppelt', 1))).toBe('Die nächste Karte wirkt zweimal.')
    expect(alsText(zustandstext('doppelt', 2))).toBe('Die nächsten 2 Karten wirken zweimal.')
  })
})

describe('Teile', () => {
  it('Fachwörter tragen ihre Kennung, jedes nur einmal je Text', () => {
    const teile = kartentext(karte('rufGaius')).slice(0, 1).flat()
    expect(teile).toEqual([
      { art: 'zahl', wert: 14, basis: 14 },
      { art: 'text', text: ' ' },
      { art: 'begriff', id: 'schutz', text: 'Schutz' },
      { art: 'text', text: ' und ' },
      { art: 'zahl', wert: 1, basis: 1 },
      { art: 'text', text: ' ' },
      { art: 'begriff', id: 'decke', text: 'Kuscheldecke' },
      { art: 'text', text: '.' },
    ])
    for (const zeile of [
      ...karten.map((k) => kartentext(k).flat()),
      ...relikte.map((r) => relikttext(r.id)),
      ...leckerli.map((l) => leckerlitext(l.id)),
      ...Object.keys(ZUSTAENDE).map((id) => zustandstext(id, 2)),
    ]) {
      const ids = zeile.flatMap((t) => (t.art === 'begriff' ? [t.id] : []))
      expect(new Set(ids).size, alsText(zeile)).toBe(ids.length)
      for (const id of ids) expect(begriff(id).text.length).toBeGreaterThan(5)
      expect(alsText(zeile)).not.toMatch(/[⟦⟧{}[\]|]|undefined|NaN/)
    }
  })

  it('ein Zustand verlinkt sich nicht selbst, Wortteile zählen nicht', () => {
    expect(mitBegriffen('Bissig, Schutzblech, in Fahrt').filter((t) => t.art === 'begriff')).toEqual([
      { art: 'begriff', id: 'inFahrt', text: 'in Fahrt' },
    ])
    expect(mitBegriffen('Matt und Matt', 'matt')).toEqual([{ art: 'text', text: 'Matt und Matt' }])
  })

  it('Schutz verfällt nicht bei jedem Hund ganz', () => {
    expect(begriff('schutz').text).toMatch(/Verfällt .*, bei Gaius nicht ganz\.$/)
  })

  it('jeder Begriff kommt mit Name und höchstens drei kurzen Sätzen', () => {
    for (const b of Object.values(BEGRIFFE)) {
      expect(b.name.length).toBeGreaterThan(1)
      expect(b.text.match(/\.(\s|$)/g)!.length, b.id).toBeLessThanOrEqual(3)
      expect(b.text.length, b.id).toBeLessThanOrEqual(110)
    }
    for (const id of 'puste schwung inFahrt entladen verbraucht fluechtig angeboren bleibt schutz ruf'.split(
      ' ',
    ))
      expect(BEGRIFFE).toHaveProperty(id)
  })

  it('Eigenschaften', () => {
    expect(eigenschaften(karte('ausreisser'))).toEqual(['fluechtig', 'verbraucht'])
    expect(eigenschaften(karte('rufAva'))).toEqual(['verbraucht'])
    expect(eigenschaften(karte('rufAva'), true)).toEqual(['verbraucht'])
    expect(text('rufAva', true)).toBe('Die nächsten 2 Karten wirken zweimal. Verbraucht.')
    expect(alsText(relikttext('alarmanlage'))).toContain('1 Struppig an alle Maschinen.')
    expect(eigenschaften({ nr: 1, id: 'rufAva', plus: true })).toEqual(['verbraucht'])
    expect(eigenschaften(karte('schlechtesGewissen'))).toEqual(['unspielbar', 'nichtEntfernbar'])
  })
})

describe('Zahlen', () => {
  it('ausserhalb des Kampfs ist `basis` die nicht ausgebaute Zahl', () => {
    expect(zahlen(kartentext(karte('rempler'), true))).toEqual([
      { art: 'zahl', wert: 17, basis: 13 },
      { art: 'zahl', wert: 2, basis: 1 },
    ])
    expect(zahlen(kartentext(karte('pirouette'), true))).toEqual([{ art: 'zahl', wert: 3, basis: 2 }])
    expect(zahlen(kartentext({ nr: 1, id: 'leitwoelfin', plus: true }))[0]).toEqual({
      art: 'zahl',
      wert: 3,
      basis: 2,
    })
  })

  it('im Kampf rechnen Biss, Matt, Markiert, Flink und Zerzaust mit', () => {
    const p = probe({ gegner: ['puppe', 'puppe'], zustaende: { biss: 2, flink: 1 } })
    const [a, b] = p.g
    b!.zustaende.markiert = 1
    expect(zahlen(kartentext(karte('schnapper'), true, p.l, a!.nr))).toEqual([
      { art: 'zahl', wert: 10, basis: 8 },
      { art: 'zahl', wert: 1, basis: 1 },
    ])
    expect(text('schnapper', false, p.l, b!.nr)).toBe('12 Schaden.')
    // Ohne Ziel zählt nur, was am Helden hängt.
    expect(text('schnapper', false, p.l)).toBe('8 Schaden.')
    expect(text('imVorbeirennen', false, p.l, a!.nr)).toBe('6 Schaden, 4 Schutz und 3 Schwung.')
    p.k.zustaende = { matt: 1, zerzaust: 1 }
    expect(text('imVorbeirennen', false, p.l, a!.nr)).toBe('3 Schaden, 2 Schutz und 3 Schwung.')
  })

  it('Pirouetten zeigen im Kampf die Summe', () => {
    const p = probe({ schwung: 6, schutz: 7 })
    expect(text('pirouette', false, p.l)).toBe('Entladen: 2 Schaden je Schwung an alle (jetzt 12).')
    expect(text('rueckwaertsdreh', true, p.l)).toBe('Entladen: 6 Schutz je Schwung (jetzt 36).')
    expect(text('freudentanz', false, p.l)).toBe(
      'Entladen: Ziehe 1 Karte je 2 Schwung (jetzt 3), dazu 4 Schutz.',
    )
    expect(text('freudentanz', true, p.l)).toBe(
      'Entladen: Ziehe 1 Karte je 2 Schwung und 1 mehr (jetzt 4), dazu 4 Schutz.',
    )
    expect(text('wirbelwind', false, p.l)).toBe(
      'Entladen: Je Schwung 6 Schaden an zufällige Gegner (jetzt 36).',
    )
    expect(text('deckenwurf', false, p.l)).toBe('2 Schaden und dazu dein halber Schutz, an alle (jetzt 5).')
  })

  it('der Tennisball zählt beim ersten Angriff mit, danach nicht mehr', () => {
    const p = probe({ relikte: ['tennisball'], hand: ['schnapper', 'schnapper'] })
    expect(text('schnapper', false, p.l)).toBe('16 Schaden.')
    p.spiele('schnapper')
    expect(text('schnapper', false, p.l)).toBe('6 Schaden.')
  })

  it('kurzzahl', () => {
    const k = (id: string, plus = false, l?: Lauf) => kurzzahl(karte(id), plus, l)
    expect(k('schnapper')).toEqual({ art: 'schaden', wert: 6, basis: 6, mal: 1 })
    expect(k('imVorbeirennen', true)).toEqual({ art: 'schaden', wert: 6, basis: 4, mal: 1 })
    expect(k('doppelschnapper')).toEqual({ art: 'schaden', wert: 4, basis: 4, mal: 2 })
    expect(k('anknurren')).toEqual({ art: 'zustand', z: 'matt', wert: 1, basis: 1, mal: 1 })
    expect(k('pirouette')).toEqual({ art: 'schaden', wert: 2, basis: 2, mal: 1, je: 'schwung' })
    expect(k('wirbelwind')).toEqual({ art: 'schaden', wert: 6, basis: 6, mal: 1, je: 'schwung' })
    expect(k('hakenSchlagen')).toMatchObject({ art: 'schutz', wert: 7 })
    for (const id of ['schraube', 'leitwoelfin', 'deckenwurf']) expect(k(id), id).toBeNull()
    const { l } = probe({ schwung: 6, schutz: 7, zustaende: { biss: 1 } })
    expect(k('doppelschnapper', false, l)).toEqual({ art: 'schaden', wert: 5, basis: 4, mal: 3 })
    expect(k('pirouette', false, l)).toEqual({ art: 'schaden', wert: 13, basis: 12, mal: 1 })
    expect(k('wirbelwind', false, l)).toEqual({ art: 'schaden', wert: 7, basis: 6, mal: 6 })
    expect(k('deckenwurf', false, l)).toMatchObject({ wert: 6, basis: 5 })
    expect(k('hakenSchlagen', false, l)).toMatchObject({ wert: 10 })
  })

  it('Boiler: Die Zahl beim Platzen ist so verstärkt wie der wirkliche Schaden', () => {
    expect(alsText(zustandstext('druck', 1))).toBe('Fällt er jetzt aus, platzt er und macht dir 14 Schaden.')
    const p = probe({ gruppe: 'kesselhaus' })
    expect(alsText(absichttext(p.l, p.g0.nr))).toBe(
      'Druck aufbauen: setzt sich unter Druck (platzt beim Ausfallen: 13 Schaden).',
    )
    expect(alsText(zustandstext('druck', 1, p.l, p.g0.nr))).toContain('13 Schaden')
    expect(begriff('druck', p.l, p.g0.nr).text).toContain('13 Schaden')
  })

  it('«den anderen» steht nur da, solange eine andere Maschine steht', () => {
    const p = probe({ gegner: ['schichtboiler', 'zwerg'] })
    const sagt = () => alsText(absichttext(p.l, p.g0.nr))
    p.g0.absicht = { zug: 'abdichten' }
    expect(sagt()).toBe('Abdichten: bekommt 12 Schutz und gibt den anderen 12 Schutz.')
    p.k.gegner[1]!.kraft = 0
    expect(sagt()).toBe('Abdichten: bekommt 12 Schutz.')
    const l = probe({ gegner: ['laufband'] })
    expect(alsText(absichttext(l.l, l.g0.nr))).toBe('Tempo erhöhen: läuft ins Leere.')
  })

  it('absichttext: Bei Eingefrorenen fällt jede Handlung aus, welcher Art auch immer', () => {
    const arten = new Set<string>()
    for (const m of gemeinsame(MASCHINEN))
      for (const zug of Object.values(m.zuege)) {
        const p = probe({ gegner: [m.id] })
        p.g0.absicht = { zug: zug.id }
        p.g0.zustaende.eingefroren = 1
        expect(alsText(absichttext(p.l, p.g0.nr))).toBe(`${zug.name}: fällt aus.`)
        for (const a of zug.absicht) arten.add(a)
      }
    expect([...arten].sort()).toEqual(
      ['angriff', 'laden', 'pause', 'ruf', 'schrott', 'schutz', 'schwaechen', 'staerken'].sort(),
    )
  })

  it('absichttext nennt den gerechneten Schaden, auch bei verstärkten Gruppen', () => {
    GRUPPEN.stark = { id: 'stark', akt: 3, art: 'normal', maschinen: ['waschmaschine'], staerke: 1.6 }
    try {
      const p = probe({ gruppe: 'stark' })
      p.g0.zustaende.biss = 1
      expect(alsText(absichttext(p.l, p.g0.nr))).toBe('Schleudern: macht 3× 8 Schaden.')
      expect(zahlen([absichttext(p.l, p.g0.nr)])[1]).toEqual({ art: 'zahl', wert: 8, basis: 7 })
      expect(absichttext(p.l, 999)).toEqual([])
    } finally {
      delete GRUPPEN.stark
    }
  })
})
