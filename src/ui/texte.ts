// Alle Texte der Oberfläche ausser den Kartentexten. Hochdeutsch mit «ss».
export const TITEL = {
  name: 'Ronja',
  untertitel: 'Blechbeisser',
  baustelle: 'Die Maschinen laufen schon. Ronja zieht sich noch an.',
}

export const KARTE = {
  art: { angriff: 'Angriff', trick: 'Trick', talent: 'Talent', schrott: 'Schrott', fluch: 'Fluch' },
  selten: { klein: 'klein', mittel: 'mittel', selten: 'selten' },
  kosten: (n: number) => `kostet ${n} Puste`,
  unspielbar: 'nicht spielbar',
  /** Hinter einer Zahl, die je Schwung oder je Schutz gilt */
  je: 'je',
}
