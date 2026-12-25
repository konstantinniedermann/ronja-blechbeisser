import '../../src/ui/stil/grund.css'
import '../../src/ui/stil/karte.css'
import './behelf.ts'
import { el } from '../../src/ui/dom.ts'
import { grosseKarte, kleineKarte } from '../../src/ui/karte.ts'

const app = document.getElementById('app')!
const ids = [
  'schnapper',
  'ducken',
  'pirouette',
  'doppelschnapper',
  'wadenbeisser',
  'deckenburg',
  'nichtZuBremsen',
  'rufHera',
  'rufTschiggi',
  'schraube',
  'verfilzt',
  'schnueffeln',
]
const feld = el('div', {
  klasse: 'scroll',
  stil: { height: '100%', display: 'flex', 'flex-wrap': 'wrap', gap: '12px', padding: '14px' },
})
ids.forEach((id, i) => {
  const k = kleineKarte({ karte: { id, plus: i % 5 === 3 }, tipp: () => {} })
  if (i === 5) k.classList.add('gesperrt')
  if (i === 1) k.classList.add('gewaehlt')
  feld.append(k)
})
for (const id of ['wadenbeisser', 'deckenburg'])
  feld.append(grosseKarte({ karte: { id, plus: id === 'deckenburg' }, kosten: 1 }))
app.append(feld)
