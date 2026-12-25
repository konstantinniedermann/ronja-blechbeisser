"""Die 43 Kacheln der Geschichte (docs/spec-geschichte.md, Abschnitt 1).

grafik/blender.sh grafik/kacheln.py [0 bis 10 ...] [--grob] [--nur 0_3,1_2] [--ohne-orte] [--blatt]
  0 bis 10     Folge: 0 Anfang, 1 bis 9 nach dieser Karte, 10 Schluss
  --grob       halbe Auflösung, nur ins Arbeitsverzeichnis
  --nur        einzelne Kacheln
  --ohne-orte  vorhandene Hintergründe aus dem Arbeitsverzeichnis nehmen
               Mit Argumenten werden fertige Orte wiederverwendet. Wer einen Ort ändert, löscht zuerst seine Datei ort_<name>.stand
               im Arbeitsverzeichnis. Ohne Argumente entsteht alles neu
  --packen     nichts rendern, vorhandene Ebenen neu speichern
  --blatt      nur die Übersichtsblätter neu zusammensetzen
Jede Kachel hat zwei Ebenen: einen Ort (ORTE, deckend, mit Ausschnitt) und die Figuren davor (durchsichtig).
Im Manifest: bilder.geschichte_<folge>_<nr> und bilder.geschichte_<folge>_<nr>_vorn.
Das unterste Viertel liegt unter dem Text, oben rechts steht «Überspringen»: Dort gehört nichts Wichtiges hin.
"""
import json
import math
import random
import sys

import numpy as np
from PIL import Image

import karten as K
import malen
from geschichte import (
    GROB, KALT, WARM, aufnahme, aussicht, boden_aussicht, flaeche, garten, himmel, leuchte, lichterkette, maschine, stelle, streuen, talnacht, tier,
    vignette, vor_himmel, weg_vorn,
)
from packen import ASSETS, teil_schreiben

GROESSE = B, H = (1440, 720)
WEIT = (1920, 960)  # Orte in grösserer Auflösung, damit Ausschnitte scharf bleiben
ARBEIT = K.ARBEIT / "kacheln"
ORT, FIGUREN = (66, 42_000), (72, 50_000)  # Qualität und höchstens Bytes je Ebene: Alle 43 Kacheln dürfen 3 MB brauchen
HAUS = [("#d8c49c", "#74403a"), ("#cdb0a0", "#6a4a44"), ("#c4c8b8", "#7f4a3c"), ("#dcd2ba", "#5f3f40")]

NACHT = dict(himmel=(0.15, 0.18, 0.37), sonne=(0.8, 0.7, 0.95), kraft=0.8, richtung=(-0.5, 0.3, 0.7), winkel=5, satt=1.12, kontrast=1.1)
WALDNACHT = dict(himmel=(0.13, 0.19, 0.3), sonne=(0.6, 0.85, 0.95), kraft=0.95, richtung=(-0.5, 0.2, 0.8), winkel=6, satt=1.12, kontrast=1.1)
SCHNEENACHT = dict(himmel=(0.13, 0.165, 0.36), sonne=(0.75, 0.75, 1.0), kraft=0.9, richtung=(-0.5, -0.3, 0.7), winkel=5, satt=1.1, kontrast=1.12, nacht=(0.85, 0.92, 1.0))
MORGEN = dict(himmel=(0.36, 0.4, 0.56), sonne=(1.0, 0.76, 0.5), kraft=3.0, richtung=(-0.75, 0.25, 0.42), winkel=3, satt=1.08, kontrast=1.06, nacht=(0.86, 0.9, 1.0))
TALNACHT = dict(himmel=(0.075, 0.105, 0.22), sonne=(0.45, 0.62, 1.0), kraft=0.7, richtung=(-0.5, 0.5, 0.6), winkel=4, satt=1.08, kontrast=1.08)

STERNENHIMMEL = himmel([(0, "#141a3a"), (0.35, "#262f5c"), (0.55, "#3f4470"), (1, "#40405a")], 110, 5, [(0.6, 0.3, "#2f3a62", 0), (0.62, 0.12, "#1f3440", 0)])
WALDHIMMEL = himmel([(0, "#101c30"), (0.4, "#1c3040"), (0.7, "#2a4448"), (1, "#24362e")], 60, 8, [(0.62, 0.25, "#1a3036", 0), (0.68, 0.12, "#152a2c", 0)])
BERGHIMMEL = himmel([(0, "#141a3a"), (0.35, "#2c3566"), (0.6, "#4a4a7a"), (1, "#46506a")], 130, 7, [(0.55, 0.45, "#3a4272", 0.09), (0.62, 0.22, "#2c3560", 0.0)])
MORGENHIMMEL = himmel([(0, "#6f8fc8"), (0.3, "#b8b4d8"), (0.48, "#f4c09a"), (0.6, "#ffe0a8"), (1, "#c8b8c0")], 0, 11, [(0.58, 0.42, "#8a94c0", 0.12), (0.62, 0.2, "#7480a8", 0.0)])


# --- Orte ---------------------------------------------------------------------------------------
# Jeder Ort: (Kamera, bauen(), Lampen, Stimmung, Himmel, übermalen(feld, punkt) oder None)

def gras_dicht(n=90, frei=lambda x, y: True, farben=("#4f8a3c", "#5f9a42", "#6da24a"), start=3):
    import kulisse as ku

    r = random.Random(start)
    streuen(lambda i: ku.gras(0.26, farben[i % 3], i % 5), [(x, y, r.uniform(0.6, 1.05)) for x, y in ((r.uniform(-5.5, 5.5), r.uniform(-3.4, 3.2)) for _ in range(n)) if frei(x, y)])


def pflaster(farben=("#8a847c", "#7d7770", "#969088", "#746e68")):
    from formen import kiste, stoff

    flaeche("#77716c", "#827b74", 0.0, 1.2)
    r = random.Random(2)
    for i in range(18):
        for k in range(15):
            kiste((-6.6 + i * 0.76 + (0.38 if k % 2 else 0), -4.6 + k * 0.6, 0.0), (0.7, 0.55, 0.04), stoff(farben[r.randrange(4)], matt=True), rund=0.03, linie=0.008)


def haeuser(orte):
    import kulisse as ku

    for i, (x, y, g, art) in enumerate(orte):
        stelle(lambda: ku.fachwerk(1.2, 1.5, *HAUS[art % 4], i + 1), (x, y, 0), 0, g)


def laternen(orte, g=1.7):
    import kulisse as ku

    for x, y, an in orte:
        stelle(lambda: ku.laterne(1.05, an), (x, y, 0), 0, g)


def tannen(orte, schnee=0.0, farben=("#2f6a4e", "#2a5f4c")):
    import kulisse as ku

    for i, (x, y, g) in enumerate(orte):
        stelle(lambda i=i: ku.tanne(2.0, farben[i % 2], i % 5 + 1, schnee), (x, y, 0), i * 50, g)


def ort_garten():
    flaeche("#5d9440", "#6da24a", 0.0, 0.6)
    weg_vorn("#ab8558", "#c29c6a")
    garten()
    lichterkette([(-4.4, 2.0), (-1.5, 2.5), (1.5, 2.5), (4.4, 2.0)], 2.25, 6)
    laternen([(-3.7, 0.0, True), (3.7, 0.0, True)])
    gras_dicht(90, lambda x, y: abs(x) > 1.9)


def ort_pass():
    """Oben am Pass: das alte Werk."""
    import kulisse as ku
    from formen import kiste, platte, stoff

    flaeche("#aab6d0", "#bcc8de", 0.0, 0.5, 0.05, 2)
    platte([(1.2, 3.2), (0.9, 0.6), (-1.4, -1.6), (-5.5, -2.7), (-5.5, -4.6), (0.6, -2.6), (2.9, 0.3), (2.8, 3.2)], 0.03, stoff("#6c6a78", matt=True, muster=("flecken", "#7a7886", 1.5, 0.5)), (0, 0, 0.03), (90, 0, 0), linie=0.012)
    stelle(lambda: ku.halle(2.4, 1.3, 1.4), (2.0, 4.3, 0), 0, 1.75)
    stelle(lambda: ku.halle(1.8, 1.6, 1.3), (5.0, 4.9, 0), 0, 1.7)
    stelle(lambda: ku.halle(1.8, 1.6, 1.3), (-1.4, 5.4, 0), 0, 1.5)
    kiste((2.0, 3.05, 0.62), (1.15, 0.1, 1.24), ku.kalt("#8feaff", 6.0), rund=0.01, linie=0.03)
    for s in (-1, 1):
        kiste((2.0 + s * 0.95, 2.9, 0.62), (0.7, 0.08, 1.3), stoff("#4e5662", muster=("streifen", "#3f4652", 9, 0, 0.2)), rund=0.01, linie=0.02)
    for x, y, g in ((0.4, 5.9, 1.7), (3.6, 6.2, 1.9), (5.6, 6.4, 1.6)):
        stelle(lambda: ku.schlot(2.6, 0.26), (x, y, 0), 0, g)
    for i, (x, y, g) in enumerate(((-4.2, 8.0, 1.9), (-6.6, 7.0, 2.0), (-8.6, 6.0, 2.0))):
        stelle(lambda i=i: ku.fels_gross(1.8, 1.0, i + 1), (x, y, 0), i * 25, g)
    stelle(lambda: ku.kessel(), (4.35, 2.3, 0), 0, 1.3)
    stelle(lambda: ku.schrott(1), (-0.9, 3.1, 0), 20, 1.2)
    stelle(lambda: ku.zahnrad(), (3.6, 0.6, 0), -20, 1.3)
    for x in (-3.4, -2.1):
        stelle(lambda: ku.gitterzaun(), (x, 2.6, 0), 0, 1.1)
    tannen(((-4.6, 0.6, 1.5), (-3.9, 2.9, 1.5), (-5.4, 2.4, 1.8), (4.4, -1.2, 1.35), (5.0, 0.6, 1.6)), 1.0, ("#2f5f60", "#2a5558"))
    r = random.Random(1)
    streuen(lambda i: ku.schneehaufen(0.9, 0.2, i % 4), [(r.uniform(-4.5, 4.5), r.uniform(-3.5, 2.4), r.uniform(0.6, 1.0)) for _ in range(12)])
    streuen(lambda i: ku.felsen(0.6, 0.42, "#78808f", i % 4, schnee=True), [(-3.0, -0.4, 0.9), (3.3, -2.2, 1.0), (-2.8, -3.4, 0.9)])


