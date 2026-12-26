// Bild und höchstens zwei Sätze zu Beginn eines Akts. Ein Tipp irgendwohin geht weiter.
import { gebietVon } from '../../sim/orte.ts'
import { aktNummer } from '../../sim/punkte.ts'
import { hundeort } from '../bild.ts'
import { el, knopf } from '../dom.ts'
import { AKT, ENDLOS, fuerHund } from '../texte.ts'
import { hundename } from './logik.ts'
import { aktmusik, aktort, akttext, ueberschrift, type App, type Schirmbau } from './schirm.ts'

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
      el('p', 'leise', AKT.nummer(aktNummer(l))),
      ueberschrift(akt?.name ?? ''),
      el('p', '', l.endlos ? (ENDLOS.akt[gebietVon(l)] ?? '') : fuerHund(akt?.text ?? '', hundename(l.held))),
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
