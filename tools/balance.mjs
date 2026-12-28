// Viele Läufe mit dem Suchbot auswerten: make balance ARGS="--laeufe 500 --stufe 0 --neigung alle --frei nichts"
// Dazu die beiden Spielerinnen ohne Suche als feste Messlatte. Gleiche Argumente, gleiches Ergebnis: Jede Neigung hat
// ihre eigenen, durchnummerierten Seeds (<reihe>-<neigung>-<nummer>), damit alle Läufe voneinander unabhängig sind.
import { HELDEN } from '../src/daten/index.ts'
import { zielwert } from '../src/daten/ziele.ts'
import { parseArgs } from 'node:util'
import { vorratIds, zugabenVon } from './balance-lauf.mjs'
import { HOECHSTENS_ARBEITER, rechne } from './pool.mjs'

const NEIGUNGEN = ['frei', 'wirbel', 'decke', 'ruf']
const SPIELERINNEN = ['einfach', 'umsichtig']
const GRUPPEN = { alle: [...NEIGUNGEN, ...SPIELERINNEN], bot: NEIGUNGEN, spielerinnen: SPIELERINNEN }
const { values: o } = parseArgs({
  options: {
    laeufe: { type: 'string', default: '500' }, // je Neigung
    stufe: { type: 'string', default: '0' },
    held: { type: 'string', default: 'ronja' },
    gebiete: { type: 'string', default: '' }, // offene neue Gebiete mit Komma: wald, bach, pass
    neigung: { type: 'string', default: 'alle' }, // alle, bot, spielerinnen oder eine: frei, wirbel, decke, ruf, einfach, umsichtig
    frei: { type: 'string', default: 'nichts' }, // nichts, alles oder Pakete mit Komma
    reihe: { type: 'string', default: 'A' }, // Seedbereich: abstimmen mit A, Schlussmessung mit einem anderen
    arbeiter: { type: 'string', default: '6' },
    vorrat: { type: 'boolean', default: false }, // freie Kartenwahl aus dem ganzen Vorrat
    zugabe: { type: 'boolean', default: false }, // jede Karte und jedes Relikt einmal von Anfang an dabei
    paare: { type: 'boolean', default: false }, // jedes Kartenpaar gegen das Werk, --laeufe Kämpfe je Paar
    kurz: { type: 'boolean', default: false }, // ohne Karten, Relikte und Gruppen
  },
})
const zahl = (name, von, bis) => {
  const n = Number(o[name])
  if (!Number.isInteger(n) || n < von || n > bis) throw new Error(`--${name}: Zahl von ${von} bis ${bis}`)
  return n
}
const LAEUFE = zahl('laeufe', 1, 100_000)
const STUFE = zahl('stufe', 0, 10)
const ARBEITER = zahl('arbeiter', 1, HOECHSTENS_ARBEITER)
if (!HELDEN[o.held]) throw new Error(`--held: ${Object.keys(HELDEN).join(', ')}`)
const VORRAT_IDS = vorratIds(o.held)
const neigungen = GRUPPEN[o.neigung] ?? [o.neigung]
if (!neigungen.every((n) => GRUPPEN.alle.includes(n)))
  throw new Error(`--neigung: ${[...Object.keys(GRUPPEN), ...GRUPPEN.alle].join(', ')}`)

// ---------- Rechnen ----------
const paare = VORRAT_IDS.flatMap((a, i) => VORRAT_IDS.slice(i + 1).map((b) => [a, b]))
const gebiete = o.gebiete ? o.gebiete.split(',') : []
const grund = { held: o.held, stufe: STUFE, frei: o.frei, gebiete, vorrat: o.vorrat }
const reihe = (mehr, name = '') =>
  Array.from({ length: LAEUFE }, (_, i) => ({ ...grund, seed: `${o.reihe}${name}-${i}`, ...mehr }))
