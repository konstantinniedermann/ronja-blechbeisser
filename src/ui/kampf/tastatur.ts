// Tasten im Kampf: 1 bis 0 wählt und spielt Karten, Pfeile wählen das Ziel, Enter spielt, E beendet den Zug.
export interface Tastenziele {
  gilt(): boolean
  /** Ist gerade nur Vorspulen möglich? Dann spult es vor und gibt true zurück. */
  springtVor(): boolean
  zurueck(): void
  zugEnde(): void
  /** Handkarte an dieser Stelle, ab 0 */
  karte(stelle: number): void
  spiele(): void
  ziel(um: 1 | -1): void
  gewaehlt(): boolean
}

const TASTEN = ['e', 'E', 'Escape', 'ArrowLeft', 'ArrowRight', 'Enter']

/** Gibt zurück, womit man wieder aufhört. */
export function horcheAufTasten(schirm: HTMLElement, z: Tastenziele): () => void {
  const taste = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || !z.gilt()) return
    const fenster =
      schirm.querySelector('.vorhang:not([hidden])') ??
      document.querySelector('[role="dialog"]:not(.kampf *)')
    if (fenster) return
    const ziffer = /^[0-9]$/.test(e.key)
    if (!ziffer && !TASTEN.includes(e.key)) return
    if (e.repeat && !e.key.startsWith('Arrow')) return
    if (z.springtVor()) return e.preventDefault()
    if (ziffer) return z.karte(e.key === '0' ? 9 : Number(e.key) - 1)
    switch (e.key) {
      case 'Escape':
        return z.zurueck()
      case 'e':
      case 'E':
        return z.zugEnde()
      case 'Enter':
        // Auf einem Knopf löst Enter den Knopf aus.
        if (!document.activeElement?.closest('.kampf button')) z.spiele()
        return
      default:
        if (!z.gewaehlt()) return
        e.preventDefault()
        z.ziel(e.key === 'ArrowRight' ? 1 : -1)
    }
  }
  document.addEventListener('keydown', taste)
  return () => document.removeEventListener('keydown', taste)
}
