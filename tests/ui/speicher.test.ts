import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MASCHINEN, ZUSTAENDE } from '../../src/daten/index.ts'
import { FASSUNG } from '../../src/sim/lauf.ts'
import { EIGEN } from '../../src/sim/wirkung.ts'
import type { Kampf, Lauf, MaschineDef, ZustandDef } from '../../src/sim/typen.ts'
import { einfuehrungGesehen, merkeGesehen } from '../../src/ui/fortschritt.ts'
import { SCHLUESSEL, erstelleSpeicher, type Ablage } from '../../src/ui/speicher.ts'
import { lauf, probeInhalt } from '../fixtures/orte.ts'

/** Ein Gerät: gemeinsame Ablage, dazu je Tab ein Fenster. `storage` geht wie im Browser nur an die anderen Tabs. */
class Geraet {
  daten = new Map<string, string>()
  tabs: EventTarget[] = []
  fehler: { lesen?: unknown; schreiben?: unknown } = {}
  /** Eingefrorene Tabs bekommen keine Ereignisse. */
  stumm = false

  tab(beiUeberholt?: () => void) {
    const fenster = new EventTarget()
    this.tabs.push(fenster)
    const ablage: Ablage = {
      getItem: (k) => {
        if (this.fehler.lesen) throw this.fehler.lesen
        return this.daten.get(k) ?? null
      },
      setItem: (k, wert) => {
        if (this.fehler.schreiben) throw this.fehler.schreiben
        this.daten.set(k, wert)
        if (!this.stumm)
          for (const t of this.tabs)
            if (t !== fenster) t.dispatchEvent(Object.assign(new Event('storage'), { key: k }))
      },
    }
    return Object.assign(erstelleSpeicher({ ablage: () => ablage, fenster, beiUeberholt }), {
      fenster,
    })
  }
  lies = (k: keyof typeof SCHLUESSEL) => JSON.parse(this.daten.get(SCHLUESSEL[k]) ?? 'null')
}
const quota = () => new DOMException('voll', 'QuotaExceededError')
const gesperrt = () => new DOMException('zu', 'SecurityError')

let g: Geraet
beforeEach(() => {
  probeInhalt()
  MASCHINEN.mixer = {
    id: 'mixer',
    name: 'Mixer',
    geschlecht: 'm',
    kraft: [9, 9],
    groesse: 'klein',
    zuege: { hieb: { id: 'hieb', name: 'Hieb', absicht: ['angriff'], tu: [] } },
    muster: { art: 'folge', zuege: ['hieb'] },
  } satisfies MaschineDef
  for (const id of ['biss', 'decke'])
    ZUSTAENDE[id] = { id, name: id, erklaerung: '', art: 'gut', abbau: 'nie' } satisfies ZustandDef
  EIGEN.x = () => {}
  g = new Geraet()
})

const mitKnochen = (l: Lauf, knochen: number): Lauf => ({ ...l, knochen })
const geladen = (s: { ladeLauf: ReturnType<typeof erstelleSpeicher>['ladeLauf'] }): Lauf => {
  const x = s.ladeLauf()
  if (!x || !('lauf' in x)) throw new Error(`Kein Lauf: ${JSON.stringify(x)}`)
  return x.lauf
}

/** Lauf mitten im Kampf, mit offener Kartenwahl und angehaltener Karte */
function imKampf(): Lauf {
  const l = lauf()
  const k: Kampf = {
    art: 'normal',
    gruppe: 'l10',
    runde: 2,
    puste: 1,
    schwung: 3,
    schutz: 4,
    zustaende: { biss: 2 },
    hand: l.deck.slice(0, 4).map((c) => ({ ...c })),
    zug: [{ nr: 5, id: 'start', plus: true, kostenJetzt: 0 }],
    ablage: [],
    verbraucht: [],
    gegner: [
      {
        nr: 40,
        id: 'mixer',
        kraft: 5,
        maxKraft: 9,
        schutz: 0,
        zustaende: { decke: 1 },
        absicht: { zug: 'hieb' },
        stelle: 0,
        verlauf: ['hieb'],
        phase: 0,
        schadenImZug: 4,
        eingesaugt: { karten: [{ nr: 6, id: 'start', plus: false }], rest: 5 },
      },
    ],
    wahl: { aus: 'hand', nrn: [1, 2], anzahl: 1, tat: 'abwerfen' },
    rest: [
      {
        tu: [
          { t: 'schaden', wert: { n: 3, plus: 2, je: 'schwung', mal: 2 }, ziel: 'eins', mal: { n: 2 } },
          { t: 'entladen', tu: [{ t: 'schutz', wert: { n: 1 } }] },
          {
            t: 'wenn',
            bed: { art: 'zielHat', z: 'biss' },
            dann: [{ t: 'ziehen', wert: { n: 1 } }],
            sonst: [{ t: 'eigen', id: 'x' }],
          },
        ],
        plus: false,
        ziel: 40,
        schwung: null,
        stapel: 0,
        abschluss: { karte: { nr: 7, id: 'start', plus: false }, pirouette: true },
      },
    ],
    gespieltImZug: 1,
    gespieltImKampf: 4,
    angriffeImKampf: 2,
    verbrauchtImKampf: 0,
    haken: { 'z:biss:0': 1 },
    naechsteNr: 41,
  }
  return { ...l, phase: 'kampf', kampf: k }
}

