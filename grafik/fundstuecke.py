"""Fundgrube: 31 Symbole (128 × 128) und 2 Kisten, geschlossen und offen (256 × 256).

grafik/blender.sh grafik/fundstuecke.py [name ...] [blatt]
  Ohne Namen alles samt Kontrollblatt, mit Namen nur diese. `blatt` allein legt nur das Kontrollblatt neu:
  docs/referenz/fundstuecke-blatt.png, jedes Symbol gross und in 48 px auf dunklem und hellem Grund.
Im Manifest: bilder["fund_<name>"] und bilder["kiste_<name>"]. Die ersten sechs gelten für alle Hunde, die übrigen
heissen wie ihre FundstueckId. Rahmen und Zeichen der Seltenheit zeichnet die Oberfläche.
"""
import math
import sys

from PIL import Image

from formen import TAU, bild, gruppe, herz_umriss, kiste, klumpen, kugel, platte, polster, ring, rohr, stern_umriss, stoff, szene, zylinder
from geraete import knochen
from packen import ASSETS, teil_schreiben, webp
from symbole import L, flach, glanz, pfote, tropfen

BLITZ = [(0.045, 0.17), (-0.11, -0.02), (-0.015, -0.02), (-0.05, -0.18), (0.11, 0.035), (0.015, 0.035)][::-1]


def strich(punkte, r, farbe, y=0.0, linie=L * 0.8, je=1):
    """Flache Linie durch [(x, z), ...] mit runden Enden."""
    rohr([(x, y, z) for x, z in punkte], r, flach(farbe), linie=linie, je=je)


def strahlen(winkel, von, bis, r, farbe, x=0.0, z=0.0, y=0.0):
    """Kurze Striche vom Punkt (x, z) weg, Winkel in Grad, 0 = rechts, 90 = oben."""
    for w in winkel:
        c, s = math.cos(math.radians(w)), math.sin(math.radians(w))
        strich([(x + von * c, z + von * s), (x + bis * c, z + bis * s)], r, farbe, y)


def bogen(x, z, r, von, bis, n=12):
    return [(x + r * math.cos(math.radians(von + (bis - von) * i / n)), z + r * math.sin(math.radians(von + (bis - von) * i / n))) for i in range(n + 1)]


def blitz(x, z, g, y, farbe="#ffd42e", dreh=0):
    with gruppe((x, y, z), (0, dreh, 0), g):
        platte(BLITZ, 0.05, flach(farbe), linie=L / g, spitz=True)


# --- Gewöhnlich und ungewöhnlich, für alle Hunde ------------------------------------------------


def kraft():
    """Hantel."""
    eisen, rot = stoff("#c3ccd6", schatten=0.72, licht=0.4), stoff("#ee5a42", schatten=0.76)
    with gruppe((0, 0, 0), (0, -28, 0)):
        rohr([(-0.31, 0, 0), (0.31, 0, 0)], 0.034, eisen, linie=L, je=1)
        for s in (-1, 1):
            kiste((s * 0.145, 0, 0), (0.095, 0.2, 0.4), rot, rund=0.035, linie=L)
            kiste((s * 0.24, 0, 0), (0.075, 0.16, 0.27), stoff("#b93a2c", schatten=0.78), rund=0.03, linie=L)
            kiste((s * 0.133, -0.11, 0.05), (0.022, 0.01, 0.2), flach("#ffb09c"), rund=0.004, linie=0)


def weitblick():
    """Fernglas, von vorne oben: zwei Rohre, grosse Gläser unten."""
    m = stoff("#8a6a48", schatten=0.72, licht=0.3)
    kiste((0, 0.02, 0.02), (0.15, 0.1, 0.16), stoff("#5d4630"), rund=0.03, linie=L)
    for s in (-1, 1):
        platte([(s * 0.07, 0.25), (s * 0.18, 0.25), (s * 0.27, -0.1), (s * 0.03, -0.1)], 0.16, m, linie=L, rund=0.02)
        kiste((s * 0.125, 0, 0.255), (0.15, 0.18, 0.06), stoff("#5d4630"), rund=0.02, linie=L)
        kugel((s * 0.153, -0.06, -0.135), (0.142, 0.06, 0.142), stoff("#5d4630"), linie=L)
        kugel((s * 0.153, -0.12, -0.135), (0.105, 0.02, 0.105), flach("#62c4f4"), linie=0)
        glanz(s * 0.153 - 0.035, -0.095, 0.026, 0.05, 40, -0.15)


def flinkheit():
    """Stoppuhr in Fahrt."""
    with gruppe((0.055, 0, -0.03), (0, 10, 0)):
        gelb = stoff("#ffb32e", schatten=0.76, licht=0.3)
        kiste((0, 0, 0.245), (0.075, 0.08, 0.08), gelb, rund=0.02, linie=L)
        kiste((0, 0, 0.29), (0.14, 0.1, 0.05), gelb, rund=0.02, linie=L)
        with gruppe((0, 0, 0), (0, 42, 0)):
            kiste((0, 0, 0.24), (0.07, 0.08, 0.07), gelb, rund=0.02, linie=L)
        kugel((0, 0, 0), (0.22, 0.07, 0.22), gelb, linie=L)
        kugel((0, -0.06, 0), (0.165, 0.03, 0.165), flach("#fffaf0"), linie=0)
        platte([(0, 0), *bogen(0, 0, 0.14, 90, 0)][::-1], 0.01, flach("#ff7a4a"), (0, -0.1, 0), linie=0)
        strich([(0, 0), (0, 0.12)], 0.016, "#3a2a28", -0.12, 0)
        strich([(0, 0), (0.095, 0)], 0.016, "#3a2a28", -0.12, 0)
    for z, a, b in ((0.09, -0.3, -0.2), (-0.03, -0.33, -0.21), (-0.15, -0.3, -0.18)):
        strich([(a, z), (b, z)], 0.02, "#fff0c0")


