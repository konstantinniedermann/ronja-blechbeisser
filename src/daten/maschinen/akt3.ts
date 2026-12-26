// Maschinen im Werk (Spec §8). Dazu kommen verstärkte Fassungen aus Akt 1 und 2, siehe gruppen.ts.
import type { MaschineDef } from '../../sim/typen.ts'
import { folge, hau, jeOelfleck, loese, maschine, panzer, ruf, setz, VERSTAERKT, wirf } from './bau.ts'

const SCHICHT: Partial<MaschineDef> = {
  start: { zustaende: { bund: 5 } },
  wennAndereFaellt: [loese('bund'), setz('biss', 5)],
}

// Laufband und Presse treten nur in verstärkten Gruppen auf. Die Zahlen hier sind die, die man dort sieht.
const kraftImWerk = (n: number) => Math.round(n / VERSTAERKT)
/** Vom Zuschlag auf die Kraft gilt für den Schaden die Hälfte (maschinenSchaden). */
const hauImWerk = (n: number) => hau(n / (1 + (VERSTAERKT - 1) / 2))

export const AKT3: readonly MaschineDef[] = [
  maschine(
    'laufband',
    'Laufband',
    kraftImWerk(110),
    'mittel',
    'Macht alle anderen schneller, und das bleibt. Zuerst abschalten.',
    {
      tempo: ['Tempo erhöhen', 'staerken', setz('schnell', 2, 'andere')],
      band: ['Bandriss', 'angriff', hauImWerk(16)],
      steigung: ['Steigung', ['angriff', 'schwaechen'], hauImWerk(10), setz('matt', 1, 'held')],
    },
    folge('tempo', 'band', 'steigung'),
  ),
  maschine(
    'presse',
    'Presse',
    kraftImWerk(160),
    'gross',
    'Droht zwei Runden lang, dann kommt sie herunter. Bis dahin hast du Zeit.',
    {
      hoch: ['Hochfahren', 'laden'],
      hoeher: ['Noch höher', 'laden'],
      runter: ['Herunter', 'angriff', hauImWerk(44)],
    },
    folge('hoch', 'hoeher', 'runter'),
  ),
  maschine(
    'schichtofen',
    'Backofen, Frühschicht',
    130,
    'mittel',
    'Fällt die Spätschicht aus, wird er wütend. Am besten fallen beide kurz nacheinander aus.',
    {
      tropfen: ['Tropfen', ['schrott', 'angriff'], hau(9), wirf('oelfleck', 1)],
      backen: ['Oberhitze', 'angriff', jeOelfleck(12)],
      vorheizen: ['Klappe auf, Klappe zu', ['angriff', 'schutz'], hau(15), panzer(10)],
    },
    folge('tropfen', 'backen', 'vorheizen'),
    { ...SCHICHT, bild: 'backofen' },
  ),
  maschine(
    'schichtboiler',
    'Boiler, Spätschicht',
    130,
    'mittel',
    'Fällt die Frühschicht aus, wird er wütend. Am besten fallen beide kurz nacheinander aus.',
    {
      dampf: ['Dampf ablassen', 'angriff', hau(19)],
      abdichten: ['Abdichten', 'schutz', panzer(12), panzer(12, 'andere')],
      pfeifen: ['Pfeifen', 'angriff', hau(11, 2)],
    },
    folge('dampf', 'abdichten', 'pfeifen'),
    { ...SCHICHT, bild: 'boiler' },
  ),
  maschine(
    'werk',
    'Das Werk',
    442,
    'gross',
    'Zuerst schirmt es sich jede Runde ab. Dann wirft es Maschinen aus. Am Ende ist es offen und wird immer heisser.',
    {
      schild: ['Tore schliessen', ['schutz', 'angriff'], hau(16), panzer(24)],
      walzen: ['Walzen', ['schutz', 'angriff'], hau(8, 4), panzer(24)],
      sirene: ['Sirene', ['schutz', 'staerken'], panzer(24), setz('biss', 1)],
      auswerfen: ['Auswerfen', 'ruf', ruf('toaster', 1), ruf('drohne', 1)],
      stampfen: ['Stampfen', 'angriff', hau(27)],
      foerdern: ['Förderband', ['angriff', 'schrott'], hau(8, 3), wirf('schraube', 1)],
      gluehen: ['Glühen', ['angriff', 'staerken'], hau(18), setz('biss', 2)],
      ueberdruck: ['Überdruck', ['angriff', 'staerken'], hau(5, 3), setz('biss', 2)],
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
