// Musik aus Dateien: `fetch` und decodeAudioData (die CSP sperrt <audio>). Jeder Durchgang der Schleife ist eine eigene
// Quelle: Das Ende blendet in den Vorlauf des nächsten, beide sitzen auf der Uhr des Kontexts. So stört auch die
// Stille nicht, die AAC an den Anfang setzt und die jeder Browser anders behandelt. Schleife und Lager nach dem eigenen
// Spiel ronja-td (src/audio/musikdatei.ts, musiklager.ts); die Dateien und Schnitte stammen von dort.

export type Stueck = 'menue' | 'garten' | 'wald' | 'dorf' | 'bach' | 'werk' | 'boss' | 'geschichte'

/** Zeiten in s in der Datei: Schleife von `ab` bis `bis`, das Ende blendet `blende` lang in den Vorlauf vor `ab`. */
export const SCHNITTE: Record<Stueck, { ab: number; bis: number; blende: number; pegel: number }> = {
  menue: { ab: 0.597753, bis: 42.538797, blende: 0.347753, pegel: 0.786 },
  garten: { ab: 0.766207, bis: 42.080311, blende: 0.516207, pegel: 0.795 },
  wald: { ab: 0.766207, bis: 42.062896, blende: 0.516207, pegel: 0.707 },
  dorf: { ab: 0.766207, bis: 42.271876, blende: 0.516207, pegel: 0.792 },
  bach: { ab: 0.766207, bis: 42.144166, blende: 0.516207, pegel: 0.793 },
  werk: { ab: 0.55, bis: 43.454671, blende: 0.3, pegel: 0.794 },
  boss: { ab: 0.607244, bis: 43.366791, blende: 0.357244, pegel: 0.999 },
  geschichte: { ab: 0.55, bis: 28.367506, blende: 0.3, pegel: 0.499 },
}

/** Wechsel zwischen Stücken (s) */
export const WECHSEL = 0.9
/** Musik steht hinter den Geräuschen. */
const PEGEL = 0.5
/** Ausgepackt braucht eine Minute 23 MB. */
const HOECHSTENS = 2
/** Nach einem Fehlschlag erst nach dieser Zeit (ms) wieder versuchen */
const ERNEUT = 60_000
/** So lange (ms) warten, wenn noch beide Plätze klingen */
const PLATZ = 300
/** Stützpunkte der Überblendung */
const PUNKTE = 6

interface Werk {
  stueck: Stueck
  ausblenden(): void
}

function schleife(ctx: BaseAudioContext, ziel: AudioNode, puffer: AudioBuffer, stueck: Stueck): Werk {
  const { ab, bis, blende, pegel } = SCHNITTE[stueck]
  const beginn = ctx.currentTime
  const voll = pegel * PEGEL
  const regler = ctx.createGain()
  regler.gain.value = 0
  regler.gain.setValueAtTime(0, beginn)
  regler.gain.linearRampToValueAtTime(voll, beginn + WECHSEL)
  regler.connect(ziel)
  let laeuft = true
  const quellen = new Set<AudioBufferSourceNode>()

  /** Ein Durchgang, der bei `t` an der Stelle `ab` steht; ausser dem ersten mit Vorlauf. Gibt sein Ende zurück. */
  function plane(t: number, vorlauf: boolean): number {
    const quelle = ctx.createBufferSource()
    quelle.buffer = puffer
    const huelle = ctx.createGain()
    quelle.connect(huelle).connect(regler)
    const ende = t + (bis - ab)
    const { gain } = huelle
    if (vorlauf) {
      gain.value = 0
      gain.setValueAtTime(0, t - blende)
      for (let i = 1; i <= PUNKTE; i++)
        gain.linearRampToValueAtTime(Math.sin((i / PUNKTE) * (Math.PI / 2)), t - blende * (1 - i / PUNKTE))
      quelle.start(t - blende, ab - blende)
    } else {
      gain.setValueAtTime(1, t)
      quelle.start(t, ab)
    }
    gain.setValueAtTime(1, ende - blende)
    for (let i = 1; i <= PUNKTE; i++)
      gain.linearRampToValueAtTime(
        i === PUNKTE ? 0 : Math.cos((i / PUNKTE) * (Math.PI / 2)),
        ende - blende * (1 - i / PUNKTE),
      )
    quelle.stop(ende + 0.005)
    quellen.add(quelle)
    quelle.onended = () => {
      quellen.delete(quelle)
      quelle.disconnect()
      huelle.disconnect()
      // Der nächste läuft schon; jetzt kommt der übernächste an die Reihe. So hängt nichts an einem Zeitgeber.
      if (laeuft) naechster = plane(naechster, true)
    }
    return ende
  }
  let naechster = plane(beginn + 0.02, false)
  naechster = plane(naechster, true)

  return {
    stueck,
    ausblenden() {
      laeuft = false
      const t = ctx.currentTime
      regler.gain.cancelScheduledValues(t)
      regler.gain.setValueAtTime(voll * Math.min(1, (t - beginn) / WECHSEL), t)
      regler.gain.linearRampToValueAtTime(0, t + WECHSEL)
      for (const q of quellen) q.stop(t + WECHSEL)
    },
  }
}

