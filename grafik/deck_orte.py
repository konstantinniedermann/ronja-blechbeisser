"""Orte im Hochformat, dazu Titelbild, Aktbilder und Schlussbilder. Gerendert wird über deck.py.

Die Kamera steht waagrecht und ist nach unten verschoben: Senkrechtes bleibt senkrecht, und der Boden reicht hoch genug,
dass die Gegner auf 40 bis 45 % der Bildhöhe stehen (y rund 1 bis 3) und der Hund bei 60 % (y rund -2.6).
Ein Handy zeigt nur die mittleren zwei Drittel der Breite. Bei y = 5 sind das x = -2.7 bis 2.7.
"""
import math
import random

import kacheln as KA
import numpy as np
from geschichte import KALT, WARM, flaeche, himmel, lichterkette, maschine, stelle, streuen, tier, werk_fern
from kacheln import bahn, baeume, gras_dicht, haeuser, laternen, pflaster, tannen

GROESSE = (900, 1300)
HOEHE, HORIZONT, WINKEL = 2.05, 0.25, 46


def kamera(hoehe=HOEHE, horizont=HORIZONT, winkel=WINKEL, ort=(0.0, -9.0)):
    from formen import perspektive

    o = perspektive((*ort, hoehe), (ort[0], ort[1] + 10, hoehe), 50)
    o.data.sensor_fit = "VERTICAL"
    o.data.angle = math.radians(winkel)
    o.data.shift_y = horizont - 0.5
    return o


def oben(male, bis, horizont=HORIZONT):
    """Der Himmel endet mit seinem Horizont (Anteil `bis` seiner Höhe) dort, wo der Boden beginnt."""
    def f(b, h):
        a = np.asarray(male(b, round(h * horizont / bis)), np.float32)
        return np.concatenate([a, np.repeat(a[-1:], max(0, h - len(a)), 0)])[:h]
    return f


# --- Akt 1: Garten ------------------------------------------------------------------------------


def garten():
    import kulisse as ku

    flaeche("#5d9440", "#6da24a", 0.0, 0.6)
    bahn("#ab8558", "#c29c6a", [(-0.7, -8), (-0.3, -4.5), (0.5, -1.5), (0.35, 1.6), (-0.9, 4.0), (-1.7, 6.0)], 2.5)
    stelle(ku.wohnhaus, (-2.7, 8.6, 0), 14, 1.55)
    baeume(((1.9, 8.8, 1.7), (4.4, 7.4, 1.8), (-6.4, 7.0, 1.8), (0.2, 11.5, 1.7), (3.2, 12.0, 1.8)), ("#4c8640", "#5c9040"))
    for x in range(4):
        stelle(lambda: ku.zaun(1.2, 0.5, "#a98a66"), (1.0 + x * 1.7, 5.9, 0), 0, 1.4)
    stelle(lambda: ku.busch(0.8, 0.46, "#467f40", 1), (3.3, 4.8, 0), 0, 1.6)
    stelle(lambda: ku.busch(0.7, 0.42, "#4c8440", 2, "#d98aa8"), (-3.2, 4.4, 0), 0, 1.6)
    lichterkette([(-3.4, 4.6), (-0.55, 5.3), (2.3, 4.9), (4.8, 4.2)], 2.1, 6)
    laternen([(-2.25, 2.6, True), (2.45, 3.0, True)], 1.4)
    gras_dicht(110, lambda x, y: abs(x - 0.2) > 1.7)


