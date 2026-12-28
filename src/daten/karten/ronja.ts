// Ronjas Karten (Spec §5). Der Text entsteht in kartentext.ts aus den Bausteinen.
import type { Baustein, HeldId, KarteDef } from '../../sim/typen.ts'
import { entladen, gib, inFahrt, je, puste, schaden, schutz, schwung, z, ziehen } from '../bausteine.ts'

type Mehr = Partial<KarteDef>
type Bild = [pose: string, symbol?: string, hund?: HeldId]
const mache =
  (art: KarteDef['art'], selten: KarteDef['selten']) =>
  (id: string, name: string, kosten: number, tu: Baustein[], bild: Bild, mehr: Mehr = {}): KarteDef => ({
    id,
    name,
    held: 'ronja',
    art,
    selten,
    kosten,
    tu,
    ...mehr,
    bild: {
      pose: bild[0],
      ...(bild[1] ? { symbol: bild[1] } : {}),
      ...(bild[2] ? { hund: bild[2] } : {}),
    },
  })
const WEG: Mehr = { verbraucht: true }
const RUF: Mehr = { verbraucht: true, ruf: true }

const start = { angriff: mache('angriff', 'start'), trick: mache('trick', 'start') }
const klein = { angriff: mache('angriff', 'klein'), trick: mache('trick', 'klein') }
const mittel = {
  angriff: mache('angriff', 'mittel'),
  trick: mache('trick', 'mittel'),
  talent: mache('talent', 'mittel'),
}
const selten = {
  angriff: mache('angriff', 'selten'),
  trick: mache('trick', 'selten'),
  talent: mache('talent', 'selten'),
}

