// Erzeugte Geräusche: kurz, trocken, mechanisch, nie schrill. Ohne Importe, damit der Browsertest
// (tests/e2e/klaenge.spec.ts) die Datei allein laden kann.

export const KLANG_NAMEN = [
  'karteAufnehmen',
  'karteZiehen',
  'karteAngriff',
  'karteTrick',
  'karteTalent',
  'schrott',
  'trefferKlein',
  'trefferMittel',
  'trefferGross',
  'schutz',
  'schutzBlock',
  'schutzBruch',
  'schwung',
  'pirouette',
  'zustandGut',
  'zustandSchlecht',
  'heilen',
  'puste',
  'mischen',
  'maschineKo',
  'bossKo',
  'heldTreffer',
  'einschlafen',
  'aufstehen',
  'platzen',
  'einsaugen',
  'countdown',
  'knopf',
  'knopfNein',
  'zugEnde',
  'knochen',
  'relikt',
  'leckerli',
  'ausbauen',
  'schritt',
  'kiste',
  'sieg',
  'niederlage',
  'bellen',
] as const
export type Klang = (typeof KLANG_NAMEN)[number]

interface Huelle {
  /** Beginn ab Anfang des Klangs (s) */
  t: number
  d: number
  /** Spitzenpegel */
  p: number
  /** Anschlag (s), Vorgabe hart */
  an?: number
}
interface Filter {
  art: 'lowpass' | 'bandpass' | 'highpass'
  f: number
  bis?: number
  q?: number
}
type Ton = Huelle & ({ welle: OscillatorType; f: number; bis?: number; filter?: Filter } | { filter: Filter })

const ton = (t: number, d: number, p: number, welle: OscillatorType, f: number, bis?: number): Ton => ({
  t,
  d,
  p,
  welle,
  f,
  bis,
})
const rausch = (
  t: number,
  d: number,
  p: number,
  art: Filter['art'],
  f: number,
  bis?: number,
  q = 1,
): Ton => ({
  t,
  d,
  p,
  filter: { art, f, bis, q },
})
/** Gedämpftes Rechteck: klingt nach Blech statt nach Spielautomat. */
const blech = (t: number, d: number, p: number, f: number, bis = f): Ton => ({
  t,
  d,
  p,
  welle: 'square',
  f,
  bis,
  filter: { art: 'lowpass', f: Math.min(2400, f * 6) },
})
/** Anschlag auf Metall: zwei Teiltöne, die nicht zueinander passen. */
const klonk = (t: number, d: number, p: number, f: number): Ton[] => [
  ton(t, d, p, 'triangle', f, f * 0.97),
  ton(t, d * 0.6, p * 0.45, 'sine', f * 2.76),
]
const klick = (t: number, p = 0.3, f = 1800): Ton => rausch(t, 0.025, p, 'bandpass', f, undefined, 2)
/** Holzig, für die Melodien */
const stab = (t: number, d: number, p: number, f: number): Ton[] => [
  ton(t, d, p, 'triangle', f),
  ton(t, d * 0.3, p * 0.25, 'sine', f * 3),
  klick(t, p * 0.3, 1200),
]
const wau = (t: number, f: number): Ton[] => [
  { ...blech(t, 0.13, 0.4, f, f * 0.6), an: 0.012 },
  { ...rausch(t, 0.11, 0.35, 'bandpass', 750, 450, 2), an: 0.01 },
]

