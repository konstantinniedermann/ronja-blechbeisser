// Maschinen im Dorf (Spec §8)
import type { MaschineDef } from '../../sim/typen.ts'
import { folge, hau, jeOelfleck, loese, maschine, panzer, ruf, setz, wirf } from './bau.ts'

/** So viel Kraft muss die Kehrmaschine verlieren, bis sie die Karten hergibt. */
const AUSSPUCKEN = 25

export const AKT2: readonly MaschineDef[] = [
  maschine(
    'geschirrspueler',
    'Geschirrspüler',
    58,
    'mittel',
    'Sein Schutz verfällt nicht. Er wirft dir Schrauben in die Karten. Sie tun nichts, nehmen aber Platz weg.',
    {
      schrauben: ['Besteck auswerfen', 'schrott', wirf('schraube', 2)],
      spuelen: ['Hauptwäsche', 'angriff', hau(12)],
      klarspuelen: ['Klarspülen', ['angriff', 'schwaechen'], hau(7), setz('zerzaust', 1, 'held')],
    },
    folge('schrauben', 'spuelen', 'klarspuelen'),
    { start: { schutz: 20, zustaende: { blechpanzer: 1 } } },
  ),
  maschine(
    'boiler',
    'Boiler',
    64,
    'mittel',
    'Steht er unter Druck, platzt er beim Ausfallen. Hat er Dampf abgelassen, kannst du ihn gefahrlos erledigen.',
    {
      druck: ['Druck aufbauen', 'laden', setz('druck', 1)],
      dampf: ['Dampf ablassen', 'angriff', hau(11), loese('druck')],
      pfeifen: ['Pfeifen', 'angriff', hau(7, 2)],
    },
    folge('druck', 'dampf', 'pfeifen'),
    { beimKo: { z: 'druck', schaden: 10 } },
  ),
  maschine(
    'backofen',
    'Backofen',
    70,
    'mittel',
    'Trifft mit jedem Ölfleck in deinen Karten härter. Spiel sie weg, bevor er heizt.',
    {
      tropfen: ['Tropfen', 'schrott', wirf('oelfleck', 2)],
      backen: ['Oberhitze', 'angriff', jeOelfleck(6)],
      vorheizen: ['Klappe auf, Klappe zu', ['angriff', 'schutz'], hau(8), panzer(8)],
    },
    folge('tropfen', 'backen', 'vorheizen'),
  ),
  maschine(
    'kuehlschrank',
    'Kühlschrank',
    135,
    'gross',
    'Das Eisfach verteuert deine erste Karte jedes Zugs. Fang mit einer billigen an.',
    {
      ausgeben: ['Tür auf', 'ruf', ruf('toaster', 2)],
      tuer: ['Tür zu', 'angriff', hau(14)],
      eiswuerfel: ['Eiswürfel', ['angriff', 'schwaechen'], hau(4, 3), setz('zerzaust', 1, 'held')],
    },
    folge('ausgeben', 'tuer', 'eiswuerfel'),
    { start: { zustaende: { eisfach: 1 } } },
  ),
  maschine(
    'kehrmaschine',
    'Die Kehrmaschine',
    270,
    'gross',
    `Saugt jede dritte Runde Karten von deiner Hand. Hat sie danach ${AUSSPUCKEN} Kraft verloren, gibt sie die Karten wieder her.`,
    {
      saugen: ['Ansaugen', ['schwaechen', 'angriff'], hau(8), { t: 'einsaugen', anzahl: 2, bis: AUSSPUCKEN }],
      kehren: ['Kehren', 'angriff', hau(17)],
      buersten: ['Bürsten', 'angriff', hau(5, 4)],
      rufen: ['Kleinkram ausleeren', ['ruf', 'staerken'], ruf('toaster', 1), setz('biss', 1)],
    },
    folge('saugen', 'kehren', 'buersten', 'saugen', 'rufen', 'kehren'),
  ),
]
