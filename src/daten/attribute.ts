// Attribute: Eigenschaften, die eine Maschine in einem Kampf leichter, schwerer oder für die anderen nützlich machen.
// Bis zu zwei stehen vor ihrem Namen. Welche zu wem passen, sagt passtAttribut in sim/attribute.ts.
import type { AttributDef } from '../sim/typen.ts'
import { panzer, setz } from './maschinen/bau.ts'

export const ATTRIBUTLISTE: readonly AttributDef[] = [
  { id: 'verbeult', stamm: 'verbeult', art: 'schwach', kraft: 0.8 },
  { id: 'stumpf', stamm: 'stumpf', art: 'schwach', schaden: 0.8 },
  // Je Treffer statt in Prozent: So lohnen sich viele kleine Treffer, und es ist nicht dasselbe wie verbeult.
  { id: 'rostig', stamm: 'rostig', art: 'schwach', trefferPlus: 2 },
  { id: 'traege', stamm: 'träg', grundform: 'träge', art: 'schwach', wartet: true, gegen: ['wacklig'] },
  { id: 'wacklig', stamm: 'wacklig', art: 'schwach', start: { zustaende: { matt: 3 } } },
  { id: 'undicht', stamm: 'undicht', art: 'schwach', rundenende: [{ t: 'verlust', n: 3 }] },

  { id: 'robust', stamm: 'robust', art: 'stark', kraft: 1.2, gegen: ['verbeult'] },
  { id: 'scharf', stamm: 'scharf', art: 'stark', schaden: 1.15, gegen: ['stumpf', 'wacklig'] },
  { id: 'gepanzert', stamm: 'gepanzert', art: 'stark', start: { schutz: 10 }, gegen: ['rostig'] },
  { id: 'ueberhitzt', stamm: 'überhitzt', art: 'stark', rundenende: [setz('biss', 1)], gegen: ['stumpf'] },
  { id: 'stachlig', stamm: 'stachlig', art: 'stark', start: { zustaende: { struppig: 2 } } },
  { id: 'geoelt', stamm: 'geölt', art: 'stark', start: { zustaende: { erholung: 5 } }, gegen: ['undicht'] },

  { id: 'fuersorglich', stamm: 'fürsorglich', art: 'gruppe', rundenende: [panzer(5, 'andere')] },
  { id: 'anfeuernd', stamm: 'anfeuernd', art: 'gruppe', rundenende: [setz('biss', 1, 'andere')] },
  {
    id: 'reparierend',
    stamm: 'reparierend',
    art: 'gruppe',
    rundenende: [{ t: 'heilen', n: 4, ziel: 'andere' }],
  },
  { id: 'schuetzend', stamm: 'schützend', art: 'gruppe', startAndere: { schutz: 8 } },
]
