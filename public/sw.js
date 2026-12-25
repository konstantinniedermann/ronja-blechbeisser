// Service Worker: Nach dem ersten Laden ist das Spiel offline spielbar. Version und Dateilisten samt Inhalts-Hash
// trägt der Build ein (tools/offline-plugin.ts).
//
// Der Kern (Code, Stile, Startseite) wird bei der Installation geholt, ganz oder gar nicht. Bilder und danach Musik
// folgen im Hintergrund, wenn die Seite es meldet (src/ui/offline.ts). Das Spiel wartet nie darauf.
//
// Jede Fassung hat ihren eigenen Cache. Eine neue gilt ab dem nächsten Laden der Seite, neu geladen wird nie von
// selbst. Alte Caches bleiben, bis die neue Fassung vollständig ist und keine andere Seite mehr offen steht.
//
// Grundsatz: Kein Fehler im Cache darf je eine Antwort verhindern.
const STAND = { version: '', kern: [], rest: [] }

// Auf derselben Domain liegen andere Spiele: Angefasst wird nur, was so beginnt.
const PRAEFIX = 'ronja-blechbeisser-offline-'
const CACHE = PRAEFIX + STAND.version
/** So viele Dateien werden gleichzeitig geholt, damit das Spiel nebenher Platz hat. */
const GLEICHZEITIG = 4
/** So oft wird eine Datei des Kerns verlangt, mit wachsender Pause dazwischen (ms). */
const VERSUCHE = 3
const PAUSE = 500
const HASHES = new Map([...STAND.kern, ...STAND.rest])