def passhimmel(b, h):
    a = BERGHIMMEL(b, h)
    r = random.Random(5)
    for x, y in ((0.52, 0.06), (0.735, 0.0), (0.87, 0.06)):
        for i in range(16):
            leuchte(a, (x - i * i * 0.0012 + r.uniform(-0.004, 0.004)) * b, (y + 0.12 - i * 0.02) * h, (0.012 + i * 0.0026) * b, (0.3, 0.42, 0.55), 0.14 * (1 - i / 17))
    return np.clip(a, 0, 1)


def ort_strasse():
    import kulisse as ku

    pflaster()
    haeuser(((-4.5, 3.2, 1.75, 0), (-2.25, 3.6, 1.75, 1), (0.0, 3.8, 1.75, 2), (2.2, 3.6, 1.75, 3), (4.5, 3.2, 1.75, 1)))
    laternen(((-3.3, 1.5, True), (-0.2, 1.5, False), (3.1, 1.5, False)))
    stelle(lambda: ku.handkarren(), (-3.9, 0.4, 0), 10, 1.2)
    stelle(lambda: ku.fass(), (-2.1, 2.0, 0), 0, 1.4)
    stelle(lambda: ku.kistenstapel(), (4.2, 1.3, 0), 0, 1.3)
    stelle(lambda: ku.kuebel(), (-4.3, -1.4, 0), 0, 1.4)


def ort_tal():
    import kulisse as ku

    aussicht()
    stelle(lambda: ku.laterne(0.95, True, stil_="haken"), (3.2, 0.3, 0.0), 180, 2.5)


def baeume(orte, farben, frucht=None):
    import kulisse as ku

    for i, (x, y, g) in enumerate(orte):
        stelle(lambda i=i: ku.baum(1.9, farben[i % len(farben)], i % 6 + 1, frucht=frucht[i % len(frucht)] if frucht else None), (x, y, 0), i * 70, g)


def ort_obst():
    """Obstwiese, in Schlangenlinien gemäht."""
    import kulisse as ku

    flaeche("#5f8f40", "#6f9d48", 0.0, 0.6)
    bahn("#8fae58", "#9ab862", [(-4.6 + 1.15 * i + 0.0, 3.4 if i % 2 else -0.4) for i in range(9)], 0.42)
    stelle(ku.scheune, (-3.7, 6.6, 0), 12, 1.7)
    baeume(((-0.9, 6.6, 1.7), (1.4, 5.8, 1.75), (3.9, 6.2, 1.8), (6.2, 5.0, 1.8), (-6.8, 5.4, 1.8), (5.0, 2.9, 1.45), (-5.2, 2.4, 1.4)), ("#4f8a3e", "#6d9440", "#5c8c3c"), ("#d8402f", "#e8862f"))
    for x in range(6):
        stelle(lambda: ku.zaun(1.2, 0.5, "#a98a66"), (-1.6 + x * 1.7, 4.4, 0), 0, 1.4)
    stelle(lambda: ku.heuballen(), (-3.2, 2.9, 0), 0, 1.5)
    stelle(lambda: ku.heuballen(), (-2.1, 3.5, 0), 20, 1.4)
    stelle(ku.bienenstoecke, (3.3, 3.5, 0), 0, 1.4)
    laternen(((-3.9, 0.6, True), (3.9, 1.2, True)))
    gras_dicht(60, lambda x, y: y < -0.9 or y > 3.4, ("#5f9440", "#6f9d48", "#527f38"))


def bahn(farbe, hell, punkte, breite, z=0.012):
    """Weicher Streifen am Boden durch die Punkte."""
    from formen import stoff, tuch
    from geschichte import rund

    p = rund(punkte, 10)

    def auf(u, v):
        i = min(len(p) - 2, int(u * (len(p) - 1)))
        t = u * (len(p) - 1) - i
        x, y = (p[i][k] + (p[i + 1][k] - p[i][k]) * t for k in (0, 1))
        dx, dy = p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]
        q = math.hypot(dx, dy) or 1
        return (x - dy / q * breite * (v - 0.5), y + dx / q * breite * (v - 0.5), z)
    tuch(auf, stoff(farbe, matt=True, muster=("flecken", hell, 1.6, 0.5)), 0.004, nu=len(p) * 2, nv=2, linie=0)


WALDGRUEN = ("#2f6a4e", "#2a5f4c", "#356f4a")


def ort_wald():
    """Hohlweg im Wald, tiefe Reifenspuren führen hinein."""
    import kulisse as ku

    flaeche("#47603a", "#55692f", 0.0, 0.7)
    mitte = [(0.4, -6), (0.1, -3), (-0.2, 0), (0.3, 2.5), (1.2, 5), (1.0, 8)]
    bahn("#7d6248", "#8d7052", mitte, 2.6)
    for s in (-0.55, 0.55):
        bahn("#4a3628", "#57412f", [(x + s, y) for x, y in mitte], 0.3, 0.02)
    tannen(((-5.4, 3.0, 1.9), (-3.6, 4.6, 2.0), (-1.9, 6.2, 2.0), (-0.4, 8.4, 2.0), (2.6, 7.2, 2.1), (3.9, 4.8, 2.0), (5.6, 3.2, 1.9), (1.4, 10.0, 2.2), (-6.6, 5.6, 2.2), (6.6, 6.0, 2.2), (-3.0, 8.4, 2.2), (4.6, 8.6, 2.3)), 0.0, WALDGRUEN)
    baeume(((-4.4, 2.1, 1.3), (5.0, 1.9, 1.35)), ("#8a7a34", "#a8622e"))
    for x, y, w, g in ((-2.5, 2.4, 14, 1.7), (-2.9, 0.9, 20, 1.4), (2.7, 2.6, -14, 1.7), (3.1, 1.0, -20, 1.4)):
        stelle(lambda: ku.wurzelbank(1.5, 0.55, int(x * 3) % 5), (x, y, 0), w, g)
    streuen(lambda i: ku.farn(0.5, ("#5a8a3c", "#4c7a38")[i % 2], i % 4), [(-3.6, -0.6, 1.2), (-2.6, -1.8, 1.1), (3.4, -0.7, 1.2), (2.8, -2.0, 1.1), (-4.4, -2.2, 1.2), (4.3, -2.4, 1.2), (-2.0, 3.4, 1.2), (2.4, 3.8, 1.2)])
    streuen(lambda i: ku.pilze(start=i), [(-2.2, -0.8, 1.2), (3.9, -1.4, 1.2)])
    stelle(lambda: ku.moosfels(1.0, 0.8, 2), (-4.0, 0.0, 0), 0, 1.4)
    stelle(lambda: ku.laterne(1.05, True, stil_="haken"), (2.35, 0.7, 0), 180, 1.75)


def spaene(x, y, r, n, start=0, hoch=0.35):
    """Haufen aus Holzspänen."""
    from formen import kiste, stein, stoff

    z = random.Random(start)
    farben = [stoff(q, matt=True) for q in ("#d8b478", "#c89c60", "#e4c890", "#b88a50")]
    stein((x, y, -0.05), (2.0 * r, 1.5 * r, hoch), stoff("#c8a066", matt=True, muster=("flecken", "#d8b47c", 5, 0.5)), start + 1, linie=0.02, kantig=0.12)
    for _ in range(n):
        w, q = z.uniform(0, 6.28), z.random() ** 0.6
        kiste((x + q * r * 1.25 * math.cos(w), y + q * r * 0.95 * math.sin(w), max(0.02, hoch * (1 - q * q) * 0.95)), (0.16, 0.07, 0.025), z.choice(farben), rund=0.004, dreh=(z.uniform(-30, 30), z.uniform(-30, 30), z.uniform(0, 180)), linie=0.006)


