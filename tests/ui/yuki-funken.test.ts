import { expect, it, vi } from 'vitest'
import { gebiettext, alsText } from '../../src/daten/kartentext.ts'
import { gib, kurzschluss, puste, schaden, wenn, z, ziehen } from '../../src/daten/bausteine.ts'
import { GEBIETE } from '../../src/daten/index.ts'
import type { Ereignis, Haken } from '../../src/sim/typen.ts'
import { vorschau } from '../../src/sim/kampf.ts'
import type { Bewegung } from '../../src/ui/kampf/bewegung.ts'
import { zeigeHundeereignis, type Werkzeug } from '../../src/ui/kampf/hundeereignisse.ts'
import {
  blitzpfad,
  erstelleFunken,
  leitung,
  schlaege,
  verbundene,
} from '../../src/ui/kampf/zeichen/yuki-funken.ts'
import { karte, probe } from '../sim/hunde/hilfe.ts'

karte('uiFunke', [wenn({ art: 'keinSchutz' }, [kurzschluss(z(2))])])
karte('uiBiss', [schaden(z(5), 'alle')])

it('Funken verbinden ohne Ziel alle Nassen, mit Ziel nur, wen es trifft', () => {
  const p = probe({ hand: ['uiFunke', 'uiBiss'], gegner: ['puppe', 'puppe', 'puppe'] })
  const [a, b, c] = p.g.map((g) => g.nr) as [number, number, number]
  p.g[0]!.zustaende.nass = 2
  p.g[2]!.zustaende.nass = 1
  const [funke, biss] = p.k.hand as [(typeof p.k.hand)[0], (typeof p.k.hand)[0]]
  expect(verbundene(p.l, funke, null)).toEqual([a, c])
  expect(verbundene(p.l, funke, vorschau(p.l, funke.nr, a))).toEqual([a, c])
  // Ein trockenes Ziel löst nichts aus.
  expect(verbundene(p.l, funke, vorschau(p.l, funke.nr, b))).toEqual([])
  expect(verbundene(p.l, biss, vorschau(p.l, biss.nr))).toEqual([])
})

it('je mögliches Ziel der Schaden an allen zusammen, auch an Schutz und Trockenen', () => {
  const p = probe({ hand: ['uiFunke', 'uiBiss'], gegner: ['puppe', 'puppe', 'puppe'] })
  p.g[0]!.zustaende.nass = 2
  p.g[2]!.zustaende.nass = 1
  p.g[2]!.schutz = 3
  const [funke, biss] = p.k.hand
  // 2 je Nass: auf die erste 4 + 4, auf die trockene nichts, auf die dritte 2 + 2
  expect([...schlaege(p.l, funke!).values()]).toEqual([8, 0, 4])
  expect(schlaege(p.l, biss!).size).toBe(0)
})

it('die Funken gehen an Trockenen vorbei und enden bei den Getroffenen', () => {
  const m = (x: number, dran: boolean) => ({ x, y: 100, dran })
  const weg = leitung([m(0, false), m(100, true), m(200, false), m(300, true), m(400, false)])
  expect([weg[0], weg.at(-1), weg.length]).toEqual([{ x: 100, y: 100 }, { x: 300, y: 100 }, 4])
  expect(weg.slice(1, 3).every((q) => q.y < 85)).toBe(true)
  expect(leitung([m(0, false), m(100, false)])).toEqual([])
})

it('der Blitz geht durch alle Punkte', () => {
  const d = blitzpfad([
    { x: 10, y: 20 },
    { x: 110, y: 20 },
    { x: 200, y: 50 },
  ])
  expect(d).toMatch(/^M10 20L/)
  expect(d).toContain('L110 20L')
  expect(d).toMatch(/L200 50$/)
  expect(blitzpfad([])).toBe('')
})

it('jede Bühne räumt ihre eigenen Funken weg, das letzte Zucken räumt auf', () => {
  /** Gerade so viel Browser, wie die Funken brauchen */
  const element = () => {
    const klassen = new Set<string>()
    return {
      setAttribute() {},
      append() {},
      addEventListener() {},
      classList: { toggle: (k: string, an: boolean) => (an ? klassen.add(k) : klassen.delete(k)) },
      an: () => klassen.has('an'),
    }
  }
  let svg = element()
  const createElementNS = (_ns: string, name: string) => {
    const e = element()
    if (name === 'svg') svg = e
    return e
  }
  vi.stubGlobal('document', { createElementNS, createElement: element })
  vi.stubGlobal('Image', function () {
    return element()
  })
  try {
    const baue = () => {
      const enden: (() => void)[] = []
      const bewegung = {
        spiele: (_e: Element, _b: unknown, _ms: number, o: { danach(): void }) => void enden.push(o.danach),
      } as unknown as Bewegung
      const funken = erstelleFunken(element() as unknown as HTMLElement)
      const w = {
        ...{ bewegung, funken, mitte: () => ({ x: 0, y: 0 }), schwebe() {} },
        schweben: element(),
      } as unknown as Werkzeug<never>
      const zucke = () =>
        zeigeHundeereignis({ art: 'kurzschluss', ziel: 1, getroffen: [1, 2], nass: 2 } as Ereignis, false, w)
      return { enden, zucke, an: svg.an }
    }
    const [a, b] = [baue(), baue()]
    a.zucke()
    a.zucke()
    b.zucke()
    a.enden[0]!()
    expect(a.an()).toBe(true)
    a.enden[1]!()
    expect([a.an(), b.an()]).toEqual([false, true])
  } finally {
    vi.unstubAllGlobals()
  }
})

it('Ortsregeln als Text (docs/spec-hunde.md §9), ohne Regel leer', () => {
  const text = (h: Haken) => {
    GEBIETE.uiOrt = {
      ...{ id: 'uiOrt', akt: 1, name: 'P', bilder: { kampf: 'garten', boss: 'obst' } },
      haken: [h],
    }
    return alsText(gebiettext('uiOrt'))
  }
  const beide = (name: string, n: number) => [gib(name, z(n), 'alle'), gib(name, z(n))]
  expect([
    text({ wann: 'zugBeginn', jede: 3, tu: beide('markiert', 2) }),
    text({ wann: 'zugBeginn', jede: 2, tu: [ziehen(z(2)), puste(z(-1))] }),
    text({ wann: 'kampfBeginn', tu: beide('biss', 1) }),
  ]).toEqual([
    'Jeder 3. Zugbeginn: 2 Markiert an alle. Du bekommst 2 Markiert.',
    'Jeder 2. Zugbeginn: Ziehe 2 Karten, dazu 1 Puste weniger.',
    'Kampfbeginn: 1 Biss an alle Maschinen und 1 Biss.',
  ])
  expect(gebiettext('garten')).toEqual([])
  delete GEBIETE.uiOrt
})
