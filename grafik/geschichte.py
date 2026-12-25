"""Titelbild und Talkarte, dazu die Bausteine für die Kacheln der Geschichte (kacheln.py).

grafik/blender.sh grafik/geschichte.py [talkarte titel] [--grob]
  --grob  halbe Auflösung, nur ins Arbeitsverzeichnis (Probe)
Im Manifest: bilder.talkarte, bilder.titel.
Die Talkarte ist eine Karte wie die anderen, nur mit kleinen Kulissen. Die Orte der zehn Karten stehen in ORTE.
"""
import math
import random
import sys

import numpy as np
from PIL import Image

import karten as K
import malen
from karten import ERDE, schneeboden, waldboden, wiese
from malen import X, Y, linie_abstand, rauschen, stufe, wasser, weg
from packen import teil_schreiben, webp

GROB = "--grob" in sys.argv

# --- Talkarte -----------------------------------------------------------------------------------

TAL = 99
# Orte der Karten 1 bis 10 in Weltpixeln, gleich wie TALPUNKTE in src/ui/szenen.ts (Bild 1200 × 540, sicher sind die mittleren 960)
ORTE = [(200, 440), (325, 345), (220, 235), (375, 175), (505, 280), (590, 415), (745, 430), (880, 330), (775, 210), (985, 150)]


def talweg(je=12):
    """Derselbe Linienzug, den die Oberfläche als Lichterweg zeichnet (`talweg` in src/ui/szenen.ts)."""
    aus = [(-40, 505), (90, 470)]
    for i in range(9):
        a, b, c, e = ORTE[max(0, i - 1)], ORTE[i], ORTE[i + 1], ORTE[min(9, i + 2)]
        u, v = [tuple(q[k] + f * (z[k] - w[k]) / 5 for k in (0, 1)) for q, f, z, w in ((b, 1, c, a), (c, -1, e, b))]
        for n in range(je):
            t = n / je
            aus.append(tuple((1 - t) ** 3 * b[k] + 3 * t * (1 - t) ** 2 * u[k] + 3 * t * t * (1 - t) * v[k] + t**3 * c[k] for k in (0, 1)))
    return [*aus, ORTE[-1]]


def ruhe():
    """Dunkelt die Orte im hellen Schnee sanft ab, damit Name und Sterne darauf lesbar bleiben."""
    a = np.ones_like(X, np.float32)
    for (x, y), t in zip(ORTE[7:], (0.15, 0.3, 0.42)):
        a *= 1 - t * np.exp(-(((X - x) / 85) ** 2) - ((Y - y - 22) / 52) ** 2)
    return a


def rund(p, je=8):
    """Catmull-Rom durch alle Punkte."""
    q = [p[0], *p, p[-1]]
    aus = []
    for a, b, c, d in zip(q, q[1:], q[2:], q[3:]):
        for i in range(je):
            t = i / je
            aus.append(tuple(0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t**3) for k in (0, 1)))
    return [*aus, p[-1]]


FLUSS = [(640, -30), (628, 60), (604, 130), (586, 200), (582, 270), (558, 345), (512, 410), (498, 470), (520, 580)]


