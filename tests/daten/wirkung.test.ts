// Text und Wirkung stimmen überein: Jede Karte, jedes Leckerli, jede Handlung und jede Möglichkeit läuft in der echten
// Engine, und was geschieht, wird mit den Zahlen im erzeugten Text verglichen.
import { afterEach, describe, expect, it } from 'vitest'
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
  eigenschaften,
  kartentext,
  kurzzahl,
  leckerlitext,
  moeglichkeitstext,
  zustandstext,
} from '../../src/daten/kartentext.ts'
import { erlaubt, neuerLauf, tu } from '../../src/sim/lauf.ts'
import { entfernKosten } from '../../src/sim/orte.ts'
import type { Ereignis, Lauf } from '../../src/sim/typen.ts'
import { pruefeLauf } from '../../src/ui/laufpruefung.ts'
import { type Probe, probe } from '../sim/hilfe-kampf.ts'
import { gemeinsame } from './herkunft.ts'

const echte = <T extends { id: string; name: string }>(tafel: Record<string, T>) =>
  Object.values(tafel).filter((d) => d.name !== d.id)
const summe = (liste: number[]) => liste.reduce((a, b) => a + b, 0)

/** Die Zahl vor (oder in) einem Muster, 0 ohne Treffer. «jetzt» gewinnt, «3× 5» wird ausgerechnet. */
function zahlVor(text: string, wort: string): number {
  const satz = text.split(/(?<=\.) /).find((s) => /\d/.test(s) && new RegExp(wort).test(s)) ?? ''
  const jetzt = new RegExp(`${wort}[^(]*\\(jetzt (\\d+)\\)`).exec(satz)
  if (jetzt) return Number(jetzt[1])
  const m = new RegExp(`(?:(\\d+)× )?(\\d+) ${wort}`).exec(satz)
  return m ? Number(m[1] ?? 1) * Number(m[2]) : 0
}
/** Lässt weg, was gerade nicht gilt. */
function gueltig(text: string, inFahrt: boolean, mitSchutz: boolean): string {
  text = text.replace(/Zugende auf der Hand: [^.]*\./, '')
  const haken = /^(\d+) Schutz, in Fahrt (\d+)\.$/.exec(text)
  if (haken) return `${inFahrt ? haken[2] : haken[1]} Schutz.`
  // In den Lagen hier ist nie ein Ziel matt: Es gilt «Sonst».
  text = text.replace(/Ist das Ziel Matt: [^.]*\. Sonst: /, '')
  // «Mit Schutz: … Sonst: …»
  const wahl = /(In Fahrt|Mit Schutz): (.*?) Sonst: ([^.]*\.)/
  text = text.replace(wahl, (_, wann: string, ja: string, nein: string) =>
    (wann === 'In Fahrt' ? inFahrt : mitSchutz) ? ja : nein,
  )
  // Hier ist es immer die erste Karte des Zugs, und mehr als die Hälfte der Kraft ist noch da.
  text = text.replace(/Als erste Karte im Zug: (.*?) Sonst: [^.]*\./, '$1')
  text = text.replace(/Unter 50 % Kraft: .*? Sonst: /, '')
  return inFahrt ? text.replace('In Fahrt: ', '') : text.replace(/In Fahrt: [^.]*\./, '')
}

const grosse = (o: Parameters<typeof probe>[0]): Probe => {
  const p = probe(o)
  for (const g of p.k.gegner) g.kraft = g.maxKraft = 1000
  return p
}
const verlust = (p: Probe, nr: number) =>
  summe(p.finde('schaden').map((e) => (e.wer === nr ? e.kraft + e.schutz : 0)))
const angelegt = (p: Probe, wer: 'held' | number, z: string) =>
  summe(p.finde('zustand').map((e) => (e.wer === wer && e.z === z && e.n > 0 ? e.n : 0)))

const LAGEN: Record<string, Parameters<typeof probe>[0]> = {
  ruhig: {},
  Schwung: { schwung: 6, schutz: 7 },
  gestärkt: { schwung: 5, schutz: 13, zustaende: { biss: 3, flink: 2 } },
  geschwächt: { schwung: 9, schutz: 4, zustaende: { biss: 1, matt: 1, zerzaust: 1 } },
}

