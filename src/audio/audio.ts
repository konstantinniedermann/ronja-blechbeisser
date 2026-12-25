// Fassade für den Ton: Geräusche entstehen im Browser, Musik kommt aus Dateien. Fehlt Web Audio oder eine Datei, bleibt
// es still. Vor der ersten Berührung gibt es keinen Kontext und wird nichts geladen. Kein Speicherzugriff: Die Schalter
// merkt sich die Oberfläche.
import type { Ereignis } from '../sim/typen.ts'
import { klangZu, staerkeZu, type Lage } from './ausEreignis.ts'
import { ausgang, spieleKlang, type Klang, type Stimme } from './klaenge.ts'
import { erstelleMusik, type Musik, type Stueck } from './musik.ts'

/** So viele Geräusche klingen höchstens zugleich. */
const HOECHSTENS = 8
/** Dasselbe Geräusch klingt frühestens nach so vielen s wieder. */
const GLEICH = 0.05
/** So lange (ms) gelten Geräusche noch, während der Kontext aufwacht. */
const WECKFRIST = 500

export interface Ton {
  /** Aus jeder Berührung heraus aufrufen: Erst dann beginnt der Ton, und iOS weckt ihn nur so wieder auf. */
  beruehrt(): void
  spiele(klang: Klang, staerke?: number): void
  ereignis(e: Ereignis, lage: Lage): void
  musik(stueck: Stueck | null): void
  schalter(s: { musik?: boolean; klaenge?: boolean }): void
  /** Bei `visibilitychange` aufrufen: Ein versteckter Tab schweigt. */
  sicht(sichtbar: boolean): void
}

export interface Umgebung {
  kontext?: () => AudioContext
  lade?: typeof fetch
}

const webAudio = (): AudioContext => {
  const g = globalThis as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }
  const Klasse = g.AudioContext ?? g.webkitAudioContext
  if (!Klasse) throw new Error('kein Web Audio')
  return new Klasse()
}

/** Ton ist Beiwerk: Ein Fehler darin darf das Spiel nie anhalten. */
function leise(tu: () => void) {
  try {
    tu()
  } catch {
    // still
  }
}

export function erstelleTon(o: { musik: boolean; klaenge: boolean }, umgebung: Umgebung = {}): Ton {
  const { kontext = webAudio, lade = (...a: Parameters<typeof fetch>) => fetch(...a) } = umgebung
  const an = { musik: o.musik, klaenge: o.klaenge }
  let buehne: { ctx: AudioContext; geraeusche: AudioNode; musik: Musik } | null = null
  let ohne = false
  let sichtbar = true
  let wunsch: Stueck | null = null
  /** Bis dahin (ms) wacht der Kontext gerade auf. */
  let weckt = 0
  let stimmen: { klang: Klang; start: number; stimme: Stimme }[] = []

  function oeffne() {
    if (buehne && buehne.ctx.state !== 'closed') return buehne
    if (ohne) return null
    buehne = null
    stimmen = []
    try {
      const ctx = kontext()
      buehne = { ctx, geraeusche: ausgang(ctx), musik: erstelleMusik(ctx, ctx.destination, lade) }
    } catch {
      ohne = true
    }
    return buehne
  }

  function wecke(ctx: AudioContext) {
    // Auch 'interrupted' (iOS: Anruf, andere App)
    if (ctx.state === 'running') return
    weckt = Date.now() + WECKFRIST
    // Ältere iOS brauchen zusätzlich eine in der Berührung gestartete Quelle.
    const stille = ctx.createBufferSource()
    stille.buffer = ctx.createBuffer(1, 1, ctx.sampleRate)
    stille.connect(ctx.destination)
    stille.start()
    void ctx.resume().catch(() => {})
  }

  const musikAbgleichen = () => leise(() => buehne?.musik.setze(an.musik ? wunsch : null))

  function spiele(klang: Klang, staerke?: number) {
    leise(() => {
      if (!an.klaenge || !sichtbar || !buehne) return
      const { ctx, geraeusche } = buehne
      // Schläft der Kontext, würde sich alles stauen und beim Aufwachen auf einmal erklingen.
      if (ctx.state !== 'running' && Date.now() >= weckt) return
      const t = ctx.currentTime
      stimmen = stimmen.filter((s) => s.stimme.ende > t)
      if (stimmen.some((s) => s.klang === klang && t - s.start < GLEICH)) return
      while (stimmen.length >= HOECHSTENS) stimmen.shift()!.stimme.stoppe()
      stimmen.push({ klang, start: t, stimme: spieleKlang(ctx, geraeusche, klang, { staerke }) })
    })
  }

  return {
    beruehrt() {
      leise(() => {
        sichtbar = true
        const b = oeffne()
        if (!b) return
        wecke(b.ctx)
        musikAbgleichen()
      })
    },
    spiele,
    ereignis(e, lage) {
      leise(() => {
        const klang = klangZu(e, lage)
        if (klang) spiele(klang, staerkeZu(e))
      })
    },
    musik(stueck) {
      wunsch = stueck
      musikAbgleichen()
    },
    schalter(s) {
      an.musik = s.musik ?? an.musik
      an.klaenge = s.klaenge ?? an.klaenge
      if (!an.klaenge) {
        leise(() => stimmen.forEach((s) => s.stimme.stoppe()))
        stimmen = []
      }
      musikAbgleichen()
    },
    sicht(neu) {
      sichtbar = neu
      leise(() => {
        if (!buehne) return
        void (neu ? buehne.ctx.resume() : buehne.ctx.suspend()).catch(() => {})
      })
    },
  }
}