def tal(k):
    """Das ganze Tal: unten links der Garten, oben links der Wald, Bach und Mühle in der Mitte, rechts das Dorf, oben das Werk."""
    import kulisse as ku

    for f in (K.wald_kulissen, K.bach_kulissen, K.dorf_kulissen, K.berg_kulissen):
        f()
    K.KULISSEN.update({
        "heim": ku.wohnhaus, "scheune": ku.scheune, "schopf": ku.gartenhaus, "obst1": lambda: ku.baum(1.7, "#6f9a3c", 11, frucht="#c8402f", breit=1.1), "obst2": lambda: ku.baum(1.6, "#86923c", 17, frucht="#d87a30"),
        "gbaum": lambda: ku.baum(1.9, "#4c8640", 1), "gbusch": lambda: ku.busch(0.8, 0.46, "#467f40", 1), "beet": lambda: ku.beet(1.35, 0.6, "kopfsalat", 1),
        "halle1": lambda: ku.halle(2.4, 1.3, 1.4), "schlot": ku.schlot, "schlot2": lambda: ku.schlot(3.0, 0.3), "kessel": ku.kessel, "ballen": ku.heuballen, "zelt": ku.zelt,
    })
    k.sperre = k.d[::2, ::2] < 17
    for x, y in ORTE:
        # Knopf, darunter Name und Sterne
        k.sperren(x, y, 40)
        k.sperren(x, y + 38, 44)
    df, _ = linie_abstand(rund(FLUSS))
    k.sperre |= df[::2, ::2] < 24
    warm = lambda x, y, kraft=12, h=0.35: k.licht(x, y, h, kraft)

    def setze(liste):
        for n, x, y, g in liste:
            k.setze(n, x, y, g)
            k.sperren(x, y - 10, abs(g) * 62)
    # Garten
    setze((("heim", 98, 412, 0.36), ("schopf", 300, 512, 0.42), ("beet", 105, 492, 0.42), ("beet", 105, 512, 0.42), ("obst1", 244, 366, 0.34), ("obst2", 402, 366, 0.34), ("obst1", 312, 456, 0.32), ("obst2", 258, 476, 0.32), ("scheune", 420, 500, 0.44), ("ballen", 366, 512, 0.4), ("ballen", 468, 520, 0.4)))
    warm(100, 446, 16), warm(305, 526, 8), warm(420, 514, 14)
    # Wald: Zelt an der Lichtung
    setze((("zelt", 466, 142, 0.36), ("lagerfeuer", 442, 140, 0.3), ("moos3", 150, 205, 0.4), ("moos1", 312, 262, 0.4)))
    warm(442, 144, 14)
    # Mühle am Bach
    setze((("muehle", 662, 322, 0.38), ("boot", 505, 462, 0.36), ("weide1", 448, 400, 0.42), ("weide2", 722, 352, 0.36), ("weide1", 428, 308, 0.36)))
    k.setze("rad", 636, 341, 0.3)
    warm(662, 340, 14)
    # Dorf
    setze((("haus3", 672, 384, 0.33), ("riegel1", 852, 452, 0.33), ("haus2", 806, 366, 0.31), ("riegel3", 908, 464, 0.34), ("riegel2", 972, 372, 0.34), ("haus1", 962, 440, 0.36), ("riegel4", 1012, 430, 0.34), ("haus4", 852, 512, 0.38),
           ("riegel1", 912, 516, 0.36), ("haus2", 970, 512, 0.36), ("haus3", 806, 534, 0.37), ("turm", 1040, 372, 0.4), ("riegel3", 1040, 505, 0.36), ("linde", 672, 505, 0.36), ("linde", 1100, 470, 0.42)))
    for x, y in ((852, 466), (672, 398), (806, 380), (972, 388), (990, 446), (850, 526), (940, 526), (806, 546), (1040, 392)):
        warm(x, y, 9)
    # Berge mit dem Werk
    setze((("huette", 690, 206, 0.32), ("halle1", 985, 100, 0.46), ("halle1", 1082, 138, 0.42), ("halle1", 892, 122, 0.36), ("kessel", 1140, 168, 0.42)))
    k.setze("schlot2", 962, 70, 0.44)
    k.setze("schlot", 1012, 72, 0.44)
    k.setze("schlot", 1096, 104, 0.42)
    warm(692, 218, 10)
    for x, y in ((985, 126), (1082, 162), (892, 144), (1140, 182)):
        k.licht(x, y, 0.35, 18, K.KALT)
    r = random.Random(99)
    for x, y, g in ((690, 60, 0.5), (770, 44, 0.55), (850, 56, 0.52), (712, 128, 0.42), (820, 120, 0.4), (1170, 80, 0.6), (1190, 190, 0.6), (1130, 250, 0.42), (1070, 30, 0.5), (900, 30, 0.5), (1190, 280, 0.5)):
        k.setze(f"wand{r.randint(1, 3)}", x, y, g * r.choice((1, -1)))
        k.sperren(x, y - 20, g * 85)
    # Bewuchs je Gegend
    wald = lambda x, y: 0.95 if y < 330 - 0.12 * x and x < 560 else 0.0
    berg = lambda x, y: 0.75 if x > 660 and y < 292 - 0.0 * x else 0.0
    k.streue(["tanne1", "tanne2", "tanne3", "tanne1", "buche2", "buche3"], 120, wald, (0.34, 0.46), 27, 1, (0, 360))
    k.streue(["stanne1", "stanne2", "stanne3"], 34, berg, (0.3, 0.42), 32, 2, (0, 360))
    k.streue(["obst1", "obst2"], 18, lambda x, y: 0.9 if 300 < x < 480 and y > 330 else 0, (0.34, 0.42), 34, 3, (0, 360))
    k.streue(["gbaum", "gbusch"], 26, lambda x, y: 0.8 if x < 300 and y > 325 else 0, (0.32, 0.44), 34, 4, (0, 360))
    k.streue(["erle", "birke", "busch1"], 34, lambda x, y: 0.8 if 430 < x < 740 and y > 230 else 0, (0.32, 0.42), 32, 5, (0, 360))
    k.streue(["linde", "busch1"], 22, lambda x, y: 0.7 if x > 660 and y > 300 else 0, (0.3, 0.4), 34, 6, (0, 360))
    k.streue(["sfels1", "haufen1"], 26, berg, (0.3, 0.5), 30, 7)

    def boden():
        b = wiese(k, "#639a48", "#4f863c", "#7aac52", 201, ("#4a8a34", "#83b452", "#3c7434", "#92bd5a"))
        unruhe = (rauschen(207, 70) - 0.5) * 120
        def mische(grund, m):
            b.a = b.a * (1 - m[..., None]) + grund.a * m[..., None]
        mische(waldboden(k, 202, menge=2500), stufe(335 - 0.12 * X - Y + unruhe, -8, 8) * stufe(560 - X + unruhe * 0.6, -8, 8))
        # Felder ums Dorf
        for x, y, br, h, c, t in ((1120, 400, 70, 40, "#b8a85a", 7), (1130, 330, 60, 26, "#8fa050", 6), (300, 380, 46, 24, "#a89a52", 6)):
            q = np.maximum(np.abs((X - x) + (Y - y) * 0.3) / br, np.abs(Y - y) / h) + (rauschen(208, 20) - 0.5) * 0.12
            m = stufe(q, 1.0, 0.96)
            b.lege(c, m, 0.85)
            b.lege("#5f5a34", m * stufe(np.sin((X * 0.35 + Y) / t * 2.4), 0.55, 0.8), 0.4)
        grenze = stufe(X - 655 + unruhe * 0.8, -4, 4) * stufe(292 - Y + unruhe * 0.5, -4, 4)
        mische(schneeboden(k, 203), grenze)
        q = np.hypot((X - 1010) / 150, (Y - 122) / 50) + (rauschen(209, 20) - 0.5) * 0.4
        b.lege("#565c70", stufe(q, 1.0, 0.9), 0.85)
        q = np.hypot((X - 900) / 165, (Y - 462) / 82) + (rauschen(210, 22) - 0.5) * 0.3
        mische(K.dorfboden(204, stein=(9, 6)), stufe(q, 1.0, 0.96))
        breite = 13 + 7 * stufe(Y, 150, 420)
        d, s = linie_abstand(rund(FLUSS))
        b.lege("#a89878", stufe(breite - d + (rauschen(205, 14) - 0.5) * 10, -7, -5), 0.9)
        e = wasser(b, breite - d, s, K.BACHFARBEN, 206, 14)
        weg(b, k.d, k.s, dict(ERDE, grund="#c4a476", hell="#d8ba8a", dunkel="#ab8c62"), breite=10, start=211)
        # Brücke: Bretter, wo der Weg über das Wasser geht
        im = stufe(k.d, 12.5, 11) * stufe(e, -6, -4)
        b.lege("#8a6440", im)
        b.lege("#4a3222", im * stufe(np.sin(k.s / 1.15), 0.8, 0.95), 0.8)
        b.lege("#c89a66", stufe(np.abs(k.d - 11.5), 1.6, 0.8) * stufe(e, -7, -5))
        return b

    return boden, dict(himmel=(0.11, 0.15, 0.31), sonne=(0.55, 0.7, 1.05), kraft=0.95, richtung=(-0.6, 0.3, 0.6), winkel=4, satt=1.08, kontrast=1.1, schein=0.7, danach=lambda k, a: K.nebel(k, a * 0.92 * ruhe()[..., None], "#5f7488", 0.16, 21))


