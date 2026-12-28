// Attribute der Maschinen: Namen in allen Geschlechtern, erzeugte Texte, was zu welcher Maschine passt.
import { describe, expect, it } from 'vitest'
import { ATTRIBUTE, GRUPPEN, MASCHINEN } from '../../src/daten/index.ts'
import { attributname, attributtext, maschinenname } from '../../src/daten/kartentext.ts'
import { passtAttribut } from '../../src/sim/attribute.ts'

const alle = Object.keys(ATTRIBUTE)
const bosse = new Set(Object.values(GRUPPEN).flatMap((g) => (g.art === 'boss' ? g.maschinen : [])))
const gewoehnliche = Object.keys(MASCHINEN).filter((id) => !bosse.has(id))

describe('Namen', () => {
  it.each<[string, string[] | undefined, string]>([
    ['toaster', undefined, 'Toaster'],
    ['toaster', [], 'Toaster'],
    ['toaster', ['verbeult'], 'Verbeulter Toaster'],
    ['drohne', ['verbeult'], 'Verbeulte Drohne'],
    ['laufband', ['verbeult'], 'Verbeultes Laufband'],
    ['toaster', ['verbeult', 'stumpf'], 'Verbeulter, stumpfer Toaster'],
    ['laufband', ['traege', 'geoelt'], 'Träges, geöltes Laufband'],
    ['presse', ['ueberhitzt', 'fuersorglich'], 'Überhitzte, fürsorgliche Presse'],
    ['schichtofen', ['scharf'], 'Scharfer Backofen, Frühschicht'],
    // Namen mit Artikel bleiben, wie sie sind
    ['schnitter', ['verbeult'], 'Der Schnitter'],
    ['kehrmaschine', ['verbeult', 'stumpf'], 'Die Kehrmaschine'],
    ['werk', ['verbeult'], 'Das Werk'],
  ])('%s mit %j', (id, attribute, name) => {
    expect(maschinenname(id, attribute)).toBe(name)
  })

  it('jedes Attribut beugt sich in allen Geschlechtern', () => {
    const formen = alle.map((id) => (['m', 'f', 'n'] as const).map((g) => attributname(id, g)))
    for (const [m, f, n] of formen) {
      expect(m).toBe(`${f}r`)
      expect(n).toBe(`${f}s`)
    }
    expect(new Set(formen.flat()).size).toBe(alle.length * 3)
    expect(attributname('traege', 'f')).toBe('träge')
    expect(() => attributname('gibtsnicht', 'm')).toThrow('gibtsnicht')
  })

  it('das Geschlecht passt zum Artikel, wo einer im Namen steht', () => {
    const artikel = { m: 'Der', f: 'Die', n: 'Das' }
    for (const { name, geschlecht } of Object.values(MASCHINEN)) {
      const steht = /^(Der|Die|Das) /.exec(name)?.[1]
      if (steht) expect(steht, name).toBe(artikel[geschlecht])
    }
  })
})

it('sechs schwächen, sechs stärken, vier wirken auf die Gruppe', () => {
  const zahl = (art: string) => Object.values(ATTRIBUTE).filter((a) => a.art === art).length
  expect(['schwach', 'stark', 'gruppe'].map(zahl)).toEqual([6, 6, 4])
})