describe('Zwischenstand', () => {
  it('beim ersten Start ist nichts da', () => {
    expect(g.tab().ladeLauf()).toBeNull()
  })

  it('kommt nach dem Neuladen genau gleich zurück, auch mitten in einer Wahl', () => {
    const { lauf: l, stand } = g.tab().beginneLauf(imKampf())
    expect(stand).toBe('gut')
    expect(l.kennung).toBeTruthy()
    expect(geladen(g.tab())).toEqual(l)
  })

  it('alle Orte sind ladbar', () => {
    const orte: Partial<Lauf>[] = [
      {
        phase: 'lohn',
        lohn: {
          boss: true,
          posten: [
            null,
            { art: 'knochen', n: 3 },
            { art: 'karte', wahl: [{ id: 'klein0', plus: true }] },
            { art: 'relikt', id: 'kleinR0' },
            { art: 'reliktWahl', wahl: ['bossR0'] },
            { art: 'leckerli', id: 'keks' },
          ],
        },
      },
      {
        phase: 'stand',
        stand: {
          entfernt: false,
          waren: [
            { art: 'karte', id: 'klein0', plus: false, preis: 50, verkauft: true },
            { art: 'leckerli', id: 'keks', preis: 50, verkauft: false },
          ],
        },
        wahl: { tat: 'entfernen', nrn: [1, 2], anzahl: 1, abbrechbar: true },
      },
      { phase: 'kiste', kiste: { relikt: null } },
      { phase: 'spur', spur: { id: 's4', ergebnis: 'Gut.', kampf: 'h20' } },
      { phase: 'rast', rast: { getan: true }, leckerli: ['keks', null, null] },
      { phase: 'niederlage', kraft: 0, ende: 'mixer' },
    ]
    for (const ort of orte) {
      const s = g.tab()
      s.ladeLauf()
      const { lauf: l } = s.beginneLauf({ ...lauf(), ...ort })
      expect(geladen(g.tab())).toEqual(l)
    }
  })

  it('jeder Lauf bekommt eine eigene Kennung und behält sie', () => {
    const s = g.tab()
    const a = s.beginneLauf(lauf()).lauf
    s.speichereLauf(mitKnochen(a, 1))
    expect(geladen(g.tab()).kennung).toBe(a.kennung)
    expect(s.beginneLauf(lauf()).lauf.kennung).not.toBe(a.kennung)
  })

  it('verworfen ist verworfen', () => {
    const s = g.tab()
    s.beginneLauf(lauf())
    expect(s.verwerfeLauf()).toBe('gut')
    expect(s.ladeLauf()).toBeNull()
    expect(g.tab().ladeLauf()).toBeNull()
  })

  it('zusätzliche Felder stören nicht und bleiben', () => {
    const l = { ...imKampf(), modus: 'x' }
    Object.assign(l.kampf!.gegner[0]!, { frost: 2 })
    const s = g.tab()
    s.beginneLauf(l)
    expect(geladen(g.tab())).toMatchObject({ modus: 'x', kampf: { gegner: [{ frost: 2 }] } })
  })

  it('Gesehenes landet beim Speichern in der Sammlung', () => {
    const s = g.tab()
    s.beginneLauf(imKampf())
    expect(s.fortschritt().gesehen).toEqual({ karten: ['start'], relikte: ['startR'], maschinen: ['mixer'] })
  })
})