def ort_lichtung():
    """Lichtung voller Späne, der Weg teilt sich."""
    import kulisse as ku

    flaeche("#54773c", "#64843e", 0.0, 0.6)
    bahn("#8d7052", "#9a7c5c", [(0.0, -6), (0.0, -2.5), (-1.1, 0.4), (-3.2, 2.6), (-6, 4)], 1.5)
    bahn("#8d7052", "#9a7c5c", [(0.0, -6), (0.0, -2.5), (1.1, 0.4), (3.2, 2.6), (6, 4)], 1.5, 0.014)
    tannen(((-6.2, 5.4, 2.0), (-4.4, 6.6, 2.1), (-0.9, 7.4, 2.1), (0.9, 8.0, 2.2), (4.6, 6.8, 2.1), (6.4, 5.2, 2.0), (-2.6, 8.4, 2.2), (2.8, 8.6, 2.2)), 0.0, WALDGRUEN)
    baeume(((-2.7, 6.4, 1.7), (2.7, 6.4, 1.7), (-5.6, 2.6, 1.4), (5.7, 2.4, 1.4)), ("#a8862e", "#b0602c", "#7f8a34"))
    for i, (x, y) in enumerate(((-0.6, 3.6), (0.9, 4.4), (-1.8, 4.6), (2.0, 3.4), (0.2, 5.6))):
        stelle(ku.wurzelstock, (x, y, 0), i * 60, 1.35)
    stelle(lambda: ku.stamm_liegend(2.2, 0.2), (3.5, 0.9, 0), -18, 1.3)
    spaene(-3.1, 0.7, 0.85, 90, 1)
    spaene(0.2, 2.3, 1.0, 110, 2, 0.42)
    spaene(3.0, 3.2, 0.7, 60, 3)
    laternen(((-3.95, -0.3, True), (4.0, -0.4, True)))
    gras_dicht(60, lambda x, y: abs(x) > 1.6 and y < 0)


def wasserband(punkte, breite, start=0):
    bahn("#6f6a58", "#7c7662", punkte, breite + 0.5, 0.01)
    bahn("#2f6f9c", "#3f86b0", punkte, breite, 0.018)
    from formen import rohr, stoff

    r = random.Random(start)
    hell = stoff("#a8d8ec", matt=True)
    for _ in range(26):
        i = r.randrange(len(punkte) - 1)
        t, q = r.random(), r.uniform(-0.42, 0.42) * breite
        x, y = (punkte[i][k] + (punkte[i + 1][k] - punkte[i][k]) * t for k in (0, 1))
        l = r.uniform(0.15, 0.4)
        rohr([(x - l, y + q, 0.03), (x, y + q + 0.03, 0.03), (x + l, y + q, 0.03)], 0.011, hell, je=4, n=6, linie=0)


def ort_furt():
    """Bach mit Furt, Steg und Boot."""
    import kulisse as ku

    flaeche("#558a42", "#64984a", 0.0, 0.6)
    bahn("#a08466", "#ae9272", [(-0.6, -6), (-0.5, -1), (0.2, 2), (0.6, 5), (1.6, 8)], 1.5)
    wasserband([(-7.5, 2.0), (-3, 1.5), (0.2, 1.9), (3.5, 1.4), (7.5, 1.9)], 1.7)
    streuen(lambda i: ku.felsen(0.5, 0.34, "#868a90", i % 4), [(-0.9, 1.2, 0.9), (-0.8, 2.6, 0.9), (1.2, 1.2, 0.9), (1.3, 2.7, 0.9), (-2.9, 0.4, 1.1), (4.0, 0.3, 1.1)])
    stelle(lambda: ku.boot(), (3.0, 1.5, 0), 12, 1.5)
    stelle(lambda: ku.steg(1.2), (4.7, 1.2, 0), 0, 1.5)
    for i, (x, y, g) in enumerate(((-4.6, 4.4, 1.7), (3.8, 4.8, 1.8), (-7.0, 5.6, 1.8), (6.8, 5.0, 1.8))):
        stelle(lambda i=i: ku.weide(2.0, ("#7f9f48", "#6f9444")[i % 2], i), (x, y, 0), i * 40, g)
    baeume(((-2.2, 6.4, 1.7), (1.9, 7.4, 1.7), (-0.2, 8.6, 1.8)), ("#4f8a3e", "#5c8c3c"))
    streuen(lambda i: ku.schilf(0.8, i % 4), [(-3.7, 0.7, 1.4), (-5.0, 2.8, 1.5), (2.0, 2.9, 1.4), (5.4, 2.7, 1.5), (-2.0, 2.8, 1.2)])
    stelle(ku.ente, (-2.4, 1.6, 0.02), 0, 1.3)
    laternen(((-3.9, -0.5, True), (4.0, -0.5, True)))
    gras_dicht(70, lambda x, y: y < 0.3 and abs(x + 0.5) > 1.0)


def ort_muehle():
    import kulisse as ku

    flaeche("#558a42", "#64984a", 0.0, 0.6)
    stelle(ku.muehle, (-1.7, 4.6, 0), 8, 1.75)
    wasserband([(-7.5, 2.2), (-2.5, 2.0), (1.5, 2.2), (7.5, 1.8)], 1.7, 2)
    stelle(ku.muehlrad, (0.4, 3.1, -0.3), 0, 1.7)
    for i, (x, y, g) in enumerate(((3.4, 5.2, 1.9), (-5.6, 4.6, 1.8), (6.2, 4.6, 1.8))):
        stelle(lambda i=i: ku.weide(2.0, ("#7f9f48", "#6f9444")[i % 2], i), (x, y, 0), i * 40, g)
    baeume(((1.6, 7.6, 1.8), (5.0, 7.6, 1.8), (-4.0, 8.0, 1.8)), ("#4f8a3e", "#5c8c3c"))
    stelle(ku.saecke, (-3.7, 0.7, 0), 0, 1.7)
    stelle(ku.muehlstein, (-2.7, 0.9, 0), 0, 1.6)
    streuen(lambda i: ku.schilf(0.8, i % 4), [(-5.0, 1.0, 1.5), (4.6, 0.9, 1.5), (2.8, 3.2, 1.4)])
    laternen(((-4.1, -0.5, True), (4.0, -0.4, True)))
    gras_dicht(70, lambda x, y: y < 0.8)


MARKT = ((-3.5, 1.2, True), (-1.2, 2.4, True), (1.5, 2.4, False), (3.6, 1.2, False))


def ort_markt():
    """Marktplatz: Links brennen die Laternen, rechts sind sie schon aus."""
    import kulisse as ku

    pflaster(("#9a8c7a", "#8d806e", "#a49684", "#847864"))
    haeuser(((-4.7, 4.0, 1.75, 1), (-2.4, 4.6, 1.75, 3), (0.0, 4.9, 1.75, 0), (2.4, 4.6, 1.75, 2), (4.7, 4.0, 1.75, 1)))
    stelle(ku.brunnen, (0.2, 2.9, 0), 0, 1.35)
    stelle(lambda: ku.marktstand("#a8443a", 0), (-2.7, 2.9, 0), 6, 1.35)
    stelle(lambda: ku.marktstand("#3f6f8a", 1), (3.0, 2.9, 0), -6, 1.35)
    laternen(MARKT)
    stelle(lambda: ku.kistenstapel(), (4.4, 0.4, 0), 0, 1.2)
    stelle(lambda: ku.kuebel(), (-4.3, 0.2, 0), 0, 1.4)


def ort_gassen(an=False):
    """Drei Gassen in der Altstadt."""
    import kulisse as ku

    pflaster(("#7a7680", "#6f6b76", "#858189", "#66626e"))
    for i, (x, y, w, g, art) in enumerate(((-4.2, 1.4, 30, 1.9, 0), (4.2, 1.4, -30, 1.9, 1), (-1.75, 5.2, 0, 1.75, 2), (1.75, 5.2, 0, 1.75, 3), (-5.4, 6.0, 0, 1.9, 1), (5.4, 6.0, 0, 1.9, 0), (-3.4, 8.6, 0, 1.9, 3), (3.4, 8.6, 0, 1.9, 2))):
        stelle(lambda: ku.fachwerk(1.2, 1.5, *HAUS[art], i + 1), (x, y, 0), w, g)
    stelle(lambda: ku.turm(), (0.0, 9.6, 0), 0, 2.1)
    laternen(((-2.5, 2.7, True), (2.5, 2.7, an), (0.0, 5.0, an)))
    stelle(ku.fass, (-2.9, 0.9, 0), 0, 1.4)
    stelle(lambda: ku.kuebel(), (2.9, 0.9, 0), 0, 1.4)


