"""Die fünf Bosse, gebaut aus den Teilen von maschinen.py. Rund 100 bis 135 Weltpixel über dem Standpunkt.

grafik/blender.sh grafik/bosse.py [schnitter haecksler pumpe kehrmaschine werk] [--probe] [--packen]
Das Werk hat drei Phasen mit denselben Bildnamen: `phasen` im Manifest nennt je Phase den Atlas, `atlas` den der ersten
Phase und den vom k.o. (aus Phase 3).
"""
import math
import sys
from functools import partial

from PIL import Image

import formen
import maschinen as M
from formen import ARBEIT, TAU, gruppe, kugel, platte, ring, rohr, stoff, zylinder
from maschinen import (
    BLICKE, EISEN, KALT, KERN, KO, RUSS, STAHL, TIEF, blech, bullauge, flackern, flamme, glimm, kabel, kette, kiste, nieten,
    rad, rumpf, schlitz, spinnenbein, teil,
)
from packen import teil_schreiben

L = 0.014
LEINWAND, UNTEN = 900, 260


def sichel(laenge, breite, farbe="#c4ced6"):
    """Sensenblatt, Wurzel im Ursprung, Schneide nach unten, Spitze nach +x."""
    n = 12
    ruecken = [(laenge * i / n, 0.32 * laenge * math.sin(math.pi * 0.62 * i / n)) for i in range(n + 1)]
    schneide = [(x, z - breite * (1 - (i / n) ** 1.5)) for i, (x, z) in enumerate(ruecken)][:-1]
    platte(ruecken + schneide[::-1], 0.022, blech(farbe, 0.32, 4), linie=L, spitz=True)


def schnitter(t):
    """Rasentraktor ohne Fahrer: zwei Sensen an Auslegern, dahinter kreisende Messer, Kühlergrill glimmt."""
    w = math.sin(TAU * t)
    for s in (-1, 1):
        rad((s * 0.32, 0.32, 0.27), 0.27, 0.19, t, stollen=12, speichen=6, schritte=1, wucht=0.8)
        rad((s * 0.27, -0.36, 0.16), 0.16, 0.12, t, stollen=8, speichen=4, schritte=1, wucht=0.8)
    # Mähwerk zwischen den Achsen
    with teil((0, -0.02, 0.1), wucht=0.5, boden=0.05):
        zylinder((0, 0, 0), 0.36, 0.07, blech("#4a4f45", 0.5), rund=0.02, linie=L)
        with gruppe((0, 0, 0.01), (0, 0, 90 * t)):
            for i in range(4):
                with gruppe((0, 0, 0), (90, 0, 90 * i)):
                    platte([(0.3, -0.03), (0.46, -0.02), (0.54, 0.04), (0.42, 0.045), (0.3, 0.04)], 0.02, blech("#cfd8de", 0.3), linie=0.01, spitz=True)
    with rumpf(0.24, (1.5 * math.sin(2 * TAU * t), 1.2 * w, 0), 0.008 * math.sin(2 * TAU * t), kipp=(8, 14), rest=0.14):
        kiste((0, 0.02, 0), (0.32, 1.0, 0.12), blech(RUSS, 0.3), rund=0.02, unten=True, linie=L)
        # Haube
        with teil((0, -0.26, 0.11), (4, 0, 0), wucht=0.7, boden=0.05):
            kiste((0, 0, 0), (0.38, 0.52, 0.28), blech("#7c2b28", 0.4, 3.4), rund=0.045, unten=True, linie=L)
            kiste((0, 0.0, 0.265), (0.16, 0.44, 0.045), blech("#5c1f20", 0.4), rund=0.015, unten=True, linie=L * 0.8)
            for s in (-1, 1):
                for i in range(4):
                    kiste((s * 0.187, 0.13 - i * 0.075, 0.15), (0.02, 0.04, 0.13), glimm(TIEF if i % 2 else KALT, flackern(t, i)), rund=0.004, linie=0.007)
        kiste((0, -0.535, 0.25), (0.34, 0.04, 0.25), blech(EISEN, 0.35), rund=0.02, linie=L)
        for i in range(5):
            kiste((-0.116 + i * 0.058, -0.56, 0.24), (0.034, 0.015, 0.18), glimm(KALT, flackern(t, i * 0.4, 0.2)), rund=0.004, linie=0)
            kiste((-0.116 + i * 0.058, -0.566, 0.24), (0.014, 0.012, 0.13), glimm(KERN, flackern(t, i * 0.4, 0.2)), rund=0.003, linie=0)
        for s in (-1, 1):
            bullauge((s * 0.165, -0.55, 0.4), 0.048, 1.0)
        kiste((0, -0.58, 0.08), (0.5, 0.06, 0.08), blech(STAHL, 0.5), rund=0.015, linie=L)
        with teil((0.11, -0.16, 0.4), wucht=0.9, boden=0.05):
            rohr([(0, 0, 0), (0, 0, 0.2), (0, 0.02, 0.32), (0.01, 0.08, 0.37)], 0.034, blech(EISEN, 0.55), linie=L)
        # Leerer Sitz, Lenkrad dreht sich von selbst
        with teil((0, 0.3, 0.13), boden=0.06):
            kiste((0, 0, 0), (0.3, 0.27, 0.12), blech("#39343a", 0.1), rund=0.04, unten=True, linie=L)
            with gruppe((0, 0.13, 0.08), (-10, 0, 0)):
                platte([(-0.15, 0), (0.15, 0), (0.16, 0.24), (0.1, 0.32), (0.02, 0.25), (-0.06, 0.34), (-0.15, 0.28)], 0.07, blech("#39343a", 0.15), linie=L, rund=0.012)
        with teil((0, 0.07, 0.36), (30, 0, 25 * w), boden=0.03):
            rohr([(0, 0, -0.2), (0, 0, 0)], 0.018, blech(EISEN, 0.3), je=1, n=8, linie=0.009)
            ring((0, 0, 0), 0.1, 0.016, blech(RUSS, 0.1), linie=0.009)
            for k in range(3):
                a = TAU * k / 3
                rohr([(0, 0, 0), (0.1 * math.cos(a), 0.1 * math.sin(a), 0)], 0.011, blech(STAHL, 0.2), je=1, n=6, linie=0.005)
        # Ausleger mit Sensen
        for s in (-1, 1):
            hieb = 16 * math.sin(TAU * t + (0 if s > 0 else math.pi))
            with teil((s * 0.19, -0.38, 0.26), (0, 0, s * hieb), wucht=1.1, boden=0.04):
                rohr([(0, 0, 0), (s * 0.2, -0.04, 0.27), (s * 0.31, -0.16, 0.33)], [0.036, 0.03, 0.026], blech(EISEN, 0.45), je=1, n=10, linie=L)
                kugel((s * 0.2, -0.04, 0.27), 0.046, blech(STAHL, 0.3), linie=0.01, fein=0.6)
                with gruppe((s * 0.31, -0.16, 0.33), (0, 24, -90 - s * 12)):
                    sichel(0.52, 0.12)


