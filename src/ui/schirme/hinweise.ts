// Erklärungen für Neulinge ausserhalb des Kampfs: je Schirm eine Tafel beim ersten Besuch, dazu die Hilfe zum
// Nachschlagen. Der Schalter «Hinweise» stellt alles ab, die Hilfe bleibt.
import { BEGRIFFE } from '../../daten/kartentext.ts'
import { aktNummer } from '../../sim/punkte.ts'
import type { Lauf } from '../../sim/typen.ts'
import { symbol } from '../bild.ts'
import { el, knopf } from '../dom.ts'
import { hinweisGesehen } from '../fortschritt.ts'
import { attributzeichen } from '../kampf/attribute.ts'
import { begriffssymbol } from '../kartenzeichen.ts'
import { HILFE, KAMPF, SCHIRMTIPPS } from '../texte.ts'
import type { App } from './schirm.ts'

export type Schirmtipp = keyof typeof SCHIRMTIPPS

/** Was gerade dasteht. Es bleibt, solange man am selben Ort ist, auch wenn der Schirm neu gebaut wird. */
let steht: { id: Schirmtipp; ort: string } | null = null
const ortVon = (l: Lauf) => [l.kennung, l.phase, aktNummer(l), l.reihe, l.spalte].join()

/** Der Schalter in der Pause räumt auch weg, was auf dem Schirm dahinter steht. */
export function raeumeHinweise(): void {
  steht = null
  document.querySelectorAll('.schirmtipp').forEach((e) => e.remove())
}

/** Die erste noch nicht gelesene Erklärung aus `ids`; null: nichts zu erklären */
export function hinweisTafel(app: App, ...ids: Schirmtipp[]): HTMLElement | null {
  if (!app.einstellungen().hinweise) return null
  const ort = ortVon(app.lauf())
  if (steht?.ort !== ort || !ids.includes(steht.id)) {
    const { hinweise } = app.speicher.fortschritt()
    const id = ids.find((i) => !hinweise.includes(i))
    if (!id) return null
    steht = { id, ort }
    // Gezeigt ist gezeigt: Wer einfach weitergeht, sieht sie nicht nochmals.
    app.speicher.aendereFortschritt((f) => hinweisGesehen(f, id))
  }
  const { id } = steht
  const weg = () => {
    steht = null
    tafel.remove()
  }
  const tafel = el(
    'aside',
    { klasse: 'schirmtipp', attr: { role: 'note', 'data-tipp': id } },
    el('p', '', SCHIRMTIPPS[id]),
    el(
      'div',
      '',
      knopf(
        KAMPF.tippAus,
        () => {
          app.setze({ hinweise: false })
          weg()
        },
        { klasse: 'knopf leise' },
      ),
      knopf(KAMPF.tippVerstanden, weg),
    ),
  )
  return tafel
}

const zeile = (bild: string, name: string, text: string) =>
  el('div', 'zeile', symbol(bild, 'zeilenbild'), el('span', '', name, el('small', '', text)))
const wort = (id: string) => {
  const b = BEGRIFFE[id]
  const bild = begriffssymbol(id)
  return b && bild ? zeile(bild, b.name, b.text) : null
}

export function hilfeFenster(app: App): void {
  app.fenster({
    titel: HILFE.titel,
    klasse: 'hoch',
    inhalt: [
      el(
        'div',
        'scroll liste hilfe',
        el('h3', '', HILFE.ziel),
        ...HILFE.zielText.map((t) => el('p', '', t)),
        el('h3', '', HILFE.zug),
        ...HILFE.zugText.map((t) => el('p', '', t)),
        wort('kraft'),
        wort('puste'),
        wort('schutz'),
        zeile('nachziehen', KAMPF.stapel.zug, HILFE.stapel),
        el('h3', '', HILFE.karten),
        el('p', '', HILFE.kartenText),
        ...HILFE.kartenRand.map((t) => el('p', '', t)),
        wort('angriff'),
        wort('trick'),
        wort('talent'),
        ...HILFE.symbole.map(([bild, name, text]) => zeile(bild, name, text)),
        wort('verbraucht'),
        wort('schrott'),
        wort('fluch'),
        el('h3', '', HILFE.absichten),
        ...HILFE.absichtListe.map(([bild, text]) =>
          el('div', 'zeile', symbol(`absicht_${bild}`, 'zeilenbild'), el('span', '', text)),
        ),
        el('h3', '', HILFE.attribute),
        ...HILFE.attributListe.map(([art, text]) =>
          el('div', 'zeile', attributzeichen(art), el('span', '', text)),
        ),
        el('h3', '', HILFE.zustaende),
        el('p', '', HILFE.zustaendeText),
        ...['matt', 'markiert', 'zerzaust', 'biss', 'flink', 'struppig', 'erholung', 'decke', 'blech'].map(
          wort,
        ),
        el('h3', '', HILFE.hunde),
        wort('schwung'),
        wort('inFahrt'),
        wort('pirouette'),
        wort('rempeln'),
        wort('ball'),
        wort('kurzschluss'),
        wort('schwelle'),
        wort('echo'),
        wort('vergraben'),
        el('h3', '', HILFE.danach),
        ...HILFE.danachText.map((t) => el('p', '', t)),
      ),
    ],
  })
}
