import { beforeEach, describe, expect, it, vi } from 'vitest'
import { KARTEN, LECKERLI, RELIKTE, SPUREN } from '../../src/daten/index.ts'
import { erlaubt, tu } from '../../src/sim/lauf.ts'
import { entfernKosten, erhalteRelikt } from '../../src/sim/orte.ts'
import type { Befehl, Ereignis, Folge, Lauf, Moeglichkeit, Ware } from '../../src/sim/typen.ts'
import { ganz, stroeme, waehleAus } from '../../src/sim/zufall.ts'
import { lauf, moeglichkeit, probeInhalt, vor } from '../fixtures/orte.ts'
import { frist } from '../../tools/grenzen.ts'

vi.mock('../../src/sim/kampf.ts', () => import('../fixtures/kampf-attrappe.ts'))
beforeEach(probeInhalt)

const voll = (): Lauf['leckerli'] => ['keks', 'keks', 'keks']
const ja = (l: Lauf, b: Befehl): Lauf => {
  const neu = tu(l, b).lauf
  expect(neu, JSON.stringify(b)).not.toBe(l)
  return neu
}
const nein = (l: Lauf, b: Befehl) => expect(tu(l, b).lauf, JSON.stringify(b)).toBe(l)
const weiter: Befehl = { art: 'weiter' }
const an = (art: Parameters<typeof vor>[1], seed = 'TEST', d: Partial<Lauf> = {}): Lauf => {
  const l = Object.assign(lauf(seed), d)
  return ja(l, vor(l, art))
}
const arten = (l: Lauf) => new Set(erlaubt(l).map((b) => b.art))

describe('Weg gehen', () => {
  it('nur zu verbundenen Knoten, am Anfang zu jedem der ersten Reihe', () => {
    const l = lauf()
    const erste = l.weg.knoten.filter((k) => k.reihe === 1)
    expect(erlaubt(l)).toEqual(erste.map((k) => ({ art: 'gehe', reihe: 1, spalte: k.spalte })))
    nein(l, { art: 'gehe', reihe: 2, spalte: erste[0]!.spalte })
    nein(l, weiter)
    let n = ja(l, { art: 'gehe', reihe: 1, spalte: erste[0]!.spalte })
    expect(n).toMatchObject({ phase: 'kampf', reihe: 1, zaehler: { reihen: 1 } })
    n = ja(ja(n, { art: 'zugEnde' }), weiter)
    expect(erlaubt(n)).toEqual(erste[0]!.nach.map((spalte) => ({ art: 'gehe', reihe: 2, spalte })))
  })
  it('der Boss ist der beim Bauen gewählte', () => {
    const l = lauf()
    expect(ja(l, vor(l, 'boss')).kampf!.gruppe).toBe(l.weg.boss)
  })
})

describe('Lohn nehmen', () => {
  it('jeder Posten einmal, der Rest bleibt liegen', () => {
    let l = Object.assign(lauf(), { leckerliChance: 100 })
    l = ja(ja(l, vor(l, 'hart')), { art: 'zugEnde' })
    const p = l.lohn!.posten
    const [k, c, r] = ['knochen', 'karte', 'relikt'].map((a) => p.findIndex((x) => x?.art === a))
    for (const was of ['', 'x', '9', `${c}`, `${c}:3`, `${k}:0`, `${k} `, '-1', '1e0'])
      nein(l, { art: 'nimm', was })
    l = ja(l, { art: 'nimm', was: `${k}` })
    expect(l.knochen).toBeGreaterThanOrEqual(85)
    nein(l, { art: 'nimm', was: `${k}` })
    l = ja(l, { art: 'nimm', was: `${c}:2` })
    expect(l.deck.at(-1)).toMatchObject({ nr: 11 })
    nein(l, { art: 'nimm', was: `${c}:1` })
    l = ja(l, { art: 'nimm', was: `${r}` })
    expect(l.relikte).toHaveLength(2)
    expect(ja(l, weiter)).toMatchObject({ phase: 'weg', lohn: null })
  })
  it('volle Leckerliplätze: erst wegwerfen, dann nehmen', () => {
    let l = Object.assign(lauf(), { leckerliChance: 100, leckerli: voll() })
    l = ja(ja(l, vor(l, 'kampf')), { art: 'zugEnde' })
    const was = `${l.lohn!.posten.findIndex((p) => p?.art === 'leckerli')}`
    nein(l, { art: 'nimm', was })
    l = ja(ja(l, { art: 'leckerliWeg', platz: 1 }), { art: 'nimm', was })
    expect(l.leckerli.every(Boolean)).toBe(true)
  })
})

