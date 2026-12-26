// Leckerli: Einmalhilfe im Kampf (docs/inhalt.md)
import type { Baustein, LeckerliDef } from '../sim/typen.ts'
import { gib, heilen, puste, schaden, schutz, schwung, z, ziehen } from './bausteine.ts'

const leckerli = (
  selten: LeckerliDef['selten'],
  id: string,
  name: string,
  tu: Baustein | Baustein[],
  mehr: Partial<LeckerliDef> = {},
): LeckerliDef => ({ id, name, tu: Array.isArray(tu) ? tu : [tu], selten, ...mehr })

export const LECKERLILISTE: readonly LeckerliDef[] = [
  leckerli('klein', 'kauknochen', 'Kauknochen', schutz(z(10))),
  leckerli('klein', 'knallerbse', 'Knallerbse', schaden(z(12), 'alle')),
  leckerli('klein', 'quietschente', 'Quietschente', gib('matt', z(3), 'alle')),
  leckerli('klein', 'traubenzucker', 'Traubenzucker', [ziehen(z(2)), puste(z(1))]),
  leckerli('klein', 'klette', 'Klette', gib('struppig', z(4))),
  leckerli('klein', 'lakritze', 'Lakritze', [schaden(z(5), 'alle'), gib('markiert', z(2), 'alle')]),
  leckerli('mittel', 'rinderohr', 'Rinderohr', [puste(z(1)), schutz(z(8))]),
  leckerli('mittel', 'wurstzipfel', 'Wurstzipfel', heilen(z(15)), { ueberall: true }),
  leckerli('mittel', 'drehwurm', 'Drehwurm', schwung(z(6)), { held: 'ronja' }),
  leckerli('selten', 'pfefferkeks', 'Pfefferkeks', [gib('biss', z(1)), gib('struppig', z(3))]),
  leckerli('selten', 'buerste', 'Bürste', gib('blech', z(2))),
  leckerli('selten', 'kraeuterkeks', 'Kräuterkeks', [gib('flink', z(1)), schutz(z(6))]),
]
