// Misst, wie schwer jede Gruppe mit und ohne Attribute ist, und schreibt src/daten/varianten.ts: make schwierigkeit
// Der Wert ist der mittlere Verlust in Prozent der vollen Kraft, eine Niederlage zählt 100, je zur Hälfte von der
// umsichtigen Spielerin und vom Suchbot, alle Hunde gleich viel. Gleiche Argumente, gleiche Datei.
// Neu laufen lassen, sobald sich Karten, Relikte, Maschinen, Gruppen, Attribute oder die Bots ändern.
import { readFileSync, writeFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { format, resolveConfig } from 'prettier'
import { ATTRIBUTE, GEBIETE, GRUPPEN, HELDEN } from '../src/daten/index.ts'
import { VARIANTEN } from '../src/daten/varianten.ts'
import { imBand, zielwert, zwischen } from '../src/daten/ziele.ts'
import { passtAttribut } from '../src/sim/attribute.ts'
import { waehleBegegnung, fassungen, zielHier } from '../src/sim/begegnung.ts'
import { neuerLauf } from '../src/sim/lauf.ts'
import { ENDLOS_GRUND } from '../src/sim/rechnen.ts'
import { baueWeg } from '../src/sim/weg.ts'
import { stroeme, waehleAus, wuerfel } from '../src/sim/zufall.ts'
import { HOECHSTENS_ARBEITER, rechne } from './pool.mjs'

const { values: o } = parseArgs({
  options: {
    serie: { type: 'string', default: 'A' }, // Seeds der Decks, Kämpfe und Fassungen
    decks: { type: 'string', default: '4' }, // je Hund und Messstelle
    arbeiter: { type: 'string', default: '6' },
    ohne: { type: 'boolean', default: false }, // nur die Gruppen ohne Attribute messen und zeigen
    pruefe: { type: 'boolean', default: false }, // die Tabelle mit anderen Seeds nachmessen (--serie B)
    laeufe: { type: 'string' }, // nur die Auswahl ansehen: so viele Läufe ohne Kämpfe, nach Akt und Reihe
  },
})
const zahl = (name, von, bis) => {
  const n = Number(o[name])
  if (!Number.isInteger(n) || n < von || n > bis) throw new Error(`--${name}: Zahl von ${von} bis ${bis}`)
  return n
}
const ARBEITER = zahl('arbeiter', 1, HOECHSTENS_ARBEITER)
const DATEI = new URL('../src/daten/varianten.ts', import.meta.url)
const STELLEN = [1, 4, 8]
const BOSS_REIHE = 10
const LETZTER_AKT = 3
/** Kämpfe je Deck. Die Spielerin rechnet zehnmal schneller und streut mehr: Sie spielt öfter, zählt aber nur zur Hälfte. */
const GENAU = { umsichtig: 3, such: 1 }
/** Den Boss gibt es nur in einer Fassung, dafür wird er genauer gemessen. */
const BOSS = { umsichtig: 9, such: 4 }
/** Zum Vorsortieren reicht die Spielerin: Was offensichtlich nirgends passt, wird gar nicht erst genau gemessen. */
const GROB = { umsichtig: 1, such: 0 }
/** Je Gruppe: so viele Fassungen zur Auswahl, so viele genau gemessen, dazu so viele für den Endlos */
const KANDIDATEN = 30
const MESSEN = 10
const MESSEN_ENDLOS = { normal: 7, hart: 9 }

const beginn = performance.now()
const sekunden = () => `${((performance.now() - beginn) / 1000).toFixed(0)} s`
const runde = (n) => Math.round(n * 10) / 10
const mittelwert = (r) => (r.umsichtig + r.such) / 2

// ---------- Messen ----------
let decks = null
async function sammleDecks() {
  const auftraege = Object.keys(HELDEN).flatMap((held) =>
    Array.from({ length: zahl('decks', 1, 100) }, (_, nr) => ({
      held,
      nr,
      serie: o.serie,
      reihen: [...STELLEN, BOSS_REIHE],
    })),
  )
  const sammeln = { arbeiter: ARBEITER, stapel: 1, daten: null }
  decks = (await rechne('./schwierigkeit-arbeiter.mjs', auftraege, sammeln)).flat()
  console.log(`${decks.length} Decks gesammelt, ${sekunden()}`)
}

/** Misst Fassungen { gruppe, attribute, endlos } an allen Messstellen und hängt `teile` an: je Stelle beide Bots. */
async function messe(liste, spiele) {
  const auftraege = liste.flatMap(({ gruppe, attribute, endlos }) => {
    const { akt, art } = GRUPPEN[gruppe]
    return (art === 'boss' ? [BOSS_REIHE] : STELLEN).map((reihe) => ({
      gruppe,
      attribute,
      akt: endlos ? LETZTER_AKT : akt,
      reihe,
      mal: endlos ? ENDLOS_GRUND[akt - 1] / ENDLOS_GRUND[LETZTER_AKT - 1] : 1,
      serie: o.serie,
      spiele: art === 'boss' ? BOSS : spiele,
      halb: endlos === true,
    }))
  })
  // Im Endlos genügt die Hälfte der Decks: Dort kosten die Kämpfe am meisten, und das Band ist breiter.
  const messen = { arbeiter: ARBEITER, stapel: 2, daten: decks }
  const werte = await rechne('./schwierigkeit-arbeiter.mjs', auftraege, messen)
  let i = 0
  const fertig = liste.map((f) => {
    const n = GRUPPEN[f.gruppe].art === 'boss' ? 1 : STELLEN.length
    return { ...f, teile: werte.slice(i, (i += n)) }
  })
  console.log(`${liste.length} Fassungen gemessen, ${sekunden()}`)
  return fertig
}

// ---------- Fassungen ----------
const ALLE = Object.values(GRUPPEN)
const NORMAL_REIHEN = [1, 2, 3, 4, 6, 7, 8]
const HART_REIHEN = [4, 6, 7, 8]
const reihenVon = (g) => (g.art === 'hart' ? HART_REIHEN : NORMAL_REIHEN)
const amOrt = (werte, reihe) =>
  zwischen(
    STELLEN.map((r, i) => [r, werte[i]]),
    reihe,
  )

/** Verschiedene Fassungen einer Gruppe: reihum ein Attribut, dazu 0 bis 3 weitere, zwei Drittel davon nur in dieselbe
 * Richtung. Ist die Gruppe ohne Attribute an vielen Stellen zu leicht, kommt öfter Stärkendes, sonst Schwächendes.
 * Die erste ist die ohne Attribute. */
function kandidaten(g, akt, ohne) {
  const w = { zufall: stroeme(`${o.serie}:${g.id}`) }
  const n = g.maschinen.length
  const reihen = reihenVon(g)
  const zuLeicht = reihen.filter((r) => amOrt(ohne, r) < zielwert(akt, r, g.art)).length / reihen.length
  const nach = (schwach) =>
    Object.keys(ATTRIBUTE).filter((id) => (ATTRIBUTE[id].art === 'schwach') === schwach)
  const [schwaechend, staerkend] = [nach(true), nach(false)]
  // Nie nur in eine Richtung: Auch «robust, stumpf» ist eine eigene Aufgabe.
  const anteilStark = 0.25 + 0.5 * zuLeicht
  const texte = new Set([''])
  for (let versuch = 0; versuch < 600 && texte.size < KANDIDATEN; versuch++) {
    const richtung = wuerfel(w, 'weg') < anteilStark ? staerkend : schwaechend
    const erstes = richtung[versuch % richtung.length]
    const dazu = wuerfel(w, 'weg') < 1 / 3 ? [...schwaechend, ...staerkend] : richtung
    const je = g.maschinen.map(() => [])
    const setze = (id) => {
      const moeglich = g.maschinen.flatMap((m, i) => (passtAttribut(m, id, n, je[i]) ? [i] : []))
      if (moeglich.length > 0) je[waehleAus(w, 'weg', moeglich)].push(id)
      return moeglich.length > 0
    }
    if (!setze(erstes)) continue
    for (let mehr = Math.floor(wuerfel(w, 'weg') * Math.min(4, 2 * n)); mehr > 0; mehr--)
      setze(waehleAus(w, 'weg', dazu))
    // Gleiche Maschinen ohne Versatz sind austauschbar: nur eine der Reihenfolgen.
    const fest = je.map((a) => a.sort().join(' '))
    if (!g.versatz)
      for (const m of new Set(g.maschinen)) {
        const stellen = g.maschinen.flatMap((x, i) => (x === m ? [i] : []))
        const sortiert = stellen.map((i) => fest[i]).sort()
        stellen.forEach((i, k) => (fest[i] = sortiert[k]))
      }
    texte.add(fest.join('|'))
  }
  return [...texte]
}

/** Nimmt bis zu `anzahl` Fassungen, deren geschätzter Wert irgendwo im Band liegt: zuerst, wo noch wenig ist, und lieber
 * mit Attributen, die bei dieser Gruppe noch fehlen. */
function sortiereVor(g, akt, liste, anzahl) {
  const reihen = reihenVon(g).map((reihe) => ({ reihe, ziel: zielwert(akt, reihe, g.art), n: 0 }))
  const benutzt = {}
  const woerter = (f) => f.attribute.split(/[| ]/).filter(Boolean)
  const nutzen = (f) => {
    const lage = reihen
      .filter((r) => imBand(amOrt(f.schaetzung, r.reihe), r.ziel))
      .reduce((s, r) => s + 1 / (1 + r.n), 0)
    const neu = woerter(f).reduce((s, id) => s + 1 / (1 + (benutzt[id] ?? 0)), 0) / woerter(f).length
    return lage * (0.5 + neu)
  }
  const rest = [...liste]
  const genommen = []
  while (genommen.length < anzahl && rest.length > 0) {
    const bestes = rest.reduce((a, b) => (nutzen(b) > nutzen(a) ? b : a))
    if (nutzen(bestes) === 0) break
    rest.splice(rest.indexOf(bestes), 1)
    genommen.push(bestes)
    for (const r of reihen) if (imBand(amOrt(bestes.schaetzung, r.reihe), r.ziel)) r.n++
    for (const id of woerter(bestes)) benutzt[id] = (benutzt[id] ?? 0) + 1
  }
  return genommen
}

/** Genaue Werte aller brauchbaren Fassungen, je Gruppe zuerst die ohne Attribute */
async function messeAlle(gruppen, endlos) {
  const akt = (g) => (endlos ? LETZTER_AKT : g.akt)
  const ohne = await messe(
    gruppen.map((g) => ({ gruppe: g.id, attribute: '', endlos })),
    GENAU,
  )
  const mitAttributen = gruppen.filter((g) => g.art !== 'boss')
  const teileOhne = (g) => ohne.find((f) => f.gruppe === g.id).teile
  const grob = await messe(
    mitAttributen.flatMap((g) =>
      kandidaten(g, akt(g), teileOhne(g).map(mittelwert)).map((attribute) => ({
        gruppe: g.id,
        attribute,
        endlos,
      })),
    ),
    GROB,
  )
  const auswahl = mitAttributen.flatMap((g) => {
    const [leer, ...rest] = grob.filter((f) => f.gruppe === g.id)
    const geschaetzt = rest.map((f) => ({
      gruppe: g.id,
      attribute: f.attribute,
      endlos,
      // Der Suchbot reagiert stärker als die Spielerin: Er hat bei gewöhnlicher Schwierigkeit noch viel Luft.
      schaetzung: teileOhne(g).map((t, i) => {
        const mal = (f.teile[i].umsichtig + 1) / (leer.teile[i].umsichtig + 1)
        return (t.umsichtig * mal + t.such * mal ** 1.5) / 2
      }),
    }))
    return sortiereVor(g, akt(g), geschaetzt, endlos ? MESSEN_ENDLOS[g.art] : MESSEN)
  })
  const passt = (f) => {
    const g = GRUPPEN[f.gruppe]
    const werte = f.teile.map((t) => runde(mittelwert(t)))
    return reihenVon(g).some((r) => imBand(amOrt(werte, r), zielwert(akt(g), r, g.art)))
  }
  return [...ohne, ...(await messe(auswahl, GENAU)).filter(passt)]
}

// ---------- Schreiben ----------
async function schreibe(eigen, endlos) {
  const tafel = {}
  for (const { id } of ALLE) {
    const zeilen = new Map()
    const trage = (liste, stelle) => {
      for (const f of liste.filter((x) => x.gruppe === id)) {
        const werte = f.teile.map((t) => runde(mittelwert(t)))
        // Der Boss steht immer in derselben Reihe.
        while (werte.length < STELLEN.length) werte.push(werte[0])
        if (!zeilen.has(f.attribute)) zeilen.set(f.attribute, [f.attribute, null])
        zeilen.get(f.attribute)[stelle] = werte
      }
    }
    trage(eigen, 1)
    trage(endlos, 2)
    tafel[id] = [...zeilen.values()]
  }
  const quelle = `// Erzeugt von tools/schwierigkeit.mjs (make schwierigkeit), nie von Hand ändern.
// Je Gruppe die gemessenen Fassungen: Attribute je Maschine, Werte in Reihe 1, 4 und 8, im Endlos nochmals.
import type { Variante } from '../sim/typen.ts'

export const VARIANTEN: Record<string, readonly Variante[]> = ${JSON.stringify(tafel)}
`
  const pfad = DATEI.pathname
  writeFileSync(DATEI, await format(quelle, { ...(await resolveConfig(pfad)), filepath: pfad }))
  const anzahl = Object.values(tafel).flat().length
  console.log(`${anzahl} Fassungen, ${(readFileSync(DATEI).length / 1000).toFixed(1)} KB, ${sekunden()}`)
}

// ---------- Zeigen ----------
const f1 = (n) => n.toFixed(1).padStart(5)
const ort = (g) => g.gebiet ?? Object.values(GEBIETE).find((x) => x.akt === g.akt && !x.haken).id
function zeigeOhne(gemessen) {
  console.log(
    `\nOhne Attribute: Mittel (umsichtig / Suchbot) in Reihe ${STELLEN.join(', ')}, Boss in Reihe 10`,
  )
  for (const f of gemessen.filter((x) => x.attribute === '')) {
    const g = GRUPPEN[f.gruppe]
    const teile = f.teile.map((t) => `${f1(mittelwert(t))} (${f1(t.umsichtig)} /${f1(t.such)})`)
    console.log(`${ort(g).padEnd(7)}${g.art.padEnd(7)}${g.id.padEnd(22)}${teile.join('  ')}`)
  }
}

/** Angebot je Ort und Reihe: Gruppen im Band und Fassungen im Band */
function zeigeAngebot() {
  for (const endlos of [undefined, 1])
    for (const { id, akt, haken } of Object.values(GEBIETE))
      for (const art of ['normal', 'hart']) {
        const zellen = (art === 'hart' ? HART_REIHEN : NORMAL_REIHEN).map((reihe) => {
          const l = { akt, reihe, ...(haken ? { gebiet: id } : {}), ...(endlos ? { endlos } : {}) }
          const passend = ALLE.filter((g) => g.akt === akt && g.art === art && ort(g) === id).map(
            (g) => fassungen(l, g).filter((f) => imBand(f.wert, zielHier(l, art))).length,
          )
          return `${reihe}: ${passend.filter((n) => n > 0).length}/${passend.reduce((a, b) => a + b, 0)}`
        })
        console.log(`${endlos ? 'endlos ' : ''}${id} ${art}`.padEnd(22) + zellen.join('  '))
      }
}

/** Geht zufällige Wege und fragt nur die Auswahl: Welche Werte bekommt der Spieler wo zu sehen? */
function zeigeLaeufe(anzahl) {
  const zellen = new Map()
  for (let i = 0; i < anzahl; i++) {
    const l = neuerLauf({ seed: `${o.serie}W${i}`, held: 'ronja', stufe: 0, frei: [] })
    if (i % 2) l.gebiete = Object.values(GEBIETE).flatMap((g) => (g.haken ? [g.id] : []))
    const w = { zufall: stroeme(`${o.serie}:${i}`) }
    for (l.akt = 1; l.akt <= LETZTER_AKT; l.akt++) {
      l.gesehen.gruppen = []
      l.weg = baueWeg(l)
      let k = waehleAus(
        w,
        'weg',
        l.weg.knoten.filter((x) => x.reihe === 1),
      )
      for (;;) {
        l.reihe = k.reihe
        // So oft wird aus einer Spur ein Kampf (orte.ts)
        const art =
          k.art === 'spur' && wuerfel(w, 'orte') < 0.12 ? 'normal' : k.art === 'kampf' ? 'normal' : k.art
        if (art === 'normal' || art === 'hart') {
          const { gruppe, attribute } = waehleBegegnung(l, art)
          const text = JSON.stringify(attribute)
          const wert = fassungen(l, GRUPPEN[gruppe]).find((f) => JSON.stringify(f.attribute) === text).wert
          const ziel = zielHier(l, art)
          const name = `${l.akt} ${art} ${k.reihe}`
          if (!zellen.has(name))
            zellen.set(name, {
              akt: l.akt,
              art,
              reihe: k.reihe,
              ziel,
              werte: [],
              mit: 0,
              stark: 0,
              ausser: 0,
            })
          const z = zellen.get(name)
          z.werte.push(wert)
          const alle = attribute.flat()
          if (alle.length > 0) z.mit++
          z.stark += alle.length
            ? alle.filter((id) => ATTRIBUTE[id].art !== 'schwach').length / alle.length
            : 0
          if (!imBand(wert, ziel)) z.ausser++
        }
        if (k.nach.length === 0 || k.reihe >= 9) break
        const spalte = waehleAus(w, 'weg', k.nach)
        k = l.weg.knoten.find((x) => x.reihe === k.reihe + 1 && x.spalte === spalte)
      }
    }
  }
  const sortiert = [...zellen.values()].sort(
    (a, b) => b.art.localeCompare(a.art) || a.akt - b.akt || a.reihe - b.reihe,
  )
  const stelle = (z, p) => [...z].sort((a, b) => a - b)[Math.floor(p * (z.length - 1))]
  console.log(
    'Art     Akt Reihe  Ziel  Mittel   5 %   95 %  Kämpfe  mit Attributen  davon stärkend  ausser Band',
  )
  for (const z of sortiert) {
    const n = z.werte.length
    console.log(
      `${z.art.padEnd(8)}${z.akt}   ${z.reihe}     ${f1(z.ziel)}  ${f1(z.werte.reduce((a, b) => a + b, 0) / n)}  ${f1(stelle(z.werte, 0.05))}  ${f1(stelle(z.werte, 0.95))}  ${`${n}`.padStart(6)}  ${f1((100 * z.mit) / n)} %         ${f1((100 * z.stark) / z.mit)} %         ${z.ausser}`,
    )
  }
  for (const art of ['normal', 'hart']) {
    const hier = sortiert.filter((z) => z.art === art)
    const n = hier.reduce((s, z) => s + z.werte.length, 0)
    console.log(`${art}: mit Attributen ${f1((100 * hier.reduce((s, z) => s + z.mit, 0)) / n)} %`)
  }
}

/** Misst die Tabelle mit eigenen Decks und Seeds nach: Wie weit liegt daneben, was das Spiel für passend hält? */
async function pruefeTabelle() {
  await sammleDecks()
  const liste = ALLE.filter((g) => g.art !== 'boss').flatMap((g) =>
    VARIANTEN[g.id].filter((v) => v[1]).map(([attribute, werte]) => ({ gruppe: g.id, attribute, werte })),
  )
  const zellen = {}
  for (const f of await messe(liste, GENAU)) {
    const g = GRUPPEN[f.gruppe]
    const neu = f.teile.map(mittelwert)
    for (const reihe of reihenVon(g)) {
      const ziel = zielwert(g.akt, reihe, g.art)
      if (!imBand(amOrt(f.werte, reihe), ziel)) continue
      const z = (zellen[`Akt ${g.akt} ${g.art}`] ??= { n: 0, summe: 0, im: 0, nahe: 0 })
      const abweichung = (100 * (amOrt(neu, reihe) - ziel)) / ziel
      z.n++
      z.summe += abweichung
      if (imBand(amOrt(neu, reihe), ziel)) z.im++
      if (Math.abs(amOrt(neu, reihe) - ziel) <= Math.max(4, 0.3 * ziel)) z.nahe++
    }
  }
  console.log('\nNachgemessen, was laut Tabelle im Band liegt (je Fassung und Reihe):')
  for (const [name, z] of Object.entries(zellen).sort())
    console.log(
      `${name.padEnd(14)}${z.n} Stellen, im Mittel ${f1(z.summe / z.n)} % vom Ziel, wieder im Band ${f1((100 * z.im) / z.n)} %, im doppelten Band ${f1((100 * z.nahe) / z.n)} %`,
    )
}

// ---------- Ablauf ----------
if (o.laeufe) zeigeLaeufe(zahl('laeufe', 1, 100_000))
else if (o.pruefe) await pruefeTabelle()
else {
  await sammleDecks()
  if (o.ohne) {
    const liste = ALLE.map((g) => ({ gruppe: g.id, attribute: '' }))
    zeigeOhne(await messe(liste, GENAU))
  } else {
    const eigen = await messeAlle(ALLE, false)
    const endlos = await messeAlle(
      ALLE.filter((g) => g.akt < LETZTER_AKT && g.art !== 'boss'),
      true,
    )
    await schreibe(eigen, endlos)
    for (const id of Object.keys(VARIANTEN)) delete VARIANTEN[id]
    Object.assign(VARIANTEN, (await import(`${DATEI.href}?neu`)).VARIANTEN)
    zeigeOhne(eigen)
    console.log('\nIm Band je Reihe: Gruppen/Fassungen')
    zeigeAngebot()
  }
}
