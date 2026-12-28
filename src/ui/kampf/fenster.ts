// Fenster im Kampf: Stapel, Maschine, Ronja, Relikt, Leckerli, offene Wahl.
import {
  attribut,
  GEBIETE,
  heldDef,
  karte as karteDef,
  leckerli,
  MASCHINEN,
  relikt,
  ZUSTAENDE,
} from '../../daten/index.ts'
import type { Gegner, Karte, Lauf, OffeneWahl } from '../../sim/typen.ts'
import { symbol, zustandssymbol } from '../bild.ts'
import { el, knopf, oeffneFenster, type Fenster, type Kind } from '../dom.ts'
import {
  absichttext,
  attributtext,
  gebiettext,
  kartentext,
  leckerlitext,
  maschinenname,
  relikttext,
  rueckwegtext,
  zustandstext,
} from '../../daten/kartentext.ts'
import { grosseKarte, kartenname, kleineKarte, textzeile, type Kartenwahl } from '../karte.ts'
import { reliktbild } from '../relikt.ts'
import { schwelleVon, wartetNoch } from '../../sim/rechnen.ts'
import { KAMPF, ORTSREGEL, RELIKTTEXT } from '../texte.ts'
import { attributzeichen, grundform } from './attribute.ts'
import { eintrag } from './zeichen/bau.ts'

const zu = KAMPF.schliessen

/** Karten nach Namen: Die Reihenfolge im Nachziehstapel bleibt geheim. */
const geordnet = (karten: Karte[]) =>
  [...karten].sort(
    (a, b) => karteDef(a.id).name.localeCompare(karteDef(b.id).name, 'de') || +b.plus - +a.plus,
  )

/** Liste zum Lesen: Ein Tipp zeigt die Karte gross. */
export function zeigeKarten(
  wohin: HTMLElement,
  o: { titel: string; hinweis?: string; karten: Karte[]; lauf?: Lauf | null },
): Fenster {
  const liste = el(
    'div',
    'kartenliste',
    ...geordnet(o.karten).map((karte) => {
      const k = kleineKarte({
        karte,
        lauf: o.lauf ?? null,
        tipp: () => zeigeGross(wohin, { karte, lauf: o.lauf ?? null }),
      })
      return k
    }),
  )
  return oeffneFenster(wohin, {
    titel: `${o.titel} (${o.karten.length})`,
    zu,
    klasse: 'hoch',
    inhalt: [
      o.hinweis && o.karten.length ? el('p', 'leise', o.hinweis) : null,
      o.karten.length ? el('div', 'scroll', liste) : el('p', 'leise', KAMPF.stapelLeer),
    ],
  })
}

/** Eine Karte gross über allem; Tipp daneben oder Escape schliesst. */
export function zeigeGross(wohin: HTMLElement, o: Kartenwahl): Fenster {
  return oeffneFenster(wohin, {
    titel: kartenname(o.karte),
    zu,
    klasse: 'nur-karte',
    inhalt: [grosseKarte(o)],
  })
}

/** An einer Maschine mit ihrer Nummer: Verstärkte Gruppen haben andere Zahlen. */
function zustandsliste(zustaende: Record<string, number>, lauf: Lauf, gegnerNr?: number): Kind[] {
  const alle = Object.entries(zustaende).filter(([, n]) => n > 0)
  if (!alle.length) return [el('p', 'leise', KAMPF.keineZustaende)]
  const g = lauf.kampf?.gegner.find((e) => e.nr === gegnerNr)
  return alle.map(([id, n]) => {
    const d = ZUSTAENDE[id]
    const hoehe = d?.fest ? '' : g && id === 'frost' ? ` ${n}/${schwelleVon(lauf, g)}` : ` ${n}`
    return el(
      'div',
      'eintrag',
      symbol(zustandssymbol(id)),
      el(
        'p',
        {},
        el('strong', {}, `${d?.name ?? id}${hoehe}`),
        ...textzeile(zustandstext(id, n, lauf, gegnerNr)),
      ),
    )
  })
}

