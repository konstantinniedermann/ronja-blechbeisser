// Ava: Karten mit Echo wirken zu Beginn des nächsten Zugs nochmals mit halber Kraft.
import { karte as karteDef, ZUSTAENDE } from '../daten/index.ts'
import { gueltigesZiel, type Lage, melde } from './lage.ts'
import { erfuellt, FAKTOR_ECHO, FAKTOR_ECHO_VOLL, regel } from './rechnen.ts'
import { auftrag, reiheEin } from './schritte.ts'
import type { Baustein, Echo, Karte, KarteDef, Lauf } from './typen.ts'
import { fuehre, verbraucheRegel } from './wirkung.ts'

const gemerkt = new WeakMap<KarteDef, Baustein[]>()
/** Was von einer Karte hallt: Schaden, Schutz, Kraft, Zustände mit eigener Erklärung und Wegreissen von Schutz */
export function hallendes(d: KarteDef): Baustein[] {
  let tu = gemerkt.get(d)
  if (!tu) gemerkt.set(d, (tu = filtere(d.tu)))
  return tu
}
function filtere(tu: readonly Baustein[]): Baustein[] {
  return tu.flatMap((b): Baustein[] => {
    if (b.t === 'schaden' || b.t === 'schutz' || b.t === 'heilen' || b.t === 'schutzWeg') return [b]
    if (b.t === 'zustand') return ZUSTAENDE[b.z]?.erklaerung ? [b] : []
    if (b.t !== 'wenn') return []
    const [dann, sonst] = [filtere(b.dann), filtere(b.sonst ?? [])]
    if (dann.length + sonst.length === 0) return []
    return [sonst.length > 0 ? { ...b, dann, sonst } : { t: 'wenn', bed: b.bed, dann }]
  })
}

/** Bleibt etwas übrig, wenn die Bedingungen so entschieden sind wie jetzt? Sonst ist das Echo stumm. */
export const bewirkt = (l: Lauf, tu: readonly Baustein[], ziel: number | null): boolean =>
  tu.some((b) => {
    if (b.t !== 'wenn') return true
    const ja = erfuellt(l, b.bed, { schwung: null, stapel: 0, ziel, echo: true })
    return bewirkt(l, (ja ? b.dann : b.sonst) ?? [], ziel)
  })

/** Nach der Wirkung der Karte */
export function legeEcho(x: Lage, c: Karte, ziel: number | null): void {
  const { k } = x
  const zuege = 1 + regel(x.l, 'echoDauer')
  const echo: Echo = { nr: k.naechsteNr++, id: c.id, plus: c.plus, ziel: gueltigesZiel(k, ziel), zuege }
  ;(k.echos ??= []).push(echo)
  melde(x, { art: 'echoWartet', echo: { ...echo } })
}

/** Gilt für die Echos, die jetzt warten, das älteste zuerst. `mal`: So oft hallt jedes davon. */
export function hallen(x: Lage, anzahl: number, mal = 1): void {
  for (const { nr } of (x.k.echos ?? []).slice(0, Math.max(0, anzahl))) reiheEin(x, { art: 'echo', nr, mal })
}

export function verbraucheEcho(x: Lage, nr: number, mal: number): void {
  const { k } = x
  const echo = k.echos?.find((e) => e.nr === nr)
  if (!echo) return
  echo.zuege--
  if (echo.zuege <= 0) k.echos = k.echos?.filter((e) => e !== echo) ?? []
  const { id, plus, ziel, zuege } = echo
  melde(x, { art: 'echoHallt', nr, id, ziel, rest: zuege })
  for (let i = 0; i < mal; i++) reiheEin(x, { art: 'hall', id, plus }, ziel)
}

export function hall(x: Lage, id: string, plus: boolean, ziel: number | null): void {
  const wo = gueltigesZiel(x.k, ziel)
  // Jedes Echo ist eine eigene Karte (Tarnung).
  for (const g of x.k.gegner) delete g.schadenJeKarte
  const tu = hallendes(karteDef(id, plus))
  // Ein stummes Echo verbraucht nichts.
  const voll = bewirkt(x.l, tu, wo) && verbraucheRegel(x, 'echoVoll')
  const faktor = voll ? FAKTOR_ECHO_VOLL : FAKTOR_ECHO
  fuehre(x, auftrag(tu, { plus, ziel: wo, karte: true, echo: true, faktor }))
  reiheEin(x, { art: 'haken', wann: 'echo' }, wo)
}
