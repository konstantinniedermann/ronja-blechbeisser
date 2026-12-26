// Die Hinweise im Kampf: eine Blase, die auf etwas zeigt. Sie sperrt nichts, wer schon weiss, wie es geht, spielt weiter.
// Der erste Kampf führt Schritt für Schritt; danach erklärt je eine Blase, was zum ersten Mal vorkommt.
import { el, knopf } from '../dom.ts'
import { KAMPF } from '../texte.ts'

export type Hinweis = keyof typeof KAMPF.hinweise
export type Kampftipp = keyof typeof KAMPF.tipps
const FOLGE = Object.keys(KAMPF.hinweise) as Hinweis[]

/** Worauf eine Blase zeigt: Mitte der Kante, und ob sie darüber oder darunter steht */
export interface Stelle {
  x: number
  y: number
  darueber: boolean
  breite?: number
  /** Leuchtet, solange die Blase dasteht */
  zeigt?: (Element | null | undefined)[]
}

function baueBlase(wohin: HTMLElement, knoepfe: (Node | string)[]) {
  const text = el('p', {})
  const e = el('aside', { klasse: 'k-hinweis', attr: { role: 'status' } }, text, el('div', {}, ...knoepfe))
  let leuchtet: Element[] = []
  const loesche = () => {
    for (const k of leuchtet) k.classList.remove('gemeint')
    leuchtet = []
  }
  wohin.append(e)
  return {
    e,
    text,
    loesche,
    richte({ x, y, darueber, breite: hoechstens = 290, zeigt = [] }: Stelle) {
      const breite = Math.min(hoechstens, wohin.clientWidth - 16)
      const links = Math.max(8, Math.min(wohin.clientWidth - breite - 8, x - breite / 2))
      e.classList.toggle('darueber', darueber)
      e.style.width = `${breite}px`
      e.style.left = `${links}px`
      e.style.top = darueber ? 'auto' : `${y + 12}px`
      e.style.bottom = darueber ? `${wohin.clientHeight - y + 12}px` : 'auto'
      e.style.setProperty('--zeiger', `${Math.max(18, Math.min(breite - 18, x - links))}px`)
      loesche()
      leuchtet = zeigt.filter((k): k is Element => k instanceof Element)
      for (const k of leuchtet) k.classList.add('gemeint')
    },
    weg() {
      loesche()
      e.remove()
    },
  }
}

export interface Einfuehrung {
  /** Der Spieler hat etwas getan, das einen Hinweis erledigt. */
  getan(was: Hinweis): void
  /** Der Hinweis, der gerade dran ist */
  jetzt(): Hinweis | null
  richte(): void
  /** Vorübergehend unsichtbar, etwa während die Maschinen handeln */
  verstecke(weg: boolean): void
  schliesse(): void
}

export function beginneEinfuehrung(
  wohin: HTMLElement,
  o: { stelle(h: Hinweis): Stelle; text(h: Hinweis): string; erledigt(): void },
): Einfuehrung {
  const offen = [...FOLGE]
  const zaehler = el('small', '')
  const blase = baueBlase(wohin, [
    knopf(KAMPF.hinweisWeg, () => ende(), { klasse: 'knopf leise' }),
    zaehler,
    knopf(KAMPF.hinweisWeiter, () => weiter(offen[0]), { klasse: 'knopf' }),
  ])
  let da = true

  function ende() {
    if (!da) return
    da = false
    blase.weg()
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
    blase.text.textContent = o.text(h)
    zaehler.textContent = `${FOLGE.indexOf(h) + 1}/${FOLGE.length}`
    blase.e.dataset.hinweis = h
    blase.richte(o.stelle(h))
  }
  richte()
  return {
    getan: weiter,
    jetzt: () => (da ? (offen[0] ?? null) : null),
    richte,
    verstecke: (weg) => (blase.e.hidden = weg),
    schliesse() {
      da = false
      blase.weg()
    },
  }
}

export interface Tippblase {
  id: string
  richte(): void
  verstecke(weg: boolean): void
  schliesse(): void
}
/** Eine einzelne Erklärung. `verstanden`: weggetippt; `aus`: gar keine Hinweise mehr. */
export function zeigeTipp(
  wohin: HTMLElement,
  o: { id: string; text: string; stelle(): Stelle; verstanden(): void; aus(): void },
): Tippblase {
  const blase = baueBlase(wohin, [
    knopf(KAMPF.tippAus, o.aus, { klasse: 'knopf leise' }),
    knopf(KAMPF.tippVerstanden, o.verstanden, { klasse: 'knopf' }),
  ])
  blase.text.textContent = o.text
  blase.e.dataset.tipp = o.id
  const richte = () => blase.richte(o.stelle())
  richte()
  return {
    id: o.id,
    richte,
    verstecke: (weg) => (blase.e.hidden = weg),
    schliesse: () => blase.weg(),
  }
}
