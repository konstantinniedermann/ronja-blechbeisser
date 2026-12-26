// Bausteine in Worten: aus Nomen («5 Schutz») und Taten («ziehe 1 Karte») werden Sätze.
import { HAND_HOECHSTENS, hatZustand, regel, wuchtJetzt } from '../../sim/rechnen.ts'
import type { Baustein, Zahl, Zustand, ZustandDef } from '../../sim/typen.ts'
import { karte as karteDef, zustand } from '../index.ts'
import { zustandssaetze } from './haken.ts'
import { bedingungstext, jeZaehler, zaehlt } from './zaehler.ts'
import {
  faktorWert,
  fest,
  grundzahl,
  gross,
  jeEinheit,
  karten,
  marke,
  mehrzahl,
  reihe,
  schadenWert,
  schutzWert,
  stueck,
  type Umfeld,
  type Wert,
  zahl,
  zahlwort,
} from './zahlen.ts'

interface Teil {
  /** nomen: «5 Schutz»; tat: «ziehe 1 Karte»; satz: steht für sich auf einer eigenen Zeile */
  art: 'nomen' | 'tat' | 'satz'
  text: string
  /** Wen es trifft; gilt bei mehreren gleichen nur einmal am Schluss */
  wen?: string
  /** Steht hinter `wen`: «1 Matt an alle je 10 Schutz» */
  je?: string
  /** Summe im Kampf */
  jetzt?: string
  /** Bindewort zum folgenden Nomen, sonst «dazu» */
  bindewort?: string
  /** Wer einen Zustand bekommt: «Du bekommst» oder «Alle Maschinen:» */
  fuer?: string
  /** Kein Zustand, aber für dich: Schutz, Puste, Schwung, eine Karte */
  du?: boolean
  /** Beginnt und beendet die Aufzählung der Taten: «Ziehe 2 Karten. Vergrabe 1 Karte.» */
  allein?: boolean
}
const nomen = (text: string, wen = '', jetzt = ''): Teil => ({ art: 'nomen', text, wen, jetzt })
const deins = (text: string, jetzt = ''): Teil => ({ ...nomen(text, '', jetzt), du: true })
const tat = (text: string, bindewort = 'dazu'): Teil => ({ art: 'tat', text, bindewort })
const eigeneTat = (text: string): Teil => ({ art: 'tat', text, allein: true })
const satz = (text: string): Teil => ({ art: 'satz', text })

const DU = 'Du bekommst'

const jetzt = (u: Umfeld, w: Wert) => (u.l ? ` (jetzt ${marke(w)})` : '')
/** Solange kein Ziel feststeht, lässt sich nicht sagen, was dort liegt. */
const summeBekannt = (u: Umfeld, z: Zahl) => z.je !== 'amZiel' || u.ziel !== undefined
/** «5 Schaden, dazu 1 je 5 Schutz» */
const mitGrundwert = (u: Umfeld, z: Zahl, was: string, wen: string, summe: Wert | null): Teil =>
  satz(
    `${marke(grundzahl(u, z))} ${was}${wen}, dazu ${marke(jeEinheit(u, z))} ${jeZaehler(z)}${summe && summeBekannt(u, z) ? jetzt(u, summe) : ''}.`,
  )
const hatGrundwert = (u: Umfeld, z: Zahl) => grundzahl(u, z).wert !== 0

