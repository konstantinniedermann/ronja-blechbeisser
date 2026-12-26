// Probekarten für die Anzeigen der sechs Hunde. Die echten stehen in src/daten/hunde und ändern sich.
import {
  gib,
  holen,
  kurzschluss,
  je,
  rempeln,
  schaden,
  schutz,
  vergraben,
  z,
} from '../../src/daten/bausteine.ts'
import { HELDEN, KARTEN, RELIKTE } from '../../src/daten/index.ts'
import type { Baustein, HeldId, KarteDef } from '../../src/sim/typen.ts'

function karte(id: string, name: string, held: HeldId, tu: Baustein[], mehr: Partial<KarteDef> = {}): void {
  KARTEN[id] = {
    ...{ id, name, held, tu, art: 'angriff', selten: 'klein', kosten: 1 },
    // Bilder von Ronja gibt es sicher.
    bild: { pose: 'biss', hund: 'ronja' },
    ...mehr,
  } as KarteDef
}
karte('pRempler', 'Probestoss', 'gaius', [rempeln(schaden(je('wucht', 1)))])
karte('pBall', 'Probeball', 'hera', [schaden(z(5))], { rueckweg: [schaden(z(3))] })
karte('pHolen', 'Probepfiff', 'hera', [holen()], { art: 'trick', kosten: 0 })
karte('pNass', 'Probeguss', 'yuki', [gib('nass', z(3), 'alle')], { art: 'trick' })
karte('pFunke', 'Probefunke', 'yuki', [kurzschluss(z(2))])
karte('pFrost', 'Probefrost', 'ivy', [gib('frost', z(3), 'eins')], { art: 'trick', kosten: 0 })
karte('pEcho', 'Proberuf', 'ava', [schaden(z(6)), schutz(z(3))], { echo: true, kosten: 0 })
karte('pGraben', 'Probeloch', 'tschiggi', [vergraben(z(1))], { art: 'trick', kosten: 0 })
karte('pTief', 'Probehieb', 'tschiggi', [schaden(z(8))], { vergraebtSich: true })

RELIKTE.pRaureif = {
  ...{ id: 'pRaureif', name: 'Probereif', stufe: 'klein' },
  haken: [{ wann: 'getroffen', tu: [gib('frost', z(1), 'eins')] }],
}

for (const [id, name] of Object.entries({
  gaius: 'Gaius',
  hera: 'Hera',
  yuki: 'Yuki',
  ivy: 'Ivy',
  ava: 'Ava',
  tschiggi: 'Tschiggi',
}) as [HeldId, string][])
  HELDEN[id] ??= {
    ...{ id, name, kraft: 72, deck: ['ducken'], relikt: 'trinknapf', spruch: '', mechanik: '' },
    ...(id === 'gaius' ? { regeln: { schutzBleibt: 10 } } : {}),
  }
