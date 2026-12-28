// Attribute im Kampf: Jedes wirkt, wie sein Text sagt, und die Anzeige stimmt weiter mit den Treffern überein.
import { describe, expect, it } from 'vitest'
import { ATTRIBUTE, GRUPPEN, MASCHINEN, PAKETE } from '../../src/daten/index.ts'
import { absichttext, alsText, attributtext, zustandstext } from '../../src/daten/kartentext.ts'
import { passtAttribut } from '../../src/sim/attribute.ts'
import { absichtSchaden, starteKampf, vorschau } from '../../src/sim/kampf.ts'
import { erlaubt, neuerLauf, tu } from '../../src/sim/lauf.ts'
import type { Lauf } from '../../src/sim/typen.ts'
import { ganz, type MitZufall, stroeme, waehleAus } from '../../src/sim/zufall.ts'
import { pruefeLauf } from '../../src/ui/laufpruefung.ts'
import { frist } from '../../tools/grenzen.ts'
import { pruefeRunde } from './hilfe-absicht.ts'
import { type Probe, probe } from './hilfe-kampf.ts'

const alle = Object.keys(ATTRIBUTE)
/** Eine Maschine mit diesen Attributen, dahinter auf Wunsch andere ohne */
const mit = (id: string, attribute: string[], ...andere: string[]) =>
  probe({ gegner: [id, ...andere], attribute: [attribute] })
const zahlen = (id: string) => [...attributtext(id).matchAll(/\d+/g)].map(Number)
const zahl = (id: string) => zahlen(id)[0]!
const schaden = (p: Probe, i = 0) => absichtSchaden(p.l, p.k.gegner[i]!.nr)?.schaden ?? null
const jetzt = (p: Probe, i = 0) => alsText(absichttext(p.l, p.k.gegner[i]!.nr))