export function zeigeGegner(wohin: HTMLElement, lauf: Lauf, g: Gegner): Fenster {
  const d = MASCHINEN[g.id]
  const zug = d?.zuege[g.absicht.zug]
  return oeffneFenster(wohin, {
    titel: maschinenname(g.id, g.attribute),
    zu,
    inhalt: [
      el(
        'p',
        'marke',
        symbol('kraft'),
        `${g.kraft}/${g.maxKraft}`,
        ...(g.schutz ? [symbol('schutz'), String(g.schutz)] : []),
      ),
      el(
        'div',
        'scroll',
        ...(g.attribute ?? []).map((id) => {
          return el(
            'div',
            'eintrag attributzeile',
            attributzeichen(attribut(id).art),
            el('p', {}, el('strong', {}, grundform(id)), attributtext(id)),
          )
        }),
        d?.tipp ? el('p', '', d.tipp) : null,
        zug
          ? el(
              'div',
              'eintrag',
              symbol(`absicht_${wartetNoch(lauf.kampf, g) ? 'pause' : zug.absicht[0]}`),
              el('p', {}, el('strong', {}, KAMPF.hatVor), ...textzeile(absichttext(lauf, g.nr))),
            )
          : null,
        ...zustandsliste(g.zustaende, lauf, g.nr),
        ...(lauf.kampf?.baelle ?? [])
          .filter((b) => b.ziel === g.nr)
          .map((b) => eintrag(symbol('ball'), kartenname(b.karte), rueckwegtext(b.karte, lauf, g.nr))),
      ),
    ],
  })
}

/** `eigenes`: Einträge des Zeichens */
export function zeigeHeld(wohin: HTMLElement, lauf: Lauf, eigenes: Kind[]): Fenster {
  const k = lauf.kampf
  return oeffneFenster(wohin, {
    titel: heldDef(lauf.held).name,
    zu,
    inhalt: [
      el(
        'p',
        'marke',
        symbol('kraft'),
        `${lauf.kraft}/${lauf.maxKraft}`,
        ...(k?.schutz ? [symbol('schutz'), String(k.schutz)] : []),
      ),
      el('div', 'scroll', ...eigenes, ...zustandsliste(k?.zustaende ?? {}, lauf)),
    ],
  })
}

/** Züge, bis die Ortsregel wieder wirkt; null, wenn sie nicht wiederkehrt */
export function ortWirktIn({ gebiet = '', kampf }: Lauf): number | null {
  const haken = GEBIETE[gebiet]?.haken ?? []
  const i = haken.findIndex((h) => h.wann === 'zugBeginn' && h.jede)
  const jede = haken[i]?.jede
  return jede && kampf ? jede - (kampf.haken[`o:${gebiet}:${i}`] ?? 0) : null
}

/** Ortsregel des Gebiets */
export function zeigeOrt(wohin: HTMLElement, lauf: Lauf): Fenster {
  const id = lauf.gebiet ?? ''
  const zuege = ortWirktIn(lauf)
  return oeffneFenster(wohin, {
    titel: ORTSREGEL.titel(GEBIETE[id]?.name ?? id, GEBIETE[id]?.regel ?? ''),
    zu,
    inhalt: [
      el('div', 'eintrag gross', symbol(`gebiet_${id}`), el('p', {}, ...textzeile(gebiettext(id)))),
      zuege === null ? null : el('p', 'leise', ORTSREGEL.wieder(zuege)),
    ],
  })
}

export function zeigeRelikt(wohin: HTMLElement, id: string): Fenster {
  return oeffneFenster(wohin, {
    titel: relikt(id).name,
    zu,
    inhalt: [
      el(
        'div',
        'eintrag gross',
        reliktbild(id),
        el(
          'div',
          '',
          el('p', 'leise', RELIKTTEXT[relikt(id).stufe]),
          el('p', '', ...textzeile(relikttext(id))),
        ),
      ),
    ],
  })
}