describe('Unbrauchbare Stände', () => {
  const lege = (aendere: (l: Record<string, never>) => void) => {
    const l = JSON.parse(JSON.stringify(imKampf()))
    aendere(l)
    g.daten.set(SCHLUESSEL.lauf, JSON.stringify({ zaehler: 3, lauf: l }))
    return g.tab().ladeLauf()
  }

  it('die Vorlage selbst ist gültig', () => {
    expect(lege(() => {})).toHaveProperty('lauf')
  })

  it('abgeschnitten an jeder Stelle: verworfen, nie abgestürzt', () => {
    const ganz = JSON.stringify({ zaehler: 1, lauf: imKampf() })
    for (let n = 0; n < ganz.length; n += 7) {
      g.daten.set(SCHLUESSEL.lauf, ganz.slice(0, n))
      expect(g.tab().ladeLauf()).toEqual({ verworfen: 'beschaedigt' })
    }
  })

  it.each(['null', '3', '"x"', '[]', '{}', '{"zaehler":1}', '{"lauf":{}}', '{"zaehler":1,"lauf":[]}'])(
    'fremder Inhalt %s',
    (roh) => {
      g.daten.set(SCHLUESSEL.lauf, roh)
      expect(g.tab().ladeLauf()).toEqual({ verworfen: 'beschaedigt' })
    },
  )

  it('ein beschädigter Stand meldet sich nur einmal', () => {
    g.daten.set(SCHLUESSEL.lauf, '{')
    const s = g.tab()
    expect(s.ladeLauf()).toEqual({ verworfen: 'beschaedigt' })
    expect(s.ladeLauf()).toBeNull()
    expect(g.tab().ladeLauf()).toBeNull()
  })

  it('ältere Fassung', () => {
    expect(lege((l) => Object.assign(l, { v: FASSUNG - 1 }))).toEqual({ verworfen: 'aelter' })
  })

  it('eine neuere Fassung wird nicht geladen, aber auch nicht gelöscht', () => {
    expect(lege((l) => Object.assign(l, { v: FASSUNG + 1 }))).toEqual({ verworfen: 'neuer' })
    expect(g.lies('lauf').lauf.v).toBe(FASSUNG + 1)
  })

  it('jedes fehlende Pflichtfeld fällt auf, in jeder Tiefe', () => {
    const freiwillig = ['kostenJetzt', 'eingesaugt', 'plus', 'je', 'mal', 'abschluss', 'sonst', 'z:biss:0']
    const zustaende = ['biss', 'decke']
    const pfade: string[][] = []
    const sammle = (x: unknown, pfad: string[]) => {
      if (typeof x !== 'object' || x === null) return
      for (const [k, w] of Object.entries(x)) {
        if (!Array.isArray(x) && !freiwillig.includes(k) && !zustaende.includes(k)) pfade.push([...pfad, k])
        sammle(w, [...pfad, k])
      }
    }
    sammle(imKampf(), [])
    expect(pfade.length).toBeGreaterThan(150)
    const durchgerutscht = pfade.filter((pfad) => {
      const r = lege((l) => {
        const eltern = pfad.slice(0, -1).reduce((o: Record<string, never>, k) => o[k]!, l)
        delete eltern[pfad.at(-1)!]
      })
      return !r || !('verworfen' in r)
    })
    expect(durchgerutscht).toEqual([])
  })

  it.each<[string, (l: Record<string, never>) => void]>([
    ['Zahl als Text', (l) => Object.assign(l, { kraft: '72' })],
    ['NaN wird in JSON zu null', (l) => Object.assign(l, { knochen: null })],
    ['Deck kein Feld', (l) => Object.assign(l, { deck: {} })],
    ['Karte null', (l) => Object.assign(l, { deck: [null] })],
    ['Kartennummer', (l) => Object.assign(l['deck'][0]!, { nr: 'eins' })],
    ['Ausbau', (l) => Object.assign(l['deck'][0]!, { plus: 1 })],
    ['Kosten', (l) => Object.assign(l['kampf']['hand'][0]!, { kostenJetzt: 'gratis' })],
    ['Zufall', (l) => Object.assign(l['zufall'], { kampf: 'x' })],
    ['Weg', (l) => Object.assign(l['weg']['knoten'][0]!, { nach: ['1'] })],
    ['Zustand', (l) => Object.assign(l['kampf']['zustaende'], { biss: true })],
    ['Schaden', (l) => Object.assign(l['kampf']['rest'][0]!['tu'][0]!['wert'], { n: 'viel' })],
    ['Wahl', (l) => Object.assign(l['kampf']['wahl'], { nrn: 1 })],
    ['Eingesaugt', (l) => Object.assign(l['kampf']['gegner'][0]!['eingesaugt'], { karten: [7] })],
    ['Kampf ohne Kampf', (l) => Object.assign(l, { kampf: null })],
    ['Lohn ohne Lohn', (l) => Object.assign(l, { phase: 'lohn' })],
    ['Kennung', (l) => Object.assign(l, { kennung: 5 })],
    [
      'Deckwahl ohne Karte',
      (l) => Object.assign(l, { wahl: { tat: 'ausbauen', nrn: [999], anzahl: 1, abbrechbar: true } }),
    ],
  ])('falscher Typ: %s', (_, aendere) => {
    expect(lege(aendere)).toEqual({ verworfen: 'beschaedigt' })
  })

  const gegner = (d: object) => (l: Record<string, never>) => Object.assign(l['kampf']['gegner'][0]!, d)
  it.each<[string, (l: Record<string, never>) => void]>([
    ['negative Kraft', (l) => Object.assign(l, { kraft: -4 })],
    ['halbe Kraft', (l) => Object.assign(l, { kraft: 12.5 })],
    ['keine Kraft im Ganzen', (l) => Object.assign(l, { maxKraft: 0 })],
    ['Knochen ohne Ende', (l) => Object.assign(l, { knochen: 1e12 })],
    ['Schulden', (l) => Object.assign(l, { knochen: -1 })],
    ['halbe Reihe', (l) => Object.assign(l, { reihe: 2.5 })],
    ['Akt null', (l) => Object.assign(l, { akt: 0 })],
    ['negative Stufe', (l) => Object.assign(l, { stufe: -1 })],
    ['Endlos rückwärts', (l) => Object.assign(l, { endlos: -2 })],
    ['Zufall ausserhalb', (l) => Object.assign(l['zufall'], { weg: 2 ** 32 })],
    ['Zähler', (l) => Object.assign(l['zaehler'], { reihen: -5 })],
    ['Maschine mit negativer Kraft', gegner({ kraft: -1 })],
    ['Maschine mit riesiger Kraft', gegner({ maxKraft: 1e300 })],
    ['halber Schutz', (l) => Object.assign(l['kampf'], { schutz: 0.5 })],
    ['Zustand gebrochen', (l) => Object.assign(l['kampf']['zustaende'], { biss: 1.5 })],
    ['Anzahl ohne Ende', (l) => Object.assign(l['kampf']['wahl'], { anzahl: 1e9 })],
    ['Schaden ohne Ende', (l) => Object.assign(l['kampf']['rest'][0]!['tu'][0]!['wert'], { n: 1e9 })],
  ])('ausserhalb des Möglichen: %s', (_, aendere) => {
    expect(lege(aendere)).toEqual({ verworfen: 'beschaedigt' })
  })

  it.each<[string, object]>([
    ['Stufe', { stufe: 11 }],
    ['Akt', { akt: 4 }],
  ])('%s höher als bekannt: vielleicht eine neuere Fassung, bleibt liegen', (_, d) => {
    expect(lege((l) => Object.assign(l, d))).toEqual({ verworfen: 'unbekannt' })
    expect(g.lies('lauf').lauf).not.toBeNull()
  })

  it.each<[string, (l: Record<string, never>) => void]>([
    ['Karte', (l) => Object.assign(l['deck'][0]!, { id: 'fort' })],
    ['geerbter Name', (l) => Object.assign(l['deck'][0]!, { id: 'constructor' })],
    ['Karte in der Hand', (l) => Object.assign(l['kampf']['hand'][0]!, { id: 'fort' })],
    ['Relikt', (l) => Object.assign(l['relikte'][0]!, { id: 'fort' })],
    ['Maschine', (l) => Object.assign(l['kampf']['gegner'][0]!, { id: 'fort' })],
    ['Handlung', (l) => Object.assign(l['kampf']['gegner'][0]!, { absicht: { zug: 'fort' } })],
    ['Zustand', (l) => Object.assign(l['kampf']['zustaende'], { fort: 1 })],
    ['Leckerli', (l) => Object.assign(l, { leckerli: ['fort', null, null] })],
    ['Held', (l) => Object.assign(l, { held: 'gaius' })],
    ['Boss', (l) => Object.assign(l['weg'], { boss: 'fort' })],
    ['Phase', (l) => Object.assign(l, { phase: 'picknick' })],
    ['eigene Wirkung', (l) => Object.assign(l['kampf']['rest'][0]!['tu'][2]!['sonst'][0]!, { id: 'fort' })],
    ['Baustein', (l) => Object.assign(l['kampf']['rest'][0]!['tu'][0]!, { t: 'vergraben' })],
  ])('unbekannter Inhalt: %s. Er kann von einer neueren Fassung stammen und bleibt liegen', (_, aendere) => {
    expect(lege(aendere)).toEqual({ verworfen: 'unbekannt' })
    expect(g.lies('lauf').lauf).not.toBeNull()
  })

  it('danach lässt sich ein neuer Lauf beginnen', () => {
    g.daten.set(SCHLUESSEL.lauf, JSON.stringify({ zaehler: 3, lauf: { v: 99 } }))
    const s = g.tab()
    s.ladeLauf()
    expect(s.beginneLauf(lauf()).stand).toBe('gut')
    expect(geladen(g.tab()).seed).toBe('TEST')
  })
})