def talkarte():
    wegpunkte = [dict(x=x, y=y) for x, y in talweg()]
    K.ZUSATZ[TAL] = dict(wege=[dict(punkte=wegpunkte)], plaetze=[], korb=dict(x=-500, y=-500), laternen=[], zonen=[])
    K.BAU[TAL] = tal
    if "--malen" not in sys.argv:
        K.karte_rendern(TAL, GROB)
    else:
        K.KULISSEN.clear()
    _, bild, _ = K.zusammensetzen(TAL)
    bild.save(K.ARBEIT / "talkarte.png")
    fertig("talkarte", bild, 82)


def fertig(name, bild, qualitaet):
    if not GROB:
        teil_schreiben("karten", {"bilder": {name: webp(bild, f"bilder/{name}", qualitaet)}})


# --- Szenen mit perspektivischer Kamera ----------------------------------------------------------

TITEL = (2400, 1080)
WARM, KALT = (1.0, 0.62, 0.28), (0.25, 0.8, 1.0)


def aufnahme(name, bau, stimmung, groesse):
    """Wie bei den Karten: ein Lauf nur Farbe, einer nur Licht.

    bau() stellt Szene und Kamera auf und gibt (Lampen, Himmel) zurück: Lampen als (x, y, z, Kraft, Farbe).
    Gibt (Bild mal Deckung, Deckung, Himmel, punkt) zurück; punkt(x, y, z) nennt die Bildpixel eines Orts der Szene.
    """
    import bpy
    from bpy_extras.object_utils import world_to_camera_view
    from mathutils import Vector

    import kulisse as ku
    import stil
    from formen import szene

    ordner = K.ARBEIT / "szenen"
    ordner.mkdir(parents=True, exist_ok=True)
    sc = szene(16 if GROB else 48)
    K.grafikkarte(sc)
    ku.neu()
    stil.LICHT = stil.Vector((-0.45, -0.5, 0.75)).normalized()
    lampen, hinten = bau()
    b, h = groesse
    sc.render.resolution_x, sc.render.resolution_y = groesse
    sc.render.resolution_percentage = 50 if GROB else 100
    bpy.context.view_layer.update()

    def punkt(x, y, z):
        q = world_to_camera_view(sc, sc.camera, Vector((x, y, z)))
        return q.x * b, (1 - q.y) * h

    sc.render.filepath = str(ordner / f"{name}_farbe.png")
    bpy.ops.render.render(write_still=True)
    K.weiss(stimmung)
    for x, y, z, kraft, farbe in lampen:
        K.lampe((x, y, z), kraft, farbe, 0.12)
    sc.cycles.samples = 32 if GROB else 128
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = sc.cycles.diffuse_bounces = 2
    sc.render.image_settings.file_format = "OPEN_EXR"
    sc.render.image_settings.color_depth = "16"
    sc.render.filepath = str(ordner / f"{name}_licht.exr")
    bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(sc.render.filepath)
    a = np.empty(im.size[0] * im.size[1] * 4, np.float32)
    im.pixels.foreach_get(a)
    a = a.reshape(im.size[1], im.size[0], 4)[::-1]
    licht = np.stack([np.asarray(Image.fromarray(a[..., i].copy(), "F").resize(groesse, Image.BICUBIC)) for i in range(4)], -1)
    farbe = np.asarray(Image.open(ordner / f"{name}_farbe.png").convert("RGBA").resize(groesse, Image.BICUBIC), np.float32) / 255
    deckt = farbe[..., 3:]
    vorn = malen.beleuchten(farbe[..., :3] * deckt, licht[..., :3] / np.maximum(licht[..., 3:], 0.05), stimmung)
    return vorn, deckt, hinten, punkt


