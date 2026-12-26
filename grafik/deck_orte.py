"""Orte im Hochformat, dazu Titelbild, Aktbilder und Schlussbilder. Gerendert wird über deck.py.

Die Kamera steht waagrecht und ist nach unten verschoben: Senkrechtes bleibt senkrecht, und der Boden reicht hoch genug,
dass die Gegner auf 40 bis 45 % der Bildhöhe stehen (y rund 1 bis 3) und der Hund bei 60 % (y rund -2.6).
Ein Handy zeigt nur die mittleren zwei Drittel der Breite. Bei y = 5 sind das x = -2.7 bis 2.7.
"""
import math
import random
from functools import partial

import kacheln as KA
import numpy as np
from geschichte import KALT, WARM, flaeche, himmel, leuchte, lichterkette, maschine, stelle, streuen, tier, werk_fern
from kacheln import WALDGRUEN, bahn, baeume, gras_dicht, haeuser, laternen, spaene, tannen, wasserband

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


# --- Etappe 2: Wald, Bach, Pass -----------------------------------------------------------------


def wald():
    """Hohlweg zwischen hohen Tannen, Reifenspuren führen hinein."""
    import kulisse as ku

    flaeche("#47603a", "#55692f", 0.0, 0.7)
    mitte = [(-0.6, -8), (-0.2, -4), (0.3, -1), (0.1, 2), (-0.5, 5), (0.6, 9), (0.4, 14)]
    bahn("#7d6248", "#8d7052", mitte, 3.0)
    for s in (-0.62, 0.62):
        bahn("#5a4332", "#66503a", [(x + s, y) for x, y in mitte], 0.32, 0.02)
    tannen(((-2.9, 6.0, 1.9), (2.9, 6.4, 1.9), (-1.9, 9.6, 2.0), (2.2, 10.4, 2.0), (-4.7, 4.6, 2.0), (4.8, 4.4, 2.0), (-0.8, 14.5, 2.2), (1.7, 15.5, 2.2), (-3.4, 12.5, 2.3), (3.9, 13.5, 2.3), (-5.2, 9.0, 2.3), (5.4, 9.4, 2.3)), 0.0, WALDGRUEN)
    baeume(((-3.7, 3.2, 1.3), (3.9, 2.6, 1.3)), ("#8a7a34", "#a8622e"))
    for x, y, w, g in ((-2.4, 4.7, 14, 1.5), (2.5, 4.9, -14, 1.5), (-2.55, 1.7, 24, 1.3), (2.6, 1.9, -24, 1.3)):
        stelle(lambda: ku.wurzelbank(1.5, 0.55, int(x * 3) % 5), (x, y, 0), w, g)
    streuen(lambda i: ku.farn(0.5, ("#5a8a3c", "#4c7a38")[i % 2], i % 4), [(-1.95, 3.5, 1.1), (2.0, 3.7, 1.1), (-2.1, 0.2, 1.2), (2.15, 0.4, 1.2), (-1.9, -2.2, 1.0), (1.95, -1.8, 1.0), (-3.1, -0.8, 1.2), (3.2, -0.6, 1.2)])
    streuen(lambda i: ku.pilze(start=i), [(-1.75, 1.2, 1.2), (1.8, 2.7, 1.2), (1.7, -3.0, 1.1)])
    stelle(lambda: ku.moosfels(1.0, 0.8, 2), (-3.4, 0.2, 0), 0, 1.2)
    stelle(lambda: ku.laterne(1.05, True, stil_="haken"), (2.15, 3.0, 0), 180, 1.5)