describe('Jedes Attribut wirkt wie im Text', () => {
  it('ohne Angabe gibt es keine Attribute', () => {
    const { g } = probe({ gegner: ['hammer', 'puppe'] })
    for (const x of g) expect(x).not.toHaveProperty('attribute')
    expect(mit('hammer', []).g0).not.toHaveProperty('attribute')
  })

  it('der Kampf merkt sich eine eigene Liste, Unbekanntes fällt sofort auf', () => {
    const liste = ['verbeult', 'stumpf']
    const p = mit('hammer', liste)
    expect(p.g0.attribute).toEqual(liste)
    expect(p.g0.attribute).not.toBe(liste)
    expect(() => mit('hammer', ['gibtsnicht'])).toThrow('gibtsnicht')
  })

  it('mehr als zwei oder doppelte je Maschine wirft der Kampf sofort zurück', () => {
    expect(() => mit('hammer', ['verbeult', 'stumpf', 'rostig'])).toThrow('Höchstens 2')
    expect(() => mit('hammer', ['stumpf', 'stumpf'])).toThrow('Höchstens 2')
    expect(() => probe({ gegner: ['hammer', 'puppe'], attribute: [[], ['robust', 'robust']] })).toThrow(
      'Höchstens 2',
    )
    // Je Maschine gezählt, nicht je Gruppe
    const { g } = probe({
      gegner: ['hammer', 'puppe'],
      attribute: [
        ['verbeult', 'stumpf'],
        ['verbeult', 'rostig'],
      ],
    })
    expect(g.map((x) => x.attribute?.length)).toEqual([2, 2])
  })

  it('verbeult und robust ändern die Kraft', () => {
    for (const [id, vorzeichen] of [
      ['verbeult', -1],
      ['robust', 1],
    ] as const) {
      const kraft = 100 + vorzeichen * zahl(id)
      expect(mit('hammer', [id]).g0).toMatchObject({ kraft, maxKraft: kraft })
    }
  })

  it('stumpf und scharf ändern den Schaden vor Biss, nie unter 1', () => {
    expect(schaden(mit('hammer', ['stumpf']))).toBe(8)
    expect(schaden(mit('hammer', ['scharf']))).toBe(12) // 11.5 gerundet
    const p = mit('hammer', ['stumpf'])
    p.g0.zustaende.biss = 3
    expect(schaden(p)).toBe(11)
    const { hammer } = MASCHINEN
    MASCHINEN.hammer = {
      ...hammer!,
      zuege: { hau: { ...hammer!.zuege.hau!, tu: [{ t: 'angriff', schaden: 0.6 }] } },
    }
    try {
      expect(schaden(mit('hammer', ['stumpf']))).toBe(1)
    } finally {
      MASCHINEN.hammer = hammer!
    }
  })

  it('Schadensattribute ändern bei jeder passenden Maschine mindestens einen Angriff', () => {
    const treffer = (id: string, attribute: string[]) =>
      Object.values(MASCHINEN[id]!.zuege).map(({ id: zug }) => {
        const p = mit(id, attribute)
        p.g0.absicht = { zug }
        return schaden(p)
      })
    for (const a of ['stumpf', 'scharf'])
      for (const id of Object.keys(MASCHINEN))
        if (passtAttribut(id, a, 1)) expect(treffer(id, [a]), `${a} ${id}`).not.toEqual(treffer(id, []))
  })

  it('auch das Platzen unter Druck wird stumpfer, im Text wie in echt', () => {
    const p = probe({ gegner: ['boiler', 'puppe'], attribute: [['stumpf']], hand: ['wucht'] })
    p.g0.zustaende.druck = 1
    expect(alsText(zustandstext('druck', 1, p.l, p.g0.nr))).toContain('macht dir 11 Schaden')
    expect(jetzt(p)).toContain('11 Schaden')
    p.spiele('wucht', p.g0)
    expect(p.l.kraft).toBe(72 - 11)
  })

  it('rostig nimmt je Treffer mehr, in der Vorschau wie in echt', () => {
    const verlust = (attribute: string[]) => {
      const p = probe({ gegner: ['puppe', 'puppe'], attribute: [attribute], hand: ['aufreissen'] })
      const vorher = vorschau(p.l, p.nr('aufreissen'), p.g0.nr).gegner[0]!.kraft
      p.spiele('aufreissen', p.g0)
      expect(100 - p.g0.kraft).toBe(vorher)
      return vorher
    }
    expect(verlust(['rostig']) - verlust([])).toBe(zahl('rostig'))
    // Leckerli sind keine Angriffe.
    const p = probe({ gegner: ['puppe'], attribute: [['rostig']], leckerli: ['stock'] })
    p.tu({ art: 'leckerli', platz: 0 })
    expect(p.g0.kraft).toBe(95)
  })

  it('träge tut in der ersten Runde nichts, danach beginnt ihr Muster von vorn', () => {
    const p = mit('toaster', ['traege'], 'tumbler')
    const q = mit('tumbler', ['traege'])
    expect([schaden(p), schaden(p, 1), schaden(q)]).toEqual([null, 6, null])
    expect(jetzt(q)).toBe('Erster Gang: kommt erst nächste Runde.')
    pruefeRunde(q, 'Runde 1')
    expect(q.arten()).not.toContain('gegnerZug')
    expect(q.g0.absicht).toEqual({ zug: 'gang1' })
    expect(schaden(q)).toBe(6)
    pruefeRunde(q, 'Runde 2')
    expect(schaden(q)).toBe(10)
  })

  it('träge und eingefroren: Das Eis hält bis zur nächsten Handlung', () => {
    const p = mit('tumbler', ['traege'])
    p.g0.zustaende.eingefroren = 1
    pruefeRunde(p, 'wartet')
    expect(p.g0).toMatchObject({ absicht: { zug: 'gang1' }, zustaende: { eingefroren: 1 } })
    pruefeRunde(p, 'eingefroren')
    expect(p.g0).toMatchObject({ absicht: { zug: 'gang2' }, zustaende: {} })
  })

  it.each([
    ['wacklig', 'matt'],
    ['stachlig', 'struppig'],
    ['geoelt', 'erholung'],
  ])('%s beginnt mit dem Zustand', (id, z) => {
    expect(mit('hammer', [id]).g0.zustaende).toEqual({ [z]: zahl(id) })
  })

  it('Anfangswerte zählen zu denen der Maschine und zum Biss durch Relikte', () => {
    const p = probe({ gegner: ['igel'], attribute: [['stachlig', 'gepanzert']], relikte: ['strenge'] })
    expect(p.g0.zustaende).toEqual({ struppig: 5 + zahl('stachlig'), biss: 1 })
    expect(MASCHINEN.igel!.start).toEqual({ zustaende: { struppig: 5 } })
    expect(mit('geschirrspueler', ['gepanzert']).g0.schutz).toBe(20 + zahl('gepanzert'))
  })

  it('gepanzert und schützend: Schutz für den ersten Zug des Helden', () => {
    const p = mit('puppe', ['gepanzert'])
    expect(p.g0.schutz).toBe(zahl('gepanzert'))
    expect(p.zugEnde().g0.schutz).toBe(0)
    const n = zahl('schuetzend')
    const q = probe({ gegner: ['puppe', 'hammer', 'puppe'], attribute: [[], ['schuetzend'], ['schuetzend']] })
    expect(q.g.map((g) => g.schutz)).toEqual([2 * n, n, n])
    expect(q.zugEnde().g.map((g) => g.schutz)).toEqual([0, 0, 0])
  })

  it('undicht verliert Kraft, auch hinter Schutz, und kann daran ausfallen', () => {
    const n = zahl('undicht')
    const p = mit('puppe', ['undicht'], 'puppe')
    expect(p.zugEnde().g.map((g) => g.kraft)).toEqual([100 - n, 100])
    p.g0.schutz = 50
    p.g0.zustaende.blechpanzer = 1
    expect(p.zugEnde().g0).toMatchObject({ kraft: 100 - 2 * n, schutz: 50 })
    p.g0.kraft = n
    p.zugEnde()
    expect(p.finde('besiegt')).toEqual([{ art: 'besiegt', nr: p.k.gegner[0]!.nr }])
    const q = mit('puppe', ['undicht'])
    q.g0.kraft = 1
    q.zugEnde()
    expect([q.l.phase, q.finde('kampfEnde')]).toEqual(['lohn', [{ art: 'kampfEnde', sieg: true }]])
  })

  it('überhitzt bekommt am Rundenende Biss', () => {
    const p = mit('hammer', ['ueberhitzt'])
    expect(schaden(p)).toBe(10)
    pruefeRunde(p, 'Runde 1')
    expect(p.g0.zustaende).toEqual({ biss: zahl('ueberhitzt') })
    expect(schaden(p)).toBe(10 + zahl('ueberhitzt'))
  })

  it('anfeuernd, fürsorglich und reparierend wirken nur auf die anderen', () => {
    const reihe = ['puppe', 'puppe', 'puppe']
    const nach = (id: string) => {
      const p = probe({ gegner: reihe, attribute: [[], [id]] })
      for (const g of p.g) g.kraft = 50
      return p.zugEnde().g
    }
    expect(nach('anfeuernd').map((g) => g.zustaende.biss ?? 0)).toEqual(
      [1, 0, 1].map((x) => x * zahl('anfeuernd')),
    )
    // Der Schutz steht im nächsten Zug des Helden noch da.
    expect(nach('fuersorglich').map((g) => g.schutz)).toEqual([1, 0, 1].map((x) => x * zahl('fuersorglich')))
    expect(nach('reparierend').map((g) => g.kraft)).toEqual(
      [1, 0, 1].map((x) => 50 + x * zahl('reparierend')),
    )
  })

  it('jedes Attribut ist oben geprüft', () => {
    // Kommt eines dazu, gehört sein Test in diesen Abschnitt.
    expect(alle).toHaveLength(16)
  })
})