function schadenTeil(b: Extract<Baustein, { t: 'schaden' }>, u: Umfeld): Teil {
  const { ziel } = b
  if (ziel === 'selbst') return tat(`du nimmst ${marke(zahl(u, b.wert))} Schaden`)
  const mehrere = b.mal !== undefined
  const wen =
    ziel === 'alle'
      ? ' an alle'
      : ziel === 'zufall'
        ? mehrere
          ? ' an zufällige Gegner'
          : ' an einen zufälligen Gegner'
        : u.angreifer
          ? ' an den Angreifer'
          : ''
  if (zaehlt(b.wert)) {
    const summe = schadenWert(u, zahl(u, b.wert), !mehrere)
    const deinHalber = b.wert.je === 'schutz' && b.wert.teiler === 2 && (b.wert.mal ?? 1) === 1
    if (deinHalber && hatGrundwert(u, b.wert))
      return nomen(
        `${marke(grundzahl(u, b.wert))} Schaden und dazu dein halber Schutz`,
        `,${wen}`,
        jetzt(u, summe),
      )
    if (hatGrundwert(u, b.wert)) return mitGrundwert(u, b.wert, 'Schaden', wen, summe)
    return nomen(
      `${marke(jeEinheit(u, b.wert))} Schaden ${jeZaehler(b.wert)}`,
      wen,
      summeBekannt(u, b.wert) ? jetzt(u, summe) : '',
    )
  }
  const grund = zahl(u, b.wert)
  const w = schadenWert(u, grund, !mehrere)
  if (!b.mal) return nomen(`${marke(w)} Schaden`, wen)
  const mal = zahl(u, b.mal)
  if (!zaehlt(b.mal)) return nomen(`${marke(mal)}× ${marke(w)} Schaden`, wen)
  const einheit = jeEinheit(u, b.mal)
  const oft = einheit.wert === 1 ? '' : `${marke(einheit)}× `
  // Nur der erste Treffer trägt den Zuschlag für den ersten Angriff.
  const summe = mal.wert > 0 ? schadenWert(u, grund, true).wert + (mal.wert - 1) * w.wert : 0
  return nomen(
    `${jeZaehler(b.mal)} ${oft}${marke(w)} Schaden`,
    wen,
    jetzt(u, { wert: summe, basis: mal.wert * w.basis }),
  )
}

/** Zustände wie Vorrat: ein Haken zu Zugbeginn, dann verschwinden sie. Gibt «1 Puste» zurück. */
export function naechsterZug(z: Zustand, u: Umfeld): string | null {
  const d = zustand(z)
  const b = d.haken?.[0]?.tu[0]
  if (d.abbau !== 'ganzZugBeginn' || d.erklaerung || !b) return null
  if (b.t === 'puste') return `${marke(zahl(u, b.wert))} Puste`
  if (b.t === 'ziehen') return karten(zahl(u, b.wert))
  return null
}

function waehlenTeil(b: Extract<Baustein, { t: 'waehlen' }>, u: Umfeld, nachZiehen: boolean): Teil {
  const n = zahl(u, b.anzahl)
  const woher = b.aus === 'hand' ? '' : b.aus === 'ablage' ? ' aus der Ablage' : ' aus dem Nachziehstapel'
  switch (b.tat) {
    case 'abwerfen':
      return tat(nachZiehen ? `wirf ${marke(n)} ab` : `wirf ${karten(n)}${woher} ab`)
    case 'verbrauchen':
      return tat(`verbrauche ${karten(n)}${woher || ' von der Hand'}`)
    case 'ausbauen':
      return tat(`baue ${karten(n)}${woher || ' auf der Hand'} für diesen Kampf aus`)
    case 'aufDieHand': {
      const gratis = b.gratis ? `. ${mehrzahl(n.wert, 'Sie kostet', 'Sie kosten')} 0` : ''
      return tat(`nimm ${karten(n)}${woher} auf die Hand${gratis}`)
    }
    case 'vergraben':
      if (b.aus === 'hand' && n.wert >= HAND_HOECHSTENS) return eigeneTat('vergrabe alle Handkarten')
      return eigeneTat(`vergrabe ${karten(n)}${woher}`)
  }
}

function zustandTeil(b: Extract<Baustein, { t: 'zustand' }>, d: ZustandDef, w: Wert, u: Umfeld): Teil {
  if (b.ziel === 'selbst' && d.art === 'schlecht')
    return tat(`du bekommst ${marke(faktorWert(u, w))} ${d.name}`)
  // Gutes für alle bekommen nur die Maschinen: Das soll niemand auf sich beziehen.
  const alle = d.art === 'gut' ? ' an alle Maschinen' : ' an alle'
  const wen = {
    alle,
    zufall: ' an einen zufälligen Gegner',
    eins: u.angreifer ? ' an den Angreifer' : '',
    selbst: '',
  }[b.ziel]
  const fuer = {
    alle: 'Alle Maschinen:',
    zufall: 'Eine zufällige Maschine:',
    eins: u.angreifer ? 'Angreifer:' : 'Ziel:',
    selbst: DU,
  }[b.ziel]
  if (!zaehlt(b.wert)) return { ...nomen(`${marke(faktorWert(u, w))} ${d.name}`, wen), fuer }
  if (hatGrundwert(u, b.wert)) return mitGrundwert(u, b.wert, d.name, wen, null)
  return { ...nomen(`${marke(jeEinheit(u, b.wert))} ${d.name}`, wen), fuer, je: ` ${jeZaehler(b.wert)}` }
}

