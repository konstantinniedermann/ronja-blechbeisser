// Welche Attribute zu welcher Maschine passen. passtAttribut ist nur Auskunft für die Auswahl.
import { attribut, GRUPPEN, maschine } from '../daten/index.ts'
import type { AttributDef, MaschineDef, MaschinenBaustein, Muster } from './typen.ts'

export const ATTRIBUTE_HOECHSTENS = 2

/** Wirft bei zu vielen, doppelten oder unbekannten Attributen einer Maschine. */
export function pruefeAttribute(ids: readonly string[]): void {
  ids.forEach(attribut)
  if (ids.length > ATTRIBUTE_HOECHSTENS || new Set(ids).size < ids.length)
    throw new Error(`Höchstens ${ATTRIBUTE_HOECHSTENS} verschiedene Attribute je Maschine: ${ids.join(', ')}`)
}

const istBoss = (id: string): boolean =>
  Object.values(GRUPPEN).some((g) => g.art === 'boss' && g.maschinen.includes(id))

const greiftAn = (tu: MaschinenBaustein[] = []): boolean => tu.some((b) => b.t === 'angriff')

/** Greift sie in jedem Fenster von so vielen Runden an, wo auch immer ihr Muster beginnt? Bei gewürfelten Handlungen
 * genügt, dass ein Angriff dabei ist. */
function greiftBaldAn(d: MaschineDef, m: Muster, runden: number): boolean {
  if (m.art === 'wahl') return m.zuege.some((z) => greiftAn(d.zuege[z.zug]?.tu))
  const { zuege } = m
  return zuege.every((_, i) =>
    Array.from({ length: runden }, (_, j) => zuege[(i + j) % zuege.length] ?? '').some((zug) =>
      greiftAn(d.zuege[zug]?.tu),
    ),
  )
}

/** Zustände, die das Attribut ihr selbst gibt */
const eigeneZustaende = (a: AttributDef): string[] => [
  ...Object.keys(a.start?.zustaende ?? {}),
  ...(a.rundenende ?? []).flatMap((b) => (b.t === 'zustand' && b.ziel === 'selbst' ? [b.z] : [])),
]

/** Verhindert Sinnloses. `schon`: Attribute, die sie bereits hat; damit fallen auch Paare weg, die sich aufheben. */
export function passtAttribut(
  maschineId: string,
  attributId: string,
  gruppengroesse: number,
  schon: readonly string[] = [],
): boolean {
  const d = maschine(maschineId)
  const a = attribut(attributId)
  if (istBoss(maschineId)) return false
  if (a.art === 'gruppe' && gruppengroesse < 2) return false
  if (schon.length >= ATTRIBUTE_HOECHSTENS || schon.includes(a.id)) return false
  if (schon.some((id) => a.gegen?.includes(id) || attribut(id).gegen?.includes(a.id))) return false

  const zuege = Object.values(d.zuege)
  const eigene = eigeneZustaende(a)
  const brauchtAngriff = a.schaden !== undefined || eigene.includes('biss') || eigene.includes('matt')
  if (brauchtAngriff && !zuege.some((z) => greiftAn(z.tu))) return false
  const matt = a.start?.zustaende?.matt
  if (matt && !greiftBaldAn(d, d.muster, matt)) return false
  // Was sie im Muster selbst ablegt (Tauchsieder: Struppig), wäre nach ein paar Runden ohne Zutun weg.
  return !zuege.some((z) => z.tu.some((b) => b.t === 'zustand' && b.n < 0 && eigene.includes(b.z)))
}
