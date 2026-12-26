// Bild und höchstens zwei Sätze zu Beginn eines Akts. Ein Tipp irgendwohin geht weiter.
import { gebietVon } from '../../sim/orte.ts'
import { aktNummer } from '../../sim/punkte.ts'
import type { Lauf } from '../../sim/typen.ts'
import { hundeort } from '../bild.ts'
import { el, knopf } from '../dom.ts'
import { AKT, AKTE, ENDLOS, fuerHund } from '../texte.ts'
import { hundename } from './logik.ts'
import { aktmusik, aktort, akttext, ueberschrift, type App, type Schirmbau } from './schirm.ts'

/** Drei Stationen bis zum Werk: wo man steht, und worum es überhaupt geht */
function wegZumWerk(l: Lauf): HTMLElement {
  return el(
    'div',
    'ziel',
    el('p', '', l.akt === 1 ? AKT.ziel : AKT.zielSpaeter),
    el(
      'ol',
      { klasse: 'stationen' },
      ...AKTE.map((a, i) => {
        const nr = i + 1
        const lage = nr < l.akt ? 'geschafft' : nr === l.akt ? 'jetzt' : 'kommt'
        // Wo es durchging und was kommt, hängt vom Lauf ab: Genannt wird nur, was sicher stimmt.
        const sicher = nr === AKTE.length || !l.gebiete?.length
        const name =
          nr === l.akt
            ? (akttext(l)?.name ?? a.name)
            : sicher
              ? a.name
              : nr < l.akt
                ? AKT.geschafft
                : AKT.nummer(nr)
        return el(
          'li',
          { klasse: lage, attr: nr === l.akt ? { 'aria-current': 'step' } : {} },
          el('b', '', nr),
          name,
        )
      }),
    ),
  )
}

export function aktSchirm(app: App): Schirmbau {
  const l = app.lauf()
  const akt = akttext(l)
  const weiter = () => {
    app.merker.setze(l, { aktbild: true })
    app.zeichne()
  }
  const e = el(
    'main',
    'schirm aktbild',
    el(
      'div',
      'tafel erzaehlt',
      el('p', 'leise', l.endlos ? AKT.nummer(aktNummer(l)) : AKT.von(l.akt)),
      ueberschrift(akt?.name ?? ''),
      el('p', '', l.endlos ? (ENDLOS.akt[gebietVon(l)] ?? '') : fuerHund(akt?.text ?? '', hundename(l.held))),
      l.endlos ? null : wegZumWerk(l),
      knopf(AKT.los, weiter, { klasse: 'knopf haupt' }),
    ),
  )
  e.addEventListener('click', (x) => {
    if (!(x.target as Element).closest('button')) weiter()
  })
  return {
    ort: l.gebiet ? aktort(l) : hundeort(`akt${l.akt}`, l.held),
    dunkel: 'kaum',
    musik: aktmusik(l),
    e,
  }
}
