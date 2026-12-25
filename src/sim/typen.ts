// Vertrag zwischen Simulation, Daten, Bots und Oberfläche. Nur Typen, nur reines JSON im Zustand.

export type HeldId = 'ronja' | 'gaius' | 'hera' | 'yuki' | 'ivy' | 'ava' | 'tschiggi'

/** Alle Zustände stehen in ZUSTAENDE (src/daten/zustaende.ts), Talente ebenso. */
export type Zustand =
  | 'biss'
  | 'flink'
  | 'matt'
  | 'markiert'
  | 'zerzaust'
  | 'struppig'
  | 'erholung'
  | 'decke'
  | 'blech'
  | (string & {})

/** `stapel`: Höhe des Zustands, zu dem der Haken gehört. */
export type Zaehler =
  'schwung' | 'schutz' | 'gespielt' | 'verbraucht' | 'hand' | 'fehlendeKraft' | 'stapel' | 'oelfleck'

/** n + mal × abrunden(Zähler / teiler). `plus` und `malPlus` sind Zuschläge der ausgebauten Karte. */
export interface Zahl {
  n: number
  plus?: number
  je?: Zaehler
  mal?: number
  malPlus?: number
  teiler?: number
}
export type Ziel = 'eins' | 'alle' | 'zufall' | 'selbst'
export type Bedingung =
  | { art: 'inFahrt' }
  | { art: 'zielHat'; z: Zustand }
  | { art: 'ersteKarte' }
  | { art: 'kraftUnter'; anteil: number }
  | { art: 'keinSchutz' }
  | { art: 'schutzUebrig' }

export type Baustein =
  | { t: 'schaden'; wert: Zahl; ziel: Ziel; mal?: Zahl }
  /** Kraftverlust des Helden, geht an Schutz vorbei (Flohstich) oder nicht (Ölfleck). */
  | { t: 'selbstschaden'; wert: Zahl; durchSchutz?: boolean }
  | { t: 'schutz'; wert: Zahl }
  | { t: 'schutzWeg'; ziel: Ziel }
  | { t: 'zustand'; z: Zustand; wert: Zahl; ziel: Ziel }
  | { t: 'ziehen' | 'puste' | 'heilen' | 'schwung'; wert: Zahl }
  | { t: 'entladen'; tu: Baustein[] }
  | { t: 'karte'; id: string; anzahl: Zahl; nach: 'hand' | 'ablage' | 'zug' }
  | {
      t: 'waehlen'
      aus: 'hand' | 'ablage' | 'zug'
      anzahl: Zahl
      tat: 'abwerfen' | 'verbrauchen' | 'aufDieHand' | 'ausbauen'
      gratis?: boolean
    }
  | { t: 'wenn'; bed: Bedingung; dann: Baustein[]; sonst?: Baustein[] }
  | { t: 'eigen'; id: string; wert?: Zahl }

export type Kartenart = 'angriff' | 'trick' | 'talent' | 'schrott' | 'fluch'
export type Seltenheit = 'start' | 'klein' | 'mittel' | 'selten'
export interface KarteDef {
  id: string
  name: string
  held: HeldId | 'neutral' | 'schrott' | 'fluch'
  art: Kartenart
  selten: Seltenheit
  /** null: unspielbar */
  kosten: number | null
  kostenPlus?: number
  tu: Baustein[]
  plus?: Partial<KarteDef>
  verbraucht?: boolean
  fluechtig?: boolean
  angeboren?: boolean
  bleibt?: boolean
  /** Zählt als Ruf-Karte (Megafon) */
  ruf?: boolean
  /** Im Laden und bei Ereignissen nicht entfernbar */
  fest?: boolean
  beimZiehen?: Baustein[]
  /** Liegt die Karte am Zugende auf der Hand */
  zugEndeHand?: Baustein[]
  bild: { pose: string; hund?: HeldId; symbol?: string }
}
export interface Karte {
  nr: number
  id: string
  plus: boolean
  /** Überschriebene Kosten, bis die Karte gespielt oder abgelegt wird */
  kostenJetzt?: number
}