describe('Relikt erhalten', () => {
  it('mehr Kraft im Ganzen und Karten ins Deck, nie doppelt', () => {
    const l = lauf()
    const e: Ereignis[] = []
    erhalteRelikt(l, 'ereignisR', e)
    erhalteRelikt(l, 'ereignisR', e)
    expect(l).toMatchObject({ kraft: 80, maxKraft: 80 })
    expect(l.relikte).toHaveLength(2)
    expect(l.gesehen.relikte).toEqual(['startR', 'ereignisR'])
    expect(l.deck.at(-1)).toEqual({ nr: 11, id: 'fluch', plus: false })
  })
})

describe('Marktstand', () => {
  const reich = (seed = 'TEST') => an('stand', seed, { knochen: 2000 })

  const PREISE: Record<string, [number, number]> = {
    karteklein: [45, 55],
    kartemittel: [75, 90],
    karteselten: [190, 230],
    reliktstand: [60, 85],
    reliktklein: [100, 125],
    reliktmittel: [170, 200],
    reliktselten: [290, 330],
  }
  const stufeVon = (w: Ware) => RELIKTE[w.id]!.stufe

  it('hat 5 eigene und 1 neutrale Karte, 3 Relikte, 3 Leckerli zu den richtigen Preisen', () => {
    const gesehen: Record<string, number[]> = {}
    for (let i = 0; i < 1500; i++) {
      const w = reich(`M${i}`).stand!.waren
      expect(w.map((x) => x.art).join()).toBe(
        [
          ...Array<string>(6).fill('karte'),
          ...Array<string>(3).fill('relikt'),
          ...Array<string>(3).fill('leckerli'),
        ].join(),
      )
      expect(new Set(w.map((x) => x.id)).size).toBe(12)
      expect(w.slice(0, 5).every((x) => KARTEN[x.id]!.held === 'ronja')).toBe(true)
      expect(KARTEN[w[5]!.id]!.held).toBe('neutral')
      let billig = 0
      w.slice(0, 9).forEach((x, stelle) => {
        const art = x.art + (x.art === 'karte' ? KARTEN[x.id]!.selten : stufeVon(x))
        const mal = (stelle === 5 ? 0.7 : 1) * (x.art === 'karte' && x.plus ? 1.25 : 1)
        const [von, bis] = PREISE[art]!.map((n) => n * mal) as [number, number]
        if (x.preis < Math.floor(von)) {
          billig++
          expect(stelle).toBeLessThan(5)
          expect(x.preis >= Math.floor(von / 2) && x.preis <= Math.ceil(bis / 2)).toBe(true)
        } else {
          expect(x.preis).toBeLessThanOrEqual(Math.ceil(bis))
          if (mal === 1) (gesehen[art] ??= []).push(x.preis)
        }
      })
      expect(billig).toBe(1)
      for (const x of w.slice(9)) expect(x.preis >= 48 && x.preis <= 80).toBe(true)
    }
    // Die Spannen werden ausgeschöpft.
    for (const [art, [von, bis]] of Object.entries(PREISE)) {
      expect(Math.min(...gesehen[art]!), art).toBeLessThanOrEqual(von + 3)
      expect(Math.max(...gesehen[art]!), art).toBeGreaterThanOrEqual(bis - 3)
    }
  })

  it('zwei Relikte gibt es nur hier, das dritte ist zu 75 % klein, 15 % mittel, 10 % selten', () => {
    const zahl: Record<string, number> = {}
    for (let i = 0; i < 3000; i++) {
      const w = reich(`R${i}`).stand!.waren.slice(6, 9)
      expect(w.slice(0, 2).map(stufeVon)).toEqual(['stand', 'stand'])
      zahl[stufeVon(w[2]!)] = (zahl[stufeVon(w[2]!)] ?? 0) + 1 / 30
    }
    expect(Object.keys(zahl).sort()).toEqual(['klein', 'mittel', 'selten'])
    for (const [s, n] of Object.entries({ klein: 75, mittel: 15, selten: 10 }))
      expect(Math.abs(zahl[s]! - n), s).toBeLessThan(3)
  })

  it('ist eine Stufe leer, rückt die nächste nach', () => {
    const stufen = (weg: string[], seed: string) => {
      const relikte = Object.values(RELIKTE).flatMap((r) => (weg.includes(r.stufe) ? [r.id] : []))
      const l = lauf(seed)
      l.gesehen.relikte.push(...relikte)
      return ja(l, vor(l, 'stand')).stand!.waren.flatMap((w) => (w.art === 'relikt' ? [stufeVon(w)] : []))
    }
    for (let i = 0; i < 60; i++) {
      expect(stufen(['stand'], `S${i}`).slice(0, 2)).toEqual(['klein', 'klein'])
      expect(stufen(['stand', 'klein'], `S${i}`).slice(0, 2)).toEqual(['mittel', 'mittel'])
      expect(stufen(['klein', 'selten'], `S${i}`)).toEqual(['stand', 'stand', 'mittel'])
      expect(stufen(['mittel', 'selten'], `S${i}`)).toEqual(['stand', 'stand', 'klein'])
      expect(stufen(['klein', 'mittel'], `S${i}`)).toEqual(['stand', 'stand', 'selten'])
      expect(stufen(['klein', 'mittel', 'selten'], `S${i}`)).toEqual(['stand', 'stand'])
    }
  })

  it('ausgebaute Karten: 10 % in Akt 1, 25 % in Akt 2, 40 % in Akt 3, ab Stufe 7 keine', () => {
    for (const [akt, stufe, soll, endlos] of [
      [1, 0, 10],
      [2, 0, 25],
      [3, 6, 40],
      [1, 0, 40, 1],
      [3, 7, 0],
      [2, 10, 0],
    ] as const) {
      let plus = 0
      for (let i = 0; i < 600; i++) {
        const l = Object.assign(lauf(`A${i}`), { akt, stufe }, endlos ? { endlos } : {})
        plus += ja(l, vor(l, 'stand')).stand!.waren.filter((w) => w.art === 'karte' && w.plus).length / 36
      }
      expect(Math.abs(plus - soll), `Akt ${akt}, Stufe ${stufe}`).toBeLessThan(soll ? 3 : 0.001)
    }
  })

  it('eine ausgebaute Karte kostet ein Viertel mehr und kommt ausgebaut ins Deck', () => {
    let geprueft = 0
    for (let i = 0; i < 60; i++) {
      // Gleicher Seed, nur die Stufe verbietet das Plus: Alles andere ist gleich.
      const [mit, ohne] = [6, 7].map((stufe) => {
        const l = Object.assign(lauf(`K${i}`), { akt: 3, stufe, knochen: 2000 })
        return ja(l, vor(l, 'stand'))
      }) as [Lauf, Lauf]
      mit.stand!.waren.forEach((w, nr) => {
        const grund = ohne.stand!.waren[nr]!
        expect(w.id).toBe(grund.id)
        if (w.art !== 'karte' || !w.plus) return expect(w.preis).toBe(grund.preis)
        geprueft++
        // Gerundet wird bis zu dreimal.
        expect(Math.abs(w.preis - grund.preis * 1.25)).toBeLessThanOrEqual(1.5)
        const danach = ja(mit, { art: 'kaufe', was: `${nr}` })
        expect(danach.deck.at(-1)).toMatchObject({ id: w.id, plus: true })
        expect(danach.knochen).toBe(2000 - w.preis)
      })
    }
    expect(geprueft).toBeGreaterThan(60)
  })

  it('Relikte vom Marktstand liegen in keiner Kiste und kommen in keinem Ereignis vor', () => {
    SPUREN.s9 = { ...SPUREN.s1!, id: 's9', wahl: [moeglichkeit([{ t: 'relikt' }])] }
    for (let i = 0; i < 400; i++) {
      const kiste = an('kiste', `K${i}`).kiste!.relikt!
      expect(RELIKTE[kiste]!.stufe).not.toBe('stand')
      const l = Object.assign(lauf(`E${i}`), { phase: 'spur', spur: { id: 's9', ergebnis: null } })
      const id = ja(l, { art: 'option', nr: 0 }).relikte.at(-1)!.id
      expect(RELIKTE[id]!.stufe).not.toBe('stand')
    }
  })

  it('doppeltes Kaufen bucht einmal', () => {
    const l = reich()
    const eins = ja(l, { art: 'kaufe', was: '0' })
    expect(eins.knochen).toBe(2000 - l.stand!.waren[0]!.preis)
    expect(eins.deck).toHaveLength(11)
    nein(eins, { art: 'kaufe', was: '0' })
    let n = ja(ja(eins, { art: 'kaufe', was: '6' }), { art: 'kaufe', was: '9' })
    expect([n.relikte.length, n.leckerli.filter(Boolean).length]).toEqual([2, 1])
    n = ja(ja(n, { art: 'kaufe', was: '10' }), { art: 'kaufe', was: '11' })
    expect(ja(n, weiter)).toMatchObject({ phase: 'weg', stand: null })
  })

  it('ohne Geld, ohne Platz oder mit Unsinn geht nichts', () => {
    const arm = an('stand', 'TEST', { knochen: 20 })
    expect(erlaubt(arm)).toEqual([weiter])
    nein(arm, { art: 'kaufe', was: '0' })
    nein(arm, { art: 'kaufe', was: 'entfernen' })
    const voll = an('stand', 'TEST', { knochen: 2000, leckerli: ['keks', 'keks', 'keks'] })
    nein(voll, { art: 'kaufe', was: '9' })
    for (const was of ['', '12', '-1', '0:0', 'alles']) nein(voll, { art: 'kaufe', was })
  })

  it('Karte entfernen: bezahlt wird beim Wählen, je Stand einmal, danach teurer', () => {
    let l = reich()
    l.deck.push({ nr: 90, id: 'schlechtesGewissen', plus: false })
    l = ja(l, { art: 'kaufe', was: 'entfernen' })
    expect(l).toMatchObject({ knochen: 2000, wahl: { tat: 'entfernen', anzahl: 1, abbrechbar: true } })
    expect(l.wahl!.nrn).not.toContain(90)
    nein(l, { art: 'kaufe', was: '0' })
    nein(l, { art: 'waehle', nrn: [90] })
    nein(l, { art: 'waehle', nrn: [] })
    nein(l, { art: 'waehle', nrn: [1, 2] })
    const abgebrochen = ja(l, weiter)
    expect(abgebrochen).toMatchObject({ phase: 'stand', wahl: null, knochen: 2000, entfernPreis: 75 })
    l = ja(ja(abgebrochen, { art: 'kaufe', was: 'entfernen' }), { art: 'waehle', nrn: [3] })
    expect(l).toMatchObject({ knochen: 1925, entfernPreis: 100, stand: { entfernt: true }, wahl: null })
    expect(l.deck.some((k) => k.nr === 3)).toBe(false)
    nein(l, { art: 'kaufe', was: 'entfernen' })
  })

  it('ladenRabatt senkt alle Preise, auch sofort nach dem Kauf', () => {
    RELIKTE.rabatt = { id: 'rabatt', name: 'R', stufe: 'ereignis', regeln: { ladenRabatt: 50 } }
    const ohne = reich()
    const l = Object.assign(lauf(), { knochen: 2000 })
    erhalteRelikt(l, 'rabatt', [])
    const mit = ja(l, vor(l, 'stand'))
    expect(mit.stand!.waren.map((w) => w.preis)).toEqual(
      ohne.stand!.waren.map((w) => Math.round(w.preis / 2)),
    )
    expect(entfernKosten(mit)).toBe(38)
    erhalteRelikt(ohne, 'rabatt', [])
    expect(ohne.stand).toEqual(mit.stand)
  })

  it('leere Töpfe geben weniger Waren', () => {
    for (const t of [KARTEN, RELIKTE, LECKERLI] as Record<string, unknown>[])
      for (const id of Object.keys(t)) if (!/^start/.test(id)) delete t[id]
    expect(reich().stand!.waren).toEqual([])
  })
})

