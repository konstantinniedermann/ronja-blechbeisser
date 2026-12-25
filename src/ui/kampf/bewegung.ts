// Alle Bewegungen laufen hier durch: ein Tempo, ein Schalter für weniger Bewegung, und alles lässt sich vorspulen.
export interface Kampfeinstellungen {
  schnell: boolean
  wenigerBewegung: 'system' | 'an' | 'aus'
}
export type Bewegungsart = 'normal' | 'wackeln' | 'blitz'

export function erstelleBewegung(einstellungen: () => Kampfeinstellungen) {
  const system = matchMedia('(prefers-reduced-motion: reduce)')
  const laufend = new Set<Animation>()
  let wach: { uhr: number; fertig: () => void } | null = null

  const ruhig = () => {
    const { wenigerBewegung: w } = einstellungen()
    return w === 'an' || (w === 'system' && system.matches)
  }
  const tempo = () => (einstellungen().schnell ? 0.5 : 1)

  return {
    ruhig,
    /** Nur transform und opacity. Gibt null zurück, wenn die Bewegung entfällt. */
    spiele(
      e: Element,
      bilder: Keyframe[],
      ms: number,
      o: { art?: Bewegungsart; kurve?: string; warte?: number; danach?: () => void } = {},
    ): Animation | null {
      if (o.art && o.art !== 'normal' && ruhig()) {
        o.danach?.()
        return null
      }
      const a = e.animate(bilder, {
        duration: ms * tempo(),
        delay: (o.warte ?? 0) * tempo(),
        easing: o.kurve ?? 'cubic-bezier(0.25, 0.8, 0.4, 1)',
        fill: 'backwards',
      })
      laufend.add(a)
      const ende = () => {
        laufend.delete(a)
        o.danach?.()
      }
      a.finished.then(ende, ende)
      return a
    },
    /** Löst sich auf, wenn die Zeit um ist oder `spuleVor` kommt. */
    warte: (ms: number) =>
      ms <= 0
        ? Promise.resolve()
        : new Promise<void>((ok) => {
            const fertig = () => {
              wach = null
              ok()
            }
            wach = { uhr: window.setTimeout(fertig, ms * tempo()), fertig }
          }),
    spuleVor() {
      for (const a of [...laufend]) a.finish()
      if (!wach) return
      clearTimeout(wach.uhr)
      wach.fertig()
    },
    beende() {
      for (const a of [...laufend]) a.cancel()
      if (wach) clearTimeout(wach.uhr)
      wach = null
    },
  }
}
export type Bewegung = ReturnType<typeof erstelleBewegung>