/** `ersterTreffer`: Hat die Karte schon zugeschlagen, ist der Zuschlag für den ersten Angriff verbraucht. */
function kurzschlussTeil(
  b: Extract<Baustein, { t: 'kurzschluss' }>,
  u: Umfeld,
  ersterTreffer: boolean,
): Teil {
  const grund = zahl(u, b.wert)
  const w = { wert: grund.wert + (u.l ? regel(u.l, 'kurzschlussPlus') : 0), basis: grund.basis }
  const nass = u.ziel && hatZustand(u.ziel, 'nass') ? (u.ziel.zustaende.nass ?? 0) : 0
  const summe =
    b.ziel === 'eins' && u.ziel
      ? jetzt(u, {
          ...(nass ? schadenWert(u, fest(nass * w.wert), ersterTreffer) : fest(0)),
          basis: nass * w.basis,
        })
      : ''
  const rest = b.rest === 'haelfte' ? ' Die Hälfte des Nass bleibt.' : ''
  return satz(
    `Kurzschluss${b.ziel === 'alle' ? ' an allen' : ''}: ${marke(w)} Schaden je Nass${summe}.${rest}`,
  )
}

function holenTeil(b: Extract<Baustein, { t: 'holen' }>, u: Umfeld): Teil {
  if (b.bleiben) return satz('Alle Rückwege wirken. Die Bälle bleiben liegen.')
  if (!b.anzahl) return eigeneTat('hole alle Bälle zurück')
  return eigeneTat(`hole ${zahlwort(zahl(u, b.anzahl), 'Ball', 'Bälle')} zurück`)
}

function schwelleTeil(b: Extract<Baustein, { t: 'schwelle' }>, u: Umfeld): Teil {
  const w = zahl(u, b.wert)
  const um = `um ${marke({ wert: Math.abs(w.wert), basis: Math.abs(w.basis) })}`
  if (b.ziel === 'eins') return satz(`Schwelle am Ziel ${w.wert < 0 ? 'sinkt' : 'steigt'} ${um}.`)
  return satz(`Alle Schwellen ${w.wert < 0 ? 'sinken' : 'steigen'} ${um}.`)
}

function hallenTeil(b: Extract<Baustein, { t: 'hallen' }>, u: Umfeld): Teil {
  const oft = b.mal === 2 ? ' zweimal' : b.mal && b.mal > 2 ? ` ${b.mal}-mal` : ''
  if (!b.anzahl) return satz(`Alle Echos wirken sofort${oft}.`)
  const n = zahl(u, b.anzahl)
  return satz(`${zahlwort(n, 'Echo', 'Echos')} ${mehrzahl(n.wert, 'wirkt', 'wirken')} sofort${oft}.`)
}