def lichtung():
    """Kahler Holzplatz im Wald: Baumstrümpfe, liegende Stämme und Haufen von Spänen. Hier hat jemand gehäckselt."""
    import kulisse as ku

    flaeche("#54773c", "#64843e", 0.0, 0.6)
    bahn("#8d7052", "#9a7c5c", [(-0.4, -8), (-0.1, -4), (0.2, -1), (-0.5, 2.0), (-2.6, 4.4), (-6, 5.6)], 2.3)
    bahn("#8d7052", "#9a7c5c", [(0.2, -1.4), (0.6, 1.0), (1.8, 3.4), (4.6, 5.4), (7, 6)], 1.5, 0.014)
    tannen(((-4.8, 8.4, 2.0), (-2.9, 9.8, 2.1), (-1.0, 11.0, 2.2), (0.9, 11.2, 2.2), (2.8, 10.0, 2.1), (4.8, 8.6, 2.0), (-2.0, 13.4, 2.3), (2.0, 13.6, 2.3), (0.0, 14.4, 2.4)), 0.0, WALDGRUEN)
    baeume(((-3.6, 7.4, 1.6), (3.7, 7.6, 1.6)), ("#a8862e", "#b0602c"))
    for i, (x, y) in enumerate(((-0.5, 6.6), (0.9, 7.4), (-1.9, 7.6), (2.4, 5.9), (0.6, 5.2), (-2.6, 2.3), (2.5, 0.4))):
        stelle(ku.wurzelstock, (x, y, 0), i * 60, 1.4)
    stelle(lambda: ku.stamm_liegend(2.2, 0.2), (2.6, 4.5, 0), -14, 1.25)
    stelle(lambda: ku.holzstoss(), (-2.7, 6.1, 0), 8, 1.4)
    spaene(-1.2, 5.2, 0.85, 100, 1, 0.5)
    spaene(1.7, 6.6, 0.8, 90, 2, 0.5)
    spaene(2.35, 2.4, 0.55, 60, 3, 0.3)
    laternen(((-2.35, 3.6, True), (2.75, 3.1, True)), 1.4)
    gras_dicht(70, lambda x, y: abs(x) > 1.7)


def furt():
    """Der Weg geht mitten durch den Bach: Er fliesst zwischen Hund und Maschinen."""
    import kulisse as ku

    flaeche("#558a42", "#64984a", 0.0, 0.6)
    bahn("#a08466", "#ae9272", [(-0.8, -8), (-0.5, -4), (0.1, -1), (0.3, 2.4), (-0.6, 5.2), (0.8, 9), (0.4, 13)], 2.4)
    wasserband([(-7.5, 0.3), (-3.6, -0.3), (-1.2, -0.5), (1.2, -0.3), (3.6, 0.2), (7.5, 0.0)], 1.9)
    streuen(lambda i: ku.felsen(0.5, 0.26, "#868a90", i % 4), [(-1.35, -1.35, 0.8), (-1.6, 0.35, 0.9), (1.55, -1.1, 0.9), (1.7, 0.65, 0.8), (-0.55, -0.85, 0.62), (0.05, -0.25, 0.6), (0.6, 0.3, 0.62), (-2.6, -1.5, 1.0), (2.7, 1.2, 1.0)])
    for i, (x, y, g) in enumerate(((-2.9, 6.6, 1.6), (3.0, 7.0, 1.7), (-5.4, 6.0, 1.8), (5.6, 6.4, 1.8))):
        stelle(lambda i=i: ku.weide(2.0, ("#7f9f48", "#6f9444")[i % 2], i), (x, y, 0), i * 40, g)
    baeume(((-1.5, 10.4, 1.7), (1.9, 10.8, 1.7), (-3.6, 11.4, 1.8), (4.0, 11.6, 1.8), (0.2, 13.6, 1.8)), ("#4f8a3e", "#5c8c3c"))
    streuen(lambda i: ku.schilf(0.8, i % 4), [(-2.15, 0.9, 1.2), (2.35, 1.1, 1.2), (-3.0, 0.9, 1.3), (3.3, 1.2, 1.3), (-2.2, -1.75, 1.1), (2.5, -1.6, 1.1)])
    stelle(lambda: ku.wegweiser(), (1.95, 4.2, 0), -8, 1.4)
    stelle(lambda: ku.boot(), (-3.2, 3.2, 0), 24, 1.3)
    laternen(((-2.2, 3.7, True), (2.55, 3.3, True)), 1.4)
    gras_dicht(80, lambda x, y: abs(x) > 1.6 and not -1.9 < y < 1.1)