def bosskenner():
    """Zahnrad mit Krone: die Grossen unter den Maschinen."""
    p = []
    for i in range(8):
        w = TAU * i / 8 + TAU / 16
        for d, r in ((-0.24, 0.17), (-0.15, 0.235), (0.15, 0.235), (0.24, 0.17)):
            p.append((r * math.cos(w + d), r * math.sin(w + d)))
    with gruppe((0, 0, -0.085)):
        platte(p, 0.1, stoff("#8fa3b4", schatten=0.72), linie=L, rund=0.012)
        kugel((0, -0.05, 0), (0.115, 0.03, 0.115), flach("#2c3a48"), linie=0)
        kugel((0, -0.08, 0), (0.078, 0.02, 0.078), flach("#7fe6ff"), linie=0)
        glanz(-0.025, 0.025, 0.015, 0.026, 40, -0.11)
    with gruppe((0, -0.12, 0.165), groesse=0.72):
        gold = stoff("#ffc22e", schatten=0.76)
        platte([(-0.22, -0.13), (0.22, -0.13), (0.27, 0.13), (0.12, 0.01), (0, 0.19), (-0.12, 0.01), (-0.27, 0.13)], 0.1, gold, linie=L * 1.3, rund=0.012)
        for x, z in ((-0.27, 0.14), (0, 0.2), (0.27, 0.14)):
            kugel((x, -0.02, z), 0.045, flach("#ffe79a"), linie=L)
        kugel((0, -0.08, -0.06), (0.045, 0.02, 0.045), flach("#ee4a55"), linie=0)


def biss():
    """Zuschnappende Zahnreihen."""
    rot, zahn = stoff("#d8434e", schatten=0.76), flach("#fffdf4")
    for s in (1, -1):
        aussen = bogen(0, 0.02 * s, 0.29, 180, 0) if s > 0 else bogen(0, 0.02 * s, 0.29, -180, 0)
        platte([*aussen, (0.26, 0.1 * s), *[(x, z) for x, z in bogen(0, -0.02 * s, 0.17, 0, 180 * s)], (-0.26, 0.1 * s)], 0.08, rot, linie=L, rund=0.012)
        spitzen = ((-0.205, 0.19, 0.1), (-0.095, 0.125, 0.085), (0.0, 0.11, 0.075), (0.095, 0.125, 0.085), (0.205, 0.19, 0.1))
        for x, h, b in spitzen:
            oben = math.sqrt(max(0.24**2 - x * x, 0.0)) * 0.92 + 0.0
            platte([(x - b / 2, s * oben), (x + b / 2, s * oben), (x * 0.94, s * (oben - h * 0.86))], 0.05, zahn, (0, -0.07, 0), linie=L * 0.55, spitz=True)


def nachsetzen():
    """Fast leere Batterie mit Krallenspur."""
    with gruppe((0, 0, 0), (0, 0, 0)):
        kiste((0, 0, 0.255), (0.14, 0.1, 0.08), stoff("#9aa7b4", schatten=0.75), rund=0.02, linie=L)
        kiste((0, 0, -0.03), (0.35, 0.14, 0.5), stoff("#c9d3dc", schatten=0.76), rund=0.05, linie=L)
        kiste((0, -0.07, -0.03), (0.265, 0.02, 0.415), flach("#33404c"), rund=0.009, linie=0)
        kiste((0, -0.085, -0.19), (0.225, 0.02, 0.075), flach("#ff4a3c"), rund=0.009, linie=0)
    for i in (-1, 0, 1):
        x, z = i * 0.115 + 0.01, 0.055 - i * 0.02
        with gruppe((x, -0.14, z), (0, 28, 0)):
            platte([(0, -0.16), (0.03, 0.0), (0.016, 0.14), (-0.02, 0.14), (-0.025, 0.0)], 0.03, flach("#ffb03a"), linie=L * 0.8, spitz=True)


# --- Hera ---------------------------------------------------------------------------------------


def hera_quietschball():
    """Rosa Gummiball mit Pfote, er quietscht nach beiden Seiten."""
    kugel((0, 0, -0.01), 0.195, stoff("#ff6fa3", schatten=0.76), linie=L)
    pfote("#fff0f5", 0, -0.02, 0.62, -0.2, 0)
    glanz(-0.1, 0.095, 0.022, 0.045, 45, -0.22)
    for s in (0, 180):
        strahlen((s - 32, s, s + 32), 0.255, 0.325, 0.018, "#fff0c0", 0, -0.01)


def tennisball(x, z, r, y=0.0):
    kugel((x, y, z), r, stoff("#cfe83c", schatten=0.78), linie=L)
    for s in (-1, 1):
        punkte = [(x + s * (r * 1.15 - 0.62 * r * math.cos(w)), y - r * 1.02, z + r * 0.78 * math.sin(w)) for w in [-1.15 + 2.3 * i / 10 for i in range(11)]]
        rohr(punkte, r * 0.07, flach("#fdfff0"), linie=0, je=1)


def hera_doppelwurf():
    """Zwei Tennisbälle im Flug."""
    for x, z in ((0.13, 0.13), (0.1, -0.135)):
        for d, von in ((0.055, -0.3), (-0.055, -0.27)):
            strich([(x + von - 0.03, z + d - 0.05), (x - 0.1, z + d)], 0.017, "#fff0c0", 0.1)
        tennisball(x, z, 0.135)


def hera_flummi():
    """Bunter Springball mit seiner Bahn."""
    boden = -0.24
    strich([(-0.27, boden), (0.27, boden)], 0.02, "#fff0c0", 0.05)
    # Er fällt links herunter, prallt in der Mitte auf und springt nach rechts oben
    for x, z in ((-0.265, 0.16), (-0.225, 0.045), (-0.17, -0.06), (-0.105, -0.15), (-0.025, -0.13), (0.02, -0.05)):
        kugel((x, 0.0, z), 0.032, flach("#ffe27a"), linie=L * 0.8)
    x, z, r = 0.115, 0.11, 0.185
    kugel((x, -0.05, z), r, stoff("#8a4fe0", schatten=0.78), linie=L)
    for farbe, d in (("#ff5a8a", 0.055), ("#ffd23a", 0.0), ("#3fd0c0", -0.055)):
        punkte = [(x + a, -0.05 - r * 1.02, z + d * 1.2 + 0.3 * a + 0.022 * math.sin(a * 32)) for a in [-1 * math.sqrt(r * r * 0.8 - d * d) + 2 * math.sqrt(r * r * 0.8 - d * d) * i / 12 for i in range(13)]]
        rohr(punkte, 0.026, flach(farbe), linie=0, je=1)
    glanz(x - 0.065, z + 0.095, 0.017, 0.034, 45, -0.24)


# --- Gaius --------------------------------------------------------------------------------------


