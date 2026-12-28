// Proben für die Regeln der sechs Hunde. Ihre echten Karten kommen hier bewusst nicht vor: Deren Zahlen dürfen sich ändern.
import { expect } from 'vitest'
import { HELDEN, KARTEN, MASCHINEN, RELIKTE, ZUSTAENDE } from '../../../src/daten/index.ts'
import { folge, hau, setz } from '../../../src/daten/maschinen/bau.ts'
import { tu } from '../../../src/sim/lauf.ts'
import type {
  Baustein,
  Befehl,
  Haken,
  HeldId,
  KarteDef,
  MaschineDef,
  MaschinenBaustein,
  Muster,
  Regeln,
  ZustandDef,
} from '../../../src/sim/typen.ts'
import { pruefeLauf } from '../../../src/ui/laufpruefung.ts'
import { type Aufbau, Probe } from '../hilfe-kampf.ts'

// Die Regeln eines Hundes gelten auch, solange er noch nicht wählbar ist.
for (const id of ['gaius', 'hera', 'yuki', 'ivy', 'ava', 'tschiggi'] satisfies HeldId[])
  HELDEN[id] ??= { id, name: id, kraft: 72, deck: ['ducken'], relikt: 'trinknapf', spruch: '', mechanik: '' }

/** Prüft nach jedem Befehl, dass der Stand gespeichert, geladen und von dort genau gleich weitergespielt werden kann. */
export class Hundeprobe extends Probe {
  constructor(o: Aufbau) {
    super(o)
    this.l.weg.boss = 'bossSchnitter'
  }
  override tu(b: Befehl): boolean {
    expect(pruefeLauf(this.l)).toBeNull()
    const geladen = JSON.parse(JSON.stringify(this.l)) as typeof this.l
    expect(geladen).toEqual(this.l)
    const zwilling = tu(geladen, b)
    const getan = super.tu(b)
    if (getan) expect(zwilling).toEqual({ lauf: this.l, ereignisse: this.e })
    return getan
  }
  baelle = () => (this.k.baelle ?? []).map((b) => b.karte.id)
  echos = () => (this.k.echos ?? []).map((e) => e.id)
  gruben = () => (this.k.gruben ?? []).map((g) => [g.karte.id, g.zuege])
  /** Verlorene Kraft je Maschine, auch der ausgefallenen */
  verlust = () => this.k.gegner.map((g) => g.maxKraft - g.kraft)
  /** Kennungen, die etwas ausgelöst haben */
  ausgeloest = () => this.finde('ausgeloest').map((e) => e.id)
}
export const probe = (o: Aufbau = {}) => new Hundeprobe({ deck: Array<string>(8).fill('ducken'), ...o })

export function karte(id: string, tu: Baustein[], mehr: Partial<KarteDef> = {}): string {
  KARTEN[id] = {
    id,
    name: id,
    held: 'ronja',
    art: 'angriff',
    selten: 'klein',
    kosten: 1,
    tu,
    bild: { pose: 'sitz' },
    ...mehr,
  }
  return id
}
export function relikt(id: string, haken: Haken[] = [], regeln: Regeln = {}): string {
  RELIKTE[id] = { id, name: id, stufe: 'klein', haken, regeln }
  return id
}
export function zustand(id: string, d: Partial<ZustandDef>): string {
  ZUSTAENDE[id] = { id, name: id, art: 'talent', abbau: 'nie', ...d }
  return id
}
export function maschine(
  id: string,
  kraft: number,
  zuege: Record<string, MaschinenBaustein[]>,
  mehr: Partial<MaschineDef> & { muster?: Muster } = {},
): string {
  MASCHINEN[id] = {
    id,
    name: id,
    geschlecht: 'm',
    kraft: [kraft, kraft],
    groesse: 'mittel',
    zuege: Object.fromEntries(
      Object.entries(zuege).map(([zug, tu]) => [
        zug,
        { id: zug, name: zug, absicht: [tu.some((b) => b.t === 'angriff') ? 'angriff' : 'pause'], tu },
      ]),
    ),
    muster: folge(...Object.keys(zuege)),
    ...mehr,
  }
  return id
}

// Drei Handlungen mit verschiedenem Schaden: So sieht man, welche ausgefallen ist.
maschine('dreier', 100, { eins: [hau(10)], zwei: [hau(20)], drei: [hau(30)] })
maschine('viermal', 100, { kratzen: [hau(5, 4)] })
maschine('markierer', 100, { zeig: [setz('markiert', 2, 'held')] })