def muehle():
    """Hof vor der Wassermühle, das Rad steht im Bach."""
    import kulisse as ku

    flaeche("#558a42", "#64984a", 0.0, 0.6)
    bahn("#a08466", "#ae9272", [(-0.5, -8), (-0.2, -4), (0.2, -1), (0.0, 2.0), (-1.0, 4.2)], 3.0)
    stelle(ku.muehle, (-1.55, 8.4, 0), 8, 1.55)
    wasserband([(-7.5, 5.4), (-2.5, 5.3), (0.8, 5.5), (3.4, 4.9), (7.5, 4.6)], 1.9, 2)
    stelle(ku.muehlrad, (1.05, 6.7, -0.3), 0, 1.65)
    for i, (x, y, g) in enumerate(((3.3, 8.4, 1.8), (-5.2, 7.6, 1.8), (5.8, 7.6, 1.8))):
        stelle(lambda i=i: ku.weide(2.0, ("#7f9f48", "#6f9444")[i % 2], i), (x, y, 0), i * 40, g)
    baeume(((1.6, 12.4, 1.8), (4.4, 12.0, 1.8), (-4.4, 12.4, 1.8)), ("#4f8a3e", "#5c8c3c"))
    stelle(ku.saecke, (-2.5, 3.0, 0), 0, 1.5)
    stelle(ku.muehlstein, (2.45, 2.7, 0), 0, 1.5)
    stelle(ku.fass, (-3.1, 3.7, 0), 0, 1.4)
    streuen(lambda i: ku.schilf(0.8, i % 4), [(-3.4, 4.1, 1.3), (2.6, 3.7, 1.3), (3.4, 3.8, 1.4), (1.5, 4.2, 1.0)])
    laternen(((-2.0, 4.1, True), (2.2, 3.9, True)), 1.4)
    gras_dicht(70, lambda x, y: abs(x) > 1.9 and y < 3.5)


def fahne(farbe, lang=0.62):
    """Zerrissenes Tuch im Sturm, weht nach links."""
    from formen import platte, rohr, stoff

    rohr([(0, 0, 0), (0, 0, 1.35)], 0.03, stoff("#6f5140"), je=1, n=10, linie=0.012)
    oben_, unten_ = [], []
    for i in range(11):
        q = i / 10
        welle = 0.05 * math.sin(q * 9) * q
        oben_.append((-lang * q, 1.3 + welle + 0.06 * q))
        unten_.append((-lang * q * (0.94 + 0.08 * (i % 2)), 1.3 - 0.27 * (1 - 0.45 * q) + welle))
    platte([*oben_, *reversed(unten_)], 0.02, stoff(farbe), linie=0.012)


