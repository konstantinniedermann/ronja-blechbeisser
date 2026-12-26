// Schauplätze. Je Akt gibt es ein gewohntes Gebiet ohne Ortsregel; die übrigen müssen offen sein (Lauf.gebiete).
// Welche Gruppen dort vorkommen, sagt GruppeDef.gebiet.
import type { GebietDef } from '../sim/typen.ts'
import { beginn, gib, puste, z, ziehen } from './bausteine.ts'

export const GEBIETLISTE: readonly GebietDef[] = [
  { id: 'garten', akt: 1, name: 'Garten', bilder: { kampf: 'garten', boss: 'obst' } },
  { id: 'dorf', akt: 2, name: 'Dorf', bilder: { kampf: 'markt', boss: 'gassen' } },
  { id: 'werk', akt: 3, name: 'Werk', bilder: { kampf: 'berg', boss: 'hof' } },
  {
    id: 'wald',
    akt: 1,
    name: 'Wald',
    regel: 'Dickicht',
    bilder: { kampf: 'wald', boss: 'lichtung' },
    haken: [{ wann: 'zugBeginn', jede: 3, tu: [gib('markiert', z(2), 'alle'), gib('markiert', z(2))] }],
  },
  {
    id: 'bach',
    akt: 2,
    name: 'Bach',
    regel: 'Strömung',
    bilder: { kampf: 'furt', boss: 'muehle' },
    haken: [{ wann: 'zugBeginn', jede: 2, tu: [ziehen(z(2)), puste(z(-1))] }],
  },
  {
    id: 'pass',
    akt: 3,
    name: 'Pass',
    regel: 'Gegenwind',
    bilder: { kampf: 'pass', boss: 'pass' },
    haken: beginn(gib('biss', z(1), 'alle'), gib('biss', z(1))),
  },
]