def ort_berg():
    """Passstrasse im Schnee, hinten das Werk."""
    import kulisse as ku

    flaeche("#aab6d0", "#bcc8de", 0.0, 0.5, 0.05, 2)
    bahn("#6c6a78", "#7a7886", [(-0.8, -6), (-0.6, -2), (0.4, 1), (-0.6, 3.6), (0.9, 6.2), (0.4, 9)], 2.0, 0.06)
    for i, (x, y, g) in enumerate(((-4.9, 4.8, 1.8), (4.8, 4.4, 1.8), (-3.2, 7.6, 1.7), (3.6, 7.4, 1.7), (-7.2, 3.0, 2.0), (7.2, 3.0, 2.0))):
        stelle(lambda i=i: ku.fels_gross(1.8, 1.6, i), (x, y, 0), i * 25, g)
    tannen(((-3.4, 3.4, 1.4), (3.2, 3.6, 1.4), (-5.6, 1.6, 1.6), (5.4, 1.2, 1.6)), 1.0, ("#2f5f60", "#2a5558"))
    tannen(((-4.4, 11.0, 1.7), (-3.2, 10.0, 1.6), (-2.2, 11.5, 1.6), (2.0, 11.0, 1.6), (3.1, 10.2, 1.7), (4.3, 11.4, 1.7), (-5.8, 10.4, 1.8), (5.8, 10.4, 1.8)), 1.0, ("#2f5f60", "#2a5558"))
    for x, y in ((-1.8, 1.7), (1.7, 1.9), (-1.5, 3.7), (1.2, 4.1), (-0.5, 5.8), (2.1, 5.6)):
        stelle(ku.stangen, (x, y, 0), 0, 1.5)
    r = random.Random(4)
    streuen(lambda i: ku.schneehaufen(0.9, 0.22, i % 4), [(x, y, r.uniform(0.7, 1.1)) for x, y in ((r.uniform(-5, 5), r.uniform(-3.4, 3)) for _ in range(22)) if abs(x + 0.2) > 1.5])
    stelle(lambda: ku.laterne(1.05, True, stil_="haken"), (3.0, 0.3, 0), 180, 1.75)


def berghimmel_werk(b, h):
    from geschichte import werk_fern

    a = BERGHIMMEL(b, h)
    werk_fern(a, 0.53 * b, 0.4 * h, 0.17 * b)
    return np.clip(a, 0, 1)


def ort_hof(an=True):
    """Hof des Werks. Vorne ist Platz für das Werk selbst, das auf Beinen steht."""
    import kulisse as ku
    from formen import stein, stoff

    alt = ku.kalt
    if not an:
        ku.kalt = lambda farbe="#7fe0f4", staerke=4.0: stoff("#2c3a4a", matt=True)
    try:
        flaeche("#8a90a4" if an else "#b8bccb", "#a4acc0" if an else "#ccd2e0", 0.0, 0.6, 0.04, 3)
        for x, y, g in ((-3.9, 5.2, 1.8), (0.3, 6.6, 1.8), (4.3, 5.4, 1.8)):
            stelle(lambda: ku.halle(2.2, 1.3, 1.3), (x, y, 0), 0, g)
        for x, y, g in ((-2.2, 8.0, 1.7), (2.4, 8.2, 1.9), (6.0, 7.6, 1.7)):
            stelle(lambda: ku.schlot(2.6, 0.26), (x, y, 0), 0, g)
        stelle(lambda: ku.kessel(), (-4.6, 2.2, 0), 0, 1.4)
        stelle(lambda: ku.kessel(), (4.8, 2.0, 0), 0, 1.4)
        for x in (-2.6, 2.7):
            stelle(lambda: ku.rohrleitung(1.8, 0.6), (x, 3.4, 0), 0, 1.4)
        stelle(lambda: ku.zahnrad(), (3.7, 0.7, 0), -20, 1.3)
        stelle(lambda: ku.schrott(2), (-3.8, 0.5, 0), 20, 1.3)
        r = random.Random(6)
        streuen(lambda i: ku.schneehaufen(0.9, 0.2, i % 4), [(r.uniform(-5, 5), r.uniform(-3.5, 2.6), r.uniform(0.6, 1.0)) for _ in range(12)])
    finally:
        ku.kalt = alt


def ort_heimweg():
    """Die Dorfstrasse, alle Laternen brennen wieder."""
    import kulisse as ku

    pflaster()
    haeuser(((-4.5, 3.4, 1.75, 0), (-2.25, 3.8, 1.75, 3), (0.0, 4.0, 1.75, 1), (2.2, 3.8, 1.75, 2), (4.5, 3.4, 1.75, 0)))
    laternen(((-3.4, 1.7, True), (-1.1, 1.9, True), (1.2, 1.9, True), (3.5, 1.7, True)))
    stelle(lambda: ku.kuebel(), (-2.3, 2.4, 0), 0, 1.4)
    stelle(lambda: ku.kuebel("#e6c65a", 2), (2.4, 2.4, 0), 0, 1.4)


NAH = ((0.0, -9.0, 1.55), (0.0, 0, 1.3), 44)
GARTENLICHT = [(-3.7, 1.8, 2.1, 25, WARM), (-1.2, 2.2, 2.0, 25, WARM), (1.2, 2.2, 2.0, 25, WARM), (3.7, 1.8, 2.1, 25, WARM), (-3.6, -0.3, 1.8, 80, WARM), (3.6, -0.3, 1.8, 80, WARM), (-1.5, -6.0, 2.2, 210, (1.0, 0.8, 0.6)), (-3.4, 4.2, 1.2, 60, WARM)]
TALLICHT = [(2.85, -0.9, 2.5, 60, WARM), (2.6, -2.6, 1.9, 70, WARM), (0.9, -2.6, 1.8, 22, WARM)]

ORTE = {
    "garten": (NAH, ort_garten, GARTENLICHT, NACHT, STERNENHIMMEL),
    "pass": (((-0.4, -9.4, 2.3), (0.1, 0, 1.55), 42), ort_pass, [(2.0, 2.4, 0.9, 260, KALT), (0.4, -0.6, 2.6, 60, KALT), (4.4, 1.4, 1.4, 60, KALT)], SCHNEENACHT, passhimmel),
    "strasse": (((0.0, -9.4, 2.2), (0.0, 0, 1.5), 44), ort_strasse, [(-3.3, 1.0, 1.75, 150, WARM), (-3.3, -1.0, 1.4, 40, WARM), (1.2, -1.8, 1.4, 70, KALT)], NACHT, STERNENHIMMEL),
    "tal": (((0.0, -9.0, 2.5), (0.0, 0, 1.62), 46), ort_tal, TALLICHT, TALNACHT, talnacht),
    "obst": (NAH, ort_obst, [(-3.8, 0.3, 1.8, 80, WARM), (3.8, 0.9, 1.8, 70, WARM), (0.0, -6.0, 2.4, 170, (1.0, 0.82, 0.64)), (-3.4, 5.2, 1.0, 60, WARM)], NACHT, STERNENHIMMEL),
    "wald": (NAH, ort_wald, [(1.9, 0.3, 1.75, 90, WARM), (-0.5, -6.0, 2.4, 190, (1.0, 0.86, 0.68)), (0.8, 5.0, 1.6, 90, (0.5, 0.8, 0.8))], WALDNACHT, WALDHIMMEL),
    "lichtung": (NAH, ort_lichtung, [(-3.85, -0.6, 1.8, 90, WARM), (3.9, -0.7, 1.8, 90, WARM), (0.0, -6.0, 2.4, 170, (1.0, 0.84, 0.66)), (0.0, 4.4, 2.2, 90, (0.7, 0.85, 0.8))], WALDNACHT, WALDHIMMEL),
    "furt": (NAH, ort_furt, [(-3.8, -0.8, 1.8, 90, WARM), (3.9, -0.8, 1.8, 90, WARM), (0.0, -6.0, 2.4, 170, (1.0, 0.84, 0.66)), (0.5, 3.6, 2.0, 80, (0.6, 0.8, 1.0))], NACHT, STERNENHIMMEL),
    "muehle": (NAH, ort_muehle, [(-4.0, -0.8, 1.8, 90, WARM), (3.9, -0.7, 1.8, 90, WARM), (0.0, -6.0, 2.4, 170, (1.0, 0.84, 0.66)), (-1.7, 2.8, 1.4, 28, WARM)], NACHT, STERNENHIMMEL),
    "markt": (((0.0, -9.2, 2.0), (0.0, 0, 1.4), 44), ort_markt, [(-3.4, 0.9, 1.8, 130, WARM), (-1.1, 2.0, 1.8, 110, WARM), (-1.8, -5.0, 2.4, 120, (1.0, 0.8, 0.6))], NACHT, STERNENHIMMEL),
    "gassen": (((0.0, -9.2, 1.8), (0.0, 0, 1.4), 44), ort_gassen, [(-2.4, 2.3, 1.8, 110, WARM), (-1.8, -5.0, 2.4, 130, (1.0, 0.8, 0.6))], NACHT, STERNENHIMMEL),
    "gassen_hell": (((0.0, -9.2, 1.8), (0.0, 0, 1.4), 44), lambda: ort_gassen(True), [(-2.4, 2.3, 1.8, 110, WARM), (2.4, 2.3, 1.8, 110, WARM), (0.0, 4.6, 1.8, 90, WARM), (0.0, -5.0, 2.4, 140, (1.0, 0.8, 0.6))], NACHT, STERNENHIMMEL),
    "berg": (((0.0, -9.2, 1.9), (0.0, 0, 1.4), 44), ort_berg, [(2.6, -0.1, 1.8, 100, WARM), (-1.0, -6.0, 2.4, 130, (1.0, 0.84, 0.7)), (0.4, 7.0, 2.4, 160, KALT)], SCHNEENACHT, berghimmel_werk),
    "hof": (((0.0, -9.2, 1.8), (0.0, 0, 1.45), 42), ort_hof, [(0.0, 3.4, 1.6, 200, KALT), (-3.8, 1.0, 1.6, 50, KALT), (0.5, -6.0, 2.4, 130, (1.0, 0.82, 0.66))], SCHNEENACHT, passhimmel),
    "hof_morgen": (((0.0, -9.2, 1.8), (0.0, 0, 1.45), 42), lambda: ort_hof(False), [], MORGEN, MORGENHIMMEL),
    "tal_dampf": (((0.0, -9.0, 2.5), (0.0, 0, 1.62), 46), ort_tal, TALLICHT, TALNACHT, lambda b, h: talnacht(b, h, True)),
    "tal_zurueck": (((0.0, -9.0, 2.5), (0.0, 0, 1.62), 46), ort_tal, TALLICHT, TALNACHT, lambda b, h: talnacht(b, h, werk=False)),
    "heimweg": (((0.0, -9.2, 2.0), (0.0, 0, 0.8), 44), ort_heimweg, [(x, y - 0.4, 1.8, 90, WARM) for x, y in ((-3.4, 1.7), (-1.1, 1.9), (1.2, 1.9), (3.5, 1.7))] + [(0.0, -5.0, 2.4, 120, (1.0, 0.8, 0.6))], NACHT, STERNENHIMMEL),
}


