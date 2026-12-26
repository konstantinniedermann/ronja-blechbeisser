// Das Fenster steht fest: Kein Wisch schiebt die Seite oder lässt sie federn. Rollen darf nur, was wirklich mehr Inhalt
// hat, als es zeigt. Das Nötigste steht schon in grund.css; iOS federt aber auch dort, wo es nichts zu rollen gibt.

/** Lässt sich etwas zwischen `e` und der Seite in diese Richtung noch rollen? `dx`, `dy`: Weg des Fingers */
export function rolltNoch(e: Element | null, dx: number, dy: number): boolean {
  const quer = Math.abs(dx) > Math.abs(dy)
  for (let k = e; k && k !== document.body; k = k.parentElement) {
    if (k instanceof HTMLInputElement) return true
    const s = getComputedStyle(k)
    if (!/auto|scroll/.test(quer ? s.overflowX : s.overflowY)) continue
    const mehr = quer ? k.scrollWidth - k.clientWidth : k.scrollHeight - k.clientHeight
    const jetzt = quer ? k.scrollLeft : k.scrollTop
    if (mehr > 0 && (quer ? dx : dy) < 0 ? jetzt < mehr - 1 : jetzt > 0) return true
  }
  return false
}

/** Darunter zittert der Finger bloss: Die Richtung steht noch nicht fest. */
const RICHTUNG_AB = 6
const rolltIrgendwohin = (e: Element | null) =>
  rolltNoch(e, 0, -1) || rolltNoch(e, 0, 1) || rolltNoch(e, -1, 0) || rolltNoch(e, 1, 0)

export function haltFensterFest(): void {
  let von = { x: 0, y: 0 }
  /** Einmal entschieden, gilt es für die ganze Bewegung: Mittendrin lässt sich das Rollen nicht mehr anhalten. */
  let erlaubt: boolean | null = null
  document.addEventListener(
    'touchstart',
    (e) => {
      const t = e.touches[0]
      if (t) von = { x: t.clientX, y: t.clientY }
      erlaubt = null
    },
    { passive: true },
  )
  document.addEventListener(
    'touchmove',
    (e) => {
      const t = e.touches[0]
      // Zwei Finger vergrössern die Seite: Das bleibt möglich.
      if (!t || e.touches.length > 1 || !e.cancelable) return
      const [wo, dx, dy] = [
        e.target instanceof Element ? e.target : null,
        t.clientX - von.x,
        t.clientY - von.y,
      ]
      if (erlaubt === null && Math.hypot(dx, dy) < RICHTUNG_AB && rolltIrgendwohin(wo)) return
      erlaubt ??= rolltNoch(wo, dx, dy)
      if (!erlaubt) e.preventDefault()
    },
    { passive: false },
  )
  // Die Tastatur schiebt die Seite hoch; danach gehört sie wieder an ihren Platz.
  document.addEventListener('focusout', () => scrollTo(0, 0))
  addEventListener('scroll', () => {
    if (!(document.activeElement instanceof HTMLInputElement) && (scrollX || scrollY)) scrollTo(0, 0)
  })
}
