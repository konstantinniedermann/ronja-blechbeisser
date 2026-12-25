// Begleitangaben in M4A-Dateien (Programm, Titel, Zeitpunkt). Das Repo ist öffentlich: Sie gehören nicht hinein.

const HUELLEN = ['moov', 'trak', 'mdia']
/** Alle Kästen einer MP4-Datei, auch die in `moov` */
function* kaesten(b, ab = 0, bis = b.length) {
  for (let i = ab; i + 8 <= bis;) {
    const art = b.toString('latin1', i + 4, i + 8)
    let laenge = b.readUInt32BE(i)
    if (laenge === 1) laenge = Number(b.readBigUInt64BE(i + 8))
    if (laenge === 0) laenge = bis - i
    if (laenge < 8) return
    yield { art, ab: i, laenge }
    if (HUELLEN.includes(art)) yield* kaesten(b, i + 8, i + laenge)
    i += laenge
  }
}

/** Zeitpunkte von Entstehung und Änderung: in Fassung 0 je 4 Bytes, in Fassung 1 je 8 */
const zeiten = (b, ab) => b.subarray(ab + 12, ab + 12 + (b[ab + 8] === 1 ? 16 : 8))

/** Was an Angaben noch in der Datei steht */
export function angabenIn(b) {
  return [...kaesten(b)]
    .filter(({ art, ab, laenge }) =>
      ['udta', 'meta', 'uuid'].includes(art)
        ? laenge > 8
        : ['mvhd', 'tkhd', 'mdhd'].includes(art) && zeiten(b, ab).some((byte) => byte !== 0),
    )
    .map(({ art }) => art)
}