def gaius_kreuz():
    """Mauer mit Pfote: Hier kommt keiner durch."""
    for r, z in enumerate((-0.2, -0.067, 0.067, 0.2)):
        breiten = ((-0.205, 0.17), (0.0, 0.2), (0.205, 0.17)) if r % 2 == 0 else ((-0.15, 0.28), (0.15, 0.28))
        for i, (x, b) in enumerate(breiten):
            kiste((x, 0, z), (b, 0.14, 0.115), stoff(("#d9774c", "#c96540", "#e58a5c")[(r + i) % 3], schatten=0.76), rund=0.02, linie=L)
    pfote("#fff0d8", 0, 0.0, 1.0, -0.13, L * 0.9)


def gaius_rempler():
    """Boxhandschuh, der trifft."""
    rot = stoff("#ea4335", schatten=0.76, licht=0.2)
    with gruppe((-0.05, 0, -0.01), (0, -8, 0)):
        klumpen([(0.0, 0, 0.03, (0.155, 0.1, 0.135)), (0.075, 0, 0.03, (0.12, 0.1, 0.13)), (-0.06, 0, -0.02, (0.12, 0.09, 0.11))], rot, koernung=0.013, linie=L)
        klumpen([(-0.02, 0, 0, (0.075, 0.04, 0.042)), (0.045, 0, 0.005, (0.045, 0.04, 0.045))], rot, koernung=0.011, ort=(0.0, -0.13, -0.015), linie=L * 0.8)
        kiste((-0.2, 0, -0.04), (0.11, 0.17, 0.2), stoff("#fff0d8", schatten=0.82), rund=0.03, linie=L)
        kiste((-0.2, -0.09, -0.04), (0.035, 0.02, 0.19), flach("#ea4335"), rund=0.005, linie=0)
        glanz(0.03, 0.115, 0.018, 0.05, 75, -0.2)
    strahlen((-48, -16, 16, 48), 0.205, 0.3, 0.021, "#ffd23a", 0.02, 0.01, 0.05)


def gaius_pfoten():
    """Schwere Pfote schlägt auf, links und rechts Blitze."""
    pfote("#a8693c", 0, 0.03, 1.12, 0, L * 0.9)
    blitz(-0.245, -0.11, 0.85, -0.14, dreh=16)
    blitz(0.245, -0.11, 0.85, -0.14, dreh=-10)
    strich([(-0.17, -0.27), (-0.06, -0.245), (0.02, -0.275), (0.16, -0.25)], 0.017, "#fff0c0", -0.1)


# --- Yuki ---------------------------------------------------------------------------------------


def blase(x, z, r, y=-0.12):
    kugel((x, y, z), (r, 0.02, r), flach("#c8f0ff"), linie=L * 0.8)
    kugel((x + r * 0.12, y - 0.02, z - r * 0.12), (r * 0.7, 0.01, r * 0.7), flach("#eafaff"), linie=0)
    glanz(x - r * 0.38, z + r * 0.38, r * 0.14, r * 0.26, 45, y - 0.05)


def yuki_seife():
    """Seifenstück mit Blasen."""
    with gruppe((0, 0, -0.1), (0, -10, 0)):
        polster((0, 0, 0), (0.54, 0.2, 0.3), stoff("#7ed957", schatten=0.78), ecken=0.5, linie=L)
        polster((0, -0.07, 0.01), (0.38, 0.09, 0.17), flach("#b6f090"), ecken=0.6, linie=0)
    blase(-0.13, 0.13, 0.1)
    blase(0.055, 0.215, 0.075)
    blase(0.18, 0.09, 0.088)


def yuki_pfuetze():
    """Pfütze mit Ringen, ein Tropfen fällt hinein."""
    m = stoff("#3f9fe0", schatten=0.85)
    klumpen([(-0.12, 0, -0.17, (0.19, 0.05, 0.085)), (0.1, 0, -0.155, (0.2, 0.05, 0.095)), (0.02, 0, -0.21, (0.17, 0.05, 0.075))], m, koernung=0.012, linie=L)
    for b, h, f in ((0.2, 0.068, "#8fd0f6"), (0.15, 0.048, "#3f9fe0"), (0.095, 0.03, "#d8f2ff")):
        kugel((0.0, -0.08 - (0.2 - b), -0.17), (b, 0.008, h), flach(f), linie=0)
    tropfen(0, 0.085, 0.088)
    for s in (-1, 1):
        strich([(s * 0.13, -0.05), (s * 0.2, 0.04)], 0.02, "#8fd0f6", -0.1)


def yuki_gewitter():
    """Gewitterwolke mit Blitz und Tropfen."""
    klumpen([(-0.15, 0, 0.09, 0.115), (-0.02, 0, 0.16, 0.145), (0.14, 0, 0.1, 0.125), (0.0, 0, 0.06, (0.24, 0.09, 0.08))], stoff("#8b93b8", schatten=0.72), koernung=0.013, linie=L)
    blitz(0, -0.1, 1.05, -0.2)
    for x, z in ((-0.185, -0.13), (0.185, -0.13)):
        tropfen(x, z, 0.055)


# --- Ivy ----------------------------------------------------------------------------------------


def flocke(x, z, r, y, farbe="#ffffff", dick=0.017, linie=0.0):
    with gruppe((x, y, z)):
        for i in range(3):
            with gruppe((0, 0, 0), (0, 60 * i, 0)):
                strich([(0, -r), (0, r)], dick, farbe, 0, linie)
                for s in (-1, 1):
                    for q in (-1, 1):
                        strich([(0, s * r * 0.52), (q * r * 0.3, s * r * 0.84)], dick * 0.85, farbe, 0, linie)


def ivy_tiefkuehler():
    """Gefrierschrank mit Flocke, unten Eiszapfen."""
    m = stoff("#5fb4e8", schatten=0.78)
    kiste((0, 0, 0.02), (0.4, 0.16, 0.54), m, rund=0.045, linie=L)
    kiste((0, -0.07, 0.185), (0.34, 0.05, 0.15), stoff("#8fd2f8", schatten=0.85), rund=0.02, linie=0.012)
    kiste((0, -0.07, -0.075), (0.34, 0.05, 0.29), stoff("#8fd2f8", schatten=0.85), rund=0.02, linie=0.012)
    flocke(0.025, -0.075, 0.105, -0.12)
    for z, h in ((0.185, 0.07), (-0.02, 0.1)):
        kiste((-0.125, -0.12, z), (0.028, 0.03, h), flach("#2c4a66"), rund=0.01, linie=0)
    for x, h in ((-0.14, 0.09), (-0.05, 0.065), (0.045, 0.1), (0.135, 0.07)):
        platte([(x - 0.036, 0.0), (x, -h), (x + 0.036, 0.0)], 0.05, flach("#eafaff"), (0, -0.05, -0.205), linie=L * 0.7, spitz=True)