export type Anlass =
  | 'kampfBeginn'
  | 'zugBeginn'
  | 'zugEnde'
  | 'karteGespielt'
  | 'pirouette'
  | 'getroffen'
  | 'gegnerBesiegt'
  | 'kampfEnde'
  | 'verbraucht'
  | 'gemischt'
export interface Haken {
  wann: Anlass
  tu: Baustein[]
  /** Nur jedes n-te Mal; Zähler im Kampfzustand */
  jede?: number
  /** Nur das erste Mal je Kampf */
  nurErste?: boolean
  /** Nur das erste Mal je Zug */
  jeZugEinmal?: boolean
  art?: Kartenart
}

/** Dauernde Änderungen an den Regeln. Werte mehrerer Quellen addieren sich; bei Zuständen zählt Wert × Stapel, ausser `fest`. */
export type Regel =
  | 'pusteJeZug'
  | 'kartenJeZug'
  | 'rufRabatt'
  | 'ersterAngriff' // erster Angriff je Kampf: so viel mehr Schaden
  | 'schwungRest' // Entladen setzt Schwung auf diesen Wert statt 0
  | 'halberSchwungBleibt' // nächste Pirouette behält die Hälfte, danach endet der Zustand
  | 'naechsteDoppelt' // nächste Karte wirkt zweimal, verbraucht einen Stapel
  | 'schutzBleibt' // bis zu so viel Schutz verfällt nie
  | 'maxKraft' // beim Erhalt
  | 'knochenNachKampf'
  | 'heilenNachKampf'
  | 'keineKnochen'
  | 'keinUeben'
  | 'keinSchlafen'
  | 'maschinenBiss' // Maschinen beginnen mit so viel Biss
  | 'aufstehen' // einmal je Lauf statt einschlafen: Kraft in Prozent
  | 'ladenRabatt' // Prozent
  // Zustände von Held und Maschinen
  | 'schadenPlus' // so viel mehr Schaden je Treffer
  | 'schutzPlus' // so viel mehr Schutz aus Karten
  | 'dornen' // wer angreift, nimmt je Treffer so viel Schaden
  // Zustände der Maschinen
  | 'hoechstensJeKarte' // Tarnung
  | 'halberSchaden' // Ausweichen
  | 'ersteKarteTeurer' // Eisfach
  | 'behaeltSchutz' // Schutz verfällt nicht, auch beim Helden (Kuscheldecke)
  | (string & {})
export type Regeln = Partial<Record<Regel, number>>

export interface ZustandDef {
  id: string
  name: string
  /** Bildname symbole/zustand_<bild>, falls anders als id */
  bild?: string
  /** Ein Satz. {n} ist die Höhe, {platzen} der Schaden beim Ausfallen, [eins|viele] wählt nach der Höhe; zustandstext in kartentext.ts setzt ein.
   * Fehlt er (Talente, Folgen von Karten), entsteht der Text aus Haken und Regeln. */
  erklaerung?: string
  art: 'gut' | 'schlecht' | 'talent'
  /** Wann er um 1 sinkt; `ganzZugBeginn` / `ganzZugEnde`: verschwindet dann vollständig (nach seinen Haken) */
  abbau: 'nie' | 'zugEnde' | 'zugBeginn' | 'ganzZugBeginn' | 'ganzZugEnde'
  haken?: Haken[]
  regeln?: Regeln
  /** Regelwerte nicht mit dem Stapel malnehmen */
  fest?: boolean
}

export interface ReliktDef {
  id: string
  name: string
  stufe: 'start' | 'klein' | 'mittel' | 'selten' | 'boss' | 'ereignis'
  held?: HeldId
  haken?: Haken[]
  regeln?: Regeln
  /** Karten, die beim Erhalt ins Deck kommen */
  karten?: string[]
}
export interface Relikt {
  id: string
  /** Zähler für `jede`, bleibt im Kampf sichtbar; -1: verbraucht (aufstehen) */
  stand: number
}
export interface LeckerliDef {
  id: string
  name: string
  tu: Baustein[]
  held?: HeldId
  selten: 'klein' | 'mittel' | 'selten'
  /** Auch ausserhalb des Kampfs essbar */
  ueberall?: boolean
}

