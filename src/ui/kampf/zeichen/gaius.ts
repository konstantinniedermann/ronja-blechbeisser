// Gaius: Steinsockel statt Schwungleiste. Bis zur Linie hält der Schutz (Standfest), darüber liegt er lose.
import { begriff } from '../../../daten/kartentext.ts'
import { regel, standfest, wuchtJetzt } from '../../../sim/rechnen.ts'
import { symbol } from '../../bild.ts'
import { el, schreibe } from '../../dom.ts'
import { ZEICHEN } from '../../texte.ts'
import { eintrag, type Zeichenbau } from './bau.ts'
import './gaius.css'

const STEINE = 10
/** So viele lose Steine haben Platz, danach wächst nur noch die Zahl. */
const LOSE_HOECHSTENS = 6
const LOSE_JE_STEIN = 2
export const zeichen: Zeichenbau = () => {
  const steine = Array.from({ length: STEINE }, () => el('i', ''))
  const grenze = el('b', 'sockel-grenze')
  const haufen = Array.from({ length: LOSE_HOECHSTENS }, () => el('span', ''))
  const mehr = el('b', '')
  const wucht = el('b', '')
  const leiste = el(
    'span',
    'sockel',
    el('span', 'sockel-steine', ...steine),
    el('span', 'sockel-linie', grenze),
    el('span', 'sockel-lose', el('span', 'sockel-haufen', ...haufen), mehr),
    el('span', 'sockel-wucht', symbol('wucht'), wucht),
  )
  let haelt = STEINE
  return {
    leiste,
    zeichne(l) {
      haelt = standfest(l)
      schreibe(grenze, haelt)
      const w = wuchtJetzt(l).wucht
      schreibe(wucht, w)
      return ZEICHEN.gaius.sagt(haelt, w)
    },
    laufend({ schutz }) {
      // Hält er mehr als zehn, steht jeder Stein für entsprechend mehr.
      steine.forEach((s, i) => s.classList.toggle('an', haelt > 0 && schutz * STEINE > i * haelt))
      const lose = Math.max(0, schutz - haelt)
      haufen.forEach((s, i) => s.classList.toggle('an', lose > i * LOSE_JE_STEIN))
      schreibe(mehr, lose ? `+${lose}` : '')
    },
    fenster: (l) => [
      eintrag(
        symbol('schutz'),
        ZEICHEN.gaius.standfest(standfest(l)),
        regel(l, 'behaeltSchutz') > 0 ? ZEICHEN.gaius.haeltAlles : ZEICHEN.gaius.haelt(standfest(l)),
      ),
      eintrag(
        symbol('wucht'),
        ZEICHEN.gaius.wucht(wuchtJetzt(l).wucht),
        regel(l, 'remplerGratis') > 0 ? ZEICHEN.gaius.gratis : begriff('rempeln').text,
      ),
    ],
  }
}
