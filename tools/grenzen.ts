// Zeitgrenzen der Unit-Tests. Der Rechner von GitHub ist langsamer und schwankt: Nur dort sind sie weiter.
const AM_CI = Boolean(process.env.CI)

/** Grenze für Tests ohne eigene Angabe */
export const STANDARDFRIST = AM_CI ? 60_000 : 10_000
/** Grenze für lange Tests in ms, am CI mindestens fünf Minuten */
export const frist = (ms: number): number => (AM_CI ? Math.max(ms, 300_000) : ms)
/** Karten je Sekunde, die die Simulation mindestens schaffen muss */
export const MINDESTTEMPO = AM_CI ? 3000 : 15_000