describe('Karten', () => {
  const spielbar = gemeinsame(KARTEN).filter((k) => k.kosten !== null)

  it.each(spielbar.flatMap((k) => [k.id, `${k.id}+`]))('%s wirkt, wie es dasteht', (name) => {
    const plus = name.endsWith('+')
    const id = name.replace('+', '')
    for (const [lage, o] of Object.entries(LAGEN))
      for (const ziel of [{}, { markiert: 2 }, { ausweichen: 1 }])
        for (const wieviele of [1, 2]) {
          const p = grosse({
            ...o,
            gegner: Array<string>(wieviele).fill('puppe'),
            hand: [name, 'ducken'],
            zug: Array<string>(12).fill('ducken'),
            ablage: ['schnapper', 'ducken'],
            puste: 5,
            kraft: 40,
          })
          // Gleiche Zustände an allen: Dann gilt eine Zahl für jede, auch bei zufälligen Zielen.
          for (const g of p.g) Object.assign(g.zustaende, ziel)
          const { nr } = p.g0
          const vorher = p.k.schwung
          const def = karte(id, plus)
          const roh = kartentext(def, plus, p.l, nr).map(alsText)
          const text = roh.map((z) => gueltig(z, vorher >= 5, p.k.schutz > 0)).join(' ')
          const kurz = kurzzahl(def, plus, p.l, nr)
          const wo = `${name}, ${lage}, ${JSON.stringify(ziel)}, ${wieviele}: ${text}`
          p.spiele(id, p.g0)
          if (p.k.wahl) {
            const { nrn, tat } = p.k.wahl
            expect(p.tu({ art: 'waehle', nrn: nrn.slice(0, 1) }), wo).toBe(true)
            if (tat === 'abwerfen')
              expect(
                p.finde('abgeworfen').map((e) => e.nr),
                wo,
              ).toContain(nrn[0])
            else if (tat === 'verbrauchen')
              expect(
                p.finde('verbraucht').map((e) => e.nr),
                wo,
              ).toContain(nrn[0])
            else
              expect(
                p.k.hand.map((c) => c.nr),
                wo,
              ).toContain(nrn[0])
          }
          const gezogen = p.finde('gezogen').length
          const talent = def.art === 'talent'

          const schaden = summe(p.k.gegner.map((g) => verlust(p, g.nr)))
          // Ohne genanntes Ziel rechnet ein Text «an alle» oder «an zufällige» nur mit dem Helden; hier ist es genannt.
          const soll = talent ? 0 : zahlVor(text, 'Schaden')
          expect(schaden, wo).toBe(text.includes('an alle') ? soll * wieviele : soll)
          if (kurz?.art === 'schaden') expect(kurz.wert * kurz.mal, wo).toBe(soll)

          const schutz = summe(p.finde('schutz').map((e) => e.n))
          const sollSchutz = talent || text.includes('halber Schutz') ? 0 : zahlVor(text, 'Schutz')
          expect(schutz, wo).toBe(sollSchutz)
          if (kurz?.art === 'schutz') expect(kurz.wert, wo).toBe(sollSchutz)

          expect(gezogen, wo).toBe(
            Number(/ziehe (\d+) Karte[^(]*(?:\(jetzt (\d+)\))?/i.exec(text)?.slice(1).findLast(Boolean) ?? 0),
          )
          expect(summe(p.finde('heilen').map((e) => e.n)), wo).toBe(zahlVor(text, 'Kraft'))
          const puste = summe(p.finde('puste').map((e) => Math.max(0, e.n)))
          expect(puste, wo).toBe(talent ? 0 : zahlVor(text, 'Puste\\.'))

          const entladen = text.startsWith('Entladen')
          const dazu = entladen || talent ? 0 : zahlVor(text, 'Schwung')
          expect(p.k.schwung, wo).toBe(entladen ? 0 : Math.min(10, vorher + dazu + 1))

          for (const z of Object.values(ZUSTAENDE)) {
            if (!z.erklaerung || talent) continue
            const n = zahlVor(text, z.name)
            const alle = new RegExp(`${z.name}( und \\d+ \\p{L}+)? an alle`, 'u').test(text)
            p.k.gegner.forEach((g, i) => {
              const trifft = z.art === 'schlecht' && (alle || i === 0)
              expect(angelegt(p, g.nr, z.id), `${wo} ${z.id}`).toBe(trifft ? n : 0)
            })
            expect(angelegt(p, 'held', z.id), `${wo} ${z.id}`).toBe(z.art === 'gut' ? n : 0)
          }

          const wohin = p.k.verbraucht.some((c) => c.id === id)
            ? 'verbraucht'
            : p.k.ablage.some((c) => c.id === id)
              ? 'ablage'
              : 'weg'
          const weg = eigenschaften(def, plus).includes('verbraucht')
          expect(wohin, wo).toBe(talent ? 'weg' : weg ? 'verbraucht' : 'ablage')
          if (talent) expect(Object.keys(p.k.zustaende).length, wo).toBeGreaterThan(0)
        }
  })

  it('Tennisball: Die Zahl auf der Karte stimmt auch beim ersten Angriff', () => {
    for (const k of spielbar.filter((x) => x.art === 'angriff')) {
      const p = grosse({ relikte: ['tennisball'], hand: [k.id], schwung: 4, schutz: 5 })
      const text = kartentext(k, false, p.l)
        .map((zeile) => gueltig(alsText(zeile), false, true))
        .join(' ')
      p.spiele(k.id)
      // Feste Treffer nennen die Zahl je Treffer, der Zuschlag gilt nur für den ersten.
      const mehr = /^\d+× /.test(text) ? 10 : 0
      expect(verlust(p, p.g0.nr), text).toBe(zahlVor(text, 'Schaden') + mehr)
    }
  })

  it('Folgen für später: Einrollen, Antäuschen, Ruf: Ava, Ruf: Tschiggi', () => {
    const ein = grosse({ hand: ['einrollen'] })
      .spiele('einrollen')
      .zugEnde()
    expect(ein.k.puste).toBe(4)
    const taeuschung = grosse({ hand: ['kurzAntaeuschen', 'pirouette'], schwung: 7 })
    expect(taeuschung.spiele('kurzAntaeuschen').spiele('pirouette').k.schwung).toBe(4)
    const ava = grosse({ hand: ['rufAva', 'schnapper'] })
      .spiele('rufAva')
      .spiele('schnapper')
    expect(verlust(ava, ava.g0.nr)).toBe(12)
    const tschiggi = grosse({ hand: ['rufTschiggi'], ablage: ['rempler', 'ducken'] }).spiele('rufTschiggi')
    tschiggi.waehle('rempler').spiele('rempler')
    expect(tschiggi.k.puste).toBe(2)
  })

  it('Vorfreude bringt Puste und Karte erst im nächsten Zug', () => {
    const p = grosse({ hand: ['vorfreude'], zug: Array<string>(14).fill('ducken') }).spiele('vorfreude')
    expect([p.k.puste, p.k.hand.length]).toEqual([2, 0])
    expect([p.zugEnde().k.puste, p.k.hand.length]).toEqual([4, 6])
    expect([p.zugEnde().k.puste, p.k.hand.length]).toEqual([3, 5])
  })

  it('Erster sein: 13, danach 6; die grosse Zahl auf der Karte wechselt mit', () => {
    const p = grosse({ hand: ['ersterSein', 'ersterSein'] })
    const kurz = () => kurzzahl(p.k.hand[0]!, false, p.l)
    expect(kurz()).toMatchObject({ art: 'schaden', wert: 13 })
    p.spiele('ersterSein')
    expect(kurz()).toMatchObject({ art: 'schaden', wert: 6 })
    expect(p.spiele('ersterSein').g0.kraft).toBe(1000 - 13 - 6)
  })

  it.each([
    [35, 8, 5, 0],
    [36, 3, 3, 1],
  ])('Halbe Portion und Letzte Reserve mit %i von 72 Kraft', (kraft, schutz, puste, karten) => {
    const p = grosse({ hand: ['halbePortion', 'letzteReserve'], zug: ['ducken'], kraft })
    expect(kurzzahl(p.k.hand[0]!, false, p.l)).toMatchObject({ art: 'schutz', wert: schutz })
    expect(p.spiele('halbePortion').k.schutz).toBe(schutz)
    p.spiele('letzteReserve')
    expect([p.k.puste, p.k.hand.length, p.ids('verbraucht')]).toEqual([puste, karten, ['letzteReserve']])
  })

  it('Aufräumen: Die gewählte Karte ist weg, auch ohne andere Karte heilt es', () => {
    const p = grosse({ hand: ['aufraeumen', 'russ', 'ducken'], kraft: 40 }).spiele('aufraeumen')
    expect([p.l.kraft, p.k.wahl?.nrn.length]).toEqual([40, 2])
    p.waehle('russ')
    expect([p.l.kraft, p.ids('hand'), p.ids('verbraucht')]).toEqual([42, ['ducken'], ['russ', 'aufraeumen']])
    expect(grosse({ hand: ['aufraeumen+'], kraft: 40 }).spiele('aufraeumen').l.kraft).toBe(44)
  })

  it('Unschuldsblick reisst allen den Schutz weg', () => {
    const p = grosse({ gegner: ['puppe', 'puppe'], hand: ['unschuldsblick'] })
    for (const g of p.g) g.schutz = 9
    expect(p.spiele('unschuldsblick').g.map((g) => [g.schutz, g.zustaende])).toEqual([
      [0, { matt: 1 }],
      [0, { matt: 1 }],
    ])
  })

  it('Jagdfieber: Biss je ausgefallene Maschine', () => {
    for (const [name, n] of [
      ['jagdfieber', 1],
      ['jagdfieber+', 2],
    ] as const) {
      const p = probe({ gegner: ['zwerg', 'zwerg', 'puppe'], hand: [name, 'schuetteln'] })
      expect(p.spiele('jagdfieber').spiele('schuetteln').k.zustaende).toEqual({ jagdfieber: n, biss: 2 * n })
    }
  })

  it('Schrott und Flüche: unspielbar, mit ihrer Wirkung', () => {
    const last = gemeinsame(KARTEN).filter((k) => k.kosten === null)
    expect(last).toHaveLength(6)
    for (const k of last) {
      const p = grosse({ hand: [k.id], zug: Array<string>(8).fill('ducken') })
      expect(
        erlaubt(p.l).some((b) => b.art === 'spiele'),
        k.id,
      ).toBe(false)
      const text = kartentext(k).map(alsText).join(' ')
      p.zugEnde()
      const kraft = zahlVor(text, 'Schaden') + zahlVor(text, 'Kraft')
      expect(verlustHeld(p), k.id).toBe(kraft)
      expect(p.ids('verbraucht').includes(k.id), k.id).toBe(text.includes('Flüchtig'))
    }
    const p = grosse({ hand: ['schwanzjagd'], zug: ['kurzschluss'], puste: 2 }).spiele('schwanzjagd')
    expect(p.k.puste).toBe(1)
  })
})
const verlustHeld = (p: Probe) =>
  summe(p.finde('schaden').map((e) => (e.wer === 'held' ? e.kraft + e.schutz : 0)))

describe('Leckerli', () => {
  it.each(gemeinsame(LECKERLI).map((l) => l.id))('%s', (id) => {
    const p = grosse({ gegner: ['puppe', 'puppe'], leckerli: [id], kraft: 30, zustaende: { biss: 5 } })
    const text = alsText(leckerlitext(id))
    const { puste, schwung, schutz } = p.k
    expect(p.tu({ art: 'leckerli', platz: 0 })).toBe(true)
    expect(p.g.map((g) => verlust(p, g.nr))).toEqual(Array(2).fill(zahlVor(text, 'Schaden')))
    expect(p.k.schutz - schutz).toBe(zahlVor(text, 'Schutz'))
    expect(p.k.puste - puste).toBe(zahlVor(text, 'Puste'))
    expect(p.k.schwung - schwung).toBe(zahlVor(text, 'Schwung'))
    expect(p.l.kraft - 30).toBe(zahlVor(text, 'Kraft'))
    expect(p.finde('gezogen').length).toBe(zahlVor(text, 'Karten'))
    for (const z of Object.values(ZUSTAENDE).filter((x) => x.erklaerung)) {
      const n = zahlVor(text, z.name)
      expect(angelegt(p, 'held', z.id)).toBe(text.includes('an alle') ? 0 : n)
      for (const g of p.g) expect(angelegt(p, g.nr, z.id)).toBe(text.includes('an alle') ? n : 0)
    }
    expect(p.e.length).toBeGreaterThan(0)
  })

  it('der Wurstzipfel geht auch unterwegs', () => {
    const l = { ...neuerLauf({ seed: 'WURST', held: 'ronja', stufe: 0, frei: [] }), kraft: 20 }
    l.leckerli = ['wurstzipfel', 'kauknochen', null]
    expect(tu(l, { art: 'leckerli', platz: 0 }).lauf.kraft).toBe(35)
    expect(tu(l, { art: 'leckerli', platz: 1 }).lauf).toBe(l)
  })
})

describe('Relikte', () => {
  const mit = (id: string, o: Parameters<typeof probe>[0] = {}) => grosse({ relikte: [id], ...o })
  const frisch = () => neuerLauf({ seed: 'R', held: 'ronja', stufe: 0, frei: [] })
  /** Holt das Relikt über die Kiste, wie im Spiel. */
  const ausKiste = (id: string) => {
    const l: Lauf = { ...frisch(), phase: 'kiste', kiste: { relikt: id } }
    return tu(l, { art: 'nimm', was: '0' }).lauf
  }
  const nachKampf = (id: string) => {
    const p = probe({ relikte: [id], gegner: ['zwerg'], hand: ['schnapper'], kraft: 40, seed: 'LOHN' })
    return p.spiele('schnapper').l
  }
  const knochen = (l: Lauf) => summe(l.lohn!.posten.map((x) => (x?.art === 'knochen' ? x.n : 0)))

  const PROBEN: Record<string, () => void> = {
    kuscheldecke: () => expect(mit('kuscheldecke').k).toMatchObject({ schutz: 6, zustaende: { decke: 1 } }),
    tennisball: () => {
      const p = mit('tennisball', { hand: ['schnapper', 'schnapper'] }).spiele('schnapper')
      expect(p.g0.kraft).toBe(1000 - 16)
      expect(p.spiele('schnapper').g0.kraft).toBe(1000 - 22)
    },
    trinknapf: () => expect(nachKampf('trinknapf').kraft).toBe(44),
    quietschball: () => expect(mit('quietschball').k).toMatchObject({ schutz: 3, hand: { length: 6 } }),
    halsband: () => {
      const p = mit('halsband', { hand: Array<string>(7).fill('anlauf') })
      for (let i = 0; i < 7; i++) p.spiele('anlauf')
      expect(p.k.zustaende).toEqual({ flink: 1 })
    },
    zeckenzange: () => expect(mit('zeckenzange').k).toMatchObject({ schutz: 3, zustaende: { blech: 1 } }),
    knochenbeutel: () => expect(knochen(nachKampf('knochenbeutel'))).toBe(knochen(nachKampf('halsband')) + 8),
    klettenkranz: () =>
      expect(mit('klettenkranz').k).toMatchObject({ schutz: 4, zustaende: { struppig: 2 } }),
    futtersack: () => expect(ausKiste('futtersack')).toMatchObject({ kraft: 80, maxKraft: 80 }),
    thermosflasche: () =>
      expect(mit('thermosflasche').zugEnde().k).toMatchObject({ puste: 4, hand: { length: 6 } }),
    waermflasche: () => {
      expect(mit('waermflasche').zugEnde().finde('schutz')).toEqual([{ art: 'schutz', wer: 'held', n: 3 }])
      expect(mit('waermflasche', { schutz: 1 }).zugEnde().finde('schutz')).toEqual([])
    },
    hundepfeife: () => {
      const p = mit('hundepfeife', { gegner: ['puppe', 'puppe'] })
      expect(p.g.map((g) => g.zustaende)).toEqual([{ matt: 1 }, { matt: 1 }])
    },
    kauseil: () => {
      const p = mit('kauseil', { hand: Array<string>(8).fill('pfotenhieb') })
      for (let i = 0; i < 8; i++) p.spiele('pfotenhieb')
      expect(p.k.zustaende).toEqual({ biss: 1 })
    },
    discokugel: () => expect(mit('discokugel').k.schwung).toBe(5),
    trillerpfeife: () => {
      const p = mit('trillerpfeife', { hand: Array<string>(3).fill('pirouette') })
      for (let i = 0; i < 3; i++) p.spiele('pirouette')
      expect(p.k.puste).toBe(1)
    },
    brummkreisel: () =>
      expect(mit('brummkreisel', { hand: ['pirouette'] }).spiele('pirouette').k.schutz).toBe(2),
    flickendecke: () => {
      const p = mit('flickendecke')
      const hand = [true, false, true, true, true].map((mitSchutz) => {
        p.k.schutz = mitSchutz ? 1 : 0
        return p.zugEnde().k.hand.length
      })
      // Ein Zugende ohne Schutz zählt nicht mit.
      expect(hand).toEqual([5, 5, 6, 5, 6])
    },
    kirschkernkissen: () => expect(mit('kirschkernkissen').k.zustaende).toEqual({ decke: 2 }),
    naehkorb: () => {
      const p = mit('naehkorb', { hand: Array<string>(6).fill('anlauf') })
      for (let i = 0; i < 6; i++) p.spiele('anlauf')
      expect(p.k.zustaende).toEqual({ decke: 1 })
    },
    megafon: () => expect(mit('megafon', { hand: ['rufGaius'] }).spiele('rufGaius').k.puste).toBe(2),
    rudelfoto: () => {
      const p = mit('rudelfoto', { hand: ['anknurren'] }).spiele('anknurren')
      expect([p.g0.kraft, p.k.schutz]).toEqual([998, 1])
    },
    adressbuch: () => {
      const p = mit('adressbuch', { hand: ['anknurren', 'anknurren'], zug: ['ducken', 'ducken'] })
      p.spiele('anknurren')
      expect(p.finde('gezogen')).toHaveLength(1)
      p.spiele('anknurren')
      expect(p.finde('gezogen')).toHaveLength(0)
    },
    windrad: () => {
      expect(mit('windrad', { schwung: 5 }).zugEnde().k.hand).toHaveLength(6)
      expect(mit('windrad', { schwung: 4 }).zugEnde().k.hand).toHaveLength(5)
    },
    daunenjacke: () => expect(mit('daunenjacke', { schutz: 20 }).zugEnde().k.schutz).toBe(4),
    napfgold: () => expect(mit('napfgold').k.zustaende).toEqual({ biss: 1, flink: 1 }),
    notfallkeks: () => {
      const p = mit('notfallkeks', { gegner: ['hammer'], kraft: 3 }).zugEnde()
      expect([p.l.phase, p.l.kraft]).toEqual(['kampf', 21])
    },
    werkzeugkasten: () => {
      expect(mit('werkzeugkasten').k.puste).toBe(4)
      const p = mit('werkzeugkasten')
      expect([...p.ids('zug'), ...p.ids('hand')].filter((id) => id === 'oelfleck')).toHaveLength(2)
    },
    batterie: () => {
      const p = mit('batterie', { seed: 'B' })
      expect([...p.ids('zug'), ...p.ids('hand')].filter((id) => id === 'kurzschluss')).toHaveLength(1)
      expect(p.zugEnde().k.puste).toBeGreaterThanOrEqual(3)
    },
    kette: () => expect([mit('kette').k.puste, mit('kette').k.hand.length]).toEqual([4, 4]),
    alarmanlage: () => {
      const p = mit('alarmanlage', { gegner: ['puppe', 'puppe'] })
      expect([p.k.puste, ...p.g.map((g) => g.zustaende.struppig)]).toEqual([4, 1, 1])
    },
    magnet: () => {
      expect(mit('magnet').k.puste).toBe(4)
      expect(ausKiste('magnet')).toMatchObject({ kraft: 58, maxKraft: 58 })
    },
    klapperkiste: () => {
      const p = mit('klapperkiste', {
        gegner: ['puppe', 'puppe'],
        hand: ['schwanzjagd'],
        ablage: ['ducken', 'ducken'],
      })
      expect(p.spiele('schwanzjagd').g.map((g) => g.kraft)).toEqual([996, 996])
    },
    regenmantel: () => expect(mit('regenmantel').k).toMatchObject({ schutz: 2, zustaende: { erholung: 2 } }),
    pfotenwachs: () => {
      const p = probe({
        relikte: ['pfotenwachs'],
        gegner: ['zwerg', 'zwerg', 'puppe'],
        hand: ['schuetteln'],
      })
      expect(p.spiele('schuetteln').k.schutz).toBe(8)
    },
    rabattmarken: () => {
      const l = ausKiste('rabattmarken')
      expect(entfernKosten(l)).toBe(53)
      const stand = (x: Lauf) =>
        tu(
          {
            ...x,
            phase: 'weg',
            reihe: 5,
            spalte: 0,
            weg: {
              boss: x.weg.boss,
              knoten: [
                { reihe: 5, spalte: 0, art: 'kiste', nach: [0] },
                { reihe: 6, spalte: 0, art: 'stand', nach: [0] },
              ],
            },
          },
          { art: 'gehe', reihe: 6, spalte: 0 },
        ).lauf.stand!.waren.map((w) => w.preis)
      const voll = frisch()
      voll.gesehen.relikte.push('rabattmarken')
      expect(stand(l)).toEqual(stand(voll).map((n) => Math.round(n * 0.7)))
    },
    eieruhr: () => {
      const p = mit('eieruhr')
      const schutz = [1, 2, 3, 4, 5, 6].map(() =>
        summe(
          p
            .zugEnde()
            .finde('schutz')
            .map((e) => e.n),
        ),
      )
      expect(schutz).toEqual([0, 0, 6, 0, 0, 6])
    },
    wetterhahn: () => {
      const p = mit('wetterhahn', { gegner: ['hammer', 'puppe'] }).zugEnde()
      expect(p.finde('zustand').filter((e) => e.z === 'matt' && e.n > 0)).toHaveLength(2)
      expect(
        p
          .zugEnde()
          .finde('zustand')
          .filter((e) => e.z === 'matt' && e.n > 0),
      ).toEqual([])
    },
    goldzahn: () => {
      const p = mit('goldzahn', { gegner: ['puppe', 'puppe'], hand: Array<string>(5).fill('pfotenhieb') })
      for (let i = 0; i < 4; i++) p.spiele('pfotenhieb', p.g0)
      expect(p.g.map((g) => g.kraft)).toEqual([984, 1000])
      expect(p.spiele('pfotenhieb', p.g0).g.map((g) => g.kraft)).toEqual([976, 996])
    },
    fotokopie: () => {
      const p = mit('fotokopie', { hand: ['schnapper', 'schnapper'] }).spiele('schnapper')
      expect(p.g0.kraft).toBe(1000 - 12)
      expect(p.spiele('schnapper').g0.kraft).toBe(1000 - 18)
    },
    baustrahler: () => expect(mit('baustrahler').k).toMatchObject({ puste: 4, zustaende: { markiert: 2 } }),
    wanderrucksack: () => {
      expect(mit('wanderrucksack').k.hand).toHaveLength(7)
      expect(ausKiste('wanderrucksack')).toMatchObject({ kraft: 60, maxKraft: 60 })
    },
    fussmatte: () => expect(mit('fussmatte').k.schutz).toBe(4),
    stoeckchen: () => {
      const p = mit('stoeckchen', { hand: ['schnapper', 'schnapper'] }).spiele('schnapper')
      expect(p.g0.kraft).toBe(1000 - 11)
      expect(p.spiele('schnapper').g0.kraft).toBe(1000 - 17)
    },
    keksdose: () => expect(nachKampf('keksdose').kraft).toBe(42),
    blumentopf: () => expect(ausKiste('blumentopf')).toMatchObject({ kraft: 76, maxKraft: 76 }),
    gartenzwerg: () => {
      const treffer = mit('gartenzwerg', { gegner: ['puppe', 'puppe'] }).finde('schaden')
      expect(treffer.map((e) => e.kraft + e.schutz)).toEqual([3, 3])
    },
    topfkratzer: () => expect(mit('topfkratzer').k.zustaende).toEqual({ struppig: 1 }),
    taschenlampe: () => {
      const p = mit('taschenlampe').zugEnde()
      expect(p.k.hand).toHaveLength(6)
      expect(p.zugEnde().k.hand).toHaveLength(5)
    },
    waescheklammer: () => {
      const p = mit('waescheklammer')
      const schutz = [1, 2, 3, 4].map(() =>
        summe(
          p
            .zugEnde()
            .finde('schutz')
            .map((e) => e.n),
        ),
      )
      expect(schutz).toEqual([0, 0, 3, 0])
    },
    fahrradklingel: () => {
      const p = mit('fahrradklingel', { gegner: ['puppe', 'puppe'], hand: Array<string>(10).fill('anlauf') })
      for (let i = 0; i < 9; i++) p.spiele('anlauf')
      expect(p.g.map((g) => g.kraft)).toEqual([1000, 1000])
      expect(p.spiele('anlauf').g.map((g) => g.kraft)).toEqual([997, 997])
    },
  }

  it('jedes Relikt hat eine Probe', () => {
    expect(Object.keys(PROBEN).sort()).toEqual(
      gemeinsame(RELIKTE)
        .map((r) => r.id)
        .sort(),
    )
  })
  it.each(Object.entries(PROBEN))('%s', (_, pruefe) => pruefe())
})

describe('Maschinen', () => {
  const maschinen = echte(MASCHINEN)
  const handlungen = maschinen.flatMap((m) => Object.keys(m.zuege).map((zug) => [m.id, zug] as const))
  afterEach(() => {
    delete GRUPPEN.stark
  })

  /** Jede Angabe im Text muss hier erkannt werden und stimmen. */
  function pruefeAngabe(
    p: Probe,
    nr: number,
    andere: number,
    verb: string,
    angabe: string,
    wo: string,
  ): void {
    const n = Number(/(\d+)×? /.exec(angabe)?.[1] ?? 1)
    const name = angabe.replace(/^\d+×? /, '').replace(/[«»]/g, '')
    const z = Object.values(ZUSTAENDE).find((x) => x.name === name)
    const wer = { bekommt: nr, 'gibt den anderen': andere, 'gibt dir': 'held' as const }[verb]
    if (verb === 'macht') {
      if (angabe.startsWith('Pause')) return expect(p.finde('angriff'), wo).toEqual([])
      const treffer = p.finde('schaden').filter((e) => e.wer === 'held' && e.quelle === 'angriff')
      return expect(summe(treffer.map((e) => e.kraft + e.schutz)), wo).toBe(zahlVor(`${angabe}.`, 'Schaden'))
    }
    if (verb === 'weicht') return expect(angelegt(p, nr, 'ausweichen'), wo).toBe(1)
    if (verb === 'setzt') {
      expect(angelegt(p, nr, 'druck'), wo).toBe(1)
      const g = p.k.gegner.find((o) => o.nr === nr)!
      expect(alsText(zustandstext('druck', 1, p.l, nr))).toContain(` ${zahlVor(angabe, 'Schaden')} Schaden`)
      g.kraft = 1
      p.k.hand.push({ nr: 998, id: 'pfotenhieb', plus: false })
      p.k.schutz = 0
      p.spiele('pfotenhieb', g)
      return expect(verlustHeld(p), wo).toBe(zahlVor(angabe, 'Schaden'))
    }
    if (verb === 'bis') {
      expect(p.k.gegner.find((g) => g.nr === nr)?.eingesaugt?.rest, wo).toBe(Number(/\d+/.exec(angabe)![0]))
      return
    }
    if (verb === 'holt') return expect(p.finde('angriff'), wo).toEqual([])
    if (name === 'Schutz') {
      const schutz = p.finde('schutz').filter((e) => e.wer === wer)
      return expect(summe(schutz.map((e) => e.n)), wo).toBe(n)
    }
    if (verb === 'legt') {
      const id = Object.values(KARTEN).find((k) => name.startsWith(k.name))?.id
      return expect(
        p.finde('karteNeu').map((e) => e.karte.id),
        wo,
      ).toEqual(Array(n).fill(id))
    }
    if (verb === 'ruft') {
      const id = maschinen.find((m) => name.startsWith(m.name))?.id
      return expect(
        p.finde('gegnerNeu').filter((e) => e.id === id),
        wo,
      ).toHaveLength(n)
    }
    if (verb === 'saugt') return expect(p.finde('eingesaugt')[0]?.karten, wo).toHaveLength(n)
    if (verb === 'verliert')
      return expect(p.k.gegner.find((g) => g.nr === nr)?.zustaende, wo).not.toHaveProperty(z?.id ?? '?')
    expect(z, `${wo}: «${verb} ${angabe}» nicht verstanden`).toBeDefined()
    expect(angelegt(p, wer ?? 'held', z!.id), wo).toBe(n)
  }

  it.each(handlungen)('%s: %s tut, was der Klartext sagt', (id, zug) => {
    for (const staerke of [1, 1.6]) {
      GRUPPEN.stark = { id: 'stark', akt: 3, art: 'normal', maschinen: [id, 'puppe'], staerke }
      const p = probe({ gruppe: 'stark', deck: Array<string>(15).fill('ducken'), ablage: ['oelfleck'] })
      p.l.kraft = p.l.maxKraft = 500
      p.g0.absicht = { zug }
      const { nr } = p.g0
      const andere = p.g[1]!.nr
      const text = alsText(absichttext(p.l, nr))
      const wo = `${id}/${zug}: ${text}`
      const def = MASCHINEN[id]!.zuege[zug]!
      expect(text.startsWith(`${def.name}: `), wo).toBe(true)
      p.zugEnde()
      expect(p.finde('gegnerZug').find((e) => e.nr === nr)?.zug).toBe(zug)
      let verb = ''
      for (const teil of text.slice(def.name.length + 2, -1).split(/, | und /)) {
        const m =
          /^(gibt den anderen|gibt dir|macht|bekommt|legt|ruft|saugt|verliert|holt|weicht|setzt|bis) (.*)$/.exec(
            teil,
          )
        verb = m?.[1] ?? verb
        pruefeAngabe(p, nr, andere, verb, m?.[2] ?? teil, wo)
      }
      expect(p.l.phase).toBe('kampf')
    }
  })

  /** Zwingt die Maschine in die Phase und gibt 30 Runden Handlungen zurück. */
  const runden = (id: string, phase: number): string[] => {
    const p = probe({ gegner: [id], deck: Array<string>(15).fill('ducken'), seed: `M${phase}` })
    const def = MASCHINEN[id]!
    if (phase > 0) {
      const { bis } = def.phasen![phase - 1]!
      p.g0.schutz = 0
      p.g0.zustaende = {}
      p.g0.kraft = Math.floor(p.g0.maxKraft * bis) + 1
      p.k.hand.push({ nr: 999, id: 'pfotenhieb', plus: false })
      p.spiele('pfotenhieb', p.g0)
      expect(p.g0.phase).toBe(phase)
    }
    return Array.from({ length: 30 }, () => {
      p.l.kraft = p.l.maxKraft = 5000
      for (const g of p.k.gegner.slice(1)) g.kraft = 0
      const { nr } = p.g0
      return p
        .zugEnde()
        .finde('gegnerZug')
        .find((e) => e.nr === nr)!.zug
    })
  }
  it.each(maschinen.flatMap((m) => [m.muster, ...(m.phasen ?? [])].map((_, i) => [m.id, i] as const)))(
    '%s, Phase %i: 30 Runden, nie dreimal dieselbe Handlung, alle kommen vor',
    (id, phase) => {
      const zuege = runden(id, phase)
      for (let i = 2; i < zuege.length; i++)
        expect(new Set(zuege.slice(i - 2, i + 1)).size, zuege.join(' ')).toBeGreaterThan(1)
      const def = MASCHINEN[id]!
      const m = phase === 0 ? def.muster : def.phasen![phase - 1]!.muster
      expect(new Set(zuege)).toEqual(new Set(m.art === 'folge' ? m.zuege : m.zuege.map((z) => z.zug)))
    },
  )

  it('Das Werk: Phase 1 schirmt jede Runde mit 10 ab, Phase 3 wird immer bissiger', () => {
    const p = probe({ gegner: ['werk'], deck: Array<string>(15).fill('ducken') })
    for (let i = 0; i < 6; i++) {
      p.l.kraft = p.l.maxKraft = 500
      expect(p.zugEnde().g0.schutz).toBe(10)
    }
    const def = MASCHINEN.werk!
    const letzte = def.phasen![1]!.muster
    for (const z of letzte.art === 'folge' ? letzte.zuege : [])
      expect(def.zuege[z]!.tu.some((b) => b.t === 'zustand' && b.z === 'biss' && b.n > 0)).toBe(true)
  })
})

describe('Spuren', () => {
  const vor = (id: string, seed: string): Lauf => {
    const l = neuerLauf({ seed, held: 'ronja', stufe: 0, frei: [] })
    return {
      ...l,
      akt: SPUREN[id]!.akte[0]!,
      reihe: 3,
      kraft: 40,
      knochen: 200,
      phase: 'spur',
      spur: { id, ergebnis: null },
    }
  }
  const faelle = Object.values(SPUREN).flatMap((s) => s.wahl.map((m, nr) => [s.id, nr, m.text] as const))

  /** Jede Angabe im Text muss hier erkannt werden und stimmen. */
  function pruefeFolge(l: Lauf, neu: Lauf, e: Ereignis[], angabe: string): void {
    const n = Number(/^(\d+)/.exec(angabe)?.[1] ?? 0)
    const neueKarten = neu.deck.slice(l.deck.length)
    const m = /^\d+ (.*)$/.exec(angabe)?.[1] ?? angabe
    if (m === 'Kraft verlieren') {
      const weg = e.filter((x) => x.art === 'schaden')
      return expect(summe(weg.map((x) => x.kraft))).toBe(n)
    }
    if (m === 'Kraft zurück') return expect(neu.kraft - l.kraft).toBe(n)
    if (m === '% Kraft zurück') return expect(neu.kraft - l.kraft).toBe(Math.trunc((l.maxKraft * n) / 100))
    const volle = /^volle Kraft (steigt|sinkt) um (\d+)$/i.exec(m)
    if (volle)
      return expect(neu.maxKraft - l.maxKraft).toBe(Number(volle[2]) * (volle[1] === 'sinkt' ? -1 : 1))
    if (m === 'Knochen') return expect(neu.knochen - l.knochen).toBe(n)
    if (m === 'Knochen bezahlen') return expect(l.knochen - neu.knochen).toBe(n)
    if (m === 'Leckerli') return expect(neu.leckerli.filter(Boolean)).toHaveLength(n)
    const deck = /^Karten? (entfernen|ausbauen|verwandeln|verdoppeln)$/.exec(m)
    if (deck) return expect(neu.wahl).toMatchObject({ tat: deck[1], anzahl: n })
    if (/^zufällige Karten? ausbauen$/.test(m)) return expect(neu.deck.filter((k) => k.plus)).toHaveLength(n)
    const zufall = /^zufällige (kleine|mittlere|seltene) Karte( \(ausgebaut\))?$/.exec(m)
    if (zufall) {
      expect(neueKarten).toHaveLength(n)
      expect(KARTEN[neueKarten[0]!.id]!.selten).toBe(
        { kleine: 'klein', mittlere: 'mittel', seltene: 'selten' }[zufall[1]!],
      )
      return expect(neueKarten[0]!.plus).toBe(zufall[2] !== undefined)
    }
    const relikt = /^(kleines|mittleres) Relikt$/.exec(m)
    if (relikt) {
      expect(neu.relikte).toHaveLength(l.relikte.length + 1)
      return expect(RELIKTE[neu.relikte.at(-1)!.id]!.stufe).toBe(relikt[1] === 'kleines' ? 'klein' : 'mittel')
    }
    const fluch = /^Fluch «(.*)»$/.exec(m)
    if (fluch) return expect(neueKarten.map((k) => KARTEN[k.id]!.name)).toEqual([fluch[1]])
    const kampf = /^Kampf gegen (.*)$/.exec(m)
    if (kampf) {
      const los = tu(neu, { art: 'weiter' }).lauf
      expect(los.phase).toBe('kampf')
      const wer = los.kampf!.gegner.map((g) => MASCHINEN[g.id]!.name)
      const genannt = kampf[1]!.split(' und ').flatMap((x) => {
        const [, mal, name] = /^(?:(\d+) )?(.*)$/.exec(x)!
        return Array<string>(Number(mal ?? 1)).fill(name!)
      })
      return expect(wer).toEqual(genannt)
    }
    throw new Error(`«${angabe}» nicht verstanden`)
  }

  it.each(faelle)('%s %i: %s', (id, nr) => {
    const m = SPUREN[id]!.wahl[nr]!
    const chance = m.folgen.some((f) => f.t === 'chance')
    const erlebt = new Set<string>()
    for (let i = 0; i < (chance ? 40 : 1); i++) {
      const l = vor(id, `S${i}`)
      const { lauf: neu, ereignisse } = tu(l, { art: 'option', nr })
      expect(neu).not.toBe(l)
      const ergebnis = neu.spur!.ergebnis!
      erlebt.add(ergebnis)
      const text = alsText(moeglichkeitstext(m)).slice(0, -1)
      const teile = /^\d+ % Chance: (.*)\. Sonst: (.*)$/.exec(text)
      const gilt = teile ? (ergebnis === m.danach ? teile[1]! : teile[2]!) : text
      for (const angabe of gilt.split(', ')) pruefeFolge(l, neu, ereignisse, angabe)
    }
    expect([...erlebt].sort()).toEqual([m.danach, ...(m.danachSonst ? [m.danachSonst] : [])].sort())
  })

  it('jede Wahl führt zurück auf den Weg, auch mit leerem Deck, vollen Taschen und ohne Relikte im Topf', () => {
    const karg: Record<string, Partial<Lauf>> = {
      'ohne Karten': { deck: [] },
      'nur Flüche': { deck: [{ nr: 1, id: 'schlechtesGewissen', plus: false }] },
      'volle Plätze': { leckerli: ['klette', 'klette', 'klette'] },
      'arm und müde': { knochen: 0, kraft: 1 },
      'alles gesehen': {
        gesehen: { gruppen: [], spuren: [], relikte: Object.keys(RELIKTE) },
        kraft: 72,
        knochen: 500,
      },
    }
    for (const [id, nr] of faelle)
      for (const [lage, teil] of Object.entries(karg))
        for (let i = 0; i < 4; i++) {
          const wo = `${id} ${nr}, ${lage}`
          let l: Lauf = { ...vor(id, `K${i}`), ...structuredClone(teil) }
          const offen = erlaubt(l).some((b) => b.art === 'option' && b.nr === nr)
          const { kraft = 0, knochen = 0, leckerliplatz } = SPUREN[id]!.wahl[nr]!.braucht ?? {}
          const zahlbar = l.kraft >= kraft && l.knochen >= knochen
          expect(offen, wo).toBe(zahlbar && !(leckerliplatz && !l.leckerli.includes(null)))
          if (!offen) continue
          l = tu(l, { art: 'option', nr }).lauf
          for (let n = 0; l.phase === 'spur'; n++) {
            expect(n, wo).toBeLessThan(4)
            expect([l.kraft > 0, l.knochen >= 0], wo).toEqual([true, true])
            const b = erlaubt(l).find((x) => x.art === 'waehle' || x.art === 'weiter')!
            l = tu(l, b).lauf
          }
          expect(['weg', 'kampf'], wo).toContain(l.phase)
          expect(pruefeLauf(l), wo).toBeNull()
        }
  })

  it('ohne Knochen und fast ohne Kraft ist das Teure gesperrt, etwas geht immer', () => {
    for (const s of Object.values(SPUREN)) {
      const l = { ...vor(s.id, 'ARM'), kraft: 1, knochen: 0 }
      const frei = erlaubt(l).filter((b) => b.art === 'option')
      expect(frei.length, s.id).toBeGreaterThan(0)
      s.wahl.forEach((m, nr) => {
        const kostet = m.folgen.some((f) => (f.t === 'kraft' || f.t === 'knochen') && f.n < 0)
        if (kostet) expect(frei, s.id).not.toContainEqual({ art: 'option', nr })
      })
    }
  })
})
