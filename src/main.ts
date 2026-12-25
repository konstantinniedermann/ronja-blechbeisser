import './ui/stil/grund.css'
import './ui/stil/karte.css'
import { meldeOffline } from './ui/offline.ts'
import { TITEL } from './ui/texte.ts'

const titel = document.createElement('main')
titel.className = 'titel'
const name = document.createElement('h1')
const untertitel = document.createElement('small')
untertitel.textContent = TITEL.untertitel
name.append(`${TITEL.name} `, untertitel)
const satz = document.createElement('p')
satz.textContent = TITEL.baustelle
titel.append(name, satz)
document.getElementById('app')!.append(titel)
document.documentElement.dataset.bau = __BAU__

if (import.meta.env.PROD) meldeOffline()