def ivy_raureif():
    """Blatt mit Reif am Rand."""
    with gruppe((0, 0, 0), (0, 38, 0)):
        n = 10
        halb = [(0.185 * math.sin(math.pi * (i / n) ** 0.85) ** 0.85, -0.23 + 0.5 * i / n) for i in range(1, n)]
        umriss = [(0, -0.23), *halb, (0, 0.27), *[(-x, z) for x, z in reversed(halb)]]
        strich([(0, -0.33), (0, -0.2)], 0.022, "#2f8f72", 0.02, L)
        # Zacken aus Eis ringsum, darauf das Blatt
        for i, (x, z) in enumerate(umriss):
            if i % 2 == 1:
                kugel((x * 1.03, 0.0, z), (0.038, 0.03, 0.038), flach("#f2fcff"), linie=L * 0.9)
        platte([(x * 1.06, z * 1.05) for x, z in umriss], 0.06, flach("#f2fcff"), (0, -0.03, 0), linie=0, rund=0.01)
        platte([(x * 0.78, z * 0.84) for x, z in umriss], 0.02, stoff("#35a884", schatten=0.8), (0, -0.08, 0), linie=0)
        strich([(0, -0.2), (0, 0.19)], 0.013, "#d6f7ec", -0.11, 0)
        for z in (-0.08, 0.02, 0.11):
            for s in (-1, 1):
                strich([(0, z - 0.03), (s * 0.085, z + 0.035)], 0.011, "#d6f7ec", -0.11, 0)


def ivy_lawine():
    """Schneeball rollt den Berg hinunter."""
    platte([(-0.32, -0.25), (-0.32, 0.1), (-0.2, 0.27), (-0.08, 0.13), (0.32, -0.25)], 0.08, stoff("#6d84a8", schatten=0.8), (0, 0.06, 0), linie=L, rund=0.012)
    platte([(-0.305, 0.115), (-0.2, 0.262), (-0.08, 0.125), (0.09, -0.035), (-0.03, -0.0), (-0.09, 0.07), (-0.15, 0.03), (-0.21, 0.09)], 0.02, flach("#f4fbff"), (0, 0.0, 0), linie=0)
    kugel((0.115, -0.1, 0.02), 0.155, stoff("#ffffff", schatten=0.82), linie=L)
    strich(bogen(0.115, 0.02, 0.085, 200, 20, 10), 0.014, "#a8c4e0", -0.28, 0)
    for x, z, r in ((-0.08, -0.13, 0.05), (0.02, -0.21, 0.038), (0.26, -0.17, 0.043)):
        kugel((x, -0.14, z), r, stoff("#ffffff", schatten=0.82), linie=L * 0.8)


# --- Ava ----------------------------------------------------------------------------------------


def ava_ton():
    """Trillerpfeife."""
    m = stoff("#a96be8", schatten=0.74, licht=0.3)
    with gruppe((-0.03, 0, -0.05), (0, -14, 0)):
        kiste((0.115, 0, 0.075), (0.32, 0.15, 0.115), m, rund=0.03, linie=L)
        zylinder((-0.08, 0.085, -0.02), 0.165, 0.17, m, rund=0.03, dreh=(90, 0, 0), linie=L)
        kugel((-0.08, -0.1, -0.02), (0.085, 0.01, 0.085), flach("#e8d0ff"), linie=0)
        kugel((-0.065, -0.12, -0.045), (0.045, 0.01, 0.045), flach("#6a34a8"), linie=0)
        kiste((0.045, -0.08, 0.115), (0.075, 0.03, 0.05), flach("#3c1f5c"), rund=0.01, linie=0)
        ring((-0.24, 0, 0.09), 0.045, 0.016, flach("#ffd23a"), dreh=(90, 0, 0), linie=L * 0.8)
    strahlen((62, 90, 118), 0.13, 0.225, 0.019, "#ffe27a", 0.0, 0.08, 0.02)


def ava_gaensehaut():
    """Eine Gans, sie zittert."""
    weiss = stoff("#ffffff", schatten=0.82)
    klumpen(
        [(-0.03, 0, 0.17, (0.1, 0.08, 0.09)), *[(-0.05 + 0.02 * math.sin(i * 0.5), 0, 0.12 - 0.045 * i, (0.056 + 0.003 * i, 0.055, 0.05)) for i in range(7)], (0.0, 0, -0.2, (0.19, 0.09, 0.09)), (0.13, 0, -0.17, (0.09, 0.07, 0.06))],
        weiss, koernung=0.012, linie=L,
    )
    platte([(-0.11, 0.21), (-0.27, 0.145), (-0.26, 0.115), (-0.11, 0.125)], 0.06, stoff("#ff9a2e", schatten=0.8), (0, -0.05, 0), linie=L, rund=0.012)
    kugel((-0.045, -0.1, 0.19), (0.02, 0.01, 0.026), flach("#2a1d1c"), linie=0)
    for s, x in ((-1, -0.2), (1, 0.115)):
        for k in (0, 1):
            a = x + s * 0.075 * k
            strich([(a, 0.055), (a + 0.024, 0.02), (a - 0.024, -0.02), (a, -0.055)], 0.015, "#8fe0ff")


def note(x, z, g, farbe, y=-0.1):
    with gruppe((x, y, z), groesse=g):
        kugel((0, 0, 0), (0.07, 0.03, 0.052), flach(farbe), dreh=(0, -20, 0), linie=L / g * 0.8)
        strich([(0.055, 0.02), (0.055, 0.24)], 0.018, farbe, 0, L / g * 0.8)
        strich([(0.055, 0.24), (0.13, 0.17)], 0.024, farbe, 0, L / g * 0.8)