def vor_himmel(vorn, deckt, feld):
    """Setzt das Bild vor den Himmel. Der Schein der Lampen strahlt auch über ihn."""
    a = vorn * deckt + feld * (1 - deckt)
    return 1 - (1 - a) * (1 - vorn * (1 - deckt) * 0.9)


def vignette(a):
    h, b = a.shape[:2]
    y, x = np.mgrid[0:h, 0:b].astype(np.float32)
    r = np.hypot((x / b - 0.5) * 1.75, (y / h - 0.5) * 1.6)
    return a * (1 - 0.3 * stufe(r, 0.62, 1.25))[..., None]


def szenenbild(name, bau, stimmung, groesse):
    vorn, deckt, hinten, _ = aufnahme(name, bau, stimmung, groesse)
    bild = malen.als_bild(vignette(vor_himmel(vorn, deckt, np.asarray(hinten(*groesse), np.float32))))
    bild.save(K.ARBEIT / "szenen" / f"{name}.png")
    fertig(name, bild, 82)


def stelle(fn, ort, dreh=0.0, g=1.0):
    from formen import gruppe

    with gruppe(ort, (0, 0, dreh), g):
        fn()


def tier(name, pose, ort, dreh, g, phase=0.0, zubehoer=None, **ueber):
    """Hund auf seinen Platz. Die Kamera muss schon stehen, die Kontur richtet sich nach ihr."""
    import hund

    if name == "yuki" and zubehoer is None:
        zubehoer = ["weste"]  # daran erkennt man Yuki auch im Spiel

    o = hund.stelle(name, pose, phase, (0, 0, 0), dreh, 1.0, zubehoer, ueber)
    o.location, o.scale = ort, (g,) * 3
    hund.kontur_ausrichten(o)
    return o


def maschine(name, ort, dreh, g=1.0, t=0.0, tot=None, **mehr):
    """Maschine oder Boss (das Werk mit phase=0 bis 2). dreh: 0 schaut zur Kamera. tot: Grad des Zerfalls 0 bis 1."""
    import bosse
    import maschinen as M

    import kulisse as ku

    licht = 1.0 if tot is None else 0.0
    alt = M.glimm
    M.glimm = bosse.glimm = lambda farbe=M.KALT, staerke=1.0: ku.kalt(farbe, 3.2) if licht else alt(farbe, 0.0)
    fn, masse = {**M.BAU, **bosse.BAU}[name]
    M._lage.update(ko=tot, licht=licht, nr=0, still=None, gross=masse * g, blick=dreh)
    try:
        stelle(lambda: fn(t, **mehr), ort, dreh, masse * g)
    finally:
        M.glimm = bosse.glimm = alt


