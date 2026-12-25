// Wo alles steht: aus Breite, Höhe und sicheren Rändern gerechnet, damit die Lesekarte nie Absichten verdeckt.
export interface Raum {
  b: number
  h: number
  /** Sichere Ränder */
  oben: number
  unten: number
}
export interface Masse extends Raum {
  /** Unterkante von Kopfzeile und Relikten */
  kopf: number
  /** Breite und Höhe einer Handkarte */
  kb: number
  kh: number
  /** Oberkante der Handkarten in Ruhe. Darüber heisst Ziehen, darunter bricht ab. */
  hand: number
  /** Zeile mit Puste, Ronjas Balken und «Zug beenden» */
  zeile: number
  /** Breite der Knöpfe links und rechts in der Zeile */
  seite: number
  lese: { x: number; y: number; b: number; h: number }
  /** Tiefste Unterkante der Tafeln über den Maschinen */
  tafelBis: number
  /** Standlinien */
  boden: number
  heldBoden: number
  /** Bildschirmpixel je Bildpunkt der Maschinen und von Ronja */
  skala: number
  heldSkala: number
}

export const ZEILE_H = 52
export const STAPEL_H = 44
export const TAFEL_H = 62
const KOPF_H = 88
const LUFT = 10

export function messe({ b, h, oben, unten }: Raum): Masse {
  const kopf = oben + KOPF_H
  const fuss = h - unten
  const kh = Math.round(Math.max(112, Math.min(h * 0.285 - STAPEL_H - LUFT, 178, b * 0.32)))
  // Die äusseren Karten hängen etwas tiefer und sollen die Stapel nicht berühren.
  const hand = fuss - STAPEL_H - kh - 6
  const zeile = hand - LUFT - ZEILE_H
  const leseB = Math.round(Math.max(220, Math.min(264, b * 0.62)))
  const oberstes = kopf + TAFEL_H
  // Wenn Platz ist, bleibt Ronjas Zeile frei; sonst reicht die Lesekarte bis an die Handkarten.
  const frei = zeile - 6 - oberstes
  const bis = frei >= 300 ? zeile - 6 : hand - 6
  const leseH = Math.max(240, Math.min(frei >= 300 ? 336 : 304, bis - oberstes))
  const lese = { x: Math.round((b - leseB) / 2), y: bis - leseH, b: leseB, h: leseH }
  const mass = Math.min(1.12, Math.max(0.62, Math.min(h / 844, b / 372)))
  return {
    b,
    h,
    oben,
    unten,
    kopf,
    kb: Math.round(kh / 1.4),
    kh,
    hand,
    zeile,
    seite: Math.min(84, Math.floor((b - leseB) / 2) - 6),
    lese,
    tafelBis: lese.y - 2,
    boden: h * 0.462,
    heldBoden: Math.min(h * 0.612, zeile - 4),
    skala: 0.45 * mass,
    heldSkala: 0.38 * mass,
  }
}