// '' ist der Vergleich ohne Zugabe
const zugaben = ['', ...zugabenVon(o.held)]
const auftraege = o.paare
  ? paare.flatMap((paar) => reihe({ paar }))
  : o.zugabe
    ? zugaben.flatMap((zugabe) => reihe({ zugabe, neigung: 'frei' }))
    : neigungen.flatMap((neigung) => reihe({ neigung }, `-${neigung}`))
// Mit Freischaltungen spielen die Spielerinnen dieselben Seeds auch ohne: Akt 1 darf dadurch nur wenig schwerer werden.
if (STUFE === 0 && o.frei !== 'nichts' && !o.paare && !o.zugabe && !o.vorrat)
  for (const neigung of neigungen.filter((n) => SPIELERINNEN.includes(n)))
    auftraege.push(...reihe({ neigung, frei: 'nichts', vergleich: true }, `-${neigung}`))

// ---------- Auswerten ----------
const anteil = (n, von) => (von === 0 ? '   –  ' : `${((100 * n) / von).toFixed(1).padStart(5)} %`)
const quote = (liste, f) => anteil(liste.filter(f).length, liste.length)
const mittel = (zahlen) => (zahlen.length === 0 ? 0 : zahlen.reduce((a, b) => a + b, 0) / zahlen.length)
const stelle = (zahlen, p) => [...zahlen].sort((a, b) => a - b)[Math.floor(p * (zahlen.length - 1))] ?? 0
/** Halbe Breite des 95-%-Bereichs in Punkten */
const genau = (n, von) => (von === 0 ? 0 : 196 * Math.sqrt(((n / von) * (1 - n / von)) / von)).toFixed(1)
const sieg = (r) => r.sieg
/** Geschätzte Spielzeit in Minuten: 4 s je Karte, 5 s je Zug (Absichten lesen, Animation), 12 s je Ort */
const minuten = (r) => (r.karten * 4 + r.zuege * 5 + r.reihen * 12) / 60
const titel = (t) => console.log(`\n${t}\n${'-'.repeat(t.length)}`)

function uebersicht(name, r) {
  const siege = r.filter(sieg).length
  console.log(
    [
      name.padEnd(9),
      `Akt 1 ${quote(r, (x) => x.akt1)}`,
      `Akt 2 ${quote(r, (x) => x.akt2)}`,
      `Sieg ${anteil(siege, r.length)} ± ${genau(siege, r.length)}`,
      `Karten ${stelle(
        r.map((x) => x.karten),
        0.5,
      )} (Siege ${stelle(
        r.filter(sieg).map((x) => x.karten),
        0.5,
      )})`,
      `Dauer ${stelle(r.map(minuten), 0.5).toFixed(0)} min (Siege ${stelle(r.filter(sieg).map(minuten), 0.5).toFixed(0)})`,
      `Deck ${mittel(r.map((x) => x.deck)).toFixed(1)}`,
      `Punkte ${mittel(r.map((x) => x.punkte)).toFixed(0)}`,
    ].join(' | '),
  )
}

/** Gruppiert, zählt und sortiert nach Häufigkeit */
function haeufigkeit(liste, schluessel) {
  const n = new Map()
  for (const x of liste) n.set(schluessel(x), (n.get(schluessel(x)) ?? 0) + 1)
  return [...n].sort((a, b) => b[1] - a[1])
}

function inhalte(r, feld, angebotFeld) {
  const ids = new Set(r.flatMap((x) => [...Object.keys(x[feld]), ...Object.keys(x[angebotFeld])]))
  const akte = (x, id) => [x[feld][id] ?? []].flat()
  return [...ids]
    .map((id) => {
      const mit = r.filter((x) => akte(x, id).length > 0)
      const frueh = mit.filter((x) => akte(x, id).includes(1))
      const angebot = r.reduce((s, x) => s + (x[angebotFeld][id] ?? 0), 0)
      const genommen = r.reduce((s, x) => s + akte(x, id).length, 0)
      return { id, mit, frueh, angebot, genommen }
    })
    .sort((a, b) => b.mit.filter(sieg).length / b.mit.length - a.mit.filter(sieg).length / a.mit.length)
}
function zeigeInhalte(r, feld, angebotFeld) {
  console.log(
    `${'id'.padEnd(20)} angeboten genommen Wahl    Läufe  Sieg wenn genommen   davon schon in Akt 1`,
  )
  for (const { id, mit, frueh, angebot, genommen } of inhalte(r, feld, angebotFeld))
    console.log(
      `${id.padEnd(20)} ${`${angebot}`.padStart(9)} ${`${genommen}`.padStart(8)} ${anteil(genommen, angebot)} ${`${mit.length}`.padStart(6)}  ${quote(mit, sieg)}             ${quote(frueh, sieg)} (${frueh.length})`,
    )
}

