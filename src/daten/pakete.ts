// Freischalten (Spec §10). `punkte`: Gesamtsumme aller gesammelten Punkte, ab der das Paket aufgeht.
// Ein Lauf bis und mit Boss von Akt 1 gibt 100 bis 115 Punkte, ein Botlauf im Mittel rund 185.
import type { PaketDef } from '../sim/typen.ts'

export const PAKETLISTE: readonly PaketDef[] = [
  {
    id: 'durchzug',
    name: 'Durchzug',
    punkte: 100,
    karten: ['zugluft', 'kurzAntaeuschen'],
    relikte: ['brummkreisel'],
  },
  {
    id: 'dickesFell',
    name: 'Dickes Fell',
    punkte: 350,
    karten: ['deckenburg', 'zottelfell'],
    relikte: ['daunenjacke'],
  },
  {
    id: 'ganzesRudel',
    name: 'Das ganze Rudel',
    punkte: 650,
    karten: ['leitwoelfin', 'rufTschiggi'],
    relikte: ['adressbuch'],
  },
  {
    id: 'imKreis',
    name: 'Immer im Kreis',
    punkte: 1050,
    karten: ['freudentanz', 'dauerdreher'],
    relikte: ['windrad'],
  },
  {
    id: 'keinHalten',
    name: 'Kein Halten mehr',
    punkte: 1500,
    karten: ['nichtZuBremsen', 'ueberschlag'],
    relikte: ['trillerpfeife'],
  },
]