def flaeche(farbe, fleck, z=0.0, skala=0.7, wellen=0.0, start=0):
    """Grosser Boden mit leichten Buckeln."""
    from formen import stoff, tuch

    def fn(u, v):
        x, y = (u - 0.5) * 44, -7 + 40 * v * v
        w = wellen * (math.sin(x * 0.7 + start) * math.cos(y * 0.5 + start * 2) + 0.5 * math.sin(x * 1.7 + y))
        return (x, y, z + w * min(1, max(0, (y + 1) / 5) + 0.25))
    tuch(fn, stoff(farbe, matt=True, muster=("flecken", fleck, skala, 0.52)), 0.01, nu=120, nv=80, linie=0)
    return fn


def himmel(stufen, sterne=0, start=1, ketten=(), punkte=(), dunst=None):
    """Gemalter Himmel. stufen: [(Höhe 0 oben bis 1 unten, Farbe)], ketten: Bergrücken [(Höhe, Ausschlag, Farbe, Schnee)],
    punkte: Lichter im Tal [(x0, x1, y0, y1, Anzahl)]."""
    def male(b, h):
        y, x = np.mgrid[0:h, 0:b].astype(np.float32)
        x, y = x / b, y / h
        t = [s for s, _ in stufen]
        c = np.stack([malen.f(q) for _, q in stufen])
        a = np.stack([np.interp(y, t, c[:, i]) for i in range(3)], -1)
        r = np.random.default_rng(start)
        fein = lambda n, k: np.interp(np.arange(b) / b * n, np.arange(n + 2), np.random.default_rng(start * 100 + k).random(n + 2))
        for _ in range(sterne):
            u, v, g = r.uniform(0, b), r.uniform(0, h * 0.45), r.uniform(0.7, 2.0)
            i, j = int(v), int(u)
            fl = a[max(0, i - 5) : i + 6, max(0, j - 5) : j + 6]
            yy, xx = np.mgrid[0 : fl.shape[0], 0 : fl.shape[1]]
            fl += (np.exp(-((yy - 5) ** 2 + (xx - 5) ** 2) / g**2) * r.uniform(0.3, 0.8))[..., None] * np.array([0.9, 0.95, 1.0])
        # Wolkenbänder
        w = np.asarray(Image.fromarray(r.random((24, 9), np.float32), "F").resize((b, h), Image.BICUBIC))
        a += (stufe(w, 0.6, 0.75) * stufe(y, 0.55, 0.3) * 0.05)[..., None] * np.array([1.0, 0.8, 0.85])
        for k, (hoehe, aus, farbe, schnee) in enumerate(ketten):
            grat = hoehe - aus * (0.62 * fein(6, 3 * k) + 0.28 * fein(17, 3 * k + 1) + 0.1 * fein(60, 3 * k + 2))
            m = stufe(y - grat[None, :], -0.0012, 0.0012)[..., None]
            q = malen.f(farbe) * np.ones_like(a)
            if schnee:
                zack = 0.035 * fein(90, 50 + k)[None, :] + 0.02 * np.sin(x * 160 + y * 90)
                tief = schnee * (0.25 + 1.0 * fein(14, 70 + k))[None, :]
                s = stufe(grat[None, :] + tief - y + zack - 0.02, 0, 0.004)
                q = q + (malen.f("#a9b4d6") - q) * (s * 0.7)[..., None]
            q = q + (a[int(min(0.98, hoehe) * h), :][None] - q) * (stufe(y - grat[None, :], 0.0, 0.3) * 0.25)[..., None]
            a = a * (1 - m) + q * m
        for x0, x1, y0, y1, n in punkte:
            for _ in range(n):
                u, v = r.uniform(x0, x1) * b, r.uniform(y0, y1) * h
                leuchte(a, u, v, r.uniform(1.4, 2.6), (1.0, 0.75, 0.4), 0.9)
                leuchte(a, u, v, r.uniform(9, 16), (1.0, 0.55, 0.2), 0.16)
        return np.clip(a, 0, 1)
    return male


def leuchte(a, x, y, r, farbe, kraft):
    """Weicher Lichtpunkt, additiv."""
    n = int(r * 3) + 1
    i0, i1, j0, j1 = max(0, int(y) - n), min(a.shape[0], int(y) + n), max(0, int(x) - n), min(a.shape[1], int(x) + n)
    if i0 >= i1 or j0 >= j1:
        return
    yy, xx = np.mgrid[i0:i1, j0:j1]
    a[i0:i1, j0:j1] += (np.exp(-((yy - y) ** 2 + (xx - x) ** 2) / r**2) * kraft)[..., None] * np.array(farbe, np.float32)