const adresse = (pfad) => new URL(pfad, self.registration.scope).href
const schluessel = (pfad, hash) => adresse(pfad) + '?h=' + hash
const pfadVon = (url) => url.slice(self.registration.scope.length).split(/[?#]/)[0]
const eigene = async () => (await self.caches.keys()).filter((n) => n.startsWith(PRAEFIX))

/** Sucht in den genannten Caches. Ein Cache, der nicht antwortet, gilt wie einer ohne die Datei. */
async function suche(namen, url, genau) {
  for (const cacheName of namen) {
    const da = await self.caches
      .match(url, { cacheName, ignoreSearch: !genau, ignoreVary: true })
      .catch(() => undefined)
    if (da) return da
  }
}

async function hole(url, zwischenspeicher) {
  const antwort = await fetch(url, { cache: zwischenspeicher })
  if (!antwort.ok) throw new Error(url + ': ' + antwort.status)
  const inhalt = await antwort.arrayBuffer()
  const summe = new Uint8Array(await self.crypto.subtle.digest('SHA-256', inhalt))
  const hash = Array.from(summe.slice(0, 8), (b) => b.toString(16).padStart(2, '0')).join('')
  return { hash, antwort: new Response(inhalt, { headers: antwort.headers }) }
}

/** Holt eine Datei, die genau zum Hash passt, oder scheitert. */
async function holePassend(pfad, hash) {
  // Zuerst dieselbe Adresse wie das Spiel (meist reicht eine Rückfrage), sonst an allem vorbei.
  let geholt = await hole(adresse(pfad), 'no-cache')
  if (geholt.hash !== hash) geholt = await hole(schluessel(pfad, hash), 'reload')
  // Passt es immer noch nicht, ist die Veröffentlichung halb.
  if (geholt.hash !== hash) throw new Error(pfad + ' passt nicht zur Version')
  return geholt.antwort
}

/** Legt eine Datei in den neuen Cache: aus einem früheren, wenn unverändert, sonst vom Server. */
async function sichere(cache, [pfad, hash], versuche) {
  const ziel = schluessel(pfad, hash)
  const da = await suche(await eigene(), ziel, true)
  if (da) return cache.put(ziel, da)
  for (let versuch = 1; ; versuch++) {
    try {
      return await cache.put(ziel, await holePassend(pfad, hash))
    } catch (fehler) {
      if (versuch >= versuche) throw fehler
      await new Promise((weiter) => setTimeout(weiter, versuch * PAUSE))
    }
  }
}

/** Arbeitet die Liste der Reihe nach ab, einige Dateien gleichzeitig. */
async function jede(liste, tu) {
  const offen = [...liste]
  const arbeite = async () => {
    for (let datei; (datei = offen.shift());) await tu(datei)
  }
  await Promise.all(Array.from({ length: GLEICHZEITIG }, arbeite))
}

async function installiere() {
  const cache = await self.caches.open(CACHE)
  // Scheitert eine Datei, scheitert die Installation, und die bisherige Fassung bleibt.
  await jede(STAND.kern, (datei) => sichere(cache, datei, VERSUCHE))
  await self.skipWaiting()
}

/** Holt, was vom Rest noch fehlt. Wahr, wenn danach alles da ist; sonst geht es beim nächsten Laden weiter. */
async function ladeRest() {
  const cache = await self.caches.open(CACHE)
  const da = new Set((await cache.keys()).map((k) => k.url))
  let vollstaendig = true
  await jede(
    STAND.rest.filter(([pfad, hash]) => !da.has(schluessel(pfad, hash))),
    (datei) => sichere(cache, datei, 1).catch(() => (vollstaendig = false)),
  )
  return vollstaendig
}

/** Löscht die eigenen Caches früherer Fassungen, wenn sie niemand mehr braucht. */
async function raeume() {
  const alle = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
  if (alle.filter((c) => c.url.startsWith(self.registration.scope)).length > 1) return
  const namen = await eigene()
  // Eine neue Fassung ist unterwegs: Ihr Cache wäre sonst weg.
  if (self.registration.installing || self.registration.waiting) return
  await Promise.all(namen.filter((n) => n !== CACHE).map((n) => self.caches.delete(n)))
}

let laeuft
/** `skript`: Adresse des Codes der Seite. Nur eine Seite dieser Fassung gibt die alten Caches frei. */
async function ladeNach(skript) {
  laeuft ??= ladeRest().finally(() => (laeuft = undefined))
  if ((await laeuft) && HASHES.has(pfadVon(skript))) await raeume()
}

async function ausDemNetz(anfrage, pfad) {
  const hash = HASHES.get(pfad)
  if (hash) {
    try {
      const antwort = await holePassend(pfad, hash)
      const kopie = antwort.clone()
      await self.caches
        .open(CACHE)
        .then((c) => c.put(schluessel(pfad, hash), kopie))
        .catch(() => {})
      return antwort
    } catch {
      // Passt nicht oder kein Netz: wie ohne Service Worker.
    }
  }
  return fetch(anfrage)
}

async function liefere(anfrage, pfad) {
  const da = await suche([CACHE], adresse(pfad))
  if (da) return da
  const fruehere = await eigene().catch(() => [])
  const hash = HASHES.get(pfad)
  // Unverändert, aber noch nicht umgezogen; oder ein Codepaket, das nur eine ältere offene Seite kennt.
  const alt = await suche(fruehere, hash ? schluessel(pfad, hash) : adresse(pfad), Boolean(hash))
  if (alt) return alt
  try {
    return await ausDemNetz(anfrage, pfad)
  } catch (fehler) {
    // Ohne Netz lieber das Bild der letzten Fassung als keines.
    const ersatz = await suche(fruehere, adresse(pfad))
    if (ersatz) return ersatz
    throw fehler
  }
}

self.addEventListener('install', (e) => e.waitUntil(installiere()))
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))
self.addEventListener('message', (e) => {
  if (e.data?.art === 'nachladen') e.waitUntil(ladeNach(String(e.data.skript)).catch(() => {}))
})
self.addEventListener('fetch', (e) => {
  const { method, url, mode } = e.request
  if (method !== 'GET' || !url.startsWith(self.registration.scope)) return
  const pfad = pfadVon(url)
  if (mode !== 'navigate') return e.respondWith(liefere(e.request, pfad))
  if (pfad === '' || pfad === 'index.html') e.respondWith(liefere(e.request, 'index.html'))
})
