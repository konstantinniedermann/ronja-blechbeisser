import { describe, expect, it } from 'vitest'
import { klangZu, lageAus, staerkeZu, type Lage } from '../../src/audio/ausEreignis.ts'
import { KLANG_NAMEN } from '../../src/audio/klaenge.ts'
import { GRUPPEN, KARTEN, ZUSTAENDE } from '../../src/daten/index.ts'
import type { Ereignis, Kampf } from '../../src/sim/typen.ts'

const lage: Lage = {
  kartenArt: (id) => (({ biss: 'angriff', duck: 'trick', gabe: 'talent', russ: 'schrott' }) as const)[id],
  zustandArt: (z) => (z === 'matt' ? 'schlecht' : 'gut'),
  istBoss: (nr) => nr === 9,
  zaehltHerunter: (nr) => nr === 8,
}
const karte = (id: string) => ({ nr: 1, id, plus: false })

/** Der Typ erzwingt ein Beispiel je Ereignisart. */
const BEISPIELE: { [A in Ereignis['art']]: Extract<Ereignis, { art: A }> } = {
  kampfBeginn: { art: 'kampfBeginn', gruppe: 'x' },
  zugBeginn: { art: 'zugBeginn', runde: 1 },
  zugEnde: { art: 'zugEnde' },
  gezogen: { art: 'gezogen', karte: karte('biss') },
  handVoll: { art: 'handVoll' },
  gemischt: { art: 'gemischt' },
  gespielt: { art: 'gespielt', karte: karte('biss'), ziel: 1 },
  abgeworfen: { art: 'abgeworfen', nr: 1 },
  verbraucht: { art: 'verbraucht', nr: 1 },
  karteNeu: { art: 'karteNeu', karte: karte('russ'), nach: 'ablage' },
  karteZurueck: { art: 'karteZurueck', karte: karte('biss') },
  puste: { art: 'puste', n: 1 },
  schwung: { art: 'schwung', n: 1, jetzt: 4 },
  entladen: { art: 'entladen', schwung: 7 },
  angriff: { art: 'angriff', wer: 'held', ziel: 1 },
  schaden: { art: 'schaden', wer: 1, kraft: 6, schutz: 0, quelle: 'angriff' },
  schutz: { art: 'schutz', wer: 'held', n: 5 },
  schutzWeg: { art: 'schutzWeg', wer: 1, n: 5 },
  heilen: { art: 'heilen', wer: 'held', n: 4 },
  maxKraft: { art: 'maxKraft', n: -5, jetzt: 67 },
  zustand: { art: 'zustand', wer: 'held', z: 'biss', n: 1, jetzt: 1 },
  abgewehrt: { art: 'abgewehrt', wer: 'held', z: 'matt' },
  ausgeloest: { art: 'ausgeloest', quelle: 'relikt', id: 'x' },
  rempelt: { art: 'rempelt', wucht: 5 },
  ballLiegt: { art: 'ballLiegt', karte: karte('biss'), ziel: 1 },
  ballZurueck: { art: 'ballZurueck', nr: 1, ziel: 1, bleibt: false },
  kurzschluss: { art: 'kurzschluss', ziel: 1, nass: 3, getroffen: [1, 2] },
  schwelle: { art: 'schwelle', nr: 1, jetzt: 9 },
  eingefroren: { art: 'eingefroren', nr: 1 },
  aufgetaut: { art: 'aufgetaut', nr: 1 },
  echoWartet: { art: 'echoWartet', echo: { nr: 1, id: 'biss', plus: false, ziel: 1, zuege: 1 } },
  echoHallt: { art: 'echoHallt', nr: 1, id: 'biss', ziel: 1, rest: 0 },
  vergraben: { art: 'vergraben', karte: karte('biss'), zuege: 2 },
  aufgetaucht: { art: 'aufgetaucht', karte: karte('biss'), selbst: true },
  gegnerZug: { art: 'gegnerZug', nr: 1, zug: 'x' },
  attribut: { art: 'attribut', nr: 1, attribut: 'anfeuernd' },
  gegnerNeu: { art: 'gegnerNeu', nr: 2, id: 'toaster' },
  gegnerPhase: { art: 'gegnerPhase', nr: 1, phase: 1 },
  abgebrochen: { art: 'abgebrochen', nr: 1 },
  geplatzt: { art: 'geplatzt', nr: 1 },
  eingesaugt: { art: 'eingesaugt', nr: 1, karten: [1, 2] },
  besiegt: { art: 'besiegt', nr: 1 },
  wahlOffen: { art: 'wahlOffen' },
  zugObergrenze: { art: 'zugObergrenze' },
  aufgestanden: { art: 'aufgestanden', kraft: 30 },
  kampfEnde: { art: 'kampfEnde', sieg: true },
  gegangen: { art: 'gegangen', reihe: 1, spalte: 0, ort: 'kampf' },
  aktBeginn: { art: 'aktBeginn', akt: 2 },
  knochen: { art: 'knochen', n: 12 },
  erhalten: { art: 'erhalten', was: 'relikt', id: 'x' },
  entfernt: { art: 'entfernt', id: 'x' },
  ausgebaut: { art: 'ausgebaut', id: 'x' },
  laufEnde: { art: 'laufEnde', sieg: false },
}
const zu = (e: Ereignis) => klangZu(e, lage)

