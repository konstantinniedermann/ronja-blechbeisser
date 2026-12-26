// Gaius: Steinsockel statt Schwungleiste. Bis zur Linie hält der Schutz (Standfest), darüber liegt er lose.
import { begriff } from '../../../daten/kartentext.ts'
import { standfest, wuchtJetzt } from '../../../sim/rechnen.ts'
import { symbol } from '../../bild.ts'
import { el, schreibe } from '../../dom.ts'
import { ZEICHEN } from '../../texte.ts'
import { eintrag, type Zeichenbau } from './bau.ts'
import './gaius.css'

const STEINE = 10
export const zeichen: Zeichenbau = () => {
  const steine = Array.from({ length: STEINE }, () => el('i', ''))
  const lose = el('span', 'sockel-lose')
  const wucht = el('b', '')
  const leiste = el(
    'span',
    'sockel',
    el('span', 'sockel-steine', ...steine),
    lose,
    el('span', 'sockel-wucht', symbol('wucht'), wucht),
  )
  let haelt = STEINE
  return {
    leiste,
    zeichne(l) {
      haelt = standfest(l)
      const w = wuchtJetzt(l).wucht
      schreibe(wucht, w)
      return ZEICHEN.gaius.sagt(haelt, w)
    },
    laufend({ schutz }) {
      // Hält er mehr als zehn, steht jeder Stein für entsprechend mehr.
      steine.forEach((s, i) => s.classList.toggle('an', haelt > 0 && schutz * STEINE > i * haelt))
      schreibe(lose, schutz > haelt ? `+${schutz - haelt}` : '')
    },
    fenster: (l) => [
      eintrag(symbol('schutz'), ZEICHEN.gaius.standfest(standfest(l)), ZEICHEN.gaius.haelt(standfest(l))),
      eintrag(symbol('wucht'), ZEICHEN.gaius.wucht(wuchtJetzt(l).wucht), begriff('rempeln').text),
    ],
  }
}