def sattel():
    """Zuoberst auf dem Pass: Der Weg zwängt sich zwischen Felswänden hindurch, alles steht schief im Wind."""
    import kulisse as ku
    from formen import rohr, stoff

    flaeche("#aab6d0", "#bcc8de", 0.0, 0.5, 0.05, 2)
    bahn("#6c6a78", "#7a7886", [(0.6, -8), (0.3, -4), (-0.3, -0.5), (0.1, 2.6), (0.5, 5.4), (0.0, 9), (0.2, 15)], 2.7, 0.07)
    for i, (x, y, b, h, g) in enumerate(((-3.9, 6.4, 1.8, 2.5, 1.7), (3.9, 6.8, 1.8, 2.7, 1.7), (-3.2, 10.4, 1.8, 2.3, 1.9), (3.4, 10.8, 1.8, 2.2, 1.9), (-4.4, 2.8, 1.5, 1.5, 1.5), (4.4, 3.0, 1.5, 1.5, 1.5))):
        stelle(lambda i=i: ku.fels_gross(b, h, i + 2), (x, y, 0), i * 25, g)
    stelle(ku.berghuette, (-2.0, 8.2, 0), 14, 0.95)
    # Seilbahnstütze
    m = stoff("#59616c")
    for s in (-1, 1):
        rohr([(2.0 + s * 0.42, 7.6, 0), (2.0 + s * 0.12, 7.6, 3.6)], 0.06, m, je=1, n=8, linie=0.016)
    for z, b in ((0.9, 0.35), (1.8, 0.27), (2.7, 0.2)):
        rohr([(2.0 - b, 7.6, z), (2.0 + b, 7.6, z)], 0.035, m, je=1, n=8, linie=0.012)
    rohr([(1.45, 7.6, 3.55), (2.55, 7.6, 3.55)], 0.06, m, je=1, n=8, linie=0.016)
    for x, ziel in ((1.5, (-9, 16, 6.2)), (2.5, (9, 3, 3.2))):
        rohr([(x, 7.6, 3.6), ziel], 0.016, stoff("#2c2a2c", matt=True), je=1, n=6, linie=0.006)
    for x, y, w, f in ((-2.15, 4.4, 9, "#b8443a"), (2.25, 4.9, 12, "#d9a03a"), (-1.6, 6.0, 7, "#4f86b0")):
        schief(lambda: fahne(f), (x, y, 0), w, 1.5)
    for x, y, w in ((-1.95, 1.9, 8), (1.9, 2.6, 13), (1.35, 7.0, 6), (-2.1, -0.4, 12)):
        schief(ku.stangen, (x, y, 0), w, 1.35)
    stelle(lambda: ku.steinmann(True), (2.45, 1.0, 0), 0, 1.6)
    stelle(lambda: ku.wegweiser(True), (-2.55, 3.2, 0), 6, 1.4)
    r = random.Random(9)
    streuen(lambda i: ku.schneehaufen(0.9, 0.22, i % 4), [(x, y, r.uniform(0.7, 1.1)) for x, y in ((r.uniform(-5, 5), r.uniform(-5, 6)) for _ in range(32)) if abs(x) > 2.0])


def schief(fn, ort, grad, g):
    from formen import gruppe

    with gruppe(ort, (0, -grad, 0), g):
        fn()


# Dunklere Flanken als bei KA.BERGHIMMEL: Ohne Werk davor hingen die Schneekuppen sonst frei am Himmel
SATTELBERGE = himmel([(0, "#141a3a"), (0.35, "#333d72"), (0.6, "#5a5a8c"), (1, "#46506a")], 130, 7, [(0.55, 0.45, "#232c54", 0.09), (0.62, 0.22, "#1a2244", 0.0)])


def sattelhimmel(b, h):
    """Berge ohne Werk, darüber lange Schneefahnen im Wind."""
    a = SATTELBERGE(b, h)
    r = random.Random(3)
    for _ in range(26):
        x, y, l = r.uniform(-0.1, 1.0) * b, r.uniform(0.12, 0.6) * h, r.uniform(0.12, 0.35) * b
        for i in range(22):
            q = i / 21
            leuchte(a, x + l * q, y - 0.05 * h * q + 0.008 * h * math.sin(q * 5), 0.011 * b * (0.5 + q), (0.62, 0.7, 0.86), 0.075 * math.sin(math.pi * q))
    return np.clip(a, 0, 1)


def heimweg():
    """Dorfstrasse, die heimführt: Alle Laternen und Fenster brennen wieder."""
    import kulisse as ku

    platz(("#a2937c", "#968770", "#ab9c86", "#8c7e68"), "#74695a")
    for i, (x, y, w, g, art) in enumerate(((-3.7, 5.2, 34, 1.7, 3), (3.7, 5.4, -34, 1.7, 0), (-3.1, 9.0, 24, 1.7, 1), (3.1, 9.2, -24, 1.7, 2), (-2.6, 13.0, 14, 1.7, 0), (2.7, 13.2, -14, 1.7, 3))):
        stelle(lambda: ku.fachwerk(1.2, 1.5, *KA.HAUS[art], i + 1), (x, y, 0), w, g)
    stelle(ku.wohnhaus, (0.1, 17.5, 0), 4, 1.5)
    for x, y in ((-2.05, 3.2), (2.1, 3.4), (-1.55, 7.0), (1.6, 7.2), (-1.3, 10.8), (1.35, 11.0)):
        stelle(lambda: ku.laterne(1.05, True), (x, y, 0), 0, 1.45)
    lichterkette([(-2.05, 5.0), (2.1, 5.2)], 2.7, 8)
    lichterkette([(-1.6, 8.8), (1.65, 9.0)], 2.7, 7)
    for i, (x, y) in enumerate(((-2.5, 4.1), (2.6, 4.3), (-1.95, 7.9), (2.0, 8.1))):
        stelle(lambda: ku.kuebel(("#c8505c", "#e6c65a")[i % 2], i), (x, y, 0), 0, 1.4)
    stelle(lambda: ku.bank(), (2.75, 2.4, 0), -20, 1.3)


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


