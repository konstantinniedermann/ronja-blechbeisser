// Die Lesekarte steht über der Hand und unter den Absichten. Sie fängt Tipps ab, damit nichts darunter ausgelöst wird.
import { el, setzeStil } from '../dom.ts'
import { grosseKarte, type Kartenwahl } from '../karte.ts'
import type { Masse } from './masse.ts'

export function erstelleLesekarte(wohin: HTMLElement) {
  const platz = el('div', { klasse: 'k-lese', attr: { hidden: true } })
  wohin.append(platz)
  let stand = ''
  return {
    platz,
    richte({ lese }: Masse) {
      setzeStil(platz, {
        left: `${lese.x}px`,
        top: `${lese.y}px`,
        '--kb': `${lese.b}px`,
        '--kh': `${lese.h}px`,
      })
    },
    zeige(o: Kartenwahl) {
      const karte = grosseKarte(o)
      // Nur bei anderem Inhalt tauschen: Sonst ginge eine offene Erklärung zu.
      const neu = `${o.karte.nr}:${karte.textContent}:${o.kosten}`
      if (neu !== stand) platz.replaceChildren(karte)
      stand = neu
      platz.hidden = false
    },
    verstecke() {
      platz.hidden = true
      stand = ''
    },
  }
}
export type Lesekarte = ReturnType<typeof erstelleLesekarte>
