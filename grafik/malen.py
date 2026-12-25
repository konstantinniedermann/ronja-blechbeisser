"""Gemalter Boden der Karten und das Zusammensetzen von Farbe und Licht. Nur numpy und pillow, kein Blender.

Alle Felder sind 2400 × 1080 gross (2 Bildpixel = 1 Weltpixel). Farben werden in sRGB 0 bis 1 gemalt.
Abstände sind entzerrte Weltpixel wie in src/sim/geometrie.ts (y durch 0.8), darum liegt der gemalte Weg genau dort,
wo die Simulation ihn hat.
"""
import math

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

B, H = 2400, 1080
STAUCHUNG = 0.8
_yy, _xx = np.mgrid[0:H, 0:B].astype(np.float32)
X, Y = _xx / 2, _yy / 2  # Weltpixel


def f(hexwert):
    h = hexwert.lstrip("#")
    return np.array([int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)


def stufe(wert, von, bis):
    """Weicher Übergang 0 bis 1."""
    t = np.clip((wert - von) / (bis - von), 0, 1)
    return t * t * (3 - 2 * t)


def rauschen(start, gross, oktaven=3, dehn=1.0, rest=0.5):
    """Wolkiges Rauschen um 0.5, gross = Fleckengrösse in Weltpixeln. dehn > 1: waagrecht gestreckt."""
    r = np.random.default_rng(start)
    aus, gewicht, summe = np.zeros((H, B), np.float32), 1.0, 0.0
    for k in range(oktaven):
        sx, sy = 2 * gross * dehn / 2**k, 2 * gross * STAUCHUNG / 2**k
        nx, ny = int(B / sx) + 4, int(H / sy) + 4
        klein = Image.fromarray(r.random((ny, nx), np.float32), "F")
        im = klein.resize((B, H), Image.BICUBIC, box=(1.2, 1.2, 1.2 + B / sx, 1.2 + H / sy))
        aus += gewicht * np.asarray(im)
        summe += gewicht
        gewicht *= rest
    aus = aus / summe
    return 0.5 + (aus - aus.mean()) / (aus.std() * 5)


def linie_abstand(punkte, x=None, y=None):
    """Abstand zur Linie und Strecke auf ihr, beides entzerrt. punkte: [(x, y), ...] in Weltpixeln."""
    x = X if x is None else x
    y = (Y if y is None else y) / STAUCHUNG
    d, s = np.full(x.shape, 1e9, np.float32), np.zeros(x.shape, np.float32)
    lauf = 0.0
    p = [(a, b / STAUCHUNG) for a, b in punkte]
    for (x0, y0), (x1, y1) in zip(p, p[1:]):
        l = math.hypot(x1 - x0, y1 - y0)
        if l < 1e-6:
            continue
        ux, uy = (x1 - x0) / l, (y1 - y0) / l
        t = np.clip((x - x0) * ux + (y - y0) * uy, 0, l)
        q = np.hypot(x - x0 - t * ux, y - y0 - t * uy)
        naeher = q < d
        d = np.where(naeher, q, d)
        s = np.where(naeher, lauf + t, s)
        lauf += l
    return d, s


def kreis(x, y):
    """Entzerrter Abstand zu einem Punkt."""
    return np.hypot(X - x, (Y - y) / STAUCHUNG)


def gefaelle(d):
    gy, gx = np.gradient(d)
    n = np.hypot(gx, gy) + 1e-6
    return gx / n, gy / n


def zellen(gx, gy, start, wackeln=0.38, versatz=0.5):
    """Pflaster: (Abstand zur Fuge, Zufallszahl je Stein, Höhe im Stein). gx, gy = Steingrösse in Weltpixeln."""
    r = np.random.default_rng(start)
    nx, ny = int(1200 / gx) + 6, int(540 / gy) + 6
    jx, jy = r.uniform(-wackeln, wackeln, (ny, nx)).astype(np.float32), r.uniform(-wackeln, wackeln, (ny, nx)).astype(np.float32)
    zufall = r.random((ny, nx)).astype(np.float32)
    v = Y / gy + 2
    zeile = np.floor(v).astype(int)
    f1, f2 = np.full((H, B), 9, np.float32), np.full((H, B), 9, np.float32)
    wer, oben = np.zeros((H, B), np.float32), np.zeros((H, B), np.float32)
    for dy in (-1, 0, 1):
        z = np.clip(zeile + dy, 0, ny - 1)
        u = X / gx + 2 - versatz * (z % 2)
        spalte = np.floor(u).astype(int)
        for dx in (-1, 0, 1):
            c = np.clip(spalte + dx, 0, nx - 1)
            ax, ay = u - (c + 0.5 + jx[z, c]), v - (z + 0.5 + jy[z, c])
            q = np.sqrt(ax * ax + ay * ay)
            neu = q < f1
            f2 = np.where(neu, f1, np.minimum(f2, q))
            wer = np.where(neu, zufall[z, c], wer)
            oben = np.where(neu, ay + 0.5 * ax, oben)
            f1 = np.where(neu, q, f1)
    return f2 - f1, wer, oben


class Bild:
    """Ein gemaltes Bodenbild."""

    def __init__(self, farbe):
        self.a = np.empty((H, B, 3), np.float32)
        self.a[:] = f(farbe)

    def lege(self, farbe, maske, deckung=1.0):
        m = (np.clip(maske, 0, 1) * deckung)[..., None]
        c = f(farbe) if isinstance(farbe, str) else farbe
        self.a = self.a * (1 - m) + c * m

    def mal(self, faktor, maske=1.0):
        """Abdunkeln oder aufhellen, faktor als Zahl oder Farbe."""
        q = f(faktor) if isinstance(faktor, str) else np.float32(faktor)
        m = np.asarray(maske, np.float32)
        self.a = self.a * (1 + (q - 1) * (m[..., None] if m.ndim else m))

    def flecken(self, start, gross, farben, grenzen, weich=0.02, maske=1.0, dehn=1.0, deckung=1.0):
        """Gemalte Farbflecken: für jede Farbe eine Schwelle im Rauschen (unter 0.5: dunkle Täler, sonst Höhen)."""
        n = rauschen(start, gross, 3, dehn)
        for c, g in zip(farben, grenzen):
            m = stufe(n, g + weich, g - weich) if g < 0.5 else stufe(n, g - weich, g + weich)
            self.lege(c, m * maske, deckung)
        return n

    def ueber(self, rgba):
        a = np.asarray(rgba, np.float32) / 255
        self.a = self.a * (1 - a[..., 3:]) + a[..., :3] * a[..., 3:]

    def striche(self, start, n, farben, maske, laenge=(4, 9), dick=1.1, neigung=0.45, deckung=150):
        """Kurze Halme als Pinselstriche, nur wo die Maske (0 bis 1) es zulässt."""
        r = np.random.default_rng(start)
        lage = Image.new("RGBA", (B, H))
        z = ImageDraw.Draw(lage)
        xs, ys = r.uniform(0, B, n), r.uniform(0, H, n)
        ja = maske[np.clip(ys.astype(int), 0, H - 1), np.clip(xs.astype(int), 0, B - 1)] > r.random(n)
        cs = [tuple(int(v * 255) for v in f(c)) for c in farben]
        for x, y in zip(xs[ja], ys[ja]):
            l, q = 2 * r.uniform(*laenge), r.normal(0, neigung)
            z.line((x, y, x + l * 0.45 * q, y - l * 0.6, x + l * q, y - l), fill=(*cs[r.integers(len(cs))], deckung), width=max(1, round(2 * dick * r.uniform(0.6, 1.2))))
        self.ueber(lage)

    def kiesel(self, start, n, farben, maske, gross=(1.5, 4), rand="#3a2c26", deckung=255):
        """Flache Steinchen mit Rand und Glanz."""
        r = np.random.default_rng(start)
        lage = Image.new("RGBA", (B, H))
        z = ImageDraw.Draw(lage)
        xs, ys = r.uniform(0, B, n), r.uniform(0, H, n)
        ja = maske[np.clip(ys.astype(int), 0, H - 1), np.clip(xs.astype(int), 0, B - 1)] > r.random(n)
        dunkel = tuple(int(v * 255) for v in f(rand))
        for x, y in zip(xs[ja], ys[ja]):
            a = 2 * r.uniform(*gross)
            b = a * r.uniform(0.5, 0.75)
            c = f(farben[r.integers(len(farben))])
            z.ellipse((x - a - 1.5, y - b - 0.8, x + a + 2, y + b + 2.6), fill=(*dunkel, int(deckung * 0.65)))
            z.ellipse((x - a, y - b, x + a, y + b), fill=(*[int(v * 255 * 0.86) for v in c], deckung))
            z.ellipse((x - a * 0.85, y - b * 0.95, x + a * 0.55, y + b * 0.4), fill=(*[int(min(1, v * 1.1) * 255) for v in c], deckung))
        self.ueber(lage)

    def laub(self, start, n, farben, maske, gross=(1.6, 3.2)):
        """Herabgefallene Blätter: kleine Spitzovale in alle Richtungen."""
        r = np.random.default_rng(start)
        lage = Image.new("RGBA", (B, H))
        z = ImageDraw.Draw(lage)
        xs, ys = r.uniform(0, B, n), r.uniform(0, H, n)
        ja = maske[np.clip(ys.astype(int), 0, H - 1), np.clip(xs.astype(int), 0, B - 1)] > r.random(n)
        for x, y in zip(xs[ja], ys[ja]):
            l, w = 2 * r.uniform(*gross), r.uniform(0, math.tau)
            c = f(farben[r.integers(len(farben))]) * r.uniform(0.75, 1.1)
            ux, uy = math.cos(w), math.sin(w) * 0.8
            vx, vy = -math.sin(w) * 0.42, math.cos(w) * 0.42 * 0.8
            p = [(x + l * (a * ux + q * vx), y + l * (a * uy + q * vy)) for a, q in ((-1, 0), (-0.3, 1), (0.4, 0.8), (1, 0), (0.4, -0.8), (-0.3, -1))]
            z.polygon([(a + 1, q + 1.6) for a, q in p], fill=(24, 26, 20, 120))
            z.polygon(p, fill=(*[int(min(1, v) * 255) for v in c], 235))
        self.ueber(lage)

    def weich(self, radius):
        im = Image.fromarray((np.clip(self.a, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius))
        self.a = np.asarray(im, np.float32) / 255


def weg(bild, d, s, stil, breite=32.0, start=1):
    """Malt einen Weg. d: Abstand zur Mitte, s: Strecke. stil: Farben und Art (erde, pflaster, platten, schnee)."""
    wackel = (rauschen(start + 90, 9, 2) - 0.5) * stil.get("wackeln", 3.4)
    e = breite - d + np.clip(wackel, -1.6, 1.6)  # > 0 innen
    innen = stufe(e, -0.4, 0.4)
    nx, ny = gefaelle(d)
    oben = np.clip(-(0.55 * nx + 0.84 * ny), 0, 1)  # Rand im Schatten der Böschung (oben links)
    unten = np.clip(0.55 * nx + 0.84 * ny, 0, 1)
    # Böschung: dunkler Saum aussen, unten heller Grat
    bild.mal(stil.get("saum", "#5c6a5a"), stufe(e, -9, -0.5) * (1 - innen) * 0.75)
    grund = Bild(stil.get("grund", "#888888"))
    if stil["art"] == "erde":
        grund.flecken(start, 34, [stil["dunkel"], stil["hell"]], [0.42, 0.57], 0.03)
        grund.flecken(start + 1, 9, [stil["dunkel"], stil["hell"]], [0.33, 0.68], 0.03, deckung=0.6)
        rille = np.exp(-(((d - 12.5) / 3.6) ** 2)) * stufe(rauschen(start + 2, 22), 0.36, 0.56)
        grund.lege(stil["rille"], rille, 0.62)
        grund.lege(stil["hell"], stufe(d, 7, 2) * stufe(rauschen(start + 3, 18), 0.42, 0.6), 0.5)
        grund.kiesel(start + 4, 5200, stil["steine"], stufe(d, 8, 31) * 0.55 * (d < breite - 2), (0.7, 2.3), stil["rand"], 215)
        grund.kiesel(start + 5, 900, stil["steine"], stufe(d, 20, 30) * 0.7 * (d < breite - 4), (2.0, 4.0), stil["rand"])
    else:
        gx, gy = stil.get("stein", (15, 10.5))
        fuge, wer, hoehe = zellen(gx, gy, start, stil.get("unruhe", 0.3))
        toene = np.stack([f(c) for c in stil["toene"]])
        grund.a = toene[(wer * len(toene)).astype(int).clip(0, len(toene) - 1)] * (0.94 + 0.12 * ((wer * 37) % 1))[..., None]
        grund.mal(1.13, stufe(hoehe, -0.12, -0.3) * stufe(fuge, 0.1, 0.2))
        grund.mal(0.82, stufe(hoehe, 0.12, 0.34))
        grund.lege(stil["rand"], stufe(fuge, 0.17, 0.07), 0.9)
        n = rauschen(start + 6, 30)
        grund.mal(0.86, stufe(n, 0.46, 0.38))
        grund.mal(1.08, stufe(n, 0.56, 0.64))
        if stil.get("moos"):
            grund.lege(stil["moos"], stufe(fuge, 0.2, 0.1) * stufe(rauschen(start + 8, 26), 0.52, 0.62) * stufe(d, 10, 26), 0.8)
    if stil.get("bord"):  # Randsteine
        lang = stil.get("bordlaenge", 13)
        teil = np.abs(((s / lang) % 1) - 0.5) * 2
        im_bord = stufe(e, -0.6, 0.2) * stufe(e, 7.6, 6.8)
        nummer = np.floor(s / lang)
        ton = 0.88 + 0.2 * ((np.sin(nummer * 12.9898) * 43758.5453) % 1)
        grund.lege(f(stil["bord"]) * ton[..., None], im_bord)
        grund.mal(1.14, im_bord * stufe(e, 2.6, 1.2) * unten)
        grund.lege(stil["rand"], np.maximum(stufe(teil, 0.84, 0.95) * im_bord, stufe(np.abs(e - 7.4), 1.3, 0.5)), 0.85)
    # Tiefe: Schatten der oberen Böschung, Licht am unteren Rand
    grund.mal(0.52, stufe(e, 9, 0) * oben)
    grund.mal(0.8, stufe(e, 5, 0) * (1 - oben))
    m = innen[..., None]
    bild.a = bild.a * (1 - m) + grund.a * m
    bild.lege(stil["rand"], stufe(np.abs(e + 0.6), 1.9, 0.9), 0.92)
    bild.mal(1.25, stufe(np.abs(e + 4.2), 2.0, 0.4) * unten * 0.8)
    return e


def wasser(bild, e, s, farben, start=5, tiefe=26, schaum=True, quer=None):
    """Bach oder Teich. e: Abstand vom Ufer nach innen (> 0 im Wasser), s: Strecke in Fliessrichtung."""
    tief, mittel, flach, glanz = farben
    ufer = (rauschen(start + 3, 12, 2) - 0.5) * 9
    e = e + ufer
    innen = stufe(e, -0.5, 0.5)
    bild.mal("#6b6256", stufe(e, -9, 0) * (1 - innen))
    w = Bild(flach)
    n = rauschen(start, 26)
    w.lege(mittel, stufe(e + (n - 0.5) * 22, tiefe * 0.18, tiefe * 0.3))
    w.lege(tief, stufe(e + (n - 0.5) * 34, tiefe * 0.52, tiefe * 0.7))
    # Fliesslinien: Rauschen in (Strecke, Abstand) abgetastet
    r = np.random.default_rng(start)
    feld = np.asarray(Image.fromarray(r.random((64, 64), np.float32), "F").resize((512, 512), Image.BICUBIC))
    # quer: Koordinate quer zum Fluss, bei stehendem Wasser einfach y
    i = (((e if quer is None else quer) * 9) % 512).astype(int)
    j = ((s * 1.15) % 512).astype(int)
    zug = feld[i, j]
    w.lege(glanz, stufe(zug, 0.74, 0.82) * stufe(e, 3, 8), 0.5)
    w.mal(0.86, stufe(zug, 0.26, 0.18) * stufe(e, 3, 8))
    if schaum:
        w.lege("#e6f4f2", stufe(np.abs(e - 2.6), 1.5, 0.5) * stufe(rauschen(start + 1, 10, 2), 0.42, 0.5), 0.75)
        w.lege("#e6f4f2", stufe(np.abs(e - 7.5 - (n - 0.5) * 8), 0.9, 0.3) * stufe(rauschen(start + 2, 12, 2), 0.55, 0.62), 0.55)
    m = innen[..., None]
    bild.a = bild.a * (1 - m) + w.a * m
    bild.lege("#20303a", stufe(np.abs(e + 0.4), 1.6, 0.7), 0.75)
    return e


# --- Farbe mal Licht --------------------------------------------------------------------------


def linear(a):
    return np.where(a <= 0.04045, a / 12.92, ((np.maximum(a, 0.04045) + 0.055) / 1.055) ** 2.4)


def srgb(a):
    a = np.clip(a, 0, 1)
    return np.where(a <= 0.0031308, a * 12.92, 1.055 * np.maximum(a, 0.0031308) ** (1 / 2.4) - 0.055)


def weichzeichnen(a, radius):
    """Gauss je Kanal auf einem Feld (Zahlen beliebig gross), gerechnet in halber Auflösung."""
    kanaele = a if a.ndim == 3 else a[..., None]
    h, b = kanaele.shape[:2]
    aus = []
    for k in range(kanaele.shape[2]):
        im = Image.fromarray(kanaele[..., k].astype(np.float32), "F")
        klein = im.resize((b // 4, h // 4), Image.BOX)
        # Pillow zeichnet "F" nicht weich, darum über zwei Kästen gleitend mitteln
        c = np.asarray(klein, np.float32)
        q = max(1, round(radius / 4))
        for _ in range(3):
            c = _kasten(_kasten(c, q).T, q).T
        aus.append(np.asarray(Image.fromarray(c, "F").resize((b, h), Image.BICUBIC)))
    r = np.stack(aus, -1)
    return r if a.ndim == 3 else r[..., 0]


def _kasten(a, q):
    p = np.pad(a, ((0, 0), (q + 1, q)), mode="edge")
    c = np.cumsum(p, 1, dtype=np.float64)
    return ((c[:, 2 * q + 1 :] - c[:, : -2 * q - 1]) / (2 * q + 1)).astype(np.float32)


def beleuchten(farbe, licht, stimmung):
    """farbe: sRGB 0 bis 1, licht: Lichtmenge je Bildpunkt (linear, 1 = volle Farbe), Leuchtendes hat Werte über 2.5."""
    glut = stufe(licht.max(-1), 1.8, 3.2)[..., None]
    l = np.minimum(licht, stimmung.get("deckel", 1.5))
    # Sehr helle Stellen sanft stauchen, damit Lampen die Farben nicht ausbrennen
    l = np.where(l > 0.9, 0.9 + (l - 0.9) * 0.55, l)
    # Was kein Lampenlicht abbekommt, wird kühler und dunkler: So bleiben die Lichtinseln warm und es ist Dämmerung.
    waerme = stufe(l[..., 0] / np.maximum(l[..., 2], 1e-3), 0.62, 1.15)[..., None]
    nacht = np.array(stimmung.get("nacht", (0.74, 0.83, 1.0)), np.float32)
    l = l * (nacht + (1 - nacht) * waerme)
    c = linear(farbe)
    gluehen = c * glut
    schein = weichzeichnen(gluehen, 22) * 0.7 + weichzeichnen(gluehen, 90) * 0.7
    # Leuchtendes selbst bekommt keinen Schein dazu, sonst kippt warmes Gelb ins Grelle
    aus = c * l * (1 - glut) + c * 1.02 * glut + schein * (1 - 0.85 * glut) * stimmung.get("schein", 0.8)
    a = srgb(aus)
    grau = a.mean(-1, keepdims=True)
    a = grau + (a - grau) * stimmung.get("satt", 1.12)
    k = stimmung.get("kontrast", 1.06)
    return np.clip((a - 0.45) * k + 0.45, 0, 1)


def als_bild(a, alpha=None):
    q = (np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)
    if alpha is None:
        return Image.fromarray(q, "RGB")
    return Image.fromarray(np.dstack([q, (np.clip(alpha, 0, 1) * 255 + 0.5).astype(np.uint8)]), "RGBA")
