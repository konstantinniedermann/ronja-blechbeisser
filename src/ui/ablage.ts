// Wo gespeichert wird. Ein Testlauf (`?test`) bekommt eigene Schlüssel und berührt den echten Spielstand nie.
export type Ablage = Pick<Storage, 'getItem' | 'setItem'>

const VORSATZ = 'ronja-blechbeisser:'
const teste = (k: string) => k.replace(VORSATZ, `${VORSATZ}test:`)

/** Der Zugriff auf localStorage kann werfen, darum erst beim Gebrauch. */
export const ablageFuer = (test: boolean) => (): Ablage => {
  const echt = localStorage
  if (!test) return echt
  return { getItem: (k) => echt.getItem(teste(k)), setItem: (k, v) => echt.setItem(teste(k), v) }
}