def obst():
    import kulisse as ku

    flaeche("#5f8f40", "#6f9d48", 0.0, 0.6)
    # In Bahnen gemäht: Hier war schon einer
    for i in range(13):
        x = -5.4 + 0.9 * i
        bahn(("#6f9446", "#a3bf66")[i % 2], ("#789d4c", "#aac66c")[i % 2], [(x - 0.5, -8), (x, -3), (x + 0.12, 1), (x - 0.1, 5.4)], 0.92)
    stelle(ku.scheune, (-2.9, 8.8, 0), 12, 1.6)
    baeume(((0.3, 9.4, 1.6), (2.2, 8.0, 1.65), (4.5, 8.6, 1.8), (-6.2, 7.6, 1.8), (3.9, 4.6, 1.4), (-4.3, 4.4, 1.4)), ("#4f8a3e", "#6d9440", "#5c8c3c"), ("#d8402f", "#e8862f"))
    for x in range(6):
        stelle(lambda: ku.zaun(1.2, 0.5, "#a98a66"), (-1.4 + x * 1.7, 6.6, 0), 0, 1.4)
    stelle(lambda: ku.heuballen(), (-2.5, 5.7, 0), 0, 1.4)
    stelle(lambda: ku.heuballen(), (-1.5, 6.1, 0), 20, 1.3)
    stelle(ku.bienenstoecke, (2.4, 5.4, 0), 0, 1.3)
    laternen(((-2.35, 3.2, True), (2.4, 3.6, True)), 1.4)
    gras_dicht(60, lambda x, y: abs(x) > 2.4, ("#5f9440", "#6f9d48", "#527f38"))


# --- Akt 2: Dorf --------------------------------------------------------------------------------


def platz(farben, grund):
    """Pflaster bis unter den Bildrand und bis zu den Häusern."""
    from formen import kiste, stoff

    flaeche(grund, grund, 0.0, 1.2)
    r = random.Random(2)
    for i in range(20):
        for k in range(24):
            kiste((-7.2 + i * 0.76 + (0.38 if k % 2 else 0), -7.0 + k * 0.6, 0.0), (0.7, 0.55, 0.04), stoff(farben[r.randrange(4)], matt=True), rund=0.03, linie=0.008)


def markt():
    import kulisse as ku

    platz(("#9a8c7a", "#8d806e", "#a49684", "#847864"), "#6f6558")
    haeuser(((-4.9, 7.2, 1.7, 1), (-2.65, 7.8, 1.7, 3), (-0.35, 8.1, 1.7, 0), (1.95, 7.8, 1.7, 2), (4.2, 7.2, 1.7, 1)))
    stelle(ku.brunnen, (0.1, 5.6, 0), 0, 1.25)
    stelle(lambda: ku.marktstand("#a8443a", 0), (-2.2, 5.4, 0), 6, 1.3)
    stelle(lambda: ku.marktstand("#3f6f8a", 1), (2.4, 5.4, 0), -6, 1.3)
    laternen(((-2.35, 3.4, True), (-1.05, 6.2, True), (1.3, 6.2, False), (2.4, 3.4, False)), 1.45)
    stelle(lambda: ku.kistenstapel(), (3.4, 3.9, 0), 0, 1.2)
    stelle(lambda: ku.kuebel(), (-3.3, 3.9, 0), 0, 1.4)


def gassen():
    import kulisse as ku

    platz(("#7a7680", "#6f6b76", "#858189", "#66626e"), "#57535e")
    for i, (x, y, w, g, art) in enumerate(((-3.95, 5.0, 28, 1.75, 0), (3.95, 5.0, -28, 1.75, 1), (-1.75, 9.4, 0, 1.6, 2), (1.75, 9.4, 0, 1.6, 3), (-4.6, 9.4, 0, 1.8, 1), (4.6, 9.4, 0, 1.8, 0))):
        stelle(lambda: ku.fachwerk(1.2, 1.5, *KA.HAUS[art], i + 1), (x, y, 0), w, g)
    stelle(lambda: ku.turm(), (0.0, 13.0, 0), 0, 2.0)
    laternen(((-2.2, 3.4, True), (2.2, 3.4, False), (0.55, 9.6, True)), 1.45)
    stelle(ku.fass, (-2.6, 4.2, 0), 0, 1.4)
    stelle(ku.fass, (-3.0, 3.6, 0), 0, 1.2)
    stelle(lambda: ku.kuebel(), (2.6, 4.2, 0), 0, 1.4)


# --- Akt 3: Pass und Werk -----------------------------------------------------------------------


