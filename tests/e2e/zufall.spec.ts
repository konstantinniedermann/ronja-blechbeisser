// Dieselbe Folge wie in Node (tests/sim/zufall.test.ts): Ein weitergegebener Seed gibt auf jedem Gerät denselben Lauf.
import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import ts from 'typescript'
import { ERWARTET, SEED } from '../fixtures/zufall.ts'

const alsModul = (datei: string) => {
  const { outputText } = ts.transpileModule(readFileSync(datei, 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
  })
  return `data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`
}

test('die Ströme liefern im Browser die festgeschriebene Folge', async ({ page }) => {
  const adressen = [alsModul('src/sim/zufall.ts'), alsModul('tests/fixtures/zufall.ts')]
  const folge = await page.evaluate(
    async ([adressen, seed]) => {
      const [zufall, vorlage] = await Promise.all(adressen.map((a) => import(a)))
      return vorlage.probe(zufall, seed)
    },
    [adressen, SEED] as const,
  )
  expect(folge).toEqual(ERWARTET)
})