export const RONJA: readonly KarteDef[] = [
  start.angriff('schnapper', 'Schnapper', 1, [schaden(z(6))], ['biss', 'zahn'], {
    plus: { tu: [schaden(z(8)), schwung(z(1))] },
  }),
  start.trick('ducken', 'Ducken', 1, [schutz(z(5))], ['liegen', 'schutz'], {
    plus: { tu: [schutz(z(7)), schwung(z(1))] },
  }),
  start.angriff(
    'pirouette',
    'Pirouette',
    1,
    [entladen(schaden(je('schwung', 2, 1), 'alle'))],
    ['pirouette', 'pirouette'],
  ),
  start.trick('anlauf', 'Anlauf', 0, [schwung(z(2, 1))], ['lauf', 'schwung']),

  klein.angriff(
    'doppelschnapper',
    'Doppelschnapper',
    1,
    [inFahrt([schaden(z(4, 1), 'eins', z(3))], [schaden(z(4, 1), 'eins', z(2))])],
    ['biss', 'zustand_biss'],
  ),
  klein.angriff(
    'rempler',
    'Rempler',
    2,
    [schaden(z(13, 4)), gib('markiert', z(1, 1), 'eins')],
    ['stampfen', 'wucht'],
  ),
  klein.angriff('pfotenhieb', 'Pfotenhieb', 0, [schaden(z(4, 2))], ['sprung', 'handschuh']),
  klein.angriff(
    'wadenbeisser',
    'Wadenbeisser',
    1,
    [
      schaden(z(6, 2)),
      {
        t: 'wenn',
        bed: { art: 'zielHat', z: 'matt' },
        dann: [schwung(z(3, 1))],
        sonst: [gib('matt', z(1), 'eins')],
      },
    ],
    ['biss', 'zustand_matt'],
  ),
  klein.angriff(
    'ausVollemLauf',
    'Aus vollem Lauf',
    1,
    [schaden(z(8, 3)), inFahrt([ziehen(z(1))])],
    ['lauf', 'wucht'],
  ),
  klein.angriff(
    'imVorbeirennen',
    'Im Vorbeirennen',
    1,
    [schaden(z(4, 2)), schutz(z(3, 2)), schwung(z(3))],
    ['lauf', 'schutz'],
  ),
  klein.angriff(
    'schuetteln',
    'Schütteln',
    1,
    [schaden(z(6, 3), 'alle'), inFahrt([schutz(z(4, 1))])],
    ['schuetteln', 'schall'],
  ),
  klein.angriff(
    'zerren',
    'Zerren',
    1,
    [
      {
        t: 'wenn',
        bed: { art: 'schutzUebrig' },
        dann: [schaden(z(11, 3))],
        sonst: [schaden(z(6, 2)), schwung(z(2))],
      },
    ],
    ['biss', 'handschuh'],
  ),
  klein.trick(
    'hakenSchlagen',
    'Haken schlagen',
    1,
    [inFahrt([schutz(z(10, 3))], [schutz(z(7, 3))])],
    ['lauf', 'zustand_flink'],
  ),
  klein.trick(
    'schnueffeln',
    'Schnüffeln',
    1,
    [{ t: 'waehlen', aus: 'hand', anzahl: z(1), tat: 'abwerfen' }, schwung(z(2)), ziehen(z(2, 1))],
    ['graben', 'nase'],
  ),
  klein.trick(
    'schwanzjagd',
    'Schwanzjagd',
    0,
    [ziehen(z(1)), schwung(z(3, 1))],
    ['pirouette', 'schwung'],
    WEG,
  ),
  klein.trick('einrollen', 'Einrollen', 2, [schutz(z(12, 4)), gib('vorrat', z(1))], ['liegen', 'puste']),
  klein.trick(
    'unterDieDecke',
    'Unter die Decke',
    1,
    [
      {
        t: 'wenn',
        bed: { art: 'schutzUebrig' },
        dann: [schutz(z(4, 2)), gib('decke', z(1))],
        sonst: [schutz(z(8, 3))],
      },
    ],
    ['schmusen', 'zustand_decke'],
  ),
  klein.trick('anknurren', 'Anknurren', 0, [gib('matt', z(1, 1), 'eins')], ['wache', 'schall'], WEG),

  mittel.trick(
    'rueckwaertsdreh',
    'Rückwärtsdreh',
    1,
    [entladen(schutz(je('schwung', 5, 1)))],
    ['pirouette', 'schutz'],
  ),
  mittel.trick(
    'freudentanz',
    'Freudentanz',
    1,
    [entladen(ziehen({ ...je('schwung', 1, 0, 2), plus: 1 }), schutz(z(4)))],
    ['sprung', 'pirouette'],
  ),
  mittel.angriff(
    'wirbelwind',
    'Wirbelwind',
    2,
    [entladen(schaden(z(6, 1), 'zufall', je('schwung', 1)))],
    ['pirouette', 'gewitter'],
  ),
  mittel.trick(
    'kurzAntaeuschen',
    'Kurz antäuschen',
    1,
    [schutz(z(5, 3)), gib('taeuschung', z(1))],
    ['fall', 'zustand_taeuschung'],
  ),
  mittel.angriff(
    'ueberschlag',
    'Überschlag',
    1,
    [schaden(z(11, 3)), inFahrt([puste(z(2))])],
    ['sprung', 'puste'],
    WEG,
  ),
  mittel.angriff(
    'deckenwurf',
    'Deckenwurf',
    1,
    [schaden({ ...je('schutz', 1, 0, 2), n: 2, plus: 2 }, 'alle')],
    ['wurf', 'zustand_decke'],
  ),
  mittel.trick('deckenburg', 'Deckenburg', 2, [schutz(z(6, 3)), gib('decke', z(2))], ['schmusen', 'mauer']),
  mittel.talent(
    'zottelfell',
    'Zottelfell',
    1,
    [gib('struppig', z(1, 1)), gib('decke', z(1))],
    ['schuetteln', 'zustand_struppig'],
  ),
  mittel.angriff(
    'rufHera',
    'Ruf: Hera',
    1,
    [schaden(z(4, 2), 'zufall', z(3)), schwung(z(2))],
    ['wurf', 'baelle', 'hera'],
    RUF,
  ),
  mittel.trick(
    'rufGaius',
    'Ruf: Gaius',
    2,
    [schutz(z(14, 5)), gib('decke', z(1))],
    ['wache', 'mauer', 'gaius'],
    RUF,
  ),
  mittel.angriff(
    'rufYuki',
    'Ruf: Yuki',
    1,
    [schaden(z(6, 3), 'alle'), inFahrt([gib('markiert', z(2), 'alle')])],
    ['stampfen', 'gewitter', 'yuki'],
    RUF,
  ),
  mittel.trick('rufIvy', 'Ruf: Ivy', 1, [gib('matt', z(3, 1), 'alle')], ['wache', 'flocke', 'ivy'], RUF),
  mittel.trick(
    'rufTschiggi',
    'Ruf: Tschiggi',
    1,
    [{ t: 'waehlen', aus: 'ablage', anzahl: z(1), tat: 'aufDieHand', gratis: true }],
    ['graben', 'schaufel', 'tschiggi'],
    { ...RUF, kostenPlus: 0 },
  ),
  mittel.talent('zugluft', 'Zugluft', 1, [gib('zugluft', z(1))], ['lauf', 'zustand_zugluft'], {
    plus: { tu: [gib('zugluftPlus', z(1))] },
  }),

  selten.trick('rufAva', 'Ruf: Ava', 0, [gib('doppelt', z(1, 1))], ['heulen', 'zustand_doppelt', 'ava'], RUF),
  selten.talent('leitwoelfin', 'Leitwölfin', 1, [gib('leitwoelfin', z(2, 1))], ['heulen', 'rudel']),
  selten.talent(
    'dauerdreher',
    'Dauerdreher',
    1,
    [gib('dauerdreher', z(1))],
    ['pirouette', 'zustand_dauerdreher'],
    { kostenPlus: 0 },
  ),
  selten.talent(
    'nichtZuBremsen',
    'Nicht zu bremsen',
    2,
    [gib('nichtZuBremsen', z(1))],
    ['lauf', 'zustand_nichtZuBremsen'],
    { kostenPlus: 1 },
  ),
  selten.talent(
    'kuschelkoenigin',
    'Kuschelkönigin',
    2,
    [gib('kuschelkoenigin', z(3))],
    ['schmusen', 'krone'],
    { kostenPlus: 1 },
  ),
  selten.angriff(
    'letzteRunde',
    'Letzte Runde',
    3,
    [entladen(schaden(je('schwung', 8, 2)))],
    ['pirouette', 'stern'],
    WEG,
  ),
]
