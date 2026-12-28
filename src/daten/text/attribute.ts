// Attribute der Maschinen in Worten: das gebeugte Wort, der ganze Name und was es bewirkt.
import type { AttributDef, MaschineDef } from '../../sim/typen.ts'
import { attribut, maschine, zustand } from '../index.ts'
import { handelt } from './absicht.ts'
import { alsText, mitBegriffen } from './fachwoerter.ts'
import { gross, reihe } from './zahlen.ts'

const ENDUNG = { m: 'er', f: 'e', n: 'es' }
/** Das einzelne gebeugte Wort, klein geschrieben: «verbeulter» */
export const attributname = (id: string, geschlecht: MaschineDef['geschlecht']): string =>
  attribut(id).stamm + ENDUNG[geschlecht]

/** «Verbeulter, stumpfer Toaster». Namen mit Artikel bleiben, wie sie sind. */
export function maschinenname(id: string, attribute: readonly string[] = []): string {
  const { name, geschlecht } = maschine(id)
  if (attribute.length === 0 || /^(Der|Die|Das) /.test(name)) return name
  return `${gross(attribute.map((a) => attributname(a, geschlecht)).join(', '))} ${name}`
}

const prozent = (faktor: number, was: string) =>
  `${Math.round(Math.abs(faktor - 1) * 100)}\u00a0% ${faktor < 1 ? 'weniger' : 'mehr'} ${was}`

const anfang = ({ schutz, zustaende = {} }: NonNullable<AttributDef['start']>): string =>
  reihe([
    ...(schutz ? [`${schutz} Schutz`] : []),
    ...Object.entries(zustaende).map(([z, n]) => `${n} ${zustand(z).name}`),
  ])

/** Was das Attribut bewirkt, in ganzen Sätzen aus seinen Werten */
export function attributtext(id: string): string {
  const d = attribut(id)
  const saetze: string[] = []
  if (d.kraft !== undefined) saetze.push(`Hat ${prozent(d.kraft, 'Kraft')}.`)
  if (d.schaden !== undefined) saetze.push(`Macht ${prozent(d.schaden, 'Schaden')}.`)
  if (d.trefferPlus) saetze.push(`Nimmt aus Angriffen je Treffer ${d.trefferPlus} Schaden mehr.`)
  if (d.wartet) saetze.push('Handelt in der ersten Runde nicht.')
  if (d.start) saetze.push(`Beginnt mit ${anfang(d.start)}.`)
  if (d.startAndere) saetze.push(`Die anderen beginnen mit ${anfang(d.startAndere)}.`)
  // Angriffe am Rundenende gibt es nicht: Ihre Zahl stünde sonst in keiner Absicht.
  if (d.rundenende) saetze.push(`Am Rundenende: ${reihe(d.rundenende.map((b) => handelt(b, '').join(' ')))}.`)
  return alsText(mitBegriffen(saetze.join(' ')))
}
