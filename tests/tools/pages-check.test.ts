import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { crc32 } from 'node:zlib'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const CHECK = resolve('tools/pages-check.mjs')
let wurzel = ''

beforeAll(() => {
  wurzel = mkdtempSync(join(tmpdir(), 'pages-check-'))
})
afterAll(() => {
  rmSync(wurzel, { recursive: true, force: true })
})

type Datei = [pfad: string, inhalt: string | Buffer]

const sw = (stand: unknown): string => `// Kopf\nconst STAND = ${JSON.stringify(stand)}\nself.x = STAND`
const swFuer = (pfade: string[]): string => {
  const eintraege = (imKern: boolean) =>
    pfade.filter((p) => (p === 'index.html') === imKern).map((p) => [p, 'hash'])
  return sw({ version: 'v1', kern: eintraege(true), rest: eintraege(false) })
}

/** Ohne eigenes sw.js kommt ein passendes dazu. */
function lauf(dateien: Datei[], { ohneSw = false, streng = false } = {}) {
  if (!ohneSw && !dateien.some(([p]) => p === 'sw.js'))
    dateien = [...dateien, ['sw.js', swFuer(dateien.map(([p]) => p))]]
  const ordner = mkdtempSync(join(wurzel, 'dist-'))
  for (const [pfad, inhalt] of dateien) {
    mkdirSync(dirname(join(ordner, pfad)), { recursive: true })
    writeFileSync(join(ordner, pfad), inhalt)
  }
  const r = spawnSync('node', [CHECK, ordner], {
    encoding: 'utf8',
    env: { ...process.env, BLECH_STRENG: streng ? '1' : '' },
  })
  return { code: r.status, verstoesse: r.stderr.trim().split('\n').slice(1), ausgabe: r.stdout }
}

function webp(art?: string): Buffer {
  const stueck = (name: string) => {
    const laenge = Buffer.alloc(4)
    laenge.writeUInt32LE(4)
    return Buffer.concat([Buffer.from(name), laenge, Buffer.from('abcd')])
  }
  const rumpf = Buffer.concat([Buffer.from('WEBP'), stueck('VP8 '), ...(art ? [stueck(art)] : [])])
  const laenge = Buffer.alloc(4)
  laenge.writeUInt32LE(rumpf.length)
  return Buffer.concat([Buffer.from('RIFF'), laenge, rumpf])
}

function png(art?: string, daten = 'File\0/pfad/szene.blend'): Buffer {
  const stueck = (name: string, inhalt: string) => {
    const rumpf = Buffer.from(name + inhalt, 'latin1')
    const laenge = Buffer.alloc(4)
    const summe = Buffer.alloc(4)
    laenge.writeUInt32BE(rumpf.length - 4)
    summe.writeUInt32BE(crc32(rumpf))
    return Buffer.concat([laenge, rumpf, summe])
  }
  return Buffer.concat([
    Buffer.from('\x89PNG\r\n\x1a\n', 'latin1'),
    stueck('IHDR', '0'.repeat(13)),
    ...(art ? [stueck(art, daten)] : []),
    stueck('IEND', ''),
  ])
}

function jpg(mitExif: boolean): Buffer {
  const exif = mitExif ? '\xff\xe1\x00\x08Exif\x00\x00' : ''
  return Buffer.from(`\xff\xd8\xff\xe0\x00\x02${exif}\xff\xda\x00\x02\xff\xd9`, 'latin1')
}

/** M4A mit einem Kopf (mvhd); `zeiten` sind Entstehung und Änderung */
function m4a(fassung: 0 | 1, zeiten: [number, number]): Buffer {
  const kasten = (art: string, inhalt: Buffer) => {
    const laenge = Buffer.alloc(4)
    laenge.writeUInt32BE(inhalt.length + 8)
    return Buffer.concat([laenge, Buffer.from(art), inhalt])
  }
  const kopf = Buffer.alloc(100)
  kopf[0] = fassung
  zeiten.forEach((zeit, i) => {
    if (fassung === 1) kopf.writeBigUInt64BE(BigInt(zeit), 4 + 8 * i)
    else kopf.writeUInt32BE(zeit, 4 + 4 * i)
  })
  // Zeitmassstab gleich dahinter: gehört nicht zu den Angaben.
  kopf.writeUInt32BE(44_100, fassung === 1 ? 20 : 12)
  return Buffer.concat([kasten('ftyp', Buffer.from('M4A ')), kasten('moov', kasten('mvhd', kopf))])
}

