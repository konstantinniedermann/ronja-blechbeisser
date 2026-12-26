// Welche Ortsbilder es beim Bauen gibt. So weiss das Spiel ohne Nachfrage beim Server, ob ein Hund ein eigenes hat.
import { readdirSync } from 'node:fs'
import { join } from 'node:path'

export const ortsbilder = (wurzel: string): string[] =>
  readdirSync(join(wurzel, 'public/assets/orte'))
    .filter((d) => d.endsWith('.webp'))
    .map((d) => d.slice(0, -'.webp'.length))
    .sort()