export interface Musik {
  /** Das gewünschte Stück; null = Stille. Wiederholen schadet nicht. */
  setze(stueck: Stueck | null): void
}

export function erstelleMusik(ctx: BaseAudioContext, ziel: AudioNode, lade: typeof fetch): Musik {
  let wunsch: Stueck | null = null
  let laeuft: Werk | null = null
  let unterwegs: { stueck: Stueck; ab: AbortController } | undefined
  /** Was noch zu hören ist, auch ausklingend */
  const klingend = new Set<Werk>()
  const puffer = new Map<Stueck, AudioBuffer>()
  const gescheitert = new Map<Stueck, number>()

  const klingt = (s: Stueck) => [...klingend].some((w) => w.stueck === s)

  function blendeAus() {
    const werk = laeuft
    if (!werk) return
    laeuft = null
    werk.ausblenden()
    setTimeout(() => klingend.delete(werk), (WECHSEL + 0.1) * 1000)
  }

  async function hole(stueck: Stueck, signal: AbortSignal): Promise<AudioBuffer> {
    const da = puffer.get(stueck)
    if (da) return da
    const antwort = await lade(`assets/musik/${stueck}.m4a`, { signal })
    if (!antwort.ok) throw new Error(`${stueck}: ${antwort.status}`)
    const daten = await antwort.arrayBuffer()
    // Platz schaffen, bevor ausgepackt wird: Sonst lägen kurz drei Stücke da.
    while (puffer.size >= HOECHSTENS) {
      signal.throwIfAborted()
      const weg = [...puffer.keys()].find((s) => !klingt(s))
      if (weg) puffer.delete(weg)
      else await new Promise((weiter) => setTimeout(weiter, PLATZ))
    }
    signal.throwIfAborted()
    const ausgepackt = await ctx.decodeAudioData(daten)
    // Auspacken lässt sich nicht abbrechen: Was niemand mehr will, bleibt nicht liegen.
    signal.throwIfAborted()
    puffer.set(stueck, ausgepackt)
    return ausgepackt
  }

  function starte(stueck: Stueck, daten: AudioBuffer) {
    blendeAus()
    laeuft = schleife(ctx, ziel, daten, stueck)
    klingend.add(laeuft)
  }

  return {
    setze(stueck) {
      wunsch = stueck
      if (unterwegs && unterwegs.stueck !== stueck) {
        unterwegs.ab.abort()
        unterwegs = undefined
      }
      if (laeuft?.stueck === stueck || unterwegs) return
      if (!stueck) return blendeAus()
      if (Date.now() - (gescheitert.get(stueck) ?? -Infinity) < ERNEUT) return blendeAus()
      const da = puffer.get(stueck)
      if (da) return starte(stueck, da)
      const ab = new AbortController()
      unterwegs = { stueck, ab }
      // Das alte Stück läuft weiter, bis das neue da ist.
      hole(stueck, ab.signal)
        .then((daten) => {
          if (wunsch === stueck && !ab.signal.aborted) starte(stueck, daten)
        })
        .catch(() => {
          // Abgebrochen ist nicht gescheitert.
          if (ab.signal.aborted) return
          gescheitert.set(stueck, Date.now())
          blendeAus()
        })
        .finally(() => {
          if (unterwegs?.ab === ab) unterwegs = undefined
        })
    },
  }
}
