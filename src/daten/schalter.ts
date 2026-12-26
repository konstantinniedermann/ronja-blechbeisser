// Schalter der Eigenen Regeln (docs/spec-hunde.md §10). `regeln` gelten im ganzen Lauf wie die eines Relikts, `beginn`
// wirkt einmal beim Anlegen (neuerLauf in src/sim/lauf.ts). Den Text schreibt schaltertext in kartentext.ts.
import type { SchalterDef } from '../sim/typen.ts'

export const SCHALTERLISTE: readonly SchalterDef[] = [
  { id: 'gutGebaut', name: 'Gut gebaut', regeln: { maschinenKraft: 25 } },
  { id: 'schlechterTag', name: 'Schlechter Tag', regeln: { maschinenSchaden: 25 } },
  { id: 'vollerNapf', name: 'Voller Napf', regeln: { pusteJeZug: 1 } },
  { id: 'langePfoten', name: 'Lange Pfoten', regeln: { kartenJeZug: 1 } },
  { id: 'schlaflos', name: 'Schlaflos', regeln: { keinSchlafen: 1 } },
  { id: 'gespartes', name: 'Gespartes', beginn: { knochen: 300 } },
  { id: 'wuerfeldeck', name: 'Würfeldeck', beginn: { deck: { karten: 10, angriffe: 3, tricks: 3 } } },
  { id: 'dachbodenfund', name: 'Dachbodenfund', beginn: { relikte: 3 } },
]
