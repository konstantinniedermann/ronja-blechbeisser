// Maschinen im Wald (docs/spec-hunde.md §9)
import type { MaschineDef } from '../../sim/typen.ts'
import { folge, hau, loese, maschine, panzer, setz, wirf } from './bau.ts'

export const WALD: readonly MaschineDef[] = [
  maschine(
    'laubblaeser',
    'Laubbläser',
    'm',
    [34, 38],
    'klein',
    'Wirbelt Russ in deinen Nachziehstapel und dreht dann auf. Erledige ihn schnell, oder lebe mit dem Dreck.',
    {
      aufwirbeln: ['Aufwirbeln', 'schrott', wirf('russ', 2, 'zug')],
      gegenluft: ['Gegenluft', ['angriff', 'schwaechen'], hau(6), setz('matt', 1, 'held')],
      vollgas: ['Vollgas', 'angriff', hau(12)],
    },
    folge('aufwirbeln', 'gegenluft', 'vollgas'),
  ),
  maschine(
    'holzspalter',
    'Holzspalter',
    'm',
    [48, 52],
    'mittel',
    'Legt einen Klotz auf und spaltet dann, was davor steht. Halte für diese Runde Schutz bereit.',
    {
      auflegen: ['Klotz auflegen', ['laden', 'schutz'], panzer(6)],
      spalten: ['Spalten', 'angriff', hau(20)],
      splitter: ['Splitter', 'angriff', hau(3, 3)],
    },
    folge('auflegen', 'spalten', 'splitter'),
  ),
  maschine(
    'haecksler',
    'Der Häcksler',
    'm',
    170,
    'gross',
    'Häckselt jede Runde schneller, bis er verstopft. Dann ist er offen.',
    {
      anwerfen: ['Anwerfen', ['schutz', 'staerken'], panzer(10), setz('biss', 1)],
      haeckseln: ['Häckseln', 'angriff', hau(5, 2)],
      schneller: ['Schneller', 'angriff', hau(5, 3)],
      nochSchneller: ['Noch schneller', 'angriff', hau(5, 4)],
      verstopft: ['Verstopft', 'pause', setz('markiert', 2), loese('biss')],
      spaene: ['Späne', ['angriff', 'schrott'], hau(7), wirf('russ', 2)],
      stamm: ['Ganzer Stamm', 'angriff', hau(19)],
    },
    folge('anwerfen', 'haeckseln', 'schneller', 'nochSchneller', 'verstopft'),
    {
      phasen: [
        {
          bis: 0.5,
          muster: folge('spaene', 'nochSchneller', 'stamm', 'verstopft'),
          tu: [loese('markiert')],
        },
      ],
    },
  ),
]
