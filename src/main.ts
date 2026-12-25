import './ui/stil/grund.css'
import './ui/stil/karte.css'
import './ui/stil/rahmen.css'
import './ui/stil/orte.css'
import './ui/stil/menue.css'
import { starteApp } from './ui/app.ts'
import { meldeOffline } from './ui/offline.ts'

document.documentElement.dataset.bau = __BAU__
starteApp(document.getElementById('app')!)

if (import.meta.env.PROD) meldeOffline()