function zeigePaare(r) {
  const alle = paare.map((paar, i) => {
    const k = r.slice(i * LAEUFE, (i + 1) * LAEUFE)
    return {
      paar,
      siege: k.filter(sieg).length,
      kraft: mittel(k.map((x) => x.kraft)),
      zuege: mittel(k.map((x) => x.zuege)),
      hoechstens: Math.max(...k.map((x) => x.hoechstens)),
    }
  })
  const zeige = (x) =>
    console.log(
      `${x.paar.join(' + ').padEnd(36)} Siege ${x.siege}/${LAEUFE}, Kraft ${x.kraft.toFixed(0)}, Runden ${x.zuege.toFixed(1)}, höchstens ${x.hoechstens} Karten je Zug`,
    )
  titel(`Kartenpaare gegen das Werk: Siege im Mittel ${quote(r, sieg)}, die 25 stärksten`)
  alle.sort((a, b) => b.siege - a.siege || b.kraft - a.kraft)
  alle.slice(0, 25).forEach(zeige)
  titel('Meiste Karten in einem Zug')
  alle.sort((a, b) => b.hoechstens - a.hoechstens)
  alle.slice(0, 10).forEach(zeige)
}

/** Der ehrlichste Vergleich: gleiche Seeds, nur diese eine Karte oder dieses eine Relikt mehr */
function zeigeZugaben(r) {
  titel(`Mit einer Karte oder einem Relikt mehr ab Start, je ${LAEUFE} Läufe`)
  const alle = zugaben.map((id, i) => ({ id: id || '(ohne)', k: r.slice(i * LAEUFE, (i + 1) * LAEUFE) }))
  alle.sort((a, b) => b.k.filter(sieg).length - a.k.filter(sieg).length)
  for (const { id, k } of alle)
    console.log(`${id.padEnd(20)} Akt 1 ${quote(k, (x) => x.akt1)}  Sieg ${quote(k, sieg)}`)
}