def haecksler(t):
    """Auf Raupen: vorne ein Trichter voller Zähne mit gegenläufigen Walzen, oben der gebogene Auswurf."""
    w = math.sin(TAU * 2 * t)
    for s in (-1, 1):
        kette(s * 0.32, 0.98, 0.27, 0.18, t, 18)
    gelb = "#9c7c34"
    with rumpf(0.2, (0.8 * w, 1.0 * math.sin(TAU * t), 0), 0.007 * w, kipp=(5, 12), rest=0.14):
        kiste((0, 0.05, 0), (0.46, 0.9, 0.16), blech(RUSS, 0.3), rund=0.02, unten=True, linie=L)
        # Motorblock hinten, Trommelgehäuse in der Mitte
        kiste((0, 0.32, 0.14), (0.5, 0.36, 0.34), blech(gelb, 0.45, 3.2), rund=0.03, unten=True, linie=L)
        for i in range(4):
            for s in (-1, 1):
                kiste((s * 0.252, 0.21 + i * 0.07, 0.32), (0.014, 0.035, 0.2), glimm(TIEF if i % 2 else KALT, flackern(t, i)), rund=0.003, linie=0.007)
        with gruppe((-0.21, 0.0, 0.36), (0, 90, 0)):
            zylinder((0, 0, 0), 0.25, 0.42, blech("#83692e", 0.5, 3.2), rund=0.02, linie=L)
        for s in (-1, 1):
            with teil((s * 0.23, 0.0, 0.36), (0, 90, 0), wucht=0.9, boden=0.04):
                zylinder((0, 0, -0.03), 0.17, 0.06, blech(EISEN, 0.4), linie=L)
                with gruppe((0, 0, 0), (0, 0, 72 * t)):
                    for i in range(5):
                        a = TAU * i / 5
                        rohr([(0, 0, s * 0.036), (0.14 * math.cos(a), 0.14 * math.sin(a), s * 0.036)], 0.017, blech(STAHL, 0.3), je=1, n=6, linie=0.007)
        # Trichter: vier Bleche mit Zahnreihe
        with gruppe((0, -0.22, 0.38), (8, 0, 0)):
            kiste((0, 0.02, 0), (0.4, 0.06, 0.4), stoff("#0b0e14", matt=True), rund=0.01, linie=L)
            kiste((0, -0.02, 0), (0.33, 0.02, 0.33), glimm(TIEF, flackern(t, 0)), rund=0.02, linie=0)
            kugel((0, -0.03, 0), (0.12, 0.012, 0.1), glimm(KERN, flackern(t, 1)), linie=0, fein=0.6)
            for s in (-1, 1):
                with gruppe((-0.19, -0.075, s * 0.105), (0, 90, 0)):
                    zylinder((0, 0, 0), 0.055, 0.38, blech(EISEN, 0.3), linie=0.009)
                    with gruppe((0, 0, 0), (0, 0, -s * 60 * t)):
                        for i in range(6):
                            for z in (0.05, 0.13, 0.21, 0.29):
                                a = TAU * (i + (0.5 if z in (0.13, 0.29) else 0)) / 6
                                kugel((0.066 * math.cos(a), 0.066 * math.sin(a), z + 0.02), (0.026, 0.026, 0.02), blech("#7f8890", 0.35), linie=0.007, fein=0.3)
            for k in range(4):
                with gruppe((0, 0, 0), (0, 90 * k, 0)), teil((0, -0.04, 0.19), (48 + 3 * w, 0, 0), wucht=0.9, boden=0.05):
                    platte([(-0.2, 0), (0.2, 0), (0.36, 0.3), (-0.36, 0.3)], 0.028, blech(gelb, 0.45, 3.4), linie=L)
                    for i in range(6):
                        x = -0.29 + i * 0.116
                        platte([(-0.045, 0), (0.045, 0), (0.0, 0.12)], 0.022, blech("#cbd4da", 0.35), (x, 0, 0.29), linie=0.011, spitz=True)
                    if k == 0:
                        for i in range(4):
                            platte([(-0.06, 0.07), (-0.015, 0.07), (0.06, 0.24), (0.015, 0.24)], 0.004, stoff(RUSS, matt=True), (-0.17 + i * 0.115, 0.017, 0), linie=0)
        # Auswurf
        with teil((0, 0.3, 0.46), (0, 0, 8 * math.sin(TAU * t)), wucht=1.0, boden=0.1, liegt=(0, -85, 40)):
            zylinder((0, 0, 0), 0.13, 0.06, blech(EISEN, 0.4), linie=L)
            rohr([(0, 0, 0.03), (0, 0.02, 0.3), (0, 0.0, 0.52), (0, -0.14, 0.68), (0, -0.33, 0.68)], [0.1, 0.095, 0.095, 0.1, 0.11], blech(gelb, 0.5, 3.2), linie=L, n=20)
            with gruppe((0, -0.35, 0.675), (82, 0, 0)):
                zylinder((0, 0, 0), 0.125, 0.07, blech(EISEN, 0.4), linie=L)
                zylinder((0, 0, 0.066), 0.095, 0.008, glimm(KALT, flackern(t, 2)), rund=0.001, linie=0)
            with gruppe((0, -0.39, 0.77), (25, 0, 0)):
                kiste((0, -0.06, 0), (0.24, 0.2, 0.025), blech(gelb, 0.5), rund=0.006, linie=L)
            for z in (0.14, 0.34):
                ring((0, 0.012, z), 0.102, 0.014, blech(EISEN, 0.4), linie=0.008)