def ava_gesang():
    """Heulender Kopf vor dem Mond."""
    kugel((0.01, 0.1, 0.0), (0.285, 0.03, 0.285), flach("#ffd95e"), linie=L)
    kugel((-0.03, 0.05, 0.03), (0.235, 0.01, 0.225), flach("#ffeaa0"), linie=0)
    # Schnauze steil nach oben links, Maul offen, Ohr hängt nach hinten, Hals nach unten rechts
    fell = flach("#4a4480")
    # Der Hals endet am Rand des Monds
    platte([(-0.055, 0.03), (-0.045, -0.08), (-0.075, -0.17), *bogen(0.01, 0.0, 0.283, -114, -38), (0.18, -0.09), (0.165, 0.03)][::-1], 0.05, fell, (0, -0.05, 0), linie=0)
    with gruppe((0.03, -0.05, 0.0)):
        kugel((0.02, 0, 0.03), 0.115, fell, linie=0)
        rohr([(-0.01, 0, 0.07), (-0.105, 0, 0.235)], [0.075, 0.034], fell, linie=0, je=1)
        rohr([(-0.04, 0, 0.0), (-0.165, 0, 0.105)], [0.055, 0.024], fell, linie=0, je=1)
        kugel((-0.115, -0.02, 0.255), 0.032, flach("#2a2450"), linie=0)
        platte([(0.05, 0.13), (0.13, 0.12), (0.215, 0.0), (0.2, -0.065), (0.13, -0.04)][::-1], 0.05, flach("#2f2a5c"), (0, -0.1, 0), linie=0, rund=0.015)
        strich(bogen(0.035, 0.075, 0.028, 200, 340, 6), 0.009, "#ffeaa0", -0.14, 0)
    note(-0.2, -0.2, 0.8, "#b98cf0")


# --- Tschiggi -----------------------------------------------------------------------------------


def tschiggi_spuernase():
    """Schnauze von vorn, Duftfahnen darüber."""
    fell = stoff("#e6b277", schatten=0.8)
    klumpen([(-0.12, 0, -0.13, (0.155, 0.09, 0.125)), (0.12, 0, -0.13, (0.155, 0.09, 0.125)), (0, 0, -0.02, (0.17, 0.08, 0.13))], fell, koernung=0.013, linie=L)
    klumpen([(-0.055, 0, 0.0, (0.085, 0.05, 0.068)), (0.055, 0, 0.0, (0.085, 0.05, 0.068)), (0, 0, -0.045, (0.06, 0.05, 0.05))], flach("#33272c"), koernung=0.01, ort=(0, -0.1, 0.01), linie=0)
    for s in (-1, 1):
        kugel((s * 0.062, -0.17, -0.005), (0.025, 0.01, 0.019), flach("#0e0a0c"), linie=0)
        for x, z in ((0.13, -0.12), (0.19, -0.155), (0.13, -0.19)):
            kugel((s * x, -0.13, z), (0.012, 0.01, 0.012), flach("#8a5a34"), linie=0)
    glanz(-0.03, 0.05, 0.014, 0.05, 85, -0.18)
    strich([(0, -0.07), (0, -0.14), (-0.05, -0.185)], 0.012, "#5a3418", -0.14, 0)
    strich([(0, -0.14), (0.05, -0.185)], 0.012, "#5a3418", -0.14, 0)
    for x in (-0.14, 0.0, 0.14):
        strich([(x + 0.022 * math.sin(i * 1.25), 0.16 + 0.021 * i) for i in range(7)], 0.017, "#a6f07a", 0.05, je=2)


def tschiggi_schaufel():
    """Grosse Schaufel."""
    with gruppe((0, 0, 0), (0, 38, 0)):
        holz = stoff("#c98a4a", schatten=0.76)
        rohr([(0, 0, -0.06), (0, 0, 0.26)], 0.03, holz, linie=L, je=1)
        rohr([(-0.075, 0, 0.3), (0.075, 0, 0.3)], 0.03, stoff("#ee5a42", schatten=0.8), linie=L, je=1)
        p = [(-0.135, 0.02), (-0.03, 0.045), (0.03, 0.045), (0.135, 0.02), (0.135, -0.17), (0.085, -0.265), (0, -0.33), (-0.085, -0.265), (-0.135, -0.17)]
        platte(p[::-1], 0.07, stoff("#b4c0cc", schatten=0.76), (0, -0.04, 0), linie=L, rund=0.015)
        platte([(-0.09, -0.01), (-0.03, 0.005), (-0.03, -0.24), (-0.09, -0.18)], 0.01, flach("#e4ecf4"), (0, -0.09, 0), linie=0)
        kiste((0, -0.08, 0.0), (0.06, 0.03, 0.13), stoff("#7a8898"), rund=0.012, linie=0.01)


def tschiggi_maulwurf():
    """Maulwurf schaut aus dem Hügel."""
    klumpen([(0, 0.02, -0.02, (0.165, 0.1, 0.17)), (0, 0.02, 0.09, (0.14, 0.1, 0.14))], stoff("#7d7391", schatten=0.76), koernung=0.013, linie=L)
    klumpen([(0, 0, 0.0, (0.085, 0.05, 0.06)), (0, -0.03, 0.02, (0.05, 0.05, 0.045))], stoff("#b8aec8", schatten=0.85), koernung=0.011, ort=(0, -0.1, 0.03), linie=0)
    kugel((0, -0.2, 0.06), (0.047, 0.03, 0.038), flach("#ff8fa8"), linie=L * 0.6)
    for s in (-1, 1):
        kugel((s * 0.072, -0.12, 0.125), (0.019, 0.01, 0.022), flach("#1c1420"), linie=0)
        klumpen([(0, 0, 0, (0.062, 0.04, 0.05)), *[(-0.045 + 0.045 * i, 0, 0.05, (0.02, 0.03, 0.035)) for i in range(3)]], stoff("#ffb0c0", schatten=0.85), koernung=0.01, ort=(s * 0.165, -0.18, -0.085), dreh=(0, s * 14, 0), linie=L * 0.8)
    klumpen([(-0.2, 0, -0.21, (0.115, 0.1, 0.075)), (0.2, 0, -0.21, (0.115, 0.1, 0.075)), (0, 0, -0.2, (0.17, 0.1, 0.085)), (-0.09, 0, -0.15, 0.06), (0.1, 0, -0.155, 0.055)], stoff("#a06a3c", schatten=0.76), koernung=0.013, ort=(0, -0.12, 0), linie=L)
    for x, z in ((-0.17, -0.2), (0.03, -0.17), (0.2, -0.225), (-0.04, -0.235)):
        kugel((x, -0.235, z), (0.02, 0.01, 0.015), flach("#c99462"), linie=0)


# --- Ronja --------------------------------------------------------------------------------------