def berg():
    import kulisse as ku

    flaeche("#aab6d0", "#bcc8de", 0.0, 0.5, 0.05, 2)
    bahn("#6c6a78", "#7a7886", [(-0.9, -8), (-0.5, -4), (0.4, -0.5), (0.2, 2.6), (-0.8, 5.4), (0.7, 9), (0.4, 15)], 2.5, 0.07)
    for i, (x, y, g) in enumerate(((-4.0, 7.0, 1.7), (4.1, 6.6, 1.7), (-3.8, 11.0, 1.8), (4.4, 11.0, 1.8))):
        stelle(lambda i=i: ku.fels_gross(1.8, 1.6, i), (x, y, 0), i * 25, g)
    tannen(((-2.75, 5.6, 1.2), (2.7, 6.0, 1.2), (-4.2, 3.6, 1.5), (4.2, 3.4, 1.5)), 1.0, ("#2f5f60", "#2a5558"))
    tannen(((-3.4, 15.0, 1.5), (-2.2, 14.0, 1.4), (2.4, 14.6, 1.4), (3.4, 14.0, 1.5), (-4.8, 14.4, 1.6), (4.9, 14.6, 1.6)), 1.0, ("#2f5f60", "#2a5558"))
    for x, y in ((-1.75, 2.0), (1.75, 3.6), (-2.3, 4.6), (1.2, 5.4), (-1.0, 8.2), (2.2, 8.6)):
        stelle(ku.stangen, (x, y, 0), 0, 1.35)
    r = random.Random(4)
    streuen(lambda i: ku.schneehaufen(0.9, 0.22, i % 4), [(x, y, r.uniform(0.7, 1.1)) for x, y in ((r.uniform(-5, 5), r.uniform(-5, 6)) for _ in range(34)) if abs(x) > 2.1])
    stelle(lambda: ku.laterne(1.05, True, stil_="haken"), (2.35, 2.4, 0), 180, 1.45)


def berghimmel(b, h):
    a = KA.BERGHIMMEL(b, h)
    werk_fern(a, 0.53 * b, 0.5 * h, 0.2 * b)
    return np.clip(a, 0, 1)


def erloschen(bauen):
    """Dasselbe, aber alle kalten Fenster sind aus."""
    import kulisse as ku
    from formen import stoff

    alt = ku.kalt
    ku.kalt = lambda farbe="#7fe0f4", staerke=4.0: stoff("#2c3a4a", matt=True)
    try:
        bauen()
    finally:
        ku.kalt = alt


def hof():
    """Hof des Werks: Vorne ist Platz für das Werk selbst, das auf Beinen steht."""
    import kulisse as ku

    flaeche("#8a90a4", "#a4acc0", 0.0, 0.6, 0.04, 3)
    for x, y, g in ((-3.2, 8.2, 1.7), (0.6, 9.6, 1.75), (4.0, 8.4, 1.7)):
        stelle(lambda: ku.halle(2.2, 1.3, 1.3), (x, y, 0), 0, g)
    for x, y, g in ((-1.5, 11.4, 1.6), (2.4, 11.6, 1.8), (-4.0, 11.4, 1.8)):
        stelle(lambda: ku.schlot(2.6, 0.26), (x, y, 0), 0, g)
    stelle(lambda: ku.kessel(), (-3.1, 5.4, 0), 0, 1.35)
    stelle(lambda: ku.kessel(), (3.0, 5.2, 0), 0, 1.35)
    for x in (-1.3, 1.4):
        stelle(lambda: ku.rohrleitung(1.8, 0.6), (x, 6.8, 0), 0, 1.35)
    stelle(lambda: ku.zahnrad(), (2.8, 2.8, 0), -20, 1.3)
    stelle(lambda: ku.schrott(2), (-2.8, 2.9, 0), 20, 1.3)
    r = random.Random(6)
    streuen(lambda i: ku.schneehaufen(0.9, 0.2, i % 4), [(x, y, r.uniform(0.6, 1.0)) for x, y in ((r.uniform(-5, 5), r.uniform(-5.5, 5)) for _ in range(30)) if abs(x) > 1.9])


# --- Titelbild, Akte, Schluss -------------------------------------------------------------------