describe('Speicher voll, gesperrt oder nicht vorhanden', () => {
  it('voll: Das Spiel läuft weiter, ein Hinweis kommt genau einmal', () => {
    const s = g.tab()
    const l = s.beginneLauf(lauf()).lauf
    expect(s.hinweis()).toBeNull()
    g.fehler.schreiben = quota()
    expect(s.speichereLauf(mitKnochen(l, 7))).toBe('nurHier')
    s.speichereLauf(mitKnochen(l, 8))
    expect(s.hinweis()).toBe('voll')
    expect(s.hinweis()).toBeNull()
    expect(geladen(s).knochen).toBe(8)
    s.aendereFortschritt(einfuehrungGesehen)
    expect(s.fortschritt().einfuehrung).toBe(true)
    s.setzeEinstellungen({ musik: false })
    expect(s.einstellungen().musik).toBe(false)
  })

  it('wieder Platz: Der nächste Befehl sichert alles Aufgelaufene', () => {
    const s = g.tab()
    g.fehler.schreiben = quota()
    const l = s.beginneLauf(lauf()).lauf
    s.aendereFortschritt(einfuehrungGesehen)
    g.fehler = {}
    expect(s.speichereLauf(l)).toBe('gut')
    expect(geladen(g.tab())).toEqual(l)
    expect(g.tab().fortschritt()).toMatchObject({ einfuehrung: true, gesehen: { karten: ['start'] } })
  })

  it('Aufgelaufenes ergänzt, was ein anderer Tab inzwischen gespeichert hat', () => {
    const [a, b] = [g.tab(), g.tab()]
    g.fehler.schreiben = quota()
    a.aendereFortschritt((f) => merkeGesehen(f, { karten: ['a'] }))
    g.fehler = {}
    b.aendereFortschritt((f) => merkeGesehen(f, { karten: ['b'] }))
    expect(a.fortschritt().gesehen.karten).toEqual(['b', 'a'])
    a.aendereFortschritt(einfuehrungGesehen)
    expect(g.lies('fortschritt').gesehen.karten).toEqual(['b', 'a'])
  })

  it.each<[string, () => Ablage]>([
    [
      'Zugriff verboten',
      () => {
        throw gesperrt()
      },
    ],
    ['nicht vorhanden', () => undefined as unknown as Ablage],
  ])('%s: ein ganzer Lauf geht trotzdem', (_, ablage) => {
    const s = erstelleSpeicher({ ablage, fenster: new EventTarget() })
    expect(s.ladeLauf()).toBeNull()
    const { lauf: l, stand } = s.beginneLauf(lauf())
    expect(stand).toBe('nurHier')
    expect(geladen(s)).toEqual(l)
    const e = { ...l, phase: 'niederlage' as const, zaehler: { ...l.zaehler, reihen: 4 } }
    s.speichereLauf(e)
    expect(s.beendeLauf(e, 5)).toMatchObject({ gezaehlt: true, punkte: 20 })
    expect(s.beendeLauf(e, 5)).toMatchObject({ gezaehlt: false })
    expect(s.fortschritt().punkte).toBe(20)
    expect(s.verwerfeLauf()).toBe('nurHier')
    expect(s.ladeLauf()).toBeNull()
    expect(s.hinweis()).toBe('gesperrt')
    expect(s.hinweis()).toBeNull()
  })

  it('mitten im Spiel gesperrt: Fortschritt und Lauf bleiben im Tab', () => {
    const s = g.tab()
    const l = s.beginneLauf(lauf()).lauf
    s.aendereFortschritt(einfuehrungGesehen)
    g.fehler = { lesen: gesperrt(), schreiben: gesperrt() }
    expect(s.speichereLauf(mitKnochen(l, 3))).toBe('nurHier')
    expect(geladen(s).knochen).toBe(3)
    expect(s.fortschritt().einfuehrung).toBe(true)
  })

  it('ohne Angaben nimmt er localStorage des Browsers und verträgt, dass es fehlt', () => {
    vi.stubGlobal('localStorage', undefined)
    expect(() => erstelleSpeicher().ladeLauf()).not.toThrow()
    vi.unstubAllGlobals()
  })
})