def ronja_tanz():
    """Discokugel."""
    r, x0, z0 = 0.225, 0.0, -0.05
    strich([(0, 0.17), (0, 0.32)], 0.014, "#dfe6ee", 0.05)
    kiste((0, 0, 0.19), (0.09, 0.09, 0.06), stoff("#8794a4"), rund=0.015, linie=L)
    kugel((x0, 0, z0), r, flach("#5c5478"), linie=L)
    farben = ("#f4f8ff", "#c4d0e4", "#ff9ad0", "#c4d0e4", "#8fe4ff", "#f4f8ff", "#ffe27a", "#a8b4cc")
    for j in range(-2, 3):
        b = j * 33
        spalten = {0: 5, 1: 4, 2: 3}[abs(j)]
        for i in range(spalten):
            a = (i - (spalten - 1) / 2) * 150 / spalten
            br, ar = math.radians(b), math.radians(a)
            x, y, z = r * math.cos(br) * math.sin(ar), -r * math.cos(br) * math.cos(ar), r * math.sin(br)
            weite = r * math.cos(br) * math.radians(150 / spalten) * 0.82
            kiste((x0 + x, y, z0 + z), (weite, 0.02, r * 0.47), flach(farben[(i * 3 + j * 5) % 8]), rund=0.006, dreh=(-b, 0, a), linie=0)
    for x, z, g in ((-0.255, 0.17, 0.085), (0.25, 0.1, 0.07), (-0.27, -0.235, 0.055)):
        platte(stern_umriss(g, g * 0.32, 4), 0.03, flach("#fff6c8"), (x, -0.25, z), linie=L * 0.7, spitz=True)


def ronja_decke():
    """Flickendecke mit Fransen und Herz."""
    with gruppe((0, 0, 0), (0, -7, 0)):
        for i in range(6):
            for s in (-1, 1):
                x = (i - 2.5) * 0.09
                strich([(x, s * 0.23), (x, s * 0.29)], 0.017, "#fff0d0", 0.03)
        kiste((0, 0, 0), (0.55, 0.06, 0.46), flach("#fff0d0"), rund=0.02, linie=L)
        farben = ("#e8607a", "#f7b24a", "#5fb8a8")
        for i in range(4):
            for k in range(3):
                kiste(((i - 1.5) * 0.13, -0.035, (k - 1) * 0.145), (0.118, 0.02, 0.132), flach(farben[(i + k * 2) % 3]), rund=0.008, linie=0)
    platte(herz_umriss(0.31), 0.05, stoff("#ee3f52", schatten=0.8), (0, -0.1, 0.012), linie=L, spitz=True)
    glanz(-0.075, 0.07, 0.018, 0.034, 45, -0.15)


def ronja_atem():
    """Herz mit Flügeln: steht wieder auf."""
    for s in (-1, 1):
        for l, w, z, f in ((0.235, 62, 0.07, "#ffffff"), (0.2, 82, 0.01, "#e4f0fc"), (0.15, 102, -0.045, "#c8dcf0")):
            with gruppe((s * 0.1, 0.05 + 0.02 * (z < 0.05), z), (0, s * w, 0)):
                platte([(-0.045, 0), (0.045, 0), (0.05, l * 0.7), (0.0, l), (-0.05, l * 0.7)], 0.03, flach(f), linie=L, rund=0.01)
    platte(herz_umriss(0.36), 0.09, stoff("#ee3f52", schatten=0.78), (0, -0.07, 0), linie=L, spitz=True)
    glanz(-0.09, 0.075, 0.024, 0.046, 45, -0.14)


def ronja_leitruf():
    """Megafon."""
    with gruppe((-0.045, 0, 0), (0, -16, 0)):
        rohr([(-0.055, 0.03, -0.05), (-0.03, 0.03, -0.215)], 0.036, stoff("#3f7fc4"), linie=L, je=1)
        platte([(-0.25, -0.055), (-0.15, -0.075), (0.15, -0.2), (0.15, 0.2), (-0.15, 0.075), (-0.25, 0.055)], 0.12, stoff("#fff4e0", schatten=0.84), linie=L, rund=0.02)
        platte([(-0.15, -0.075), (-0.06, -0.113), (-0.06, 0.113), (-0.15, 0.075)], 0.02, flach("#f0503c"), (0, -0.07, 0), linie=0)
        kugel((0.155, -0.02, 0), (0.06, 0.09, 0.215), stoff("#f0503c", schatten=0.8), linie=L)
        kugel((0.17, -0.1, 0), (0.03, 0.02, 0.15), flach("#7a1f1c"), linie=0)
    strahlen((-14, 16, 46), 0.255, 0.335, 0.021, "#ffd23a", 0.0, 0.0, 0.02)


# --- Rudel --------------------------------------------------------------------------------------


def rudel_luftwache():
    """Fliegerkappe mit Brille."""
    leder = stoff("#b0713c", schatten=0.76, licht=0.2)
    klumpen([(0, 0, 0.07, (0.24, 0.1, 0.2)), (0, 0, -0.02, (0.25, 0.09, 0.09))], leder, koernung=0.014, linie=L)
    for s in (-1, 1):
        klumpen([(s * 0.215, 0, -0.03 - 0.045 * i, (0.07 - 0.004 * i, 0.06, 0.055)) for i in range(5)], leder, koernung=0.012, linie=L)
        kugel((s * 0.215, -0.07, -0.18), (0.022, 0.01, 0.022), flach("#ffd23a"), linie=0)
    klumpen([(-0.1 + 0.05 * i, 0, -0.125, (0.05, 0.04, 0.03)) for i in range(5)], stoff("#fff0d8", schatten=0.85), koernung=0.012, linie=L * 0.8, ort=(0, -0.02, 0.05))
    kiste((0, -0.09, 0.08), (0.49, 0.03, 0.055), flach("#4a3020"), rund=0.01, linie=0)
    for s in (-1, 1):
        kugel((s * 0.112, -0.12, 0.08), (0.112, 0.04, 0.098), stoff("#e4ebf2", schatten=0.8), linie=L * 0.8)
        kugel((s * 0.112, -0.16, 0.08), (0.08, 0.015, 0.068), flach("#4fc0f0"), linie=0)
        glanz(s * 0.112 - 0.025, 0.1, 0.016, 0.034, 45, -0.19)


def kettenglied(x, z, w, farbe, y=0.0):
    with gruppe((x, y, z), (0, w, 0)):
        a, b = 0.05, 0.062
        punkte = [(b * math.cos(t) + (a if math.cos(t) > 0 else -a), b * math.sin(t)) for t in [TAU * i / 24 for i in range(25)]]
        rohr([(px, 0.0, pz) for px, pz in punkte], 0.029, stoff(farbe, schatten=0.74, licht=0.3), linie=L * 0.85, je=1)


