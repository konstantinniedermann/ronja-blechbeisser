// Jeder Klang und jedes Stück mit den echten Browsern: gerechnet im OfflineAudioContext, ausgepackt wie im Spiel.
import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import ts from 'typescript'
import { KLANG_NAMEN } from '../../src/audio/klaenge.ts'
import { SCHNITTE } from '../../src/audio/musik.ts'

const alsModul = (datei: string) => {
  const { outputText } = ts.transpileModule(readFileSync(datei, 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
  })
  return `data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`
}

test('jeder Klang ist hörbar, übersteuert nicht und endet vor 2.5 s', async ({ page }) => {
  const werte = await page.evaluate(
    async ([adresse, namen]) => {
      const { spieleKlang, ausgang } = await import(adresse)
      const rate = 44_100
      const miss = async (name: string, staerke: number, mitAusgang: boolean) => {
        const ctx = new OfflineAudioContext(1, rate * 3, rate)
        spieleKlang(ctx, mitAusgang ? ausgang(ctx) : ctx.destination, name, { staerke })
        const daten = (await ctx.startRendering()).getChannelData(0)
        let spitze = 0
        let zuletzt = 0
        for (let i = 0; i < daten.length; i++) {
          const a = Math.abs(daten[i]!)
          if (a > spitze) spitze = a
          if (a > 0.001) zuletzt = i
        }
        return { spitze, dauer: zuletzt / rate }
      }
      const aus = []
      for (const name of namen)
        for (const staerke of [1, 10])
          for (const mitAusgang of [false, true])
            aus.push({ name, staerke, mitAusgang, ...(await miss(name, staerke, mitAusgang)) })
      return aus
    },
    [alsModul('src/audio/klaenge.ts'), KLANG_NAMEN as readonly string[]] as [string, readonly string[]],
  )
  expect(werte).toHaveLength(KLANG_NAMEN.length * 4)
  expect(werte.filter((w) => !(w.spitze > 0.03 && w.spitze < 1 && w.dauer < 2.5))).toEqual([])
})

test('jedes Stück lässt sich laden und auspacken, die Schleife liegt darin', async ({ page }) => {
  await page.goto('./')
  const dauern = await page.evaluate(async (namen) => {
    const aus: Record<string, number> = {}
    for (const n of namen) {
      const daten = await (await fetch(`assets/musik/${n}.m4a`)).arrayBuffer()
      aus[n] = (await new OfflineAudioContext(1, 1, 44_100).decodeAudioData(daten)).duration
    }
    return aus
  }, Object.keys(SCHNITTE))
  for (const [name, { ab, bis, blende }] of Object.entries(SCHNITTE)) {
    expect(ab, name).toBeGreaterThanOrEqual(blende)
    expect(dauern[name], name).toBeGreaterThan(bis)
  }
})

// Gerechnet ohne Lautsprecher: Die Naht liegt bei `bis - ab`, gut 41 s nach dem Beginn.
test('die Schleife läuft ohne Loch über die Naht', async ({ page }) => {
  const { ab, bis } = SCHNITTE.garten
  const naht = bis - ab
  const { leiseste, mitte } = await page.evaluate(
    async ([adresse, datei, naht]) => {
      const { erstelleMusik } = await import(adresse)
      const rate = 22_050
      const ctx = new OfflineAudioContext(1, Math.ceil((naht + 4) * rate), rate)
      const bytes = Uint8Array.from(atob(datei), (z) => z.charCodeAt(0))
      let ausgepackt = () => {}
      const fertig = new Promise<void>((ok) => (ausgepackt = ok))
      const packe = ctx.decodeAudioData.bind(ctx)
      ctx.decodeAudioData = (d) => packe(d).finally(() => setTimeout(ausgepackt))
      erstelleMusik(ctx, ctx.destination, async () => new Response(bytes)).setze('garten')
      await fertig
      const daten = (await ctx.startRendering()).getChannelData(0)
      /** Lautheit je 100 ms zwischen zwei Zeitpunkten */
      const fenster = (von: number, bis: number) => {
        const aus: number[] = []
        for (let t = von; t + 0.1 <= bis; t += 0.1) {
          const teil = daten.subarray(Math.round(t * rate), Math.round((t + 0.1) * rate))
          aus.push(Math.sqrt(teil.reduce((s, x) => s + x * x, 0) / teil.length))
        }
        return aus.sort((a, b) => a - b)
      }
      const alle = fenster(2, naht + 3)
      return { leiseste: fenster(naht - 1, naht + 1)[0]!, mitte: alle[Math.floor(alle.length / 2)]! }
    },
    [alsModul('src/audio/musik.ts'), readFileSync('public/assets/musik/garten.m4a', 'base64'), naht] as [
      string,
      string,
      number,
    ],
  )
  expect(mitte).toBeGreaterThan(0.01)
  expect(leiseste).toBeGreaterThan(mitte * 0.25)
})
