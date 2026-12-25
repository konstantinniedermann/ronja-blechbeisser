"""Zwei Maschinen nur für das Kartenspiel, gebaut aus den Teilen von maschinen.py: Laufband und Presse."""
import math

from formen import TAU, gruppe, platte, rohr, stoff, zylinder
from maschinen import (
    EISEN, GUMMI, KALT, KERN, KONTUR, RUSS, STAHL, TIEF, blech, flackern, glimm, kabel, kiste, nieten, ring, rumpf, schlitz, spinnenbein,
    stampfbein, teil,
)


def winkel(x, z, b, h, dick, y, farbe):
    """Pfeilwinkel nach unten in der Bildebene."""
    platte([(-b, h), (0, 0), (b, h), (b, h + dick), (0, dick), (-b, h + dick)][::-1], 0.008, farbe, (x, y, z), linie=0, spitz=True)


def laufband(t):
    """Das Band hängt als Zunge nach vorne, hinten steht die Anzeige auf zwei Holmen, die Griffe greifen wie Arme."""
    w = math.sin(TAU * t)
    for i, (sx, y) in enumerate(((-1, -0.2), (1, 0.2), (1, -0.2), (-1, 0.2))):
        spinnenbein((sx * 0.2, y, 0.15), (sx * 0.31, y * 1.35, 0), t + (0 if i < 2 else 0.5), 0.1, 0.05, 0.05, 0.02)
    with rumpf(0.13, (0, 2 * w, 0), 0.008 * math.cos(2 * TAU * t), kipp=(6, -14)):
        with gruppe((0, 0, 0.02), (9, 0, 0)):
            kiste((0, 0, 0), (0.34, 0.84, 0.07), blech(RUSS, 0.1), rund=0.03, linie=KONTUR)
            # Rippen des Bands wandern nach vorne, dazwischen glimmen Pfeile
            for i in range(9):
                y = -0.39 + 0.78 * ((i + 1 - t * 2) % 9) / 9
                kiste((0, y, 0.037), (0.31, 0.018, 0.012), blech(EISEN, 0.2), rund=0.003, linie=0)
            for i in range(3):
                with gruppe((0, -0.3 + 0.21 * i, 0.046), (-90, 0, 0)):
                    winkel(0, 0, 0.09, 0.06, 0.045, 0, glimm((KERN, KALT, KALT)[i], flackern(t, i * 1.4, 0.4)))
            for s in (-1, 1):
                kiste((s * 0.195, 0.0, 0.01), (0.06, 0.8, 0.1), blech("#b9553a", 0.4, 4), rund=0.015, linie=KONTUR)
                nieten([(s * 0.195, -0.34 + 0.17 * i, 0.062) for i in range(5)], 0.01)
            # Vordere Walze mit Zähnen
            with teil((0, -0.42, 0.0), boden=0.05):
                zylinder((-0.2, 0, 0), 0.055, 0.4, blech(STAHL, 0.35), dreh=(0, 90, 0), linie=KONTUR)
                for i in range(6):
                    platte([(-0.024, 0), (0.024, 0), (0, -0.075)], 0.018, blech("#c9d2da", 0.2), (-0.15 + i * 0.06, -0.045, -0.015), linie=KONTUR * 0.8, spitz=True)
        for s in (-1, 1):
            rohr([(s * 0.2, 0.3, 0.05), (s * 0.2, 0.33, 0.32), (s * 0.19, 0.3, 0.56)], 0.03, blech(EISEN, 0.4), linie=KONTUR, je=3)
            zug = 0.03 * math.sin(TAU * t + (0 if s > 0 else math.pi))
            with teil((s * 0.215, 0.29, 0.45), boden=0.04):
                rohr([(0, 0, 0), (s * 0.06, -0.14, 0.04), (s * 0.07, -0.3, 0.0 + zug), (s * 0.05, -0.36, -0.08 + zug)], 0.024, blech(GUMMI, 0), linie=KONTUR, je=5)
                kiste((s * 0.05, -0.365, -0.1 + zug), (0.05, 0.05, 0.05), blech(STAHL, 0.3), rund=0.01, linie=KONTUR * 0.8)
        with teil((0, 0.28, 0.6), (-16, 0, 2 * w), boden=0.05):
            kiste((0, 0, 0), (0.54, 0.09, 0.25), blech("#b9553a", 0.42, 4), rund=0.03, linie=KONTUR)
            kiste((0, -0.045, 0.02), (0.44, 0.02, 0.15), blech(RUSS, 0.1), rund=0.012, linie=0.006)
            for i in range(3):
                with gruppe((-0.13 + 0.13 * i, -0.06, 0.02), (0, 90, 0)):
                    winkel(0, -0.03, 0.05, 0.035, 0.032, 0, glimm((KALT, KALT, KERN)[i], flackern(t, i, 0.3)))
            for i in range(4):
                kiste((-0.15 + i * 0.1, -0.05, -0.09), (0.05, 0.016, 0.02), glimm(TIEF if i % 2 else KALT, 0.9), rund=0.004, linie=0.005)
            kabel([(0.2, 0.05, -0.05), (0.27, 0.1, -0.15), (0.2, 0.08, -0.3)], 0.014)