# --- Figuren ------------------------------------------------------------------------------------

DAZU = []  # zusätzliche Lampen der laufenden Kachel, nur auf den Figuren
FUSS = []  # Schattenflecken der laufenden Kachel: (x, y, z, Halbmesser)


def T(name, pose, x, y, dreh, g, phase=0.1, z=0.02, zubehoer=None, schatten=0.24, **ueber):
    tier(name, pose, (x, y, z), dreh, g, phase, zubehoer, **ueber)
    if schatten:
        FUSS.append((x, y, z, g * schatten))


def M(name, x, y, dreh, g, t=0.0, tot=None, z=0.03, schatten=0.42, **mehr):
    maschine(name, (x, y, z), dreh, g, t, tot, **mehr)
    if schatten:
        FUSS.append((x, y, 0.02 if z < 0.5 else 0.02, g * schatten))


def K_(fn, x, y, dreh=0.0, g=1.0, z=0.0, schatten=0.0):
    """Kulisse vor dem Ort."""
    stelle(fn, (x, y, z), dreh, g)
    if schatten:
        FUSS.append((x, y, z + 0.02, g * schatten))


def f0_2():
    for n, x, y, w, g, t in (("mikrowelle", 0.6, 0.9, -38, 2.8, 0.2), ("boiler", 3.3, 1.0, -30, 2.3, 0.5), ("toaster", -1.6, 0.5, -46, 2.7, 0.1), ("waschmaschine", 2.2, 0.0, -34, 2.3, 0.4), ("toaster", 0.1, -0.5, -40, 2.7, 0.6)):
        M(n, x, y, w, g, t)


def sog(quellen, ziel, start=4):
    """Licht wird aus Laternen und Fenstern in eine Maschine gezogen."""
    def male(a, punkt):
        r = random.Random(start)
        zx, zy = punkt(*ziel)
        m = a.shape[1] / 1920
        for k, q in enumerate(quellen):
            x, y = punkt(*q)
            for _ in range(3):
                bx, by = (x + zx) / 2 + r.uniform(-60, 60) * m, min(y, zy) - r.uniform(20, 130) * m
                for i in range(150):
                    t = i / 150
                    u, v = (1 - t) ** 2 * x + 2 * t * (1 - t) * bx + t * t * zx, (1 - t) ** 2 * y + 2 * t * (1 - t) * by + t * t * zy
                    leuchte(a, u + 5 * m * math.sin(i * 0.3 + k), v, (3 + 5 * (1 - t)) * m, (1.0, 0.68, 0.28), 0.13)
                    if r.random() < 0.09:
                        leuchte(a, u + r.uniform(-16, 16) * m, v + r.uniform(-16, 16) * m, r.uniform(1.6, 3.4) * m, (1.0, 0.85, 0.5), 0.8)
    return male


def f0_3():
    T("ronja", "stand", 0.25, -0.9, -80, 2.9, kopf=(4, 2, 0))
    T("gaius", "stand", -1.6, -0.1, -64, 2.55)
    T("hera", "wache", 1.95, -0.3, -112, 2.45, 0.2, zubehoer=["geschirr", "ball"])


def f0_4():
    T("hera", "wurf", -2.0, -0.6, -28, 2.7, 0.62)
    T("gaius", "stand", 0.95, -0.3, -8, 2.35, 0.0)
    M("toaster", 2.75, 0.3, -66, 3.0, 0.3)
    import kulisse as ku

    K_(lambda: ku.ball("#d8c848"), -0.45, -0.6, 0, 1.6, 1.95)


def f0_5():
    T("ronja", "wache", 1.95, -0.1, 128, 2.7, 0.2, 0.46, kopf=(14, 6, 0))
    T("gaius", "stand", 0.45, -0.1, 128, 1.9, 0.1, boden_aussicht(0.45, -0.1) + 0.02)
    T("hera", "wache", 3.0, -0.4, 122, 1.8, 0.1, 0.36)


def schrauben(orte):
    from formen import gruppe, stoff, zylinder

    for i, (x, y) in enumerate(orte):
        with gruppe((x, y, 0.06), (90, 0, 40 + i * 77), 1.5):
            zylinder((0, 0, 0), 0.028, 0.2, stoff("#9aa4b0"), linie=0.008)
            zylinder((0, 0, 0.2), 0.065, 0.05, stoff("#7f8a98"), rund=0.01, linie=0.01)


def f1_1():
    import maschinen

    # Ein halber Toaster: Die Beine flögen beim Zerfall bis hinter die Hunde
    bein, maschinen.spinnenbein = maschinen.spinnenbein, lambda *_: None
    try:
        M("toaster", 0.75, -0.2, -40, 3.4, tot=1.0)
    finally:
        maschinen.spinnenbein = bein
    schrauben(((-0.3, -1.2), (0.1, -0.6), (2.0, -1.3), (1.7, -0.2)))
    T("hera", "stand", -1.55, -0.7, -12, 2.6, hals=8, kopf=(0, -18, 0))
    T("gaius", "wache", 2.15, 0.9, -130, 2.1)


def f1_2():
    M("schnitter", 1.2, 2.3, -38, 1.75, 0.2)


def f1_3():
    import kulisse as ku
    from formen import ring, rohr, stoff

    K_(lambda: ku.fass(0.62, wasser=True), 1.55, 0.2, 0, 2.3, schatten=0.3)
    schlauch = stoff("#4f8a4a")
    # Der Schlauch hängt aufgerollt am Fass, höher als der Text
    for k in range(3):
        ring((1.6 + 0.02 * k, -0.62 - 0.09 * k, 1.12 - 0.03 * k), 0.4 - 0.03 * k, 0.05, schlauch, (90, 0, 0), linie=0.016)
    rohr([(1.95, -0.85, 1.0), (2.0, -0.9, 0.7), (1.85, -0.95, 0.5), (1.6, -0.95, 0.55)], 0.05, schlauch, linie=0.016)
    rohr([(1.6, -0.95, 0.55), (1.38, -0.95, 0.68)], 0.075, stoff("#d8a83a"), linie=0.014, je=2)
    T("yuki", "wache", -0.45, -0.4, -72, 2.65, 0.2)


def f1_4():
    T("ronja", "stand", -0.3, -0.8, -40, 2.75)
    T("yuki", "stand", 1.6, -0.3, -48, 2.4)
    T("hera", "wache", -2.0, 0.1, -50, 2.2)
    T("gaius", "stand", 0.8, 1.0, -44, 2.3)


def blechschild():
    """Kleines Schild aus Blech, die Schrift nur angedeutet: «Eigentum des Werks»."""
    from formen import kiste, kugel, stoff

    kiste((0, 0, 0), (0.78, 0.03, 0.44), stoff("#e8e2cc", schatten=0.75), rund=0.03, linie=0.022)
    dunkel = stoff("#3a3f4a", matt=True)
    for z, breiten in ((0.11, (0.3, 0.13)), (-0.01, (0.12, 0.34)), (-0.12, (0.22, 0.1, 0.12))):
        x = -(sum(breiten) + 0.05 * (len(breiten) - 1)) / 2
        for b in breiten:
            kiste((x + b / 2, -0.02, z), (b, 0.012, 0.055), dunkel, rund=0.005, linie=0)
            x += b + 0.05
    for x in (-0.34, 0.34):
        for z in (-0.17, 0.17):
            kugel((x, -0.02, z), 0.022, dunkel, linie=0, fein=0.5)


def f2_1():
    from formen import gruppe

    M("schnitter", 0.95, -0.1, -28, 2.6, tot=1.0)
    with gruppe((1.14, -1.05, 0.86), (0, 13, 8), 0.8):
        blechschild()
    schrauben(((-0.4, -1.3), (2.5, -1.2)))
    T("ronja", "wache", -1.75, -0.6, -22, 2.7, kopf=(0, -10, 0))


def f2_2():
    T("gaius", "stand", -0.75, -0.4, 62, 2.6, hals=2, kopf=(0, -22, 0))
    T("yuki", "wache", 1.4, 0.3, 100, 2.2)


def f2_3():
    T("ava", "heulen", 0.1, -0.4, -32, 2.5, 0.68)


