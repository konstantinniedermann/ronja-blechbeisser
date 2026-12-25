// Maschinen im Werk (Spec §8). Dazu kommen verstärkte Fassungen aus Akt 1 und 2, siehe gruppen.ts.
import type { MaschineDef } from '../../sim/typen.ts'
import { folge, hau, jeOelfleck, loese, maschine, panzer, ruf, setz, wirf } from './bau.ts'

const SCHICHT: Partial<MaschineDef> = {
  start: { zustaende: { bund: 5 } },
  wennAndereFaellt: [loese('bund'), setz('biss', 5)],
}

export const AKT3: readonly MaschineDef[] = [
  maschine(
    'laufband',
    'Laufband',
    80,
    'mittel',
    'Macht alle anderen schneller, und das bleibt. Zuerst abschalten.',
    {
      tempo: ['Tempo erhöhen', 'staerken', setz('schnell', 3, 'andere')],
      band: ['Bandriss', 'angriff', hau(9)],
      steigung: ['Steigung', ['angriff', 'schwaechen'], hau(6), setz('matt', 1, 'held')],
    },
    folge('tempo', 'band', 'steigung'),
  ),
  maschine(
    'presse',
    'Presse',
    110,
    'gross',
    'Droht zwei Runden lang, dann kommt sie herunter. Bis dahin hast du Zeit.',
    {
      hoch: ['Hochfahren', 'laden'],
      hoeher: ['Noch höher', 'laden'],
      runter: ['Herunter', 'angriff', hau(32)],
    },
    folge('hoch', 'hoeher', 'runter'),
  ),
  maschine(
    'schichtofen',
    'Backofen, Frühschicht',
    105,
    'mittel',
    'Fällt die Spätschicht aus, wird er wütend. Am besten beide gleichzeitig müde machen.',
    {
      tropfen: ['Tropfen', ['schrott', 'angriff'], hau(6), wirf('oelfleck', 1)],
      backen: ['Oberhitze', 'angriff', jeOelfleck(8)],
      vorheizen: ['Klappe auf, Klappe zu', ['angriff', 'schutz'], hau(9), panzer(10)],
    },
    folge('tropfen', 'backen', 'vorheizen'),
    { ...SCHICHT, bild: 'backofen' },
  ),
  maschine(
    'schichtboiler',
    'Boiler, Spätschicht',
    105,
    'mittel',
    'Fällt die Frühschicht aus, wird er wütend. Am besten beide gleichzeitig müde machen.',
    {
      dampf: ['Dampf ablassen', 'angriff', hau(12)],
      abdichten: ['Abdichten', 'schutz', panzer(12), panzer(12, 'andere')],
      pfeifen: ['Pfeifen', 'angriff', hau(7, 2)],
    },
    folge('dampf', 'abdichten', 'pfeifen'),
    { ...SCHICHT, bild: 'boiler' },
  ),
  maschine(
    'werk',
    'Das Werk',
    420,
    'gross',
    'Zuerst schirmt es sich jede Runde ab. Dann wirft es Maschinen aus. Am Ende ist es offen und wird immer heisser.',
    {
      schild: ['Tore schliessen', ['schutz', 'angriff'], hau(10), panzer(30)],
      walzen: ['Walzen', ['schutz', 'angriff'], hau(4, 4), panzer(30)],
      sirene: ['Sirene', ['schutz', 'staerken'], panzer(30), setz('biss', 1)],
      auswerfen: ['Auswerfen', 'ruf', ruf('toaster', 1), ruf('drohne', 1)],
      stampfen: ['Stampfen', 'angriff', hau(18)],
      foerdern: ['Förderband', ['angriff', 'schrott'], hau(5, 3), wirf('schraube', 1)],
      gluehen: ['Glühen', ['angriff', 'staerken'], hau(12), setz('biss', 2)],
      ueberdruck: ['Überdruck', ['angriff', 'staerken'], hau(4, 3), setz('biss', 2)],
    },
    folge('schild', 'walzen', 'sirene'),
    {
      phasen: [
        { bis: 0.66, muster: folge('auswerfen', 'stampfen', 'foerdern') },
        { bis: 0.33, muster: folge('gluehen', 'ueberdruck'), tu: [setz('biss', 2)] },
      ],
    },
  ),
]
