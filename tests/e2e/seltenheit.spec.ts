// Seltenheit und «+» auf einen Blick: Rahmen, Schild und Wort in Hand, Listen und Fenstern.
import { KARTEN, RELIKTE } from '../../src/daten/index.ts'
import { KARTE, RELIKTTEXT } from '../../src/ui/texte.ts'
import { expect, test } from './muster.ts'

const HAND = ['schnapper+', 'wadenbeisser', 'wirbelwind+', 'nichtZuBremsen', 'kuschelkoenigin+']
const STUFEN = ['kuscheldecke', 'tennisball', 'discokugel', 'goldzahn', 'batterie']

test('das Schild mit «+» steht genau auf ausgebauten Karten, klein und gross', async ({ kampf }) => {
  const { page } = kampf
  await page.setViewportSize({ width: 360, height: 640 })
  await kampf.oeffne({ hand: HAND, gegner: ['waschmaschine'] })
  for (const [i, wer] of HAND.entries()) {
    const id = wer.replace('+', '')
    const plus = wer.endsWith('+') ? 1 : 0
    const { selten } = KARTEN[id]!
    await expect(kampf.karte(i)).toHaveClass(new RegExp(`selten-${selten}\\b`))
    await expect(kampf.karte(i).locator('.karte-schild')).toHaveCount(plus)
    await page.keyboard.press(String(i + 1))
    await expect(kampf.lesekarte).toHaveAttribute('data-karte', id)
    await expect(kampf.lesekarte.locator('.karte-schild')).toHaveCount(plus)
    await expect(kampf.lesekarte.locator('.karte-leiste')).toContainText(KARTE.selten[selten])
    await page.keyboard.press('Escape')
  }
})

test('das Schild verdeckt auf keiner Karte Kosten, Zahlen, Bildsymbol oder Artsymbol', async ({
  page,
  kampf,
}) => {
  await page.setViewportSize({ width: 360, height: 640 })
  const zug = Object.values(KARTEN).flatMap((k) =>
    k.art === 'fluch' || k.art === 'schrott' ? [] : [`${k.id}+`],
  )
  await kampf.oeffne({ hand: ['ducken'], gegner: ['waschmaschine'], zug })
  await page.locator('.k-stapel.zug').tap()
  const karten = page.getByRole('dialog').locator('.karte')
  await expect(karten).toHaveCount(zug.length)
  const verdeckt = await karten.evaluateAll((alle) =>
    alle.flatMap((k) => {
      const s = k.querySelector('.karte-schild')!.getBoundingClientRect()
      return [
        ...k.querySelectorAll('.karte-kosten, .karte-wirkung, .karte-symbol, .karte-zeichen, .karte-name'),
      ].flatMap((e) => {
        const r = e.getBoundingClientRect()
        const breit = Math.min(s.right, r.right) - Math.max(s.left, r.left)
        const hoch = Math.min(s.bottom, r.bottom) - Math.max(s.top, r.top)
        // Ein Pixel Rand darf sich berühren.
        return breit > 1 && hoch > 1 ? [`${(k as HTMLElement).dataset.karte}: ${e.className}`] : []
      })
    }),
  )
  expect(verdeckt).toEqual([])
})

test('Relikte im Kampf tragen den Rahmen ihrer Stufe, das Fenster nennt sie', async ({ page, kampf }) => {
  await kampf.oeffne({ hand: ['ducken'], gegner: ['waschmaschine'], relikte: STUFEN })
  for (const id of STUFEN) {
    const { stufe } = RELIKTE[id]!
    const kachel = page.locator(`[data-relikt=${id}]`)
    await expect(kachel.locator(`.reliktrahmen.stufe-${stufe}`)).toHaveCount(1)
    await kachel.click()
    await expect(page.getByRole('dialog')).toContainText(RELIKTTEXT[stufe])
    await page.keyboard.press('Escape')
  }
})
