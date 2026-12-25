"""Symbole der Oberfläche (128 × 128) und App-Symbole.

grafik/blender.sh grafik/symbole.py [symbole icons blatt] [name ...]
  Namen allein rendern nur diese Symbole. `blatt` legt alle auf dunklen und hellen Grund, zum Ansehen.
Im Manifest: bilder["symbol_<name>"] = "bilder/symbol_<name>.webp".
"""
import math
import sys
from pathlib import Path

from PIL import Image, ImageDraw

import hund
import stil
from formen import (
    ARBEIT, TAU, bild, gruppe, herz_umriss, kiste, klumpen, kugel, platte, polster, ring, rohr, stern_umriss, stoff, szene, tuch,
    verlauf, zylinder,
)
from geraete import knochen
from packen import teil_schreiben, webp

ICONS = Path(__file__).resolve().parent.parent / "public" / "icons"
L = 0.028  # Kontur: Die Symbole erscheinen oft nur 24 bis 40 Pixel gross


def flach(farbe):
    return stoff(farbe, matt=True)


def kreis_umriss(r, n=40, x=0.0, z=0.0):
    return [(x + r * math.cos(TAU * i / n), z + r * math.sin(TAU * i / n)) for i in range(n)]


def glanz(x, z, b, h, w=-35, y=-0.09):
    with gruppe((x, y, z), (0, w, 0)):
        kugel((0, 0, 0), (b, 0.01, h), flach("#ffffff"), linie=0)


def pfote(farbe, x=0.0, z=0.0, g=1.0, y=0.0, linie=L):
    m = stoff(farbe, schatten=0.76)
    with gruppe((x, y, z), groesse=g):
        klumpen([(0, 0, -0.09, (0.13, 0.05, 0.085)), (-0.075, 0, -0.125, (0.07, 0.05, 0.06)), (0.075, 0, -0.125, (0.07, 0.05, 0.06))], m, koernung=0.012, linie=linie)
        for px, pz, b, h in ((-0.2, 0.02, 0.052, 0.068), (-0.075, 0.125, 0.058, 0.078), (0.075, 0.125, 0.058, 0.078), (0.2, 0.02, 0.052, 0.068)):
            kugel((px, 0, pz), (b, 0.05, h), m, dreh=(0, px * 90, 0), linie=linie)


def tropfen_umriss(r, h, n=30):
    """Tropfen, Mitte des Bauchs bei (0, 0), Spitze bei (0, h)."""
    a = math.asin(r / h)
    w0, w1 = a, math.pi - a
    p = [(r * math.cos(w), r * math.sin(w)) for w in [w0 - (w0 + TAU - w1) * i / n for i in range(n + 1)]]
    return [*p, (0, h)]


def tropfen(x, z, r, farbe="#3f9fe0", hell="#8fd0f6"):
    platte(tropfen_umriss(r, r * 2.1), 0.1, stoff(farbe, schatten=0.78), (x, 0, z), linie=L, rund=0.02)
    platte([(a * 0.62, b * 0.62) for a, b in tropfen_umriss(r, r * 2.1)], 0.02, flach(hell), (x - r * 0.1, -0.06, z - r * 0.08), linie=0)
    glanz(x - r * 0.38, z + r * 0.18, r * 0.13, r * 0.24, 20)


def schild_umriss(b, h, n=10):
    """Wappenschild, oben gerade mit kleiner Spitze."""
    rechts = [(b / 2, h * 0.36)] + [(b / 2 * math.cos(t) ** 0.72 if t < math.pi / 2 else 0, h * 0.36 - h * 0.86 * math.sin(t)) for t in [math.pi / 2 * i / n for i in range(1, n)]]
    return [(0, h * 0.5), *rechts, (0, -h * 0.5), *[(-x, z) for x, z in reversed(rechts)]]


def bogenpfeil(r, von, bis, dick, farbe, y=0.0):
    """Gebogener Pfeil, Winkel in Grad, läuft gegen die Spitze an."""
    n = 18
    w = [math.radians(von + (bis - von) * i / n) for i in range(n + 1)]
    s = 1 if bis > von else -1
    aussen = [((r + dick * (0.15 + 0.85 * i / n)) * math.cos(q), (r + dick * (0.15 + 0.85 * i / n)) * math.sin(q)) for i, q in enumerate(w)]
    innen = [((r - dick * (0.15 + 0.85 * i / n)) * math.cos(q), (r - dick * (0.15 + 0.85 * i / n)) * math.sin(q)) for i, q in enumerate(w)]
    e = w[-1]
    spitze = e + s * 0.62
    kopf = [((r + dick * 2.4) * math.cos(e), (r + dick * 2.4) * math.sin(e)), (r * math.cos(spitze), r * math.sin(spitze)), ((r - dick * 2.4) * math.cos(e), (r - dick * 2.4) * math.sin(e))]
    umriss = [*aussen, *kopf, *reversed(innen)]
    platte(umriss if s > 0 else umriss[::-1], 0.08, stoff(farbe, schatten=0.76), (0, y, 0), linie=L, rund=0.012)