it('Texte entstehen aus den Werten', () => {
  expect(Object.fromEntries(alle.map((id) => [id, attributtext(id)]))).toEqual({
    verbeult: 'Hat 20\u00a0% weniger Kraft.',
    stumpf: 'Macht 20\u00a0% weniger Schaden.',
    rostig: 'Nimmt aus Angriffen je Treffer 2 Schaden mehr.',
    traege: 'Handelt in der ersten Runde nicht.',
    wacklig: 'Beginnt mit 3 Matt.',
    undicht: 'Am Rundenende: verliert 3 Kraft.',
    robust: 'Hat 20\u00a0% mehr Kraft.',
    scharf: 'Macht 15\u00a0% mehr Schaden.',
    gepanzert: 'Beginnt mit 10 Schutz.',
    ueberhitzt: 'Am Rundenende: bekommt 1 Biss.',
    stachlig: 'Beginnt mit 2 Struppig.',
    geoelt: 'Beginnt mit 5 Erholung.',
    fuersorglich: 'Am Rundenende: gibt den anderen 5 Schutz.',
    anfeuernd: 'Am Rundenende: gibt den anderen 1 Biss.',
    reparierend: 'Am Rundenende: heilt die anderen um 4 Kraft.',
    schuetzend: 'Die anderen beginnen mit 8 Schutz.',
  })
  const { verbeult } = ATTRIBUTE
  ATTRIBUTE.verbeult = { ...verbeult!, kraft: 0.7, start: { schutz: 4, zustaende: { biss: 1 } } }
  try {
    expect(attributtext('verbeult')).toBe('Hat 30\u00a0% weniger Kraft. Beginnt mit 4 Schutz und 1 Biss.')
  } finally {
    ATTRIBUTE.verbeult = verbeult!
  }
})

describe('Was passt', () => {
  it('nichts auf Bossen, auf jede andere Maschine mindestens zehn', () => {
    for (const id of bosse) for (const a of alle) expect(passtAttribut(id, a, 3), `${id} ${a}`).toBe(false)
    for (const id of gewoehnliche)
      expect(alle.filter((a) => passtAttribut(id, a, 2)).length, id).toBeGreaterThanOrEqual(10)
  })

  it('jedes Attribut passt irgendwo, Gruppen-Attribute erst ab zwei Maschinen', () => {
    for (const a of alle) {
      expect(
        gewoehnliche.some((id) => passtAttribut(id, a, 2)),
        a,
      ).toBe(true)
      expect(passtAttribut('toaster', a, 1), a).toBe(ATTRIBUTE[a]!.art !== 'gruppe')
    }
  })

  it('kein Schadensattribut ohne Angriff', () => {
    MASCHINEN.friedlich = { ...MASCHINEN.toaster!, id: 'friedlich', zuege: {} }
    try {
      const nicht = alle.filter((a) => !passtAttribut('friedlich', a, 2))
      expect(nicht.sort()).toEqual(['scharf', 'stumpf', 'ueberhitzt', 'wacklig'])
    } finally {
      delete MASCHINEN.friedlich
    }
  })

  it('Matt nur, wenn in dieser Zeit sicher ein Angriff kommt', () => {
    expect(passtAttribut('mikrowelle', 'wacklig', 1)).toBe(false)
    expect(passtAttribut('presse', 'wacklig', 1)).toBe(true)
    expect(passtAttribut('drohne', 'wacklig', 1)).toBe(true)
  })

  it('nichts, was die Maschine selbst wieder ablegt', () => {
    expect(passtAttribut('tauchsieder', 'stachlig', 1)).toBe(false)
    expect(passtAttribut('toaster', 'stachlig', 1)).toBe(true)
  })

  it('höchstens zwei, nie dasselbe, nie was sich aufhebt, in beiden Richtungen', () => {
    const zusammen = (a: string, b: string) => passtAttribut('toaster', b, 2, [a])
    expect(zusammen('verbeult', 'stumpf')).toBe(true)
    expect(passtAttribut('toaster', 'rostig', 2, ['verbeult', 'stumpf'])).toBe(false)
    for (const [a, b] of [
      ['verbeult', 'verbeult'],
      ['verbeult', 'robust'],
      ['stumpf', 'scharf'],
      ['wacklig', 'scharf'],
      ['undicht', 'geoelt'],
    ] as const)
      expect([zusammen(a, b), zusammen(b, a)], `${a} ${b}`).toEqual([false, false])
    for (const a of alle) for (const b of alle) expect(zusammen(a, b), `${a} ${b}`).toBe(zusammen(b, a))
  })

  it('unbekannte Kennungen fallen auf', () => {
    expect(() => passtAttribut('toaster', 'gibtsnicht', 1)).toThrow('gibtsnicht')
    expect(() => passtAttribut('gibtsnicht', 'verbeult', 1)).toThrow('gibtsnicht')
  })
})