const SEITE =
  '<!-- https://kommentar.example --><link href="./a.css"><img src="data:image/png;base64,AA">' +
  '<script type="module" src="./a.js"></script>'

describe('pages-check', () => {
  it('lässt einen sauberen Build durch', () => {
    const js = [
      '/**\n * fetch("http://x.example/a.png")\n */',
      '// import("https://x.example")',
      'const ns=["http://www.w3.org/2000/svg","http://www.w3.org/1999/xhtml","http://www.w3.org/1999/xlink"]',
      'const muster=/^(?:data:|http:\\/\\/|https:\\/\\/|\\/\\/)/;fetch("./m.json");a.split("/")',
    ].join('\n')
    expect(
      lauf([
        ['index.html', SEITE],
        ['a.css', '/* url(http://x) */ a{background:url("./b.webp")} b{c:url(#f)}'],
        ['a.js', js],
        ['m.json', '{"a":"./b.webp"}'],
        ['b.webp', webp()],
        ['b.png', png()],
        ['v0.m4a', m4a(0, [0, 0])],
        ['v1.m4a', m4a(1, [0, 0])],
        ['b.jpg', jpg(false)],
        ['b.svg', '<svg xmlns="http://www.w3.org/2000/svg"><use href="#a"/></svg>'],
      ]),
    ).toMatchObject({ code: 0, verstoesse: [] })
  })

  it.each<[string, ...Datei]>([
    ['absoluter Pfad im HTML', 'index.html', '<script src="/assets/a.js"></script>'],
    ['fremdes Stylesheet', 'index.html', "<link href='https://fonts.example/a.css'>"],
    ['protokollrelativ', 'index.html', '<img src=//cdn.example/a.png>'],
    ['srcset', 'index.html', '<img srcset="./a.png 1x, https://x.example/b.png 2x">'],
    ['Weiterleitung', 'index.html', '<meta content="0; url=https://x.example">'],
    ['Inline-Stil', 'index.html', '<style>a{b:url(/a.png)}</style>'],
    ['Inline-Skript', 'index.html', '<script>window.open("https://x.example")</script>'],
    ['on-Attribut', 'index.html', `<button onclick="fetch('https://x.example/a')">x</button>`],
    ['javascript-Ziel', 'index.html', `<a href="javascript:window.open('https://x.example')">x</a>`],
    ['CSS url()', 'a.css', 'a{b:url( https://x.example/a.png )}'],
    ['CSS @import', 'a.css', '@import "https://x.example/a.css";'],
    ['CSS absolut', 'a.css', 'a{b:url("/fonts/a.woff2")}'],
    ['fetch', 'a.js', 'fetch("https://api.example/x")'],
    ['Vorlage', 'a.js', 'fetch(`http://api.example/${a}`)'],
    ['import()', 'a.js', 'import("https://x.example/m")'],
    ['import from', 'a.js', 'import{a}from"https://x.example/m"'],
    ['XHR', 'a.js', 'x.open("GET","http://x.example/a")'],
    ['WebSocket', 'a.js', 'new WebSocket("wss://x.example")'],
    ['window.open', 'a.js', 'window.open("https://x.example")'],
    ['location.assign', 'a.js', 'location.assign("https://x.example")'],
    ['location.replace', 'a.js', "location.replace('https://x.example')"],
    ['Umweg über Konstante', 'a.js', 'const u="https://x.example";fetch(u)'],
    ['setAttribute', 'a.js', 'a.setAttribute("href","https://x.example")'],
    ['innerHTML', 'a.js', `e.innerHTML='<a href="https://x.example">x</a>'`],
    ['protokollrelative Zeichenkette', 'a.js', 'const u="//x.example/a";fetch(u)'],
    ['absoluter Ladepfad', 'a.js', 'load.image("a","/assets/a.webp")'],
    ['JSON', 'm.json', '{"a":["https://x.example/a"]}'],
    ['Webmanifest', 'm.webmanifest', '{"start_url":"/ronja/"}'],
    ['kaputtes JSON', 'm.json', '{'],
    ['WebP EXIF', 'b.webp', webp('EXIF')],
    ['WebP XMP', 'b.webp', webp('XMP ')],
    ['PNG eXIf', 'b.png', png('eXIf')],
    ['PNG tEXt', 'b.png', png('tEXt')],
    ['PNG zTXt', 'b.png', png('zTXt')],
    ['PNG iTXt', 'b.png', png('iTXt')],
    ['PNG XMP', 'b.png', png('iTXt', 'XML:com.adobe.xmp\0x')],
    ['JPEG EXIF', 'b.jpg', jpg(true)],
    ['JPEG mit falscher Endung', 'b.webp', jpg(true)],
    ['M4A Entstehung', 'a.m4a', m4a(0, [3_800_000_000, 0])],
    ['M4A Änderung', 'a.m4a', m4a(0, [0, 3_800_000_000])],
    ['M4A Fassung 1 Entstehung', 'a.m4a', m4a(1, [3_800_000_000, 0])],
    ['M4A Fassung 1 Änderung', 'a.m4a', m4a(1, [0, 3_800_000_000])],
    ['Ordner fotos', 'fotos/a.txt', 'x'],
    ['HEIC', 'a.HEIC', 'x'],
    ['Kameraname', 'assets/IMG_1234.jpg', jpg(false)],
    ['zu gross', 'gross.bin', Buffer.alloc(25_000_001)],
  ])('meldet: %s', (_, pfad, inhalt) => {
    const dateien: Datei[] = [[pfad, inhalt]]
    if (pfad !== 'index.html') dateien.push(['index.html', SEITE])
    const { code, verstoesse } = lauf(dateien)
    expect(code).toBe(1)
    expect(verstoesse).toHaveLength(1)
  })

  it.each<[string, string, string]>([
    ['Vorlage ohne Eintrag', "const STAND = { version: '', kern: [], rest: [] }", 'nicht eingetragen'],
    ['ganz leer', '', 'nicht eingetragen'],
    ['ohne Version', sw({ version: '', kern: [['index.html', 'h']], rest: [] }), 'ohne Version'],
    ['leere Liste', sw({ version: 'v1', kern: [], rest: [] }), 'leere Dateiliste'],
    ['Liste fehlt', sw({ version: 'v1' }), 'leere Dateiliste'],
    ['Datei gibt es nicht', swFuer(['index.html', 'weg.js']), '«weg.js» gibt es nicht'],
    ['Datei nicht gelistet', swFuer(['index.html']), '«a.js» fehlt in der Dateiliste'],
  ])('meldet den Service Worker: %s', (name, inhalt, meldung) => {
    const dateien: Datei[] = [
      ['index.html', SEITE],
      ['sw.js', inhalt],
    ]
    if (name === 'Datei nicht gelistet') dateien.push(['a.js', ''])
    const { code, verstoesse } = lauf(dateien)
    expect(code).toBe(1)
    expect(verstoesse).toEqual([expect.stringContaining(meldung)])
  })

  it('meldet einen fehlenden Service Worker', () => {
    expect(lauf([['index.html', SEITE]], { ohneSw: true })).toMatchObject({
      code: 1,
      verstoesse: ['- sw.js fehlt'],
    })
  })

  it('begrenzt den Kern auf 2 MB, Bilder und Musik zählen nicht dazu', () => {
    const viel = Buffer.alloc(2_000_001)
    const mit = (kern: string[], rest: string[]) =>
      lauf([
        ['index.html', SEITE],
        ['a.bin', viel],
        ['sw.js', sw({ version: 'v1', kern: kern.map((p) => [p, 'h']), rest: rest.map((p) => [p, 'h']) })],
      ])
    expect(mit(['index.html'], ['a.bin']).code).toBe(0)
    expect(mit(['index.html', 'a.bin'], []).verstoesse).toEqual([expect.stringContaining('Titel 2.0 MB')])
  })

  it('fehlende App-Symbole: Hinweis, streng ein Verstoss', () => {
    const seite: Datei[] = [['index.html', SEITE]]
    const symbole: Datei[] = ['icons/icon-192.png', 'icons/icon-512.png'].map((p) => [p, png()])
    const offen = lauf(seite)
    expect(offen.code).toBe(0)
    expect(offen.ausgabe).toContain('Hinweis: App-Symbol «icons/icon-192.png» fehlt')
    expect(lauf(seite, { streng: true })).toMatchObject({ code: 1, verstoesse: { length: 2 } })
    expect(lauf([...seite, ...symbole], { streng: true }).code).toBe(0)
  })

  it('verlangt index.html und einen lesbaren Ordner', () => {
    expect(lauf([['a.txt', 'x']]).code).toBe(1)
    expect(spawnSync('node', [CHECK, join(wurzel, 'gibtsnicht')]).status).toBe(1)
    expect(spawnSync('node', [CHECK]).status).toBe(1)
  })
})