// ---------- Maschinen ----------
export type MaschinenBaustein =
  | { t: 'angriff'; schaden: number; mal?: number; je?: { zaehler: 'oelfleck'; schaden: number } }
  | { t: 'schutz'; n: number; ziel: 'selbst' | 'andere' }
  | { t: 'zustand'; z: Zustand; n: number; ziel: 'selbst' | 'held' | 'andere' }
  | { t: 'karte'; id: string; anzahl: number; nach: 'hand' | 'ablage' | 'zug' }
  | { t: 'ruf'; maschine: string; anzahl: number }
  | { t: 'heilen'; n: number }
  /** Handkarten einsaugen; sie kommen zurück, wenn die Maschine danach `bis` Schaden nimmt oder fällt */
  | { t: 'einsaugen'; anzahl: number; bis: number }
  | { t: 'eigen'; id: string; n?: number }
export type AbsichtArt =
  'angriff' | 'schutz' | 'staerken' | 'schwaechen' | 'schrott' | 'ruf' | 'laden' | 'pause'
export interface ZugDef {
  id: string
  name: string
  /** Eine oder zwei Arten, z. B. Angriff und Schwächen */
  absicht: AbsichtArt[]
  tu: MaschinenBaustein[]
}
export type Muster =
  /** Der Reihe nach, danach ab Stelle `ab` wieder */
  | { art: 'folge'; zuege: string[]; ab?: number }
  /** Gewichtet; nie dreimal dieselbe Handlung, `hoechstens` hintereinander (Vorgabe 2) */
  | { art: 'wahl'; erst?: string; zuege: { zug: string; gewicht: number; hoechstens?: number }[] }
export interface MaschineDef {
  id: string
  name: string
  /** Bildname in public/assets/figuren, falls anders als id */
  bild?: string
  kraft: [number, number]
  groesse: 'klein' | 'mittel' | 'gross'
  start?: { schutz?: number; zustaende?: Record<string, number> }
  zuege: Record<string, ZugDef>
  muster: Muster
  /** Sinkt die Kraft auf den Anteil oder darunter, gilt sofort das neue Muster. */
  phasen?: { bis: number; muster: Muster; tu?: MaschinenBaustein[] }[]
  /** So viel Schaden in einem Zug des Spielers bricht die geladene Handlung ab und beginnt das Muster neu (Mikrowelle). */
  abbruchAb?: number
  /** Beim k.o., wenn der Zustand `z` da ist (Boiler: Druck) */
  beimKo?: { z?: Zustand; schaden?: number; tu?: MaschinenBaustein[] }
  /** Fällt eine andere Maschine, bekommt diese die Bausteine (Doppelschicht) */
  wennAndereFaellt?: MaschinenBaustein[]
  /** Ein bis zwei Sätze für das Antippen, wenn die Maschine eine Besonderheit hat */
  tipp?: string
}
export type Kampfart = 'normal' | 'hart' | 'boss'
export interface GruppeDef {
  id: string
  akt: number
  art: Kampfart
  maschinen: string[]
  /** Startstelle im Muster je Maschine (nur `folge`), damit gleiche Maschinen nicht im Gleichschritt handeln */
  versatz?: number[]
  /** Nur in den ersten drei Kämpfen des Akts */
  leicht?: boolean
  gewicht?: number
  ort?: string
  /** Kraft der Maschinen mal so viel (verstärkte Fassungen) */
  staerke?: number
}