describe('Schlafplatz', () => {
  it('schlafen heilt 50 %, ab Stufe 4 15 %, danach nur noch weiter', () => {
    for (const [stufe, kraft] of [
      [0, 46],
      [3, 46],
      [4, 20],
    ] as const) {
      const l = ja(an('rast', 'TEST', { stufe, kraft: 10 }), { art: 'rast', tat: 'schlafen' })
      expect(l.kraft).toBe(kraft)
      expect(erlaubt(l)).toEqual([weiter])
      expect(ja(l, weiter)).toMatchObject({ phase: 'weg', rast: null })
    }
    expect(ja(an('rast', 'TEST', { kraft: 70 }), { art: 'rast', tat: 'schlafen' }).kraft).toBe(72)
  })
  it('üben lässt sich abbrechen und baut eine Karte aus', () => {
    let l = an('rast')
    l = ja(ja(l, { art: 'rast', tat: 'ueben' }), weiter)
    expect(l).toMatchObject({ phase: 'rast', rast: { getan: false }, wahl: null })
    l = ja(ja(l, { art: 'rast', tat: 'ueben' }), { art: 'waehle', nrn: [4] })
    expect(l.deck.filter((k) => k.plus).map((k) => k.nr)).toEqual([4])
    expect(erlaubt(l)).toEqual([weiter])
  })
  it('ausbaubar sind weder ausgebaute Karten noch Flüche; Relikte sperren, weiter bleibt', () => {
    RELIKTE.sperre = {
      id: 'sperre',
      name: 'S',
      stufe: 'boss',
      regeln: { keinUeben: 1, keinSchlafen: 1 },
    }
    const l = an('rast', 'TEST', {
      deck: [
        { nr: 1, id: 'start', plus: true },
        { nr: 2, id: 'fluch', plus: false },
      ],
    })
    nein(l, { art: 'rast', tat: 'ueben' })
    const g = an('rast', 'TEST', { relikte: [{ id: 'sperre', stand: 0 }] })
    expect(erlaubt(g)).toEqual([weiter])
  })
})

