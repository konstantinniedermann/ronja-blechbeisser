import { defineConfig, devices } from '@playwright/test'

// BLECH_URL prüft die veröffentlichte Seite, BLECH_PORT trennt parallele Worktrees. Gebaut wird vorher (tools/e2e.mjs).
const port = Number(process.env.BLECH_PORT ?? 4173)
const extern = process.env.BLECH_URL?.replace(/\/*$/, '/')
const url = extern ?? `http://localhost:${port}/ronja-blechbeisser/`
// Im Alltag prüft Chromium alles ausser den ganzen Läufen und WebKit nur, was dort erfahrungsgemäss anders ist oder jeden Lauf trägt.
// BLECH_ALLES=1 (in `make abnahme`) prüft beides ganz, ebenso ein Lauf gegen die veröffentlichte Seite.
const alles = Boolean(process.env.BLECH_ALLES ?? extern)
// Die ganzen Läufe brauchen mehr als die Hälfte der Zeit. Im Alltag laufen sie nur, wenn sie genannt sind (tools/e2e.mjs).
const LAEUFE = /\/laeufe\.spec\.ts$/
const mitLaeufen = alles || Boolean(process.env.BLECH_LAEUFE)
const WEBKIT = /\/(abnahme|attribute|fenster|offline|seltenheit|start|zusammenspiel)\.spec\.ts$/
const handy = { viewport: { width: 390, height: 844 }, hasTouch: true }

export default defineConfig({
  testDir: 'tests/e2e',
  // Wird bei jedem Lauf geleert; die Bilder aus tools/schau.mjs liegen daneben.
  outputDir: 'test-results/e2e',
  fullyParallel: true,
  workers: 3,
  // Ein hängender Browser soll schnell auffallen; lange Tests setzen ihre Grenze selbst.
  timeout: 45_000,
  forbidOnly: Boolean(process.env.BLECH_STRENG),
  // Übersprungenes macht den Lauf rot, siehe tools/streng.ts.
  reporter: [['list'], ['./tools/streng.ts']],
  use: {
    baseURL: url,
    // Sonst liefe der Service Worker an `page.route` der Tests vorbei; offline.spec.ts lässt ihn zu.
    serviceWorkers: 'block',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      ...(mitLaeufen ? {} : { testIgnore: LAEUFE }),
      use: { ...devices['Desktop Chrome'], ...handy },
    },
    {
      name: 'webkit',
      ...(alles ? {} : { testMatch: WEBKIT }),
      use: { ...devices['Desktop Safari'], ...handy },
    },
  ],
  webServer: extern
    ? undefined
    : {
        // Mehrere Prüfserver nebeneinander sind gewollt, jeder mit eigenem Port. Vite liesse sonst nur einen zu.
        command: `npm run preview -- --port ${port} --strictPort --bypass-lock`,
        url,
        reuseExistingServer: false,
      },
})
