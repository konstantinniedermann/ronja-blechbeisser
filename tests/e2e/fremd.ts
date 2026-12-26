import type { TestInfo } from '@playwright/test'

/** Für `test.skip(...nurLokal)`: Diese Prüfung sieht nur den lokalen Stand an, nicht die Seite unter BLECH_URL. */
export const nurLokal: [boolean, string] = [Boolean(process.env.BLECH_URL), 'prüft nur den lokalen Stand']

/** Tests mit diesem Zeichen laufen auch gegen die Seite unter BLECH_URL. */
export const AUCH_LIVE = { tag: '@live' }
/** Dasselbe für Dateien, in denen einzelne Tests AUCH_LIVE tragen: `test.beforeEach(({}, info) => …)` */
export const nurLokalAusser = (info: TestInfo): [boolean, string] => [
  nurLokal[0] && !info.tags.includes(AUCH_LIVE.tag),
  nurLokal[1],
]