describe('Rundenende', () => {
  it('wirkt erst, wenn alle gehandelt haben', () => {
    const p = probe({ gegner: ['hammer', 'hammer'], attribute: [['anfeuernd'], ['anfeuernd']] })
    pruefeRunde(p, 'Runde 1')
    expect(p.finde('schaden').map((e) => e.kraft)).toEqual([10, 10])
    const arten = p.arten()
    expect(arten.indexOf('zustand')).toBeGreaterThan(arten.lastIndexOf('gegnerZug'))
    expect([schaden(p), schaden(p, 1)]).toEqual([11, 11])
  })

  it('Ausgefallene lösen nichts mehr aus, auch wenn sie erst im Gegnerzug fallen', () => {
    const p = probe({
      gegner: ['hammer', 'puppe'],
      attribute: [['fuersorglich', 'anfeuernd']],
      zustaende: { struppig: 5 },
    })
    p.g0.kraft = 3
    p.zugEnde()
    expect(p.g).toMatchObject([{ id: 'puppe', schutz: 0, zustaende: {} }])
  })

  it('platzt ein undichter Boiler am Rundenende, trifft er den Helden, und die Vorschau weiss es', () => {
    const p = mit('boiler', ['undicht'], 'puppe')
    p.g0.kraft = 2
    pruefeRunde(p, 'platzt')
    expect(p.arten()).toContain('geplatzt')
    expect(p.l.kraft).toBe(72 - 14)
  })

  it('Doppelschicht: Fällt die undichte aus, wird die andere wütend', () => {
    const p = mit('schichtofen', ['undicht'], 'schichtboiler')
    p.g0.kraft = 1
    pruefeRunde(p, 'fällt')
    expect(p.g).toMatchObject([{ id: 'schichtboiler', zustaende: { biss: 5 } }])
  })

  it('Gerufene haben keine Attribute, bekommen aber, was anderen gilt', () => {
    const p = mit('kuehlschrank', ['fuersorglich', 'robust'], 'puppe')
    p.zugEnde()
    const toaster = p.g.filter((g) => g.id === 'toaster')
    expect(toaster).toHaveLength(2)
    for (const g of toaster) {
      expect(g).not.toHaveProperty('attribute')
      expect(g.schutz).toBe(zahl('fuersorglich'))
    }
  })
})

