// Schalter der Eigenen Regeln (docs/spec-hunde.md §10). `regeln` gelten im ganzen Lauf wie die eines Relikts. Die letzten
// drei wirken nur beim Anlegen des Laufs (neuerLauf in src/sim/lauf.ts).
import type { SchalterDef } from '../sim/typen.ts'

export const SCHALTERLISTE: readonly SchalterDef[] = [
  { id: 'gutGebaut', name: 'Gut gebaut', regeln: { maschinenKraft: 25 } },
  { id: 'schlechterTag', name: 'Schlechter Tag', regeln: { maschinenSchaden: 25 } },
  { id: 'vollerNapf', name: 'Voller Napf', regeln: { pusteJeZug: 1 } },
  { id: 'langePfoten', name: 'Lange Pfoten', regeln: { kartenJeZug: 1 } },
  { id: 'schlaflos', name: 'Schlaflos', regeln: { keinSchlafen: 1 } },
  { id: 'gespartes', name: 'Gespartes' },
  { id: 'wuerfeldeck', name: 'Würfeldeck' },
  { id: 'dachbodenfund', name: 'Dachbodenfund' },
]