// ---------- Ziele ----------
/** Ein Anteil mit seiner Unsicherheit liegt ganz im Bereich, sonst steht hier, was fehlt. */
function pruefe(name, r, f, von, bis) {
  const n = r.filter(f).length
  const p = (100 * n) / r.length
  const pm = Number(genau(n, r.length))
  if (p >= von && p <= bis) return p - pm >= von && p + pm <= bis ? [] : [`knapp: ${text()}`]
  return [text()]
  function text() {
    return `${name} ${p.toFixed(1)} % ± ${pm}, Ziel ${von} bis ${bis} %`
  }
}
/** Ab so vielen Läufen sagt eine Karte ohne Sieg oder ohne Niederlage etwas aus. */
const GENUG = 1000
/** So viele Punkte darf Akt 1 mit Freischaltungen für die Spielerinnen schwerer sein als ohne. */
const HOECHSTENS_TIEFER = 10
/** So oft gewinnt die umsichtige Spielerin mindestens, ohne Freischaltungen */
const SIEG_UMSICHTIG = 5
function verstoesse(alle, bot, vergleich) {
  const von = (n) => alle.filter((r) => r.neigung === n)
  const v = []
  // Die Ziele gelten für Ronja in den gewohnten Gebieten.
  if (STUFE === 0 && !o.vorrat && o.held === 'ronja' && gebiete.length === 0) {
    for (const [n, ab, bis] of [
      ['einfach', 55, 100],
      ['umsichtig', 65, 85],
    ]) {
      const mit = von(n)
      const ohne = vergleich.filter((r) => r.neigung === n)
      if (mit.length === 0) continue
      if (ohne.length === 0) v.push(...pruefe(`Akt 1, ${n}`, mit, (r) => r.akt1, ab, bis))
      else {
        const [a, b] = [ohne, mit].map((liste) => (100 * liste.filter((r) => r.akt1).length) / liste.length)
        if (a - b > HOECHSTENS_TIEFER)
          v.push(
            `Akt 1, ${n}: ${(a - b).toFixed(1)} Punkte tiefer als ohne Freischaltungen (${b.toFixed(1)} gegen ${a.toFixed(1)} %), Ziel höchstens ${HOECHSTENS_TIEFER}`,
          )
      }
    }
    if (o.frei === 'nichts' && von('umsichtig').length)
      v.push(...pruefe('Sieg, umsichtig', von('umsichtig'), sieg, SIEG_UMSICHTIG, 100))
    if (neigungen.length >= NEIGUNGEN.length) {
      v.push(...pruefe('Sieg', bot, sieg, 15, 35))
      const siege = ['wirbel', 'decke', 'ruf'].map((n) => von(n).filter(sieg).length)
      const mal = Math.max(...siege) / Math.min(...siege)
      if (mal > 2) v.push(`Spielweisen: Faktor ${mal.toFixed(2)}, Ziel höchstens 2`)
      const median = stelle(
        bot.map((r) => r.karten),
        0.5,
      )
      if (median < 180 || median > 320) v.push(`Karten je Lauf: Median ${median}, Ziel 180 bis 320`)
      const verloren = bot.filter((r) => !r.sieg)
      for (const [g, n] of haeufigkeit(verloren, (r) => r.endeGruppe))
        if (n > 0.45 * verloren.length)
          v.push(`${g} beendet ${anteil(n, verloren.length)} der verlorenen Läufe`)
    }
  }
  if (bot.length < GENUG) v.push(`Karten nicht geprüft: Dafür braucht es ${GENUG} Läufe mit dem Suchbot.`)
  else
    for (const id of VORRAT_IDS) {
      const mit = bot.filter((r) => r.genommen[id])
      const angebot = bot.some((r) => r.angeboten[id])
      const siege = mit.filter(sieg).length
      if (angebot && siege === 0) v.push(`${id}: in keinem Sieg (${mit.length} Läufe)`)
      if (angebot && siege === mit.length) v.push(`${id}: in keiner Niederlage (${mit.length} Läufe)`)
    }
  return v
}