def werk_fern(a, x, y, g):
    """Silhouette des Werks am Pass: Hallen, Schlote, kalte Fenster, Rauch. x, y in Bildpixeln, g Breite."""
    from PIL import ImageDraw

    im = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
    z = ImageDraw.Draw(im)
    s = g / 100
    dunkel = "#1b2038"
    for u, h, w in ((-26, 58, 7), (-10, 74, 8), (8, 52, 7)):
        z.polygon([(x + (u - w / 2) * s, y), (x + (u - w * 0.36) * s, y - h * s), (x + (u + w * 0.36) * s, y - h * s), (x + (u + w / 2) * s, y)], fill=dunkel)
    dach = [(-50, 0), (-50, -20)]
    for i in range(6):
        dach += [(-50 + i * 17, -32), (-50 + (i + 1) * 17, -20)]
    z.polygon([(x + u * s, y + v * s) for u, v in [*dach, (52, 6), (-50, 6)]], fill=dunkel)
    fenster = [(x + (-44 + i * 12) * s, y - 11 * s) for i in range(8)]
    for u, v in fenster:
        z.rectangle((u - 2.6 * s, v - 3.4 * s, u + 2.6 * s, v + 3.4 * s), fill="#8feaff")
    a[:] = np.asarray(im, np.float32) / 255
    for u, v in fenster:
        leuchte(a, u, v, 9 * s, (0.2, 0.75, 1.0), 0.28)
    leuchte(a, x, y - 14 * s, 70 * s, (0.1, 0.5, 0.75), 0.4)
    r = random.Random(3)
    for u, h in ((-26, 58), (-10, 74), (8, 52)):
        for i in range(16):
            leuchte(a, x + (u + i * i * 0.34 + r.uniform(-2, 2)) * s, y - (h + 5 + i * 5.5) * s, (4 + i * 1.25) * s, (0.35, 0.42, 0.55), 0.13 * (1 - i / 17))


def gras_vorn(y, farben, start=0, n=26, breite=4.2, g=(0.3, 0.45)):
    from formen import grasbueschel, stoff

    r = random.Random(start)
    for i in range(n):
        grasbueschel((-breite + 2 * breite * i / (n - 1) + r.uniform(-0.1, 0.1), y + r.uniform(-0.2, 0.2), -0.03), r.uniform(*g), stoff(r.choice(farben)), i + start, 7, 0.05)


def streuen(fn, orte):
    for i, (x, y, g) in enumerate(orte):
        stelle(lambda i=i: fn(i), (x, y, 0), i * 47, g)