describe('Fundkiste', () => {
  it('ein Relikt, nehmen oder liegen lassen', () => {
    const l = an('kiste')
    const id = l.kiste!.relikt!
    nein(l, { art: 'nimm', was: '1' })
    const n = ja(l, { art: 'nimm', was: '0' })
    expect(n.relikte.at(-1)!.id).toBe(id)
    nein(n, { art: 'nimm', was: '0' })
    expect(ja(n, weiter)).toMatchObject({ phase: 'weg', kiste: null })
    expect(ja(l, weiter).relikte).toHaveLength(1)
  })
  it('sind alle Relikte weg, liegen 25 Knochen drin', () => {
    const l = lauf()
    l.gesehen.relikte = Object.keys(RELIKTE)
    expect(ja(l, vor(l, 'kiste'))).toMatchObject({ kiste: { relikt: null }, knochen: 85 })
  })
})

describe('Spur', () => {
  it('75 % Ereignis, 12 % Kampf, 6 % Marktstand, 7 % Kiste', () => {
    const zahl: Record<string, number> = {}
    for (let i = 0; i < 3000; i++) {
      const p = an('spur', `S${i}`).phase
      zahl[p] = (zahl[p] ?? 0) + 1 / 30
    }
    for (const [p, n] of Object.entries({ spur: 75, kampf: 12, stand: 6, kiste: 7 }))
      expect(Math.abs(zahl[p]! - n), p).toBeLessThan(2.5)
  })
  it('Ereignisse passen zum Akt und wiederholen sich erst, wenn alle dran waren', () => {
    for (let s = 0; s < 50; s++) {
      let l = lauf(`E${s}`)
      const ids: string[] = []
      while (ids.length < 6) {
        l = tu(l, vor(l, 'spur')).lauf
        if (l.phase === 'spur') ids.push(l.spur!.id)
      }
      expect(ids).not.toContain('s4')
      expect(new Set(ids.slice(0, 3)).size).toBe(3)
      for (let i = 1; i < 6; i++) expect(ids[i]).not.toBe(ids[i - 1])
    }
  })
  it('kein Hund begegnet sich selbst, auch nicht im Tageslauf, im Endlos und mit Eigenen Regeln', () => {
    const ids = Object.values(SPUREN).filter((s) => s.akte.includes(1))
    const [ich, andere] = [ids[0]!, ids[1]!]
    SPUREN[ich.id] = { ...ich, hund: 'gaius' }
    SPUREN[andere.id] = { ...andere, hund: 'hera' }
    const gesehen = (d: Partial<Lauf>) => {
      const da = new Set<string>()
      for (let i = 0; i < 60; i++) da.add(an('spur', `H${i}`, d).spur?.id ?? '')
      return da
    }
    for (const d of [
      {},
      { modus: 'tag' },
      { modus: 'eigen' },
      { modus: 'endlos', endlos: 1 },
    ] as Partial<Lauf>[]) {
      const da = gesehen({ ...d, held: 'gaius' })
      expect([da.has(ich.id), da.has(andere.id)], d.modus).toEqual([false, true])
    }
    expect(gesehen({}).has(ich.id)).toBe(true)
  })
  it('eine schon offene Begegnung mit sich selbst bleibt spielbar', () => {
    const id = Object.keys(SPUREN)[0]!
    SPUREN[id] = { ...SPUREN[id]!, hund: 'gaius', wahl: [moeglichkeit([])] }
    const l = Object.assign(lauf('ALT'), { held: 'gaius', phase: 'spur', spur: { id, ergebnis: null } })
    expect(ja(ja(l, { art: 'option', nr: 0 }), weiter)).toMatchObject({ phase: 'weg', spur: null })
  })
  it('ohne Ereignisse für den Akt gibt es einen Kampf', () => {
    for (const id of Object.keys(SPUREN)) delete SPUREN[id]
    for (let i = 0; i < 20; i++) expect(an('spur', `K${i}`).phase).not.toBe('spur')
  })

  /** Steht vor einem Ereignis mit genau diesen Möglichkeiten. */
  const ereignis = (wahl: Moeglichkeit[], d: Partial<Lauf> = {}, seed = 'TEST'): Lauf => {
    SPUREN.x = { id: 'x', name: 'x', text: '', akte: [1], wahl }
    return Object.assign(lauf(seed), { phase: 'spur', spur: { id: 'x', ergebnis: null }, ...d })
  }
  const nach = (folgen: Folge[], d: Partial<Lauf> = {}, seed?: string) =>
    ja(ereignis([moeglichkeit(folgen)], d, seed), { art: 'option', nr: 0 })

  it('nach der Wahl steht der Satz da und es geht nur weiter', () => {
    const l = nach([])
    expect(l.spur!.ergebnis).toBe('Gut.')
    expect(erlaubt(l)).toEqual([weiter])
    expect(ja(l, weiter)).toMatchObject({ phase: 'weg', spur: null })
  })
  it('Bedingungen sperren; ist alles gesperrt, geht es weiter', () => {
    const l = ereignis(
      [
        moeglichkeit([], { braucht: { knochen: 61 } }),
        moeglichkeit([], { braucht: { kraft: 73 } }),
        moeglichkeit([], { braucht: { leckerliplatz: true } }),
      ],
      { leckerli: ['keks', 'keks', 'keks'] },
    )
    for (const nr of [0, 1, 2, 3, -1]) nein(l, { art: 'option', nr })
    expect(arten(l)).toEqual(new Set(['weiter', 'leckerliWeg']))
    l.knochen = 61
    expect(erlaubt(l)).toContainEqual({ art: 'option', nr: 0 })
    nein(l, weiter)
  })
  it('kraft, kraftAnteil, maxKraft', () => {
    expect(nach([{ t: 'kraft', n: -100 }]).kraft).toBe(1)
    expect(nach([{ t: 'kraft', n: 5 }], { kraft: 60 }).kraft).toBe(65)
    expect(nach([{ t: 'kraftAnteil', prozent: 25 }], { kraft: 10 }).kraft).toBe(28)
    expect(nach([{ t: 'kraftAnteil', prozent: -25 }]).kraft).toBe(54)
    expect(nach([{ t: 'maxKraft', n: 5 }], { kraft: 60 })).toMatchObject({ kraft: 65, maxKraft: 77 })
    expect(nach([{ t: 'maxKraft', n: -5 }])).toMatchObject({ kraft: 67, maxKraft: 67 })
  })
  it('jede Änderung an Kraft und maxKraft meldet ein Ereignis', () => {
    const meldet = (f: Folge, kraft: number) =>
      tu(ereignis([moeglichkeit([f])], { kraft }), { art: 'option', nr: 0 }).ereignisse
    const schaden = (n: number) => ({ art: 'schaden', wer: 'held', kraft: n, schutz: 0, quelle: 'sonst' })
    const heilen = (n: number) => ({ art: 'heilen', wer: 'held', n })
    expect(meldet({ t: 'kraft', n: -9 }, 72)).toEqual([schaden(9)])
    expect(meldet({ t: 'kraftAnteil', prozent: -25 }, 72)).toEqual([schaden(18)])
    expect(meldet({ t: 'kraft', n: 9 }, 60)).toEqual([heilen(9)])
    expect(meldet({ t: 'maxKraft', n: -5 }, 70)).toEqual([{ art: 'maxKraft', n: -5, jetzt: 67 }, schaden(3)])
    expect(meldet({ t: 'maxKraft', n: -5 }, 50)).toEqual([{ art: 'maxKraft', n: -5, jetzt: 67 }])
    expect(meldet({ t: 'maxKraft', n: 5 }, 50)).toEqual([{ art: 'maxKraft', n: 5, jetzt: 77 }, heilen(5)])
  })
  it('knochen, nie unter 0', () => {
    expect(nach([{ t: 'knochen', n: 30 }]).knochen).toBe(90)
    expect(nach([{ t: 'knochen', n: -100 }]).knochen).toBe(0)
  })
  it('karte und zufallskarte', () => {
    expect(nach([{ t: 'karte', id: 'fluch' }]).deck.at(-1)).toEqual({ nr: 11, id: 'fluch', plus: false })
    const neu = nach([{ t: 'zufallskarte', selten: 'selten', anzahl: 2, plus: true }]).deck.slice(10)
    expect(neu.map((k) => [KARTEN[k.id]!.selten, k.plus])).toEqual([
      ['selten', true],
      ['selten', true],
    ])
    expect(nach([{ t: 'zufallskarte', anzahl: 1 }]).deck).toHaveLength(11)
  })
  it('relikt: bestimmt, nach Stufe, irgendeins; schon da: 25 Knochen', () => {
    expect(nach([{ t: 'relikt', id: 'ereignisR' }]).relikte.at(-1)!.id).toBe('ereignisR')
    expect(RELIKTE[nach([{ t: 'relikt', stufe: 'selten' }]).relikte.at(-1)!.id]!.stufe).toBe('selten')
    expect(nach([{ t: 'relikt' }]).relikte).toHaveLength(2)
    expect(nach([{ t: 'relikt', id: 'startR' }])).toMatchObject({ knochen: 85, relikte: [{ id: 'startR' }] })
  })
  it('leckerli: bestimmt oder zufällig, ohne Platz keins', () => {
    expect(nach([{ t: 'leckerli', id: 'keks' }]).leckerli).toEqual(['keks', null, null])
    expect(nach([{ t: 'leckerli' }]).leckerli[0]).toBeTruthy()
    const voll = ['keks', 'keks', 'keks']
    expect(nach([{ t: 'leckerli', id: 'wurst' }], { leckerli: voll }).leckerli).toEqual(voll)
  })
  it('ausbauenZufall', () => {
    expect(nach([{ t: 'ausbauenZufall', anzahl: 2 }]).deck.filter((k) => k.plus)).toHaveLength(2)
    expect(nach([{ t: 'ausbauenZufall', anzahl: 99 }]).deck.every((k) => k.plus)).toBe(true)
  })
  it.each(['entfernen', 'ausbauen', 'verwandeln', 'verdoppeln'] as const)('deck: %s', (tat) => {
    let l = nach([{ t: 'deck', tat, anzahl: 2 }])
    expect(l.wahl).toMatchObject({ tat, anzahl: 2, abbrechbar: false })
    expect(arten(l)).toEqual(new Set(['waehle']))
    nein(l, weiter)
    nein(l, { art: 'waehle', nrn: [2, 2] })
    l = ja(l, { art: 'waehle', nrn: [2, 5] })
    expect(l.wahl).toBeNull()
    expect(new Set(l.deck.map((k) => k.nr)).size).toBe(l.deck.length)
    expect(l.deck).toHaveLength({ entfernen: 8, ausbauen: 10, verwandeln: 10, verdoppeln: 12 }[tat])
    if (tat === 'ausbauen') expect(l.deck.filter((k) => k.plus).map((k) => k.nr)).toEqual([2, 5])
    if (tat === 'verwandeln') expect(l.deck.filter((k) => k.id !== 'start')).toHaveLength(2)
    expect(erlaubt(l)).toEqual([weiter])
  })
  it('deck: die Wahl öffnet erst nach allen anderen Folgen, auch aus einer chance', () => {
    const wahl: Folge = { t: 'deck', tat: 'entfernen', anzahl: 1 }
    const chance: Folge = { t: 'chance', prozent: 100, dann: [wahl], sonst: [] }
    for (const f of [wahl, chance]) {
      const l = nach([f, { t: 'karte', id: 'fluch' }])
      expect(l.wahl!.nrn).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])
    }
    const deck = [{ nr: 1, id: 'start', plus: false }]
    const ausbauen: Folge = { t: 'deck', tat: 'ausbauen', anzahl: 1 }
    const l = nach(
      [
        { ...chance, dann: [ausbauen] },
        { t: 'ausbauenZufall', anzahl: 1 },
      ],
      { deck },
    )
    expect(l.wahl).toBeNull()
  })
  it('deck: weniger passende Karten als verlangt, oder gar keine', () => {
    const deck = [
      { nr: 1, id: 'schlechtesGewissen', plus: false },
      { nr: 2, id: 'start', plus: false },
    ]
    expect(nach([{ t: 'deck', tat: 'entfernen', anzahl: 2 }], { deck }).wahl).toMatchObject({
      nrn: [2],
      anzahl: 1,
    })
    const keine = nach([{ t: 'deck', tat: 'entfernen', anzahl: 1 }], { deck: deck.slice(0, 1) })
    expect(keine.wahl).toBeNull()
    expect(erlaubt(keine)).toEqual([weiter])
  })
  it('kampf beginnt beim Weitergehen, auch nach Speichern und Laden', () => {
    const l = nach([{ t: 'kampf', gruppe: 'h10' }])
    expect(l.phase).toBe('spur')
    const geladen = JSON.parse(JSON.stringify(l)) as Lauf
    const n = ja(geladen, weiter)
    expect(n).toMatchObject({ phase: 'kampf', spur: null, kampf: { gruppe: 'h10' } })
    expect(ja(n, { art: 'zugEnde' }).lohn!.posten.some((p) => p?.art === 'relikt')).toBe(true)
  })
  it('chance: beide Ausgänge mit ihrem Satz', () => {
    let gut = 0
    for (let i = 0; i < 1000; i++) {
      const l = ja(
        ereignis(
          [
            moeglichkeit(
              [
                {
                  t: 'chance',
                  prozent: 30,
                  dann: [{ t: 'knochen', n: 1 }],
                  sonst: [{ t: 'knochen', n: -1 }],
                },
              ],
              { danachSonst: 'Schlecht.' },
            ),
          ],
          {},
          `C${i}`,
        ),
        { art: 'option', nr: 0 },
      )
      const ok = l.knochen === 61
      expect(l.spur!.ergebnis).toBe(ok ? 'Gut.' : 'Schlecht.')
      if (ok) gut++
    }
    expect(Math.abs(gut - 300)).toBeLessThan(50)
  })
})