def pumpe(t):
    """Mühlenpumpe auf vier Rohrbeinen: Druckglocke, zwei Kolben im Wechsel, oben schlägt der Balken, vorne ein Saugrüssel."""
    w = math.sin(TAU * t)
    kupfer, gruen = "#8f5b3f", "#4d7568"
    for i, (sx, sy) in enumerate(((-1, -1), (1, 1), (1, -1), (-1, 1))):
        spinnenbein((sx * 0.27, sy * 0.2, 0.3), (sx * 0.5, sy * 0.36, 0.02), t + (0 if i < 2 else 0.5), 0.2, 0.09, 0.16, 0.05, "#5a5f58")
    with rumpf(0.24, (0, 1.6 * w, 0), 0.012 * math.cos(2 * TAU * t), kipp=(8, -13), rest=0.03):
        kiste((0, 0, 0), (0.7, 0.54, 0.12), blech(EISEN, 0.5, 4), rund=0.025, unten=True, linie=L)
        nieten([(x, -0.275, 0.06) for x in (-0.3, -0.18, 0.18, 0.3)], 0.018)
        # Druckglocke mit Wasserstand
        with gruppe((0, 0.1, 0.12)):
            formen.drehform([(0.2, 0), (0.215, 0.05), (0.215, 0.3), (0.18, 0.4), (0.1, 0.47), (0.0, 0.49)], blech(gruen, 0.45, 3.2), linie=L)
            for z in (0.06, 0.29):
                ring((0, 0, z), 0.217, 0.018, blech(kupfer, 0.3), linie=0.009)
        bullauge((0, -0.13, 0.32), 0.105, flackern(t, 0, 0.2), material=kupfer)
        # Kolben und Balken
        for s in (-1, 1):
            hub = 0.09 * s * w
            with teil((s * 0.28, 0.02, 0.12), wucht=0.7, boden=0.08):
                zylinder((0, 0, 0), 0.1, 0.32, blech(gruen, 0.5, 3.4), rund=0.015, linie=L)
                zylinder((0, 0, 0.31), 0.115, 0.04, blech(kupfer, 0.35), rund=0.01, linie=L)
                zylinder((0, 0, 0.345), 0.075, 0.012, glimm(KALT, 0.6 + 0.4 * s * w), rund=0.001, linie=0)
                zylinder((0, 0, 0.34), 0.034, 0.27 + hub, blech("#c3ccd4", 0.15), linie=0.01)
                for z in (0.1, 0.2):
                    ring((0, 0, z), 0.102, 0.012, blech(kupfer, 0.3), linie=0.007)
        with teil((0, 0.1, 0.58), wucht=0.5, boden=0.06):
            for s in (-1, 1):
                rohr([(s * 0.1, 0, -0.04), (0, -0.06, 0.25)], 0.03, blech(EISEN, 0.4), je=1, n=8, linie=L)
        kippe = -math.degrees(math.atan2(0.09 * w, 0.28))
        with teil((0, 0.02, 0.8), (0, kippe, 0), wucht=0.35, boden=0.3, liegt=(0, -16, 10)):  # sackt auf das Wrack
            platte([(-0.42, -0.05), (-0.42, 0.07), (-0.3, 0.09), (0, 0.13), (0.3, 0.09), (0.42, 0.07), (0.42, -0.05), (0.3, -0.045), (0, -0.07), (-0.3, -0.045)], 0.09,
                   blech(kupfer, 0.45, 3.4), linie=L, rund=0.01)
            for x in (-0.28, 0, 0.28):
                with gruppe((x, -0.045, 0.02), (90, 0, 0)):
                    zylinder((0, 0, 0), 0.036, 0.02, blech(STAHL, 0.3), linie=0.009)
            for s in (-1, 1):
                with gruppe((s * 0.41, 0, -0.03), (0, 0, 0)):
                    kiste((0, 0, 0), (0.1, 0.14, 0.17), blech(EISEN, 0.5), rund=0.02, linie=L)
        # Saugrüssel
        pendel = 0.05 * math.sin(TAU * t)
        with teil((0, -0.25, 0.1), wucht=0.8, boden=0.09):
            rohr([(0, 0, 0), (pendel * 0.3, -0.14, 0.05), (pendel, -0.27, -0.03), (pendel, -0.3, -0.17)], 0.075, blech("#3b3f4a", 0.1), linie=L, n=18)
            for f, z, y in ((0.4, 0.045, -0.15), (0.8, 0.0, -0.24), (1.0, -0.09, -0.29)):
                kugel((pendel * f, y, z), (0.088, 0.088, 0.03), blech(RUSS, 0), dreh=(70 * (1 - f) + 5, 0, 0), linie=0.007, fein=0.7)
            with gruppe((pendel, -0.3, -0.25)):
                zylinder((0, 0, 0), 0.125, 0.09, blech(kupfer, 0.4), radius2=0.085, linie=L)
                zylinder((0, 0, -0.006), 0.11, 0.006, glimm(KALT, 0.9), rund=0.001, linie=0)
        # Schläuche hinten
        for s in (-1, 1):
            zug = 0.05 * math.sin(TAU * t + s)
            with teil((s * 0.17, 0.25, 0.14), wucht=0.8, boden=0.06):
                kabel([(0, 0, 0), (s * 0.05, 0.16, 0.08), (s * 0.12 + zug, 0.26, -0.1), (s * 0.08 + zug, 0.36, -0.3)], 0.045, "#3b3f4a")


