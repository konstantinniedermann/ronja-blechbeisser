"""Symbole des Kartenspiels (128 × 128) unter den Namen aus docs/inhalt.md. Gerendert wird über deck.py.

Was aus symbole.py und fundstuecke.py passt, wird hier nur umbenannt. Jedes Symbol wird auf dieselbe Grösse eingepasst.
Regel: kräftiger Umriss, eine Hauptfarbe, eine Form. Es muss bei 24 Pixeln noch lesbar sein.
"""
import math

import fundstuecke as F
import stil
import symbole as S
from formen import TAU, gruppe, herz_umriss, kiste, klumpen, kugel, platte, polster, ring, rohr, stern_umriss, stoff, zylinder
from fundstuecke import bogen, blitz, strahlen, strich
from geraete import knochen, kuschelkissen
from symbole import L, bogenpfeil, flach, glanz, kreis_umriss, pfote, schild_umriss, tropfen_umriss

ROT, BLAU, GOLD, GRUEN, LILA = "#e8443a", "#3f8fe0", "#ffc22e", "#5cb84a", "#9a62d8"


def form(umriss, farbe, dick=0.08, x=0.0, z=0.0, y=0.0, linie=L, rund=0.012, schatten=0.76, g=1.0, dreh=0, spitz=False):
    with gruppe((x, y, z), (0, dreh, 0), g):
        platte(umriss, dick, stoff(farbe, schatten=schatten), linie=linie / g, rund=rund, spitz=spitz)


def belag(umriss, farbe, x=0.0, z=0.0, y=-0.06, g=1.0, dreh=0):
    with gruppe((x, y, z), (0, dreh, 0), g):
        platte(umriss, 0.02, flach(farbe), linie=0)


def rechteck(b, h):
    return [(-b / 2, -h / 2), (b / 2, -h / 2), (b / 2, h / 2), (-b / 2, h / 2)]


def pfeil(x, z, g, farbe, dreh=0, y=-0.12):
    """Kräftiger Pfeil nach oben; dreh=180 nach unten."""
    form([(-0.055, -0.15), (0.055, -0.15), (0.055, 0.01), (0.135, 0.01), (0, 0.16), (-0.135, 0.01), (-0.055, 0.01)], farbe, 0.05, x, z, y, g=g, dreh=dreh)


def plus(x, z, g, farbe, y=-0.12, linie=L):
    a, b = 0.045, 0.13
    form([(-a, -b), (a, -b), (a, -a), (b, -a), (b, a), (a, a), (a, b), (-a, b), (-a, a), (-b, a), (-b, -a), (-a, -a)], farbe, 0.05, x, z, y, g=g, linie=linie)


def zahnrad_umriss(r=0.27, zaehne=8):
    p = []
    for i in range(zaehne):
        w = TAU * i / zaehne + TAU / zaehne / 2
        for d, q in ((-0.27, 0.76), (-0.17, 1.0), (0.17, 1.0), (0.27, 0.76)):
            p.append((r * q * math.cos(w + d), r * q * math.sin(w + d)))
    return p


def windstoss(farbe, dick=0.03, y=0.0, linie=L):
    """Drei Windlinien, zwei davon eingerollt."""
    for z, l, r, s in ((0.07, 0.13, 0.085, 1), (-0.03, 0.2, 0.0, 1), (-0.12, 0.05, 0.075, -1)):
        p = [(-0.27 + 0.03 * abs(z) * 10, z), (l - 0.1, z), (l, z)]
        if r:
            p += [(l + r * math.sin(w), z + s * (r - r * math.cos(w))) for w in [math.pi * 1.35 * i / 8 for i in range(1, 9)]]
        strich(p, dick, farbe, y, linie, je=3)


def karte(x=0.0, z=0.0, dreh=0, farbe="#fff4dc", y=0.0, g=1.0, rand="#d9774c"):
    with gruppe((x, y, z), (0, dreh, 0), g):
        kiste((0, 0, 0), (0.34, 0.04, 0.46), stoff(farbe, schatten=0.85), rund=0.018, linie=L / g)
        kiste((0, -0.02, 0), (0.25, 0.02, 0.37), flach(rand), rund=0.009, linie=0)


def napf(farbe, dunkel):
    form([(-0.2, 0.05), (0.2, 0.05), (0.29, -0.2), (-0.29, -0.2)], farbe, 0.14, rund=0.03)
    kugel((0, -0.05, 0.05), (0.215, 0.05, 0.075), stoff(dunkel), linie=L)


# --- Zustände -----------------------------------------------------------------------------------


def flink():
    """Ein Flügel."""
    form([(-0.27, -0.1), (-0.25, 0.07), (-0.13, 0.2), (0.06, 0.27), (0.33, 0.29), (0.22, 0.13), (0.27, 0.09), (0.13, 0.0), (0.17, -0.06), (0.03, -0.12), (0.04, -0.19), (-0.16, -0.21)], "#dff1ff", 0.09, rund=0.015, schatten=0.9)
    belag([(-0.21, -0.09), (-0.19, 0.04), (-0.09, 0.13), (0.05, 0.17), (0.11, 0.1), (0.03, 0.04), (0.04, -0.03), (-0.05, -0.07), (-0.05, -0.14), (-0.15, -0.15)], "#6fbaf2", y=-0.055)


def zahn(x=0.0, z=0.0, g=1.0):
    """Reisszahn im Zahnfleisch."""
    form([(-0.16, 0.2), (0.17, 0.2), (0.18, 0.08), (0.14, -0.06), (0.05, -0.19), (-0.09, -0.29), (-0.05, -0.15), (-0.09, 0.0), (-0.16, 0.1)], "#fffaf0", 0.1, x, z, rund=0.02, g=g, schatten=0.82)
    form([(-0.2, 0.27), (0.21, 0.27), (0.22, 0.14), (0.08, 0.18), (-0.06, 0.14), (-0.2, 0.17)], "#d8434e", 0.1, x, z, -0.03, rund=0.02, g=g)


def matt():
    """Müder Hundekopf: Ohren und Zunge hängen, die Augen fallen zu."""
    for s in (-1, 1):
        form([(s * x, z) for x, z in ((0.1, 0.21), (0.2, 0.2), (0.3, 0.02), (0.31, -0.16), (0.23, -0.22), (0.16, -0.08))][::s], "#6f4bb0", 0.06, y=-0.09, rund=0.02)
    kugel((0, 0, 0.03), (0.215, 0.08, 0.2), stoff("#c3a6f0", schatten=0.85), linie=L)
    form([(-0.055, -0.1), (-0.055, -0.27), (0, -0.31), (0.055, -0.27), (0.055, -0.1)], "#f0708a", 0.05, y=-0.08, rund=0.015)
    kugel((0, -0.1, -0.075), (0.125, 0.05, 0.075), stoff("#efe4ff", schatten=0.9), linie=L * 0.7)
    kugel((0, -0.17, -0.045), (0.055, 0.02, 0.036), flach("#2a1d2c"), linie=0)
    for s in (-1, 1):
        strich(bogen(s * 0.095, 0.085, 0.052, 200, 340, 6), 0.017, "#2a1d2c", -0.2, 0)


def leitwoelfin():
    """Heulender Wolfskopf vor dem Vollmond."""
    kugel((0, 0.1, 0), (0.3, 0.03, 0.3), flach("#ffd95e"), linie=L)
    form([(-0.08, -0.27), (0.08, -0.29), (0.23, -0.19), (0.24, -0.02), (0.3, 0.17), (0.12, 0.14), (0.03, 0.2), (-0.07, 0.31), (-0.15, 0.32), (-0.16, 0.25),
          (-0.05, 0.11), (-0.17, 0.1), (-0.2, 0.05), (-0.1, -0.03), (-0.06, -0.12)], "#5a62a8", 0.07, y=-0.05, rund=0.012, schatten=0.85)
    belag([(0.16, 0.02), (0.2, 0.0), (0.255, 0.13), (0.15, 0.1)], "#343a70", y=-0.1)
    kugel((-0.125, -0.12, 0.29), 0.034, flach("#1c1b30"), linie=0)
    strich(bogen(0.045, 0.1, 0.035, 215, 355, 6), 0.012, "#ffffff", -0.13, 0)