describe('Leckerli ausserhalb des Kampfs', () => {
  it('bei voller Kraft bleibt es liegen', () => {
    const l = Object.assign(lauf(), { leckerli: ['wurst', null, null] })
    nein(l, { art: 'leckerli', platz: 0 })
    expect(arten(l)).not.toContain('leckerli')
  })
  it('nur essbar, wenn überall erlaubt; wegwerfen geht immer', () => {
    let l = lauf()
    Object.assign(l, { kraft: 60, leckerli: ['wurst', 'keks', null] })
    nein(l, { art: 'leckerli', platz: 1 })
    nein(l, { art: 'leckerli', platz: 2 })
    nein(l, { art: 'leckerliWeg', platz: 2 })
    l = ja(l, { art: 'leckerli', platz: 0 })
    expect(l).toMatchObject({ kraft: 72, leckerli: [null, 'keks', null] })
    expect(ja(l, { art: 'leckerliWeg', platz: 1 }).leckerli).toEqual([null, null, null])
  })
})

it('500 Zufallsläufe bis zum Sieg', { timeout: frist(60_000) }, () => {
  const unsinn: Befehl[] = [
    { art: 'zugEnde' },
    { art: 'spiele', nr: 1 },
    { art: 'weiter' },
    { art: 'nimm', was: '7:7' },
    { art: 'kaufe', was: '99' },
    { art: 'waehle', nrn: [-1] },
    { art: 'gehe', reihe: 99, spalte: 0 },
    { art: 'option', nr: 9 },
    { art: 'rast', tat: 'schlafen' },
    { art: 'leckerli', platz: 5 },
  ]
  const besucht = new Set<string>()
  for (let i = 0; i < 500; i++) {
    const bot = { zufall: stroeme(`bot${i}`) }
    let l = lauf(`Z${i}`, { stufe: i % 6 })
    let schritte = 0
    // Ohne expect: Die Schleife läuft hunderttausendfach.
    const pruefe = (gut: boolean, was: string) => {
      if (!gut) throw new Error(`Lauf Z${i}, Schritt ${schritte}: ${was}`)
    }
    while (l.phase !== 'sieg') {
      pruefe(++schritte < 1000, 'findet kein Ende')
      besucht.add(l.phase + (l.wahl ? `:${l.wahl.tat}` : ''))
      const b = erlaubt(l)
      pruefe(b.length > 0, 'nichts erlaubt')
      const befehl = waehleAus(bot, 'weg', b)
      const vorher = JSON.stringify(l)
      const falsch = unsinn[ganz(bot, 'weg', 0, unsinn.length - 1)]!
      if (!b.some((x) => JSON.stringify(x) === JSON.stringify(falsch)))
        pruefe(tu(l, falsch).lauf === l, 'Unerlaubtes ausgeführt')
      const neu = tu(l, befehl)
      const geladen = tu(JSON.parse(vorher) as Lauf, befehl)
      pruefe(neu.lauf !== l, `erlaubt, aber abgelehnt: ${JSON.stringify(befehl)}`)
      pruefe(JSON.stringify(geladen) === JSON.stringify(neu), 'nach dem Laden anders')
      pruefe(JSON.stringify(l) === vorher, 'Eingabe verändert')
      l = neu.lauf
      pruefe(l.knochen >= 0, 'Knochen negativ')
      pruefe(l.kraft >= 1 && l.kraft <= l.maxKraft, 'Kraft ausserhalb')
      pruefe(new Set(l.deck.map((k) => k.nr)).size === l.deck.length, 'Kartennummer doppelt')
      pruefe(new Set(l.relikte.map((r) => r.id)).size === l.relikte.length, 'Relikt doppelt')
      pruefe(l.leckerli.length === 3, 'Leckerliplätze')
    }
    expect(erlaubt(l)).toEqual([])
    nein(l, weiter)
    expect(l.zaehler).toMatchObject({ bosse: 3, reihen: 30 })
  }
  for (const p of ['weg', 'kampf', 'lohn', 'rast', 'stand', 'kiste', 'spur']) expect(besucht).toContain(p)
  for (const w of [
    'stand:entfernen',
    'rast:ausbauen',
    'spur:entfernen',
    'spur:verwandeln',
    'spur:verdoppeln',
  ])
    expect(besucht).toContain(w)
})
