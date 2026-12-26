// Prüft alles, was in src/daten/hunde/<hund>.ts steht. Jeder Hund ruft das in seiner Testdatei mit seinen Sollzahlen auf;
// der Wortlaut liegt daneben in __snapshots__/<hund>.test.ts.snap.
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { heldDef, KARTEN, karte, relikt } from '../../../src/daten/index.ts'
import {
  alsText,
  kartentext,
  kurzzahl,
  leckerlitext,
  relikttext,
  zustandstext,
} from '../../../src/daten/kartentext.ts'
import { spielerin } from '../../../src/sim/bots/spielerin.ts'
import { zufallsbot } from '../../../src/sim/bots/zufallsbot.ts'
import { brauchtZiel, kostenVon, vorschau } from '../../../src/sim/kampf.ts'
import { neuerLauf, tu } from '../../../src/sim/lauf.ts'
import type { Baustein, KarteDef, ReliktDef, Seltenheit } from '../../../src/sim/typen.ts'
import { stroeme, waehleAus } from '../../../src/sim/zufall.ts'
import { GELIEHEN } from '../../../src/ui/geliehen.ts'
import { pruefeLauf } from '../../../src/ui/laufpruefung.ts'
import { TRENNUNG } from '../../../src/ui/texte.ts'
import { frist } from '../../../tools/grenzen.ts'
import { type Hundeprobe, probe } from '../../sim/hunde/hilfe.ts'
import { bausteineVon, gemeinsame, HUNDE, type Hundename, umbruch } from '../herkunft.ts'
import {
  gratisAusloeser,
  gratisNachschub,
  hakenBegrenzt,
  kartenJeZug,
  NOTBREMSE,
  oft,
  pusteKommtWieder,
  treibt,
} from '../schleifenhilfe.ts'

export interface Soll {
  karten: Partial<Record<Seltenheit, number>>
  relikte: Partial<Record<ReliktDef['stufe'], number>>
  leckerli: number
  /** Kennung → Punkte, die mit diesem Hund gesammelt sein müssen */
  pakete: Record<string, number>
  /** Startdeck: Kennung → Anzahl */
  deck: Record<string, number>
  /** Für jedes Relikt eine Probe im Kampf */
  relikteImKampf: Record<string, () => void>
}

const BILDER = join(import.meta.dirname, '../../../public/assets')
const gibtBild = (ordner: string, name: string) => existsSync(join(BILDER, ordner, `${name}.webp`))
const gibtSymbol = (name: string) => gibtBild('symbole', GELIEHEN[name] ?? name)

const zaehle = (liste: readonly string[]) => {
  const n: Record<string, number> = {}
  for (const x of liste) n[x] = (n[x] ?? 0) + 1
  return n
}

/** Lagen, in denen jede Mechanik etwas vorfindet */
const LAGEN: Record<string, (p: Hundeprobe) => void> = {
  leer: () => {},
  voll: (p) => {
    const { k } = p
    const neu = (id: string) => ({ nr: k.naechsteNr++, id, plus: false })
    k.schutz = 23
    k.zustaende = { biss: 2, flink: 1, struppig: 3 }
    k.gegner.forEach((g, i) => Object.assign(g.zustaende, { nass: 9 - i, frost: 3, markiert: 2 }))
    const ziel = k.gegner[0]!.nr
    const nr = k.naechsteNr++
    k.echos = [{ nr, id: 'schnapper', plus: false, ziel, zuege: 1 }]
    k.gruben = [
      { karte: neu('ducken'), zuege: 2 },
      { karte: neu('schnapper'), zuege: 1 },
    ]
  },
  eingefroren: (p) => {
    p.k.zustaende = { matt: 1, zerzaust: 1 }
    for (const g of p.k.gegner) g.zustaende.eingefroren = 1
  },
}