def zerzaust():
    """Schild mit Riss."""
    u = schild_umriss(0.5, 0.58)
    form(u, "#e08a3c")
    belag([(x * 0.76, z * 0.76) for x, z in u], "#ffb866", y=-0.05)
    riss = [(0.05, 0.3), (-0.06, 0.12), (0.05, 0.03), (-0.06, -0.12), (0.02, -0.3)]
    strich(riss, 0.03, "#2a1d1c", -0.1, 0)


def struppig():
    """Fellknäuel, das nach allen Seiten sticht."""
    form(stern_umriss(0.31, 0.18, 11), "#f0dcb4", 0.08, rund=0, spitz=True, schatten=0.85)
    belag(stern_umriss(0.21, 0.12, 11, 74), "#b58f5e", y=-0.05)
    belag(stern_umriss(0.12, 0.07, 9), "#4a3a34", y=-0.07)


def erholung():
    form(herz_umriss(0.6), GRUEN, 0.09, rund=0, spitz=True)
    plus(0, 0.0, 1.0, "#ffffff", -0.08, 0)


def puste():
    """Blaue Scheibe mit Windlinien: die Energie."""
    kugel((0, 0, 0), (0.29, 0.06, 0.29), stoff("#1fa8b8", schatten=0.8), linie=L)
    kugel((0, -0.05, 0), (0.24, 0.02, 0.24), flach("#35c9d4"), linie=0)
    with gruppe((0.015, -0.12, 0.015), groesse=0.8):
        windstoss("#ffffff", 0.036, 0, 0)


def vorrat():
    with gruppe((-0.04, 0, -0.04), groesse=0.92):
        puste()
    kugel((0.19, -0.14, 0.19), (0.125, 0.04, 0.125), stoff(GOLD), linie=L)
    plus(0.19, 0.19, 0.62, "#3a2a18", -0.2, 0)


def taeuschung():
    """Haken nach links, dann nach rechts vorbei."""
    strich([(-0.16, -0.27), (-0.22, -0.06), (0.1, -0.05), (0.06, 0.1)], 0.05, LILA, 0, L, je=1)
    pfeil(0.06, 0.14, 0.95, LILA, 8, -0.02)


def ziffer_zwei(x, z, g, farbe, y=-0.05):
    with gruppe((x, y, z), groesse=g):
        p = [*bogen(0, 0.09, 0.1, 165, -25, 8), (-0.11, -0.19), (0.13, -0.19)]
        strich(p, 0.042, farbe, 0, L / g, je=1)
        strich(p, 0.042, farbe, -0.05, 0, je=1)


def doppelt():
    """Zwei Karten, die zweite ist das Echo der ersten."""
    karte(0.09, 0.07, 12, "#cbb0ee", 0.06, 0.95, "#a985dc")
    karte(-0.07, -0.04, -6, "#fff4dc", 0, 0.95, LILA)
    ziffer_zwei(-0.07, -0.02, 0.95, "#ffffff", -0.08)


def nicht_zu_bremsen():
    """Stoppschild, vom Blitz durchschlagen."""
    form([(0.29 * math.cos(TAU * (i + 0.5) / 8), 0.29 * math.sin(TAU * (i + 0.5) / 8)) for i in range(8)], "#ffffff")
    belag([(0.25 * math.cos(TAU * (i + 0.5) / 8), 0.25 * math.sin(TAU * (i + 0.5) / 8)) for i in range(8)], ROT, y=-0.05)
    blitz(0, 0, 1.6, -0.12)


def zugluft():
    windstoss("#dff4f2", 0.04)


def kuschelkoenigin():
    with gruppe((0, 0, -0.1), groesse=1.45):
        kuschelkissen()
    with gruppe((0, -0.14, 0.15), (0, -8, 0), 0.62):
        S.krone()


def ausweichen():
    """Pfeil im Bogen um den Einschlag herum."""
    bogenpfeil(0.23, 200, 20, 0.045, "#4fc0e8")
    with gruppe((0.0, 0, -0.08), groesse=0.5):
        S.wucht()


def druck():
    """Druckanzeige, der Zeiger steht im Roten."""
    kiste((0, 0.02, -0.27), (0.13, 0.08, 0.12), stoff("#8794a4"), rund=0.02, linie=L)
    kugel((0, 0, 0.02), (0.28, 0.07, 0.28), stoff("#c87a3a", schatten=0.74), linie=L)
    kugel((0, -0.05, 0.02), (0.22, 0.03, 0.22), flach("#fffaf0"), linie=0)
    belag([(0, 0.02), *bogen(0, 0.02, 0.2, 75, -30, 10)], ROT, y=-0.09)
    strich([(-0.05, -0.02), (0.13, 0.11)], 0.024, "#2a1d1c", -0.12, 0)
    kugel((0, -0.13, 0.02), 0.045, flach("#2a1d1c"), linie=0)


def schloss(x, z, g, y):
    with gruppe((x, y, z), groesse=g):
        rohr([(px, 0, pz) for px, pz in [(-0.07, 0.03), *bogen(0, 0.1, 0.07, 180, 0, 8), (0.07, 0.03)]], 0.025, stoff("#dfe6ee"), linie=L / g * 0.9, je=1)
        kiste((0, 0, -0.04), (0.24, 0.08, 0.19), stoff(GOLD), rund=0.03, linie=L / g)
        kiste((0, -0.05, -0.05), (0.035, 0.02, 0.08), flach("#4a3020"), rund=0.009, linie=0)


def blechpanzer():
    """Schild mit Schloss: Er verfällt nicht."""
    u = schild_umriss(0.52, 0.6)
    form(u, "#8d99a8", schatten=0.7)
    belag([(x * 0.78, z * 0.78) for x, z in u], "#c4ced8", y=-0.05)
    schloss(0, -0.01, 1.05, -0.14)


def bund():
    with gruppe((0, 0, 0), groesse=1.6):
        F.kettenglied(-0.075, -0.075, -45, "#aebccc", 0.0)
        F.kettenglied(0.075, 0.075, -45, GOLD, -0.05)


# --- Relikte ------------------------------------------------------------------------------------


def tennisball():
    F.tennisball(0, 0, 0.27)


def trinknapf():
    napf(BLAU, "#2a64a8")
    kugel((0, -0.1, 0.055), (0.17, 0.02, 0.05), flach("#a8e4fa"), linie=0)
    S.tropfen(0, 0.2, 0.06)


def halsband():
    """Geflochtenes Band mit Marke."""
    n = 16
    for i in range(n):
        w = TAU * i / n
        kugel((0.25 * math.cos(w), 0.02 if i % 2 else -0.02, 0.06 + 0.2 * math.sin(w)), (0.062, 0.05, 0.05), stoff((ROT, "#ffb0a0")[i % 2]), dreh=(0, -math.degrees(w) + 60, 0), linie=L)
    kugel((0, -0.1, -0.21), (0.1, 0.03, 0.1), stoff(GOLD), linie=L)
    pfote("#6a4420", 0, -0.205, 0.32, -0.14, 0)


def zeckenzange():
    """Hebelhaken: Stiel mit Quergriff, unten der geschlitzte Haken."""
    with gruppe((0, 0, 0), (0, 40, 0)):
        gruen = stoff("#7ac943", schatten=0.76)
        rohr([(0, 0, 0.27), (0, 0, -0.12), (0.03, 0, -0.2), (0.12, 0, -0.22)], 0.045, gruen, linie=L, je=3)
        rohr([(0, 0, -0.1), (-0.05, 0, -0.2), (-0.02, 0, -0.3), (0.1, 0, -0.32)], [0.045, 0.035, 0.03, 0.02], gruen, linie=L, je=3)
        rohr([(-0.13, 0, 0.29), (0.13, 0, 0.29)], 0.055, stoff("#4a9a2c"), linie=L, je=1)


def stachelkugel(x, z, r, farbe, y=0.0, zacken=12, innen="#c88ae0"):
    form(stern_umriss(r, r * 0.66, zacken), farbe, 0.06, x, z, y, spitz=True, rund=0)
    if innen:
        kugel((x, y - 0.05, z), (r * 0.42, 0.02, r * 0.42), flach(innen), linie=0)