describe('Lesen scheitert, Schreiben ginge', () => {
  const nurLesenZu = () => {
    g.fehler = { lesen: gesperrt() }
  }

  it('der Fortschritt wird nicht mit einem leeren überschrieben, die Änderung kommt später dazu', () => {
    g.tab().aendereFortschritt((f) => ({ ...f, punkte: 500 }))
    nurLesenZu()
    const s = g.tab()
    s.aendereFortschritt(einfuehrungGesehen)
    s.setzeEinstellungen({ musik: false })
    expect(g.lies('fortschritt')).toMatchObject({ punkte: 500, einfuehrung: false })
    expect(g.lies('einstellungen')).toBeNull()
    expect(s.fortschritt().einfuehrung).toBe(true)
    g.fehler = {}
    s.aendereFortschritt((f) => f)
    expect(g.lies('fortschritt')).toMatchObject({ punkte: 500, einfuehrung: true })
  })

  it('der Zwischenstand bleibt im Tab und wird gespeichert, sobald Lesen wieder geht', () => {
    const s = g.tab()
    const l = s.beginneLauf(lauf()).lauf
    nurLesenZu()
    expect(s.speichereLauf(mitKnochen(l, 5))).toBe('nurHier')
    expect(g.lies('lauf').lauf.knochen).toBe(60)
    expect(geladen(s).knochen).toBe(5)
    g.fehler = {}
    expect(s.speichereLauf(mitKnochen(l, 6))).toBe('gut')
    expect(g.lies('lauf').lauf.knochen).toBe(6)
  })

  it('war schon beim Start nichts lesbar, bleibt ein vorhandener Lauf stehen', () => {
    g.tab().beginneLauf(lauf('ALT'))
    nurLesenZu()
    const s = g.tab()
    expect(s.ladeLauf()).toBeNull()
    const neu = s.beginneLauf(lauf('NEU'))
    expect(neu.stand).toBe('nurHier')
    g.fehler = {}
    expect(s.speichereLauf(neu.lauf)).toBe('ueberholt')
    expect(g.lies('lauf').lauf.seed).toBe('ALT')
  })
})