function zeigeLaeufe(gemessen) {
  const jede = gemessen.filter((r) => !r.vergleich)
  const vergleich = gemessen.filter((r) => r.vergleich)
  // Die Spielerinnen zählen nur in der Übersicht, ausser sie werden allein gemessen.
  const vomBot = jede.filter((r) => NEIGUNGEN.includes(r.neigung))
  const alle = vomBot.length > 0 ? vomBot : jede
  console.log(
    `${LAEUFE} Läufe je Neigung, ${o.held}, Stufe ${STUFE}, Freischaltungen: ${o.frei}, Seeds ${o.reihe}-<neigung>-0 bis ${LAEUFE - 1}` +
      (o.vorrat ? ', freie Kartenwahl' : '') +
      (o.gebiete ? `, offen: ${o.gebiete}` : '') +
      `, ${sekunden} s`,
  )
  titel('Übersicht')
  for (const n of neigungen)
    uebersicht(
      n,
      jede.filter((r) => r.neigung === n),
    )
  if (neigungen.length > 1) uebersicht(vomBot.length > 0 ? 'Suchbot' : 'zusammen', alle)

  titel('Verstösse gegen die Ziele (docs/balance.md)')
  const v = verstoesse(jede, vomBot, vergleich)
  console.log(v.length > 0 ? v.join('\n') : 'keine')

  titel('Kraft am Boss, Anteil an der vollen (Median; danach nur, wer ihn schafft)')
  for (const a of [0, 1, 2]) {
    const da = alle.filter((r) => r.kraftVorBoss[a] !== undefined)
    const danach = da.map((r) => r.kraftNachBoss[a]).filter((n) => n > 0)
    const prozent = (zahlen) => anteil(stelle(zahlen, 0.5), 1)
    console.log(
      `Akt ${a + 1}: vorher ${prozent(da.map((r) => r.kraftVorBoss[a]))} (${da.length} Läufe), danach ${prozent(danach)} (${danach.length})`,
    )
  }

  titel('Wer den Lauf beendet (Anteil an allen Niederlagen)')
  const verloren = alle.filter((r) => !r.sieg)
  for (const [s, n] of haeufigkeit(verloren, (r) => `Akt ${r.akt} ${r.ende} in ${r.endeGruppe}`).slice(0, 25))
    console.log(`${anteil(n, verloren.length)}  ${s}`)

  if (!o.kurz) {
    titel('Kampf: Verlust an Kraft und Runden')
    const kaempfe = alle.flatMap((r) => r.kaempfe)
    console.log(`${'Gruppe'.padEnd(24)} Kämpfe  Mittel  Median  90 %  Runden  verloren`)
    for (const [g] of haeufigkeit(kaempfe, (k) => k.gruppe).sort()) {
      const k = kaempfe.filter((x) => x.gruppe === g)
      const v = k.map((x) => x.verlust)
      console.log(
        `${g.padEnd(24)} ${`${k.length}`.padStart(6)} ${mittel(v).toFixed(1).padStart(7)} ${`${stelle(v, 0.5)}`.padStart(7)} ${`${stelle(v, 0.9)}`.padStart(5)} ${mittel(
          k.map((x) => x.runden),
        )
          .toFixed(1)
          .padStart(7)}  ${quote(k, (x) => x.tot)}`,
      )
    }
    titel(
      'Verlust in Prozent der vollen Kraft je Stelle, Niederlage = 100 (Ziel gilt für volle Kraft zu Beginn)',
    )
    console.log('Art     Akt Reihe  Kämpfe  Mittel  Ziel  mit Attributen')
    const stellen = haeufigkeit(kaempfe, (k) => `${k.art.padEnd(8)}${k.akt}   ${`${k.reihe}`.padStart(2)}`)
    for (const [s] of stellen.sort((a, b) => a[0].localeCompare(b[0]))) {
      const k = kaempfe.filter((x) => `${x.art.padEnd(8)}${x.akt}   ${`${x.reihe}`.padStart(2)}` === s)
      const { akt, reihe, art } = k[0]
      console.log(
        `${s}    ${`${k.length}`.padStart(6)}  ${mittel(k.map((x) => x.prozent))
          .toFixed(1)
          .padStart(
            6,
          )}  ${zielwert(akt, reihe, art).toFixed(1).padStart(4)}  ${quote(k, (x) => x.attribute > 0)}`,
      )
    }
    const erster = alle.map((r) => r.kaempfe[0])
    console.log(
      `Allererster Kampf: im Mittel ${mittel(erster.map((k) => k.verlust)).toFixed(1)} Kraft, verloren ${quote(erster, (k) => k.tot)}`,
    )
    titel('Knochen je Akt (im Mittel, nur wer den Akt erreicht)')
    for (const a of [1, 2, 3]) {
      const da = alle.filter((r) => r.akt >= a)
      console.log(`Akt ${a}: ${mittel(da.map((r) => r.knochen[a - 1])).toFixed(0)}`)
    }
    titel('Karten')
    zeigeInhalte(alle, 'genommen', 'angeboten')
    titel('Relikte')
    zeigeInhalte(alle, 'relikte', 'relikteAngeboten')
  }
}

const start = performance.now()
const ergebnis = await rechne('./balance-arbeiter.mjs', auftraege, { arbeiter: ARBEITER, stapel: 10 })
const sekunden = ((performance.now() - start) / 1000).toFixed(0)
if (o.paare) zeigePaare(ergebnis)
else if (o.zugabe) zeigeZugaben(ergebnis)
else zeigeLaeufe(ergebnis)