def klettenkranz():
    ring((0, 0.03, 0), 0.2, 0.04, stoff("#5a8a3c"), dreh=(90, 0, 0), linie=L)
    for i in range(6):
        w = TAU * i / 6 + 0.5
        stachelkugel(0.2 * math.cos(w), 0.2 * math.sin(w), 0.12, "#8fae48", -0.04 - 0.01 * i, 9)


def futtersack():
    """Papiersack, oben offen und voll."""
    klumpen([(-0.12, 0, 0.2, 0.065), (0.0, 0, 0.235, 0.07), (0.12, 0, 0.2, 0.065), (0.06, 0, 0.19, 0.06), (-0.06, 0, 0.19, 0.06)], stoff("#a86a38"), koernung=0.013, linie=L)
    form([(-0.2, 0.17), (-0.1, 0.13), (0, 0.17), (0.1, 0.13), (0.2, 0.17), (0.23, -0.29), (-0.23, -0.29)], "#e0533e", 0.14, y=-0.03, rund=0.015)
    belag([(-0.17, 0.02), (0.17, 0.02), (0.185, -0.23), (-0.185, -0.23)], "#fff0d0", y=-0.11)
    pfote("#7a4a2c", 0, -0.09, 0.62, -0.13, 0)


def thermosflasche():
    gruen = stoff("#2f9a7a", schatten=0.74, licht=0.3)
    with gruppe((0, 0, -0.03), (0, 14, 0)):
        kiste((0, 0, -0.05), (0.25, 0.16, 0.42), gruen, rund=0.05, linie=L)
        kiste((0, -0.07, -0.05), (0.255, 0.05, 0.09), flach("#d8f2e4"), rund=0.01, linie=0)
        kiste((0, 0, 0.2), (0.17, 0.12, 0.08), stoff("#c3ccd6"), rund=0.02, linie=L)
        kiste((0, 0, 0.275), (0.21, 0.15, 0.11), stoff("#e8443a"), rund=0.03, linie=L)
    for x in (-0.2, 0.25):
        strich([(x, 0.14), (x + 0.03, 0.2), (x - 0.01, 0.26), (x + 0.02, 0.32)], 0.018, "#ffffff", 0.05, je=3)


def waermflasche():
    rot = stoff("#f0503c", schatten=0.76, licht=0.2)
    kiste((0, 0, 0.25), (0.15, 0.1, 0.09), stoff("#fff0d8", schatten=0.82), rund=0.02, linie=L)
    kiste((0, 0, 0.17), (0.12, 0.1, 0.1), rot, rund=0.02, linie=L)
    kiste((0, 0, -0.08), (0.42, 0.14, 0.44), rot, rund=0.068, linie=L)
    for x in (-0.1, 0.0, 0.1):
        kiste((x, -0.07, -0.08), (0.035, 0.02, 0.3), flach("#ffb0a0"), rund=0.009, linie=0)


def hundepfeife():
    """Schmale Pfeife am Band. Hören tut sie nur, wer soll."""
    with gruppe((-0.03, 0, -0.03), (0, 52, 0)):
        kiste((0, 0, 0), (0.12, 0.12, 0.46), stoff("#c3ccd6", schatten=0.72, licht=0.4), rund=0.05, linie=L)
        kiste((0, -0.05, 0.09), (0.09, 0.04, 0.05), flach("#2a1d1c"), rund=0.01, linie=0)
        kiste((0, -0.02, -0.12), (0.135, 0.12, 0.05), stoff(BLAU), rund=0.015, linie=L * 0.7)
        ring((0, 0, -0.27), 0.045, 0.016, stoff(GOLD), dreh=(90, 0, 0), linie=L * 0.8)
    for r in (0.12, 0.2):
        strich(bogen(0.13, 0.1, r, 0, 75, 8), 0.02, "#fff0c0", 0.02)


def kauseil():
    """Seil mit zwei Knoten."""
    with gruppe((0, 0, 0), (0, -38, 0)):
        for i in range(7):
            kugel((-0.12 + 0.04 * i, 0, 0), (0.045, 0.06, 0.075), stoff(("#f4e2bc", BLAU)[i % 2]), dreh=(0, 28, 0), linie=L)
        for s in (-1, 1):
            for w in (-28, 0, 28):
                with gruppe((s * 0.2, 0.03, 0), (0, s * 90 + w, 0)):
                    strich([(0, 0), (0, 0.17)], 0.03, "#f4e2bc", 0, L)
            kugel((s * 0.18, -0.03, 0), (0.085, 0.08, 0.105), stoff("#f4e2bc", schatten=0.8), linie=L)


def brummkreisel():
    with gruppe((0, 0, 0), (0, 14, 0)):
        rohr([(0, 0, 0.1), (0, 0, 0.27)], 0.03, stoff("#c3ccd6"), linie=L, je=1)
        kugel((0, 0, 0.29), 0.05, stoff("#c98a4a"), linie=L)
        form([(-0.27, 0.06), (0.27, 0.06), (0.12, 0.16), (-0.12, 0.16)], "#ffd23a", 0.14, rund=0.02)
        form([(-0.27, 0.05), (0.27, 0.05), (0.03, -0.29), (-0.03, -0.29)], "#e8443a", 0.14, rund=0.015)
        belag([(-0.19, -0.04), (0.19, -0.04), (0.13, -0.12), (-0.13, -0.12)], "#ffe9a0", y=-0.08)
    for s in (-1, 1):
        strich(bogen(0, -0.1, 0.27, 200 if s < 0 else -20, 232 if s < 0 else -52, 5), 0.02, "#fff0c0", 0.05)


def kirsche(x, z, r, y):
    kugel((x, y, z), r, stoff("#d8283c", licht=0.2), linie=L * 0.9)
    glanz(x - r * 0.35, z + r * 0.35, r * 0.16, r * 0.28, 45, y - r - 0.01)


def kirschkernkissen():
    polster((0, 0, 0), (0.62, 0.18, 0.5), stoff("#9fd4a8", schatten=0.78), ecken=0.5, zipfel=0.1, linie=L)
    strich([(-0.08, -0.04), (0.03, 0.15), (0.09, -0.02)], 0.018, "#3f7a34", -0.12, 0)
    kirsche(-0.09, -0.07, 0.085, -0.15)
    kirsche(0.1, -0.05, 0.085, -0.15)


def naehkorb():
    """Garnrolle mit Nadel."""
    holz = stoff("#d79a55")
    for z in (0.22, -0.24):
        kiste((-0.04, 0, z), (0.4, 0.16, 0.1), holz, rund=0.03, linie=L)
    kiste((-0.04, 0, -0.01), (0.3, 0.13, 0.36), stoff("#e8607a"), rund=0.03, linie=L)
    for i in range(4):
        strich([(-0.18, -0.12 + 0.075 * i), (0.1, -0.09 + 0.075 * i)], 0.01, "#a83450", -0.08, 0)
    with gruppe((0.17, -0.14, 0.0), (0, 24, 0)):
        rohr([(0, 0, 0.24), (0, 0, -0.27)], [0.026, 0.008], stoff("#e4ebf2"), linie=L, je=1)
        kugel((0, -0.02, 0.2), (0.01, 0.02, 0.03), flach("#2a1d1c"), linie=0)


def rudelfoto():
    """Sofortbild mit Pfoten."""
    with gruppe((0, 0, 0), (0, -7, 0)):
        kiste((0, 0, 0), (0.5, 0.05, 0.58), stoff("#fffaf0", schatten=0.88), rund=0.015, linie=L)
        kiste((0, -0.025, 0.055), (0.41, 0.02, 0.37), flach("#5fa8d8"), rund=0.008, linie=0)
        belag([(-0.205, -0.13), (0.205, -0.13), (0.205, -0.03), (0.0, 0.02), (-0.205, -0.04)], "#5cb84a", y=-0.04)
        for x, z, g, f in ((-0.11, 0.1, 0.42, "#c8743a"), (0.11, 0.1, 0.42, "#fff0d0"), (0.0, -0.02, 0.5, "#3a2a28")):
            pfote(f, x, z, g, -0.07, 0)