/** Bis zu zwei zufällige Attribute, die zu den Maschinen dieser Gruppe passen */
function wuerfle(w: MitZufall, maschinen: string[]): string[][] {
  return maschinen.map((id) => {
    const schon: string[] = []
    for (let n = ganz(w, 'weg', 0, 2); n > 0; n--) {
      const frei = alle.filter((a) => passtAttribut(id, a, maschinen.length, schon))
      if (frei.length > 0) schon.push(waehleAus(w, 'weg', frei))
    }
    return schon
  })
}

describe('Anzeige gleich Treffer', () => {
  it(
    'jedes Attribut an jeder Maschine, allein und links oder rechts von einer anderen',
    { timeout: frist(60_000) },
    () => {
      let geprueft = 0
      for (const a of alle)
        for (const id of Object.keys(MASCHINEN)) {
          const reihen: [string[], string[][]][] = [
            [[id], [[a]]],
            [[id, 'hammer'], [[a]]],
            [
              ['drohne', id],
              [[], [a]],
            ],
          ]
          for (const [gegner, attribute] of reihen) {
            if (!passtAttribut(id, a, gegner.length)) continue
            const p = probe({ gegner, attribute })
            for (let i = 0; i < 6 && p.l.phase === 'kampf'; i++) {
              p.l.kraft = p.l.maxKraft = 5000
              pruefeRunde(p, `${a}: ${gegner.join()}`)
            }
            geprueft++
          }
        }
      expect(geprueft).toBeGreaterThan(800)
    },
  )

  it('zufällige Paare von Attributen in allen Gruppen', { timeout: frist(60_000) }, () => {
    const w = { zufall: stroeme('PAARE') }
    for (const { id, maschinen } of Object.values(GRUPPEN))
      for (let i = 0; i < 6; i++) {
        const attribute = wuerfle(w, maschinen)
        const zustaende: Record<string, number> = [{}, { struppig: 4 }, { markiert: 3, blech: 1 }][i % 3]!
        const p = probe({ gruppe: id, attribute, zustaende, seed: `${id}${i}` })
        for (let n = 0; n < 8 && p.l.phase === 'kampf'; n++) {
          p.l.kraft = p.l.maxKraft = 5000
          pruefeRunde(p, `${id} ${JSON.stringify(attribute)}`)
        }
      }
  })
})