def besen(x, y, t, s):
    """Kreisender Tellerbesen."""
    with teil((x, y, 0.03), wucht=0.9, boden=0.04):
        rohr([(0, 0, 0.12), (0, 0.02, 0.27), (-s * 0.08, 0.16, 0.33)], 0.032, blech(EISEN, 0.4), je=1, n=8, linie=L)
        with gruppe((0, 0, 0), (0, 0, s * 45 * t)):
            zylinder((0, 0, 0.07), 0.13, 0.055, blech("#b46a2f", 0.35), linie=L)
            for i in range(16):
                a = TAU * i / 16
                rohr([(0.11 * math.cos(a), 0.11 * math.sin(a), 0.08), (0.24 * math.cos(a + 0.35), 0.24 * math.sin(a + 0.35), 0.0)],
                     [0.026, 0.012], blech(("#2d3038", "#6d747d")[i % 2], 0), je=1, n=6, linie=0.008)


def kehrmaschine(t):
    """Gemeindefahrzeug ohne Fahrer: zwei Tellerbesen, Saugmaul, ein Rohr vom Behälter über die Kabine, Rundumlicht."""
    w = math.sin(TAU * 2 * t)
    grau, orange = "#8f9294", "#a35a2a"
    for s in (-1, 1):
        rad((s * 0.3, 0.33, 0.17), 0.17, 0.14, t, speichen=5, stollen=10, schritte=2, wucht=0.8)
        rad((s * 0.3, -0.2, 0.17), 0.17, 0.14, t, speichen=5, stollen=10, schritte=2, wucht=0.8)
        besen(s * 0.3, -0.58, t, s)
    with rumpf(0.16, (0.9 * w, 1.2 * math.sin(TAU * t), 0), 0.007 * w, kipp=(-6, -16), rest=0.1):
        kiste((0, 0.03, 0), (0.44, 1.05, 0.14), blech(RUSS, 0.35), rund=0.02, unten=True, linie=L)
        # Saugmaul
        with teil((0, -0.54, 0.02), wucht=0.7, boden=0.06):
            kiste((0, 0, 0), (0.4, 0.14, 0.13), blech(EISEN, 0.45), rund=0.02, linie=L)
            schlitz((0, -0.074, -0.01), 0.31, 0.055, flackern(t, 0), tiefe=0.02)
            for i in range(7):
                platte([(-0.02, 0.04), (0.02, 0.04), (0, -0.035)], 0.014, blech("#cbd4da", 0.3), (-0.138 + i * 0.046, -0.092, -0.01), linie=0.007, spitz=True)
        # Behälter, hinten gekippt
        with teil((0, 0.27, 0.14), (-3, 0, 0), wucht=0.35, boden=0.05):
            kiste((0, 0, 0), (0.56, 0.6, 0.5), blech(grau, 0.45, 2.8), rund=0.045, unten=True, linie=L)
            kiste((0, 0, 0.17), (0.572, 0.612, 0.09), blech(orange, 0.35, 3), rund=0.045, linie=0.009)
            for s in (-1, 1):
                for i in range(3):
                    kiste((s * 0.286, -0.17 + i * 0.17, 0.33), (0.016, 0.11, 0.045), glimm(KALT, flackern(t, i)), rund=0.004, linie=0.007)
            for x in (-0.18, 0, 0.18):
                kiste((x, 0.305, 0.25), (0.035, 0.03, 0.4), blech(EISEN, 0.4), rund=0.008, linie=0.009)
        # Kabine: die Scheibe ist ein einziger kalter Spalt
        with teil((0, -0.29, 0.13), wucht=0.5, boden=0.05):
            kiste((0, 0, 0), (0.5, 0.4, 0.4), blech(orange, 0.4, 3), rund=0.05, unten=True, linie=L)
            with gruppe((0, -0.196, 0.265), (-7, 0, 0)):
                kiste((0, 0, 0), (0.44, 0.03, 0.17), stoff("#0b0e14", matt=True), rund=0.014, linie=0.01)
                kiste((0, -0.012, -0.03), (0.4, 0.018, 0.075), glimm(TIEF, flackern(t, 1, 0.15)), rund=0.012, linie=0)
                kiste((0, -0.018, -0.03), (0.37, 0.018, 0.03), glimm(KERN, flackern(t, 1, 0.15)), rund=0.012, linie=0)
                kiste((0, -0.02, 0.055), (0.47, 0.05, 0.05), blech("#7c421f", 0.4), rund=0.01, linie=0.01)
            for s in (-1, 1):
                kiste((s * 0.252, -0.03, 0.27), (0.014, 0.22, 0.13), glimm(TIEF, 0.85), rund=0.01, linie=0.009)
                kiste((s * 0.17, -0.205, 0.08), (0.08, 0.02, 0.045), glimm(KALT), rund=0.006, linie=0.009)
            blink = 0.5 + 0.5 * math.cos(TAU * t)
            zylinder((-0.15, 0.04, 0.4), 0.05, 0.02, blech(RUSS, 0.1), linie=0.009)
            zylinder((-0.15, 0.04, 0.42), 0.038, 0.06, glimm(KERN if blink > 0.6 else KALT, 0.35 + 0.65 * blink), linie=0.009)
        # Saugrohr
        with teil((0.1, 0.06, 0.62), wucht=1.0, boden=0.09):
            rohr([(0, 0.12, -0.02), (0, 0.1, 0.17), (0, -0.08, 0.25), (0, -0.32, 0.2), (0.02, -0.52, 0.02), (0.02, -0.6, -0.2), (0, -0.62, -0.42)],
                 0.075, blech("#3b3f4a", 0.1), linie=L, n=18)
            for y, z, k in ((0.03, 0.22, 60), (-0.2, 0.235, 95), (-0.43, 0.115, 130), (-0.57, -0.1, 160)):
                kugel((0.01, y, z), (0.09, 0.09, 0.026), blech(STAHL, 0.4), dreh=(k, 0, 0), linie=0.008, fein=0.7)


