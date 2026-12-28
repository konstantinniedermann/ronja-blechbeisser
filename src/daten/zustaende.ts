// Alle Zustände: am Helden, an Maschinen und Talente. Was ein Zustand tut, steht nur hier.
// Den Text setzt zustandstext in kartentext.ts zusammen; ohne `erklaerung` entsteht er aus Haken und Regeln.
import type { Zahl, ZustandDef } from '../sim/typen.ts'

const JE_STAPEL: Zahl = { n: 0, je: 'stapel', mal: 1 }

const GRUND: ZustandDef[] = [
  {
    id: 'biss',
    name: 'Biss',
    erklaerung: 'Jeder Treffer macht {n} Schaden mehr.',
    art: 'gut',
    abbau: 'nie',
    regeln: { schadenPlus: 1 },
  },
  {
    id: 'flink',
    name: 'Flink',
    erklaerung: 'Karten geben {n} Schutz mehr.',
    art: 'gut',
    abbau: 'nie',
    regeln: { schutzPlus: 1 },
  },
  // matt, markiert und zerzaust sind Faktoren, sie stehen in rechnen.ts
  {
    id: 'matt',
    name: 'Matt',
    erklaerung: 'Macht 25\u00a0% weniger Schaden. Noch {n} [Zug|Züge].',
    art: 'schlecht',
    abbau: 'zugEnde',
  },
  {
    id: 'markiert',
    name: 'Markiert',
    erklaerung: 'Nimmt aus Angriffen 50\u00a0% mehr Schaden. Noch {n} [Zug|Züge].',
    art: 'schlecht',
    abbau: 'zugEnde',
  },
  {
    id: 'zerzaust',
    name: 'Zerzaust',
    erklaerung: 'Karten geben 25\u00a0% weniger Schutz. Noch {n} [Zug|Züge].',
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
    erklaerung: 'Schutz verfällt nicht. Noch {n} [Zug|Züge].',
    art: 'gut',
    abbau: 'zugBeginn',
    regeln: { behaeltSchutz: 1 },
  },
  {
    // Die Abwehr selbst steht in treffer.ts
    id: 'blech',
    name: 'Dickes Blech',
    erklaerung: 'Wehrt [den nächsten schlechten Zustand|die nächsten {n} schlechten Zustände] ab.',
    art: 'gut',
    abbau: 'nie',
  },
]

/** Was Yuki und Ivy den Maschinen antun. Der Rest steht in kurzschluss.ts und frost.ts. */
const WETTER: ZustandDef[] = [
  {
    id: 'nass',
    name: 'Nass',
    erklaerung: 'Tut allein nichts. Ein Kurzschluss macht daraus Schaden.',
    art: 'schlecht',
    abbau: 'nie',
  },
  {
    id: 'frost',
    name: 'Frost',
    erklaerung: 'Macht je Treffer {n} Schaden weniger. An der Schwelle friert die Maschine ein.',
    art: 'schlecht',
    abbau: 'nie',
    regeln: { schadenPlus: -1 },
  },
  {
    // Endet mit der ausgelassenen Handlung (gegner.ts)
    id: 'eingefroren',
    name: 'Eingefroren',
    erklaerung: 'Lässt die nächste Handlung aus.',
    art: 'schlecht',
    abbau: 'nie',
  },
]

const KARTENFOLGEN: ZustandDef[] = [
  {
    id: 'vorrat',
    name: 'Vorrat',
    art: 'gut',
    abbau: 'ganzZugBeginn',
    haken: [{ wann: 'zugBeginn', tu: [{ t: 'puste', wert: JE_STAPEL }] }],
  },
  {
    id: 'nachschub',
    name: 'Nachschub',
    bild: 'vorrat',
    art: 'gut',
    abbau: 'ganzZugBeginn',
    haken: [{ wann: 'zugBeginn', tu: [{ t: 'ziehen', wert: JE_STAPEL }] }],
  },
  {
    id: 'taeuschung',
    name: 'Angetäuscht',
    art: 'gut',
    abbau: 'nie',
    regeln: { halberSchwungBleibt: 1 },
  },
  {
    id: 'doppelt',
    name: 'Doppelt',
    art: 'gut',
    abbau: 'nie',
    regeln: { naechsteDoppelt: 1 },
  },
]