def talnacht(b, h, dampf=False, werk=True):
    """Blick vom Aussichtsfels ins Tal: Berge, das Werk am Pass, unten der Weg mit seinen Lampen. dampf: Das Werk stösst weisse Wolken aus.
    werk=False: Blick zurück vom Pass, statt des Werks die Lichter der Häuser im Tal."""
    from PIL import ImageDraw

    a = himmel([(0, "#0b1322"), (0.3, "#16263c"), (0.5, "#2c3f58"), (0.6, "#5a5a68"), (1, "#1a2a34")], 170, 3,
               [(0.62, 0.4, "#22344a", 0.06), (0.66, 0.2, "#1a2c3e", 0), (0.72, 0.1, "#152832", 0)])(b, h)
    if werk:
        werk_fern(a, 0.585 * b, 0.47 * h, 0.15 * b)
    if dampf:
        for u, v in ((-26, 58), (-10, 74), (8, 52)):
            for k in range(9):
                leuchte(a, (0.585 + 0.0015 * u + 0.004 * k + 0.0012 * k * k) * b, (0.47 - 0.0034 * v - 0.02 - 0.034 * k) * h, (0.012 + 0.0055 * k) * b, (0.72, 0.84, 0.95), 0.17 * (1 - k / 10))
        a[:] = np.clip(a, 0, 1)
    # Tal: Wälder in Stufen, dazwischen der Weg mit seinen Lampen
    im = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
    z = ImageDraw.Draw(im)
    weg_ = rund([(0.36 * b, 1.02 * h), (0.43 * b, 0.86 * h), (0.55 * b, 0.77 * h), (0.6 * b, 0.7 * h), (0.55 * b, 0.645 * h), (0.59 * b, 0.59 * h), (0.585 * b, 0.49 * h)], 24)
    r = random.Random(8)

    def wald(y0, y1, farbe, gross, n):
        for _ in range(n):
            x, y = r.uniform(0, b), r.uniform(y0, y1) * h
            if min(math.hypot(x - u, (y - v) * 2) for u, v in weg_[::4]) < gross * 1.1:
                continue
            g = gross * r.uniform(0.7, 1.3)
            for s in range(3):
                z.polygon([(x - g * (0.42 - 0.1 * s), y - g * 0.36 * s), (x, y - g * (0.75 + 0.36 * s)), (x + g * (0.42 - 0.1 * s), y - g * 0.36 * s)], fill=farbe)
    wald(0.6, 0.68, "#182e36", 0.03 * h, 260)
    for (x0, y0), (x1, y1) in zip(weg_, weg_[1:]):
        q = 0.5 * max(3, 0.05 * h * max(0.0, (y0 / h - 0.47) * 1.3) ** 1.2 + 3)
        for t in range(8):
            x, y = x0 + (x1 - x0) * t / 8, y0 + (y1 - y0) * t / 8
            z.ellipse((x - q * 1.4, y - q * 0.8, x + q * 1.4, y + q * 0.8), fill="#4a5258")
    wald(0.69, 0.78, "#142a30", 0.05 * h, 170)
    wald(0.82, 1.02, "#10222a", 0.09 * h, 90)
    a = np.asarray(im, np.float32) / 255
    for k, i in enumerate((8, 27, 42, 56, 70, 84, 97, 109, 120, 130)):
        x, y = weg_[i]
        g = 0.4 + (y / h - 0.5) * 3.0
        x += (22 if k % 2 else -22) * g
        y -= 14 * g
        a[int(y) : int(y + 16 * g), int(x) - 1 : int(x) + 1 + int(g)] = (0.05, 0.07, 0.09)
        leuchte(a, x, y, 5 * g + 1, (1.0, 0.86, 0.6), 1.0)
        leuchte(a, x, y, 26 * g, (1.0, 0.6, 0.22), 0.42)
        leuchte(a, x, y, 70 * g, (1.0, 0.5, 0.15), 0.12)
    if not werk:
        for mx, my, weit, n in ((0.3, 0.66, 0.07, 26), (0.5, 0.615, 0.05, 22), (0.2, 0.76, 0.05, 14), (0.7, 0.68, 0.05, 14)):
            for _ in range(n):
                x, y = (mx + r.gauss(0, weit / 2)) * b, (my + r.gauss(0, 0.014)) * h
                leuchte(a, x, y, 0.0022 * h, (1.0, 0.84, 0.52), 0.95)
                leuchte(a, x, y, 0.014 * h, (1.0, 0.6, 0.22), 0.3)
            leuchte(a, mx * b, my * h, weit * b, (1.0, 0.55, 0.2), 0.12)
    return np.clip(a, 0, 1)


def boden_aussicht(x, y):
    """Höhe der Kuppe am Aussichtsfels."""
    t = min(1, max(0, (1.4 - x) / 1.2))
    return -0.02 + 0.06 * math.sin(x * 0.9 + 1) - 0.2 * max(0, y - 0.4 - 0.16 * (x + 1)) ** 2 - 0.62 * t * t * (3 - 2 * t) - 0.03 * max(0, 1.0 - x) ** 2


def aussicht():
    """Kuppe mit dem Aussichtsfels, Gras und Blumen."""
    import kulisse as ku
    from formen import stein, stoff, tuch

    tuch(lambda u, v: ((u - 0.5) * 16, -6 + 11 * v, boden_aussicht((u - 0.5) * 16, -6 + 11 * v)), stoff("#46743e", matt=True, muster=("flecken", "#527f44", 1.0, 0.52)), 0.01, nu=120, nv=80, linie=0)
    stein((2.0, 0.0, -0.15), (2.3, 1.7, 0.9), stoff("#7d8490", muster=("flecken", "#8b929c", 1.6, 0.55)), 5, kantig=0.45, linie=0.03)
    stein((3.3, -0.3, -0.1), (1.1, 1.0, 0.5), stoff("#717884"), 8, kantig=0.45, linie=0.03)
    r = random.Random(1)
    orte = [(x, y, r.uniform(0.7, 1.05)) for x, y in ((r.uniform(-4, 4.2), r.uniform(-3.4, 0.6)) for _ in range(70)) if not (0.9 < x < 3.6 and y > -0.9)]
    for i, (x, y, g) in enumerate(orte):
        stelle(lambda i=i: ku.gras(0.26, ("#4f8a3c", "#5a9444", "#467c38")[i % 3], i % 5), (x, y, boden_aussicht(x, y)), i * 47, g)
    for i, (x, y) in enumerate(((1.0, -1.7), (3.5, -1.8), (2.3, -2.3), (-0.6, -1.5), (0.2, -2.6))):
        stelle(lambda i=i: ku.blumen(("#c8d0f0", "#e6c65a"), 6, 0.24, 0.5, start=i % 4), (x, y, boden_aussicht(x, y)), 0, 0.8)
    gras_vorn(-4.4, ("#2c5a30", "#356a34", "#284f2c"), 1)