def rudel_kette():
    """Kette, am Ende schlägt es Funken."""
    for i, f in enumerate(("#aebccc", "#ffc22e", "#aebccc")):
        kettenglied(-0.205 + 0.135 * i, -0.205 + 0.135 * i, -45, f, -0.05 if i % 2 else 0.0)
    p = [(r * math.cos(w), r * math.sin(w)) for r, w in [(0.17 if i % 2 == 0 else 0.085, TAU * i / 16 + 0.2) for i in range(16)]]
    platte(p[::-1], 0.05, flach("#ff7a3a"), (0.165, -0.12, 0.165), linie=L, spitz=True)
    platte([(x * 0.6, z * 0.6) for x, z in p][::-1], 0.02, flach("#fff0a0"), (0.165, -0.16, 0.165), linie=0)


def rudel_notlicht():
    """Kerze im Halter."""
    kugel((0, 0.15, 0.13), (0.185, 0.02, 0.185), flach("#ffcf6a"), linie=0)
    halter = stoff("#5a8fd0", schatten=0.74, licht=0.3)
    ring((0.235, 0, -0.17), 0.055, 0.02, halter, dreh=(90, 0, 0), linie=L)
    platte([(-0.25, -0.17), (0.25, -0.17), (0.19, -0.27), (-0.19, -0.27)], 0.12, halter, linie=L, rund=0.02)
    kiste((0, 0, -0.075), (0.17, 0.14, 0.24), stoff("#fff4dc", schatten=0.86), rund=0.035, linie=L)
    klumpen([(-0.05, 0, 0.03, (0.035, 0.03, 0.05)), (0.045, 0, 0.01, (0.03, 0.03, 0.065))], flach("#ffffff"), koernung=0.01, ort=(0, -0.08, 0), linie=0)
    strich([(0, 0.04), (0, 0.09)], 0.012, "#3a2a28", 0.0, 0)
    flamme = [(0.0, 0.2), (0.035, 0.13), (0.075, 0.06), (0.07, 0.0), (0.035, -0.045), (-0.035, -0.045), (-0.07, 0.0), (-0.07, 0.06), (-0.04, 0.12)]
    platte(flamme[::-1], 0.05, flach("#ff8f2e"), (0, -0.03, 0.115), linie=L, rund=0.01)
    platte([(x * 0.55, z * 0.6 - 0.008) for x, z in flamme][::-1], 0.02, flach("#fff2a8"), (0, -0.08, 0.115), linie=0)


# --- Kisten -------------------------------------------------------------------------------------


def schein(b, t, z):
    """Warmes Licht aus der offenen Kiste."""
    kiste((0, 0, z), (b, t, 0.02), flach("#ffcf5a"), rund=0.005, linie=0)
    kiste((0, 0, z + 0.012), (b * 0.72, t * 0.62, 0.01), flach("#fff2b8"), rund=0.004, linie=0)


def wanne(b, t, h, dick, aussen, innen):
    """Offener Kasten aus vier Wänden und Boden."""
    kiste((0, 0, dick / 2), (b, t, dick), aussen, rund=0.01)
    kiste((0, t / 2 - dick / 2, h / 2), (b, dick, h), innen, rund=0.012)
    for s in (-1, 1):
        kiste((s * (b / 2 - dick / 2), 0, h / 2), (dick, t, h), aussen, rund=0.012)
    kiste((0, -t / 2 + dick / 2, h / 2), (b, dick, h), aussen, rund=0.012)


def blechkiste(offen):
    """Verbeulte Truhe aus Blech, mit Rost und Vorhängeschloss."""
    blech = stoff("#8fa6b4", schatten=0.74, licht=0.25, muster=("flecken", "#b5714a", 5.5, 0.62))
    band, niete = stoff("#5f7484", schatten=0.76), flach("#dfe8ee")
    b, t, h, d = 0.82, 0.5, 0.34, 0.26
    wanne(b, t, h, 0.04, blech, stoff("#5b4a3c"))
    for x in (-0.27, 0.27):
        kiste((x, -t / 2 - 0.008, h / 2), (0.085, 0.03, h + 0.01), band, rund=0.01, linie=0.012)
        for z in (0.06, 0.17, 0.28):
            kugel((x, -t / 2 - 0.025, z), 0.017, niete, linie=0.008)
    # Deckel: halbe Tonne, dreht um die hintere Oberkante
    n = 14
    halb = [(-t / 2 * math.cos(math.pi * i / n), d * math.sin(math.pi * i / n) ** 0.8) for i in range(n + 1)]
    with gruppe((0, t / 2, h + 0.012), (-108 if offen else 0, 0, 0)):
        with gruppe((0, -t / 2, 0), (0, 0, 90)):
            platte(halb[::-1], b, blech, linie=None, rund=0.012)
            for x in (-0.27, 0.27):
                platte([(p * 1.03, q * 1.05) for p, q in halb][::-1], 0.085, band, (0, -x, 0), linie=0.012, rund=0.008)
            if offen:
                kiste((0, 0, -0.006), (t * 0.84, b * 0.9, 0.02), flach("#4a3a30"), rund=0.005, linie=0)
        if not offen:
            kiste((0, -t - 0.02, 0.0), (0.13, 0.05, 0.14), stoff("#ffc22e", schatten=0.76), rund=0.02)
            kugel((0, -t - 0.05, 0.0), (0.02, 0.01, 0.026), flach("#4a3020"), linie=0)
    if offen:
        schein(b - 0.09, t - 0.09, h - 0.05)