# Alle ungefähr so gross im Bild wie Ronja; ohne Eintrag gilt die Grösse des Modells
AKTGROESSE = {"gaius": 0.88, "ivy": 1.1}


def spielhund(wer, pose, ort, dreh, g, phase, **ueber):
    """Der Hund, mit dem gespielt wird, mit denselben Sachen wie auf seinen Karten (deck.py)."""
    import hund

    if pose == "muede" and hund.daten(wer)["ohr"]["typ"] != "haenge":
        ueber["ohr"] = (3.2, 3.2)
    zubehoer = ["geschirr", "ball"] if wer == "hera" and pose == "stand" else None
    tier(wer, pose, ort, dreh, g * AKTGROESSE.get(wer, 1.0), phase, zubehoer, **ueber)


def akt1(wer="ronja"):
    """Etwas raschelt im Garten."""
    garten()
    maschine("toaster", (1.35, 2.2, 0.02), -30, 2.0)
    maschine("toaster", (0.35, 1.0, 0.02), -40, 1.9, 0.5)
    maschine("maehroboter", (0.55, 3.6, 0.02), -15, 2.0)
    spielhund(wer, "stand", (-0.72, -2.2, 0.03), 56, 1.9, 0.2, schau=-24)


def akt2(wer="ronja"):
    """Das Dorf ist wach, aber niemand mehr draussen."""
    gassen()
    maschine("kehrmaschine", (0.75, 5.0, 0.03), -18, 1.8)
    maschine("drohne", (-0.85, 3.0, 1.75), 20, 1.8)
    maschine("boiler", (1.55, 2.6, 0.03), -30, 1.9, 0.5)
    spielhund(wer, "stand", (-0.72, -2.2, 0.03), 56, 1.9, 0.2, schau=-24)


def akt3(wer="ronja"):
    """Vor dem Werk."""
    hof()
    maschine("werk", (0.3, 4.0, 0.04), -12, 2.9, phase=0)
    spielhund(wer, "stand", (-0.7, -2.3, 0.05), 60, 1.8, 0.2, schau=-20, kopf=(0, 14, 0))


def ende_sieg():
    """Morgen am Pass: Das Werk ist aus, das Rudel ist da."""
    erloschen(hof)
    maschine("werk", (0.6, 4.6, 0.04), -14, 2.3, tot=0.55, phase=2)
    for n, x, y, w, g in (("gaius", -1.38, 0.5, -60, 2.0), ("ava", -0.72, 0.9, -72, 2.1), ("hera", 0.62, 0.9, -104, 2.25), ("tschiggi", 1.34, 0.4, -118, 2.1), ("yuki", -0.98, -1.9, -60, 1.55), ("ivy", 0.98, -1.8, -120, 1.6)):
        tier(n, "sitz" if n in ("ava", "tschiggi", "yuki") else "wache", (x, y, 0.05), w, g, 0.1)
    tier("ronja", "schmusen", (0.0, -2.6, 0.05), -80, 1.7, 0.2)


