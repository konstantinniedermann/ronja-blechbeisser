// Bildpfade, Vorladen und Ersatz. Fehlt ein Bild, bleibt das Spiel bedienbar: Es verschwindet, sein Text bleibt.
import { MASCHINEN, ZUSTAENDE } from '../daten/index.ts'
import type { Gegner, HeldId, KarteDef } from '../sim/typen.ts'
import { GELIEHEN } from './geliehen.ts'

export type Ordner = 'figuren' | 'karten' | 'orte' | 'symbole'
export const bildpfad = (ordner: Ordner, name: string) => `./assets/${ordner}/${name}.webp`

export const symbolpfad = (name: string) => bildpfad('symbole', GELIEHEN[name] ?? name)

/** Name des Symbols eines Zustands, für `symbol`. Talente mit zwei Fassungen teilen sich eines (`ZustandDef.bild`). */
export function zustandssymbol(id: string): string {
  const eigen = `zustand_${id}`
  return eigen in GELIEHEN ? eigen : `zustand_${ZUSTAENDE[id]?.bild ?? id}`
}

/** Schmuckbild. `sagt` nur, wenn der Text daneben es nicht schon sagt. */
export function bild(pfad: string, klasse = '', sagt = ''): HTMLImageElement {
  const b = new Image()
  b.decoding = 'async'
  b.draggable = false
  b.alt = sagt
  if (klasse) b.className = klasse
  b.addEventListener('error', () => b.classList.add('fehlt'))
  b.addEventListener('load', () => b.classList.remove('fehlt'))
  b.src = pfad
  return b
}
export const symbol = (name: string, klasse = '', sagt = '') => bild(symbolpfad(name), klasse, sagt)

/** Tauscht ein Bild, ohne es neu zu laden, wenn es schon stimmt. */
export function tausche(b: HTMLImageElement, pfad: string): void {
  if (b.getAttribute('src') !== pfad) b.src = pfad
}

export const kartenbild = (d: KarteDef): string => {
  const hund = d.bild.hund ?? (istHund(d.held) ? d.held : 'ronja')
  return bildpfad('karten', `${hund}_${d.bild.pose}`)
}
const istHund = (h: KarteDef['held']): h is HeldId => h !== 'neutral' && h !== 'schrott' && h !== 'fluch'

export type Maschinenbild = '0' | '1' | 'ko'
/** Das Werk sieht in jeder Phase anders aus. */
export function maschinenbild(g: Pick<Gegner, 'id' | 'phase'>, was: Maschinenbild): string {
  const name = MASCHINEN[g.id]?.bild ?? g.id
  const phase = name === 'werk' && was !== 'ko' ? `p${Math.min(3, g.phase + 1)}_` : ''
  return bildpfad('figuren', `${name}_${phase}${was}`)
}
export type Heldenbild =
  'ruhe' | 'ausholen' | 'angriff' | 'treffer' | 'muede' | `dreh${0 | 1 | 2 | 3 | 4 | 5}`
export const heldenbild = (held: HeldId, was: Heldenbild) => bildpfad('figuren', `${held}_${was}`)
export const ortsbild = (ort: string) => bildpfad('orte', ort)
/** Aktbild oder Schlussbild mit diesem Hund, sonst das mit Ronja. Was es gibt, steht seit dem Bauen fest. */
export function hundeort(ort: string, held: HeldId, da: readonly string[] = __ORTE__): string {
  const eigenes = `${ort}_${held}`
  return da.includes(eigenes) ? eigenes : ort
}

/** So lange (ms) wartet ein Schirm höchstens auf seine Bilder. */
const HOECHSTENS = 300
/** Erfüllt, sobald alle Bilder in `e` da sind oder die Zeit um ist. */
export function bilderDa(e: Element, dazu: string[]): Promise<unknown> {
  const eigene = [...e.querySelectorAll('img')]
    .filter((b) => !b.complete || b.naturalWidth === 0)
    .map((b) => b.decode().catch(() => {}))
  return Promise.race([
    Promise.all([ladeVor(dazu), ...eigene]),
    new Promise((ok) => setTimeout(ok, HOECHSTENS)),
  ])
}

const geladen = new Map<string, Promise<HTMLImageElement>>()
/** Lädt und entpackt im Voraus. Scheitert nie; ein fehlendes Bild kommt mit Breite 0 zurück. */
export function ladeVor(pfade: Iterable<string>): Promise<HTMLImageElement[]> {
  return Promise.all(
    [...new Set(pfade)].map((pfad) => {
      let p = geladen.get(pfad)
      if (!p) {
        const b = new Image()
        b.src = pfad
        p = b.decode().then(
          () => b,
          () => {
            geladen.delete(pfad)
            return b
          },
        )
        geladen.set(pfad, p)
      }
      return p
    }),
  )
}

/** So viele Bilder holt `ladeGemach` zugleich. Der Browser hat je Server sechs Verbindungen; die übrigen bleiben frei. */
const GEMACH = 2
let warteliste: string[] = []
let unterwegs = 0
/**
 * Lädt für später, ohne dem Schirm und dem Service Worker die Verbindungen wegzunehmen. Beginnt erst, wenn die Seite
 * selbst geladen ist: Vorher hielte es ihr `load` auf, und damit den Service Worker. Eine neue Liste ersetzt die alte.
 */
export function ladeGemach(pfade: Iterable<string>): void {
  warteliste = [...new Set(pfade)]
  if (document.readyState === 'complete') hole()
  else addEventListener('load', hole, { once: true })
}
function hole(): void {
  while (unterwegs < GEMACH) {
    const pfad = warteliste.shift()
    if (pfad === undefined) return
    unterwegs++
    void ladeVor([pfad]).then(() => {
      unterwegs--
      hole()
    })
  }
}