def presse(t):
    """Tor aus zwei schweren Säulen, im Joch hängt der Stempel. Bei t = 0 steht er oben, bei 0.5 kommt er herunter."""
    w = math.sin(TAU * t)
    tief = 0.13 * (0.5 - 0.5 * math.cos(TAU * t))
    for i, (sx, sy) in enumerate(((-1, -1), (1, 1), (1, -1), (-1, 1))):
        stampfbein(sx * 0.27, sy * 0.1, 0.12, t + (0 if i < 2 else 0.5), 0.05, 0.02, 0.16, 0.17, 0.05)
    lack, gelb = blech("#4f6d58", 0.4, 3.6), "#d9a92e"
    with rumpf(0.1, (0, 1.2 * w, 0), 0, kipp=(7, 12)):
        kiste((0, 0, 0), (0.74, 0.4, 0.12), blech(EISEN, 0.4), rund=0.02, unten=True, linie=KONTUR)
        kiste((0, -0.01, 0.12), (0.36, 0.32, 0.03), blech(STAHL, 0.3), rund=0.008, unten=True, linie=KONTUR * 0.8)
        kiste((0, -0.01, 0.148), (0.3, 0.26, 0.01), glimm(TIEF, flackern(t, 0)), rund=0.003, linie=0)
        kiste((0, -0.01, 0.152), (0.2, 0.16, 0.01), glimm(KALT, flackern(t, 0)), rund=0.003, linie=0)
        for s in (-1, 1):
            kiste((s * 0.28, 0, 0.12), (0.14, 0.32, 0.56), lack, rund=0.018, unten=True, linie=KONTUR)
            schlitz((s * 0.28, -0.168, 0.4), 0.035, 0.3, flackern(t, s))
            nieten([(s * 0.28 + a * 0.05, -0.165, z) for a in (-1, 1) for z in (0.17, 0.63)], 0.012)
        kiste((0, 0, 0.66), (0.78, 0.4, 0.2), lack, rund=0.03, unten=True, linie=KONTUR)
        # Warnstreifen am Joch
        kiste((0, -0.2, 0.7), (0.72, 0.02, 0.07), stoff(gelb), rund=0.004, linie=0.007)
        for i in range(8):
            x = -0.33 + i * 0.09
            platte([(x - 0.02, -0.034), (x + 0.02, -0.034), (x + 0.05, 0.034), (x + 0.01, 0.034)], 0.006, stoff(RUSS, matt=True), (0, -0.213, 0.7), linie=0)
        for s in (-1, 1):
            schlitz((s * 0.14, -0.205, 0.795), 0.15, 0.035, 1.0, (0, -s * 13, 0))
        with teil((0, 0, 0.86), boden=0.05):
            zylinder((0, 0, 0), 0.13, 0.14, blech(STAHL, 0.4), rund=0.02, linie=KONTUR)
            ring((0, 0, 0.09), 0.132, 0.013, blech(EISEN, 0.3), linie=0.007)
            zylinder((0, 0, 0.13), 0.07, 0.05, blech(EISEN, 0.4), linie=KONTUR)
        for s in (-1, 1):
            with teil((s * 0.12, 0.02, 0.93), boden=0.04):
                kabel([(0, 0, 0), (s * 0.12, -0.03, 0.1), (s * 0.27, 0, 0.04), (s * 0.29, 0, -0.1)], 0.02)
        # Stempel
        with teil((0, -0.02, 0.62 - tief), wucht=0.6, boden=0.06):
            zylinder((0, 0, 0), 0.06, 0.12 + tief, blech("#c9d2da", 0.1), linie=KONTUR)
            kiste((0, 0, -0.04), (0.36, 0.33, 0.11), blech(STAHL, 0.35), rund=0.014, linie=KONTUR)
            for i in range(5):
                platte([(-0.034, 0), (0.034, 0), (0, -0.07)], 0.05, blech("#c9d2da", 0.25), (-0.14 + i * 0.07, -0.13, -0.092), linie=KONTUR * 0.8, spitz=True)


BAU = {"laufband": (laufband, 0.78), "presse": (presse, 0.78)}