def rufwellen(x, y, z):
    """Schallbögen aus dem Maul."""
    def male(a, punkt):
        u, v = punkt(x, y, z)
        m = a.shape[1] / 1440
        for k in range(4):
            r = (70 + 62 * k) * m
            for i in range(60):
                w = math.radians(-100 + i * 1.5)
                leuchte(a, u + r * math.cos(w), v + r * math.sin(w), (5 - 0.6 * k) * m, (0.85, 0.75, 1.0), 0.32 * (1 - abs(i - 30) / 34) * (1 - 0.18 * k))
    return male


def f2_4():
    T("ronja", "stand", -0.2, -1.2, -66, 3.0, kopf=(0, 4, 0))
    T("ava", "wache", 1.7, -0.1, -108, 2.05)
    T("yuki", "wache", -2.05, -0.1, -58, 2.4)


def f3_1():
    T("ronja", "stand", 0.95, -0.6, 62, 2.6, kopf=(8, 6, 0))
    T("gaius", "stand", -0.7, 0.2, 66, 2.3)
    T("ava", "wache", -2.1, 0.7, 62, 2.2)


def f3_2():
    M("haecksler", 1.0, 1.0, -34, 2.2, 0.3)


def f3_3():
    T("ivy", "wache", 0.1, -0.5, -72, 3.0, 0.2)


def f3_4():
    T("ronja", "wache", 0.0, -0.4, -86, 2.7)
    for n, x, y, w in (("gaius", -1.35, 0.1, -118), ("yuki", -2.0, -0.8, -112), ("ava", 1.8, 0.9, -66), ("hera", 1.0, -0.8, -74), ("ivy", 2.0, -0.8, -68)):
        T(n, "stand", x, y, w, 1.95)


def f4_1():
    M("haecksler", 0.8, 0.1, -26, 2.7, tot=1.0)
    schrauben(((-0.6, -1.2), (2.3, -1.3)))
    T("ivy", "wache", -1.85, -0.5, -24, 2.5)
    T("gaius", "stand", 2.9, 0.9, -145, 2.2)


def f4_2():
    T("ronja", "wache", 1.95, -0.1, 128, 2.7, 0.2, 0.46, kopf=(14, 6, 0))
    T("ivy", "wache", 0.75, -0.2, 124, 1.9, 0.1, boden_aussicht(0.75, -0.2) + 0.02)
    T("ava", "wache", 3.0, -0.4, 122, 1.8, 0.1, 0.36)


def f4_3():
    from formen import stein, stoff, zylinder

    r = random.Random(1)
    erde = [stoff(q, matt=True) for q in ("#8a6446", "#7a573c", "#9a7252")]
    zylinder((1.25, 0.0, 0.0), 0.62, 0.03, erde[1], linie=0.02)
    zylinder((1.25, -0.02, 0.012), 0.5, 0.03, stoff("#24170f", matt=True), linie=0.02)
    for i in range(20):  # Rand des Lochs
        w = i * 0.314
        stein((1.25 + 0.6 * math.cos(w), 0.6 * math.sin(w), 0), (r.uniform(0.14, 0.26),) * 3, erde[i % 3], i, linie=0.012, kantig=0.2)
    stein((-1.95, 0.3, -0.06), (1.9, 1.2, 0.72), erde[1], 4, linie=0.025, kantig=0.12)
    for i in range(46):  # lose Klumpen auf und neben dem Haufen
        w, q = r.uniform(0, 6.28), r.uniform(0.35, 1.15)
        g = r.uniform(0.08, 0.2)
        stein((-1.95 + 0.92 * q * math.cos(w), 0.25 + 0.6 * q * math.sin(w), max(0.02, 0.58 * (1 - q * q))), (g, g, g * 0.8), erde[i % 3], i, (r.uniform(0, 360), r.uniform(0, 360), 0), 0.011, 0.45, False)
    for i in range(16):  # Erde fliegt in flachem Bogen auf den Haufen
        t = r.uniform(0.25, 0.85)
        g = r.uniform(0.06, 0.15)
        stein((0.5 - 2.4 * t, 0.35 + r.uniform(-0.15, 0.15), 0.4 + 3.4 * t * (1 - t) + r.uniform(-0.12, 0.12)), (g, g, g * 0.8), erde[i % 3], i, (r.uniform(0, 360), r.uniform(0, 360), 0), 0.01, 0.45, False)
    FUSS.append((-1.95, 0.3, 0.02, 0.9))
    T("tschiggi", "graben", 0.25, -0.1, -14, 2.8, 0.42)


def f4_4():
    T("ronja", "stand", -0.9, -0.6, 40, 2.7, kopf=(6, 0, 0))
    T("tschiggi", "stand", 1.3, -0.4, 34, 2.4)
    T("yuki", "stand", -2.6, -0.1, 36, 2.3)


REIHE = (("hera", -1.98, 0), ("gaius", -1.34, 1), ("ava", -0.71, 0), ("ivy", 0.71, 0), ("yuki", 1.34, 1), ("tschiggi", 1.98, 0))


def rudel(groesse=1.62, z=0.02, **anders):
    """Alle sieben, jeder ganz zu sehen: Ronja in der Mitte, aussen im Wechsel vorn sitzend und hinten stehend. anders: Pose je Hund."""
    T("ronja", "stand", 0.0, 0.9, -86, 2.5, z=z, kopf=(0, 2, 0))
    for n, x, hinten in REIHE:
        T(n, anders.get(n, "stand" if hinten else "wache"), x * (1.12 if hinten else 1), 0.7 if hinten else -0.7, -90 - 8 * x, groesse * (1.18 if hinten else 1), 0.45 if n in anders else 0.1, z)


def f5_1():
    rudel(yuki="schuetteln")


def tropfen(a, punkt):
    r = random.Random(3)
    m = a.shape[1] / 1440
    for _ in range(46):
        w, q = r.uniform(0.1, 3.0), r.uniform(0.5, 1.15)
        u, v = punkt(1.52 + 0.9 * q * math.cos(w), 0.5, 1.1 + 0.8 * q * math.sin(w))
        leuchte(a, u, v, r.uniform(1.5, 3.6) * m, (0.6, 0.85, 1.0), 0.9)


def f5_2():
    T("ronja", "stand", -1.0, -0.8, 62, 2.6, kopf=(12, 6, 0))
    T("tschiggi", "wache", 1.0, -0.5, 80, 2.2)


def f5_3():
    M("pumpe", 0.9, 0.7, -24, 2.55, 0.3)
    T("yuki", "stand", -1.75, -0.8, 14, 1.95, kopf=(10, 22, 0))


def f6_1():
    M("pumpe", 0.75, 0.4, -24, 2.3, tot=1.0)
    schrauben(((-0.5, -1.3), (2.6, -1.3)))
    T("yuki", "wache", -1.75, -0.6, -26, 2.7)


def f6_3():
    M("mikrowelle", 1.2, 0.6, -36, 2.9, 0.2)
    M("tumbler", 2.9, 0.1, -66, 2.4, 0.4)


def f6_4():
    T("ronja", "lauf", 0.35, -0.5, -28, 2.7, 0.25)
    T("gaius", "lauf", -1.75, 0.3, -28, 2.25, 0.6)


def f7_1():
    M("backofen", 0.3, 0.3, -28, 3.1, tot=1.0)
    M("boiler", 2.4, 0.7, -20, 2.6, tot=1.0)
    T("ronja", "wache", -1.9, -0.7, -24, 2.6)


def f7_2():
    M("kehrmaschine", 0.6, 1.5, -30, 2.0, 0.3)


def f7_3():
    T("gaius", "stand", 0.0, -0.3, -72, 2.35, kopf=(0, 2, 0))


def f8_1():
    M("kehrmaschine", 0.9, 0.1, -26, 2.4, tot=1.0)
    schrauben(((-0.7, -1.3), (2.6, -1.2)))
    T("tschiggi", "stand", -1.75, -0.6, -20, 2.6, kopf=(0, -8, 0))
    T("ronja", "wache", 3.0, 0.8, -140, 2.2)


def funken(x0, x1, z0, z1, n=70, farbe=(1.0, 0.72, 0.3), start=2):
    def male(a, punkt):
        r = random.Random(start)
        m = a.shape[1] / 1440
        for _ in range(n):
            u, v = punkt(r.uniform(x0, x1), 0, r.uniform(z0, z1))
            leuchte(a, u, v, r.uniform(1.6, 3.6) * m, farbe, 0.9)
            leuchte(a, u, v, 11 * m, farbe, 0.13)
    return male


def f8_2():
    """Das ganze Rudel von hinten auf dem Fels, das Werk in der Ferne darüber."""
    from formen import stein, stoff

    stein((-0.75, 0.0, -0.15), (4.1, 1.7, 0.86), stoff("#7d8490", muster=("flecken", "#8b929c", 1.6, 0.55)), 7, kantig=0.45, linie=0.03)
    T("ronja", "wache", 1.8, -0.1, 100, 2.2, 0.2, 0.46, kopf=(8, 6, 0))
    for n, pose, x, y, g in (("hera", "wache", 2.55, -0.4, 1.5), ("gaius", "stand", 0.95, -0.2, 1.6), ("ava", "wache", 0.25, -0.4, 1.5), ("yuki", "stand", -0.5, -0.2, 1.7), ("ivy", "wache", -1.25, -0.4, 1.5), ("tschiggi", "stand", -2.0, -0.2, 1.65)):
        T(n, pose, x, y, 90 - 4 * x, g, 0.1, 0.36)


