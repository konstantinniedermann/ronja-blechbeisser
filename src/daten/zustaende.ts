// Alle Zustände: am Helden, an Maschinen und Talente. {n} ist die Höhe. Was ein Zustand tut, steht nur hier.
import type { Zahl, ZustandDef } from '../sim/typen.ts'

const JE_STAPEL: Zahl = { n: 0, je: 'stapel', mal: 1 }

const GRUND: ZustandDef[] = [
  {
    id: 'biss',
    name: 'Biss',
    erklaerung: 'Jeder Treffer macht {n} mehr Schaden.',
    art: 'gut',
    abbau: 'nie',
    regeln: { schadenPlus: 1 },
  },
  {
    id: 'flink',
    name: 'Flink',
    erklaerung: 'Karten geben {n} mehr Schutz.',
    art: 'gut',
    abbau: 'nie',
    regeln: { schutzPlus: 1 },
  },
  // matt, markiert und zerzaust sind Faktoren, sie stehen in rechnen.ts
  {
    id: 'matt',
    name: 'Matt',
    erklaerung: 'Macht 25 % weniger Schaden. Dauer: {n}.',
    art: 'schlecht',
    abbau: 'zugEnde',
  },
  {
    id: 'markiert',
    name: 'Markiert',
    erklaerung: 'Nimmt aus Angriffen 50 % mehr Schaden. Dauer: {n}.',
    art: 'schlecht',
    abbau: 'zugEnde',
  },
  {
    id: 'zerzaust',
    name: 'Zerzaust',
    erklaerung: 'Karten geben 25 % weniger Schutz. Dauer: {n}.',
    art: 'schlecht',
    abbau: 'zugEnde',
  },
  {
    id: 'struppig',
    name: 'Struppig',
    erklaerung: 'Wer angreift, nimmt je Treffer {n} Schaden.',
    art: 'gut',
    abbau: 'nie',
    regeln: { dornen: 1 },
  },
  {
    id: 'erholung',
    name: 'Erholung',
    erklaerung: 'Heilt am Zugende {n} Kraft, danach 1 weniger.',
    art: 'gut',
    abbau: 'zugEnde',
    haken: [{ wann: 'zugEnde', tu: [{ t: 'heilen', wert: JE_STAPEL }] }],
  },
  {
    id: 'decke',
    name: 'Kuscheldecke',
    erklaerung: 'Schutz verfällt nicht. Dauer: {n}.',
    art: 'gut',
    abbau: 'zugBeginn',
    regeln: { behaeltSchutz: 1 },
  },
  {
    // Die Abwehr selbst steht in treffer.ts
    id: 'blech',
    name: 'Dickes Blech',
    erklaerung: 'Wehrt die nächsten {n} schlechten Zustände ab.',
    art: 'gut',
    abbau: 'nie',
  },
]

const KARTENFOLGEN: ZustandDef[] = [
  {
    id: 'vorrat',
    name: 'Vorrat',
    erklaerung: 'Nächster Zug: {n} Puste mehr.',
    art: 'gut',
    abbau: 'ganzZugBeginn',
    haken: [{ wann: 'zugBeginn', tu: [{ t: 'puste', wert: JE_STAPEL }] }],
  },
  {
    id: 'nachschub',
    name: 'Nachschub',
    erklaerung: 'Nächster Zug: {n} Karten mehr.',
    art: 'gut',
    abbau: 'ganzZugBeginn',
    haken: [{ wann: 'zugBeginn', tu: [{ t: 'ziehen', wert: JE_STAPEL }] }],
  },
  {
    id: 'taeuschung',
    name: 'Angetäuscht',
    erklaerung: 'Die nächste Pirouette behält die Hälfte des Schwungs.',
    art: 'gut',
    abbau: 'nie',
    regeln: { halberSchwungBleibt: 1 },
  },
  {
    id: 'doppelt',
    name: 'Doppelt',
    erklaerung: 'Die nächste Karte wirkt zweimal. Noch {n} Mal.',
    art: 'gut',
    abbau: 'nie',
    regeln: { naechsteDoppelt: 1 },
  },
]