def titel():
    """Ronja sitzt auf dem Aussichtsfels und schaut zum Werk am Pass, das Rudel um sie herum. Unten führen die Lampen durchs Tal.
    Links ist es ruhig für Schriftzug und Knöpfe; auf dem Tablet fällt dieser Teil weg."""
    def bau():
        import kulisse as ku
        from formen import perspektive

        perspektive((0.0, -9.0, 2.5), (0.0, 0, 1.62), 46)

        aussicht()
        tier("ronja", "wache", (1.95, -0.1, 0.46), 128, 2.7, 0.2, kopf=(14, 6, 0))
        for n, pose, x, y, z, w, g in (("gaius", "stand", 0.45, -0.1, None, 128, 1.9), ("tschiggi", "wache", 1.0, 0.85, None, 120, 1.7), ("yuki", "wache", 3.0, -0.4, 0.36, 122, 1.8), ("ava", "wache", 2.62, 0.7, 0.15, 118, 1.75),
                                    ("hera", "wache", -0.3, 0.35, None, 124, 1.7), ("ivy", "wache", 1.3, -1.05, -0.38, 112, 1.6)):
            tier(n, pose, (x, y, boden_aussicht(x, y) + 0.02 if z is None else z), w, g, 0.1)
        stelle(lambda: ku.laterne(0.95, True, stil_="haken"), (3.2, 0.3, 0.0), 180, 2.5)
        return [(2.85, -0.9, 2.5, 60, WARM), (2.6, -2.6, 1.9, 70, WARM), (0.9, -2.6, 1.8, 22, WARM)], talnacht
    szenenbild("titel", bau, dict(himmel=(0.075, 0.105, 0.22), sonne=(0.45, 0.62, 1.0), kraft=0.7, richtung=(-0.5, 0.5, 0.6), winkel=4, satt=1.08, kontrast=1.08), TITEL)


def garten():
    """Haus, Zaun und Bäume hinter der Szene."""
    import kulisse as ku

    stelle(ku.wohnhaus, (-3.4, 6.2, 0), 14, 1.7)
    for i, (x, y, g) in enumerate(((2.6, 6.4, 1.8), (5.2, 4.6, 1.8), (-7.0, 5.0, 1.8), (0.4, 7.6, 1.6))):
        stelle(lambda i=i: ku.baum(1.9, ("#4c8640", "#5c9040")[i % 2], i + 1), (x, y, 0), i * 70, g)
    for x in range(4):
        stelle(lambda: ku.zaun(1.2, 0.5, "#a98a66"), (0.6 + x * 1.7, 4.3, 0), 0, 1.4)
    stelle(lambda: ku.busch(0.8, 0.46, "#467f40", 1), (4.4, 2.6, 0), 0, 1.6)
    stelle(lambda: ku.busch(0.7, 0.42, "#4c8440", 2, "#d98aa8"), (-4.6, 2.4, 0), 0, 1.6)


def lichterkette(p, hoehe, je, an=True):
    import kulisse as ku
    from formen import gruppe, rohr, stoff

    orte = []
    for x, y in p:
        rohr([(x, y, 0), (x, y, hoehe + 0.1)], 0.04, stoff("#6f5140"), je=1, n=10, linie=0.014)
    for (x0, y0), (x1, y1) in zip(p, p[1:]):
        f = lambda t: (x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, hoehe - 1.4 * t * (1 - t))
        rohr([f(i / 14) for i in range(15)], 0.011, stoff("#2c2a2c", matt=True), je=1, n=6, linie=0.006)
        for i in range(je):
            x, y, z = f((i + 0.5) / je)
            with gruppe((x, y, z - 0.12), groesse=1.6):
                ku.birne(an)
            orte.append((x, y, z - 0.14))
    return orte


def weg_vorn(farbe, hell):
    """Weg von unter dem Bildrand bis vors Haus. Die Platte liegt flach: Ihr z zeigt am Boden nach vorne."""
    from formen import platte, stoff

    platte([(-2.9, 8), (2.9, 8), (1.7, -0.5), (0.9, -3.0), (-0.9, -3.0), (-1.7, -0.5)][::-1], 0.02, stoff(farbe, matt=True, muster=("flecken", hell, 1.8, 0.5)), (0, 0, 0.012), (90, 0, 0), linie=0.02)


BILDER = {"talkarte": talkarte, "titel": titel}

if __name__ == "__main__":
    wahl = [a for a in sys.argv[1:] if not a.startswith("-")] or list(BILDER)
    for n in wahl:
        BILDER[n]()
