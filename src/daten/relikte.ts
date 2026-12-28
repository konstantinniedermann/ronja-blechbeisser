// Alle Relikte (Spec §7, docs/inhalt.md). Der Text entsteht in kartentext.ts aus Haken und Regeln.
import type { Haken, Regeln, ReliktDef } from '../sim/typen.ts'
import { beginn, gib, heilen, inFahrt, puste, schaden, schutz, schwung, z, ziehen } from './bausteine.ts'

const von =
  (stufe: ReliktDef['stufe']) =>
  (id: string, name: string, was: Haken[] | Regeln, regeln?: Regeln): ReliktDef => ({
    id,
    name,
    stufe,
    ...(Array.isArray(was) ? { haken: was, ...(regeln ? { regeln } : {}) } : { regeln: was }),
  })
const klein = von('klein')
const mittel = von('mittel')
const selten = von('selten')
const boss = von('boss')
const stand = von('stand')
/** Braucht Schwung, Pirouetten oder Rufkarten */
const nurRonja = (d: ReliktDef): ReliktDef => ({ ...d, held: 'ronja' })

export const RELIKTLISTE: readonly ReliktDef[] = [
  von('start')('kuscheldecke', 'Alte Kuscheldecke', beginn(schutz(z(6)), gib('decke', z(1)))),

  klein('tennisball', 'Tennisball', { ersterAngriff: 10 }),
  klein('trinknapf', 'Trinknapf', [{ wann: 'kampfEnde', tu: [heilen(z(4))] }]),
  klein('quietschball', 'Quietschball', beginn(ziehen(z(1)), schutz(z(3)))),
  klein('halsband', 'Geflochtenes Halsband', [
    { wann: 'karteGespielt', art: 'trick', jede: 7, tu: [gib('flink', z(1))] },
  ]),
  klein('zeckenzange', 'Zeckenzange', beginn(gib('blech', z(1)), schutz(z(3)))),
  klein('knochenbeutel', 'Knochenbeutel', { knochenNachKampf: 8 }),
  klein('klettenkranz', 'Klettenkranz', beginn(gib('struppig', z(2)), schutz(z(4)))),
  klein('futtersack', 'Voller Futtersack', { maxKraft: 8 }),
  // Am Ende des ersten Zugs angelegt, gilt es im zweiten.
  klein('thermosflasche', 'Thermosflasche', [
    { wann: 'zugEnde', nurErste: true, tu: [gib('vorrat', z(1)), gib('nachschub', z(1))] },
  ]),
  nurRonja(
    klein('waermflasche', 'Wärmflasche', [
      {
        wann: 'zugEnde',
        tu: [{ t: 'wenn', bed: { art: 'keinSchutz' }, dann: [schutz(z(3)), schwung(z(1))] }],
      },
    ]),
  ),
  klein('hundepfeife', 'Hundepfeife', beginn(gib('matt', z(1), 'alle'))),
  klein('kauseil', 'Kauseil', [{ wann: 'karteGespielt', art: 'angriff', jede: 8, tu: [gib('biss', z(1))] }]),
  klein('klapperkiste', 'Klapperkiste', [{ wann: 'gemischt', tu: [schaden(z(4), 'alle')] }]),
  klein('regenmantel', 'Regenmantel', beginn(gib('erholung', z(2)), schutz(z(2)))),
  klein('pfotenwachs', 'Pfotenwachs', [{ wann: 'gegnerBesiegt', tu: [schutz(z(4))] }]),

  // Wirbel
  nurRonja(mittel('discokugel', 'Discokugel', beginn(schwung(z(5))))),
  nurRonja(mittel('trillerpfeife', 'Trillerpfeife', [{ wann: 'pirouette', jede: 3, tu: [puste(z(1))] }])),
  nurRonja(mittel('brummkreisel', 'Brummkreisel', [{ wann: 'pirouette', tu: [schutz(z(2))] }])),
  // Decke
  mittel('flickendecke', 'Flickendecke', [
    {
      wann: 'zugEnde',
      jede: 2,
      tu: [{ t: 'wenn', bed: { art: 'schutzUebrig' }, dann: [gib('nachschub', z(1))] }],
    },
  ]),
  mittel('kirschkernkissen', 'Kirschkernkissen', beginn(gib('decke', z(2)))),
  mittel('naehkorb', 'Nähkorb', [{ wann: 'karteGespielt', art: 'trick', jede: 6, tu: [gib('decke', z(1))] }]),
  // Rudelruf
  nurRonja(mittel('megafon', 'Megafon', { rufRabatt: 1 })),
  mittel('rudelfoto', 'Rudelfoto', [{ wann: 'verbraucht', tu: [schaden(z(2), 'alle'), schutz(z(1))] }]),
  // Für alle Spielweisen
  mittel('rabattmarken', 'Rabattmarken', { ladenRabatt: 30 }),
  mittel('eieruhr', 'Eieruhr', [{ wann: 'zugEnde', jede: 3, tu: [schutz(z(6))] }]),
  mittel('wetterhahn', 'Wetterhahn', [
    { wann: 'getroffen', nurErste: true, tu: [gib('matt', z(2), 'alle')] },
  ]),

  selten('adressbuch', 'Adressbuch', [{ wann: 'verbraucht', jeZugEinmal: true, tu: [ziehen(z(2))] }]),
  nurRonja(selten('windrad', 'Windrad', [{ wann: 'zugBeginn', tu: [inFahrt([ziehen(z(1))])] }])),
  selten('daunenjacke', 'Daunenjacke', { schutzBleibt: 6 }),
  selten('napfgold', 'Goldener Napf', beginn(gib('biss', z(1)), gib('flink', z(1)))),
  selten('notfallkeks', 'Notfallkeks', { aufstehen: 40 }),
  selten('goldzahn', 'Goldzahn', [
    { wann: 'karteGespielt', art: 'angriff', jede: 5, tu: [schaden(z(5), 'alle')] },
  ]),
  selten('fotokopie', 'Fotokopie', beginn(gib('doppelt', z(1)))),

  boss(
    'werkzeugkasten',
    'Werkzeugkasten',
    beginn({ t: 'karte', id: 'oelfleck', anzahl: z(2), nach: 'zug' }),
    {
      pusteJeZug: 1,
    },
  ),
  boss('batterie', 'Batterie', beginn({ t: 'karte', id: 'kurzschluss', anzahl: z(1), nach: 'zug' }), {
    pusteJeZug: 1,
  }),
  boss('kette', 'Schwere Kette', { pusteJeZug: 1, kartenJeZug: -1 }),
  boss('alarmanlage', 'Alarmanlage', beginn(gib('struppig', z(1), 'alle')), { pusteJeZug: 1 }),
  boss('magnet', 'Magnet', { pusteJeZug: 1, maxKraft: -14 }),
  boss('baustrahler', 'Baustrahler', beginn(gib('markiert', z(2))), { pusteJeZug: 1 }),
  boss('wanderrucksack', 'Wanderrucksack', { kartenJeZug: 2, maxKraft: -12 }),

  // Nur am Marktstand: schwächer als kleine, dafür billig und in jedem Deck zu brauchen
  stand('fussmatte', 'Fussmatte', beginn(schutz(z(4)))),
  stand('stoeckchen', 'Stöckchen', { ersterAngriff: 5 }),
  stand('keksdose', 'Keksdose', { heilenNachKampf: 2 }),
  stand('blumentopf', 'Blumentopf', { maxKraft: 4 }),
  stand('gartenzwerg', 'Gartenzwerg', beginn(schaden(z(3), 'alle'))),
  stand('topfkratzer', 'Topfkratzer', beginn(gib('struppig', z(1)))),
  stand('taschenlampe', 'Taschenlampe', [{ wann: 'zugEnde', nurErste: true, tu: [gib('nachschub', z(1))] }]),
  stand('waescheklammer', 'Wäscheklammer', [{ wann: 'zugEnde', jede: 3, tu: [schutz(z(3))] }]),
  stand('fahrradklingel', 'Fahrradklingel', [
    { wann: 'karteGespielt', jede: 10, tu: [schaden(z(3), 'alle')] },
  ]),
]