describe('Ereignis zu Geräusch', () => {
  it('jede Ereignisart gibt null oder einen bekannten Klang', () => {
    for (const e of Object.values(BEISPIELE)) {
      const k = zu(e)
      if (k !== null) expect(KLANG_NAMEN).toContain(k)
    }
  })

  it('Kartenarten klingen verschieden', () => {
    const gespielt = (id: string) => zu({ art: 'gespielt', karte: karte(id), ziel: null })
    expect(['biss', 'duck', 'gabe', 'russ'].map(gespielt)).toEqual([
      'karteAngriff',
      'karteTrick',
      'karteTalent',
      'schrott',
    ])
  })

  it('Treffer nach Schaden, Schutz eigens', () => {
    const schaden = (wer: 'held' | number, kraft: number, schutz: number) =>
      zu({ art: 'schaden', wer, kraft, schutz, quelle: 'angriff' })
    expect(schaden(1, 3, 0)).toBe('trefferKlein')
    expect(schaden(1, 8, 0)).toBe('trefferMittel')
    expect(schaden(1, 18, 0)).toBe('trefferGross')
    expect(schaden(1, 0, 6)).toBe('schutzBlock')
    expect(schaden(1, 4, 6)).toBe('schutzBruch')
    expect(schaden('held', 4, 0)).toBe('heldTreffer')
    expect(schaden('held', 4, 6)).toBe('heldTreffer')
    expect(schaden(1, 0, 0)).toBeNull()
  })

  it('Zustände aus Sicht des Spielers', () => {
    const zustand = (wer: 'held' | number, z: string, n = 1) => zu({ art: 'zustand', wer, z, n, jetzt: 1 })
    expect(zustand('held', 'biss')).toBe('zustandGut')
    expect(zustand('held', 'matt')).toBe('zustandSchlecht')
    expect(zustand(1, 'matt')).toBe('zustandGut')
    expect(zustand(1, 'biss')).toBe('zustandSchlecht')
    expect(zustand('held', 'matt', -1)).toBeNull()
  })

  it('Boss, Ausgang und Höhe des Schwungs', () => {
    expect(zu({ art: 'besiegt', nr: 9 })).toBe('bossKo')
    expect(zu({ art: 'besiegt', nr: 1 })).toBe('maschineKo')
    expect(zu({ art: 'kampfEnde', sieg: false })).toBe('einschlafen')
    expect(zu({ art: 'laufEnde', sieg: false })).toBe('niederlage')
    expect(staerkeZu(BEISPIELE.schwung)).toBe(4)
    expect(staerkeZu(BEISPIELE.entladen)).toBe(7)
    expect(staerkeZu(BEISPIELE.zugEnde)).toBeUndefined()
  })
})

describe('Lage aus den Inhaltslisten', () => {
  const gegner = (...ids: string[]) => ids.map((id, i) => ({ nr: i + 1, id }))
  const kampf = (gruppe: string, ...ids: string[]) =>
    lageAus({ gruppe, gegner: gegner(...ids) } as unknown as Kampf)

  it('kennt Karten und Zustände, auch ohne Kampf', () => {
    const l = lageAus(null)
    expect([l.kartenArt('schnapper'), l.kartenArt('schraube'), l.kartenArt('gibtsnicht')]).toEqual([
      KARTEN.schnapper!.art,
      'schrott',
      undefined,
    ])
    expect(l.zustandArt('matt')).toBe(ZUSTAENDE.matt!.art)
    expect([l.istBoss(1), l.zaehltHerunter(1, 'drei')]).toEqual([false, false])
  })

  it('Boss ist nur der Boss seiner Gruppe, nicht was er ruft', () => {
    for (const g of Object.values(GRUPPEN).filter((g) => g.art === 'boss')) {
      const l = kampf(g.id, g.maschinen[0]!, 'toaster')
      expect([l.istBoss(1), l.istBoss(2), l.istBoss(3)]).toEqual([true, false, false])
    }
    expect(kampf('hartMikrowelle', 'mikrowelle').istBoss(1)).toBe(false)
  })

  it('die Mikrowelle piept beim Herunterzählen, nicht beim Knall; andere piepen nie', () => {
    const l = kampf('hartMikrowelle', 'mikrowelle', 'maehroboter')
    const klang = (nr: number, zug: string) => klangZu({ art: 'gegnerZug', nr, zug }, l)
    expect(['drei', 'zwei', 'eins'].map((z) => klang(1, z))).toEqual(['countdown', 'countdown', 'countdown'])
    expect(klang(1, 'bing')).toBeNull()
    expect(klang(2, 'lauern')).toBeNull()
  })
})