export function pruefeHund(hund: Hundename, soll: Soll): void {
  const datei = HUNDE[hund]
  const { KARTEN: karten, RELIKTE: relikte, LECKERLI: leckerli, ZUSTAENDE: zustaende, PAKETE: pakete } = datei
  const spielbar = karten.filter((k) => k.kosten !== null)
  const formen = spielbar.flatMap((k) => [k.id, `${k.id}+`])

  describe('Mengen und Verweise', () => {
    it('Sollzahlen', () => {
      expect(zaehle(karten.map((k) => k.selten))).toEqual(soll.karten)
      expect(zaehle(relikte.map((r) => r.stufe))).toEqual(soll.relikte)
      expect(leckerli).toHaveLength(soll.leckerli)
      expect(Object.fromEntries(pakete.map((p) => [p.id, p.punkte]))).toEqual(soll.pakete)
      expect(Object.keys(soll.relikteImKampf).sort()).toEqual(relikte.map((r) => r.id).sort())
      expect(zaehle(datei.HELD?.deck ?? [])).toEqual(soll.deck)
    })

    it('alles gehört diesem Hund, Startdeck und Startrelikt gibt es', () => {
      for (const d of [...karten, ...relikte, ...leckerli, ...pakete]) expect(d.held, d.id).toBe(hund)
      for (const p of pakete) {
        for (const id of p.karten) expect(karte(id).held, p.id).toBe(hund)
        for (const id of p.relikte) expect(relikt(id).held, p.id).toBe(hund)
      }
      const held = datei.HELD
      if (!held) return
      expect(held.id).toBe(hund)
      expect(relikt(held.relikt)).toMatchObject({ stufe: 'start', held: hund })
      for (const id of held.deck) expect(karte(id)).toMatchObject({ selten: 'start', held: hund })
    })

    it('jeder eigene Zustand kommt vor', () => {
      const benutzt = new Set(
        [...karten.flatMap(bausteineVon), ...leckerli.flatMap((l) => l.tu)]
          .concat([...relikte, ...zustaende].flatMap((d) => (d.haken ?? []).flatMap((h) => h.tu)))
          .flatMap(alleZustaende),
      )
      expect(zustaende.map((z) => z.id).filter((id) => !benutzt.has(id))).toEqual([])
    })

    it('Bilder gibt es', () => {
      for (const k of karten) {
        expect(gibtBild('karten', `${k.bild.hund ?? hund}_${k.bild.pose}`), `${k.id}: Pose`).toBe(true)
        if (k.bild.symbol) expect(gibtSymbol(k.bild.symbol), `${k.id}: Symbol`).toBe(true)
      }
      for (const r of relikte) expect(gibtSymbol(`relikt_${r.id}`), r.id).toBe(true)
      for (const l of leckerli) expect(gibtSymbol(`leckerli_${l.id}`), l.id).toBe(true)
      for (const z of zustaende) expect(gibtSymbol(`zustand_${z.bild ?? z.id}`), z.id).toBe(true)
    })
  })

  describe('Texte', () => {
    it('lange Wörter im Namen haben eine Trennstelle (TRENNUNG in src/ui/texte.ts)', () => {
      const lang = karten.flatMap((k) => k.name.split(' ')).filter((w) => w.length > 10)
      expect(lang.filter((w) => !TRENNUNG[w.toLowerCase()])).toEqual([])
    })

    it('jede Karte höchstens drei Zeilen zu 34 Zeichen, auch im Kampf; Relikte und Leckerli unter 80', () => {
      for (const k of karten)
        for (const plus of [false, true])
          for (const lage of [null, ...Object.keys(LAGEN)]) {
            const p = probe({ held: hund })
            if (lage) LAGEN[lage]!(p)
            const zeilen = umbruch(kartentext(k, plus, lage ? p.l : null).map(alsText))
            expect(zeilen.length, `${k.id}: ${zeilen.join(' / ')}`).toBeLessThanOrEqual(3)
            for (const z of zeilen) expect(z.length, z).toBeLessThanOrEqual(34)
          }
      for (const r of relikte) expect(alsText(relikttext(r.id)).length, r.id).toBeLessThanOrEqual(80)
      for (const l of leckerli) expect(alsText(leckerlitext(l.id)).length, l.id).toBeLessThanOrEqual(80)
    })

    if (karten.length + relikte.length > 0) {
      it('Wortlaut', () => {
        const kosten = (k: KarteDef) => {
          const [a, b] = [k.kosten ?? '-', karte(k.id, true).kosten ?? '-']
          return a === b ? a : `${a}, ausgebaut ${b}`
        }
        const zeilen = karten.map((k) => {
          const [normal, plus] = [false, true].map((p) => kartentext(k, p).map(alsText).join(' / '))
          return `${k.name} (${kosten(k)}): ${normal}${plus === normal ? '' : `  +  ${plus}`}`
        })
        expect(zeilen.join('\n')).toMatchSnapshot('Karten')
        expect(
          [
            ...relikte.map((r) => `${r.name}: ${alsText(relikttext(r.id))}`),
            ...leckerli.map((l) => `${l.name}: ${alsText(leckerlitext(l.id))}`),
            ...zustaende.map((z) => `${z.name}: ${alsText(zustandstext(z.id, 1))}`),
          ].join('\n'),
        ).toMatchSnapshot('Relikte, Leckerli, Zustände')
      })
    }
  })

  // Solange die Datei leer ist, gibt es hier nichts zu prüfen.
  if (karten.length > 0)
    describe('Im Kampf', () => {
      for (const name of formen)
        it(`${name}: Text, Vorschau und Wirkung passen zusammen`, () => pruefeKarte(hund, name))
      for (const [id, pruefe] of Object.entries(soll.relikteImKampf)) it(id, pruefe)
      for (const l of leckerli)
        it(l.id, () => {
          for (const lage of Object.values(LAGEN)) {
            const p = probe({ held: hund, gegner: ['puppe', 'puppe'], leckerli: [l.id], kraft: 30 })
            lage(p)
            expect(
              p.tu({ art: 'leckerli', platz: 0, ziel: p.g0.nr }) || p.tu({ art: 'leckerli', platz: 0 }),
            ).toBe(true)
          }
        })

      it('zufällige Kämpfe enden, jeder Stand ist ladbar', { timeout: frist(60_000) }, () => {
        const w = { zufall: stroeme(hund) }
        const zieh = (liste: readonly { id: string }[], n: number) =>
          Array.from({ length: n }, () => waehleAus(w, 'weg', liste).id)
        for (let i = 0; i < 60; i++) {
          const p = probe({
            held: hund,
            seed: `${hund}${i}`,
            deck: zieh(karten, 14).map((id, n) => (n % 3 ? id : `${id}+`)),
            gegner: ['toaster', 'waschmaschine', 'drohne'].slice(0, 1 + (i % 3)),
            relikte: relikte.length ? [...new Set(zieh(relikte, 3))] : [],
          })
          p.l.kraft = p.l.maxKraft = 200
          const bot = i % 2 ? zufallsbot(`B${i}`, 0.95) : spielerin('umsichtig')
          for (let n = 0; p.l.phase === 'kampf'; n++) {
            if (n > 3000) throw new Error(`Kampf ${i} endet nicht`)
            expect(p.tu(bot.waehle(p.l))).toBe(true)
          }
        }
      })

      if (datei.HELD)
        it('ganze Läufe bis zum Ende', { timeout: frist(60_000) }, () => {
          for (let i = 0; i < 6; i++) {
            const frei = i % 2 ? pakete.flatMap((p) => [...p.karten, ...p.relikte]) : []
            let l = neuerLauf({ seed: `${hund}${i}`, held: hund, stufe: 0, frei })
            expect([l.maxKraft, l.deck.length]).toEqual([heldDef(hund).kraft, heldDef(hund).deck.length])
            if (i < 3) l = { ...l, kraft: 5000, maxKraft: 5000 }
            const bot = zufallsbot(`L${i}`, 0.95)
            while (l.phase !== 'sieg' && l.phase !== 'niederlage') {
              const neu = tu(l, bot.waehle(l)).lauf
              expect(neu).not.toBe(l)
              l = neu
            }
            expect(pruefeLauf(l)).toBeNull()
          }
        })
    })

  describe('Keine Endlosschleifen', () => {
    it('Bauregeln', () => {
      expect(formen.filter(gratisNachschub)).toEqual([])
      expect(formen.filter(pusteKommtWieder)).toEqual([])
      expect(formen.filter(gratisAusloeser)).toEqual([])
      for (const d of [...relikte, ...zustaende])
        for (const h of d.haken ?? []) expect(hakenBegrenzt(h), d.id).toBe(true)
    })

    if (formen.length > 0) {
      const pool = formen.filter(treibt)
      const o = { held: hund, relikte: relikte.map((r) => r.id) }
      it(
        'je zwei Karten: höchstens einmal mehr als 25 Karten in einem Zug',
        { timeout: frist(60_000) },
        () => {
          // Wer Karten zurückholt, sucht sich dazu die billigsten.
          const dazu = formen.filter(
            (name) => (karte(name.replace('+', ''), name.endsWith('+')).kosten ?? 9) <= 1,
          )
          const schlimm: string[] = []
          for (const a of pool)
            for (const b of dazu) {
              const n = kartenJeZug(oft(5, a, b), true, o)
              if (n.filter((x) => x > 25).length > 1) schlimm.push(`${a}, ${b}: ${n.join(' ')}`)
            }
          expect(schlimm).toEqual([])
        },
      )

      // Zurückholen verlängert einen Zug auch ohne Schleife (5 Flummis und 5 Bring!+ ergeben 30 Karten), darum zählt hier
      // nur die Notbremse.
      it(
        'je drei Karten, die nichts kosten oder treiben: Kein Zug erreicht die Notbremse',
        {
          timeout: frist(90_000),
        },
        () => {
          const schlimm: string[] = []
          for (let a = 0; a < pool.length; a++)
            for (let b = a; b < pool.length; b++)
              for (let c = b; c < pool.length; c++)
                for (const sammeln of [false, true]) {
                  const n = kartenJeZug(oft(4, pool[a]!, pool[b]!, pool[c]!), true, o, sammeln)
                  if (Math.max(...n) >= NOTBREMSE)
                    schlimm.push(`${pool[a]}, ${pool[b]}, ${pool[c]}: ${n.join(' ')}`)
                }
          expect(schlimm).toEqual([])
        },
      )

      // Neutrale Karten kann jeder Hund finden. Unter halber Kraft geben manche Puste statt Karten.
      it.each([72, 20])(
        'mit neutralen Karten und %i Kraft: Kein Zug erreicht die Notbremse',
        { timeout: frist(90_000) },
        (kraft) => {
          const neutral = gemeinsame(KARTEN)
            .filter((k) => k.held === 'neutral' && k.nurHeld === undefined)
            .map((k) => `${k.id}+`)
            .filter(treibt)
          expect(neutral).toContain('letzteReserve+')
          const alle = [...pool, ...neutral]
          const schlimm: string[] = []
          for (let a = 0; a < alle.length; a++)
            for (let b = a; b < alle.length; b++)
              for (let c = Math.max(b, pool.length); c < alle.length; c++)
                for (const sammeln of [false, true]) {
                  const deck = oft(4, alle[a]!, alle[b]!, alle[c]!)
                  const n = kartenJeZug(deck, true, { ...o, kraft }, sammeln)
                  if (Math.max(...n) >= NOTBREMSE)
                    schlimm.push(`${alle[a]}, ${alle[b]}, ${alle[c]}: ${n.join(' ')}`)
                }
          expect(schlimm).toEqual([])
        },
      )
    }
  })
}