def titel():
    """Ronja von hinten auf dem Weg hinauf, vor ihr leuchtet das Werk. Oben Platz für den Schriftzug, unten für Knöpfe."""
    import kulisse as ku

    flaeche("#aab6d0", "#bcc8de", 0.0, 0.5, 0.05, 2)
    bahn("#6c6a78", "#7a7886", [(-0.3, -9), (-0.1, -5), (0.35, -2), (0.1, 1.5), (-0.9, 5), (0.5, 10), (0.2, 22)], 2.5, 0.07)
    for i, (x, y, g) in enumerate(((-3.4, 5.4, 1.5), (3.6, 5.0, 1.6), (-4.4, 10.0, 1.8), (4.6, 10.0, 1.8))):
        stelle(lambda i=i: ku.fels_gross(1.8, 1.5, i), (x, y, 0), i * 25, g)
    tannen(((-2.7, 3.2, 1.15), (2.9, 3.0, 1.2), (-2.6, 8.0, 1.2), (2.7, 8.6, 1.2), (-3.4, 13, 1.4), (3.2, 14, 1.4)), 1.0, ("#2f5f60", "#2a5558"))
    for x, y in ((-1.7, 1.4), (1.75, 0.6), (-2.2, 4.8), (1.0, 6.2), (-0.6, 9.4)):
        stelle(ku.stangen, (x, y, 0), 0, 1.25)
    r = random.Random(4)
    streuen(lambda i: ku.schneehaufen(0.9, 0.22, i % 4), [(x, y, r.uniform(0.7, 1.1)) for x, y in ((r.uniform(-4, 4), r.uniform(-6, 6)) for _ in range(26)) if abs(x) > 1.9])
    stelle(lambda: ku.laterne(1.05, True, stil_="haken"), (-1.65, -0.6, 0), 0, 1.5)
    tier("ronja", "stand", (-0.15, -2.0, 0.08), 62, 1.95, 0.2, schau=-12, kopf=(0, 10, 0))


def titelhimmel(b, h):
    a = KA.BERGHIMMEL(b, h)
    werk_fern(a, 0.54 * b, 0.68 * h, 0.44 * b)
    return np.clip(a, 0, 1)


def akt1():
    """Etwas raschelt in Ronjas Garten."""
    garten()
    maschine("toaster", (1.35, 2.2, 0.02), -30, 2.0)
    maschine("toaster", (0.35, 1.0, 0.02), -40, 1.9, 0.5)
    maschine("maehroboter", (0.55, 3.6, 0.02), -15, 2.0)
    tier("ronja", "stand", (-0.72, -2.2, 0.03), 56, 1.9, 0.2, schau=-24)


def akt2():
    """Das Dorf ist wach, aber niemand mehr draussen."""
    gassen()
    maschine("kehrmaschine", (0.75, 5.0, 0.03), -18, 1.8)
    maschine("drohne", (-0.85, 3.0, 1.75), 20, 1.8)
    maschine("boiler", (1.55, 2.6, 0.03), -30, 1.9, 0.5)
    tier("ronja", "stand", (-0.72, -2.2, 0.03), 56, 1.9, 0.2, schau=-24)


def akt3():
    """Vor dem Werk."""
    hof()
    maschine("werk", (0.3, 4.0, 0.04), -12, 2.9, phase=0)
    tier("ronja", "stand", (-0.7, -2.3, 0.05), 60, 1.8, 0.2, schau=-20, kopf=(0, 14, 0))


def ende_sieg():
    """Morgen am Pass: Das Werk ist aus, das Rudel ist da."""
    erloschen(hof)
    maschine("werk", (0.6, 4.6, 0.04), -14, 2.3, tot=0.55, phase=2)
    for n, x, y, w, g in (("gaius", -1.38, 0.5, -60, 2.0), ("ava", -0.72, 0.9, -72, 2.1), ("hera", 0.62, 0.9, -104, 2.25), ("tschiggi", 1.34, 0.4, -118, 2.1), ("yuki", -0.98, -1.9, -60, 1.55), ("ivy", 0.98, -1.8, -120, 1.6)):
        tier(n, "sitz" if n in ("ava", "tschiggi", "yuki") else "wache", (x, y, 0.05), w, g, 0.1)
    tier("ronja", "schmusen", (0.0, -2.6, 0.05), -80, 1.7, 0.2)


