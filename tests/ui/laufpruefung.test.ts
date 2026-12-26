// Die Grenzen der Laufprüfung dürfen nie einen echten Lauf treffen: Jeder Zustand gespielter Läufe geht durch.
import { expect, it } from 'vitest'
import { GEBIETE } from '../../src/daten/index.ts'
import { SCHALTERLISTE } from '../../src/daten/schalter.ts'
import { zufallsbot } from '../../src/sim/bots/zufallsbot.ts'
import { erlaubt, neuerLauf, tageslauf, tu, weiterHinauf } from '../../src/sim/lauf.ts'
import type { Lauf } from '../../src/sim/typen.ts'
import { pruefeLauf } from '../../src/ui/laufpruefung.ts'
import { frist } from '../../tools/grenzen.ts'

function spiele(l: Lauf, name: string, bisEndlos = 0): Lauf {
  const bot = zufallsbot(name, 0.95)
  while (erlaubt(l).length > 0 && (l.endlos ?? 0) <= bisEndlos) {
    l = tu(l, bot.waehle(l)).lauf
    const grund = pruefeLauf(JSON.parse(JSON.stringify(l)))
    if (grund !== null) throw new Error(`${name}: ${grund} in ${JSON.stringify(l)}`)
  }
  return l
}
const alle = SCHALTERLISTE.map((s) => s.id)
const stark = (l: Lauf, kraft = 3000): Lauf => ({ ...l, kraft, maxKraft: kraft })

it('gewöhnliche Läufe auf jeder Stufe, mit Schaltern und am Tag', { timeout: frist(60_000) }, () => {
  for (let i = 0; i < 24; i++) {
    const wahl = { seed: `P${i}`, held: 'ronja' as const, stufe: i % 6, frei: [] }
    spiele(neuerLauf(wahl), `P${i}`)
    spiele(
      neuerLauf({
        ...wahl,
        schalter: alle,
        gebiete: Object.values(GEBIETE).flatMap((x) => (x.haken ? [x.id] : [])),
      }),
      `S${i}`,
    )
    spiele(tageslauf(`tag-2027-05-${i}`, i % 2 === 0), `T${i}`)
  }
})

it('bis tief in den Endlos', { timeout: frist(60_000) }, () => {
  for (let i = 0; i < 6; i++) {
    const oben = spiele(stark(neuerLauf({ seed: `E${i}`, held: 'ronja', stufe: 5, frei: [] })), `E${i}`)
    expect(oben.phase).toBe('sieg')
    const weit = spiele(stark(weiterHinauf(oben), 50_000), `E${i}`, 5)
    expect(pruefeLauf(weit)).toBeNull()
  }
})