def adressbuch():
    with gruppe((0, 0, 0), (0, 6, 0)):
        for i, f in enumerate((ROT, GOLD, GRUEN)):
            kiste((0.22, 0.02, 0.15 - 0.14 * i), (0.12, 0.06, 0.1), stoff(f), rund=0.015, linie=L)
        kiste((0, 0, 0), (0.42, 0.12, 0.56), stoff("#4a5aa8"), rund=0.03, linie=L)
        kiste((-0.165, -0.06, 0), (0.05, 0.02, 0.54), flach("#2f3a7a"), rund=0.005, linie=0)
        pfote("#ffe9b0", 0.035, 0.0, 0.72, -0.1, 0)


def windrad():
    rohr([(0, 0.05, 0), (0, 0.05, -0.32)], 0.028, stoff("#d79a55"), linie=L, je=1)
    for i, f in enumerate((ROT, GOLD, "#3fb8d8", GRUEN)):
        with gruppe((0, 0, 0.06), (0, 90 * i, 0)):
            platte([(0, 0), (0.0, 0.26), (0.17, 0.2), (0.12, 0.1)], 0.05, stoff(f), linie=L, rund=0.008)
    kugel((0, -0.06, 0.06), 0.045, stoff("#fff4dc"), linie=L)


def daunenjacke():
    m = stoff("#f08a2e", schatten=0.78)
    for s in (-1, 1):
        for i in range(3):
            with gruppe((s * (0.2 + 0.035 * i), 0.03, 0.1 - 0.1 * i), (0, -s * 20, 0)):
                polster((0, 0, 0), (0.16, 0.14, 0.13), m, ecken=0.6, linie=L)
    for i in range(4):
        polster((0, 0, 0.13 - 0.125 * i), (0.37, 0.2, 0.16), m, ecken=0.45, linie=L)
    polster((0, -0.02, 0.24), (0.24, 0.16, 0.12), stoff("#c4601c"), ecken=0.5, linie=L)
    kiste((0, -0.12, -0.05), (0.03, 0.02, 0.5), flach("#fff0d8"), rund=0.009, linie=0)


def napfgold():
    klumpen([(-0.1, 0, 0.09, 0.075), (0.02, 0, 0.13, 0.08), (0.12, 0, 0.085, 0.07)], stoff("#a86a38"), koernung=0.013, linie=L)
    napf(GOLD, "#c8860e")
    klumpen([(-0.1, 0, 0.0, 0.06), (0.0, 0, 0.01, 0.065), (0.1, 0, 0.0, 0.06)], stoff("#a86a38"), koernung=0.013, linie=0, ort=(0, -0.09, 0.06))
    belag(stern_umriss(0.08, 0.04), "#fff6c8", 0, -0.11, -0.12)
    for x, z in ((-0.26, 0.2), (0.25, 0.25)):
        platte(stern_umriss(0.07, 0.022, 4), 0.03, flach("#fff6c8"), (x, -0.1, z), linie=L * 0.7, spitz=True)


def notfallkeks():
    """Keks hinter Glas: im Notfall einschlagen."""
    kiste((0, 0.03, 0), (0.56, 0.1, 0.6), stoff(ROT), rund=0.03, linie=L)
    kiste((0, -0.02, 0), (0.44, 0.04, 0.48), flach("#d8f0fa"), rund=0.015, linie=0)
    kugel((0, -0.06, 0), (0.175, 0.03, 0.175), stoff("#d79a55"), linie=L)
    for x, z in ((-0.07, 0.06), (0.06, 0.08), (0.02, -0.03), (-0.08, -0.07), (0.09, -0.07)):
        kugel((x, -0.09, z), 0.024, flach("#5a3418"), linie=0)


def werkzeugkasten():
    with gruppe((0, 0, -0.1), (0, 0, 0), 0.62):
        F.werkzeugkiste(False)


def batterie_form(farbe, fuell, voll=1.0):
    kiste((0, 0, 0.27), (0.17, 0.1, 0.08), stoff("#9aa7b4"), rund=0.02, linie=L)
    kiste((0, 0, -0.02), (0.38, 0.14, 0.52), stoff(farbe), rund=0.05, linie=L)
    kiste((0, -0.07, -0.02), (0.28, 0.02, 0.42), flach("#33404c"), rund=0.009, linie=0)
    kiste((0, -0.085, -0.02 - 0.19 * (1 - voll)), (0.24, 0.02, 0.38 * voll), flach(fuell), rund=0.009, linie=0)


def batterie():
    batterie_form("#c9d3dc", "#6fd04a")
    blitz(0, -0.02, 1.15, -0.13)


def kette():
    """Kette mit Eisenkugel."""
    for i in range(3):
        F.kettenglied(-0.2 + 0.09 * i, 0.22 - 0.09 * i, 45, "#aebccc", -0.04 if i % 2 else 0.0)
    kugel((0.1, -0.08, -0.1), 0.2, stoff("#4a5260", schatten=0.7), linie=L)
    glanz(0.03, -0.01, 0.03, 0.055, 45, -0.3)


def alarmanlage():
    """Rundumlicht."""
    kiste((0, 0, -0.21), (0.46, 0.18, 0.13), stoff("#4c5664"), rund=0.03, linie=L)
    form([(-0.17, -0.15), (0.17, -0.15), *bogen(0, 0.0, 0.17, 0, 180, 12)], ROT, 0.12)
    belag([(-0.06, -0.1), (0.06, -0.1), *bogen(0, 0.02, 0.06, 0, 180, 8)], "#ffd0a0", y=-0.08)
    strahlen((20, 55, 90, 125, 160), 0.235, 0.32, 0.024, "#ffd23a", 0, 0.02, 0.05)


def magnet():
    with gruppe((0, 0, 0), (0, 0, 0)):
        aussen, innen = bogen(0, -0.03, 0.27, 180, 360, 16), bogen(0, -0.03, 0.115, 360, 180, 12)
        form([(-0.27, 0.1), *aussen, (0.27, 0.1), (0.115, 0.1), *innen, (-0.115, 0.1)], ROT, 0.12)
        for s in (-1, 1):
            kiste((s * 0.1925, 0, 0.17), (0.155, 0.12, 0.13), stoff("#e4ebf2"), rund=0.01, linie=L)
            strich([(s * 0.19, 0.27), (s * 0.19, 0.32)], 0.02, "#ffd23a", 0.0)
        strich([(0, 0.2), (0, 0.29)], 0.02, "#ffd23a")


# --- Relikte vom Marktstand ---------------------------------------------------------------------


def fussmatte():
    """Borstige Matte mit Pfote, schräg hingelegt."""
    with gruppe((0, 0, 0), (0, -10, 0)):
        for i in range(7):
            for s in (-1, 1):
                strich([(s * 0.27, -0.165 + 0.055 * i), (s * 0.335, -0.165 + 0.055 * i)], 0.018, "#f4d9a0", 0.0, L)
        kiste((0, 0, 0), (0.56, 0.08, 0.42), stoff("#b8743a", schatten=0.8), rund=0.02, linie=L)
        kiste((0, -0.04, 0), (0.46, 0.02, 0.32), flach("#e2a860"), rund=0.01, linie=0)
        pfote("#5a3218", 0, 0.0, 0.85, -0.07, 0)


def stoeckchen():
    """Ast mit Gabel und Blatt."""
    with gruppe((0, 0, 0), (0, -40, 0)):
        holz = stoff("#a8683a", schatten=0.76)
        rohr([(0.06, 0, 0), (0.15, -0.01, 0.1), (0.19, -0.01, 0.19)], [0.045, 0.036, 0.03], holz, linie=L, je=3)
        rohr([(-0.33, 0, 0.0), (-0.12, 0, 0.025), (0.1, 0, -0.01), (0.33, 0, 0.015)], [0.062, 0.056, 0.056, 0.048], holz, linie=L, je=4)
        kugel((-0.335, -0.02, 0.0), (0.03, 0.05, 0.052), stoff("#f0cf98"), linie=L)
        form([(-0.13, 0.05), (-0.2, 0.12), (-0.2, 0.22), (-0.1, 0.19), (-0.07, 0.1)], GRUEN, 0.04, y=-0.04)


