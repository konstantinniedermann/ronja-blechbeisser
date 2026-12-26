// Kleine Helfer für die Oberfläche. Kein innerHTML und keine style-Attribute: Die Content-Security-Policy sperrt sie.
export type Kind = Node | string | number | null | undefined | false

export interface Angaben {
  klasse?: string
  /** Vorlesetext */
  sagt?: string
  attr?: Record<string, string | number | boolean | undefined>
  /** CSS-Eigenschaften, auch Variablen wie «--kb» */
  stil?: Record<string, string>
  tipp?: (e: MouseEvent) => void
}

/** `el('div', 'klasse', …)` oder `el('div', { klasse, sagt, … }, …)` */
export function el<K extends keyof HTMLElementTagNameMap>(
  name: K,
  angaben: string | Angaben = {},
  ...kinder: Kind[]
): HTMLElementTagNameMap[K] {
  const e = document.createElement(name)
  const a = typeof angaben === 'string' ? { klasse: angaben } : angaben
  if (a.klasse) e.className = a.klasse
  if (a.sagt !== undefined) e.setAttribute('aria-label', a.sagt)
  for (const [k, v] of Object.entries(a.attr ?? {})) {
    if (v !== undefined && v !== false) e.setAttribute(k, v === true ? '' : String(v))
  }
  setzeStil(e, a.stil ?? {})
  if (a.tipp) e.addEventListener('click', a.tipp as EventListener)
  haenge(e, ...kinder)
  return e
}

export function haenge(e: Element, ...kinder: Kind[]): void {
  for (const k of kinder) {
    if (k === null || k === undefined || k === false) continue
    e.append(typeof k === 'number' ? String(k) : k)
  }
}

export function setzeStil(e: HTMLElement, stil: Record<string, string>): void {
  for (const [k, v] of Object.entries(stil)) e.style.setProperty(k, v)
}

/** Echter Knopf. `klasse` ersetzt die Vorgabe «knopf». */
export function knopf(
  inhalt: Kind | Kind[],
  tipp: (e: MouseEvent) => void,
  angaben: Omit<Angaben, 'tipp'> = {},
): HTMLButtonElement {
  const k = el(
    'button',
    { klasse: 'knopf', ...angaben, tipp },
    ...(Array.isArray(inhalt) ? inhalt : [inhalt]),
  )
  k.type = 'button'
  return k
}

/** Schreibt nur, wenn sich etwas ändert: spart Umbruch bei jedem Abgleich. */
export function schreibe(e: Element, text: string | number): void {
  const t = String(text)
  if (e.textContent !== t) e.textContent = t
}

const beobachtung = new WeakMap<Element, () => void>()
/**
 * Zählt in diesem Schirm ab jetzt mit. Erst aufrufen, wenn er auf der Seite steht: Wer eine lose Reihe beobachtet,
 * bekommt in WebKit beim Einhängen «ResizeObserver loop completed with undelivered notifications».
 */
export function beobachteVerborgene(schirm: Element): void {
  for (const e of schirm.querySelectorAll('.verborgene')) {
    beobachtung.get(e)?.()
    beobachtung.delete(e)
  }
}

/** «+3» am rechten Rand einer schiebbaren Reihe: So viele liegen dahinter noch verborgen. */
export function verborgene(reihe: HTMLElement): { e: HTMLElement; zaehle(): void } {
  const e = el('span', { klasse: 'verborgene', attr: { 'aria-hidden': 'true', hidden: true } })
  const zaehle = () => {
    const rand = reihe.scrollLeft + reihe.clientWidth
    const n = [...reihe.children].filter(
      (k) => (k as HTMLElement).offsetLeft - reihe.offsetLeft + (k as HTMLElement).offsetWidth / 2 > rand,
    ).length
    e.hidden = n === 0
    schreibe(e, `+${n}`)
  }
  reihe.addEventListener('scroll', zaehle, { passive: true })
  beobachtung.set(e, () => new ResizeObserver(zaehle).observe(reihe))
  return { e, zaehle }
}

export interface Fenster {
  /** Der dunkle Grund samt Fenster */
  wurzel: HTMLElement
  schliesse(): void
}

const offene = new Set<Fenster>()
/** Schliesst alle Fenster, die in diesem Element liegen, das neuste zuerst. */
export function schliesseFenster(wohin: HTMLElement): void {
  for (const f of [...offene].reverse()) if (wohin.contains(f.wurzel)) f.schliesse()
}

/** Fenster über dem Schirm. Tipp daneben, Kreuz und Escape schliessen es, ausser bei `fest`. */
export function oeffneFenster(
  wohin: HTMLElement,
  o: {
    titel: string
    /** Beschriftung des Kreuzes */
    zu: string
    inhalt: Kind[]
    fuss?: Kind[]
    klasse?: string
    fest?: boolean
    geschlossen?: () => void
  },
): Fenster {
  const vorher = document.activeElement
  let offen = true
  const schliesse = () => {
    if (!offen) return
    offen = false
    offene.delete(selbst)
    document.removeEventListener('keydown', taste, true)
    vorhang.remove()
    if (vorher instanceof HTMLElement && vorher.isConnected) vorher.focus({ preventScroll: true })
    o.geschlossen?.()
  }
  const taste = (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || o.fest) return
    // Liegen Fenster übereinander, geht nur das oberste zu.
    if ([...document.querySelectorAll('.vorhang')].at(-1) !== vorhang) return
    e.stopPropagation()
    schliesse()
  }
  const titel = el('h2', { attr: { tabindex: -1 } }, o.titel)
  const kreuz = o.fest ? null : knopf('', schliesse, { klasse: 'knopf rund kreuz', sagt: o.zu })
  const fenster = el(
    'section',
    {
      klasse: `tafel fenster ${o.klasse ?? ''}`.trim(),
      sagt: o.titel,
      attr: { role: 'dialog', 'aria-modal': 'true' },
    },
    el('header', {}, titel, kreuz),
    ...o.inhalt,
    o.fuss?.length ? el('footer', {}, ...o.fuss) : null,
  )
  const vorhang = el('div', 'vorhang', fenster)
  if (!o.fest) {
    vorhang.addEventListener('click', (e) => {
      if (e.target === vorhang) schliesse()
    })
  }
  document.addEventListener('keydown', taste, true)
  wohin.append(vorhang)
  titel.focus({ preventScroll: true })
  const selbst: Fenster = { wurzel: vorhang, schliesse }
  offene.add(selbst)
  return selbst
}
