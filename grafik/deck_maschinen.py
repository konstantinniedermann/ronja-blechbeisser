"""Maschinen nur für das Kartenspiel, gebaut aus den Teilen von maschinen.py.

Etappe 1: Laufband und Presse. Etappe 2: Laubbläser, Holzspalter, Hochdruckreiniger, Tauchsieder, Schneekanone, Seilwinde.
Jede hat eine Form, die sonst keine hat: Rüssel, Keil über Holzklotz, Lanze, Heizspirale, Trommel auf Gabel, Ausleger mit Haken.
"""
import math

from formen import TAU, drehform, gruppe, klumpen, kugel, platte, rohr, stoff, zylinder
from maschinen import (
    EISEN, GUMMI, KALT, KERN, KONTUR, RUSS, STAHL, TIEF, _lage, blech, bullauge, flackern, glimm, kabel, kette, kiste, nieten, rad, ring, rumpf,
    schlitz, spinnenbein, stampfbein, teil,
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


def laeuft():
    """Falsch, sobald die Maschine auseinanderfällt: Dann fliegt nichts mehr aus ihr heraus."""
    return _lage["ko"] is None


def laubblaeser(t):
    """Schneckengehäuse mit Lüfterrad auf drei Beinen, vorne ein langer Rüssel, aus dem es Laub bläst."""
    w = math.sin(TAU * t)
    lack = blech("#cf6428", 0.35, 4)
    for i, (x, y) in enumerate(((-0.13, 0.0), (0.17, 0.02), (0.04, 0.26))):
        spinnenbein((x * 0.7, y * 0.8 + 0.04, 0.24), (x * 1.75, y * 1.3 + 0.02, 0), t + i / 3, 0.09, 0.05, 0.05, 0.024)
    with rumpf(0.2, (0, 2 * w, 0), 0.01 * math.cos(2 * TAU * t), kipp=(10, 20)), gruppe((0.05, 0.12, 0), (0, 0, -40)):
        # Gehäuse: Die Achse liegt quer, das Rad ist von der Seite zu sehen
        with gruppe((-0.09, 0, 0.17), (0, 90, 0)):
            zylinder((0, 0, 0), 0.2, 0.18, lack, rund=0.035, linie=KONTUR)
        with gruppe((0.092, 0, 0.17), (0, 90, 0)):
            ring((0, 0, 0), 0.145, 0.02, blech(EISEN, 0.3), linie=KONTUR * 0.8)
            zylinder((0, 0, -0.005), 0.135, 0.01, glimm(TIEF, flackern(t, 0)), rund=0.002, linie=0)
            for i in range(7):
                with gruppe((0, 0, 0.012), (0, 0, 360 * i / 7 + 25 * t)):
                    kiste((0.075, 0, 0), (0.1, 0.028, 0.012), blech(STAHL, 0.15), rund=0.004, dreh=(24, 0, 0), linie=0.006)
            kugel((0, 0, 0.012), (0.04, 0.04, 0.03), glimm(KERN, flackern(t, 1)), linie=0.008, fein=0.6)
        # Tank, Bügel und Reissleine
        with teil((0, 0.14, 0.33), boden=0.05):
            kiste((0, 0, 0), (0.17, 0.2, 0.12), blech(RUSS, 0.2), rund=0.035, linie=KONTUR)
            zylinder((0, 0.02, 0.06), 0.035, 0.035, blech("#e0c04a", 0.1), linie=KONTUR * 0.8)
        with teil((0, -0.04, 0.35), boden=0.03):
            rohr([(0, 0.08, 0), (0, 0.06, 0.11), (0, -0.09, 0.12), (0, -0.13, 0.0)], 0.02, blech(GUMMI, 0), linie=KONTUR)
        kabel([(0.1, 0.12, 0.12), (0.15, 0.17, 0.05), (0.13 + 0.02 * w, 0.2, -0.06)], 0.009)
        # Rüssel
        heb = 0.05 * (0.5 - 0.5 * math.cos(TAU * t))
        with teil((0, -0.12, 0.12), (-math.degrees(heb) * 1.6, 0, 0), wucht=0.9, boden=0.08):
            rohr([(0, 0, 0), (0, -0.14, 0.03), (0, -0.3, -0.03), (0, -0.46, -0.03)], [0.088, 0.076, 0.07, 0.07], blech("#3b3f4a", 0.1), linie=KONTUR, n=20)
            for y, z in ((-0.08, 0.022), (-0.17, 0.022), (-0.26, -0.012), (-0.35, -0.032)):
                with gruppe((0, y, z), (90, 0, 0)):
                    ring((0, 0, 0), 0.078, 0.011, blech(STAHL, 0.25), linie=0.007)
            with gruppe((0, -0.44, -0.03), (90, 0, 0)):
                drehform([(0.072, 0), (0.08, 0.05), (0.125, 0.17), (0.132, 0.2), (0.115, 0.2), (0.07, 0.06), (0.0, 0.05)], lack, linie=KONTUR)
                zylinder((0, 0, 0.13), 0.085, 0.006, glimm(KALT, flackern(t, 2)), rund=0.001, linie=0)
        if laeuft():
            farben = ("#c8752a", "#a8442c", "#d8a83a", "#8f7a34")
            for i in range(6):
                q = (i / 6 + t * 0.5) % 1
                with gruppe((0.09 * math.sin(i * 2.4), -0.8 - 0.26 * q, 0.1 + 0.2 * math.sin(i * 1.9) * (0.4 + q)), (30 * i, 50 + 70 * i + 90 * t, 25)):
                    platte([(0, -0.06), (0.032, -0.012), (0.028, 0.026), (0, 0.062), (-0.028, 0.026), (-0.032, -0.012)], 0.008, stoff(farben[i % 4]), linie=KONTUR * 0.8, spitz=True)


def holzklotz(hoehe, r=0.14, halb=0):
    """Stehender Klotz mit Jahrringen; halb = -1 oder 1: nur diese Hälfte."""
    rinde, holz = stoff("#6f4a30", muster=("streifen", "#5a3a26", 14, 0, 0.3)), stoff("#dcae6c")
    if not halb:
        zylinder((0, 0, 0), r, hoehe, rinde, rund=0.008, linie=KONTUR)
        zylinder((0, 0, hoehe - 0.004), r * 0.88, 0.01, holz, rund=0.002, linie=0)
        for q in (0.6, 0.32):
            ring((0, 0, hoehe + 0.004), r * q, 0.005, stoff("#b07c42", matt=True), linie=0)
        return
    bogen = [(halb * r * math.sin(math.pi * i / 12), -r * math.cos(math.pi * i / 12)) for i in range(13)]
    for umriss, h, farbe in ((bogen, hoehe, rinde), ([(x * 0.86 + halb * 0.006, y * 0.88) for x, y in bogen], 0.01, holz)):
        with gruppe((0, 0, h / 2 if farbe is rinde else hoehe), (-90, 0, 0)):
            platte([(x, -y) for x, y in umriss][::halb], h, farbe, linie=KONTUR if farbe is rinde else 0)
    kiste((halb * 0.002, 0, hoehe / 2), (0.012, 2 * r * 0.94, hoehe * 0.97), holz, rund=0.002, linie=0)


def holzspalter(t):
    """Hohe Säule, daran ein schwerer Keil über einem Holzklotz. Bei t = 0.5 steckt der Keil im Klotz."""
    w = math.sin(TAU * t)
    schlag = 0.5 - 0.5 * math.cos(TAU * t)
    lack = blech("#47759c", 0.4, 3.8)
    for s in (-1, 1):
        rad((s * 0.27, 0.17, 0.14), 0.14, 0.08, t, 5, stollen=9)
        stampfbein(s * 0.2, -0.2, 0.12, t + (0.5 if s > 0 else 0), 0.05, 0.02, 0.13, 0.16, 0.04)
    with rumpf(0.12, (0, 1.2 * w, 0), 0, kipp=(8, -14)):
        kiste((0, -0.02, 0), (0.44, 0.52, 0.08), blech(EISEN, 0.4), rund=0.018, unten=True, linie=KONTUR)
        nieten([(-0.18 + 0.09 * i, -0.285, 0.04) for i in range(5)], 0.011)
        # Säule mit Leiste, oben der Kopf mit dem Zylinder
        kiste((0, 0.17, 0.06), (0.17, 0.13, 0.9), lack, rund=0.018, unten=True, linie=KONTUR)
        kiste((0, 0.1, 0.1), (0.07, 0.03, 0.76), blech(STAHL, 0.3), rund=0.006, unten=True, linie=0.007)
        with teil((0, -0.02, 0.93), boden=0.1):
            kiste((0, 0.06, 0), (0.36, 0.42, 0.17), lack, rund=0.03, linie=KONTUR)
            for s in (-1, 1):
                schlitz((s * 0.085, -0.155, 0.015), 0.1, 0.034, 1.0, (0, -s * 16, 0))
            zylinder((0, -0.02, 0.08), 0.085, 0.2, blech(STAHL, 0.4), rund=0.015, linie=KONTUR)
            zylinder((0, -0.02, 0.27), 0.098, 0.04, blech(EISEN, 0.3), linie=KONTUR)
            kabel([(0.08, -0.02, 0.24), (0.2, 0.02, 0.22), (0.24, 0.12, 0.02), (0.14, 0.2, -0.3)], 0.018)
        # Zwei Hebel als Arme
        for s in (-1, 1):
            with teil((s * 0.17, 0.1, 0.78), boden=0.04):
                rohr([(0, 0, 0), (s * 0.13, -0.06, -0.06), (s * (0.17 + 0.02 * w), -0.17, 0.08)], 0.022, blech(EISEN, 0.35), je=1, linie=KONTUR)
                kugel((s * (0.17 + 0.02 * w), -0.17, 0.1), 0.042, blech("#c8443a", 0.1), linie=KONTUR, fein=0.6)
        # Keil
        z = 0.52 - 0.2 * schlag
        with teil((0, -0.08, z), wucht=0.8, boden=0.06):
            zylinder((0, 0, 0.2), 0.042, 0.98 - z - 0.2, blech("#cbd4da", 0.1), linie=KONTUR)
            kiste((0, 0.02, 0.19), (0.3, 0.2, 0.1), blech(EISEN, 0.3), rund=0.015, linie=KONTUR)
            platte([(-0.125, 0.16), (0.125, 0.16), (0.02, -0.12), (0, -0.15), (-0.02, -0.12)][::-1], 0.19, blech("#b4bfc9", 0.2), linie=KONTUR)
            platte([(-0.05, -0.04), (0.05, -0.04), (0.018, -0.122), (0, -0.147), (-0.018, -0.122)][::-1], 0.2, blech("#eef4f8", 0), linie=0)
        # Der Klotz steht noch, dann klafft er auseinander
        with teil((0, -0.09, 0.08), wucht=0.7, boden=0.06):
            if schlag < 0.5:
                holzklotz(0.27)
            else:
                for s in (-1, 1):
                    with gruppe((s * 0.045, 0, 0), (0, s * 15, 0)):
                        holzklotz(0.27, halb=s)
        if schlag > 0.5 and laeuft():
            for x, zz, d in ((-0.24, 0.45, 30), (0.25, 0.48, -40), (-0.3, 0.3, 70), (0.31, 0.32, -70)):
                kiste((x, -0.16, zz), (0.025, 0.02, 0.09), stoff("#e8c088"), rund=0.004, dreh=(0, d, 0), linie=KONTUR * 0.7)


def hochdruckreiniger(t):
    """Karren mit aufgerolltem Schlauch vor dem Bauch, darüber eine lange Lanze, die nach links zielt."""
    w = math.sin(TAU * t)
    lack = blech("#8a4f86", 0.36, 3.6)
    for s in (-1, 1):
        rad((s * 0.24, 0.13, 0.15), 0.15, 0.08, t, 6)
        stampfbein(s * 0.13, -0.13, 0.13, t + (0.5 if s > 0 else 0), 0.05, 0.02, 0.12, 0.16, 0.036)
    with rumpf(0.12, (-4, 1.6 * w, 0), 0.006 * math.cos(2 * TAU * t), kipp=(9, 14)):
        kiste((0, 0, 0), (0.4, 0.34, 0.16), blech(RUSS, 0.25), rund=0.03, unten=True, linie=KONTUR)
        kiste((0, 0.02, 0.14), (0.36, 0.3, 0.44), lack, rund=0.05, unten=True, linie=KONTUR)
        for i in range(4):
            kiste((0.182, 0.03, 0.26 + 0.06 * i), (0.012, 0.18, 0.026), glimm(KALT, flackern(t, i)), rund=0.003, linie=0.007)
        # Schlauchtrommel
        with gruppe((-0.01, -0.14, 0.34), (90, 0, 0)):
            zylinder((0, 0, 0), 0.165, 0.03, blech(EISEN, 0.3), linie=KONTUR)
            for i, r in enumerate((0.135, 0.103, 0.071)):
                ring((0, 0, 0.045 + 0.004 * i), r, 0.021, blech("#2f343f" if i % 2 else "#454c5a", 0, dreck=0), linie=0.008)
        bullauge((-0.01, -0.21, 0.34), 0.05, flackern(t, 0, 0.15))
        # Griffbügel
        with teil((0, 0.13, 0.55), boden=0.03):
            rohr([(-0.14, 0, 0), (-0.14, 0.06, 0.24), (0.14, 0.06, 0.24), (0.14, 0, 0)], 0.022, blech(STAHL, 0.3), je=1, linie=KONTUR)
            rohr([(-0.1, 0.06, 0.24), (0.1, 0.06, 0.24)], 0.034, blech(GUMMI, 0), je=1, linie=KONTUR)
        # Lanze auf einem Arm
        hebt = 9 * (0.5 - 0.5 * math.cos(TAU * t))
        with teil((0.1, -0.04, 0.6), wucht=0.9, boden=0.05):
            rohr([(0, 0.04, -0.06), (0.03, 0, 0.1)], 0.036, blech(EISEN, 0.35), je=1, linie=KONTUR)
            with gruppe((0.03, 0, 0.13), (0, 0, -52)), gruppe((0, 0, 0), (7 - hebt, 0, 0)):
                kugel((0, 0, 0), 0.052, blech(STAHL, 0.3), linie=KONTUR, fein=0.7)
                kiste((0, -0.08, 0.01), (0.075, 0.26, 0.09), blech(GUMMI, 0), rund=0.02, linie=KONTUR)
                kiste((0, 0.02, -0.07), (0.05, 0.06, 0.13), blech(GUMMI, 0), rund=0.015, dreh=(-18, 0, 0), linie=KONTUR)
                rohr([(0, -0.18, 0.01), (0, -0.62, 0.01)], 0.024, blech("#c3ccd4", 0.15), je=1, linie=KONTUR)
                rohr([(0, -0.3, 0.01), (0, -0.42, 0.01)], 0.036, blech("#d9a92e", 0.1), je=1, linie=KONTUR)
                with gruppe((0, -0.6, 0.01), (90, 0, 0)):
                    zylinder((0, 0, 0), 0.036, 0.09, blech("#d9a92e", 0.1), radius2=0.05, linie=KONTUR)
                    zylinder((0, 0, 0.088), 0.036, 0.006, glimm(KERN), rund=0.001, linie=0)
                if laeuft():
                    # Fächer aus Wasser
                    weit = 0.2 + 0.08 * math.sin(math.pi * t)
                    with gruppe((0, -0.71, 0.01), (0, 0, 90)):
                        for f, farbe, y in ((1.0, TIEF, 0.0), (0.74, KALT, -0.012), (0.4, KERN, -0.02)):
                            platte([(0, 0.02 * f), (0, -0.02 * f), (-weit * f, -0.1 * f), (-weit * 0.9 * f, -0.03 * f), (-weit * 1.12 * f, 0.0), (-weit * 0.9 * f, 0.035 * f), (-weit * f, 0.1 * f)][::-1], 0.012, glimm(farbe), (0, y, 0), linie=0.008 if f == 1.0 else 0, spitz=True)
        kabel([(0.12, -0.16, 0.26), (0.25, -0.17, 0.3), (0.27, -0.06, 0.52), (0.17, -0.02, 0.68)], 0.02)


def tauchsieder(t):
    """Blecheimer auf Beinen, darin kocht es: Eine glühende Spirale trägt den Kopf, das Kabel hängt als Schwanz hinten."""
    w = math.sin(TAU * t)
    for i in range(4):
        sx, sy = ((-1, -1), (1, 1), (1, -1), (-1, 1))[i]
        spinnenbein((sx * 0.12, sy * 0.1, 0.17), (sx * 0.25, sy * 0.19, 0), t + (0 if i < 2 else 0.5), 0.09, 0.05, 0.05, 0.022)
    with rumpf(0.1, (0, 2 * w, 0), 0.008 * math.cos(2 * TAU * t), kipp=(10, 24)):
        zink = blech("#8f9ba6", 0.35, 4.5)
        drehform([(0.0, 0), (0.15, 0.0), (0.16, 0.02), (0.215, 0.27), (0.23, 0.275), (0.23, 0.3), (0.2, 0.3), (0.19, 0.26), (0.0, 0.255)], zink, linie=KONTUR)
        for z, r in ((0.07, 0.176), (0.2, 0.204)):
            ring((0, 0, z), r, 0.009, zink, linie=0.007)
        zylinder((0, 0, 0.262), 0.196, 0.008, glimm(TIEF, flackern(t, 0)), rund=0.002, linie=0)
        for i in range(9):
            a, q = TAU * i / 9 + 0.4, 0.13 + 0.04 * (i % 2)
            kugel((q * math.cos(a), q * math.sin(a), 0.285 + 0.014 * math.sin(TAU * t + i * 2)), 0.022 + 0.012 * (i % 3), glimm((KALT, KERN)[i % 2]), linie=0.007, fein=0.5)
        for s in (-1, 1):
            with teil((s * 0.23, 0, 0.25), boden=0.03):
                ring((s * 0.03, 0, -0.035), 0.045, 0.012, blech(EISEN, 0.35), dreh=(90, 0, 0), linie=KONTUR * 0.8)
        # Spirale und Kopf
        lang = 0.36 + 0.03 * (0.5 - 0.5 * math.cos(TAU * t))
        with teil((0, 0, 0.27), (0, 3 * w, 0), wucht=0.8, boden=0.12, liegt=(8, 78, 20)):
            for s in (-1, 1):
                rohr([(s * 0.035, 0, -0.02), (s * 0.035, 0, lang + 0.06)], 0.016, blech("#a4714b", 0.25), je=1, linie=KONTUR * 0.8)
            n = 96
            rohr([(0.118 * math.cos(TAU * 3.5 * i / n - 0.6), 0.118 * math.sin(TAU * 3.5 * i / n - 0.6), 0.02 + (lang - 0.02) * i / n) for i in range(n + 1)], 0.028, glimm(KALT, flackern(t, 1, 0.2)), je=1, n=12, linie=KONTUR)
            zylinder((0, 0, lang + 0.02), 0.13, 0.04, blech("#a4714b", 0.3), linie=KONTUR)
            drehform([(0.0, 0), (0.105, 0.0), (0.115, 0.03), (0.105, 0.16), (0.075, 0.2), (0.0, 0.21)], blech("#2f3038", 0.12), ort=(0, 0, lang + 0.06), linie=KONTUR)
            for s in (-1, 1):
                schlitz((s * 0.045, -0.108, lang + 0.155), 0.056, 0.028, 1.0, (0, -s * 14, 0))
            zylinder((0, 0, lang + 0.265), 0.035, 0.035, blech("#c8443a", 0.1), linie=KONTUR)
            kabel([(0, 0.02, lang + 0.29), (0.05, 0.06, lang + 0.4), (0.2, 0.1, lang + 0.38), (0.3, 0.12, lang + 0.16), (0.34 + 0.02 * w, 0.1, lang - 0.03)], 0.02)
            with gruppe((0.345 + 0.02 * w, 0.1, lang - 0.08)):
                kiste((0, 0, 0), (0.09, 0.07, 0.09), blech(GUMMI, 0), rund=0.018, linie=KONTUR)
                for s in (-1, 1):
                    rohr([(s * 0.022, 0, -0.04), (s * 0.022, 0, -0.1)], 0.009, blech("#dfe6ec", 0), je=1, linie=KONTUR * 0.8)


def schneekanone(t):
    """Weite Trommel in einer Gabel auf Kufen. Vorne dreht das Lüfterrad, ringsum sitzen Düsen, daran hängt Eis."""
    w = math.sin(TAU * t)
    lack, schnee = blech("#cf9a2a", 0.32, 3.4), stoff("#f2f8ff", schatten=0.8)
    for s in (-1, 1):
        with teil((s * 0.27, 0, 0.03), wucht=0.5, boden=0.03):
            rohr([(0, 0.34, 0), (0, 0, 0), (0, -0.28, 0), (0, -0.4, 0.05), (0, -0.44, 0.13)], 0.03, blech(STAHL, 0.3), linie=KONTUR)
            for y in (-0.17, 0.2):
                rohr([(0, y, 0), (-s * 0.08, y * 0.7, 0.16)], 0.026, blech(EISEN, 0.4), je=1, linie=KONTUR)
    with rumpf(0.16, (0, 1.2 * w, 0), 0.005 * math.cos(2 * TAU * t), kipp=(8, -12), rest=0.06):
        kiste((0, 0.02, 0), (0.46, 0.44, 0.1), blech(EISEN, 0.4), rund=0.025, unten=True, linie=KONTUR)
        kiste((0.13, -0.17, 0.1), (0.17, 0.1, 0.16), blech(RUSS, 0.2), rund=0.015, unten=True, linie=KONTUR)
        for i in range(2):
            kiste((0.13, -0.224, 0.155 + 0.055 * i), (0.11, 0.012, 0.026), glimm(KALT, flackern(t, i)), rund=0.004, linie=0.006)
        zylinder((0, 0.04, 0.09), 0.13, 0.1, blech(STAHL, 0.35), linie=KONTUR)
        with gruppe((0, 0.04, 0.18), (0, 0, -24)):
            for s in (-1, 1):
                kiste((s * 0.17, 0, 0.03), (0.34, 0.13, 0.07), blech(EISEN, 0.35), rund=0.015, linie=KONTUR)
                kiste((s * 0.335, 0, 0.0), (0.06, 0.13, 0.42), blech(EISEN, 0.35), rund=0.015, unten=True, linie=KONTUR)
                with gruppe((s * 0.35, 0, 0.35), (0, 90 * s, 0)):
                    zylinder((0, 0, 0), 0.065, 0.05, blech("#c8443a", 0.2), linie=KONTUR)
            with teil((0, 0, 0.36), (90 - 14 - 5 * w, 0, 0), wucht=0.7, boden=0.28):
                # z zeigt aus der Öffnung
                drehform([(0.0, -0.3), (0.17, -0.28), (0.24, -0.2), (0.265, -0.08), (0.265, 0.2), (0.31, 0.28), (0.31, 0.33), (0.265, 0.33), (0.245, 0.2), (0.0, 0.17)], lack, linie=KONTUR)
                for z in (-0.1, 0.13):
                    ring((0, 0, z), 0.268, 0.014, blech(EISEN, 0.3), linie=0.008)
                zylinder((0, 0, 0.172), 0.24, 0.008, glimm(TIEF, flackern(t, 0)), rund=0.001, linie=0)
                for i in range(6):
                    with gruppe((0, 0, 0.21), (0, 0, 60 * i + 30 * t)):
                        kiste((0.135, 0, 0), (0.19, 0.075, 0.014), blech("#3b414d", 0.15), rund=0.005, dreh=(28, 0, 0), linie=0.008)
                kugel((0, 0, 0.225), (0.065, 0.065, 0.055), glimm(KERN, flackern(t, 1)), linie=KONTUR, fein=0.7)
                for i in range(12):
                    a = TAU * (i + 0.5) / 12
                    kugel((0.288 * math.cos(a), 0.288 * math.sin(a), 0.335), 0.019, glimm((KERN, KALT)[i % 2], flackern(t, i)), linie=0.007, fein=0.5)
        if laeuft():
            # Schnee auf der Trommel, Zapfen unter dem Rand, Flocken in der Luft
            with gruppe((0, 0.04, 0.54), (0, 0, -24)):
                klumpen([(-0.12, 0.05, 0.25, (0.1, 0.13, 0.04)), (0.0, 0.03, 0.275, (0.13, 0.15, 0.05)), (0.12, 0.06, 0.25, (0.09, 0.12, 0.035))], schnee, koernung=0.016, linie=KONTUR)
                for x, h in ((-0.17, 0.09), (-0.09, 0.13), (0.0, 0.1), (0.1, 0.14), (0.18, 0.08)):
                    z = 0.07 - math.sqrt(0.31**2 - x * x)
                    platte([(-0.024, 0), (0.024, 0), (0, -h)][::-1], 0.03, glimm("#c8f0ff"), (x, -0.32, z), linie=KONTUR * 0.8, spitz=True)
                for i in range(9):
                    q = (i / 9 + 0.5 * t) % 1
                    kugel((0.26 * math.sin(i * 2.3) * (0.5 + q), -0.46 - 0.3 * q, 0.1 + 0.25 * math.cos(i * 1.7) * (0.5 + q)), 0.02 + 0.016 * (i % 3), schnee, linie=KONTUR * 0.8, fein=0.5)


def haken(g=1.0):
    """Kranhaken, hängt am Ursprung nach unten."""
    with gruppe(groesse=g):
        kiste((0, 0, -0.05), (0.13, 0.09, 0.13), blech("#d9a92e", 0.2), rund=0.025, linie=KONTUR)
        p = [(0, -0.1), (0, -0.17), *[(-0.0 + 0.095 * math.sin(a), -0.265 + 0.095 * math.cos(a)) for a in [math.radians(w) for w in range(20, 261, 24)]]]
        rohr([(x, 0, z) for x, z in p], [0.032, 0.036, *[0.042 - 0.0026 * i for i in range(len(p) - 2)]], blech("#c3ccd4", 0.25), je=3, linie=KONTUR, spitz=True)


def seilwinde(t):
    """Raupenschlitten mit grosser Seiltrommel, darüber ein Ausleger, an dem ein schwerer Haken pendelt."""
    w = math.sin(TAU * t)
    lack = blech("#a03a48", 0.36, 3.4)
    for s in (-1, 1):
        kette(s * 0.31, 0.74, 0.22, 0.15, t, 15)
    with rumpf(0.17, (0, 0.8 * w, 0), 0.004 * w, kipp=(6, 11), rest=0.12):
        kiste((0, 0.02, 0), (0.46, 0.7, 0.1), blech(EISEN, 0.4), rund=0.02, unten=True, linie=KONTUR)
        kiste((0, -0.33, 0.01), (0.5, 0.05, 0.13), stoff("#d9a92e"), rund=0.008, unten=True, linie=KONTUR)
        for i in range(5):
            x = -0.2 + i * 0.1
            platte([(x - 0.035, -0.05), (x + 0.005, -0.05), (x + 0.04, 0.05), (x, 0.05)], 0.006, stoff(RUSS, matt=True), (0, -0.36, 0.075), linie=0)
        # Trommel zwischen zwei Böcken
        for s in (-1, 1):
            with gruppe((s * 0.21, -0.02, 0.1), (0, 0, 90)):
                platte([(-0.24, 0), (0.24, 0), (0.09, 0.36), (-0.09, 0.36)], 0.045, lack, linie=KONTUR, rund=0.01)
        with gruppe((-0.18, -0.02, 0.31), (0, 90, 0)):
            zylinder((0, 0, 0), 0.13, 0.36, blech(RUSS, 0.1), linie=0)
            for i in range(8):
                ring((0, 0, 0.035 + 0.0415 * i), 0.165, 0.025, blech("#b9a27a" if i % 2 else "#cdb78e", 0, dreck=0.4), linie=0.007)
            for z in (0.0, 0.345):
                zylinder((0, 0, z), 0.235, 0.022, blech(STAHL, 0.35), rund=0.006, linie=KONTUR)
        with teil((0.255, -0.02, 0.31), (0, 90, 0), wucht=0.8, boden=0.05):
            with gruppe((0, 0, 0), (0, 0, 30 * t)):
                zylinder((0, 0, 0), 0.15, 0.045, blech(EISEN, 0.35), linie=KONTUR)
                for i in range(12):
                    a = TAU * i / 12
                    with gruppe((0.155 * math.cos(a), 0.155 * math.sin(a), 0.022), (0, 0, math.degrees(a))):
                        kiste((0, 0, 0), (0.05, 0.036, 0.04), blech(EISEN, 0.35), rund=0.006, linie=KONTUR * 0.8)
                kugel((0, 0, 0.05), (0.06, 0.06, 0.02), glimm(KALT, flackern(t, 1)), linie=0.008, fein=0.6)
        for s in (-1, 1):
            schlitz((s * 0.1, -0.395 + 0.03, 0.2), 0.12, 0.036, 1.0, (0, -s * 14, 0))
        kiste((0, -0.31, 0.12), (0.4, 0.09, 0.16), lack, rund=0.02, unten=True, linie=KONTUR)
        # Ausleger, schwenkt nach links vorne
        with teil((0.06, 0.24, 0.1), (0, 0, -34), wucht=0.8, boden=0.1, liegt=(80, 0, 40)):
            spitze = (0, -0.5, 0.98)
            for s in (-1, 1):
                rohr([(s * 0.15, 0, 0), spitze], [0.036, 0.028], blech("#d9a92e", 0.3), je=1, n=10, linie=KONTUR)
            for q in (0.25, 0.48, 0.7):
                b = 0.15 * (1 - q)
                rohr([(-b, -0.5 * q, 0.98 * q), (b, -0.5 * q, 0.98 * q)], 0.02, blech(EISEN, 0.3), je=1, n=8, linie=KONTUR)
            with gruppe(spitze, (0, 90, 0)):
                zylinder((0, 0, -0.035), 0.085, 0.07, blech(STAHL, 0.3), linie=KONTUR)
                zylinder((0, 0, 0.034), 0.035, 0.012, glimm(KALT, flackern(t, 2)), rund=0.002, linie=0.007)
            rohr([(0, -0.03, 0.42), (0, -0.4, 1.02)], 0.011, blech("#cdb78e", 0), je=1, n=8, linie=KONTUR * 0.7)
            with gruppe((0, -0.58, 0.96), (9 * w + 2, 4 - 12 * (0.5 - 0.5 * math.cos(TAU * t)), 0)):
                rohr([(0, 0, 0), (0, 0, -0.26)], 0.012, blech("#cdb78e", 0), je=1, n=8, linie=KONTUR * 0.7)
                with gruppe((0, 0, -0.26), (0, 0, 20)):
                    haken(1.05)


BAU = {
    "laufband": (laufband, 0.78), "presse": (presse, 0.78), "laubblaeser": (laubblaeser, 0.86), "holzspalter": (holzspalter, 0.72),
    "hochdruckreiniger": (hochdruckreiniger, 0.9), "tauchsieder": (tauchsieder, 0.88), "schneekanone": (schneekanone, 0.92), "seilwinde": (seilwinde, 0.84),
}
