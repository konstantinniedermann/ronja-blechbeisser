// Maschinen am Pass (docs/spec-hunde.md §9)
import type { MaschineDef } from '../../sim/typen.ts'
import { folge, hau, hauImWerk, kraftImWerk, maschine, panzer, setz, wirf } from './bau.ts'

const VORHUT_TIPP = 'Drei auf einmal. Fällt eine aus, werden die anderen wütend.'
const VORHUT: Partial<MaschineDef> = { wennAndereFaellt: [setz('biss', 3)] }

export const PASS: readonly MaschineDef[] = [
  // Schneekanone und Seilwinde treten nur in verstärkten Gruppen auf. Die Zahlen hier sind die, die man dort sieht.
  maschine(
    'schneekanone',
    'Schneekanone',
    'f',
    kraftImWerk(112),
    'gross',
    'Schneit dich ein, danach triffst du schwächer. Schlag vorher zu, und halte Schutz für die Lawine bereit.',
    {
      einschneien: ['Einschneien', ['angriff', 'schwaechen'], hauImWerk(10), setz('matt', 2, 'held')],
      pulver: ['Pulverschnee', 'angriff', hauImWerk(6, 4)],
      lawine: ['Lawine', 'angriff', hauImWerk(30)],
    },
    folge('einschneien', 'pulver', 'lawine'),
  ),
  maschine(
    'seilwinde',
    'Seilwinde',
    'f',
    kraftImWerk(120),
    'gross',
    'Schützt die anderen und macht sie stärker. Allein ist sie nur eine Winde mit schlechter Laune.',
    {
      straffen: ['Straffen', 'schutz', panzer(14, 'andere')],
      einholen: ['Einholen', 'angriff', hauImWerk(18)],
      ueberlast: ['Überlast', ['angriff', 'staerken'], hauImWerk(12), setz('biss', 2, 'andere')],
    },
    folge('straffen', 'einholen', 'ueberlast'),
  ),
  maschine(
    'vorhutSpaeher',
    'Späher',
    'm',
    95,
    'klein',
    VORHUT_TIPP,
    {
      anpeilen: ['Anpeilen', 'schwaechen', setz('markiert', 2, 'held')],
      stoss: ['Sturzflug', 'angriff', hau(13)],
      ausweichen: ['Ausweichen', 'schutz', setz('ausweichen', 1)],
    },
    folge('anpeilen', 'stoss', 'ausweichen'),
    { ...VORHUT, bild: 'drohne' },
  ),
  maschine(
    'vorhutRamme',
    'Ramme',
    'f',
    190,
    'gross',
    VORHUT_TIPP,
    {
      anlauf: ['Anlauf nehmen', ['laden', 'schutz'], panzer(10)],
      rammen: ['Rammen', 'angriff', hau(32)],
      nachdruecken: ['Nachdrücken', 'angriff', hau(14)],
    },
    folge('anlauf', 'rammen', 'nachdruecken'),
    { ...VORHUT, bild: 'presse' },
  ),
  maschine(
    'vorhutNachschub',
    'Nachschub',
    'm',
    150,
    'mittel',
    VORHUT_TIPP,
    {
      tempo: ['Tempo', 'staerken', setz('schnell', 1, 'andere')],
      versorgen: ['Versorgen', 'schutz', panzer(10, 'andere')],
      ausladen: ['Ausladen', ['angriff', 'schrott'], hau(12), wirf('schraube', 1)],
    },
    folge('tempo', 'versorgen', 'ausladen'),
    { ...VORHUT, bild: 'laufband' },
  ),
]