/** `s`: Stärke, beim Schwung die Höhe 1 bis 10, bei der Pirouette der entladene Schwung */
const REZEPTE: Record<Klang, (s: number) => Ton[]> = {
  karteAufnehmen: () => [rausch(0, 0.06, 0.45, 'bandpass', 2000, 2600)],
  karteZiehen: () => [rausch(0, 0.09, 0.5, 'bandpass', 1100, 2300), klick(0.075, 0.25)],
  karteAngriff: () => [
    rausch(0, 0.11, 0.45, 'bandpass', 700, 2400, 2),
    ton(0.04, 0.09, 0.3, 'sine', 200, 90),
  ],
  karteTrick: () => [rausch(0, 0.14, 0.3, 'lowpass', 1800, 500), ...klonk(0.05, 0.1, 0.18, 420)],
  karteTalent: () => [...stab(0, 0.3, 0.25, 262), ...stab(0.07, 0.4, 0.25, 392)],
  schrott: () => [
    ...klonk(0, 0.12, 0.3, 190),
    ...klonk(0.07, 0.1, 0.2, 265),
    rausch(0, 0.18, 0.2, 'bandpass', 900),
  ],
  trefferKlein: () => [rausch(0, 0.07, 0.4, 'lowpass', 1600, 400), ...klonk(0, 0.08, 0.2, 330)],
  trefferMittel: () => [
    rausch(0, 0.11, 0.5, 'lowpass', 1400, 300),
    ton(0, 0.14, 0.4, 'sine', 160, 70),
    ...klonk(0, 0.14, 0.22, 240),
  ],
  trefferGross: () => [
    rausch(0, 0.22, 0.6, 'lowpass', 2000, 200),
    ton(0, 0.3, 0.55, 'sine', 130, 40),
    ...klonk(0.01, 0.3, 0.25, 170),
    ...klonk(0.09, 0.2, 0.15, 290),
  ],
  schutz: () => [...klonk(0, 0.22, 0.3, 300), klick(0, 0.3, 1000)],
  schutzBlock: () => [...klonk(0, 0.16, 0.35, 520), rausch(0, 0.04, 0.3, 'highpass', 1500)],
  schutzBruch: () => [
    rausch(0, 0.2, 0.45, 'bandpass', 2200, 600),
    ...klonk(0, 0.1, 0.25, 480),
    ...klonk(0.06, 0.12, 0.2, 350),
    ...klonk(0.13, 0.14, 0.15, 260),
  ],
  schwung: (s) => {
    const f = 220 * 2 ** ((Math.max(1, Math.min(10, s)) - 1) / 7)
    return [ton(0, 0.11, 0.3, 'triangle', f, f * 1.12), klick(0, 0.2, 900 + s * 80)]
  },
  pirouette: (s) => {
    const k = Math.max(0, Math.min(10, s)) / 10
    const umdrehungen = 2 + Math.round(k * 4)
    return [
      ...Array.from({ length: umdrehungen }, (_, i) =>
        rausch(i * 0.09, 0.13, 0.22 + k * 0.25, 'bandpass', 500 + i * 140, 1500 + i * 160, 3),
      ),
      ton(0, umdrehungen * 0.09, 0.15 + k * 0.2, 'triangle', 180, 420 + k * 300),
      ton(umdrehungen * 0.09, 0.2, 0.2 + k * 0.3, 'sine', 140, 55),
    ]
  },
  zustandGut: () => [...stab(0, 0.12, 0.22, 392), ...stab(0.08, 0.18, 0.22, 523)],
  zustandSchlecht: () => [blech(0, 0.13, 0.22, 233), blech(0.1, 0.2, 0.22, 165, 150)],
  heilen: () => [
    { ...ton(0, 0.45, 0.2, 'sine', 330, 392), an: 0.08 },
    { ...ton(0.1, 0.45, 0.18, 'sine', 494), an: 0.08 },
    { ...ton(0.2, 0.45, 0.15, 'sine', 660), an: 0.08 },
  ],
  puste: () => [{ ...rausch(0, 0.22, 0.35, 'bandpass', 500, 1400, 2), an: 0.05 }],
  mischen: () =>
    Array.from({ length: 8 }, (_, i) => rausch(i * 0.035, 0.04, 0.25, 'bandpass', 1400 + (i % 3) * 300)),
  maschineKo: () => [
    ton(0, 0.45, 0.3, 'sawtooth', 220, 45),
    rausch(0, 0.4, 0.3, 'lowpass', 1500, 150),
    ...klonk(0.14, 0.18, 0.3, 210),
    ...klonk(0.27, 0.22, 0.2, 150),
  ],
  bossKo: () => [
    ton(0, 1.2, 0.4, 'sine', 110, 30),
    blech(0, 0.9, 0.2, 196, 49),
    rausch(0, 1.3, 0.4, 'lowpass', 1800, 100),
    ...klonk(0.2, 0.35, 0.3, 230),
    ...klonk(0.48, 0.4, 0.25, 165),
    ...klonk(0.82, 0.7, 0.3, 98),
  ],
  heldTreffer: () => [ton(0, 0.16, 0.5, 'sine', 190, 65), rausch(0, 0.09, 0.4, 'lowpass', 800, 250)],
  einschlafen: () => [
    { ...ton(0, 0.6, 0.25, 'triangle', 294, 220), an: 0.08 },
    { ...ton(0.45, 0.8, 0.22, 'triangle', 220, 147), an: 0.1 },
    { ...rausch(0.9, 0.6, 0.12, 'lowpass', 400, 200), an: 0.25 },
  ],
  aufstehen: () => [
    { ...rausch(0, 0.25, 0.25, 'bandpass', 400, 1200), an: 0.1 },
    ...stab(0.18, 0.2, 0.25, 262),
    ...stab(0.3, 0.2, 0.25, 330),
    ...stab(0.42, 0.45, 0.3, 392),
    ...wau(0.65, 300),
  ],
  platzen: () => [
    rausch(0, 0.45, 0.57, 'lowpass', 3000, 150),
    ton(0, 0.35, 0.44, 'sine', 120, 35),
    ...klonk(0.08, 0.25, 0.18, 370),
  ],
  einsaugen: () => [
    { ...rausch(0, 0.55, 0.4, 'bandpass', 250, 2000, 3), an: 0.4 },
    ton(0, 0.55, 0.15, 'triangle', 90, 280),
    ton(0.52, 0.12, 0.35, 'sine', 150, 70),
  ],
  countdown: () => [0, 0.22, 0.44].flatMap((t) => [blech(t, 0.07, 0.25, 660), klick(t, 0.2)]),
  knopf: () => [klick(0, 0.35, 1400), ton(0, 0.05, 0.2, 'sine', 300, 220)],
  knopfNein: () => [blech(0, 0.07, 0.25, 150), blech(0.09, 0.1, 0.25, 130)],
  zugEnde: () => [...klonk(0, 0.14, 0.25, 260), klick(0.07, 0.3, 900), ton(0.07, 0.1, 0.3, 'sine', 140, 90)],
  knochen: () =>
    [0, 0.06, 0.13].flatMap((t, i) => [
      ton(t, 0.05, 0.3, 'triangle', 720 - i * 90),
      klick(t, 0.2, 1500 + i * 200),
    ]),
  relikt: () => [...stab(0, 0.2, 0.25, 330), ...stab(0.11, 0.2, 0.25, 415), ...stab(0.22, 0.6, 0.3, 494)],
  leckerli: () => [
    rausch(0, 0.05, 0.35, 'bandpass', 1600, 900, 3),
    rausch(0.09, 0.06, 0.3, 'bandpass', 1300, 700, 3),
    ton(0.18, 0.1, 0.25, 'sine', 330, 500),
  ],
  ausbauen: () => [
    ...klonk(0, 0.1, 0.3, 440),
    ...klonk(0.16, 0.1, 0.3, 440),
    ...klonk(0.32, 0.35, 0.3, 587),
    klick(0.32, 0.3),
  ],
  schritt: () => [rausch(0, 0.06, 0.35, 'lowpass', 700, 300), rausch(0.14, 0.06, 0.28, 'lowpass', 600, 250)],
  kiste: () => [
    { ...blech(0, 0.3, 0.15, 90, 190), an: 0.1 },
    ...klonk(0.3, 0.2, 0.3, 200),
    rausch(0.3, 0.12, 0.3, 'lowpass', 1200, 300),
    ...stab(0.45, 0.45, 0.2, 392),
  ],
  sieg: () => [
    ...stab(0, 0.2, 0.3, 262),
    ...stab(0.16, 0.2, 0.3, 330),
    ...stab(0.32, 0.2, 0.3, 392),
    ...stab(0.52, 0.8, 0.3, 523),
    ...stab(0.52, 0.8, 0.18, 330),
    ...wau(1.05, 320),
  ],
  niederlage: () => [
    ...stab(0, 0.35, 0.3, 330),
    ...stab(0.3, 0.35, 0.3, 262),
    ...stab(0.6, 0.9, 0.3, 220),
    { ...ton(0.6, 1.1, 0.2, 'sine', 110, 82), an: 0.05 },
  ],
  bellen: () => [...wau(0, 330), ...wau(0.2, 290)],
}