describe('Schreiben ohne ladeLauf', () => {
  it('ersetzt keinen vorhandenen Lauf und meldet sich mit einem eigenen Stand', () => {
    const l = g.tab().beginneLauf(lauf('ALT')).lauf
    const gemeldet = vi.fn()
    const s = g.tab(gemeldet)
    s.fenster.dispatchEvent(new Event('pageshow'))
    expect(s.beginneLauf(lauf('NEU')).stand).toBe('ungeladen')
    expect(s.speichereLauf(l)).toBe('ungeladen')
    expect(s.verwerfeLauf()).toBe('ungeladen')
    expect(s.beendeLauf(l, 1)).toBeNull()
    expect(s.ueberholt()).toBe(false)
    expect(gemeldet).not.toHaveBeenCalled()
    expect(geladen(s).seed).toBe('ALT')
    expect(s.beginneLauf(lauf('NEU')).stand).toBe('gut')
  })
})

describe('Zwei Tabs', () => {
  /** Zwei Tabs mit demselben Lauf */
  const zwei = (stumm: boolean) => {
    const gemeldet = vi.fn()
    const a = g.tab()
    const l = a.beginneLauf(lauf()).lauf
    const b = g.tab(gemeldet)
    b.ladeLauf()
    g.stumm = stumm
    return { a, b, l, gemeldet }
  }

  it.each([true, false])('der ältere Stand überschreibt den neueren nie (ohne Ereignisse: %s)', (stumm) => {
    const { a, b, l, gemeldet } = zwei(stumm)
    a.speichereLauf(mitKnochen(l, 1))
    expect(b.speichereLauf(mitKnochen(l, 2))).toBe('ueberholt')
    expect(b.speichereLauf(mitKnochen(l, 3))).toBe('ueberholt')
    expect(b.verwerfeLauf()).toBe('ueberholt')
    expect(b.beginneLauf(lauf()).stand).toBe('ueberholt')
    expect(g.lies('lauf').lauf.knochen).toBe(1)
    expect(gemeldet).toHaveBeenCalledTimes(1)
  })

  it('das Ereignis meldet es sofort, ohne eigenen Befehl', () => {
    const { a, b, l, gemeldet } = zwei(false)
    expect(b.ueberholt()).toBe(false)
    a.speichereLauf(mitKnochen(l, 1))
    expect(b.ueberholt()).toBe(true)
    expect(gemeldet).toHaveBeenCalledTimes(1)
    expect(a.ueberholt()).toBe(false)
  })

  it('ein aufgeweckter Tab merkt es beim Zurückkehren', () => {
    const { a, b, l, gemeldet } = zwei(true)
    a.speichereLauf(mitKnochen(l, 1))
    expect(gemeldet).not.toHaveBeenCalled()
    b.fenster.dispatchEvent(new Event('visibilitychange'))
    expect(gemeldet).toHaveBeenCalledTimes(1)
  })

  it('verschränkt: Wer den neueren Stand lädt, spielt weiter, der andere ist überholt', () => {
    const { a, b, l } = zwei(true)
    for (let i = 0; i < 4; i++) {
      const [dran, alt] = i % 2 ? [a, b] : [b, a]
      const stand = i === 0 ? l : geladen(dran)
      expect(stand.knochen).toBe(i === 0 ? 60 : i)
      expect(dran.speichereLauf(mitKnochen(stand, i + 1))).toBe('gut')
      expect(alt.speichereLauf(mitKnochen(l, 99))).toBe('ueberholt')
      expect(alt.ueberholt()).toBe(true)
    }
    expect(g.lies('lauf').lauf.knochen).toBe(4)
  })

  it('verwirft ein Tab den Lauf, holt der andere ihn nicht zurück', () => {
    const { a, b, l } = zwei(true)
    a.verwerfeLauf()
    expect(b.speichereLauf(l)).toBe('ueberholt')
    expect(b.ladeLauf()).toBeNull()
  })

  it('zwei neue Läufe zugleich: Der zweite muss erst laden', () => {
    const [a, b] = [g.tab(), g.tab()]
    expect([a.ladeLauf(), b.ladeLauf()]).toEqual([null, null])
    g.stumm = true
    a.beginneLauf(lauf('AAA'))
    expect(b.beginneLauf(lauf('BBB')).stand).toBe('ueberholt')
    expect(geladen(b).seed).toBe('AAA')
    expect(b.beginneLauf(lauf('BBB')).stand).toBe('gut')
  })

  it('ein beendeter Lauf zählt einmal, der überholte Tab zählt gar nicht', () => {
    const { a, b, l } = zwei(true)
    const sieg: Lauf = { ...l, phase: 'sieg' }
    a.speichereLauf(sieg)
    expect(b.beendeLauf({ ...l, phase: 'niederlage' }, 1)).toBeNull()
    expect(a.beendeLauf(sieg, 1)).toMatchObject({ gezaehlt: true })
    expect(b.beendeLauf(geladen(b), 2)).toMatchObject({ gezaehlt: false })
    expect(a.fortschritt()).toMatchObject({ punkte: 100, helden: { ronja: { laeufe: 1, siege: 1 } } })
  })

  it('Fortschritt wird zusammengeführt', () => {
    const [a, b] = [g.tab(), g.tab()]
    a.fortschritt()
    b.fortschritt()
    a.aendereFortschritt((f) => merkeGesehen(f, { karten: ['a'] }))
    b.aendereFortschritt((f) => merkeGesehen(f, { karten: ['b'], relikte: ['r'] }))
    a.aendereFortschritt(einfuehrungGesehen)
    expect(b.fortschritt()).toMatchObject({
      einfuehrung: true,
      gesehen: { karten: ['a', 'b'], relikte: ['r'] },
    })
  })

  it('Browserdaten gelöscht: Der offene Tab spielt weiter', () => {
    const { b, l } = zwei(true)
    g.daten.clear()
    expect(b.speichereLauf(l)).toBe('gut')
  })
})