// ---------- Ereignisse am Weg («Spur») ----------
/** Folgen ausserhalb des Kampfs */
export type Folge =
  | { t: 'kraft'; n: number } // negativ: Verlust, kann nicht unter 1 senken
  | { t: 'kraftAnteil'; prozent: number }
  | { t: 'maxKraft'; n: number }
  | { t: 'knochen'; n: number }
  | { t: 'karte'; id: string; plus?: boolean }
  | { t: 'zufallskarte'; selten?: Seltenheit; anzahl: number; plus?: boolean }
  | { t: 'relikt'; id?: string; stufe?: ReliktDef['stufe'] }
  | { t: 'leckerli'; id?: string }
  | { t: 'deck'; tat: 'entfernen' | 'ausbauen' | 'verwandeln' | 'verdoppeln'; anzahl: number }
  | { t: 'ausbauenZufall'; anzahl: number }
  | { t: 'kampf'; gruppe: string }
  | { t: 'chance'; prozent: number; dann: Folge[]; sonst: Folge[] }
export interface Moeglichkeit {
  text: string
  /** Nur wählbar, wenn erfüllt */
  braucht?: { knochen?: number; kraft?: number; leckerliplatz?: boolean }
  folgen: Folge[]
  /** Ein Satz danach */
  danach: string
  /** Ein Satz, wenn `chance` schiefgeht */
  danachSonst?: string
}
export interface SpurDef {
  id: string
  name: string
  text: string
  akte: number[]
  /** Hund oder Maschine auf dem Bild: Name in public/assets/figuren oder karten */
  bild?: string
  wahl: Moeglichkeit[]
}

export interface HeldDef {
  id: HeldId
  name: string
  kraft: number
  deck: string[]
  relikt: string
  /** Ein Satz für die Heldenwahl */
  spruch: string
  mechanik: string
}
export interface PaketDef {
  id: string
  name: string
  /** Gesammelte Punkte im Ganzen, ab denen das Paket offen ist. Die Reihenfolge in PAKETE gilt in jedem Fall. */
  punkte: number
  karten: string[]
  relikte: string[]
}

// ---------- Zustand ----------
export type Ortsart = 'kampf' | 'hart' | 'rast' | 'stand' | 'kiste' | 'spur' | 'boss'
export interface Knoten {
  reihe: number // 1 bis 9, Boss 10
  spalte: number // 0 bis 4
  art: Ortsart
  /** Spalten der Knoten in der nächsten Reihe */
  nach: number[]
}
export interface Weg {
  knoten: Knoten[]
  /** Gruppe des Bosses, von Anfang an sichtbar */
  boss: string
}
export type Phase = 'weg' | 'kampf' | 'lohn' | 'rast' | 'stand' | 'kiste' | 'spur' | 'sieg' | 'niederlage'

export interface Absicht {
  zug: string // id in MaschineDef.zuege
}
export interface Gegner {
  /** Eindeutig je Kampf; Ziel eines Befehls */
  nr: number
  id: string
  kraft: number
  maxKraft: number
  schutz: number
  zustaende: Record<string, number>
  absicht: Absicht
  /** Stelle im Muster und die letzten Handlungen */
  stelle: number
  verlauf: string[]
  phase: number
  schadenImZug: number
  /** `offen`: so viele Handkarten fehlen noch, sie verschwinden nach dem nächsten Ziehen */
  eingesaugt?: { karten: Karte[]; rest: number; offen?: number }
  /** Kraft, die die laufende Karte schon gekostet hat (Tarnung) */
  schadenJeKarte?: number
}
/** Offene Wahl im Kampf. Teil des Zustands, übersteht Speichern und Laden. */
export interface OffeneWahl {
  aus: 'hand' | 'ablage' | 'zug'
  /** Wählbare Kartennummern */
  nrn: number[]
  anzahl: number
  tat: 'abwerfen' | 'verbrauchen' | 'aufDieHand' | 'ausbauen'
  gratis?: boolean
}
/** Was nach einer offenen Wahl noch zu tun ist. */
export interface Auftrag {
  tu: Baustein[]
  plus: boolean
  ziel: number | null
  /** Schwung, der gerade entladen wird */
  schwung: number | null
  stapel: number
  /** Wirkung einer gespielten Karte: Biss, Matt, Markiert, Flink und Zerzaust zählen nur dann. */
  karte?: boolean
  /** Schritte nach der Wirkung der Karte: Haken, Schwung, Ablage */
  abschluss?: { karte: Karte; pirouette: boolean }
}
export interface Kampf {
  art: Kampfart
  gruppe: string
  runde: number
  puste: number
  schwung: number
  schutz: number
  zustaende: Record<string, number>
  hand: Karte[]
  /** Gezogen wird vom Ende der Liste. */
  zug: Karte[]
  ablage: Karte[]
  verbraucht: Karte[]
  /** Von links nach rechts. Ausgefallene bleiben mit Kraft 0 stehen, bis eine gerufene Maschine Platz braucht. */
  gegner: Gegner[]
  wahl: OffeneWahl | null
  rest: Auftrag[]
  gespieltImZug: number
  gespieltImKampf: number
  angriffeImKampf: number
  verbrauchtImKampf: number
  /** Zähler der Haken (`jede`, `nurErste`, `jeZugEinmal`), Schlüssel legt haken.ts fest */
  haken: Record<string, number>
  naechsteNr: number
}

