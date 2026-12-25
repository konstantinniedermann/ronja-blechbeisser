// Baut und prüft das Spiel in Chromium und WebKit: node tools/e2e.mjs [Argumente für Playwright, z. B. start.spec.ts]
// BLECH_PORT legt den Port fest. BLECH_URL prüft eine veröffentlichte Seite, ohne Bau und eigenen Server.
import { spawnSync } from 'node:child_process'

const lauf = (befehl, ...argumente) => spawnSync(befehl, argumente, { stdio: 'inherit' }).status === 0
const eigene = process.argv.slice(2)
const extern = process.env.BLECH_URL

if (!extern && !lauf('npm', 'run', 'build', '--silent')) process.exit(1)
// Musterseite für kampf.spec.ts: einzelne Kämpfe mit fester Hand. Sie liegt neben dem Spiel und wird nie ausgeliefert.
const muster = ['--config', 'tests/muster/vite.config.ts', '--logLevel', 'error']
if (!extern && !lauf('npx', 'vite', 'build', ...muster)) process.exit(1)
const gut = lauf('npx', 'playwright', 'test', ...eigene)
// Ohne Bau sagt der Lauf nichts über den lokalen Stand, mit Auswahl nichts über den Rest.
const was = extern
  ? 'Veröffentlichte Seite, keine Abnahme:'
  : eigene.length
    ? 'Teillauf, keine Abnahme:'
    : 'Browserprüfung'
console.log(`${was} ${gut ? 'bestanden' : 'NICHT bestanden'}`)
process.exit(gut ? 0 : 1)
