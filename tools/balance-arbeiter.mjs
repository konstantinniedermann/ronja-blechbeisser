// Arbeiter von balance.mjs: nimmt Aufträge an, bis keiner mehr kommt.
import { parentPort } from 'node:worker_threads'
import { messe, messePaar } from './balance-lauf.mjs'

parentPort.on('message', (auftraege) =>
  parentPort.postMessage(auftraege.map((a) => (a.paar ? messePaar(a) : messe(a)))),
)