function teil(b: Baustein, u: Umfeld, vorher: readonly Baustein[]): Teil[] {
  const davor = vorher.at(-1)
  switch (b.t) {
    case 'schaden':
      return [schadenTeil(b, u)]
    case 'selbstschaden': {
      const w = marke(zahl(u, b.wert))
      return [tat(b.durchSchutz ? `du verlierst ${w} Kraft` : `du nimmst ${w} Schaden`)]
    }
    case 'schutz': {
      const w = zahl(u, b.wert)
      if (!zaehlt(b.wert)) return [deins(`${marke(schutzWert(u, w))} Schutz`)]
      if (hatGrundwert(u, b.wert)) return [mitGrundwert(u, b.wert, 'Schutz', '', schutzWert(u, w))]
      return [
        deins(
          `${marke(jeEinheit(u, b.wert))} Schutz ${jeZaehler(b.wert)}`,
          summeBekannt(u, b.wert) ? jetzt(u, schutzWert(u, w)) : '',
        ),
      ]
    }
    case 'schutzWeg':
      return [tat(b.ziel === 'alle' ? 'reiss allen den Schutz weg' : 'reiss dem Ziel den Schutz weg', 'dann')]
    case 'zustand': {
      const w = zahl(u, b.wert)
      const d = zustand(b.z)
      if (d.erklaerung) return [zustandTeil(b, d, w, u)]
      const spaeter = naechsterZug(b.z, { ...u, stapel: w })
      return spaeter ? [satz(`Im nächsten Zug ${spaeter} mehr.`)] : zustandssaetze(b.z, w).map(satz)
    }
    case 'ziehen': {
      if (!zaehlt(b.wert)) return [tat(`ziehe ${karten(zahl(u, b.wert))}`)]
      const fix = grundzahl(u, b.wert)
      const dazu = fix.wert ? ` und ${marke(fix)} mehr` : ''
      return [
        tat(`ziehe ${karten(jeEinheit(u, b.wert))} ${jeZaehler(b.wert)}${dazu}${jetzt(u, zahl(u, b.wert))}`),
      ]
    }
    case 'puste': {
      const w = zahl(u, b.wert)
      if (zaehlt(b.wert)) {
        if (hatGrundwert(u, b.wert)) return [mitGrundwert(u, b.wert, 'Puste', '', null)]
        return [deins(`${marke(jeEinheit(u, b.wert))} Puste ${jeZaehler(b.wert)}`)]
      }
      if (w.wert >= 0) return [deins(`${marke(w)} Puste`)]
      return [deins(`${marke({ wert: -w.wert, basis: -w.basis })} Puste weniger`)]
    }
    case 'heilen':
      if (zaehlt(b.wert) && !hatGrundwert(u, b.wert))
        return [tat(`heile ${marke(jeEinheit(u, b.wert))} Kraft ${jeZaehler(b.wert)}`)]
      return [tat(`heile ${marke(faktorWert(u, zahl(u, b.wert)))} Kraft`)]
    case 'schwung':
      return [deins(`${marke(zahl(u, b.wert))} Schwung`)]
    case 'entladen':
      return [satz(`Entladen: ${zeilen(b.tu, u).join(' ')}`)]
    case 'rempeln': {
      const wucht = u.l ? wuchtJetzt(u.l).wucht : 0
      const drin: Umfeld = { ...u, kampf: { schwung: null, stapel: 0, ...u.kampf, wucht } }
      return [satz(`Rempeln: ${zeilen(b.tu, drin).join(' ')}`)]
    }
    case 'holen':
      return [holenTeil(b, u)]
    case 'kurzschluss':
      return [kurzschlussTeil(b, u, !vorher.some((v) => v.t === 'schaden' && v.ziel !== 'selbst'))]
    case 'schwelle':
      return [schwelleTeil(b, u)]
    case 'hallen':
      return [hallenTeil(b, u)]
    case 'ausbuddeln':
      return [eigeneTat(b.anzahl ? `buddle ${karten(zahl(u, b.anzahl))} aus` : 'buddle alle Karten aus')]
    case 'karte': {
      const wohin = { hand: 'auf die Hand', ablage: 'in die Ablage', zug: 'in den Nachziehstapel' }[b.nach]
      const n = zahl(u, b.anzahl)
      return [deins(`${stueck(n, karteDef(b.id))} ${wohin}`)]
    }
    case 'waehlen':
      return [waehlenTeil(b, u, davor?.t === 'ziehen')]
    case 'wenn':
      return [satz(wennSatz(b, u))]
    case 'eigen':
      throw new Error(`Eigene Wirkung «${b.id}» hat keinen Text`)
  }
}

function wennSatz(b: Extract<Baustein, { t: 'wenn' }>, u: Umfeld): string {
  const [ja, nein] = [b.dann[0], b.sonst?.[0]]
  // «7 Schutz, in Fahrt 10.»
  if (
    b.bed.art === 'inFahrt' &&
    ja?.t === 'schutz' &&
    nein?.t === 'schutz' &&
    b.dann.length + (b.sonst?.length ?? 0) === 2
  ) {
    const w = (z: Zahl) => marke(schutzWert(u, zahl(u, z)))
    return `${w(nein.wert)} Schutz, in Fahrt ${w(ja.wert)}.`
  }
  // Ein Fundstück ist sicher eines: Der andere Zweig stünde mit falsch verstärkten Zahlen da.
  const entschieden = b.bed.art === 'fundstueck' && u.faktor !== undefined && !u.echo
  const sonst = b.sonst && !entschieden ? ` Sonst: ${zeilen(b.sonst, u).join(' ')}` : ''
  return `${bedingungstext(b.bed)}: ${zeilen(b.dann, u).join(' ')}${sonst}`
}