export type LohnPosten =
  | { art: 'knochen'; n: number }
  | { art: 'karte'; wahl: { id: string; plus: boolean }[] }
  | { art: 'relikt'; id: string }
  | { art: 'reliktWahl'; wahl: string[] }
  | { art: 'leckerli'; id: string }
export interface Lohn {
  /** null: genommen oder liegen gelassen */
  posten: (LohnPosten | null)[]
  boss: boolean
}
export type Ware = {
  preis: number
  verkauft: boolean
} & (
  | { art: 'karte'; id: string; plus: boolean }
  | { art: 'relikt'; id: string }
  | { art: 'leckerli'; id: string }
)
export interface Stand {
  waren: Ware[]
  entfernt: boolean
}
/** Offene Wahl aus dem Deck ausserhalb des Kampfs */
export interface DeckWahl {
  tat: 'entfernen' | 'ausbauen' | 'verwandeln' | 'verdoppeln'
  nrn: number[]
  anzahl: number
  /** Mit `weiter` abbrechen (Schlafplatz, Marktstand) */
  abbrechbar: boolean
}
export interface Lauf {
  v: number
  seed: string
  /** Eingegebener Seed: schaltet nichts frei */
  eigenerSeed: boolean
  /** Vergibt die Oberfläche beim Start, damit ein Lauf auch bei zwei Tabs nur einmal zählt. Die Simulation liest sie nie. */
  kennung?: string
  zufall: Record<'weg' | 'kampf' | 'lohn' | 'orte', number>
  held: HeldId
  stufe: number
  /** Freigeschaltete Karten und Relikte aus Paketen */
  frei: string[]
  akt: number
  weg: Weg
  /** 0: noch vor der ersten Reihe */
  reihe: number
  spalte: number
  kraft: number
  maxKraft: number
  knochen: number
  deck: Karte[]
  naechsteNr: number
  relikte: Relikt[]
  leckerli: (string | null)[]
  phase: Phase
  kampf: Kampf | null
  lohn: Lohn | null
  stand: Stand | null
  kiste: { relikt: string | null } | null
  /** `kampf`: Gruppe, gegen die es beim Weitergehen losgeht */
  spur: { id: string; ergebnis: string | null; kampf?: string } | null
  rast: { getan: boolean } | null
  wahl: DeckWahl | null
  /** Zuschlag auf die Chance für seltene Karten in Punkten */
  seltenPlus: number
  /** Chance auf ein Leckerli nach dem nächsten Kampf in Prozent */
  leckerliChance: number
  /** Preis für das nächste Entfernen */
  entfernPreis: number
  gesehen: { gruppen: string[]; spuren: string[]; relikte: string[] }
  zaehler: {
    karten: number
    reihen: number
    harte: number
    bosse: number
    kaempfeImAkt: number
    zuege: number
  }
  /** Wer den Lauf beendet hat: Maschinen-id, AUFGEGEBEN (lauf.ts) oder null */
  ende: string | null
}