def f8_3():
    for n, x, y, w, g, t in (("kuehlschrank", 0.5, 0.9, -20, 2.1, 0.2), ("toaster", -1.4, -0.4, -30, 2.1, 0.1), ("geschirrspueler", 2.2, 0.3, -28, 1.8, 0.5), ("toaster", 0.6, -1.3, -24, 2.1, 0.6), ("backofen", -1.2, 1.9, -20, 1.8, 0.3)):
        M(n, x, y, w, g, t)
    M("drohne", -2.3, 0.6, -24, 1.8, 0.2, z=2.0, schatten=0.2)


def flocken(a, punkt):
    r = random.Random(12)
    h, b = a.shape[:2]
    for _ in range(170):
        leuchte(a, r.uniform(0, b), r.uniform(0, h), r.uniform(1.2, 4.2) * b / 1440, (0.9, 0.95, 1.0), r.uniform(0.35, 0.9))


def f8_4():
    T("ronja", "stand", 0.0, -0.4, 80, 2.2, z=0.08, kopf=(0, 8, 0))
    for i, (n, x) in enumerate((("hera", -2.2), ("gaius", -1.5), ("ava", -0.8), ("ivy", 0.8), ("yuki", 1.4), ("tschiggi", 2.25))):
        T(n, "stand", x, -0.5 if i % 2 == 0 else 0.3, 88 + 3 * x, 1.55, z=0.08)


def f9_1():
    M("werk", 0.0, 1.5, -18, 2.25, 0.2, phase=0)


def f9_2():
    M("werk", 0.4, 1.2, -30, 2.1, 0.6, phase=1)


def schild(x, y, z, r):
    """Kalte Schildblase."""
    def male(a, punkt):
        u, v = punkt(x, y, z)
        ru = abs(punkt(x + r, y, z)[0] - u)
        yy, xx = np.mgrid[0 : a.shape[0], 0 : a.shape[1]].astype(np.float32)
        q = np.hypot((xx - u) / ru, (yy - v) / (0.86 * ru))
        a += (np.exp(-(((q - 1) / 0.018) ** 2)) * 0.75 + np.where(q < 1, q**6 * 0.3, 0) + np.exp(-(((q - 1) / 0.09) ** 2)) * 0.22)[..., None] * np.array([0.35, 0.85, 1.0], np.float32)
    return male


def f9_3():
    rudel(z=0.08)


def f9_4():
    T("ronja", "wache", 1.95, -0.1, 134, 2.6, 0.2, 0.46, kopf=(14, 6, 0))


def f10_1():
    M("werk", 0.0, 0.9, -20, 3.0, tot=1.0, phase=2)
    DAZU.extend([(-3.0, -4.5, 3.6, 520, (1.0, 0.86, 0.68)), (3.0, -4.0, 2.6, 260, (1.0, 0.9, 0.8))])


def f10_2():
    from formen import rohr, stoff, kiste

    kabel = stoff("#2c2f38")
    rohr([(-4.6, 0.3, 0.06), (-3.0, -0.4, 0.06), (-1.9, -1.0, 0.06), (-1.0, -0.9, 0.06)], 0.07, kabel, linie=0.02)
    rohr([(-0.1, -1.0, 0.06), (1.0, -1.3, 0.06), (2.6, -0.9, 0.06), (4.6, -1.2, 0.06)], 0.07, kabel, linie=0.02)
    for x, w in ((-0.93, 0), (-0.17, 180)):
        for q in (-0.04, 0, 0.04):
            kiste((x + (0.07 if w == 0 else -0.07), -0.92 + q, 0.06 + q), (0.16, 0.016, 0.016), stoff("#d8843a"), dreh=(0, q * 400, q * 300), rund=0.003, linie=0.006)
    T("tschiggi", "wache", -0.6, 0.1, -128, 2.5, schau=30, kopf=(20, 14, 0))
    T("gaius", "wache", -2.2, 0.4, -150, 2.4, kopf=(0, 14, 0))
    T("hera", "wache", 1.0, 0.2, -36, 2.4, kopf=(0, 12, 0))
    T("yuki", "wache", 2.5, 0.4, -20, 2.3, kopf=(0, 10, 0))


def f10_3():
    # Zwei Reihen auf Lücke, damit alle sieben zu sehen sind. Tschiggi steht frei, von ihm handelt der Satz
    for n, x, y, g, t in (("hera", -0.85, 1.6, 1.6, 0.3), ("gaius", 0.5, 1.6, 1.85, 0.5), ("ava", 1.85, 1.6, 1.7, 0.1), ("yuki", -0.05, 0.3, 1.4, 0.8), ("ivy", 1.05, 0.3, 1.3, 0.7), ("ronja", 2.1, 0.3, 1.65, 0.2)):
        T(n, "lauf", x, y, -20, g, t)
    T("tschiggi", "graben", -1.75, 0.5, -14, 2.0, 0.42)


def f10_4():
    import kulisse as ku

    K_(ku.koerbchen, 0.0, -0.1, 0, 2.5, schatten=0.5)
    T("ronja", "liegen", 0.0, -0.15, -28, 2.75, 0.0, 0.24, schatten=0, flach=0, augen="ruht", maul=0.0, ohr=(1.1, 0.0))


# (Folge, Nummer): (Ort, Ausschnitt (Mitte x, Mitte y, Vergrösserung), Figuren, übermalen) oder "f_n" für dieselben Dateien
GANZ = (0.5, 0.5, 1.0)
KACHELN = {
    (0, 1): ("pass", GANZ, None, None),
    (0, 2): ("strasse", GANZ, f0_2, sog([(-3.3, 1.45, 1.75), (-0.2, 1.45, 1.75), (3.1, 1.45, 1.75), (-2.2, 3.0, 1.6), (2.3, 3.0, 1.7)], (0.6, 0.8, 1.35))),
    (0, 3): ("garten", GANZ, f0_3, None),
    (0, 4): ("garten", (0.56, 0.52, 1.14), f0_4, None),
    (0, 5): ("tal", (0.56, 0.52, 1.15), f0_5, None),
    (1, 1): ("garten", (0.44, 0.52, 1.14), f1_1, None),
    (1, 2): ("obst", GANZ, f1_2, None),
    (1, 3): ("obst", (0.44, 0.52, 1.2), f1_3, None),
    (1, 4): ("obst", (0.56, 0.52, 1.14), f1_4, None),
    (2, 1): ("obst", (0.5, 0.54, 1.1), f2_1, None),
    (2, 2): ("wald", GANZ, f2_2, None),
    (2, 3): ("wald", (0.56, 0.5, 1.2), f2_3, rufwellen(0.72, -0.7, 2.15)),
    (2, 4): ("wald", (0.45, 0.52, 1.12), f2_4, None),
    (3, 1): ("wald", (0.5, 0.45, 1.12), f3_1, None),
    (3, 2): ("lichtung", GANZ, f3_2, None),
    (3, 3): ("lichtung", (0.43, 0.5, 1.2), f3_3, None),
    (3, 4): ("lichtung", (0.5, 0.52, 1.05), f3_4, None),
    (4, 1): ("lichtung", (0.55, 0.52, 1.12), f4_1, None),
    (4, 2): ("tal_dampf", (0.56, 0.5, 1.15), f4_2, None),
    (4, 3): ("furt", (0.45, 0.54, 1.12), f4_3, None),
    (4, 4): ("furt", GANZ, f4_4, None),
    (5, 1): ("furt", (0.53, 0.53, 1.07), f5_1, tropfen),
    (5, 2): ("muehle", GANZ, f5_2, None),
    (5, 3): ("muehle", (0.54, 0.5, 1.1), f5_3, None),
    (6, 1): ("muehle", (0.45, 0.53, 1.12), f6_1, None),
    (6, 2): ("pass", (0.58, 0.42, 1.2), None, None),
    (6, 3): ("markt", GANZ, f6_3, sog([(1.5, 2.35, 1.8), (3.6, 1.15, 1.8), (-1.2, 2.35, 1.8)], (1.2, 0.5, 1.4), 6)),
    (6, 4): ("markt", (0.4, 0.52, 1.25), f6_4, None),
    (7, 1): ("markt", (0.55, 0.53, 1.12), f7_1, None),
    (7, 2): ("gassen", GANZ, f7_2, sog([(2.5, 2.65, 1.8), (0.0, 4.95, 1.8), (-1.8, 4.2, 2.0)], (0.6, 1.2, 0.8), 8)),
    (7, 3): ("gassen", (0.5, 0.5, 1.12), f7_3, None),
    (8, 1): ("gassen_hell", (0.5, 0.52, 1.08), f8_1, funken(-3.2, 3.2, 0.7, 2.9)),
    (8, 2): ("tal", (0.5, 0.5, 1.04), f8_2, None),
    (8, 3): ("berg", GANZ, f8_3, flocken),
    (8, 4): ("berg", (0.5, 0.48, 1.06), f8_4, None),
    (9, 1): ("hof", GANZ, f9_1, None),
    (9, 2): ("hof", (0.54, 0.52, 1.1), f9_2, schild(0.4, 1.2, 1.55, 2.1)),
    (9, 3): ("berg", (0.52, 0.53, 1.07), f9_3, None),
    (9, 4): ("tal_zurueck", (0.6, 0.48, 1.3), f9_4, None),
    (10, 1): ("hof_morgen", GANZ, f10_1, None),
    (10, 2): ("hof_morgen", (0.5, 0.53, 1.08), f10_2, None),
    (10, 3): ("heimweg", GANZ, f10_3, None),
    (10, 4): ("garten", (0.4, 0.52, 1.25), f10_4, None),
}


