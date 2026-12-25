import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { bauKennung } from '../../tools/bau-kennung.ts'

let wurzel: string
const schreibe = (pfad: string, inhalt: string) => {
  mkdirSync(dirname(join(wurzel, pfad)), { recursive: true })
  writeFileSync(join(wurzel, pfad), inhalt)
}
beforeEach(() => {
  wurzel = mkdtempSync(join(tmpdir(), 'bau-'))
})
afterEach(() => {
  rmSync(wurzel, { recursive: true, force: true })
})

describe('bauKennung', () => {
  it('kommt ohne die Quellordner aus', () => {
    expect(bauKennung(wurzel)).toMatch(/^[0-9a-f]{16}$/)
  })

  it.each(['src/sim/kampf.ts', 'src/daten/karten/ronja.ts'])('ändert sich mit %s', (pfad) => {
    schreibe(pfad, 'a')
    const vorher = bauKennung(wurzel)
    expect(bauKennung(wurzel)).toBe(vorher)
    schreibe(pfad, 'b')
    expect(bauKennung(wurzel)).not.toBe(vorher)
  })

  it('bleibt gleich bei Änderungen an Oberfläche und Bots', () => {
    const vorher = bauKennung(wurzel)
    schreibe('src/ui/app.ts', 'a')
    schreibe('src/sim/bots/suche.ts', 'a')
    expect(bauKennung(wurzel)).toBe(vorher)
  })
})