const zugluft = (id: string, jede: number): ZustandDef => ({
  id,
  name: 'Zugluft',
  bild: 'zugluft',
  art: 'talent',
  abbau: 'nie',
  haken: [
    {
      wann: 'karteGespielt',
      jede,
      tu: [{ t: 'schaden', wert: { n: 0, je: 'stapel', mal: 3 }, ziel: 'alle' }],
    },
  ],
})

/** Die Höhe trägt die Zahl der Karte: So viel Schwung gibt Leitwölfin, so viel Schutz Kuschelkönigin. */
const TALENTE: ZustandDef[] = [
  {
    id: 'leitwoelfin',
    name: 'Leitwölfin',
    art: 'talent',
    abbau: 'nie',
    haken: [
      {
        wann: 'verbraucht',
        tu: [{ t: 'schwung', wert: JE_STAPEL }],
      },
    ],
  },
  {
    id: 'dauerdreher',
    name: 'Dauerdreher',
    art: 'talent',
    abbau: 'nie',
    regeln: { schwungRest: 2 },
    fest: true,
  },
  {
    id: 'nichtZuBremsen',
    name: 'Nicht zu bremsen',
    art: 'talent',
    abbau: 'nie',
    haken: [
      {
        wann: 'zugBeginn',
        tu: [
          {
            t: 'wenn',
            bed: { art: 'inFahrt' },
            dann: [
              { t: 'puste', wert: JE_STAPEL },
              { t: 'schutz', wert: { n: 0, je: 'stapel', mal: 5 } },
            ],
          },
        ],
      },
    ],
  },
  zugluft('zugluft', 4),
  zugluft('zugluftPlus', 3),
  {
    id: 'kuschelkoenigin',
    name: 'Kuschelkönigin',
    art: 'talent',
    abbau: 'nie',
    haken: [{ wann: 'zugEnde', tu: [{ t: 'schutz', wert: JE_STAPEL }] }],
    regeln: { schutzBleibt: 8 },
    fest: true,
  },
  {
    // Neutrale Karte, für alle Hunde
    id: 'jagdfieber',
    name: 'Jagdfieber',
    art: 'talent',
    abbau: 'nie',
    haken: [{ wann: 'gegnerBesiegt', tu: [{ t: 'zustand', z: 'biss', wert: JE_STAPEL, ziel: 'selbst' }] }],
  },
]

const MASCHINEN: ZustandDef[] = [
  {
    id: 'tarnung',
    name: 'Tarnung',
    erklaerung: 'Verliert je Karte höchstens {n} Kraft. Endet mit dem eigenen Angriff.',
    art: 'gut',
    abbau: 'nie',
    regeln: { hoechstensJeKarte: 1 },
  },
  {
    id: 'ausweichen',
    name: 'Ausweichen',
    erklaerung: 'Nimmt bis zum nächsten eigenen Zug nur halben Schaden.',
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
    erklaerung: 'Fällt er jetzt aus, platzt er und macht dir {platzen} Schaden.',
    art: 'gut',
    abbau: 'nie',
  },
  {
    id: 'blechpanzer',
    name: 'Blechpanzer',
    erklaerung: 'Der Schutz verfällt nicht.',
    art: 'gut',
    abbau: 'nie',
    regeln: { behaeltSchutz: 1 },
  },
  {
    // Nur Anzeige, die Wirkung steht bei der Maschine unter wennAndereFaellt
    id: 'bund',
    name: 'Doppelschicht',
    erklaerung: 'Fällt die andere Maschine aus, bekommt diese hier {n} Biss.',
    art: 'gut',
    abbau: 'nie',
  },
  {
    id: 'schnell',
    name: 'Schnell',
    erklaerung: 'Jeder Treffer macht {n} Schaden mehr. Nur eine Pause beendet das.',
    art: 'gut',
    abbau: 'nie',
    regeln: { schadenPlus: 1 },
  },
]

export const ZUSTANDSLISTE: readonly ZustandDef[] = [
  ...GRUND,
  ...WETTER,
  ...KARTENFOLGEN,
  ...TALENTE,
  ...MASCHINEN,
]
