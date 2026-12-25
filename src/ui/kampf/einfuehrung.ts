// Fünf kurze Hinweise im ersten Kampf. Sie sperren nichts: Wer schon weiss, wie es geht, spielt einfach weiter.
import { el, knopf } from '../dom.ts'
import { KAMPF } from '../texte.ts'

export type Hinweis = keyof typeof KAMPF.hinweise
const FOLGE: Hinweis[] = ['lesen', 'spielen', 'absicht', 'schutz', 'zugEnde']

export interface Einfuehrung {
  /** Der Spieler hat etwas getan, das einen Hinweis erledigt. */
  getan(was: Hinweis): void
  richte(): void
  /** Vorübergehend unsichtbar, etwa während die Maschinen handeln */
  verstecke(weg: boolean): void
  schliesse(): void
}

export function beginneEinfuehrung(
  wohin: HTMLElement,
  o: {
    /** Worauf der Hinweis zeigt: Mitte der Kante, und ob die Blase darüber oder darunter steht */
    stelle(h: Hinweis): { x: number; y: number; darueber: boolean; breite?: number }
    erledigt(): void
  },
): Einfuehrung {
  const offen = [...FOLGE]
  const text = el('p', {})
  const zaehler = el('small', '')
  const blase = el(
    'aside',
    { klasse: 'k-hinweis', attr: { role: 'status' } },
    text,
    el(
      'div',
      {},
      knopf(KAMPF.hinweisWeg, () => ende(), { klasse: 'knopf leise' }),
      zaehler,
      knopf(KAMPF.hinweisWeiter, () => weiter(offen[0]), { klasse: 'knopf' }),
    ),
  )
  wohin.append(blase)
  let da = true

  function ende() {
    if (!da) return
    da = false
    blase.remove()
    o.erledigt()
  }
  function weiter(was: Hinweis | undefined) {
    const i = was ? offen.indexOf(was) : -1
    if (i < 0) return
    offen.splice(i, 1)
    if (offen.length) richte()
    else ende()
  }
  function richte() {
    const h = offen[0]
    if (!h || !da) return
    text.textContent = KAMPF.hinweise[h]
    zaehler.textContent = `${FOLGE.length - offen.length + 1}/${FOLGE.length}`
    blase.dataset.hinweis = h
    const { x, y, darueber, breite: hoechstens = 290 } = o.stelle(h)
    const breite = Math.min(hoechstens, wohin.clientWidth - 16)
    const links = Math.max(8, Math.min(wohin.clientWidth - breite - 8, x - breite / 2))
    blase.classList.toggle('darueber', darueber)
    blase.style.width = `${breite}px`
    blase.style.left = `${links}px`
    blase.style.top = darueber ? 'auto' : `${y + 12}px`
    blase.style.bottom = darueber ? `${wohin.clientHeight - y + 12}px` : 'auto'
    blase.style.setProperty('--zeiger', `${Math.max(18, Math.min(breite - 18, x - links))}px`)
  }
  richte()
  return {
    getan: weiter,
    richte,
    verstecke: (weg) => (blase.hidden = weg),
    schliesse() {
      da = false
      blase.remove()
    },
  }
}