def keksdose():
    """Bauchiges Glas mit Deckel, darin Knochenkekse."""
    kiste((0, 0, -0.07), (0.48, 0.18, 0.44), stoff("#bfe6f5", schatten=0.88), rund=0.08, linie=L)
    for x, z, d in ((-0.09, -0.16, 12), (0.1, -0.13, -18), (0.0, -0.02, 8)):
        with gruppe((x, -0.11, z), (0, d, 0)):
            kiste((0, 0, 0), (0.12, 0.03, 0.055), stoff("#d98f4e"), rund=0.012, linie=L * 0.7)
            for s in (-1, 1):
                for t in (-1, 1):
                    kugel((s * 0.065, 0, t * 0.028), (0.036, 0.02, 0.036), stoff("#d98f4e"), linie=L * 0.7)
    kiste((0, 0, 0.19), (0.42, 0.18, 0.1), stoff(ROT), rund=0.03, linie=L)
    kugel((0, 0, 0.275), 0.05, stoff(GOLD), linie=L)


def blumentopf():
    """Tontopf mit einer Blume."""
    rohr([(0, 0.03, -0.08), (0.01, 0.03, 0.12)], 0.028, stoff("#4a9a2c"), linie=L, je=1)
    for s in (-1, 1):
        form([(s * x, z) for x, z in ((0.0, 0.0), (0.09, 0.09), (0.21, 0.08), (0.13, -0.01))][::-s], GRUEN, 0.04, y=0.0)
    for i in range(6):
        w = TAU * i / 6
        kugel((0.105 * math.cos(w), 0, 0.2 + 0.105 * math.sin(w)), (0.068, 0.035, 0.068), stoff("#ffffff", schatten=0.86), linie=L)
    kugel((0, -0.04, 0.2), (0.066, 0.03, 0.066), stoff(GOLD), linie=L * 0.8)
    form([(-0.17, -0.07), (0.17, -0.07), (0.12, -0.32), (-0.12, -0.32)], "#d9683a", 0.14, rund=0.015)
    kiste((0, -0.02, -0.07), (0.42, 0.18, 0.095), stoff("#e8804e"), rund=0.02, linie=L)


def gartenzwerg():
    """Rote Zipfelmütze, weisser Bart, sonst kaum etwas."""
    kiste((0, 0.03, -0.24), (0.36, 0.12, 0.18), stoff(BLAU), rund=0.05, linie=L)
    kugel((0, 0, 0.0), (0.16, 0.09, 0.14), stoff("#f6c49a"), linie=L)
    form([(-0.19, 0.02), (-0.1, -0.02), (0.1, -0.02), (0.19, 0.02), (0.15, -0.16), (0.0, -0.31), (-0.15, -0.16)], "#fffaf0", 0.08, y=-0.07, rund=0.02, schatten=0.86)
    form([(-0.22, 0.05), (0.22, 0.05), (0.09, 0.24), (0.03, 0.39), (-0.08, 0.25)], ROT, 0.14, y=-0.05, rund=0.02)
    kugel((0, -0.15, -0.01), (0.052, 0.04, 0.046), stoff("#f0956a"), linie=L * 0.8)


def topfkratzer():
    """Knäuel aus krausen Stahlspänen."""
    stahl = stoff("#a9b6c4", schatten=0.72)
    for i in range(11):
        w = TAU * i / 11
        ring((0.2 * math.cos(w), 0.03, 0.17 * math.sin(w)), 0.075, 0.026, stahl, dreh=(90, 0, 0), linie=L)
    kugel((0, 0, 0), (0.2, 0.1, 0.17), stahl, linie=0)
    for x, z, r, von in ((-0.08, 0.05, 0.075, 20), (0.08, 0.06, 0.07, 160), (0.0, -0.07, 0.08, 270)):
        strich(bogen(x, z, r, von, von + 290, 14), 0.02, "#f4f8fc", -0.13, L * 0.8)


def taschenlampe():
    """Lampe mit Lichtkegel."""
    with gruppe((0, 0, 0), (0, -40, 0)):
        form([(0.1, 0.09), (0.38, 0.21), (0.38, -0.21), (0.1, -0.09)], "#fff0a0", 0.03, y=0.06, schatten=0.95)
        kiste((-0.19, 0, 0), (0.32, 0.13, 0.14), stoff("#3a4656", schatten=0.76), rund=0.03, linie=L)
        form([(-0.05, 0.07), (0.1, 0.135), (0.1, -0.135), (-0.05, -0.07)], ROT, 0.13, rund=0.015)
        kiste((-0.19, -0.075, 0.0), (0.1, 0.03, 0.055), flach(GOLD), rund=0.012, linie=L * 0.6)


def waescheklammer():
    """Holzklammer mit Feder an der Leine."""
    strich([(-0.33, 0.13), (0.0, 0.09), (0.33, 0.13)], 0.022, "#ffffff", 0.1, L, je=4)
    for s in (-1, 1):
        form([(s * x, z) for x, z in ((0.015, 0.16), (0.085, 0.3), (0.15, 0.3), (0.13, 0.05), (0.15, -0.3), (0.065, -0.3), (0.015, -0.06))][::-s], "#e8b468", 0.12, rund=0.015)
    kiste((0, -0.08, 0.05), (0.3, 0.03, 0.05), stoff("#9aa7b4"), rund=0.012, linie=L * 0.8)
    kiste((0, -0.08, -0.02), (0.28, 0.03, 0.04), stoff("#9aa7b4"), rund=0.012, linie=L * 0.8)


def fahrradklingel():
    """Blanke Glocke mit Hebel."""
    kiste((0, 0.02, -0.23), (0.2, 0.12, 0.1), stoff("#3a4656"), rund=0.03, linie=L)
    kiste((0.24, 0.0, -0.13), (0.2, 0.07, 0.07), stoff(ROT), rund=0.03, linie=L)
    form([(-0.25, -0.15), (0.25, -0.15), *bogen(0, -0.08, 0.25, 0, 180, 16)], "#cfd8e2", 0.14, rund=0.02, schatten=0.74)
    kugel((0, -0.03, 0.18), (0.05, 0.05, 0.036), stoff(GOLD), linie=L)
    glanz(-0.11, 0.05, 0.03, 0.075, -35, -0.14)
    for s in (-1, 1):
        strich(bogen(0, -0.02, 0.33, 60 if s > 0 else 120, 35 if s > 0 else 145, 6), 0.024, GOLD, 0.02)


# --- Leckerli -----------------------------------------------------------------------------------


def kauknochen():
    """Geflochtene Kaurolle: dicker Zopf mit stumpfen Enden."""
    with gruppe((0, 0, 0), (0, -35, 0)):
        klumpen([(-0.24 + 0.096 * i, 0, 0, (0.075, 0.08, 0.125)) for i in range(6)], stoff("#d98f4e", schatten=0.78), koernung=0.013, linie=L)
        for i in range(5):
            x = -0.17 + 0.096 * i
            strich([(x - 0.055, 0.088), (x + 0.025, 0), (x - 0.055, -0.088)], 0.017, "#7a3f1c", -0.1, 0)


def quietschente():
    gelb = stoff("#ffd42e", schatten=0.8)
    klumpen([(0.02, 0, -0.13, (0.25, 0.1, 0.13)), (0.22, 0, -0.03, (0.08, 0.07, 0.08)), (-0.09, 0, 0.1, (0.15, 0.1, 0.145))], gelb, koernung=0.013, linie=L)
    platte([(-0.21, 0.13), (-0.33, 0.08), (-0.32, 0.03), (-0.21, 0.03)], 0.08, stoff("#ff8a2e"), (0, -0.05, 0), linie=L, rund=0.015)
    kugel((-0.12, -0.12, 0.14), (0.028, 0.01, 0.036), flach("#2a1d1c"), linie=0)
    kugel((0.08, -0.1, -0.1), (0.11, 0.03, 0.07), stoff("#f4b81e"), dreh=(0, 14, 0), linie=L * 0.7)