describe('Fortschritt und Einstellungen', () => {
  it('ein unlesbarer Fortschritt beginnt neu und sagt es', () => {
    g.daten.set(SCHLUESSEL.fortschritt, '{"punkte":12')
    const s = g.tab()
    expect(s.fortschritt().punkte).toBe(0)
    expect(s.hinweis()).toBe('fortschrittDefekt')
  })

  it('der Rohtext bleibt erhalten, bevor etwas darüber kommt', () => {
    g.daten.set(SCHLUESSEL.fortschritt, '{"punkte":12')
    const s = g.tab()
    s.aendereFortschritt(einfuehrungGesehen)
    expect(g.daten.get(SCHLUESSEL.fortschrittDefekt)).toBe('{"punkte":12')
    expect(g.lies('fortschritt').einfuehrung).toBe(true)
  })

  it('auch gerettete Felder werden gemeldet und der Rohtext abgelegt', () => {
    const roh = JSON.stringify({ v: 1, punkte: 70, letzte: [null] })
    g.daten.set(SCHLUESSEL.fortschritt, roh)
    const s = g.tab()
    expect(s.fortschritt().punkte).toBe(70)
    expect(s.hinweis()).toBe('fortschrittDefekt')
    s.aendereFortschritt(einfuehrungGesehen)
    s.aendereFortschritt((f) => ({ ...f, punkte: 80 }))
    expect(g.daten.get(SCHLUESSEL.fortschrittDefekt)).toBe(roh)
    expect(g.lies('fortschritt')).toMatchObject({ punkte: 80, letzte: [] })
    expect(g.tab().hinweis()).toBeNull()
  })

  it('ein heiler Fortschritt wird nie als defekt abgelegt', () => {
    const s = g.tab()
    const { lauf: l } = s.beginneLauf(lauf())
    s.beendeLauf(l, 1)
    g.tab().aendereFortschritt(einfuehrungGesehen)
    expect(g.daten.has(SCHLUESSEL.fortschrittDefekt)).toBe(false)
  })

  it('beendeLauf reicht die Obergrenze der Stufen durch', () => {
    const s = g.tab()
    const { lauf: l } = s.beginneLauf({ ...lauf(), stufe: 5 })
    expect(s.beendeLauf({ ...l, phase: 'sieg' }, 1, 10)).toMatchObject({ stufe: 6 })
  })

  it('wird er im Spiel unlesbar, gilt der letzte gute Stand', () => {
    const s = g.tab()
    s.aendereFortschritt((f) => ({ ...f, punkte: 40 }))
    g.daten.set(SCHLUESSEL.fortschritt, '[]')
    s.aendereFortschritt(einfuehrungGesehen)
    expect(g.lies('fortschritt')).toMatchObject({ punkte: 40, einfuehrung: true })
  })

  it('den Fortschritt einer neueren Fassung liest er, schreibt ihn aber nie', () => {
    const neu = JSON.stringify({ v: 99, punkte: 500, gesehen: { karten: ['x'] } })
    g.daten.set(SCHLUESSEL.fortschritt, neu)
    const s = g.tab()
    s.aendereFortschritt(einfuehrungGesehen)
    expect(s.fortschritt()).toMatchObject({ punkte: 500, einfuehrung: true })
    expect(g.daten.get(SCHLUESSEL.fortschritt)).toBe(neu)
    expect(s.hinweis()).toBe('neuereFassung')
  })

  it('Einstellungen: Vorgaben, einzeln änderbar, falsche Werte einzeln ersetzt, Unbekanntes bleibt', () => {
    const s = g.tab()
    const vorgabe = {
      musik: true,
      klaenge: true,
      schnell: false,
      hinweise: true,
      wenigerBewegung: 'system',
    }
    expect(s.einstellungen()).toEqual(vorgabe)
    g.daten.set(
      SCHLUESSEL.einstellungen,
      JSON.stringify({ musik: 'laut', klaenge: false, wenigerBewegung: 'vielleicht', sprache: 'de' }),
    )
    expect(s.einstellungen()).toEqual({ ...vorgabe, klaenge: false, sprache: 'de' })
    g.tab().setzeEinstellungen({ schnell: true, wenigerBewegung: 'an' })
    s.setzeEinstellungen({ musik: false })
    expect(g.lies('einstellungen')).toEqual({
      musik: false,
      klaenge: false,
      schnell: true,
      hinweise: true,
      wenigerBewegung: 'an',
      sprache: 'de',
    })
  })

  it('alle Schlüssel tragen den Namen des Spiels', () => {
    expect(Object.values(SCHLUESSEL)).toEqual([
      'ronja-blechbeisser:lauf',
      'ronja-blechbeisser:fortschritt',
      'ronja-blechbeisser:fortschritt-defekt',
      'ronja-blechbeisser:einstellungen',
    ])
  })
})
