// Schein-AudioContext: merkt sich Quellen, Verstärker und Rampen, erklingt nicht.
export class Param {
  rampen: [art: string, wert: number, t: number][] = []
  constructor(public value = 0) {}
  setValueAtTime(w: number, t: number) {
    this.value = w
    this.rampen.push(['setze', w, t])
  }
  linearRampToValueAtTime(w: number, t: number) {
    this.rampen.push(['linear', w, t])
  }
  exponentialRampToValueAtTime(w: number, t: number) {
    this.rampen.push(['exp', w, t])
  }
  setTargetAtTime(w: number, t: number) {
    this.rampen.push(['ziel', w, t])
  }
  cancelScheduledValues() {}
}

class Knoten {
  gain = new Param(1)
  frequency = new Param()
  detune = new Param()
  playbackRate = new Param(1)
  Q = new Param()
  threshold = new Param()
  knee = new Param()
  ratio = new Param()
  attack = new Param()
  release = new Param()
  type = ''
  buffer: unknown = null
  loop = false
  onended: (() => void) | null = null
  start_: number | null = null
  von = 0
  stop_: number | null = null
  ziele: Knoten[] = []
  constructor(public art: string) {}
  connect(ziel: Knoten) {
    this.ziele.push(ziel)
    return ziel
  }
  disconnect() {}
  start(t = 0, von = 0) {
    this.start_ = t
    this.von = von
  }
  stop(t = 0) {
    this.stop_ = t
  }
}

export class Schein {
  currentTime = 0
  sampleRate = 8000
  state = 'suspended'
  destination = new Knoten('ziel')
  knoten: Knoten[] = []
  geweckt = 0
  ausgepackt = 0

  private neu(art: string) {
    const k = new Knoten(art)
    this.knoten.push(k)
    return k
  }
  createGain = () => this.neu('gain')
  createOscillator = () => this.neu('oszillator')
  createBufferSource = () => this.neu('quelle')
  createBiquadFilter = () => this.neu('filter')
  createDynamicsCompressor = () => this.neu('kompressor')
  createBuffer = (_kanaele: number, laenge: number, rate: number) => {
    const daten = new Float32Array(laenge)
    return { length: laenge, sampleRate: rate, duration: laenge / rate, getChannelData: () => daten }
  }
  resume = async () => {
    this.geweckt++
    this.state = 'running'
  }
  suspend = async () => {
    this.state = 'suspended'
  }
  close = async () => {
    this.state = 'closed'
  }
  decodeAudioData = async (_daten: ArrayBuffer) => {
    this.ausgepackt++
    return { duration: 60 }
  }

  /** Gestartete Klangquellen ohne die stille Weckquelle (ein Sample). */
  quellen() {
    return this.knoten.filter(
      (k) =>
        k.start_ !== null &&
        (k.art === 'oszillator' || (k.buffer as { length?: number } | null)?.length !== 1),
    )
  }
  /** Durchgänge der Musik: Quellen mit ausgepackter Datei */
  musik() {
    return this.quellen().filter((k) => (k.buffer as { duration?: number } | null)?.duration === 60)
  }
}