def rinderohr():
    form([(-0.17, -0.28), (0.06, -0.27), (0.17, -0.13), (0.24, 0.06), (0.22, 0.2), (0.3, 0.3), (0.1, 0.27), (-0.1, 0.15), (-0.23, -0.06), (-0.12, -0.17)], "#8a5230", 0.1, rund=0.03)
    belag([(-0.05, -0.17), (0.03, -0.17), (0.1, -0.06), (0.15, 0.07), (0.13, 0.17), (0.0, 0.1), (-0.12, -0.04), (-0.05, -0.1)], "#f0a88a", y=-0.07)


def wurstzipfel():
    """Angeschnittene Wurst."""
    m = stoff("#c8443a", schatten=0.76, licht=0.3)
    rohr([(-0.2, 0, -0.14), (-0.05, 0, -0.1), (0.1, 0, 0.02), (0.16, 0, 0.14)], 0.12, m, linie=L)
    strich([(-0.3, -0.15), (-0.36, -0.19)], 0.03, "#e8b87a", 0.02)
    kugel((0.185, -0.05, 0.2), (0.135, 0.06, 0.09), stoff("#f4b0a0"), dreh=(0, 25, 0), linie=L)
    for x, z in ((0.13, 0.2), (0.2, 0.17), (0.22, 0.23)):
        kugel((x, -0.11, z), 0.018, flach("#fff4ec"), linie=0)


def knallerbse():
    """Papiersäckchen, das knallt."""
    with gruppe((-0.02, -0.08, -0.05), (0, -12, 0)):
        kugel((0, 0, -0.03), (0.16, 0.1, 0.16), stoff("#fffaf0", schatten=0.84), linie=L)
        platte([(-0.035, 0.1), (0.035, 0.1), (0.1, 0.27), (0.0, 0.23), (-0.1, 0.27)], 0.06, stoff("#fffaf0", schatten=0.84), linie=L, rund=0.01)
        strich([(-0.05, 0.11), (0.05, 0.11)], 0.018, ROT, -0.08, 0)
    form(stern_umriss(0.3, 0.2, 10), "#ff8a2e", 0.03, 0, -0.06, 0.08, spitz=True, rund=0)


def traubenzucker():
    """Täfelchen im blauen Papier."""
    with gruppe((0, 0, 0), (0, -24, 0)):
        for s in (-1, 1):
            platte([(s * 0.17, -0.04), (s * 0.31, -0.13), (s * 0.28, 0.0), (s * 0.31, 0.13), (s * 0.17, 0.04)], 0.04, stoff("#8fd0f6"), linie=L, rund=0.008)
        kiste((0, -0.02, 0), (0.36, 0.14, 0.3), stoff(BLAU), rund=0.04, linie=L)
        kiste((0, -0.09, 0), (0.2, 0.03, 0.16), flach("#ffffff"), rund=0.014, linie=0)


def drehwurm():
    """Wurm in der Spirale, mit verdrehten Augen."""
    p = [((0.05 + 0.18 * i / 36) * math.cos(TAU * 1.55 * i / 36 + 1.2), (0.05 + 0.18 * i / 36) * math.sin(TAU * 1.55 * i / 36 + 1.2) - 0.02) for i in range(37)]
    rohr([(x, 0, z) for x, z in p], [0.03 + 0.03 * min(1, i / 14) for i in range(37)], stoff("#f08aa8", schatten=0.8), linie=L, je=1)
    x, z = p[-1]
    kugel((x, -0.05, z), 0.09, stoff("#f08aa8", schatten=0.8), linie=L)
    for s in (-1, 1):
        kugel((x + s * 0.045, -0.13, z + 0.02), 0.036, flach("#ffffff"), linie=L * 0.4)
        kugel((x + s * 0.045 + 0.01, -0.17, z + 0.02 + s * 0.01), 0.014, flach("#2a1d1c"), linie=0)


def pfefferkeks():
    """Dunkler Keks mit Chili."""
    n = 14
    form([((0.27 + 0.018 * (i % 2)) * math.cos(TAU * i / (2 * n)), (0.27 + 0.018 * (i % 2)) * math.sin(TAU * i / (2 * n))) for i in range(2 * n)], "#a5602c", 0.1, rund=0)
    belag(kreis_umriss(0.215), "#c98040", y=-0.055)
    with gruppe((0.0, -0.1, -0.01), (0, 0, 0)):
        rohr([(-0.12, 0, -0.12), (0.03, 0, -0.09), (0.12, 0, 0.05), (0.11, 0, 0.12)], [0.012, 0.05, 0.06, 0.045], stoff(ROT, licht=0.3), linie=L * 0.8)
        strich([(0.11, 0.15), (0.06, 0.2)], 0.018, "#4a9a2c", -0.02)


def buerste():
    with gruppe((0, 0, 0), (0, -40, 0)):
        for i in range(6):
            strich([(-0.19 + 0.062 * i, -0.04), (-0.19 + 0.062 * i, -0.17)], 0.018, "#fff0d0", 0.02)
        polster((-0.04, 0, 0.02), (0.44, 0.16, 0.16), stoff("#3fb8a0"), ecken=0.5, linie=L)
        rohr([(0.15, 0, 0.03), (0.35, 0, 0.05)], [0.045, 0.055], stoff("#2f8f7c"), linie=L, je=1)


def klette():
    with gruppe((0, 0, 0)):
        rohr([(0.1, 0.04, -0.15), (0.2, 0.04, -0.31)], 0.026, stoff("#5a8a3c"), linie=L, je=1)
        stachelkugel(-0.02, 0.03, 0.29, "#8fae48", 0, 13, None)
        belag(stern_umriss(0.17, 0.1, 11), "#c88ae0", -0.02, 0.03, -0.05)


# --- Orte auf dem Weg ---------------------------------------------------------------------------


def zahnrad(farbe, kern, r=0.29):
    form(zahnrad_umriss(r), farbe, 0.1, schatten=0.72)
    kugel((0, -0.05, 0), (r * 0.5, 0.03, r * 0.5), flach("#22303c"), linie=0)
    kugel((0, -0.08, 0), (r * 0.34, 0.02, r * 0.34), flach(kern), linie=0)


def ort_kampf():
    zahnrad("#8fa3b4", "#7fe6ff")


def ort_hart():
    """Rotes Zahnrad mit Hörnern."""
    for s in (-1, 1):
        rohr([(s * 0.12, 0.02, 0.12), (s * 0.24, 0.02, 0.2), (s * 0.23, 0.02, 0.34)], [0.07, 0.05, 0.01], stoff("#fff0d0", schatten=0.8), linie=L, spitz=True)
    with gruppe((0, 0, -0.05)):
        zahnrad("#d8392f", "#ffd23a", 0.27)


def mond_umriss(r=0.28, n=20):
    a = [(r * math.cos(w), r * math.sin(w)) for w in [math.radians(60 + 250 * i / n) for i in range(n + 1)]]
    (x0, z0), (x1, z1) = a[-1], a[0]
    mx, mz, q = 0.42 * r, 0.27 * r, 0.0
    q = math.hypot(x0 - mx, z0 - mz)
    w0, w1 = math.atan2(z0 - mz, x0 - mx), math.atan2(z1 - mz, x1 - mx)
    if w0 < w1:
        w0 += TAU
    q1 = math.hypot(x1 - mx, z1 - mz)
    innen = []
    for i in range(1, n):
        t = i / n
        w = w0 + (w1 - w0) * t
        rr = q + (q1 - q) * t
        innen.append((mx + rr * math.cos(w), mz + rr * math.sin(w)))
    return a + innen


def zett(x, z, g, y=-0.1):
    strich([(x - g, z + g), (x + g, z + g), (x - g, z - g), (x + g, z - g)], g * 0.32, "#ffffff", y, L)


def ort_rast():
    """Mond und Schlaf."""
    form(mond_umriss(0.29), "#ffd95e", 0.08, -0.04, -0.02, rund=0.01)
    zett(0.1, 0.02, 0.075)
    zett(0.23, 0.22, 0.05)