const alleZustaende = (b: Baustein): string[] => {
  if (b.t === 'zustand') return [b.z]
  if (b.t === 'entladen' || b.t === 'rempeln') return b.tu.flatMap(alleZustaende)
  if (b.t === 'wenn') return [...b.dann, ...(b.sonst ?? [])].flatMap(alleZustaende)
  return []
}

/** Trifft offene Wahlen, bis keine mehr da ist */
function waehleAlles(p: Hundeprobe, wo: string): void {
  for (let w = p.l.kampf?.wahl; w; w = p.l.kampf?.wahl)
    expect(p.tu({ art: 'waehle', nrn: w.nrn.slice(0, w.anzahl) }), wo).toBe(true)
}

function pruefeKarte(hund: Hundename, name: string): void {
  const plus = name.endsWith('+')
  const id = name.replace('+', '')
  const d = karte(id, plus)
  for (const [lage, richteEin] of Object.entries(LAGEN))
    for (const wieviele of [1, 3])
      for (const fund of [false, true]) {
        const p = probe({
          held: hund,
          gegner: Array<string>(wieviele).fill('puppe'),
          hand: [name, 'ducken', 'schnapper'],
          zug: Array<string>(12).fill('ducken'),
          ablage: ['schnapper', 'ducken'],
          puste: 9,
          kraft: 40,
        })
        for (const g of p.k.gegner) g.kraft = g.maxKraft = 1000
        richteEin(p)
        const c = p.k.hand[0]!
        if (fund) c.fund = true
        expect(kostenVon(p.l, c), name).not.toBeNull()
        const ziel = p.g[0]!
        const text = kartentext(c, plus, p.l, ziel.nr).map(alsText).join(' ')
        const wo = `${name}, ${lage}, ${wieviele}${fund ? ', Fundstück' : ''}: ${text}`
        expect(text, wo).not.toMatch(/NaN|undefined|⟦|-\d/)
        const kurz = kurzzahl(c, plus, p.l, ziel.nr)
        const v = vorschau(p.l, c.nr, ziel.nr)
        const schutz = p.k.schutz
        if (brauchtZiel(c)) p.spiele(id, ziel)
        else p.spiele(id)

        // Der erste Treffer ist die grosse Zahl auf der Karte.
        const treffer = p
          .finde('schaden')
          .find((e) => e.wer !== 'held' && (wieviele === 1 || e.wer === ziel.nr))
        if (kurz?.art === 'schaden' && !kurz.je && treffer)
          expect(treffer.kraft + treffer.schutz, wo).toBe(kurz.wert)
        const gewonnen = p.finde('schutz').find((e) => e.wer === 'held')
        if (kurz?.art === 'schutz' && gewonnen) expect(gewonnen.n, wo).toBe(kurz.wert)

        const offen = p.k.wahl !== null || bausteineVon(d).some((b) => 'ziel' in b && b.ziel === 'zufall')
        if (!offen) {
          expect(
            p.k.gegner.map((g) => 1000 - g.kraft),
            wo,
          ).toEqual(p.k.gegner.map((g) => v.gegner.find((x) => x.nr === g.nr)?.kraft ?? 0))
          if (!bausteineVon(d).some((b) => b.t === 'rempeln')) expect(p.k.schutz - schutz, wo).toBe(v.schutz)
        }
        waehleAlles(p, wo)
        expect(p.k.rest, wo).toEqual([])
        if (d.art === 'talent') expect(Object.keys(p.k.zustaende).length, wo).toBeGreaterThan(0)
        // Zwei Züge weiter: Haken, Echos, Vergrabenes
        p.zugEnde()
        waehleAlles(p, wo)
        p.zugEnde()
      }
}
