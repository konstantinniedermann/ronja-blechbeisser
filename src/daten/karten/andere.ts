// Neutrale Karten, Schrott und Flüche (Spec §5, docs/inhalt.md)
import type { KarteDef } from '../../sim/typen.ts'
import { gib, heilen, inFahrt, puste, schaden, schutz, schwung, z, ziehen } from '../bausteine.ts'

type Rest = Omit<KarteDef, 'held'>
const neutral = (d: Rest): KarteDef => ({ ...d, held: 'neutral' })
const last = (
  art: 'schrott' | 'fluch',
  id: string,
  name: string,
  bild: KarteDef['bild'],
  mehr: Partial<KarteDef> = {},
): KarteDef => ({ id, name, held: art, art, selten: 'klein', kosten: null, tu: [], bild, ...mehr })

export const NEUTRAL: readonly KarteDef[] = [
  neutral({
    id: 'leckerliTeilen',
    name: 'Leckerli teilen',
    art: 'trick',
    selten: 'klein',
    kosten: 0,
    tu: [heilen(z(2, 1)), ziehen(z(1))],
    verbraucht: true,
    bild: { pose: 'sitz', symbol: 'kraft' },
  }),
  neutral({
    id: 'bellen',
    name: 'Bellen',
    art: 'trick',
    selten: 'klein',
    kosten: 1,
    tu: [gib('matt', z(1, 1), 'eins'), gib('markiert', z(1, 1), 'eins')],
    bild: { pose: 'bellen', symbol: 'schall' },
  }),
  neutral({
    id: 'tiefDurchatmen',
    name: 'Tief durchatmen',
    art: 'trick',
    selten: 'mittel',
    kosten: 0,
    tu: [inFahrt([puste(z(2, 1))], [schwung(z(3, 1))])],
    verbraucht: true,
    bild: { pose: 'sitz', symbol: 'puste' },
  }),
  neutral({
    id: 'alterKnochen',
    name: 'Alter Knochen',
    art: 'angriff',
    selten: 'klein',
    kosten: 1,
    tu: [schaden(z(9, 3))],
    bild: { pose: 'wurf', symbol: 'knochen' },
  }),
  neutral({
    id: 'guteNase',
    name: 'Gute Nase',
    art: 'trick',
    selten: 'mittel',
    kosten: 1,
    tu: [{ t: 'waehlen', aus: 'zug', anzahl: z(1), tat: 'aufDieHand' }, schwung(z(2, 2))],
    bild: { pose: 'graben', symbol: 'nase' },
  }),
  neutral({
    id: 'sturkopf',
    name: 'Sturkopf',
    art: 'trick',
    selten: 'mittel',
    kosten: 1,
    tu: [schutz(z(7, 3)), gib('blech', z(1))],
    bild: { pose: 'wache', symbol: 'zustand_blech' },
  }),
  neutral({
    id: 'mittagsschlaf',
    name: 'Mittagsschlaf',
    art: 'trick',
    selten: 'mittel',
    kosten: 1,
    tu: [gib('erholung', z(4, 2))],
    verbraucht: true,
    bild: { pose: 'liegen', symbol: 'zustand_erholung' },
  }),
  neutral({
    id: 'ausreisser',
    name: 'Ausreisser',
    art: 'angriff',
    selten: 'klein',
    kosten: 0,
    tu: [schaden(z(8, 3))],
    verbraucht: true,
    fluechtig: true,
    bild: { pose: 'lauf', symbol: 'zahn' },
  }),
]

export const LAST: readonly KarteDef[] = [
  last('schrott', 'schraube', 'Schraube', { pose: 'sitz', symbol: 'art_schrott' }),
  last('schrott', 'russ', 'Russ', { pose: 'schuetteln', symbol: 'art_schrott' }, { fluechtig: true }),
  last(
    'schrott',
    'oelfleck',
    'Ölfleck',
    { pose: 'fall', symbol: 'art_schrott' },
    // Spielbar: Für Puste wird man ihn los.
    { kosten: 1, verbraucht: true, zugEndeHand: [{ t: 'selbstschaden', wert: z(2) }] },
  ),
  last(
    'schrott',
    'kurzschluss',
    'Kurzschluss',
    { pose: 'schuetteln', symbol: 'gewitter' },
    { beimZiehen: [puste(z(-1))] },
  ),
  last(
    'fluch',
    'flohstich',
    'Flohstich',
    { pose: 'schuetteln', symbol: 'art_fluch' },
    { zugEndeHand: [{ t: 'selbstschaden', wert: z(1), durchSchutz: true }] },
  ),
  last('fluch', 'verfilzt', 'Verfilzt', { pose: 'liegen', symbol: 'art_fluch' }),
  last(
    'fluch',
    'schlechtesGewissen',
    'Schlechtes Gewissen',
    { pose: 'schmusen', symbol: 'art_fluch' },
    { fest: true },
  ),
]