def werkzeugkiste(offen):
    """Roter Werkzeugkasten mit Griff, offen mit zwei Klappen und Werkzeug."""
    rot, dunkel, chrom = stoff("#e2463a", schatten=0.74, licht=0.25), stoff("#a92c28", schatten=0.78), stoff("#d3dce4", schatten=0.74, licht=0.4)
    b, t, h = 0.86, 0.46, 0.33
    wanne(b, t, h, 0.04, rot, stoff("#5e1f1e"))
    kiste((0, -t / 2 - 0.006, 0.075), (b + 0.015, 0.03, 0.05), dunkel, rund=0.01, linie=0.01)
    for x in (-0.36, 0.36):
        for z in (0.16, 0.26):
            kugel((x, -t / 2 - 0.004, z), 0.016, flach("#ffd2c8"), linie=0.008)
    pfote("#ffe9d2", 0, 0.19, 0.5, -t / 2 - 0.02, 0.012)

    def griff():
        rohr([(-0.19, 0, 0), (-0.19, 0, 0.13), (0.19, 0, 0.13), (0.19, 0, 0)], 0.026, chrom, je=1)
        rohr([(-0.13, 0, 0.13), (0.13, 0, 0.13)], 0.04, stoff("#3c4450"), je=1)

    if not offen:
        platte([(-t / 2, 0), (-t / 2, 0.055), (-0.09, 0.15), (0.09, 0.15), (t / 2, 0.055), (t / 2, 0)][::-1], b, rot, (0, 0, h + 0.012), (0, 0, 90), rund=0.015)
        for x in (-0.24, 0.24):
            kiste((x, -t / 2 - 0.02, h + 0.0), (0.09, 0.04, 0.12), chrom, rund=0.014)
        with gruppe((0, 0, h + 0.155)):
            griff()
        return
    schein(b - 0.09, t - 0.09, h - 0.05)
    with gruppe((0, t / 2, h + 0.01), (-105, 0, 0)):
        kiste((0, -t / 2, 0.03), (b, t, 0.06), rot, rund=0.015)
        kiste((0, -t / 2, -0.004), (b - 0.1, t - 0.1, 0.012), dunkel, rund=0.004, linie=0)
    # Schraubenschlüssel, Hammer und Knochen schauen heraus
    with gruppe((-0.25, 0.08, h - 0.08), (0, -14, 0)):
        kiste((0, 0, 0.13), (0.055, 0.03, 0.26), chrom, rund=0.012)
        ring((0, 0, 0.3), 0.05, 0.022, chrom, dreh=(90, 0, 0))
    with gruppe((0.25, 0.08, h - 0.08), (0, 14, 0)):
        rohr([(0, 0, 0), (0, 0, 0.25)], 0.026, stoff("#d79a55", schatten=0.76), je=1)
        kiste((0, 0, 0.28), (0.2, 0.08, 0.08), stoff("#7f8c9a", schatten=0.74), rund=0.02)
    with gruppe((0.0, 0.05, h + 0.05), (0, -60, 0), 1.25):
        knochen()


KLEINE = {"kraft": kraft, "weitblick": weitblick, "flinkheit": flinkheit, "bosskenner": bosskenner, "biss": biss, "nachsetzen": nachsetzen}
EIGENE = {
    f.__name__: f
    for f in (
        hera_quietschball, hera_doppelwurf, hera_flummi, gaius_kreuz, gaius_rempler, gaius_pfoten, yuki_seife, yuki_pfuetze, yuki_gewitter,
        ivy_tiefkuehler, ivy_raureif, ivy_lawine, ava_ton, ava_gaensehaut, ava_gesang, tschiggi_spuernase, tschiggi_schaufel, tschiggi_maulwurf,
        ronja_tanz, ronja_decke, ronja_atem, ronja_leitruf, rudel_luftwache, rudel_kette, rudel_notlicht,
    )
}
SYMBOLE = KLEINE | EIGENE
# Was sonst am Bildrand anstösst
KLEINER = {n: 0.79 for n in ("flinkheit", "bosskenner", "hera_quietschball", "gaius_rempler", "gaius_pfoten", "ivy_lawine", "ava_ton", "ronja_tanz", "ronja_leitruf", "rudel_kette")} | {"ronja_decke": 0.83}
KISTEN = {
    "kiste_blech": lambda: blechkiste(False), "kiste_blech_offen": lambda: blechkiste(True),
    "kiste_werkzeug": lambda: werkzeugkiste(False), "kiste_werkzeug_offen": lambda: werkzeugkiste(True),
}


def rendern(name):
    szene(64)
    if name in SYMBOLE:
        voll, g = f"fund_{name}", 128
        with gruppe((0, 0, 0), groesse=KLEINER.get(name, 0.88)):
            SYMBOLE[name]()
        p = bild(f"fundstuecke/{voll}", (g, g), neigung=0, standlinie=g // 2)
    else:
        voll, g = name, 256
        with gruppe((0, 0, 0), (0, 0, -24), 0.88):
            KISTEN[name]()
        p = bild(f"fundstuecke/{voll}", (g, g), neigung=24, standlinie=60)
    im = Image.open(p).convert("RGBA")
    k = im.getchannel("A").getbbox()
    if min(k[0], k[1]) < 2 or max(k[2], k[3]) > g - 2:
        print(f"{voll}: stösst an den Bildrand {k}")
    teil_schreiben("fundgrube", {"bilder": {voll: webp(im, f"bilder/{voll}", 90)}})


def blatt():
    """Gross und in 48 px auf dunklem und hellem Grund, dazu die Kisten. Aus den fertigen Dateien."""
    spalten, b, h = 6, 190, 136
    zeilen = math.ceil(len(SYMBOLE) / spalten)
    aus = Image.new("RGB", (spalten * b, zeilen * h + 264), "#26323c")
    for i, name in enumerate(SYMBOLE):
        x, y = i % spalten * b, i // spalten * h
        im = Image.open(ASSETS / "bilder" / f"fund_{name}.webp").convert("RGBA")
        aus.paste(im, (x + 2, y + 4), im)
        klein = im.resize((48, 48), Image.LANCZOS)
        aus.paste("#e8dcc0", (x + 134, y + 70, x + 186, y + 122))
        aus.paste(klein, (x + 136, y + 14), klein)
        aus.paste(klein, (x + 136, y + 72), klein)
    for i, name in enumerate(KISTEN):
        if i > 1:
            aus.paste("#e8dcc0", (i * 285, zeilen * h, i * 285 + 285, zeilen * h + 264))
        im = Image.open(ASSETS / "bilder" / f"{name}.webp").convert("RGBA")
        aus.paste(im, (i * 285 + 14, zeilen * h + 4), im)
    aus.save(ASSETS.parent.parent / "docs" / "referenz" / "fundstuecke-blatt.png", optimize=True)


if __name__ == "__main__":
    wahl = [a for a in sys.argv[1:] if not a.startswith("-")]
    falsch = [w for w in wahl if w not in SYMBOLE and w not in KISTEN and w != "blatt"]
    if falsch:
        raise SystemExit(f"Unbekannt: {', '.join(falsch)}")
    for n in [w for w in wahl if w != "blatt"] or ([] if wahl else [*SYMBOLE, *KISTEN]):
        rendern(n)
    if not wahl or "blatt" in wahl:
        blatt()
