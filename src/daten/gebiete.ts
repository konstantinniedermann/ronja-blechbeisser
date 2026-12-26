// Schauplätze. Je Akt gibt es ein gewohntes Gebiet ohne Ortsregel; die übrigen müssen offen sein (Lauf.gebiete).
// Welche Gruppen dort vorkommen, sagt GruppeDef.gebiet.
import type { GebietDef } from '../sim/typen.ts'

export const GEBIETLISTE: readonly GebietDef[] = [
  { id: 'garten', akt: 1, name: 'Garten', bilder: { kampf: 'garten', boss: 'obst' } },
  { id: 'dorf', akt: 2, name: 'Dorf', bilder: { kampf: 'markt', boss: 'gassen' } },
  { id: 'werk', akt: 3, name: 'Werk', bilder: { kampf: 'berg', boss: 'hof' } },
]
