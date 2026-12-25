// Ein übersprungener Test ist keine Abnahme. Beide Melder machen den Lauf rot, wenn etwas ausfällt, das nicht auf der
// Liste steht.
import type { FullResult, Reporter, TestCase } from '@playwright/test/reporter'
import type { Reporter as VitestReporter } from 'vitest/node'

/** Was ausfallen darf. Jeder Eintrag braucht einen Grund, warum trotzdem nichts ungeprüft bleibt. */
const ERLAUBT: { grund: string; gilt(t: { browser: string; titel: string; meldung: string }): boolean }[] = [
  {
    grund: 'Die veröffentlichte Seite lässt sich nicht umbauen; dafür gibt es den Lauf ohne BLECH_URL.',
    gilt: (t) => Boolean(process.env.BLECH_URL) && t.meldung === 'prüft nur den lokalen Stand',
  },
]

const melde = (weg: string[]) =>
  console.log(`\nNICHT ABGENOMMEN: ${weg.length} Tests übersprungen oder offen\n- ${weg.join('\n- ')}`)

/** Für playwright.config.ts */
export default class Streng implements Reporter {
  private readonly tests = new Set<TestCase>()

  onTestEnd(test: TestCase): void {
    this.tests.add(test)
  }
  async onEnd(ergebnis: FullResult): Promise<{ status?: FullResult['status'] }> {
    const weg = [...this.tests]
      .filter((t) => t.outcome() === 'skipped')
      .map((t) => ({
        browser: t.parent.project()?.name ?? '',
        titel: t.title,
        meldung: t.annotations.find((a) => a.type === 'skip' || a.type === 'fixme')?.description ?? '',
      }))
      .filter((t) => !ERLAUBT.some((e) => e.gilt(t)))
    if (weg.length === 0) return {}
    melde(weg.map((t) => `[${t.browser}] ${t.titel}: ${t.meldung || 'ohne Grund'}`))
    return { status: ergebnis.status === 'passed' ? 'failed' : ergebnis.status }
  }
}

/** Für vite.config.ts */
export function strengeEinheiten(): VitestReporter {
  let auswahl = false
  return {
    onInit(vitest) {
      // Mit `-t` gilt alles andere als übersprungen: Das ist ein Teillauf mit Absicht.
      auswahl = Boolean(vitest.config.testNamePattern)
    },
    onTestRunEnd(dateien) {
      // `todo` zählt hier als übersprungen.
      const weg = dateien.flatMap((d) =>
        [...d.children.allTests('skipped')].map((t) => `${d.relativeModuleId}: ${t.fullName}`),
      )
      if (auswahl || weg.length === 0) return
      melde(weg)
      process.exitCode = 1
    },
  }
}