def ort_stand():
    """Marktstand von vorne."""
    for s in (-1, 1):
        kiste((s * 0.22, 0.02, -0.08), (0.05, 0.06, 0.42), stoff("#8a6444"), rund=0.01, linie=L)
    kiste((0, 0, -0.2), (0.56, 0.1, 0.18), stoff("#c98a4a"), rund=0.02, linie=L)
    for x, f in ((-0.14, ROT), (0.0, GRUEN), (0.14, GOLD)):
        kugel((x, 0, -0.08), 0.065, stoff(f), linie=L * 0.8)
    n = 5
    for i in range(n):
        x = -0.31 + 0.62 * (i + 0.5) / n
        b = 0.62 / n / 2
        form([(-b * 0.82, 0.13), (b * 0.82, 0.13), (b, -0.03), (b * 0.6, -0.085), (-b * 0.6, -0.085), (-b, -0.03)], (ROT, "#fff4e0")[i % 2], 0.1, x, 0.18, -0.05, rund=0.008, schatten=0.85)


def ort_kiste():
    with gruppe((0, 0, -0.12), (0, 0, 0), 0.68):
        F.blechkiste(False)


def kiste_offen():
    """Leergeräumt: ohne den goldenen Schein, den volle Kisten in ronja-td haben."""
    schein, F.schein = F.schein, lambda *_: None
    with gruppe((0, 0, -0.12), (0, 0, 0), 0.68):
        F.blechkiste(True)
    F.schein = schein


def ort_spur():
    """Fragezeichen über einer Pfotenspur."""
    kugel((0, 0.05, 0), (0.3, 0.03, 0.3), stoff("#4a9a8a", schatten=0.8), linie=L)
    p = [*bogen(0, 0.09, 0.1, 170, -45, 9), (0.0, -0.02), (0.0, -0.07)]
    strich(p, 0.044, "#ffe27a", -0.06, L, je=1)
    pfote("#ffe27a", 0, -0.17, 0.42, -0.1, L)


# --- Absichten ----------------------------------------------------------------------------------


def absicht_schutz():
    u = schild_umriss(0.52, 0.6)
    form(u, "#2f78d0", schatten=0.8)
    belag([(x * 0.78, z * 0.78) for x, z in u], "#6ab4f8", y=-0.05)


def schutz():
    absicht_schutz()
    pfote("#ffffff", 0, 0.03, 0.72, -0.1, 0)


def staerken():
    for z in (-0.13, 0.09):
        form([(-0.25, -0.14), (0, 0.06), (0.25, -0.14), (0.25, 0.0), (0, 0.2), (-0.25, 0.0)], "#ff8a2e", 0.08, 0, z, -0.05 if z > 0 else 0.0)


def schwaechen():
    for z in (0.13, -0.09):
        form([(-0.25, 0.14), (0, -0.06), (0.25, 0.14), (0.25, 0.0), (0, -0.2), (-0.25, 0.0)], LILA, 0.08, 0, z, -0.05 if z < 0 else 0.0)


def mutter(x, z, g, farbe="#b87a4a", y=0.0):
    form([(0.17 * math.cos(TAU * i / 6), 0.17 * math.sin(TAU * i / 6)) for i in range(6)], farbe, 0.1, x, z, y, g=g)
    kugel((x, y - 0.06 * g, z), (0.078 * g, 0.02, 0.078 * g), flach("#2a1d1c"), linie=0)


def schraube():
    kiste((0, 0, 0.23), (0.27, 0.13, 0.11), stoff("#9aa7b4"), rund=0.03, linie=L)
    kiste((0, 0.01, -0.03), (0.12, 0.1, 0.44), stoff("#c3ccd6"), rund=0.02, linie=L)
    for i in range(4):
        strich([(-0.055, -0.19 + 0.09 * i), (0.055, -0.15 + 0.09 * i)], 0.015, "#5a6674", -0.07, 0)


def schrott():
    """Schraube und Mutter."""
    with gruppe((0.02, 0, 0.02), (0, 40, 0)):
        schraube()
    mutter(-0.16, 0.16, 0.8, y=-0.08)


def laden():
    blitz(0, 0, 1.75, 0, "#ffd42e")


def pause():
    for s in (-1, 1):
        kiste((s * 0.12, 0, 0), (0.15, 0.1, 0.5), stoff("#a8b8c8"), rund=0.04, linie=L)


# --- Anzeige, Kartenarten, Seltenheiten ---------------------------------------------------------


def herz():
    form(herz_umriss(0.62), "#ee3f52", 0.1, rund=0, spitz=True)
    glanz(-0.14, 0.11, 0.035, 0.065, 45, -0.08)


def schwung():
    """Wirbel."""
    n = 44
    p = [((0.02 + 0.24 * i / n) * math.cos(-TAU * 1.75 * i / n + 0.4), (0.02 + 0.24 * i / n) * math.sin(-TAU * 1.75 * i / n + 0.4)) for i in range(n + 1)]
    rohr([(x, 0, z) for x, z in p], [0.03 + 0.024 * i / n for i in range(n + 1)], stoff("#ff9a2e", schatten=0.85), linie=L, je=1)


def deck():
    for i in range(3):
        karte(0.07 - 0.065 * i, 0.06 - 0.05 * i, 0, y=-0.05 * i, rand="#d9774c")
    pfote("#fff4dc", -0.06, -0.035, 0.62, -0.15, 0)


def ablage():
    """Karten, kreuz und quer."""
    karte(0.07, 0.02, 24, "#d8cbb4", 0.05, 0.95, "#9a8f84")
    karte(-0.05, -0.01, -14, "#e8dcc4", 0, 0.95, "#857b74")


def nachziehen():
    karte(-0.07, -0.02, -8)
    pfeil(0.13, 0.04, 1.2, GRUEN)


def verbraucht():
    """Karte, die in Flammen aufgeht."""
    karte(0, -0.02, 0, "#e8dcc4", 0.03, 1.0, "#857b74")
    fl = [(0.0, 0.26), (0.05, 0.14), (0.1, 0.18), (0.17, 0.0), (0.15, -0.13), (0.07, -0.2), (-0.07, -0.2), (-0.15, -0.13), (-0.17, 0.02), (-0.09, 0.1), (-0.06, 0.05)]
    form(fl, "#ff7a2e", 0.05, 0, -0.06, -0.08, g=1.15, rund=0)
    belag([(x * 0.55, z * 0.55 - 0.05) for x, z in fl], "#ffe27a", 0, -0.06, -0.13, 1.15)


def menue():
    for z in (-0.17, 0, 0.17):
        kiste((0, 0, z), (0.52, 0.08, 0.1), stoff("#fff0d0", schatten=0.85), rund=0.035, linie=L)


def selten_klein():
    kugel((0, 0, 0), (0.2, 0.06, 0.2), stoff("#b8c0c8"), linie=L)
    glanz(-0.06, 0.07, 0.025, 0.05, 45, -0.08)


def selten_mittel():
    form([(0, 0.3), (0.23, 0), (0, -0.3), (-0.23, 0)], "#3fa8f0", rund=0.02)
    belag([(0, 0.19), (0.0, -0.19), (-0.145, 0)], "#a4dcff", y=-0.05)


def art_angriff():
    """Krallenspur."""
    for i in (-1, 0, 1):
        with gruppe((i * 0.175, 0, -i * 0.02), (0, 24, 0)):
            platte([(0, -0.3), (0.05, -0.08), (0.055, 0.12), (0.03, 0.29), (-0.03, 0.12), (-0.035, -0.08)], 0.05, stoff("#ff5a3c", schatten=0.85), linie=L, spitz=True)


def art_trick():
    pfote("#4fb0f0", 0, 0.0, 1.25)


def art_talent():
    """Rosette."""
    for s in (-1, 1):
        form([(-0.06, 0), (0.06, 0), (0.07, -0.26), (0, -0.2), (-0.07, -0.26)], "#7a3fc0", 0.04, s * 0.09, -0.06, 0.05, dreh=-s * 14)
    form(stern_umriss(0.24, 0.2, 12), "#a866e8", 0.08, 0, 0.07, rund=0)
    kugel((0, -0.05, 0.07), (0.145, 0.03, 0.145), flach("#fff0c8"), linie=0)
    belag(stern_umriss(0.11, 0.055), "#a866e8", 0, 0.065, -0.09)