const zugluft = (id: string, jede: number): ZustandDef => ({
  id,
  name: 'Zugluft',
  erklaerung: `Jede ${jede}. gespielte Karte: Schaden an alle, 4 je Zugluft (jetzt {n}).`,
  art: 'talent',
  abbau: 'nie',
  haken: [
    {
      wann: 'karteGespielt',
      jede,
      tu: [{ t: 'schaden', wert: { n: 0, je: 'stapel', mal: 4 }, ziel: 'alle' }],
    },
  ],
})

/** Die Höhe trägt die Zahl der Karte: Leitwölfin und Kuschelkönigin geben {n} Schutz. */
const TALENTE: ZustandDef[] = [
  {
    id: 'leitwoelfin',
    name: 'Leitwölfin',
    erklaerung: 'Je verbrauchte Karte {n} Schutz und 1 Schwung.',
    art: 'talent',
    abbau: 'nie',
    haken: [
      {
        wann: 'verbraucht',
        tu: [
          { t: 'schutz', wert: JE_STAPEL },
          { t: 'schwung', wert: { n: 1 } },
        ],
      },
    ],
  },
  {
    id: 'dauerdreher',
    name: 'Dauerdreher',
    erklaerung: 'Pirouetten setzen den Schwung auf 3 statt 0.',
    art: 'talent',
    abbau: 'nie',
    regeln: { schwungRest: 3 },
    fest: true,
  },
  {
    id: 'nichtZuBremsen',
    name: 'Nicht zu bremsen',
    erklaerung: 'In Fahrt zu Zugbeginn: {n} Puste mehr.',
    art: 'talent',
    abbau: 'nie',
    haken: [
      {
        wann: 'zugBeginn',
        tu: [{ t: 'wenn', bed: { art: 'inFahrt' }, dann: [{ t: 'puste', wert: JE_STAPEL }] }],
      },
    ],
  },
  zugluft('zugluft', 4),
  zugluft('zugluftPlus', 3),
  {
    id: 'kuschelkoenigin',
    name: 'Kuschelkönigin',
    erklaerung: 'Zugende: {n} Schutz. Bis zu 10 Schutz verfallen nie.',
    art: 'talent',
    abbau: 'nie',
    haken: [{ wann: 'zugEnde', tu: [{ t: 'schutz', wert: JE_STAPEL }] }],
    regeln: { schutzBleibt: 10 },
    fest: true,
  },
]

const MASCHINEN: ZustandDef[] = [
  {
    id: 'tarnung',
    name: 'Tarnung',
    erklaerung: 'Verliert je Karte höchstens {n} Kraft, bis sie angreift.',
    art: 'gut',
    abbau: 'nie',
    regeln: { hoechstensJeKarte: 1 },
  },
  {
    id: 'ausweichen',
    name: 'Ausweichen',
    erklaerung: 'Nimmt bis zu ihrem nächsten Zug nur halben Schaden.',
    art: 'gut',
    abbau: 'ganzZugBeginn',
    regeln: { halberSchaden: 1 },
  },
  {
    id: 'eisfach',
    name: 'Eisfach',
    erklaerung: 'Deine erste Karte jedes Zugs kostet {n} mehr.',
    art: 'gut',
    abbau: 'nie',
    regeln: { ersteKarteTeurer: 1 },
  },
  {
    id: 'druck',
    name: 'Unter Druck',
    erklaerung: 'Platzt, wenn sie jetzt ausfällt.',
    art: 'gut',
    abbau: 'nie',
  },
  {
    id: 'blechpanzer',
    name: 'Blechpanzer',
    erklaerung: 'Ihr Schutz verfällt nicht.',
    art: 'gut',
    abbau: 'nie',
    regeln: { behaeltSchutz: 1 },
  },
  {
    // Nur Anzeige, die Wirkung steht bei der Maschine unter wennAndereFaellt
    id: 'bund',
    name: 'Doppelschicht',
    erklaerung: 'Fällt die andere Maschine aus, bekommt diese {n} Biss.',
    art: 'gut',
    abbau: 'nie',
  },
  {
    id: 'schnell',
    name: 'Schnell',
    erklaerung: 'Jeder Treffer macht {n} mehr Schaden, bis die Maschine Pause macht.',
    art: 'gut',
    abbau: 'nie',
    regeln: { schadenPlus: 1 },
  },
]

export const ZUSTANDSLISTE: readonly ZustandDef[] = [...GRUND, ...KARTENFOLGEN, ...TALENTE, ...MASCHINEN]