KANTENLICHT = [(-3.2, 3.6, 3.4, 170, (1.0, 0.82, 0.6)), (3.4, 3.6, 3.4, 170, (0.75, 0.85, 1.0))]  # von hinten, nur auf den Figuren


# --- Aufnehmen ----------------------------------------------------------------------------------

def kamera(ort, schnitt=GANZ):
    """Kamera des Orts, auf den Ausschnitt eingestellt."""
    from formen import perspektive

    o = perspektive(*ORTE[ort][0])
    x, y, g = schnitt
    o.data.lens *= g
    o.data.shift_x, o.data.shift_y = (x - 0.5) * g, -(y - 0.5) * g * H / B


def ort_aufnehmen(ort):
    _, bauen, lampen, stimmung, hinten = ORTE[ort][:5]
    male = ORTE[ort][5] if len(ORTE[ort]) > 5 else None

    def bau():
        kamera(ort)
        bauen()
        return lampen, hinten

    vorn, deckt, hinten, punkt = aufnahme(f"ort_{ort}", bau, stimmung, WEIT)
    a = vor_himmel(vorn, deckt, np.asarray(hinten(*WEIT), np.float32))
    if male:
        male(a, punkt)
    malen.als_bild(a).save(ARBEIT / f"ort_{ort}.png")


def hintergrund(ort, schnitt):
    x, y, g = schnitt
    b, h = WEIT[0] / g, WEIT[1] / g
    im = Image.open(ARBEIT / f"ort_{ort}.png")
    links, oben = x * WEIT[0] - b / 2, y * WEIT[1] - h / 2
    assert links > -1 and oben > -1 and links + b < WEIT[0] + 1 and oben + h < WEIT[1] + 1, f"Ausschnitt {schnitt} ragt aus {ort}"
    im = im.resize(GROESSE, Image.LANCZOS, (max(0, links), max(0, oben), min(WEIT[0], links + b), min(WEIT[1], oben + h)))
    return malen.als_bild(vignette(np.asarray(im, np.float32) / 255))


def figuren(name, ort, schnitt, stellen, male):
    """Ebene mit Hunden und Maschinen: durchsichtig, mit Schatten am Boden und dem Schein ihrer Lichter."""
    from PIL import ImageDraw, ImageFilter

    FUSS.clear()
    DAZU.clear()

    def bau():
        kamera(ort, schnitt)
        stellen()
        return [*ORTE[ort][2], *KANTENLICHT, *DAZU], None

    stimmung = ORTE[ort][3]
    if stimmung is not MORGEN:
        # Die Figuren stehen in wärmerem und hellerem Licht als der Ort: Ihr Fell bleibt so cremefarben wie im Spiel
        stimmung = dict(stimmung, himmel=(0.3, 0.27, 0.33), sonne=(1.0, 0.82, 0.62), kraft=1.9, nacht=(0.95, 0.94, 1.0))
    vorn, deckt, _, punkt = aufnahme(name, bau, stimmung, GROESSE)
    schein = vorn * (1 - deckt) * 0.9
    if male:
        plus = np.zeros((H, B, 3), np.float32)
        male(plus, punkt)
        schein = 1 - (1 - schein) * (1 - np.clip(plus, 0, 1) * (1 - deckt * 0.4))
    # Kaum sichtbarer Schein wird abgeschnitten, sonst wäre das ganze Bild ein wenig deckend
    kraft = np.clip((schein.max(-1, keepdims=True) - 0.025) / 0.975, 0, 1)
    alpha = 1 - (1 - deckt) * (1 - kraft)
    farbe = (1 - (1 - vorn * deckt) * (1 - schein)) / np.maximum(alpha, 1e-3)
    maske = Image.new("L", GROESSE)
    z = ImageDraw.Draw(maske)
    for x, y, h0, r in FUSS:
        z.polygon([punkt(x + r * math.cos(w / 6), y + 0.7 * r * math.sin(w / 6), h0) for w in range(38)], fill=150)
    s = np.asarray(maske.filter(ImageFilter.GaussianBlur(9)), np.float32)[..., None] / 255
    ganz = alpha + (1 - alpha) * s
    return malen.als_bild(np.clip(farbe, 0, 1) * alpha / np.maximum(ganz, 1e-3), ganz[..., 0])


def speichern(bild, name, qualitaet, grenze):
    """Schreibt eine Ebene. Der weiche Schein in der Deckkraft braucht sonst mehr Platz als das Bild, darum die gröbere Stufung."""
    ziel = ASSETS / "bilder" / "geschichte" / f"{name}.webp"
    ziel.parent.mkdir(parents=True, exist_ok=True)
    for q, deckung in [(q, d) for d in (50, 35, 20) for q in range(qualitaet, qualitaet - 25, -8)]:
        bild.save(ziel, "WEBP", quality=q, alpha_quality=deckung, method=5)
        if ziel.stat().st_size <= grenze:
            return f"bilder/geschichte/{name}.webp"
    raise SystemExit(f"{name}: über {grenze} Bytes")


def blatt(folge):
    """Übersicht einer Folge, zwei Kacheln je Zeile, das Textviertel ist angedeutet."""
    nummern = sorted(n for f, n in KACHELN if f == folge)
    aus = Image.new("RGB", (2 * 960 + 24, (len(nummern) + 1) // 2 * 488 + 8), "#14181c")
    for i, n in enumerate(nummern):
        aus.paste(Image.open(ARBEIT / f"kachel_{folge}_{n}.png").resize((960, 480), Image.LANCZOS), (8 + i % 2 * 968, 8 + i // 2 * 488))
    ziel = ARBEIT / f"folge_{folge}.png"
    aus.save(ziel)
    print(ziel, flush=True)


def gesamtblatt():
    """docs/referenz/geschichte-blatt.png aus den fertigen Dateien, eine Zeile je Folge."""
    m = json.loads((ASSETS / "teile" / "karten.json").read_text())["bilder"]
    aus = Image.new("RGB", (5 * 328 + 8, 11 * 168 + 8), "#14181c")
    for f, n in KACHELN:
        im = Image.open(ASSETS / m[f"geschichte_{f}_{n}"]).convert("RGBA")
        if f"geschichte_{f}_{n}_vorn" in m:
            im.alpha_composite(Image.open(ASSETS / m[f"geschichte_{f}_{n}_vorn"]).convert("RGBA"))
        aus.paste(im.convert("RGB").resize((320, 160), Image.LANCZOS), (8 + (n - 1) * 328, 8 + f * 168))
    aus.save(K.WURZEL / "docs" / "referenz" / "geschichte-blatt.png", optimize=True)


def main():
    folgen = [int(a) for a in sys.argv[1:] if a.isdigit()] or range(11)
    nur = sys.argv[sys.argv.index("--nur") + 1].split(",") if "--nur" in sys.argv else None
    wahl = [k for k in sorted(KACHELN) if k[0] in folgen and (not nur or f"{k[0]}_{k[1]}" in nur)]
    ARBEIT.mkdir(parents=True, exist_ok=True)
    if "--blatt" not in sys.argv:
        orte = dict.fromkeys(KACHELN[k][0] for k in wahl)
        for ort in orte:
            stand = ARBEIT / f"ort_{ort}.stand"
            # Ein Ort in voller Auflösung wird nicht für jede Folge neu gerendert. Ohne Argumente (make grafik) entsteht alles neu.
            if len(sys.argv) > 1 and ({"--ohne-orte", "--packen"} & set(sys.argv) or (stand.exists() and stand.read_text() == "voll")):
                continue
            ort_aufnehmen(ort)
            stand.write_text("grob" if GROB else "voll")
        bilder = {}
        for f, n in wahl:
            eintrag, name = KACHELN[f, n], f"geschichte_{f}_{n}"
            ort, schnitt, stellen, male = eintrag
            hinten = hintergrund(ort, schnitt)
            vorn, lager = None, ARBEIT / f"figuren_{f}_{n}.png"
            if stellen and "--packen" in sys.argv:
                vorn = Image.open(lager)
            elif stellen:
                vorn = figuren(f"kachel_{f}_{n}", ort, schnitt, stellen, male)
                vorn.save(lager)
            zusammen = hinten.convert("RGBA")
            if vorn:
                zusammen.alpha_composite(vorn)
            zusammen.convert("RGB").save(ARBEIT / f"kachel_{f}_{n}.png")
            if GROB:
                continue
            lage = "" if schnitt == GANZ else "_" + "_".join(str(round(100 * q)) for q in schnitt)
            bilder[name] = speichern(hinten, f"{ort}{lage}", *ORT)
            if vorn:
                bilder[f"{name}_vorn"] = speichern(vorn, f"figuren_{f}_{n}", *FIGUREN)
        if bilder:
            teil_schreiben("karten", {"bilder": bilder})
    for f in dict.fromkeys(k[0] for k in wahl):
        blatt(f)
    if len(wahl) == len(KACHELN) and not GROB:
        gesamtblatt()


if __name__ == "__main__":
    main()