def ende_schlaf(wer="ronja"):
    """Der Hund hat sich hingelegt. Morgen wieder."""
    import kulisse as ku

    garten()
    stelle(ku.kuscheldecke, (-0.1, -2.2, 0.0), 10, 1.4)
    spielhund(wer, "muede", (-0.1, -2.2, 0.17), -24, 2.0, 0.0, schau=-118, rute=(182, -60, -120), becken=(-0.12, 0.115), vn=(0.24, 0, 0), vf=(0.2, 0, 0))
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
    "wald": (wald, [(1.85, 2.7, 1.6, 90, WARM), (*VORN, 190, (1.0, 0.86, 0.68)), (0.3, 8.0, 1.8, 120, (0.5, 0.8, 0.8)), (0.2, 13.0, 1.8, 120, (0.5, 0.8, 0.8))], KA.WALDNACHT, oben(KA.WALDHIMMEL, 0.62), {}),
    "lichtung": (lichtung, [(-2.3, 3.2, 1.6, 80, WARM), (2.7, 2.7, 1.6, 70, WARM), (*VORN, 180, (1.0, 0.84, 0.66)), (0.0, 7.6, 2.4, 110, (0.7, 0.85, 0.8))], KA.WALDNACHT, oben(KA.WALDHIMMEL, 0.62), {}),
    "furt": (furt, [(-2.15, 3.3, 1.6, 70, WARM), (2.5, 2.9, 1.6, 70, WARM), (*VORN, 170, (1.0, 0.84, 0.66)), (0.3, 7.6, 2.0, 90, (0.6, 0.8, 1.0))], KA.NACHT, oben(KA.STERNENHIMMEL, 0.62), {}),
    "muehle": (muehle, [(-1.95, 3.7, 1.6, 80, WARM), (2.15, 3.5, 1.6, 60, WARM), (*VORN, 170, (1.0, 0.84, 0.66)), (-1.2, 6.6, 1.5, 60, WARM)], KA.NACHT, oben(KA.STERNENHIMMEL, 0.62), {}),
    "pass": (sattel, [(-1.6, 7.2, 0.9, 60, WARM), (*VORN, 170, (1.0, 0.84, 0.7)), (0.2, 9.0, 2.6, 160, KALT)], KA.SCHNEENACHT, oben(sattelhimmel, 0.62), {}),
    "heimweg": (heimweg, [(-2.0, 2.8, 1.6, 110, WARM), (2.05, 3.0, 1.6, 110, WARM), (-1.5, 6.6, 1.6, 90, WARM), (1.55, 6.8, 1.6, 90, WARM), (0.0, 10.4, 1.7, 120, WARM), (0.0, 14.8, 1.7, 90, WARM), (*VORN, 170, (1.0, 0.8, 0.6))], KA.NACHT, oben(KA.STERNENHIMMEL, 0.62), {}),
}
BILDER = {
    "titel": (titel, [(-1.3, -0.9, 1.5, 70, WARM), (-1.2, -5.0, 2.0, 210, (1.0, 0.84, 0.68)), (0.4, 9.0, 2.4, 160, KALT)], KA.SCHNEENACHT, oben(titelhimmel, 0.62, 0.47), dict(hoehe=1.7, horizont=0.47)),
    "akt1": (akt1, ORTE["garten"][1], KA.NACHT, ORTE["garten"][3], {}),
    "akt2": (akt2, [*ORTE["gassen"][1], (-1.4, -6.0, 1.6, 90, WARM)], KA.NACHT, ORTE["gassen"][3], {}),
    "akt3": (akt3, [*ORTE["hof"][1], (0.0, 1.6, 1.4, 60, KALT), (-1.4, -6.0, 1.6, 90, (1.0, 0.84, 0.68))], KA.SCHNEENACHT, ORTE["hof"][3], {}),
    "ende_sieg": (ende_sieg, [(0.6, -7.0, 1.6, 230, (1.0, 0.86, 0.7))], KA.MORGEN, oben(KA.MORGENHIMMEL, 0.62), {}),
    "ende_schlaf": (ende_schlaf, [(1.35, -1.1, 1.0, 45, WARM), (-0.2, -6.0, 1.5, 130, (1.0, 0.8, 0.6)), (-2.0, 6.4, 1.2, 60, WARM)], SCHLAFNACHT, ORTE["garten"][3], {}),
}
# Aktbilder und Schlaf auch mit den anderen Hunden: akt1_gaius und so weiter. Ohne Zusatz ist es Ronja
SPIELHUNDE = ("gaius", "hera", "yuki", "ivy", "ava", "tschiggi")
BILDER |= {f"{b}_{h}": (partial(BILDER[b][0], h), *BILDER[b][1:]) for b in ("akt1", "akt2", "akt3", "ende_schlaf") for h in SPIELHUNDE}