# --- Fähigkeiten --------------------------------------------------------------------------------


def pirouette():
    """Zwei Pfeile im Kreis um eine Pfote."""
    for d in (0, 180):
        bogenpfeil(0.235, 20 + d, 135 + d, 0.036, "#ff9a3c")
    pfote("#fff0d0", 0, 0.005, 0.62, -0.06)


def horn(farbe="#e8b84a"):
    """Signalhorn mit weitem Trichter, die Öffnung schaut nach rechts vorn."""
    rohr([(-0.25, 0, 0.09), (-0.2, 0, -0.07), (-0.07, 0, -0.13), (0.05, 0, -0.05)], [0.026, 0.042, 0.062, 0.085], stoff(farbe, schatten=0.7, licht=0.4), linie=L)
    kugel((-0.252, 0, 0.1), (0.05, 0.05, 0.03), stoff("#8a5a34"), linie=L)
    with gruppe((0.075, -0.02, -0.01), (0, 48, 0)):
        platte([(-0.08, -0.06), (0.08, -0.06), (0.17, 0.1), (-0.17, 0.1)], 0.1, stoff(farbe, schatten=0.7), linie=L, rund=0.02)
        kugel((0, -0.03, 0.1), (0.18, 0.06, 0.062), stoff("#ffd97a", schatten=0.85), linie=L)
        kugel((0, -0.095, 0.105), (0.135, 0.01, 0.036), flach("#5a3418"), linie=0)


def rudelruf():
    with gruppe((-0.045, 0, -0.05), (0, 6, 0)):
        horn()
    for w, q in ((2, 0.1), (42, 0.11), (82, 0.1)):
        a = math.radians(w)
        rohr([(0.1 + 0.2 * math.cos(a), -0.1, 0.04 + 0.2 * math.sin(a)), (0.1 + (0.2 + q) * math.cos(a), -0.1, 0.04 + (0.2 + q) * math.sin(a))], 0.022, flach("#fff0c0"), linie=0.022, je=1)


def decke():
    """Fliegende Kuscheldecke mit Pfote."""
    def fn(u, v, y=0.0, q=1.0):
        a, b = (u - 0.5) * q, (v - 0.5) * q
        return (0.5 * a + 0.09 * b, y + 0.05 * math.sin(7 * u), 0.42 * b + 0.055 * math.sin(a * 6.5 + 0.6) + 0.08 * a)
    with gruppe((0, 0, 0), (0, 0, 0), 1.08):
        tuch(fn, stoff("#5a9ad4", schatten=0.76), 0.05, linie=L)
        tuch(lambda u, v: fn(u, v, -0.045, 0.8), flach("#8cc0ec"), 0.004, linie=0)
        pfote("#f2f8ff", 0, 0.01, 0.58, -0.1, 0)


# --- Schadensarten ------------------------------------------------------------------------------