def saege_dach(t, breite, tiefe, staerke):
    """Fabrikdach mit drei Zähnen, die Steilseiten sind Fenster."""
    n = 3
    for i in range(n):
        b = breite / n
        x = -breite / 2 + b * i
        platte([(x, 0), (x + b, 0), (x + b, 0.05), (x + 0.02, 0.23), (x, 0.23)], tiefe, blech("#4c525e", 0.45, 3), linie=L)
        kiste((x - 0.004, 0, 0.13), (0.016, tiefe * 0.86, 0.12), glimm(KALT, staerke * flackern(t, i)), rund=0.004, linie=0.007)


def werk(t, phase=0):
    """Die laufende Fabrik auf vier Gitterbeinen. Phase 0: Schildspulen an den Ecken. 1: Panzerplatten zu. 2: aufgerissen, Kern offen."""
    w = math.sin(TAU * t)
    mauer = "#6f5550"
    b, d, h = 0.92, 0.7, 0.56
    for i, (sx, sy) in enumerate(((-1, -1), (1, 1), (1, -1), (-1, 1))):
        p = t + (0 if i < 2 else 0.5)
        dy, dz = M.lauf_fuss(p, 0.18, 0.1)
        with teil((sx * 0.4, sy * 0.24, 0.42), wucht=0.7, boden=0.12):
            knie = (sx * 0.17, dy * 0.4 - 0.02, -0.1 + dz * 0.6)
            fuss = (sx * 0.12, dy, dz - 0.36)
            rohr([(0, 0, 0), knie], 0.062, blech(EISEN, 0.45), je=1, n=10, linie=L)
            for q in (-0.045, 0.045):
                rohr([(knie[0], knie[1] + q, knie[2]), (fuss[0], fuss[1] + q, fuss[2])], 0.034, blech(EISEN, 0.5), je=1, n=8, linie=L)
            kugel(knie, 0.085, blech(STAHL, 0.4), linie=L, fein=0.7)
            kiste((fuss[0], fuss[1] - 0.02, fuss[2] - 0.05), (0.24, 0.28, 0.08), blech("#3d4049", 0.45), rund=0.02, unten=True, linie=L)
            for q in (-0.07, 0.0, 0.07):
                kiste((fuss[0] + q, fuss[1] - 0.17, fuss[2] - 0.05), (0.045, 0.08, 0.05), blech(STAHL, 0.4), rund=0.01, unten=True, linie=0.009)
    hell = (1.0, 0.55, 1.0)[phase]
    with rumpf(0.36, (0, (1.4, 1.2, 2.4)[phase] * w, 0), 0.014 * math.cos(2 * TAU * t), kipp=(5, 11), rest=0.05):
        kiste((0, 0, -0.03), (b + 0.08, d + 0.08, 0.1), blech(EISEN, 0.45, 3), rund=0.02, unten=True, linie=L)
        kiste((0, 0, 0.06), (b, d, h - 0.06), blech(mauer, 0.3, 2.6), rund=0.012, unten=True, linie=L)
        for x in (-b / 2, b / 2):
            for y in (-d / 2, d / 2):
                kiste((x, y, 0.05), (0.075, 0.075, h - 0.03), blech(EISEN, 0.5), rund=0.01, unten=True, linie=L)
        with teil((0, 0, h), wucht=0.4, boden=0.1):
            saege_dach(t, b + 0.04, d + 0.03, hell)
        # Schlote
        for i, (x, hoch, r) in enumerate(((-0.27, 0.62, 0.085), (0.0, 0.78, 0.095), (0.27, 0.56, 0.08))):
            kurz = phase == 2 and i == 2
            hh = 0.3 if kurz else hoch
            with teil((x, 0.23, h), (0, (0, 0, 9)[i] if phase == 2 else 0, 0), wucht=0.9, boden=0.1, liegt=(0, (-88, 80, 86)[i], (20, -25, 10)[i])):
                zylinder((0, 0, 0), r, hh, blech("#7d5a4c", 0.45, 3), radius2=r * 0.82, rund=0.008, linie=L)
                for z in (hh * 0.45, hh * 0.72):
                    ring((0, 0, z), r * (1 - 0.18 * z / hh), 0.013, blech(EISEN, 0.4), linie=0.008)
                if kurz:
                    for a in range(5):
                        platte([(-0.03, -0.02), (0.03, -0.02), (0.01, 0.07)], 0.015, blech("#7d5a4c", 0.5),
                               (r * 0.8 * math.cos(a * 1.26), r * 0.8 * math.sin(a * 1.26), hh), (0, 0, math.degrees(a * 1.26) + 90), linie=0.009)
                    flamme((0, -0.02, hh), 0.15, 0.22, t, 1)
                else:
                    zylinder((0, 0, hh - 0.02), r * 0.98, 0.05, blech(RUSS, 0.3), linie=L)
                    zylinder((0, 0, hh + 0.028), r * 0.7, 0.004, glimm(KALT, hell * flackern(t, i)), rund=0.001, linie=0)
        # Tor vorne
        y = -d / 2
        kiste((0, y - 0.01, 0.23), (0.44, 0.04, 0.36), blech(EISEN, 0.4), rund=0.015, linie=L)
        kiste((0, y - 0.025, 0.22), (0.36, 0.03, 0.29), stoff("#0a0d13", matt=True), rund=0.01, linie=0)
        if phase == 1:
            for s in (-1, 1):
                with teil((s * 0.115, y - 0.065, 0.23), wucht=0.8, boden=0.03):
                    kiste((0, 0, 0), (0.225, 0.045, 0.4), blech("#6b7480", 0.4, 3.4), rund=0.012, linie=L)
                    nieten([(q, -0.028, z) for q in (-0.08, 0.08) for z in (-0.15, 0, 0.15)], 0.016)
            kiste((0, y - 0.085, 0.23), (0.018, 0.02, 0.36), glimm(KALT, flackern(t, 0)), rund=0.003, linie=0)
        else:
            zu = 0.0 if phase == 2 else 0.12
            kiste((0, y - 0.034, 0.15), (0.32, 0.03, 0.14), glimm(TIEF, flackern(t, 0)), rund=0.01, linie=0)
            for i in range(5):
                flamme((-0.13 + i * 0.065, y - 0.055, 0.085), 0.09, (0.17, 0, 0.27)[phase] - 0.02 * abs(i - 2), t, i * 1.9)
            # Fallgitter mit Spitzen
            for i in range(6):
                x = -0.15 + i * 0.06
                rohr([(x, y - 0.085, 0.4), (x, y - 0.085, 0.31 - zu), (x, y - 0.085, 0.25 - zu)], [0.012, 0.014, 0.002], blech(STAHL, 0.3), je=1, n=8, linie=0.008, spitz=True)
            kiste((0, y - 0.085, 0.34), (0.35, 0.02, 0.025), blech(STAHL, 0.3), rund=0.004, linie=0.008)
        # Fensterreihen
        for s in (-1, 1):
            for z in (0.17, 0.38):
                for i in range(3):
                    if phase == 2 and s < 0 and i < 2:
                        continue
                    kiste((s * (b / 2 + 0.004), -0.2 + i * 0.2, z), (0.02, 0.11, 0.12), glimm(KALT, hell * flackern(t, i + z * 9)), rund=0.004, linie=0.011)
                    kiste((s * (b / 2 + 0.012), -0.2 + i * 0.2, z), (0.014, 0.012, 0.12), stoff(RUSS, matt=True), rund=0, linie=0)
            kiste((s * 0.33, y - 0.004, 0.38), (0.11, 0.02, 0.12), glimm(KALT, hell * flackern(t, s)), rund=0.004, linie=0.011)
        # Rückwand: Lüfterrad und Rohre
        with gruppe((0, d / 2 + 0.005, 0.3), (-90, 0, 0)):
            ring((0, 0, 0), 0.16, 0.028, blech(EISEN, 0.4), linie=L)
            zylinder((0, 0, -0.01), 0.15, 0.014, glimm(TIEF, hell * 0.8), rund=0.001, linie=0)
            for i in range(4):
                a = TAU * i / 4 + TAU * t / 4
                rohr([(0, 0, 0.02), (0.14 * math.cos(a), 0.14 * math.sin(a), 0.02)], [0.02, 0.045], blech(RUSS, 0.2), je=1, n=8, linie=0.007)
        for s in (-1, 1):
            rohr([(s * 0.33, d / 2 + 0.05, 0.02), (s * 0.33, d / 2 + 0.06, 0.4), (s * 0.27, d / 2 + 0.02, 0.56)], 0.04, blech("#8f5b3f", 0.4), linie=L)
        if phase == 0:
            # Schildspulen
            for sx in (-1, 1):
                for sy in (-1, 1):
                    with teil((sx * (b / 2 + 0.03), sy * (d / 2 + 0.03), h * 0.95), wucht=1.1, boden=0.06):
                        zylinder((0, 0, 0), 0.055, 0.3, blech(EISEN, 0.3), radius2=0.035, linie=L)
                        for k in range(3):
                            ring((0, 0, 0.07 + k * 0.08), 0.075 - 0.01 * k, 0.018, blech("#a4714b", 0.2), linie=0.008)
                        kugel((0, 0, 0.35), 0.07, glimm(KALT, flackern(t, sx + 2 * sy)), linie=0.011, fein=0.8)
                        kugel((-0.01, -0.03, 0.37), 0.04, glimm(KERN), linie=0, fein=0.6)
        if phase >= 1:
            # Panzerung: in Phase 2 hängen nur noch Reste
            for s in (-1, 1):
                for i in range(2):
                    fehlt = phase == 2 and s < 0
                    schief = 0
                    if phase == 2:
                        schief = (17, -9)[i]
                    if fehlt and i == 1:
                        continue
                    with teil((s * (b / 2 + 0.055), -0.18 + i * 0.36, 0.28), (schief, s * -5, 0), wucht=0.9, boden=0.04):
                        kiste((0, 0, 0), (0.045, 0.34, 0.5), blech("#6b7480", 0.42, 3), rund=0.014, linie=L)
                        nieten([(s * 0.028, q, z) for q in (-0.13, 0.13) for z in (-0.2, 0, 0.2)], 0.017)
                        if phase == 1:
                            kiste((s * 0.026, 0, 0.08), (0.012, 0.2, 0.022), glimm(KALT, flackern(t, i)), rund=0.002, linie=0.007)
                with teil((s * 0.36, y - 0.05, 0.28), (0, (0, s * 11)[phase == 2], 0), wucht=0.9, boden=0.04):
                    kiste((0, 0, 0), (0.24, 0.045, 0.5), blech("#6b7480", 0.42, 3), rund=0.014, linie=L)
                    nieten([(q, -0.028, z) for q in (-0.08, 0.08) for z in (-0.2, 0, 0.2)], 0.017)
        if phase == 1:
            for i in range(3):
                with teil((-0.31 + i * 0.31, -0.03, h + 0.18), (0, 31, 0), wucht=0.9, boden=0.04):
                    kiste((0, 0, 0), (0.34, d + 0.08, 0.04), blech("#6b7480", 0.42, 3), rund=0.012, linie=L)
                    nieten([(q, p, 0.024) for q in (-0.13, 0.13) for p in (-0.32, 0, 0.32)], 0.018)
        if phase == 2:
            # Loch in der rechten Wand und im Dach, dahinter der Kern
            for ort, dreh, gross in (((-b / 2 - 0.012, 0.12, 0.29), (0, 0, -90), 1.0), ((0.05, -d / 2 + 0.16, h + 0.17), (-58, 0, 0), 0.8)):
                with gruppe(ort, dreh, gross):
                    zack = [((0.2 if i % 2 else 0.135) * math.cos(TAU * i / 14), (0.23 if i % 2 else 0.15) * math.sin(TAU * i / 14)) for i in range(14)]
                    platte(zack, 0.02, stoff("#0a0d13", matt=True), linie=0.013, spitz=True)
                    puls = flackern(t, 0, 0.3)
                    kugel((0, -0.03, 0), (0.115, 0.05, 0.125), glimm(TIEF), linie=0, fein=0.8)
                    kugel((0, -0.06, 0), (0.085 * (0.8 + 0.2 * puls), 0.04, 0.095 * (0.8 + 0.2 * puls)), glimm(KALT, puls), linie=0, fein=0.8)
                    kugel((0, -0.09, 0), (0.05 * puls, 0.03, 0.055 * puls), glimm(KERN), linie=0, fein=0.8)
            for x, q in ((-0.33, 0.0), (-0.05, 2.0)):
                flamme((x, -0.2, h + 0.12), 0.13, 0.22, t, q)
            for z, k in ((0.5, 0.1), (0.12, -0.12)):
                with teil((-b / 2, -0.06, z), boden=0.04):
                    kabel([(0, 0, 0), (-0.1, 0.04, 0.02), (-0.13 + 0.02 * w, k, -0.1), (-0.1 + 0.03 * w, k * 1.4, -0.2)], 0.02)


