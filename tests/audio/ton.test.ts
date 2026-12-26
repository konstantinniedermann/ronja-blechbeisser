import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { erstelleTon } from '../../src/audio/audio.ts'
import { SCHNITTE, WECHSEL } from '../../src/audio/musik.ts'
import { Schein } from './schein.ts'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

const antwort = () => Promise.resolve(new Response(new ArrayBuffer(8)))
function aufbau(o = { musik: true, klaenge: true }, lade = vi.fn(antwort)) {
  const ctx = new Schein()
  const kontext = vi.fn(() => ctx as unknown as AudioContext)
  const ton = erstelleTon(o, { kontext, lade: lade as unknown as typeof fetch })
  return { ctx, ton, kontext, lade }
}
const warte = (ms = 0) => vi.advanceTimersByTimeAsync(ms)
const geladen = (lade: { mock: { calls: unknown[][] } }) => lade.mock.calls.map((a) => a[0])

describe('vor der ersten Berührung', () => {
  it('kein Kontext, kein Laden, kein Ton', async () => {
    const { ton, kontext, lade } = aufbau()
    ton.musik('menue')
    ton.spiele('knopf')
    ton.sicht(false)
    ton.sicht(true)
    ton.schalter({ musik: true })
    await warte(1000)
    expect(kontext).not.toHaveBeenCalled()
    expect(lade).not.toHaveBeenCalled()
  })

  it('die erste Berührung startet das gewünschte Stück, und nur das', async () => {
    const { ctx, ton, lade } = aufbau()
    ton.musik('menue')
    ton.beruehrt()
    await warte()
    expect(geladen(lade)).toEqual(['assets/musik/menue.m4a'])
    expect(ctx.musik()).toHaveLength(2)
    expect(ctx.geweckt).toBe(1)
  })

  it('der erste Tipp klingt schon', () => {
    const { ctx, ton } = aufbau()
    ton.beruehrt()
    ton.spiele('knopf')
    expect(ctx.quellen().length).toBeGreaterThan(0)
  })
})

describe('Musik', () => {
  it('Wechsel blendet: alt aus, neu ein', async () => {
    const { ctx, ton } = aufbau()
    ton.beruehrt()
    ton.musik('menue')
    await warte()
    const alt = ctx.musik()
    ctx.currentTime = 10
    ton.musik('garten')
    await warte()
    for (const q of alt) expect(q.stop_).toBeCloseTo(10 + WECHSEL)
    const rampen = ctx.knoten.flatMap((k) => k.gain.rampen)
    expect(rampen).toContainEqual(['linear', 0, 10 + WECHSEL])
    expect(rampen).toContainEqual(['linear', SCHNITTE.garten.pegel * 0.5, 10 + WECHSEL])
    expect(ctx.musik()).toHaveLength(4)
  })

  it('Schleife: Der nächste Durchgang blendet in das Ende des laufenden', async () => {
    const { ctx, ton } = aufbau()
    ton.beruehrt()
    ton.musik('garten')
    await warte()
    const { ab, bis, blende } = SCHNITTE.garten
    const [erster, zweiter] = ctx.musik()
    expect(erster!.von).toBeCloseTo(ab)
    expect(zweiter!.von).toBeCloseTo(ab - blende)
    expect(zweiter!.start_).toBeCloseTo(erster!.start_! + (bis - ab) - blende)
    erster!.onended!()
    expect(ctx.musik()).toHaveLength(3)
  })

  it('höchstens zwei Stücke ausgepackt', async () => {
    const { ton, lade, ctx } = aufbau()
    ton.beruehrt()
    for (const s of ['menue', 'garten', 'boss', 'garten', 'menue'] as const) {
      ton.musik(s)
      await warte(2000)
    }
    // garten lag noch da, menue war verdrängt
    expect(geladen(lade).map((p) => String(p).slice(13, -4))).toEqual(['menue', 'garten', 'boss', 'menue'])
    expect(ctx.ausgepackt).toBe(4)
  })

  it('ein überholter Wunsch erklingt nicht', async () => {
    const { ton, ctx } = aufbau()
    ton.beruehrt()
    ton.musik('menue')
    ton.musik('werk')
    await warte()
    expect(ctx.ausgepackt).toBe(1)
    expect(ctx.musik()).toHaveLength(2)
  })

  it.each([
    ['Netz', () => Promise.reject(new Error('weg'))],
    ['404', () => Promise.resolve(new Response('', { status: 404 }))],
  ])('Ladefehler (%s) bleibt still und versucht es nicht bei jedem Tipp', async (_, fehler) => {
    const { ton, ctx, lade } = aufbau(undefined, vi.fn(fehler))
    ton.beruehrt()
    ton.musik('dorf')
    await warte()
    ton.beruehrt()
    ton.beruehrt()
    await warte()
    expect(ctx.musik()).toHaveLength(0)
    expect(lade).toHaveBeenCalledTimes(1)
    await warte(61_000)
    ton.beruehrt()
    await warte()
    expect(lade).toHaveBeenCalledTimes(2)
  })
})