def wucht():
    """Einschlag."""
    p = [(r * math.cos(w), r * math.sin(w)) for r, w in [((0.29, 0.25)[i // 2 % 2] if i % 2 == 0 else 0.15, TAU * i / 16 + 0.2) for i in range(16)]]
    platte(p, 0.08, stoff("#e8542e", schatten=0.78), linie=L, spitz=True)
    platte([(x * 0.68, z * 0.68) for x, z in p], 0.02, flach("#ffb03a"), (0, -0.05, 0), linie=0)
    platte([(x * 0.38, z * 0.38) for x, z in p], 0.02, flach("#fff4cc"), (0, -0.07, 0), linie=0)


def schall():
    platte([(-0.27, -0.075), (-0.18, -0.075), (-0.06, -0.19), (-0.03, -0.18), (-0.03, 0.18), (-0.06, 0.19), (-0.18, 0.075), (-0.27, 0.075)], 0.1, stoff("#b58ae0", schatten=0.74), linie=L, rund=0.02)
    for r in (0.13, 0.245):
        rohr([(0.0 + r * math.cos(a), 0, r * math.sin(a)) for a in [-0.8 + 1.6 * i / 10 for i in range(11)]], 0.027, flach("#e6d0fb"), linie=0.026)


def wasser():
    tropfen(0, -0.075, 0.185)


# --- Zustände -----------------------------------------------------------------------------------


def nass():
    tropfen(-0.12, 0.02, 0.105)
    tropfen(0.13, 0.055, 0.085)
    tropfen(0.03, -0.165, 0.095)


def gefroren():
    m = stoff("#a8e4fa", schatten=0.86)
    for i in range(3):
        with gruppe((0, 0, 0), (0, 60 * i, 0)):
            rohr([(0, 0, -0.27), (0, 0, 0.27)], 0.026, m, linie=L * 0.9, je=1)
            for s in (-1, 1):
                for q in (-1, 1):
                    rohr([(0, 0, s * 0.15), (q * 0.075, 0, s * 0.225)], 0.021, m, linie=L * 0.8, je=1)
    platte(stern_umriss(0.095, 0.082, 6), 0.05, flach("#f2fcff"), (0, -0.05, 0), linie=0)


def markiert():
    """Zielkreuz."""
    m = stoff("#ee4a3f", schatten=0.8)
    ring((0, 0, 0), 0.185, 0.034, m, dreh=(90, 0, 0), linie=L)
    for w in range(4):
        with gruppe((0, 0, 0), (0, 90 * w, 0)):
            rohr([(0, -0.02, 0.13), (0, -0.02, 0.28)], 0.03, m, linie=L, je=1)
    kugel((0, -0.03, 0), 0.05, flach("#fff0d8"), linie=L)


def gepanzert():
    platte(schild_umriss(0.48, 0.56), 0.1, stoff("#8d99a8", schatten=0.7, licht=0.3), linie=L, rund=0.02)
    platte([(x * 0.74, z * 0.74) for x, z in schild_umriss(0.48, 0.56)], 0.03, stoff("#b4bfcb"), (0, -0.06, 0), linie=0.012, rund=0.012)
    kiste((0, -0.08, 0), (0.05, 0.03, 0.4), stoff("#7a8696"), rund=0.01, linie=0.01)
    for x, z in ((-0.185, 0.165), (0.185, 0.165), (-0.17, -0.06), (0.17, -0.06)):
        kugel((x, -0.075, z), 0.024, flach("#e4ebf2"), linie=0.01)


def gedaemmt():
    """Gesteppte Dämmmatte."""
    m = stoff("#e0a85c", schatten=0.76)
    for i in range(3):
        for k in range(3):
            polster(((i - 1) * 0.165, 0, (k - 1) * 0.165), (0.185, 0.16, 0.185), m, ecken=0.5, linie=L if (i, k) != (1, 1) else L * 0.7)
    for i in (-0.5, 0.5):
        for k in (-0.5, 0.5):
            kugel((i * 0.165, -0.06, k * 0.165), 0.026, flach("#7a4a24"), linie=0)


def getarnt():
    """Durchgestrichenes Auge."""
    n = 14
    ob = [(-0.28 + 0.56 * i / n, 0.17 * math.sin(math.pi * i / n) ** 0.9) for i in range(n + 1)]
    platte([*ob, *[(x, -z) for x, z in reversed(ob[1:-1])]][::-1], 0.06, flach("#eef2ea"), linie=L)
    kugel((0, -0.04, 0), (0.105, 0.02, 0.105), flach("#5f9a4c"), linie=0)
    kugel((0, -0.06, 0), (0.05, 0.02, 0.05), flach("#1e2a1c"), linie=0)
    rohr([(-0.21, -0.12, -0.22), (0.21, -0.12, 0.22)], 0.03, flach("#6fae58"), linie=L, je=1)


def betaeubt():
    """Spirale mit Sternchen."""
    rohr([((0.02 + 0.17 * i / 40) * math.cos(TAU * 2.1 * i / 40), 0, (0.02 + 0.17 * i / 40) * math.sin(TAU * 2.1 * i / 40) - 0.05) for i in range(41)], 0.024, flach("#fff0c0"), linie=L * 0.85, je=2)
    for x, z, r in ((-0.21, 0.16, 0.09), (0.03, 0.235, 0.075), (0.225, 0.14, 0.09)):
        platte(stern_umriss(r, r * 0.5), 0.06, stoff("#ffc928", schatten=0.8), (x, -0.06, z), linie=L * 0.8, rund=0.012)


def verlangsamt():
    """Schnecke."""
    klumpen([(-0.24 + 0.05 * i, 0, -0.18, (0.06, 0.05, 0.042)) for i in range(9)] + [(0.19, 0, -0.1, 0.05), (0.21, 0, -0.03, 0.05), (0.215, 0, 0.03, 0.058)], stoff("#d9c48c", schatten=0.76), koernung=0.012, linie=L)
    for s, x in ((-1, 0.18), (1, 0.25)):
        rohr([(0.215, 0, 0.05), (x + s * 0.015, 0, 0.14)], 0.013, flach("#d9c48c"), linie=0.016, je=1)
        kugel((x + s * 0.015, 0, 0.15), 0.022, flach("#fff6dc"), linie=0.016)
    kugel((-0.045, -0.02, -0.01), (0.175, 0.07, 0.175), stoff("#6f8fd0", schatten=0.74), linie=L)
    rohr([(-0.045 + (0.015 + 0.115 * i / 30) * math.cos(TAU * 1.7 * i / 30), -0.1, -0.01 + (0.015 + 0.115 * i / 30) * math.sin(TAU * 1.7 * i / 30)) for i in range(31)], 0.014, flach("#c4d6fa"), linie=0, je=2)


def schild():
    """Schild der Mikrowelle: kaltes Leuchten mit Blitz."""
    platte(schild_umriss(0.48, 0.56), 0.08, stoff("#2f9fc4", schatten=0.8), linie=L, rund=0.02)
    platte([(x * 0.78, z * 0.78) for x, z in schild_umriss(0.48, 0.56)], 0.02, flach("#7fe6ff"), (0, -0.05, 0), linie=0)
    blitz = [(0.045, 0.17), (-0.11, -0.02), (-0.015, -0.02), (-0.05, -0.18), (0.11, 0.035), (0.015, 0.035)]
    platte(blitz[::-1], 0.02, flach("#f4fdff"), (0, -0.075, 0), linie=0.014, spitz=True)


# --- Baum ---------------------------------------------------------------------------------------


def ast_ronja():
    """Ronjas Kopf. Die Kamera steht schon, bevor der Hund kommt."""
    stil.kamera((128, 128), neigung=0, standlinie=64)
    platte(kreis_umriss(0.285), 0.02, flach("#e08a3c"), (0, 1.5, 0), linie=0)
    ronja((-0.045, 0, -0.665), 1.17)


def ast_rudel():
    for x, z, g, c, y in ((-0.14, 0.1, 0.62, "#e0a45c", 0.0), (0.15, 0.1, 0.62, "#c8ccd4", 0.0), (0.005, -0.13, 0.74, "#fff0d8", -0.12)):
        pfote(c, x, z, g, y)


def ast_vorrat():
    """Voller Sack Knochen."""
    for x, z, w in ((-0.1, 0.17, -68), (0.09, 0.16, 62)):
        with gruppe((x, 0.05, z), (0, w, 0), 1.25):
            knochen()
    klumpen([(0, 0, -0.13, (0.23, 0.1, 0.15)), (0, 0, 0.0, (0.18, 0.09, 0.12))], stoff("#b08a5c", schatten=0.74), koernung=0.014, linie=L)
    klumpen([(-0.18 + 0.045 * i, -0.01, 0.075 + 0.012 * math.sin(i * 2.2), (0.04, 0.09, 0.032)) for i in range(9)], stoff("#c8a274"), koernung=0.012, linie=0.02)
    pfote("#7a5634", 0, -0.08, 0.5, -0.12, 0)


def ast_decke():
    """Zusammengerollte Decke mit Band."""
    with gruppe((0, 0, -0.01), (0, 0, 0)):
        for i, (z, b, c) in enumerate(((-0.17, 0.5, "#5a9ad4"), (-0.045, 0.48, "#8cc0ec"), (0.08, 0.46, "#5a9ad4"))):
            polster((0, 0, z), (b, 0.2, 0.15), stoff(c, schatten=0.76), ecken=0.35, linie=L)
        kiste((0.1, -0.09, -0.045), (0.07, 0.06, 0.42), stoff("#e8d8b0"), rund=0.02, linie=0.016)
        platte(herz_umriss(0.17), 0.05, stoff("#ee4a55", schatten=0.8), (0.1, -0.15, 0.1), linie=0.02, spitz=True)
    for x in (-0.16, -0.06):
        rohr([(x, 0, 0.21), (x + 0.02, 0, 0.25), (x, 0, 0.29)], 0.012, flach("#dfeefa"), linie=0.014)


# --- Übriges ------------------------------------------------------------------------------------


def knochen_symbol():
    with gruppe((0, 0, 0), (0, -35, 0), 1.72):
        knochen()


def licht():
    """Brennende Laterne: das Leben im Spiel."""
    kugel((0, 0.12, -0.02), (0.29, 0.02, 0.29), flach("#ffcf6a"), linie=0)
    kugel((0, 0.1, -0.02), (0.23, 0.02, 0.23), flach("#ffe49a"), linie=0)
    d = stoff("#3c4450", schatten=0.7, licht=0.3)
    zylinder((0, 0, -0.27), 0.14, 0.06, d, linie=L)
    zylinder((0, 0, -0.21), 0.1, 0.26, flach("#ffb83c"), radius2=0.125, linie=L)
    platte(tropfen_umriss(0.055, 0.13), 0.02, flach("#fff8dc"), (0, -0.14, -0.1), linie=0)
    zylinder((0, 0, 0.05), 0.165, 0.09, d, radius2=0.06, linie=L)
    ring((0, 0, 0.2), 0.055, 0.018, d, dreh=(90, 0, 0), linie=0.02)


def krone():
    m = stoff("#ffc22e", schatten=0.74, licht=0.4)
    p = [(-0.23, -0.17), (0.23, -0.17), (0.28, 0.14), (0.13, 0.0), (0, 0.22), (-0.13, 0.0), (-0.28, 0.14)]
    platte(p, 0.1, m, linie=L, rund=0.015)
    kiste((0, -0.02, -0.17), (0.5, 0.12, 0.09), stoff("#ffd968"), rund=0.025, linie=L)
    for x, z in ((-0.28, 0.16), (0, 0.24), (0.28, 0.16)):
        kugel((x, -0.02, z), 0.042, stoff("#ffe79a"), linie=L * 0.8)
    for x, c in ((-0.13, "#4fb0e8"), (0, "#ee4a55"), (0.13, "#4fb0e8")):
        kugel((x, -0.09, -0.17), (0.03, 0.02, 0.028), flach(c), linie=0.01)


def stern():
    platte(stern_umriss(0.28, 0.145), 0.12, stoff("#ffc928", schatten=0.75), (0, 0, -0.02), linie=L, rund=0.04)
    platte(stern_umriss(0.185, 0.1), 0.02, flach("#ffe27a"), (0, -0.065, -0.02), linie=0)


SYMBOLE = {
    "pirouette": pirouette, "rudelruf": rudelruf, "decke": decke,
    "wucht": wucht, "schall": schall, "wasser": wasser,
    "nass": nass, "gefroren": gefroren, "markiert": markiert, "gepanzert": gepanzert, "gedaemmt": gedaemmt, "getarnt": getarnt,
    "betaeubt": betaeubt, "verlangsamt": verlangsamt, "schild": schild,
    "ast_ronja": ast_ronja, "ast_rudel": ast_rudel, "ast_vorrat": ast_vorrat, "ast_decke": ast_decke,
    "knochen": knochen_symbol, "licht": licht, "krone": krone, "stern": stern,
}


RUND = ("ast_ronja",)


def medaillon(im):
    """Schneidet auf einen Kreis zu und legt einen dunklen Rand darum."""
    g = im.width * 4
    maske, rand = Image.new("L", (g, g)), Image.new("RGBA", (g, g))
    ImageDraw.Draw(maske).ellipse((16, 16, g - 16, g - 16), fill=255)
    ImageDraw.Draw(rand).ellipse((12, 12, g - 12, g - 12), outline="#2a1d1c", width=20)
    aus = Image.new("RGBA", im.size)
    aus.paste(im, (0, 0), maske.resize(im.size, Image.LANCZOS))
    aus.alpha_composite(rand.resize(im.size, Image.LANCZOS))
    return aus


def symbole(namen):
    for name in namen:
        szene(64)
        if name in RUND:
            SYMBOLE[name]()
        else:
            with gruppe((0, 0, 0), groesse={"rudelruf": 0.72, "decke": 0.84, "ast_vorrat": 0.82, "krone": 0.84}.get(name, 0.9)):
                SYMBOLE[name]()
        p = bild(f"symbole/{name}", (128, 128), neigung=0, standlinie=64)
        im = Image.open(p).convert("RGBA")
        if name in RUND:
            im = medaillon(im)
            im.save(p)
        k = im.getchannel("A").getbbox()
        if min(k[0], k[1]) < 2 or max(k[2], k[3]) > 126:
            print(f"symbol_{name}: stösst an den Bildrand {k}")
        teil_schreiben("karten", {"bilder": {f"symbol_{name}": webp(im, f"bilder/symbol_{name}", 92)}})


def blatt():
    """Alle Symbole gross und in Spielgrösse auf dunklem und hellem Grund, nur ins Arbeitsverzeichnis."""
    n = len(SYMBOLE)
    b = Image.new("RGB", (6 * 180, math.ceil(n / 6) * 150), "#26323c")
    for i, name in enumerate(SYMBOLE):
        x, y = i % 6 * 180, i // 6 * 150
        im = Image.open(ARBEIT / "symbole" / f"{name}.png").convert("RGBA")
        b.paste(im, (x + 4, y + 11), im)
        klein = im.resize((40, 40), Image.LANCZOS)
        b.paste(klein, (x + 136, y + 25), klein)
        b.paste("#e8dcc0", (x + 134, y + 80, x + 178, y + 124))
        b.paste(klein, (x + 136, y + 82), klein)
    b.save(ARBEIT / "symbole" / "blatt.png")


# --- App-Symbole --------------------------------------------------------------------------------


def ronja(ort, groesse, drehung=-62, **ueber):
    o = hund.stelle("ronja", "sitz", 0.1, (0, 0, 0), drehung, 1.0, None, dict(hals=80, **ueber))
    o.location, o.scale = ort, (groesse,) * 3
    hund.kontur_ausrichten(o)
    return o


def icon_szene(rand):
    """Ronjas Kopf vor dem Abendhimmel, hinten das Werk, vorne eine Lampe. rand: Schutzrand maskierbarer Symbole."""
    szene(64)
    stil.kamera((512, 512), neigung=0, standlinie=256)
    kiste((0, 9, 0), (6, 0.1, 6), verlauf([(-1.0, "#f2a05c"), (-0.1, "#b8647c"), (1.3, "#2c3566")]), rund=0, linie=0)
    dunkel = flach("#3a3560")
    with gruppe((0, 0, 0), groesse=rand):
        for x, h, b in ((0.55, 0.75, 0.13), (0.78, 0.98, 0.15), (1.02, 0.66, 0.13)):
            kiste((x, 7, h / 2 - 0.55), (b, 0.1, h + 0.4), dunkel, rund=0, linie=0)
        platte([(0.35, -0.6), (1.6, -0.6), (1.6, -0.05), (1.35, 0.1), (1.35, -0.05), (1.1, 0.1), (1.1, -0.05), (0.85, 0.1), (0.85, -0.05), (0.35, -0.05)], 0.1, dunkel, (0, 6.8, 0), linie=0)
        for x in (0.55, 0.75, 0.95, 1.15):
            kiste((x, 6.7, -0.2), (0.09, 0.05, 0.1), flach("#7fe6ff"), rund=0, linie=0)
    kugel((0, 6, -3.3), (3.6, 0.5, 2.75), flach("#3c6a58"), linie=0.02, fein=4)
    kugel((-1.4, 5, -2.75), (2.2, 0.5, 1.95), flach("#2f5a4c"), linie=0.02, fein=4)
    with gruppe((0, 0, 0), groesse=rand):
        ronja((-0.15 * rand, 0, -2.21 * rand), 3.7 * rand)


def icons():
    ICONS.mkdir(parents=True, exist_ok=True)
    for name, rand, groessen in (("icon", 1.0, (512, 192)), ("icon-maskable", 0.8, (512,))):
        icon_szene(rand)
        p = bild(f"icons/{name}", (512, 512))
        for g in groessen:
            im = Image.open(p).convert("RGB").resize((g, g), Image.LANCZOS)
            # Neu aufgebaut, damit keine Textblöcke mit Dateipfaden aus Blender mitkommen.
            Image.frombytes("RGB", im.size, im.tobytes()).save(ICONS / f"{name}-{g}.png", optimize=True)


if __name__ == "__main__":
    wahl = [a for a in sys.argv[1:] if not a.startswith("-")] or ["symbole", "icons"]
    falsch = [w for w in wahl if w not in SYMBOLE and w not in ("symbole", "icons", "blatt")]
    if falsch:
        raise SystemExit(f"Unbekannt: {', '.join(falsch)}")
    namen = list(SYMBOLE) if "symbole" in wahl else [w for w in wahl if w in SYMBOLE]
    if namen:
        symbole(namen)
    if "icons" in wahl:
        icons()
    if "blatt" in wahl:
        blatt()