/** Melodien und das Ticken bleiben rein, alles andere schwankt leicht in der Tonhöhe. */
const REIN: readonly Klang[] = ['sieg', 'niederlage', 'relikt', 'countdown', 'schwung']

const puffer = new WeakMap<BaseAudioContext, AudioBuffer>()
function rauschen(ctx: BaseAudioContext): AudioBuffer {
  let b = puffer.get(ctx)
  if (!b) {
    b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const daten = b.getChannelData(0)
    for (let i = 0; i < daten.length; i++) daten[i] = Math.random() * 2 - 1
    puffer.set(ctx, b)
  }
  return b
}

export interface Stimme {
  /** Ende auf der Uhr des Kontexts */
  ende: number
  /** Sofort abblenden */
  stoppe(): void
}

/** Plant den Klang ab `t` (Vorgabe: jetzt). */
export function spieleKlang(
  ctx: BaseAudioContext,
  ziel: AudioNode,
  klang: Klang,
  o: { t?: number; staerke?: number } = {},
): Stimme {
  const beginn = o.t ?? ctx.currentTime
  const hoehe = REIN.includes(klang) ? 1 : 0.96 + Math.random() * 0.08
  const aus = ctx.createGain()
  aus.connect(ziel)
  const quellen: AudioScheduledSourceNode[] = []
  let ende = beginn
  let offen = 0
  for (const s of REZEPTE[klang](o.staerke ?? 5)) {
    const t = beginn + s.t
    const bis = t + s.d
    let quelle: AudioScheduledSourceNode
    if ('welle' in s) {
      const osz = ctx.createOscillator()
      osz.type = s.welle
      osz.frequency.setValueAtTime(s.f * hoehe, t)
      if (s.bis && s.bis !== s.f) osz.frequency.exponentialRampToValueAtTime(s.bis * hoehe, bis)
      quelle = osz
    } else {
      const b = ctx.createBufferSource()
      b.buffer = rauschen(ctx)
      b.loop = true
      quelle = b
    }
    const huelle = ctx.createGain()
    huelle.gain.value = 0
    huelle.gain.setValueAtTime(0, t)
    huelle.gain.linearRampToValueAtTime(s.p, t + (s.an ?? 0.004))
    huelle.gain.exponentialRampToValueAtTime(s.p * 0.02, bis - 0.008)
    huelle.gain.linearRampToValueAtTime(0, bis)
    const knoten: AudioNode[] = [quelle]
    if (s.filter) {
      const filter = ctx.createBiquadFilter()
      filter.type = s.filter.art
      filter.frequency.setValueAtTime(s.filter.f * hoehe, t)
      if (s.filter.bis) filter.frequency.exponentialRampToValueAtTime(s.filter.bis * hoehe, bis)
      if (s.filter.q !== undefined) filter.Q.value = s.filter.q
      knoten.push(filter)
    }
    knoten.push(huelle)
    knoten.reduce((von, nach) => von.connect(nach)).connect(aus)
    offen++
    quelle.onended = () => {
      for (const k of knoten) k.disconnect()
      if (--offen === 0) aus.disconnect()
    }
    quelle.start(t)
    quelle.stop(bis + 0.005)
    quellen.push(quelle)
    ende = Math.max(ende, bis)
  }
  return {
    ende,
    stoppe() {
      const jetzt = ctx.currentTime
      aus.gain.setValueAtTime(1, jetzt)
      aus.gain.linearRampToValueAtTime(0, jetzt + 0.015)
      for (const q of quellen) q.stop(jetzt + 0.02)
    },
  }
}

/** Kompressor am Ausgang der Geräusche, damit sich Gleichzeitiges nicht übersteuert. */
export function ausgang(ctx: BaseAudioContext): AudioNode {
  const kompressor = ctx.createDynamicsCompressor()
  kompressor.threshold.value = -12
  kompressor.knee.value = 6
  kompressor.ratio.value = 12
  kompressor.attack.value = 0.003
  kompressor.release.value = 0.2
  // Der Kompressor hebt selbst an; das gleicht der Pegel aus.
  const pegel = ctx.createGain()
  pegel.gain.value = 0.6
  kompressor.connect(pegel).connect(ctx.destination)
  return kompressor
}
