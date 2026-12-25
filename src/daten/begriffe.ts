// Fachwörter im Kartentext: ein Name, ein Satz. `muster` findet das Wort in erzeugten Texten.
export interface Begriff {
  id: string
  name: string
  text: string
  muster?: string
}

const LISTE: readonly Begriff[] = [
  {
    id: 'puste',
    name: 'Puste',
    text: 'Damit bezahlst du Karten. Du bekommst sie jeden Zug neu, meist 3. Was übrig bleibt, verfällt.',
    muster: 'Puste',
  },
  {
    id: 'schutz',
    name: 'Schutz',
    text: 'Fängt Schaden ab, bevor er auf die Kraft geht. Verfällt zu Beginn deines nächsten Zugs.',
    muster: 'Schutz',
  },
  {
    id: 'schwung',
    name: 'Schwung',
    text: 'Jede gespielte Karte gibt danach 1, höchstens 10. Er bleibt, bis eine Pirouette ihn entlädt.',
    muster: 'Schwungs?',
  },
  {
    id: 'inFahrt',
    name: 'In Fahrt',
    text: 'Gilt, solange du mindestens 5 Schwung hast.',
    muster: '[Ii]n Fahrt',
  },
  {
    id: 'entladen',
    name: 'Entladen',
    text: 'Wirkt mit dem ganzen Schwung und setzt ihn auf 0. Jede Karte mit Entladen ist eine Pirouette.',
    muster: 'Entladen',
  },
  {
    id: 'pirouette',
    name: 'Pirouette',
    text: 'Jede Karte, die Schwung entlädt. Sie gibt selbst keinen.',
    muster: 'Pirouetten?',
  },
  {
    id: 'verbraucht',
    name: 'Verbraucht',
    text: 'Nach dem Spielen ist die Karte für diesen Kampf weg.',
    muster: '[Vv]erbrauchte?',
  },
  {
    id: 'fluechtig',
    name: 'Flüchtig',
    text: 'Bleibt die Karte bis zum Zugende auf der Hand, ist sie für diesen Kampf weg.',
    muster: 'Flüchtig',
  },
  { id: 'angeboren', name: 'Angeboren', text: 'Liegt immer in der ersten Hand.', muster: 'Angeboren' },
  {
    id: 'bleibt',
    name: 'Bleibt',
    text: 'Geht am Zugende nicht in die Ablage, sondern bleibt auf der Hand.',
    muster: 'Bleibt',
  },
  {
    id: 'ruf',
    name: 'Ruf',
    text: 'Einer aus dem Rudel hilft. Meist ist die Karte danach verbraucht.',
    muster: 'Ruf-Karten',
  },
  {
    id: 'unspielbar',
    name: 'Unspielbar',
    text: 'Lässt sich nicht spielen und nimmt nur Platz weg.',
    muster: 'Unspielbar',
  },
  {
    id: 'nichtEntfernbar',
    name: 'Nicht entfernbar',
    text: 'Weder der Marktstand noch ein Loch im Garten wird diese Karte los.',
    muster: 'Nicht entfernbar',
  },
  {
    id: 'ablage',
    name: 'Ablage',
    text: 'Hier landen gespielte und übrige Karten. Ist der Nachziehstapel leer, wird sie gemischt.',
    muster: 'Ablage',
  },
  {
    id: 'nachziehstapel',
    name: 'Nachziehstapel',
    text: 'Von hier ziehst du deine Karten.',
    muster: 'Nachziehstapel',
  },
  { id: 'kraft', name: 'Kraft', text: 'Fällt sie auf 0, legt sich der Hund hin und schläft ein.' },
  { id: 'knochen', name: 'Knochen', text: 'Damit bezahlst du am Marktstand.' },
  { id: 'angriff', name: 'Angriff', text: 'Karte, die Schaden macht. Biss, Matt und Markiert zählen mit.' },
  {
    id: 'trick',
    name: 'Trick',
    text: 'Karte, mit der du dich schützt, Karten ziehst oder etwas vorbereitest.',
  },
  {
    id: 'talent',
    name: 'Talent',
    text: 'Wirkt bis zum Ende des Kampfs. Erst danach kommt die Karte zurück.',
  },
  { id: 'schrott', name: 'Schrott', text: 'Stört nur und ist nach dem Kampf wieder weg.' },
  { id: 'fluch', name: 'Fluch', text: 'Stört und bleibt im Deck, bis du ihn loswirst.' },
  // Zustände allgemein, ohne Höhe. Die laufende Höhe beschreibt zustandstext.
  { id: 'biss', name: 'Biss', text: 'Jeder Treffer aus Angriffen macht je Biss 1 Schaden mehr.' },
  { id: 'flink', name: 'Flink', text: 'Karten geben je Flink 1 Schutz mehr.' },
  { id: 'matt', name: 'Matt', text: 'Macht 25 % weniger Schaden. Sinkt jeden Zug um 1.' },
  {
    id: 'markiert',
    name: 'Markiert',
    text: 'Nimmt aus Angriffen 50 % mehr Schaden. Sinkt jeden Zug um 1.',
  },
  { id: 'zerzaust', name: 'Zerzaust', text: 'Karten geben 25 % weniger Schutz. Sinkt jeden Zug um 1.' },
  { id: 'struppig', name: 'Struppig', text: 'Wer angreift, nimmt je Treffer 1 Schaden pro Struppig.' },
  { id: 'erholung', name: 'Erholung', text: 'Heilt am Zugende so viel Kraft und sinkt dann um 1.' },
  {
    id: 'decke',
    name: 'Kuscheldecke',
    text: 'Schutz verfällt zu Beginn des Zugs nicht. Sinkt dann um 1.',
  },
  {
    id: 'blech',
    name: 'Dickes Blech',
    text: 'Wehrt den nächsten schlechten Zustand ab und sinkt dabei um 1.',
  },
]

export const BEGRIFFE: Record<string, Begriff> = Object.fromEntries(LISTE.map((b) => [b.id, b]))