def art_schrott():
    mutter(0, 0, 1.7)


def art_fluch():
    """Verfilztes Fell: ein Knäuel, aus dem lose Strähnen stehen."""
    for w, l in ((100, 0.32), (62, 0.29), (20, 0.33), (-28, 0.29), (-75, 0.33), (-118, 0.29), (-160, 0.33), (145, 0.29)):
        c, d = math.cos(math.radians(w)), math.sin(math.radians(w))
        form([(0.17 * c + 0.075 * d, 0.17 * d - 0.075 * c), (l * c - 0.05 * d, l * d + 0.05 * c), (0.17 * c - 0.075 * d, 0.17 * d + 0.075 * c)], "#8a5cc4", 0.05, rund=0, spitz=True)
    kugel((0, -0.03, 0), (0.225, 0.08, 0.215), stoff("#7646b4", schatten=0.8), linie=L * 0.6)
    for p in ([(-0.17, 0.04), (-0.03, 0.14), (0.14, 0.08)], [(-0.16, -0.07), (0.0, 0.04), (0.17, -0.01)], [(-0.07, -0.16), (0.03, -0.07), (0.13, -0.12)]):
        strich(p, 0.026, "#d3b0fa", -0.13, 0, je=4)


def flocke():
    S.gefroren()


SYMBOLE = {
    # Zustände
    "zustand_biss": F.biss, "zustand_flink": flink, "zustand_matt": matt, "zustand_markiert": S.markiert, "zustand_zerzaust": zerzaust,
    "zustand_struppig": struppig, "zustand_erholung": erholung, "zustand_decke": S.decke, "zustand_blech": S.gepanzert,
    "zustand_vorrat": vorrat, "zustand_taeuschung": taeuschung, "zustand_doppelt": doppelt,
    "zustand_leitwoelfin": leitwoelfin, "zustand_dauerdreher": S.pirouette, "zustand_nichtZuBremsen": nicht_zu_bremsen,
    "zustand_zugluft": zugluft, "zustand_kuschelkoenigin": kuschelkoenigin,
    "zustand_tarnung": S.getarnt, "zustand_ausweichen": ausweichen, "zustand_eisfach": F.ivy_tiefkuehler, "zustand_druck": druck,
    "zustand_blechpanzer": blechpanzer, "zustand_bund": bund, "zustand_schnell": F.flinkheit,
    # Relikte
    "relikt_kuscheldecke": S.ast_decke, "relikt_tennisball": tennisball, "relikt_trinknapf": trinknapf, "relikt_quietschball": F.hera_quietschball,
    "relikt_halsband": halsband, "relikt_zeckenzange": zeckenzange, "relikt_knochenbeutel": S.ast_vorrat, "relikt_klettenkranz": klettenkranz,
    "relikt_futtersack": futtersack, "relikt_thermosflasche": thermosflasche, "relikt_waermflasche": waermflasche, "relikt_hundepfeife": hundepfeife,
    "relikt_kauseil": kauseil, "relikt_discokugel": F.ronja_tanz, "relikt_trillerpfeife": F.ava_ton, "relikt_brummkreisel": brummkreisel,
    "relikt_flickendecke": F.ronja_decke, "relikt_kirschkernkissen": kirschkernkissen, "relikt_naehkorb": naehkorb, "relikt_megafon": F.ronja_leitruf,
    "relikt_rudelfoto": rudelfoto, "relikt_adressbuch": adressbuch, "relikt_windrad": windrad, "relikt_daunenjacke": daunenjacke,
    "relikt_napfgold": napfgold, "relikt_notfallkeks": notfallkeks, "relikt_werkzeugkasten": werkzeugkasten, "relikt_batterie": batterie,
    "relikt_kette": kette, "relikt_alarmanlage": alarmanlage, "relikt_magnet": magnet,
    # Relikte vom Marktstand
    "relikt_fussmatte": fussmatte, "relikt_stoeckchen": stoeckchen, "relikt_keksdose": keksdose, "relikt_blumentopf": blumentopf,
    "relikt_gartenzwerg": gartenzwerg, "relikt_topfkratzer": topfkratzer, "relikt_taschenlampe": taschenlampe,
    "relikt_waescheklammer": waescheklammer, "relikt_fahrradklingel": fahrradklingel,
    # Leckerli
    "leckerli_kauknochen": kauknochen, "leckerli_quietschente": quietschente, "leckerli_rinderohr": rinderohr, "leckerli_wurstzipfel": wurstzipfel,
    "leckerli_knallerbse": knallerbse, "leckerli_traubenzucker": traubenzucker, "leckerli_drehwurm": drehwurm, "leckerli_pfefferkeks": pfefferkeks,
    "leckerli_buerste": buerste, "leckerli_klette": klette,
    # Weg
    "ort_kampf": ort_kampf, "ort_hart": ort_hart, "ort_rast": ort_rast, "ort_stand": ort_stand, "ort_kiste": ort_kiste, "ort_spur": ort_spur,
    "ort_boss": F.bosskenner, "kiste_offen": kiste_offen,
    # Absichten
    "absicht_angriff": S.wucht, "absicht_schutz": absicht_schutz, "absicht_staerken": staerken, "absicht_schwaechen": schwaechen,
    "absicht_schrott": schrott, "absicht_ruf": S.schall, "absicht_laden": laden, "absicht_pause": pause,
    # Anzeige
    "kraft": herz, "schutz": schutz, "puste": puste, "schwung": schwung, "knochen": S.knochen_symbol, "deck": deck, "ablage": ablage,
    "nachziehen": nachziehen, "verbraucht": verbraucht, "menue": menue, "stern": S.stern, "krone": S.krone,
    "selten_klein": selten_klein, "selten_mittel": selten_mittel, "selten_selten": S.stern,
    # Kartenarten
    "art_angriff": art_angriff, "art_trick": art_trick, "art_talent": art_talent, "art_schrott": art_schrott, "art_fluch": art_fluch,
    # Zusatzzeichen auf Kartenbildern
    "pirouette": S.pirouette, "wucht": S.wucht, "rudelruf": S.rudelruf, "schall": S.schall, "rudel": S.ast_rudel, "stampfer": F.gaius_pfoten,
    "mauer": F.gaius_kreuz, "handschuh": F.gaius_rempler, "baelle": F.hera_doppelwurf, "nase": F.tschiggi_spuernase, "schaufel": F.tschiggi_schaufel,
    "gewitter": F.yuki_gewitter, "seife": F.yuki_seife, "flocke": flocke, "betaeubt": S.betaeubt, "zahn": zahn,
}
# Erst hier: Das Modul nimmt sich seine Teile von oben
import deck_symbole_hunde  # noqa: E402

SYMBOLE |= deck_symbole_hunde.SYMBOLE
KIPPEN = {"relikt_werkzeugkasten": 24, "ort_kiste": 24, "kiste_offen": 24}  # räumlich gebaut, von schräg oben gesehen
FELD, FEIN = 300, 2


def rendern(name, ordner, seite=128, rand=4):
    """Rendert auf einem grösseren Feld und passt das Motiv ins Bild ein."""
    from formen import szene
    from PIL import Image

    szene(48)
    kipp = KIPPEN.get(name)
    with gruppe((0, 0, 0), (0, 0, -24 if kipp else 0)):
        SYMBOLE[name]()
    stil.kamera((FELD, FELD), neigung=kipp or 0, standlinie=FELD // 2)
    pfad = ordner / f"{name}.png"
    stil.rendern(str(pfad), (FELD * FEIN, FELD * FEIN))
    im = Image.open(pfad).convert("RGBA")
    kasten = im.getchannel("A").getbbox()
    if min(kasten[:2]) < 2 or max(kasten[2:]) > FELD * FEIN - 2:
        print(f"{name}: stösst an den Bildrand {kasten}")
    im = im.crop(kasten)
    g = min((seite - 2 * rand) / max(im.size), 1.25 / FEIN)
    im = im.resize((max(1, round(im.width * g)), max(1, round(im.height * g))), Image.LANCZOS)
    aus = Image.new("RGBA", (seite, seite))
    aus.paste(im, ((seite - im.width) // 2, (seite - im.height) // 2))
    return aus
