// Typische Decks sammeln und einzelne Kämpfe messen. Läuft im Arbeiter von schwierigkeit.mjs.
import { GRUPPEN, PAKETE } from '../src/daten/index.ts'
import { VARIANTEN } from '../src/daten/varianten.ts'
import { spielerin } from '../src/sim/bots/spielerin.ts'
import { suchbot } from '../src/sim/bots/suchbot.ts'
import { leseAttribute } from '../src/sim/begegnung.ts'
import { starteKampf } from '../src/sim/kampf.ts'
import { kopiere } from '../src/sim/kopie.ts'
import { neuerLauf, tu } from '../src/sim/lauf.ts'
import { nachSieg } from '../src/sim/lohn.ts'
import { stroeme } from '../src/sim/zufall.ts'

// Die Tabelle darf nicht von ihrer Vorgängerin abhängen: Beim Sammeln gibt es sie nicht, alle Gruppen kommen vor.
for (const id of Object.keys(VARIANTEN)) delete VARIANTEN[id]

const ALLES = PAKETE.flatMap((p) => [...p.karten, ...p.relikte])
const BOTS = {
  umsichtig: (seed) => spielerin('umsichtig', seed),
  such: (seed) => suchbot('frei', seed),
}

/** Ein Lauf, der nach jedem Kampf volle Kraft hat und nie verliert: So fehlen die schwachen Decks nicht. Jeder zweite
 * mit allen Freischaltungen, beide Bots gleich oft. Gibt den Stand vor jeder der `reihen` in jedem Akt. */
export function sammle({ held, nr, serie, reihen }) {
  const seed = `${serie}-${held}-${nr}`
  let l = neuerLauf({ seed, held, stufe: 0, frei: nr % 4 < 2 ? [] : ALLES })
  const bot = BOTS[nr % 2 ? 'such' : 'umsichtig'](seed)
  const decks = []
  while (l.phase !== 'sieg') {
    const b = bot.waehle(l)
    if (b.art === 'gehe' && reihen.includes(b.reihe))
      decks.push({ held, nr, akt: l.akt, reihe: b.reihe, lauf: { ...l, weg: { knoten: [], boss: '' } } })
    const vorher = l
    l = tu(l, b).lauf
    if (l === vorher) throw new Error(`${seed}: unerlaubt ${JSON.stringify(b)}`)
    if (l.phase === 'niederlage') {
      l = kopiere(vorher)
      nachSieg(l, [])
    }
    if (!l.kampf && l.phase !== 'sieg') l = { ...l, kraft: l.maxKraft }
  }
  return decks
}

/** Verlust an Kraft in Prozent der vollen; eine Niederlage zählt 100. */
function verlust(stand, bot, { gruppe, attribute, mal }, seed) {
  const g = GRUPPEN[gruppe]
  const l0 = { ...kopiere(stand), zufall: stroeme(seed), kraft: stand.maxKraft }
  delete l0.gebiet
  if (g.gebiet) l0.gebiet = g.gebiet
  // Der Zuschlag des Endlos, soweit er Gebiete aus Akt 1 und 2 auf die Höhe von Akt 3 hebt
  GRUPPEN[gruppe] = { ...g, staerke: (g.staerke ?? 1) * mal }
  try {
    let l = l0
    starteKampf(l, gruppe, [], leseAttribute(attribute, g.maschinen.length))
    const spieler = BOTS[bot](seed)
    while (l.phase === 'kampf') {
      const vorher = l
      l = tu(l, spieler.waehle(l)).lauf
      if (l === vorher) throw new Error(`${seed} gegen ${gruppe}: unerlaubt`)
      // Nach einem Boss ist die Kraft wieder voll: Dann zählt der Stand vor dem letzten Befehl.
      if (g.art === 'boss' && !l.kampf) l = { ...l, kraft: vorher.kraft }
    }
    return l.phase === 'niederlage' ? 100 : (100 * (l.maxKraft - l.kraft)) / l.maxKraft
  } finally {
    GRUPPEN[gruppe] = g
  }
}

/** Jeder zweite Lauf aus sammle: beide Bots, mit und ohne Freischaltungen */
const HALBE = [0, 3]

/** auftrag: { gruppe, attribute, akt, reihe, mal, serie, halb, spiele: { umsichtig, such } }, `spiele` je Deck. Gleiche Seeds für
 * alle Fassungen einer Gruppe: So unterscheiden sie sich nur durch ihre Attribute.
 * Jeder Hund zählt gleich viel, weil von jedem gleich viele Decks da sind. */
export function messe(auftrag, decks) {
  const hier = decks.filter(
    (d) => d.akt === auftrag.akt && d.reihe === auftrag.reihe && (!auftrag.halb || HALBE.includes(d.nr % 4)),
  )
  const mittel = (bot) => {
    let summe = 0
    for (const d of hier)
      for (let i = 0; i < auftrag.spiele[bot]; i++)
        summe += verlust(
          d.lauf,
          bot,
          auftrag,
          `${auftrag.serie}-${auftrag.gruppe}-${d.held}-${d.nr}-${d.reihe}-${i}`,
        )
    return summe / (hier.length * auftrag.spiele[bot])
  }
  return Object.fromEntries(Object.keys(BOTS).map((bot) => [bot, auftrag.spiele[bot] ? mittel(bot) : null]))
}
