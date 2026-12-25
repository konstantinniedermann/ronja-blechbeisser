// Behelf, bis die echten Karten da sind (Task 2): Namen, Bilder und Texte zu den Testinhalten.
import { KARTEN } from '../../src/daten/index.ts'
import { setzeTextquelle, inhalt } from '../../src/ui/inhalt.ts'
import type { Baustein, KarteDef, Seltenheit, Textzeile } from '../../src/sim/typen.ts'
import { schadenGerechnet, schutzGerechnet, zahlWert } from '../../src/sim/rechnen.ts'
import '../sim/hilfe-kampf.ts'

const NAMEN: Record<string, [string, string, string, Seltenheit?, KarteDef['bild']['hund']?]> = {
  schnapper: ['Schnapper', 'biss', 'zahn', 'start'],
  ducken: ['Ducken', 'liegen', 'schutz', 'start'],
  pirouette: ['Pirouette', 'pirouette', 'pirouette', 'start'],
  anlauf: ['Anlauf', 'lauf', 'schwung', 'start'],
  doppelschnapper: ['Doppelschnapper', 'biss', 'art_angriff', 'klein'],
  rempler: ['Rempler', 'stampfen', 'wucht', 'klein'],
  wadenbeisser: ['Wadenbeisser', 'biss', 'zustand_matt', 'klein'],
  schnueffeln: ['Schnüffeln', 'graben', 'nase', 'klein'],
  deckenburg: ['Deckenburg', 'schmusen', 'zustand_decke', 'mittel'],
  nichtZuBremsen: ['Nicht zu bremsen', 'lauf', 'zustand_nichtZuBremsen', 'selten'],
  rufHera: ['Ruf: Hera', 'wurf', 'baelle', 'mittel', 'hera'],
  rufTschiggi: ['Ruf: Tschiggi', 'graben', 'schaufel', 'mittel', 'tschiggi'],
  schraube: ['Schraube', 'sitz', 'art_schrott'],
  verfilzt: ['Verfilzt', 'liegen', 'art_fluch'],
}
for (const [id, [name, pose, symbol, selten, hund]] of Object.entries(NAMEN)) {
  const d = KARTEN[id]!
  KARTEN[id] = { ...d, name, selten: selten ?? d.selten, bild: { pose, symbol, ...(hund ? { hund } : {}) } }
}

const t = (text: string) => ({ art: 'text' as const, text })
setzeTextquelle({
  ...inhalt(),
  begriff: (id) => ({
    name: id,
    text: 'Fängt Schaden ab, bevor er auf die Kraft geht. Verfällt zu Beginn deines nächsten Zugs.',
  }),
  kartentext(was, plus = false, l, ziel) {
    const d = KARTEN[was.id]!
    const g = l?.kampf?.gegner.find((o) => o.nr === ziel)
    const zeile = (b: Baustein): Textzeile => {
      if (b.t === 'entladen')
        return [{ art: 'begriff', id: 'entladen', text: 'Entladen' }, t(': '), ...b.tu.flatMap(zeile)]
      if (!('wert' in b) || !b.wert) return [t('Wähle eine Karte.')]
      const basis = zahlWert(l ?? null, b.wert, plus)
      const wert =
        b.t === 'schaden'
          ? schadenGerechnet(l ?? null, basis, g)
          : b.t === 'schutz'
            ? schutzGerechnet(l ?? null, basis)
            : basis
      const wort = b.t === 'zustand' ? b.z : b.t
      return [
        { art: 'zahl', wert, basis },
        t(' '),
        b.t === 'schaden'
          ? t('Schaden.')
          : { art: 'begriff', id: wort, text: wort[0]!.toUpperCase() + wort.slice(1) },
      ]
    }
    return d.tu.length ? d.tu.map(zeile) : [[{ art: 'begriff', id: 'unspielbar', text: 'Unspielbar' }]]
  },
  kurzzahl(was, plus = false, l, ziel) {
    const flach = (tu: Baustein[]): Baustein[] => tu.flatMap((b) => (b.t === 'entladen' ? b.tu : [b]))
    const b = flach(KARTEN[was.id]!.tu).find(
      (x) =>
        x.t === 'schaden' || x.t === 'schutz' || x.t === 'schwung' || x.t === 'ziehen' || x.t === 'zustand',
    )
    if (!b || !('wert' in b) || !b.wert) return null
    const basis = zahlWert(l ?? null, b.wert, plus)
    const g = l?.kampf?.gegner.find((o) => o.nr === ziel)
    return {
      art: b.t as 'schaden',
      basis,
      wert:
        b.t === 'schaden'
          ? schadenGerechnet(l ?? null, basis, g)
          : b.t === 'schutz'
            ? schutzGerechnet(l ?? null, basis)
            : basis,
      mal: b.t === 'schaden' && b.mal ? b.mal.n : 1,
      ...(b.t === 'zustand' ? { z: b.z } : {}),
    }
  },
})
