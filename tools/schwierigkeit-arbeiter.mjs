// Arbeiter von schwierigkeit.mjs: sammelt Decks oder misst mit denen, die er beim Start bekommen hat.
import { parentPort, workerData } from 'node:worker_threads'
import { messe, sammle } from './schwierigkeit-lauf.mjs'

parentPort.on('message', (auftraege) =>
  parentPort.postMessage(auftraege.map((a) => (workerData ? messe(a, workerData) : sammle(a)))),
)