/** Fügt Nomen und Taten zu Sätzen: «5 Schaden und 5 Schutz.», «Ziehe 2 Karten, wirf 1 ab.», «…, dazu 1 Schwung.» */
function fuegeZusammen(teile: Teil[]): string {
  const saetze: string[] = []
  for (let i = 0; i < teile.length;) {
    const lauf = (art: Teil['art']) => {
      const von = i
      while (teile[i]?.art === art) i++
      return teile.slice(von, i)
    }
    const taten = lauf('tat')
    const grenze = taten.findIndex((t, n) => n > 0 && (t.allein || taten[n - 1]?.allein))
    if (grenze > 0) {
      i -= taten.length - grenze
      taten.length = grenze
    }
    const dinge = lauf('nomen')
    const wen = dinge[0]?.wen ?? ''
    const alleGleich = dinge.every((d) => (d.wen ?? '') === wen && !d.je) || dinge.length === 1
    const liste =
      reihe(dinge.map((d) => d.text + (alleGleich ? '' : (d.wen ?? '') + (d.je ?? '')))) +
      (alleGleich ? wen + (dinge[0]?.je ?? '') : '') +
      dinge.map((d) => d.jetzt ?? '').join('')
    const getan = taten.map((t) => t.text).join(', ')
    const bindewort = taten.at(-1)?.bindewort ?? 'dazu'
    saetze.push(gross(getan && liste ? `${getan}, ${bindewort} ${liste}` : getan || liste) + '.')
  }
  return saetze.join(' ')
}

/** Trifft es dich und eine Maschine und ist ein Zustand dabei, hat jeder seinen Satz: «7 Schutz.» «Ziel: 1 Markiert.»,
 * «9 Schaden.» «Du bekommst 2 Struppig.» Im Rückweg ist nur Platz für «Du: 1 Biss.» Nur Schaden und Schutz bleiben zusammen: Da ist klar, wer was bekommt. */
function jedemSeinen(teile: Teil[], u: Umfeld): string[] {
  const dinge = teile.filter((t) => t.art === 'nomen')
  const beide = dinge.some(fuerDich) && dinge.some((t) => !fuerDich(t))
  if (!beide || !dinge.some((t) => t.fuer)) return [fuegeZusammen(teile)]
  const gruppen: Teil[][] = []
  for (const t of teile) {
    const letzte = gruppen.at(-1)
    if (letzte && gehoertDazu(letzte, t)) letzte.push(t)
    else gruppen.push([t])
  }
  return gruppen.map((g) => {
    const fuer = g.every((t) => t.fuer) ? g[0]?.fuer : undefined
    return fuer
      ? `${fuer === DU && u.rueckweg ? 'Du:' : fuer} ${reihe(g.map((t) => t.text + (t.je ?? '')))}.`
      : fuegeZusammen(g)
  })
}
const fuerDich = (t: Teil) => t.fuer === DU || t.du === true
function gehoertDazu(gruppe: Teil[], t: Teil): boolean {
  const letzter = gruppe.at(-1)!
  // «Ziehe 1 Karte, dazu 4 Schutz.»
  if (letzter.art === 'tat') return t.art === 'tat' || !t.fuer
  if (t.art === 'tat' || fuerDich(letzter) !== fuerDich(t)) return false
  // Neben Schaden ist klar, wen der Zustand trifft: «5 Schaden und 2 Nass.»
  return letzter.fuer === t.fuer || (!fuerDich(t) && gruppe.some((g) => !g.fuer))
}

/** Derselbe Zustand erst an alle Maschinen, dann an den Helden: «2 Markiert an alle, auch an dich» */
const auchAnDich = (b: Baustein | undefined, dann: Baustein | undefined): boolean =>
  b?.t === 'zustand' &&
  dann?.t === 'zustand' &&
  b.ziel === 'alle' &&
  dann.ziel === 'selbst' &&
  b.z === dann.z &&
  JSON.stringify(b.wert) === JSON.stringify(dann.wert)

export function zeilen(tu: readonly Baustein[], u: Umfeld): string[] {
  const alle = tu.flatMap((b, i) => {
    if (auchAnDich(tu[i - 1], b)) return []
    const teile = teil(b, u, tu.slice(0, i))
    return auchAnDich(b, tu[i + 1])
      ? teile.map((t) => ({ ...t, wen: ' an alle, auch an dich', fuer: '' }))
      : teile
  })
  const fertig: string[] = []
  for (let i = 0; i < alle.length;) {
    const t = alle[i]
    if (t?.art === 'satz') {
      fertig.push(t.text)
      i++
      continue
    }
    const von = i
    while (i < alle.length && alle[i]?.art !== 'satz') i++
    fertig.push(...jedemSeinen(alle.slice(von, i), u))
  }
  return fertig
}
