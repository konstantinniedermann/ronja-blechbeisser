// Schreibt beim Build eine Content-Security-Policy in die Seite. Nur dort: Der Entwicklungsserver braucht
// eingebettete Skripte und WebSockets. Kein fremder Server, kein eingebettetes Skript, keine style-Attribute im HTML
// (`element.style` ist erlaubt). Musik kommt über `fetch`, darum gibt es kein `media-src`.
import type { Plugin } from 'vite'

const REGELN = {
  'default-src': "'none'",
  'script-src': "'self'",
  'style-src': "'self'",
  'img-src': "'self' data:",
  'font-src': "'self'",
  'connect-src': "'self'",
  'manifest-src': "'self'",
  'worker-src': "'self'",
  'base-uri': "'none'",
  'form-action': "'none'",
}

export const csp = (): Plugin => ({
  name: 'blechbeisser-csp',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      attrs: {
        'http-equiv': 'Content-Security-Policy',
        content: Object.entries(REGELN)
          .map(([name, wert]) => `${name} ${wert}`)
          .join('; '),
      },
      injectTo: 'head-prepend',
    },
  ],
})
