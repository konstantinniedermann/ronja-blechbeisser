import type { HeldId } from '../../../sim/typen.ts'
import { zeichen as ava } from './ava.ts'
import type { Zeichenbau } from './bau.ts'
import { zeichen as gaius } from './gaius.ts'
import { zeichen as hera } from './hera.ts'
import { zeichen as ivy } from './ivy.ts'
import { zeichen as ronja } from './ronja.ts'
import { zeichen as tschiggi } from './tschiggi.ts'
import { zeichen as yuki } from './yuki.ts'

export const HUNDEZEICHEN: Record<HeldId, Zeichenbau> = { ronja, gaius, hera, yuki, ivy, ava, tschiggi }
