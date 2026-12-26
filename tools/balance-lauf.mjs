// Ein Lauf mit dem Suchbot oder einer der Spielerinnen und was davon in die Auswertung kommt. Läuft im Arbeiter von balance.mjs.
import { KARTEN, PAKETE, RELIKTE } from '../src/daten/index.ts'
import { spieleZuEnde } from '../src/sim/bots/spiele.ts'
import { spielerin } from '../src/sim/bots/spielerin.ts'
import { suchbot } from '../src/sim/bots/suchbot.ts'
import { starteKampf } from '../src/sim/kampf.ts'
import { neuerLauf } from '../src/sim/lauf.ts'
import { erhalteRelikt } from '../src/sim/orte.ts'
import { punkte } from '../src/sim/punkte.ts'

const inhalt = (p) => [...p.karten, ...p.relikte]
const ALLES = PAKETE.flatMap(inhalt)
/** 'nichts', 'alles' oder Namen von Paketen, Karten und Relikten mit Komma */
function freigeschaltet(frei) {
  if (frei === 'nichts') return []
  if (frei === 'alles') return ALLES
  return frei.split(',').flatMap((id) => {
    const p = PAKETE.find((x) => x.id === id)
    if (!p && !ALLES.includes(id)) throw new Error(`--frei: «${id}» ist kein Paket und in keinem`)
    return p ? inhalt(p) : [id]
  })
}
const VORRAT = Object.values(KARTEN)
  .filter((k) => k.selten !== 'start' && ['ronja', 'neutral'].includes(k.held))
  .map((k) => ({ id: k.id, plus: false }))

/** Freie Kartenwahl: Jeder Kartenlohn bietet den ganzen Vorrat an. So zeigt sich, welches Deck alles schlägt. */
function mitVorrat(bot) {
  return {
    waehle(l) {
      if (l.phase === 'lohn' && !l.wahl)
        for (const p of l.lohn.posten) if (p?.art === 'karte' && p.wahl.length <= 3) p.wahl = VORRAT
      return bot.waehle(l)
    },
  }
}

/** auftrag: { seed, neigung, stufe, frei, vorrat, zugabe? }
 * zugabe: Karte oder Relikt, das von Anfang an dabei ist. */
export function messe(auftrag) {
  const { seed, neigung, stufe } = auftrag
  const frei = freigeschaltet(auftrag.frei)
  const start = neuerLauf({ seed, held: 'ronja', stufe, frei })
  if (auftrag.zugabe in RELIKTE) erhalteRelikt(start, auftrag.zugabe, [])
  else if (auftrag.zugabe) start.deck.push({ nr: start.naechsteNr++, id: auftrag.zugabe, plus: false })
  const m = {
    neigung,
    vergleich: auftrag.vergleich,
    zugabe: auftrag.zugabe,
    angeboten: {},
    genommen: {},
    relikteAngeboten: {},
    relikte: {},
    kaempfe: [],
    knochen: [0, 0, 0],
    kraftVorBoss: [],
  }
  const zaehle = (wo, id) => (wo[id] = (wo[id] ?? 0) + 1)
  let kampf = null
  const spieler = ['einfach', 'umsichtig'].includes(neigung)
    ? spielerin(neigung, seed)
    : suchbot(neigung, seed)
  const bot = auftrag.vorrat ? mitVorrat(spieler) : spieler
  const { lauf, befehle } = spieleZuEnde(start, bot, {
    sieh(vorher, b, nachher, ereignisse) {
      if (!vorher.kampf && nachher.kampf) kampf = { kraft: vorher.kraft, gruppe: nachher.kampf.gruppe }
      if (
        vorher.kampf &&
        nachher.kampf !== vorher.kampf &&
        (!nachher.kampf || nachher.phase === 'niederlage')
      ) {
        // Nach einem Boss ist die Kraft wieder voll: Dann zählt der Stand vor dem letzten Befehl.
        const boss = vorher.kampf.art === 'boss'
        m.kaempfe.push({
          gruppe: kampf.gruppe,
          verlust: kampf.kraft - (boss && nachher.phase !== 'niederlage' ? vorher.kraft : nachher.kraft),
          runden: vorher.kampf.runde,
          tot: nachher.phase === 'niederlage',
        })
        if (boss) m.kraftVorBoss.push(kampf.kraft)
      }
      if (nachher.lohn && !vorher.lohn)
        for (const p of nachher.lohn.posten) {
          if (p?.art === 'karte' && !auftrag.vorrat) for (const k of p.wahl) zaehle(m.angeboten, k.id)
          if (p?.art === 'relikt') zaehle(m.relikteAngeboten, p.id)
          if (p?.art === 'reliktWahl') for (const id of p.wahl) zaehle(m.relikteAngeboten, id)
        }
      if (nachher.kiste?.relikt && !vorher.kiste) zaehle(m.relikteAngeboten, nachher.kiste.relikt)
      if (nachher.stand && !vorher.stand)
        for (const w of nachher.stand.waren) {
          if (w.art === 'karte') zaehle(m.angeboten, w.id)
          if (w.art === 'relikt') zaehle(m.relikteAngeboten, w.id)
        }
      for (const e of ereignisse) {
        if (e.art === 'erhalten' && e.was === 'karte') (m.genommen[e.id] ??= []).push(vorher.akt)
        if (e.art === 'erhalten' && e.was === 'relikt') m.relikte[e.id] = vorher.akt
        if (e.art === 'knochen' && e.n > 0) m.knochen[vorher.akt - 1] += e.n
      }
    },
  })
  return {
    ...m,
    sieg: lauf.phase === 'sieg',
    akt: lauf.akt,
    akt1: lauf.zaehler.bosse >= 1,
    akt2: lauf.zaehler.bosse >= 2,
    ende: lauf.ende,
    endeGruppe: lauf.kampf?.gruppe ?? null,
    karten: lauf.zaehler.karten,
    zuege: lauf.zaehler.zuege,
    reihen: lauf.zaehler.reihen,
    deck: lauf.deck.length,
    punkte: punkte(lauf),
    befehle,
  }
}

/** Ein Kampf gegen das Werk mit kleinem Deck aus je drei ausgebauten Exemplaren zweier Karten: sucht, was zusammen zu gut ist.
 * auftrag: { seed, paar: [id, id] } */
export function messePaar({ seed, paar }) {
  const l = neuerLauf({ seed, held: 'ronja', stufe: 0, frei: ALLES })
  const ids = ['schnapper', 'schnapper', 'ducken', 'ducken', 'pirouette', 'anlauf']
  for (const id of paar) ids.push(id, id, id)
  l.deck = ids.map((id, i) => ({ nr: i + 1, id, plus: i >= 6 }))
  l.naechsteNr = ids.length + 1
  l.akt = 3
  l.relikte.push({ id: 'batterie', stand: 0 })
  starteKampf(l, 'bossWerk', [])
  let hoechstens = 0
  const { lauf } = spieleZuEnde(l, suchbot('frei', ''), {
    sieh(vorher) {
      hoechstens = Math.max(hoechstens, vorher.kampf?.gespieltImZug ?? 0)
    },
  })
  return { paar, sieg: lauf.phase === 'sieg', kraft: lauf.kraft, zuege: lauf.zaehler.zuege, hoechstens }
}
export const VORRAT_IDS = VORRAT.map((k) => k.id)
export const ZUGABEN = [
  ...VORRAT_IDS,
  ...Object.values(RELIKTE)
    .filter((r) => r.stufe !== 'start')
    .map((r) => r.id),
]