export type Befehl =
  | { art: 'spiele'; nr: number; ziel?: number }
  | { art: 'zugEnde' }
  /** Karten der offenen Wahl, im Kampf wie ausserhalb */
  | { art: 'waehle'; nrn: number[] }
  | { art: 'leckerli'; platz: number; ziel?: number }
  | { art: 'leckerliWeg'; platz: number }
  | { art: 'gehe'; reihe: number; spalte: number }
  /** Lohn und Kiste: 'POSTEN' oder 'POSTEN:AUSWAHL' (Stellen ab 0), in der Kiste '0' */
  | { art: 'nimm'; was: string }
  /** Ort verlassen, Rest liegen lassen, abbrechbare Wahl abbrechen */
  | { art: 'weiter' }
  /** Stelle der Ware ab 0 oder 'entfernen' (öffnet die Wahl, bezahlt wird beim Wählen) */
  | { art: 'kaufe'; was: string }
  | { art: 'rast'; tat: 'schlafen' | 'ueben' }
  | { art: 'option'; nr: number }

/** `wer`: 'held' oder die Nummer eines Gegners */
export type Wer = 'held' | number
export type Ereignis =
  | { art: 'kampfBeginn'; gruppe: string }
  | { art: 'zugBeginn'; runde: number }
  | { art: 'zugEnde' }
  | { art: 'gezogen'; karte: Karte }
  | { art: 'handVoll' }
  | { art: 'gemischt' }
  | { art: 'gespielt'; karte: Karte; ziel: number | null }
  | { art: 'abgeworfen'; nr: number }
  | { art: 'verbraucht'; nr: number }
  | { art: 'karteNeu'; karte: Karte; nach: 'hand' | 'ablage' | 'zug' }
  | { art: 'karteZurueck'; karte: Karte }
  | { art: 'puste'; n: number }
  | { art: 'schwung'; n: number; jetzt: number }
  | { art: 'entladen'; schwung: number }
  | { art: 'angriff'; wer: Wer; ziel: Wer; zug?: string }
  | { art: 'schaden'; wer: Wer; kraft: number; schutz: number; quelle: 'angriff' | 'struppig' | 'sonst' }
  | { art: 'schutz'; wer: Wer; n: number }
  | { art: 'schutzWeg'; wer: Wer; n: number }
  | { art: 'heilen'; wer: Wer; n: number }
  /** Kraft im Ganzen, nur Held; sinkt oder steigt die Kraft mit, folgt `schaden` oder `heilen` */
  | { art: 'maxKraft'; n: number; jetzt: number }
  | { art: 'zustand'; wer: Wer; z: Zustand; n: number; jetzt: number }
  | { art: 'abgewehrt'; wer: Wer; z: Zustand }
  | { art: 'ausgeloest'; quelle: 'relikt' | 'zustand'; id: string }
  | { art: 'gegnerZug'; nr: number; zug: string }
  | { art: 'gegnerNeu'; nr: number; id: string }
  | { art: 'gegnerPhase'; nr: number; phase: number }
  | { art: 'abgebrochen'; nr: number }
  | { art: 'geplatzt'; nr: number }
  | { art: 'eingesaugt'; nr: number; karten: number[] }
  | { art: 'besiegt'; nr: number }
  | { art: 'wahlOffen' }
  | { art: 'zugObergrenze' }
  | { art: 'aufgestanden'; kraft: number }
  | { art: 'kampfEnde'; sieg: boolean }
  | { art: 'gegangen'; reihe: number; spalte: number; ort: Ortsart }
  | { art: 'aktBeginn'; akt: number }
  | { art: 'knochen'; n: number }
  | { art: 'erhalten'; was: 'karte' | 'relikt' | 'leckerli'; id: string }
  | { art: 'entfernt'; id: string }
  | { art: 'ausgebaut'; id: string }
  | { art: 'laufEnde'; sieg: boolean }

// ---------- Kartentext ----------
export type TextTeil =
  | { art: 'text'; text: string }
  /** `basis` weicht ab, wenn Biss, Matt, Markiert usw. die Zahl verändern */
  | { art: 'zahl'; wert: number; basis: number }
  /** id in ZUSTAENDE oder BEGRIFFE */
  | { art: 'begriff'; id: string; text: string }
export type Textzeile = TextTeil[]
