// Was eine Maschine vorhat, in Worten.
import { absichtSchaden } from '../../sim/kampf.ts'
import { hatZustand, maschinenSchaden, wartetNoch } from '../../sim/rechnen.ts'
import type { Gegner, Lauf, MaschinenBaustein, Textzeile } from '../../sim/typen.ts'
import { karte as karteDef, maschine, zustand } from '../index.ts'
import { mitBegriffen } from './fachwoerter.ts'
import { platzen } from './haken.ts'
import { fest, marke, reihe, stueck, zahlwort } from './zahlen.ts'

/** Was sie tut, als Verb und Rest: Gleiche Verben hintereinander fallen zusammen. */
export function handelt(
  b: MaschinenBaustein,
  schaden: string,
  lauf?: Lauf,
  g?: Gegner,
): [verb: string, rest: string] {
  switch (b.t) {
    case 'angriff':
      return ['macht', `${schaden} Schaden${b.je ? ' (mehr mit jedem Ölfleck)' : ''}`]
    case 'schutz':
      return [b.ziel === 'selbst' ? 'bekommt' : 'gibt den anderen', `${marke(fest(b.n))} Schutz`]
    case 'zustand': {
      const { name, erklaerung = '' } = zustand(b.z)
      if (b.n < 0) return ['verliert', `«${name}»`]
      if (b.z === 'ausweichen' && b.ziel === 'selbst') return ['weicht', 'aus']
      if (b.z === 'druck' && b.ziel === 'selbst')
        return ['setzt', `sich unter Druck (platzt beim Ausfallen: ${marke(platzen(b.z, lauf, g))} Schaden)`]
      const verb = { selbst: 'bekommt', held: 'gibt dir', andere: 'gibt den anderen' }[b.ziel]
      // Bei Zuständen ohne Höhe sagt die Zahl nichts.
      return [verb, erklaerung.includes('{n}') ? `${marke(fest(b.n))} ${name}` : `«${name}»`]
    }
    case 'karte': {
      const wohin = { hand: 'auf deine Hand', ablage: 'in deine Ablage', zug: 'in deinen Nachziehstapel' }
      return ['legt', `${stueck(fest(b.anzahl), karteDef(b.id))} ${wohin[b.nach]}`]
    }
    case 'ruf':
      return ['ruft', stueck(fest(b.anzahl), maschine(b.maschine))]
    case 'heilen':
      return ['heilt', `${b.ziel === 'andere' ? 'die anderen um ' : ''}${marke(fest(b.n))} Kraft`]
    case 'verlust':
      return ['verliert', `${marke(fest(b.n))} Kraft`]
    case 'einsaugen':
      return [
        'saugt',
        `${zahlwort(fest(b.anzahl), 'Handkarte', 'Handkarten')} ein, bis sie ${marke(fest(b.bis))} Kraft verliert`,
      ]
    case 'eigen':
      throw new Error(`Eigene Wirkung «${b.id}» hat keinen Text`)
  }
}

/** Klartext der Absicht mit dem Schaden, der wirklich kommt. Leer, wenn die Maschine nicht mehr steht. */
export function absichttext(lauf: Lauf, gegnerNr: number): Textzeile {
  const g = lauf.kampf?.gegner.find((o) => o.nr === gegnerNr && o.kraft > 0)
  if (!g) return []
  const zug = maschine(g.id).zuege[g.absicht.zug]
  if (!zug) return []
  if (hatZustand(g, 'eingefroren')) return mitBegriffen(`${zug.name}: fällt aus.`)
  if (wartetNoch(lauf.kampf, g)) return mitBegriffen(`${zug.name}: kommt erst nächste Runde.`)
  const angriff = zug.tu.find((b) => b.t === 'angriff')
  const kommt = absichtSchaden(lauf, gegnerNr)
  let schaden = ''
  if (angriff && kommt) {
    // Bei Ölflecken ist die Grundzahl 0, dort gilt der gerechnete Wert.
    const basis = angriff.je ? kommt.schaden : maschinenSchaden(lauf, g.id, angriff.schaden, g.attribute)
    if (kommt.treffer) schaden = reihe(kommt.treffer.map((wert) => marke({ wert, basis })))
    else
      schaden = `${kommt.mal > 1 ? `${marke(fest(kommt.mal))}× ` : ''}${marke({ wert: kommt.schaden, basis })}`
  }
  const allein = !lauf.kampf?.gegner.some((o) => o.kraft > 0 && o.nr !== gegnerNr)
  const taten = zug.tu
    // Steht sonst niemand mehr, geht es ins Leere.
    .filter((b) => !(allein && 'ziel' in b && b.ziel === 'andere'))
    // Was sie gar nicht hat, verliert sie auch nicht.
    .filter((b) => b.t !== 'zustand' || b.n > 0 || (g.zustaende[b.z] ?? 0) > 0)
    .map((b) => handelt(b, schaden, lauf, g))
    .map(([verb, rest], i, alle) => (alle[i - 1]?.[0] === verb ? rest : `${verb} ${rest}`))
  const laedt = zug.absicht.includes('laden')
  // Schutz verrät nicht, dass danach ein Schlag kommt.
  if (laedt && (taten.length === 0 || zug.absicht.includes('schutz'))) taten.unshift('holt aus')
  if (taten.length === 0) taten.push(zug.absicht.includes('pause') ? 'macht Pause' : 'läuft ins Leere')
  return mitBegriffen(`${zug.name}: ${reihe(taten)}.`)
}
