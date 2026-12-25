// Feste Folgen: Node, Chromium und WebKit müssen genau diese liefern (tests/sim/zufall.test.ts, tests/e2e/zufall.spec.ts).
// Ändern sich die Werte, spielt sich jeder gespeicherte Lauf und jeder weitergegebene Seed anders.
import type * as Zufall from '../../src/sim/zufall.ts'

export const SEED = 'KNP4T7X'

/** Läuft in Node und im Browser, darum ohne Zugriff auf etwas ausserhalb. */
export function probe(z: typeof Zufall, seed: string) {
  const l = { zufall: z.stroeme(seed) }
  const start = { ...l.zufall }
  const liste = Array.from({ length: 10 }, (_, i) => i)
  const gewichte = [{ gewicht: 60 }, { gewicht: 34 }, { gewicht: 6 }]
  return {
    start,
    wuerfel: Array.from({ length: 4 }, () => z.wuerfel(l, 'weg')),
    ganz: Array.from({ length: 12 }, () => z.ganz(l, 'kampf', 1, 6)),
    mische: z.mische(l, 'kampf', liste),
    waehleAus: Array.from({ length: 8 }, () => z.waehleAus(l, 'orte', liste)),
    gewichtet: Array.from({ length: 12 }, () => gewichte.indexOf(z.gewichtet(l, 'lohn', gewichte))),
    seeds: [0, 0.25, 0.5, 0.123456789, 1 - 2 ** -53].map((n) => z.neuerSeed(n)),
    ende: l.zufall,
  }
}

export const ERWARTET: ReturnType<typeof probe> = {
  start: { weg: 2642817820, kampf: 2814961700, lohn: 2558708556, orte: 4282862683 },
  wuerfel: [0.5239874008111656, 0.21959259663708508, 0.2335035572759807, 0.18568879668600857],
  ganz: [4, 2, 2, 1, 6, 1, 3, 2, 1, 6, 1, 6],
  mische: [6, 0, 3, 8, 2, 7, 4, 1, 9, 5],
  waehleAus: [9, 0, 2, 8, 8, 4, 0, 6],
  gewichtet: [0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0],
  seeds: ['CCCCCCC', 'KCCCCCC', 'RCCCCCC', 'FQNXDYQ', '9999999'],
  ende: { weg: 375659008, kampf: 2723538001, lohn: 52199416, orte: 4043512355 },
}