BAU = {
    "schnitter": (schnitter, 0.78), "haecksler": (haecksler, 0.84), "pumpe": (pumpe, 0.9), "kehrmaschine": (kehrmaschine, 0.96),
    "werk": (werk, 0.82),
}
FPS = {"schnitter": 12, "haecksler": 10, "pumpe": 8, "kehrmaschine": 12, "werk": 6}
PHASEN = 3


def rendern(name, probe):
    bau, groesse = BAU[name]
    masse = {"leinwand": LEINWAND, "unten": UNTEN}
    if name != "werk":
        M.alle_bilder(name, bau, groesse, probe=probe, **masse)
        return
    for p in range(PHASEN):
        M.alle_bilder(name, partial(werk, phase=p), groesse, phase=f"_p{p + 1}", ko=p == 2, probe=probe, **masse)


def packen(name):
    def bilder(folgen):
        return {f"{name}_{f.split(':')[-1]}_{i}": im for f, liste in folgen.items() for i, im in enumerate(liste)}

    if name != "werk":
        folgen, ueber, unterkante = M.zuschneiden(M.folgen_laden(name), UNTEN)
        seiten = M.enger_atlas(f"maschinen/{name}", bilder(folgen), ueber)
        daten = M.eintrag(name, seiten, M.hoehe_messen(folgen, ueber), FPS[name])
    else:
        # Alle Phasen gemeinsam zuschneiden, damit beim Wechsel nichts springt
        roh = {}
        for p in range(PHASEN):
            for f, liste in M.folgen_laden(name, f"_p{p + 1}", ko=p == 2).items():
                roh["ko" if f == "ko" else f"{p + 1}:{f}"] = liste
        folgen, ueber, unterkante = M.zuschneiden(roh, UNTEN)
        phasen = []
        for p in range(PHASEN):
            seite = M.enger_atlas(f"maschinen/werk_p{p + 1}", bilder({f: b for f, b in folgen.items() if f.startswith(f"{p + 1}:")}), ueber)
            phasen += seite
        ko = M.enger_atlas("maschinen/werk_ko", bilder({"ko": folgen["ko"]}), ueber)
        daten = M.eintrag(name, [phasen[0], *ko], M.hoehe_messen({b: folgen[f"1:{b}"] for b in BLICKE}, ueber), FPS[name])
        daten["phasen"] = phasen
    teil_schreiben("maschinen", {"maschinen": {name: daten}})
    print(f"{name}: {daten['hoehe']} Weltpixel hoch, Unterkante {unterkante}, Bild {next(iter(folgen.values()))[0].size}")


def probeblatt(namen, probe):
    ordner = ARBEIT / "maschinen"
    reihen = []
    for name in namen:
        for ph in ("_p1", "_p2", "_p3") if name == "werk" else ("",):
            reihe = [f"{name}{ph}_{b}_{i}" for b in BLICKE for i in ((0,) if probe else (0, 3))]
            if ph in ("", "_p3"):
                reihe += [f"{name}_ko_{i}" for i in ((2, 5) if probe else (1, 2, 3, KO - 1))]
            reihen.append([Image.open(ordner / f"{r}.png") for r in reihe])
    return M.reihenblatt(reihen, 420, 430, UNTEN - 110)


def main():
    probe = "--probe" in sys.argv
    namen = formen.gewaehlt(BAU)
    for name in namen:
        if "--packen" not in sys.argv:
            rendern(name, probe)
        if not probe:
            packen(name)
    if probe:
        probeblatt(namen, True).save(ARBEIT / "bosse-probe.png")
    else:
        try:
            probeblatt(list(BAU), False).save(M.REFERENZ / "bosse-blatt.png")
        except FileNotFoundError:
            print("Kontrollblatt erst, wenn alle Bosse gerendert sind")


if __name__ == "__main__":
    main()