describe('Schalter und Sicht', () => {
  it('Musik aus: nichts laden; an: läuft; aus: blendet', async () => {
    const { ton, ctx, lade } = aufbau({ musik: false, klaenge: true })
    ton.beruehrt()
    ton.musik('menue')
    await warte()
    expect(lade).not.toHaveBeenCalled()
    ton.schalter({ musik: true })
    await warte()
    expect(ctx.musik()).toHaveLength(2)
    ton.schalter({ musik: false })
    expect(ctx.musik().every((q) => q.stop_ !== null && q.stop_ <= WECHSEL)).toBe(true)
  })

  it('Klänge aus: still, die Musik läuft', async () => {
    const { ton, ctx } = aufbau({ musik: true, klaenge: false })
    ton.beruehrt()
    ton.musik('menue')
    ton.spiele('knopf')
    ton.ereignis({ art: 'gemischt' }, lageLeer)
    await warte()
    expect(ctx.quellen()).toEqual(ctx.musik())
    ton.schalter({ klaenge: true })
    ton.spiele('knopf')
    expect(ctx.quellen().length).toBeGreaterThan(ctx.musik().length)
  })

  it('versteckt: angehalten und stumm; sichtbar: weiter', async () => {
    const { ton, ctx } = aufbau()
    ton.beruehrt()
    ton.sicht(false)
    expect(ctx.state).toBe('suspended')
    ton.spiele('knopf')
    expect(ctx.quellen()).toHaveLength(0)
    ton.sicht(true)
    expect(ctx.state).toBe('running')
  })

  it('iOS: Ein unterbrochener Kontext wacht mit der nächsten Berührung auf', () => {
    const { ton, ctx } = aufbau()
    ton.beruehrt()
    ctx.state = 'interrupted'
    ton.beruehrt()
    expect(ctx.geweckt).toBe(2)
    expect(ctx.state).toBe('running')
  })
})

const lageLeer = {
  kartenArt: () => undefined,
  zustandArt: () => undefined,
  istBoss: () => false,
  zaehltHerunter: () => false,
}

describe('Stimmen', () => {
  it('dasselbe nicht doppelt im selben Augenblick', () => {
    const { ton, ctx } = aufbau()
    ton.beruehrt()
    ton.spiele('knopf')
    const einmal = ctx.quellen().length
    ton.spiele('knopf')
    expect(ctx.quellen()).toHaveLength(einmal)
    ctx.currentTime = 0.2
    ton.spiele('knopf')
    expect(ctx.quellen()).toHaveLength(2 * einmal)
  })

  it('zu viele gleichzeitig: Die ältesten werden abgeblendet', () => {
    const { ton, ctx } = aufbau()
    ton.beruehrt()
    ton.spiele('knopf')
    const erste = ctx.quellen()
    for (const k of [
      'kiste',
      'relikt',
      'heilen',
      'bellen',
      'platzen',
      'mischen',
      'ausbauen',
      'puste',
    ] as const)
      ton.spiele(k)
    for (const q of erste) expect(q.stop_).toBeLessThan(0.05)
  })
})

describe('ohne Web Audio', () => {
  it('bleibt alles still und ohne Fehler', () => {
    const lade = vi.fn(antwort)
    const ton = erstelleTon(
      { musik: true, klaenge: true },
      {
        kontext: () => {
          throw new Error('kein WebAudio')
        },
        lade,
      },
    )
    ton.musik('menue')
    ton.beruehrt()
    ton.spiele('sieg')
    ton.sicht(false)
    ton.schalter({ musik: false, klaenge: false })
    expect(lade).not.toHaveBeenCalled()
  })

  it('auch in Node ohne eigene Umgebung', () => {
    const ton = erstelleTon({ musik: true, klaenge: true })
    ton.beruehrt()
    ton.spiele('knopf')
  })
})
