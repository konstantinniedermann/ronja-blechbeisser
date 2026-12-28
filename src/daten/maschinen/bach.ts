// Maschinen am Bach (docs/spec-hunde.md §9)
import type { MaschineDef } from '../../sim/typen.ts'
import { folge, hau, loese, maschine, panzer, setz } from './bau.ts'

/** So viel Schaden in einem Zug, und die Pumpe fängt von vorne an. */
const ABBRUCH = 40

export const BACH: readonly MaschineDef[] = [
  maschine(
    'hochdruckreiniger',
    'Hochdruckreiniger',
    'm',
    90,
    'mittel',
    'Spült dich zuerst zerzaust, dann kommt der Strahl. Dein Schutz reicht dann weniger weit.',
    {
      vorspuelen: ['Vorspülen', ['angriff', 'schwaechen'], hau(8), setz('zerzaust', 2, 'held')],
      strahl: ['Strahl', 'angriff', hau(23)],
      faecher: ['Fächerdüse', 'angriff', hau(6, 3)],
    },
    folge('vorspuelen', 'strahl', 'faecher'),
  ),
  maschine(
    'tauchsieder',
    'Tauchsieder',
    'm',
    62,
    'mittel',
    'Solange er heiss ist, tut jeder Angriff auch dir weh. Nach dem Abkühlen kannst du ihn anfassen.',
    {
      aufkochen: ['Aufkochen', ['angriff', 'staerken'], hau(9), setz('struppig', 4)],
      sieden: ['Sieden', 'angriff', hau(8, 2)],
      abkuehlen: ['Abkühlen', 'schutz', loese('struppig'), panzer(10)],
    },
    folge('aufkochen', 'sieden', 'abkuehlen'),
  ),
  maschine(
    'pumpe',
    'Die Pumpe',
    'f',
    270,
    'gross',
    `Baut Druck auf und läuft dann über. ${ABBRUCH} Schaden in einem Zug, und sie fängt von vorne an.`,
    {
      ansaugen: ['Ansaugen', ['angriff', 'staerken'], hau(10), setz('biss', 2)],
      kolben: ['Kolben', 'angriff', hau(8, 2)],
      druck: ['Druck', ['laden', 'schutz'], panzer(12)],
      ueberlauf: ['Überlauf', 'angriff', hau(22)],
      rohrbruch: ['Rohrbruch', ['angriff', 'schwaechen'], hau(12), setz('zerzaust', 1, 'held')],
      doppelkolben: ['Doppelkolben', 'angriff', hau(5, 4)],
    },
    folge('ansaugen', 'kolben', 'druck', 'ueberlauf'),
    {
      abbruchAb: ABBRUCH,
      phasen: [{ bis: 0.5, muster: folge('rohrbruch', 'doppelkolben', 'druck', 'ueberlauf') }],
    },
  ),
]
