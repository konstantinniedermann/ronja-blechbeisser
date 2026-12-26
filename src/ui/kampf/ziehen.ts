// Fingerführung auf der Hand. Lesen und Spielen sind getrennt: Ein Tipp oder Gleiten wählt nur. Gespielt wird mit einem
// zweiten, ruhigen Tipp auf die schon gewählte Karte oder durch Hochziehen aus der Handzone.
export interface Fingerziele {
  /** Karte, der ein Tipp hier gilt. `erster`: Stelle des letzten Tipps; `nochmals`: Er gilt der schon gewählten Karte.
   * `fremd`: Der Browser hat ihn einem anderen Element gegeben. */
  trifft(
    x: number,
    y: number,
    erster: { x: number; y: number } | null,
    fremd: Fremd | null,
  ): { nr: number; nochmals: boolean } | null
  /** Karte beim Gleiten: feste Streifen, damit nichts flackert */
  streift(x: number): number | null
  gewaehlt(): number | null
  /** Oberkante der Handzone */
  grenze(): number
  waehle(nr: number): void
  nochmals(nr: number): void
  /** Darf die Karte die Hand verlassen? Sagt dem Spieler selbst, warum nicht. */
  darfZiehen(nr: number): boolean
  zieht(nr: number, x: number, y: number, abbruch: boolean): void
  losgelassen(nr: number, x: number, y: number): void
  abgebrochen(): void
}

/** Knopf: Dann zählt nur die Karte selbst. Leere: Knapp daneben gilt auch. */
export type Fremd = 'knopf' | 'leere'

/** Ab so vielen Pixeln gilt eine Berührung als Bewegung. */
const RUHE = 10
/** So weit über den Karten beginnt das Ziehen. */
const SCHWELLE = 22

export function verfolgeFinger(flaeche: HTMLElement, z: Fingerziele) {
  let finger: {
    id: number
    x: number
    y: number
    nr: number
    nochmals: boolean
    bewegt: boolean
    zieht: boolean
    /** Schon gefragt und abgelehnt: erst beim Zurückkommen wieder fragen */
    gesperrt: boolean
  } | null = null

  let erster: { x: number; y: number } | null = null

  const ort = (e: PointerEvent) => {
    const r = flaeche.offsetParent!.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }
  const inHand = (y: number) => y > z.grenze() - SCHWELLE

  const runter = (e: PointerEvent, fremd: Fremd | null = null): boolean => {
    if (finger || e.button !== 0) return false
    const { x, y } = ort(e)
    const da = z.trifft(x, y, erster, fremd)
    if (!da) return false
    const { nr, nochmals } = da
    e.preventDefault()
    flaeche.setPointerCapture(e.pointerId)
    erster = { x, y }
    finger = { id: e.pointerId, x, y, nr, nochmals, bewegt: false, zieht: false, gesperrt: false }
    if (z.gewaehlt() !== nr) z.waehle(nr)
    return true
  }
  const bewegt = (e: PointerEvent) => {
    if (finger?.id !== e.pointerId) return
    const { x, y } = ort(e)
    if (Math.hypot(x - finger.x, y - finger.y) > RUHE) finger.bewegt = true
    if (finger.zieht) return z.zieht(finger.nr, x, y, inHand(y))
    if (!finger.bewegt) return
    if (!inHand(y)) {
      if (finger.gesperrt) return
      if (!z.darfZiehen(finger.nr)) {
        finger.gesperrt = true
        return
      }
      finger.zieht = true
      return z.zieht(finger.nr, x, y, false)
    }
    finger.gesperrt = false
    const nr = z.streift(x)
    // Steil nach oben heisst ziehen, nicht zur Nachbarkarte wechseln.
    const steil = finger.y - y > Math.abs(x - finger.x) && finger.nr === z.gewaehlt()
    if (nr === null || nr === finger.nr || steil) return
    finger.nr = nr
    z.waehle(nr)
  }
  const hoch = (e: PointerEvent) => {
    if (finger?.id !== e.pointerId) return
    const f = finger
    finger = null
    const { x, y } = ort(e)
    if (f.zieht) {
      if (inHand(y)) z.abgebrochen()
      else z.losgelassen(f.nr, x, y)
    } else if (f.nochmals && !f.bewegt && Math.hypot(x - f.x, y - f.y) <= RUHE) z.nochmals(f.nr)
  }
  const verloren = (e: PointerEvent) => {
    if (finger?.id !== e.pointerId) return
    const { zieht } = finger
    finger = null
    if (zieht) z.abgebrochen()
  }

  flaeche.addEventListener('pointerdown', (e) => void runter(e))
  // Bei übernommenen Berührungen meldet WebKit alles Weitere am ursprünglichen Element, trotz setPointerCapture.
  const schirm = flaeche.parentElement!
  schirm.addEventListener('pointermove', bewegt)
  schirm.addEventListener('pointerup', hoch)
  schirm.addEventListener('pointercancel', verloren)
  flaeche.addEventListener('lostpointercapture', verloren)
  return {
    /** Übernimmt eine Berührung, die der Browser einem anderen Element gegeben hat, wenn sie einer Karte gilt. */
    uebernimm: (e: PointerEvent, fremd: Fremd) => runter(e, fremd),
    /** Lässt die laufende Berührung fallen, etwa wenn die Hand gesperrt wird. */
    fallenLassen() {
      const zog = finger?.zieht
      finger = null
      if (zog) z.abgebrochen()
    },
  }
}

/** Linie von der Karte zum Finger, mit Ring am Ende */
export function erstelleZiellinie(wohin: HTMLElement) {
  const NS = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(NS, 'svg')
  svg.setAttribute('class', 'k-linie')
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('hidden', '')
  const teil = (name: string, klasse: string) => {
    const t = document.createElementNS(NS, name)
    t.setAttribute('class', klasse)
    svg.append(t)
    return t
  }
  const rand = teil('path', 'rand')
  const strich = teil('path', 'strich')
  const ring = teil('circle', 'ring')
  ring.setAttribute('r', '15')
  wohin.append(svg)
  return {
    zeige(von: { x: number; y: number }, bis: { x: number; y: number }, trifft: boolean) {
      const mitte = { x: von.x + (bis.x - von.x) * 0.2, y: bis.y + (von.y - bis.y) * 0.18 }
      const d = `M${von.x} ${von.y}Q${mitte.x} ${mitte.y} ${bis.x} ${bis.y}`
      rand.setAttribute('d', d)
      strich.setAttribute('d', d)
      ring.setAttribute('cx', String(bis.x))
      ring.setAttribute('cy', String(bis.y))
      svg.classList.toggle('trifft', trifft)
      svg.removeAttribute('hidden')
    },
    weg: () => svg.setAttribute('hidden', ''),
  }
}
