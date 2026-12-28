// Maschinen im Garten (Spec §8)
import type { MaschineDef } from '../../sim/typen.ts'
import { folge, hau, loese, maschine, panzer, setz } from './bau.ts'

/** So viel Schaden in einem Zug, und die Mikrowelle zählt von vorne. */
const ABBRUCH = 28

export const AKT1: readonly MaschineDef[] = [
  maschine(
    'toaster',
    'Toaster',
    'm',
    [13, 17],
    'klein',
    'Allein harmlos. Je länger er heizt, desto fester beisst er.',
    {
      toasten: ['Toasten', 'angriff', hau(8)],
      aufheizen: ['Aufheizen', 'staerken', setz('biss', 2)],
    },
    {
      art: 'wahl',
      zuege: [
        { zug: 'toasten', gewicht: 70 },
        { zug: 'aufheizen', gewicht: 30, hoechstens: 1 },
      ],
    },
  ),
  maschine(
    'waschmaschine',
    'Waschmaschine',
    'f',
    [46, 50],
    'mittel',
    'Schleudert und weicht ein, immer im Wechsel. Nass und zerzaust schützt du dich schlechter.',
    {
      schleudern: ['Schleudern', 'angriff', hau(5, 3)],
      einweichen: ['Einweichen', ['schutz', 'schwaechen'], panzer(8), setz('zerzaust', 2, 'held')],
    },
    folge('schleudern', 'einweichen'),
  ),
  maschine(
    'drohne',
    'Drohne',
    'f',
    [30, 34],
    'klein',
    'Peilt an, stösst zu, weicht aus. Beim Ausweichen nimmt sie nur halben Schaden.',
    {
      anpeilen: ['Anpeilen', 'schwaechen', setz('markiert', 2, 'held')],
      stoss: ['Sturzflug', 'angriff', hau(11)],
      ausweichen: ['Ausweichen', 'schutz', setz('ausweichen', 1)],
    },
    folge('anpeilen', 'stoss', 'ausweichen'),
  ),
  maschine(
    'tumbler',
    'Tumbler',
    'm',
    [42, 46],
    'mittel',
    'Wird vier Runden lang schneller und muss dann verschnaufen.',
    {
      gang1: ['Erster Gang', 'angriff', hau(6)],
      gang2: ['Zweiter Gang', 'angriff', hau(10)],
      gang3: ['Dritter Gang', 'angriff', hau(14)],
      gang4: ['Vierter Gang', 'angriff', hau(18)],
      pause: ['Abkühlen', 'pause', loese('schnell')],
    },
    folge('gang1', 'gang2', 'gang3', 'gang4', 'pause'),
  ),
  maschine(
    'maehroboter',
    'Mähroboter',
    'm',
    94,
    'mittel',
    'Getarnt verliert er je Karte nur wenig Kraft. Viele kleine Treffer helfen. Oder du wartest, bis er mäht.',
    {
      maehen: ['Mähen', 'angriff', loese('tarnung'), hau(21)],
      lauern: ['Ins Gras ducken', 'laden', setz('tarnung', 9)],
    },
    folge('maehen', 'lauern'),
    { start: { zustaende: { tarnung: 9 } } },
  ),
  maschine(
    'mikrowelle',
    'Mikrowelle',
    'f',
    92,
    'mittel',
    `Zählt drei Runden herunter, dann knallt es. ${ABBRUCH} Schaden in einem Zug, und sie fängt von vorne an.`,
    {
      drei: ['Noch drei', 'laden'],
      zwei: ['Noch zwei', 'laden'],
      eins: ['Noch eins', ['laden', 'schutz'], panzer(8, 'andere')],
      bing: ['Bing', 'angriff', hau(36)],
    },
    folge('drei', 'zwei', 'eins', 'bing'),
    { abbruchAb: ABBRUCH },
  ),
  maschine(
    'schnitter',
    'Der Schnitter',
    'm',
    174,
    'gross',
    'Wirft den Motor an, mäht, sprintet. Bei halber Kraft wirft er den Plan weg und wird schneller.',
    {
      anlassen: ['Anlassen', ['schutz', 'staerken'], panzer(12), setz('biss', 2)],
      maehen: ['Mähen', 'angriff', hau(4, 3)],
      sprint: ['Sprint', 'angriff', hau(19)],
      kreiseln: ['Kreiseln', 'angriff', hau(3, 4)],
      wenden: ['Wenden', 'angriff', hau(11)],
      nachtanken: ['Nachtanken', ['schutz', 'angriff'], hau(6), panzer(8)],
    },
    folge('anlassen', 'maehen', 'sprint'),
    {
      phasen: [
        { bis: 0.5, muster: folge('kreiseln', 'wenden', 'nachtanken'), tu: [loese('biss'), setz('biss', 3)] },
      ],
    },
  ),
]