describe('Spielstand', () => {
  const stand = (attribute?: unknown): Lauf => {
    const { l } = probe({ gegner: ['toaster', 'drohne'], attribute: [['verbeult', 'traege']] })
    l.kampf!.gruppe = 'drohneMitToaster'
    l.weg.boss = 'bossSchnitter'
    const g = l.kampf!.gegner[0]! as unknown as Record<string, unknown>
    if (attribute === undefined) delete g.attribute
    else g.attribute = attribute
    return JSON.parse(JSON.stringify(l)) as Lauf
  }
  it.each<[string, unknown, string | null]>([
    ['von früher, ohne Attribute', undefined, null],
    ['keine', [], null],
    ['zwei', ['verbeult', 'traege'], null],
    ['unbekannt, vielleicht aus einer neueren Fassung', ['gibtsnicht'], 'unbekannt'],
    ['geerbter Name', ['constructor'], 'unbekannt'],
    ['drei', ['verbeult', 'traege', 'rostig'], 'beschaedigt'],
    ['doppelt', ['verbeult', 'verbeult'], 'beschaedigt'],
    ['kein Feld', 'verbeult', 'beschaedigt'],
    ['null', null, 'beschaedigt'],
  ])('%s', (_, attribute, grund) => {
    expect(pruefeLauf(stand(attribute))).toBe(grund)
  })

  it('ein alter Stand mitten im Kampf spielt weiter', () => {
    let l = stand()
    for (let i = 0; i < 5; i++) {
      l = tu(l, { art: 'zugEnde' }).lauf
      expect(pruefeLauf(l)).toBeNull()
    }
    expect(l.kampf!.runde).toBe(6)
  })
})

it(
  '300 Zufallsläufe mit zufälligen Attributen, nach jedem Befehl gespeichert und geladen',
  { timeout: 600_000 },
  () => {
    const w = { zufall: stroeme('ATTRIBUTE') }
    const frei = PAKETE.flatMap((p) => [...p.karten, ...p.relikte])
    const gesehen = new Set<string>()
    const enden = { sieg: 0, niederlage: 0 }
    const gruppen = Object.values(GRUPPEN).filter((g) => g.id !== 'probe' && g.id !== 'verstaerkt')
    for (let i = 0; i < 300; i++) {
      const g = gruppen[i % gruppen.length]!
      const l = neuerLauf({ seed: `A${i}`, held: 'ronja', stufe: i % 11, frei })
      if (i % 2) l.kraft = l.maxKraft = 5000
      const attribute = wuerfle(w, g.maschinen)
      attribute.flat().forEach((a) => gesehen.add(a))
      starteKampf(l, g.id, [], attribute)
      let a = l
      let b = l
      for (let n = 0; a.phase === 'kampf'; n++) {
        if (n > 5000) throw new Error(`Kampf ${i} gegen ${g.id} endet nicht`)
        for (const m of a.kampf!.gegner)
          if (m.kraft > 0) expect(alsText(absichttext(a, m.nr))).toMatch(/^.+: .+\.$/)
        const befehle = erlaubt(a)
        const besser = befehle.filter((x) => x.art !== 'zugEnde' && x.art !== 'leckerliWeg')
        const befehl = waehleAus(w, 'weg', besser.length > 0 ? besser : befehle)
        a = tu(a, befehl).lauf
        // Einmal am Stück gespielt, einmal nach jedem Befehl gespeichert und geladen
        const geladen = JSON.parse(JSON.stringify(b)) as Lauf
        expect(pruefeLauf(geladen)).toBeNull()
        b = tu(geladen, befehl).lauf
      }
      expect(b).toEqual(a)
      enden[a.phase === 'niederlage' ? 'niederlage' : 'sieg']++
    }
    expect([...gesehen].sort()).toEqual([...alle].sort())
    expect(enden.sieg).toBeGreaterThan(50)
    expect(enden.niederlage).toBeGreaterThan(20)
  },
)
