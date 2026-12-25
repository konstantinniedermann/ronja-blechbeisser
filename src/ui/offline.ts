// Meldet den Service Worker an und lässt ihn Bilder und Musik im Hintergrund nachladen (public/sw.js).
export function meldeOffline(): void {
  if (!('serviceWorker' in navigator)) return
  const sw = navigator.serviceWorker
  const nachladen = (worker: ServiceWorker | null) =>
    worker?.postMessage({ art: 'nachladen', skript: import.meta.url })
  const melde = () => {
    // Ohne Service Worker (privater Modus, gesperrt) spielt man eben nur mit Netz.
    sw.register('./sw.js').catch(() => {})
    void sw.ready.then((r) => nachladen(r.active))
  }
  // Kommt während des Spielens eine neue Fassung, holt sie ihre Bilder gleich.
  sw.addEventListener('controllerchange', () => nachladen(sw.controller))
  // Das Netz gehört zuerst der Seite selbst.
  if (document.readyState === 'complete') melde()
  else addEventListener('load', melde, { once: true })
}
