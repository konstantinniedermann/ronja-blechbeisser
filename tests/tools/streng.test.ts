import type { FullResult, TestCase } from '@playwright/test/reporter'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import Streng, { strengeEinheiten } from '../../tools/streng.ts'

const gemeldet = () => vi.mocked(console.log).mock.calls.join('\n')
let code: typeof process.exitCode
beforeEach(() => {
  code = process.exitCode
  vi.spyOn(console, 'log').mockImplementation(() => {})
})
afterEach(() => {
  process.exitCode = code
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

async function browserlauf(outcome: string, grund = '', status = 'passed') {
  const streng = new Streng()
  streng.onTestEnd({
    title: 'Probe',
    outcome: () => outcome,
    parent: { project: () => ({ name: 'webkit' }) },
    annotations: grund ? [{ type: 'skip', description: grund }] : [],
  } as unknown as TestCase)
  return (await streng.onEnd({ status } as FullResult)).status
}

it('Playwright: Übersprungenes macht den Lauf rot, Bestandenes nicht', async () => {
  expect(await browserlauf('expected')).toBeUndefined()
  expect(gemeldet()).toBe('')
  expect(await browserlauf('skipped')).toBe('failed')
  expect(gemeldet()).toContain('[webkit] Probe: ohne Grund')
  expect(await browserlauf('skipped', '', 'timedout')).toBe('timedout')
})

it('Playwright: nur lokal Prüfbares darf mit BLECH_URL ausfallen, sonst nicht', async () => {
  vi.stubEnv('BLECH_URL', '')
  expect(await browserlauf('skipped', 'prüft nur den lokalen Stand')).toBe('failed')
  vi.stubEnv('BLECH_URL', 'https://x.example/')
  expect(await browserlauf('skipped', 'prüft nur den lokalen Stand')).toBeUndefined()
  expect(await browserlauf('skipped', 'anderer Grund')).toBe('failed')
})

/** Exit-Code nach einem Lauf mit so vielen übersprungenen Tests */
function einheiten(uebersprungen: number, testNamePattern?: RegExp) {
  process.exitCode = 0
  const melder = strengeEinheiten()
  const tests = Array.from({ length: uebersprungen }, () => ({ fullName: 'Probe' }))
  const datei = { relativeModuleId: 'a.test.ts', children: { allTests: () => tests } }
  melder.onInit!({ config: { testNamePattern } } as never)
  void melder.onTestRunEnd!([datei] as never, [], 'passed')
  return process.exitCode
}

it('Vitest: Übersprungenes macht den Lauf rot, ausser bei einer Auswahl mit -t', () => {
  expect(einheiten(0)).toBe(0)
  expect(einheiten(1, /x/)).toBe(0)
  expect(einheiten(1)).toBe(1)
  expect(gemeldet()).toContain('a.test.ts: Probe')
})
