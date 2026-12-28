// Verteilt Aufträge auf Arbeiter und gibt die Ergebnisse in der Reihenfolge der Aufträge zurück.
import { availableParallelism } from 'node:os'
import { Worker } from 'node:worker_threads'

/** Höchstens 6, damit der Rechner bedienbar bleibt */
export const HOECHSTENS_ARBEITER = 6

/** `datei`: Arbeiter, der eine Liste von Aufträgen bekommt und die Liste der Ergebnisse zurückschickt.
 * `daten`: was jeder Arbeiter beim Start als workerData erhält. */
export function rechne(datei, auftraege, { arbeiter, stapel, daten }) {
  const anzahl = Math.min(arbeiter, HOECHSTENS_ARBEITER, Math.max(1, availableParallelism() - 1))
  const ergebnisse = []
  let naechster = 0
  return new Promise((gut, schlecht) => {
    let offen = anzahl
    for (let i = 0; i < anzahl; i++) {
      const w = new Worker(new URL(datei, import.meta.url), { workerData: daten })
      const gib = () => {
        if (naechster >= auftraege.length) {
          w.terminate()
          if (--offen === 0) gut(ergebnisse.flat())
          return
        }
        const von = naechster
        naechster += stapel
        w.once('message', (r) => {
          ergebnisse[von / stapel] = r
          gib()
        })
        w.postMessage(auftraege.slice(von, von + stapel))
      }
      w.on('error', schlecht)
      gib()
    }
  })
}