export function zeigeLeckerli(wohin: HTMLElement, id: string, o: { iss(): void; wirfWeg(): void }): Fenster {
  const f = oeffneFenster(wohin, {
    titel: leckerli(id).name,
    zu,
    inhalt: [
      el('div', 'eintrag gross', symbol(`leckerli_${id}`), el('p', {}, ...textzeile(leckerlitext(id)))),
    ],
    fuss: [
      knopf(KAMPF.wegwerfen, () => {
        f.schliesse()
        o.wirfWeg()
      }),
      knopf(
        KAMPF.essen,
        () => {
          f.schliesse()
          o.iss()
        },
        { klasse: 'knopf haupt' },
      ),
    ],
  })
  return f
}

/**
 * Offene Wahl. Der erste Tipp wählt und zeigt den Text, bestätigt wird mit dem Knopf. Schliessen geht nicht, aber der
 * Kampf lässt sich ansehen.
 */
export function zeigeWahl(
  wohin: HTMLElement,
  lauf: Lauf,
  wahl: OffeneWahl,
  waehle: (nrn: number[]) => void,
): Fenster {
  const karten = (lauf.kampf?.[wahl.aus] ?? []).filter((k) => wahl.nrn.includes(k.nr))
  const gewaehlt: number[] = []
  const text = el(
    'div',
    { klasse: 'wahltext auf-papier', attr: { 'aria-live': 'polite' } },
    el('p', '', KAMPF.wahlLesen),
  )
  const fertig = knopf(
    KAMPF.wahlKnopf[wahl.tat],
    () => {
      if (gewaehlt.length !== wahl.anzahl) return
      fenster.schliesse()
      zurueck.remove()
      waehle([...gewaehlt])
    },
    { klasse: 'knopf haupt' },
  )
  fertig.disabled = true
  const elemente = new Map<number, HTMLElement>()
  const liste = el(
    'div',
    'kartenliste',
    ...(wahl.aus === 'hand' ? karten : geordnet(karten)).map((karte) => {
      const e = kleineKarte({
        karte,
        lauf,
        tipp: () => {
          const i = gewaehlt.indexOf(karte.nr)
          if (i >= 0) gewaehlt.splice(i, 1)
          else {
            // Ist alles vergeben, löst die neue Karte die älteste ab.
            if (gewaehlt.length >= wahl.anzahl) gewaehlt.shift()
            gewaehlt.push(karte.nr)
          }
          for (const [nr, k] of elemente) {
            k.classList.toggle('gewaehlt', gewaehlt.includes(nr))
            k.setAttribute('aria-pressed', String(gewaehlt.includes(nr)))
          }
          text.replaceChildren(
            el('strong', {}, kartenname(karte)),
            ...kartentext(karte, karte.plus, lauf, null).map((z) => el('p', {}, ...textzeile(z))),
          )
          fertig.disabled = gewaehlt.length !== wahl.anzahl
        },
      })
      e.setAttribute('aria-pressed', 'false')
      elemente.set(karte.nr, e)
      return e
    }),
  )
  const fenster = oeffneFenster(wohin, {
    titel: KAMPF.wahl[wahl.tat](wahl.anzahl),
    zu,
    fest: true,
    klasse: 'hoch wahl',
    inhalt: [el('div', 'scroll', liste), text],
    fuss: [knopf(KAMPF.kampfAnsehen, () => verdecke(true)), fertig],
  })
  const zurueck = knopf(KAMPF.zurAuswahl, () => verdecke(false), { klasse: 'knopf haupt k-zurueck' })
  zurueck.hidden = true
  wohin.append(zurueck)
  function verdecke(weg: boolean) {
    fenster.wurzel.hidden = weg
    zurueck.hidden = !weg
  }
  return {
    wurzel: fenster.wurzel,
    schliesse() {
      fenster.schliesse()
      zurueck.remove()
    },
  }
}