def ende_schlaf():
    """Ronja hat sich hingelegt. Morgen wieder."""
    import kulisse as ku

    garten()
    stelle(ku.kuscheldecke, (-0.1, -2.2, 0.0), 10, 1.4)
    tier("ronja", "muede", (-0.1, -2.2, 0.17), -24, 2.0, 0.0, schau=-118, rute=(182, -60, -120), becken=(-0.12, 0.115), vn=(0.24, 0, 0), vf=(0.2, 0, 0))
    stelle(lambda: ku.laterne(0.95, True), (1.45, -0.7, 0), 0, 1.2)


SCHLAFNACHT = dict(KA.NACHT, kraft=0.6)
VORN = (0.0, -6.0, 2.6)
# Ort: (bauen, Lampen, Stimmung, Himmel, Kamera)
ORTE = {
    "garten": (garten, [(-2.2, 2.2, 1.6, 60, WARM), (2.4, 2.6, 1.6, 60, WARM), (-2.0, 4.5, 1.9, 40, WARM), (0.9, 4.7, 1.9, 40, WARM), (*VORN, 200, (1.0, 0.8, 0.6)), (-2.0, 6.4, 1.2, 60, WARM)], KA.NACHT, oben(KA.STERNENHIMMEL, 0.62), {}),
    "obst": (obst, [(-2.3, 2.8, 1.6, 70, WARM), (2.35, 3.2, 1.6, 60, WARM), (*VORN, 190, (1.0, 0.82, 0.64)), (-2.6, 7.2, 1.0, 60, WARM)], KA.NACHT, oben(KA.STERNENHIMMEL, 0.62), {}),
    "markt": (markt, [(-2.3, 3.0, 1.6, 130, WARM), (-1.0, 5.7, 1.7, 90, WARM), (*VORN, 170, (1.0, 0.8, 0.6))], KA.NACHT, oben(KA.STERNENHIMMEL, 0.62), {}),
    "gassen": (gassen, [(-2.15, 3.0, 1.6, 120, WARM), (0.5, 9.1, 1.7, 60, WARM), (*VORN, 170, (1.0, 0.8, 0.6))], KA.NACHT, oben(KA.STERNENHIMMEL, 0.62), {}),
    "berg": (berg, [(2.05, 2.1, 1.6, 90, WARM), (*VORN, 170, (1.0, 0.84, 0.7)), (0.4, 9.0, 2.4, 160, KALT)], KA.SCHNEENACHT, oben(berghimmel, 0.62), {}),
    "hof": (hof, [(0.0, 5.6, 1.8, 200, KALT), (-2.6, 3.8, 1.6, 50, KALT), (*VORN, 170, (1.0, 0.82, 0.66))], KA.SCHNEENACHT, oben(KA.passhimmel, 0.62), {}),
}
BILDER = {
    "titel": (titel, [(-1.3, -0.9, 1.5, 70, WARM), (-1.2, -5.0, 2.0, 210, (1.0, 0.84, 0.68)), (0.4, 9.0, 2.4, 160, KALT)], KA.SCHNEENACHT, oben(titelhimmel, 0.62, 0.47), dict(hoehe=1.7, horizont=0.47)),
    "akt1": (akt1, ORTE["garten"][1], KA.NACHT, ORTE["garten"][3], {}),
    "akt2": (akt2, [*ORTE["gassen"][1], (-1.4, -6.0, 1.6, 90, WARM)], KA.NACHT, ORTE["gassen"][3], {}),
    "akt3": (akt3, [*ORTE["hof"][1], (0.0, 1.6, 1.4, 60, KALT), (-1.4, -6.0, 1.6, 90, (1.0, 0.84, 0.68))], KA.SCHNEENACHT, ORTE["hof"][3], {}),
    "ende_sieg": (ende_sieg, [(0.6, -7.0, 1.6, 230, (1.0, 0.86, 0.7))], KA.MORGEN, oben(KA.MORGENHIMMEL, 0.62), {}),
    "ende_schlaf": (ende_schlaf, [(1.35, -1.1, 1.0, 45, WARM), (-0.2, -6.0, 1.5, 130, (1.0, 0.8, 0.6)), (-2.0, 6.4, 1.2, 60, WARM)], SCHLAFNACHT, ORTE["garten"][3], {}),
}
