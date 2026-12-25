// Dezenter Hinweis, das Spiel auf den Startbildschirm zu legen. Früh gezeigt, weil iPhones den Spielstand der
// Startbildschirm-Fassung getrennt vom Browser führen.
import type { Ablage } from './ablage.ts'
import { symbol } from './bild.ts'
import { el, knopf } from './dom.ts'
import { ALLG, INSTALLIEREN } from './texte.ts'

const SCHLUESSEL = 'ronja-blechbeisser:tipp'

interface Installationsfrage extends Event {
  prompt(): Promise<unknown>
}
let frage: Installationsfrage | undefined
let beiFrage: (() => void) | undefined
let weggetippt = false
let ablage: () => Ablage = () => localStorage

export function hoereAufInstallation(wo: () => Ablage): void {
  ablage = wo
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    frage = e as Installationsfrage
    beiFrage?.()
  })
}

function schonErledigt(): boolean {
  const installiert =
    matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches ||
    (navigator as { standalone?: boolean }).standalone === true
  try {
    return installiert || weggetippt || ablage().getItem(SCHLUESSEL) !== null
  } catch {
    return installiert || weggetippt
  }
}

export function homescreenTipp(): HTMLElement {
  const e = el('div', { klasse: 'tipp', attr: { hidden: true } })
  const fertig = () => {
    weggetippt = true
    try {
      ablage().setItem(SCHLUESSEL, '1')
    } catch {
      // Ohne Speicher gilt es für diese Sitzung.
    }
    e.hidden = true
  }
  const zeichne = () => {
    if (schonErledigt()) return
    const zu = knopf('', fertig, { klasse: 'blank rund kreuz', sagt: ALLG.schliessen })
    const text = /iPhone|iPod|iPad/.test(navigator.userAgent)
      ? INSTALLIEREN.iphone
      : /Android/.test(navigator.userAgent)
        ? INSTALLIEREN.android
        : ''
    if (frage) {
      const installieren = knopf(INSTALLIEREN.knopf, () => {
        void frage?.prompt().catch(() => {})
        frage = undefined
        fertig()
      })
      e.replaceChildren(installieren, zu)
    } else if (text) e.replaceChildren(symbol('stern'), el('p', '', text), zu)
    else return
    e.hidden = false
  }
  beiFrage = zeichne
  zeichne()
  return e
}
