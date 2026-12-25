"""Die zehn Maschinen: abgenutztes Blech, Rost, Kabel, kaltes Glimmen aus dem Inneren. Keine Gesichter.

grafik/blender.sh grafik/maschinen.py [toaster waschmaschine ...] [--probe] [--packen]
--packen rendert nichts und packt nur die vorhandenen Rohbilder neu.
--probe rendert je Ansicht nur ein Bild und zwei Bilder k.o. und packt nichts, für schnelle Formproben.
Ohne Namen entstehen alle. Bosse stehen in bosse.py und benutzen dieselben Bauteile, der Atlas je Maschine entsteht einzeln.

Bauweise: Vorne ist -y, Boden z = 0, 1 Einheit = 100 Weltpixel. Jede Maschine ist eine Funktion bau(t) mit t = 0..1 im Lauf.
Was beim k.o. abfallen soll, steht in einem `teil`, der Rest gehört zum Rumpf (`rumpf`), der einsackt.
"""
import math
import random
import sys
from contextlib import contextmanager

import numpy as np
from PIL import Image, ImageFilter

import formen
import stil
from ansicht import FIGUR
from formen import ARBEIT, F, TAU, gruppe, kugel, misch, platte, ring, rohr, stoff, szene, zylinder
from mathutils import Euler, Matrix, Vector
from packen import RAND, SEITE, atlas, teil_schreiben

# Kaltes Glimmen, von innen nach aussen
KERN, KALT, TIEF, AUS = "#e8fdff", "#7fe6ff", "#1f8fc4", "#141a22"
RUSS, EISEN, STAHL, GUMMI, ROST = "#23262e", "#4a4f5a", "#8a93a0", "#2b2c33", "#6a4030"
KONTUR = 0.011

BLICKE = {"seite": 56, "vorne": 13, "hinten": 163}
KO_BLICK = 40
LAUF, KO = 8, 6
KO_ZEIT = (0.05, 0.2, 0.38, 0.58, 0.8, 1.0)
KO_LICHT = (1.0, 0.75, 0.35, 0.55, 0.12, 0.0)

_lage = {"ko": None, "licht": 1.0, "nr": 0, "still": None, "gross": 1.0, "blick": 0}


# --- Stoffe -----------------------------------------------------------------------------------


def blech(farbe, rost=0.4, skala=5.0, licht=0.3, dreck=0.8, rostfarbe=ROST):
    """Lackiertes Blech: Rostflecken mit dunklem Rand, Laufspuren, zum Boden hin dunkler, drei Helligkeiten, kalter Lichtrand."""
    key = ("blech", farbe, rost, skala, licht, dreck, rostfarbe)
    if key in formen._stoffe:
        return formen._stoffe[key]
    m, n, l = stil._material("blech")

    def steck(wert, sockel):
        if isinstance(wert, (int, float)):
            sockel.default_value = wert
        elif isinstance(wert, tuple):
            sockel.default_value = (*wert, 1) if len(sockel.default_value) == 4 else wert
        else:
            l.new(wert, sockel)

    def rechne(art, a, b):
        k = n.new("ShaderNodeMath")
        k.operation = art
        steck(a, k.inputs[0])
        steck(b, k.inputs[1])
        return k.outputs[0]

    def mische(fac, a, b, art="MIX"):
        k = n.new("ShaderNodeMix")
        k.data_type, k.blend_type = "RGBA", art
        for i, w in ((0, fac), (6, a), (7, b)):
            steck(w, k.inputs[i])
        return k.outputs[2]

    def rauschen(vektor, mass, detail=2.0):
        k = n.new("ShaderNodeTexNoise")
        k.inputs["Scale"].default_value, k.inputs["Detail"].default_value = mass, detail
        l.new(vektor, k.inputs["Vector"])
        return k.outputs[0]

    def punkt(richtung):
        k = n.new("ShaderNodeVectorMath")
        k.operation = "DOT_PRODUCT"
        k.inputs[1].default_value = Vector(richtung).normalized()
        l.new(geo.outputs["Normal"], k.inputs[0])
        return k.outputs["Value"]

    geo = n.new("ShaderNodeNewGeometry")
    koord = n.new("ShaderNodeTexCoord").outputs["Object"]
    # Dieselbe Rauschwolke an anderer Stelle je Farbe, damit sich Flecken nicht wiederholen
    versatz = n.new("ShaderNodeVectorMath")
    versatz.inputs[1].default_value = (sum(F(farbe)) * 7, skala, rost * 9)
    l.new(koord, versatz.inputs[0])
    ort = versatz.outputs[0]
    basis = F(farbe)
    if dreck:
        zug = n.new("ShaderNodeVectorMath")
        zug.operation = "MULTIPLY"
        zug.inputs[1].default_value = (16, 16, 1.6)
        l.new(ort, zug.inputs[0])
        spur = rechne("GREATER_THAN", rauschen(zug.outputs[0], 1.0, 1), 0.57)
        basis = mische(rechne("MULTIPLY", spur, 0.3 * dreck), basis, tuple(c * 0.42 for c in F(farbe)))
    if rost:
        fleck = rauschen(ort, skala, 3)
        grenze = 0.7 - 0.27 * rost
        basis = mische(rechne("GREATER_THAN", fleck, grenze - 0.028), basis, F(misch(rostfarbe, "#1c1512", 0.6)))
        basis = mische(rechne("GREATER_THAN", fleck, grenze), basis, F(rostfarbe))
    hell = punkt(stil.LICHT)
    dunkel = mische(1.0, basis, (0.4, 0.44, 0.58), "MULTIPLY")
    farbe_aus = mische(rechne("GREATER_THAN", hell, 0.12), dunkel, basis)
    farbe_aus = mische(rechne("MULTIPLY", rechne("GREATER_THAN", hell, 0.68), 0.1), farbe_aus, (0.85, 0.92, 1.0))
    if licht:
        farbe_aus = mische(rechne("MULTIPLY", rechne("GREATER_THAN", hell, 0.93), licht), farbe_aus, (0.9, 0.96, 1.0))
    farbe_aus = mische(rechne("MULTIPLY", rechne("GREATER_THAN", punkt((0.55, 0.75, 0.35)), 0.62), 0.45), farbe_aus, F("#a9cdf5"))
    # Zum Boden hin wird es dunkler
    tr, mr = n.new("ShaderNodeSeparateXYZ"), n.new("ShaderNodeMapRange")
    l.new(geo.outputs["Position"], tr.inputs[0])
    l.new(tr.outputs[2], mr.inputs[0])
    for i, w in ((1, 0.0), (2, 0.32 * _lage["gross"]), (3, 0.45), (4, 0.0)):
        mr.inputs[i].default_value = w
    farbe_aus = mische(mr.outputs[0], farbe_aus, F("#15161f"))
    em, aus = n.new("ShaderNodeEmission"), n.new("ShaderNodeOutputMaterial")
    l.new(farbe_aus, em.inputs[0])
    l.new(em.outputs[0], aus.inputs[0])
    formen._stoffe[key] = m
    return m


def glimm(farbe=KALT, staerke=1.0):
    """Leuchtende Fläche. Erlischt beim k.o. mit dem Licht der Maschine."""
    return stoff(misch(AUS, farbe, max(0.0, min(1.0, staerke * _lage["licht"]))), matt=True)


def flackern(t, start=0.0, tief=0.25):
    """Ruhiges Flackern, das über eine Laufrunde aufgeht."""
    return 1 - tief * (0.5 + 0.5 * math.sin(TAU * t + start)) * (0.6 + 0.4 * math.sin(TAU * 2 * t + start * 2.3))


# --- Bauteile ---------------------------------------------------------------------------------


def kiste(*args, **kw):
    """Wie formen.kiste, aber mit ebenen Seitenflächen: Sonst zieht die runde Kante schräge Schatten übers Blech."""
    o = formen.kiste(*args, **kw)
    o.modifiers.new("eben", "WEIGHTED_NORMAL").weight = 100
    o.modifiers.move(len(o.modifiers) - 1, 0)
    return o


def _basis(ort, dreh):
    return Matrix.LocRotScale(Vector(ort), Euler([math.radians(w) for w in dreh]), None)


@contextmanager
def teil(ort=(0, 0, 0), dreh=(0, 0, 0), wucht=1.0, boden=0.05, liegt=None):
    """Gruppe, die beim k.o. wegfliegt und liegen bleibt. ort ist zugleich der Drehpunkt, boden die Höhe in Ruhe,
    liegt die Drehung am Boden in Grad (für Langes, das sonst schräg in der Luft stehen bliebe)."""
    _lage["nr"] += 1
    k = _lage["ko"]
    if k is None or not wucht:
        with gruppe(ort, dreh) as e:
            yield e
        return
    # Ausgangslage im Stand der ganzen Maschine, ohne den kippenden Rumpf: Das Teil löst sich und fällt für sich allein.
    stand = Matrix()
    for eltern in formen._eltern[1:]:
        stand = stand @ (_lage["still"][1] if _lage["still"] and eltern == _lage["still"][0] else eltern.matrix_basis)
    lage = stand @ _basis(ort, dreh)
    p = lage.translation.copy()
    z = random.Random(_lage["nr"] * 7 + 3)
    g = _lage["gross"]
    a = math.radians(_lage["blick"])
    zur_welt = Matrix.Rotation(a, 3, "Z")
    ab = zur_welt @ p
    x = (0.5 if ab.x > 0 else -0.5) + z.uniform(-0.6, 0.6)
    hoch, fall = z.uniform(0.7, 1.3) * wucht * g, 4.4 * g
    # Aufschlag aus z + hoch·t - fall/2·t² = boden
    auf = (hoch + math.sqrt(max(0, hoch**2 + 2 * fall * max(0, p.z - boden)))) / fall
    s = min(k, auf)
    weit = 0.42 * wucht * g * (s + 0.25 * max(0, k - auf))
    ab.x += x * weit
    # Nichts fliegt auf die Kamera zu: Unter dem Standpunkt ist im Bild kaum Platz
    ab.y += abs(z.uniform(0.1, 0.7)) * weit + max(0, 0.04 - ab.y) * min(1, k / auf) * 0.8
    ort_neu = zur_welt.inverted() @ ab
    ort_neu.z = max(boden, p.z + hoch * s - fall / 2 * s * s)
    taumel = Euler([math.radians(z.choice((-1, 1)) * z.uniform(70, 200) * s * wucht) for _ in range(3)])
    if liegt:
        taumel = Euler([math.radians(w) * s / auf for w in liegt])
    alt = formen._eltern[:]
    formen._eltern[:] = alt[:1]
    try:
        with gruppe() as e:
            e.matrix_basis = Matrix.LocRotScale(ort_neu, taumel.to_quaternion() @ lage.to_quaternion(), lage.to_scale())
            # Teile in Teilen bleiben beisammen
            _lage["ko"] = None
            yield e
    finally:
        _lage["ko"] = k
        formen._eltern[:] = alt


@contextmanager
def rumpf(hoehe, wippen=(0, 0, 0), heben=0.0, kipp=(9, -13), rest=0.0):
    """Der Kern der Maschine auf `hoehe`. Beim k.o. sackt er auf `rest` ab und kippt."""
    k = _lage["ko"]
    ort, dreh, gestaucht = (0, 0, hoehe + heben), wippen, 1.0
    still = _basis(ort, dreh)
    if k is not None:
        s = min(1, k * 1.7) ** 2
        federn = 0.12 * math.sin(k * 14) * (1 - k)
        ort = (0, 0, hoehe + (rest - hoehe) * s)
        dreh = (kipp[0] * (s + federn), kipp[1] * (s + federn), 0)
        gestaucht = (1 + 0.06 * s, 1 + 0.06 * s, 1 - 0.2 * s)
    with gruppe(ort, dreh, gestaucht) as e:
        _lage["still"] = (e, still)
        yield e
    _lage["still"] = None


def lauf_fuss(phase, schritt, heben):
    """Fuss relativ zur Ruhelage: 60 % am Boden nach hinten, dann angehoben nach vorne. Gibt (y, z)."""
    p = phase % 1
    if p < 0.6:
        return -schritt / 2 + schritt * p / 0.6, 0.0
    q = (p - 0.6) / 0.4
    return schritt / 2 - schritt * (0.5 - 0.5 * math.cos(math.pi * q)), heben * math.sin(math.pi * q)


def spinnenbein(huefte, fuss, phase, schritt=0.1, heben=0.06, knie=0.12, dick=0.02, farbe=EISEN):
    """Kantiges Blechbein mit hohem Knie und Spitze."""
    dy, dz = lauf_fuss(phase, schritt, heben)
    ziel = (fuss[0] + (0.02 if fuss[0] > 0 else -0.02), fuss[1] + dy, fuss[2] + dz)
    mitte = ((huefte[0] + 2 * ziel[0]) / 3, (huefte[1] + ziel[1]) / 2, max(huefte[2], ziel[2]) + knie)
    with teil(huefte, boden=0.03):
        h = Vector(huefte)
        k, z = Vector(mitte) - h, Vector(ziel) - h
        rohr([(0, 0, 0), k], [dick * 0.9, dick * 1.15], blech(farbe, 0.35), je=1, n=8, linie=KONTUR)
        rohr([k, z], [dick * 1.2, dick * 0.35], blech(misch(farbe, "#000000", 0.25), 0.3), je=1, n=8, linie=KONTUR)
        kugel(k, dick * 1.45, blech(STAHL, 0.2), linie=KONTUR * 0.8, fein=0.5)


def stampfbein(x, y, hoehe, phase, schritt=0.12, heben=0.06, breite=0.12, tiefe=0.18, dick=0.04, farbe=EISEN):
    """Kurzes schweres Bein: Kolben mit Blechfuss."""
    dy, dz = lauf_fuss(phase, schritt, heben)
    with teil((x, y, hoehe), boden=0.05):
        rohr([(0, 0, 0.03), (0, dy * 0.4 + 0.02, (dz - hoehe) * 0.5), (0, dy, dz - hoehe + 0.04)], dick, blech(GUMMI, 0), je=1, n=12, linie=KONTUR)
        kiste((0, dy - 0.02, dz - hoehe), (breite, tiefe, 0.055), blech(farbe, 0.5), rund=0.014, unten=True, linie=KONTUR)


def rad(ort, r, breite, t, speichen=5, schritte=1, farbe=GUMMI, nabe=STAHL, stollen=0, leuchtet=False, wucht=1.0, dreh=(0, 0, 0)):
    """Rad mit Achse in x, rollt nach vorne. schritte: Speichenabstände je Runde."""
    with teil(ort, dreh, wucht=wucht, boden=breite * 0.6):
        with gruppe((-breite / 2, 0, 0), (0, 90, 0)):
            zylinder((0, 0, 0), r, breite, blech(farbe, 0.0, dreck=0), rund=min(0.02, breite * 0.3), linie=KONTUR)
            for seite in (-0.004, breite - 0.006):
                zylinder((0, 0, seite), r * 0.66, 0.01, blech(misch(nabe, "#000000", 0.45), 0.3), rund=0.002, linie=0)
            w0 = -TAU / speichen * schritte * t
            with gruppe((0, 0, 0), (0, 0, math.degrees(w0))):
                for i in range(speichen):
                    w = TAU * i / speichen
                    for z in (-0.012, breite + 0.012):
                        rohr([(0, 0, z), (r * 0.62 * math.cos(w), r * 0.62 * math.sin(w), z)], r * 0.09, blech(nabe, 0.3), je=1, n=6, linie=0.004)
                for i in range(stollen):
                    w = TAU * i / stollen
                    with gruppe((r * math.cos(w), r * math.sin(w), breite / 2), (0, 0, math.degrees(w))):
                        kiste((0, 0, 0), (r * 0.16, r * 0.16, breite * 1.02), blech(farbe, 0.2), rund=0.006, linie=KONTUR * 0.8)
            for z in (-0.02, breite + 0.02):
                kugel((0, 0, z), (r * 0.2, r * 0.2, 0.02), glimm(KALT) if leuchtet else blech(nabe, 0.3), linie=0.006, fein=0.6)


def kette(x, laenge, hoehe, breite, t, glieder=16, farbe=RUSS, schritte=1):
    """Raupenkette in Laufrichtung mit wandernden Gliedern."""
    r, gerade = hoehe / 2, laenge - hoehe
    umfang = 2 * gerade + TAU * r

    def punkt(s):
        s %= umfang
        if s < gerade:
            return -gerade / 2 + s, 0.0, 0.0
        s -= gerade
        if s < math.pi * r:
            w = s / r
            return gerade / 2 + r * math.sin(w), r - r * math.cos(w), w
        s -= math.pi * r
        if s < gerade:
            return gerade / 2 - s, hoehe, math.pi
        w = (s - gerade) / r
        return -gerade / 2 - r * math.sin(w), r + r * math.cos(w), math.pi + w

    with teil((x, 0, 0), boden=0.02, wucht=0.5):
        umriss = [punkt(umfang * i / 36)[:2] for i in range(36)]
        platte(umriss, breite * 0.86, blech(farbe, 0.0, dreck=0), (0, 0, 0), (0, 0, 90), linie=KONTUR)
        for i in range(glieder):
            y, z, w = punkt(umfang * (i + t * schritte) / glieder)
            with gruppe((0, y, z), (math.degrees(w), 0, 0)):
                kiste((0, 0, 0), (breite, umfang / glieder * 0.62, 0.035), blech(EISEN, 0.35), rund=0.006, linie=KONTUR * 0.7)
        seite = 1 if x > 0 else -1
        for i in range(3):
            y = -gerade / 2 + gerade * i / 2
            with gruppe((seite * breite * 0.42, y, r), (0, 90 * seite, 0)):
                zylinder((0, 0, 0), r * 0.55, 0.03, blech(STAHL, 0.45), linie=0.006)


def bullauge(ort, r, staerke=1.0, material=STAHL, dreh=(90, 0, 0), speichen=0, t=0.0):
    """Rundes Glas mit kaltem Licht dahinter. Schaut nach -y."""
    with gruppe(ort, dreh):
        ring((0, 0, 0.0), r, r * 0.19, blech(material, 0.3), linie=KONTUR)
        zylinder((0, 0, -0.03), r * 0.95, 0.032, glimm(TIEF, staerke), rund=0.002, linie=0)
        zylinder((0, 0, 0.0), r * 0.68, 0.006, glimm(KALT, staerke), rund=0.001, linie=0)
        zylinder((r * 0.1, -r * 0.05, 0.004), r * 0.34, 0.006, glimm(KERN, staerke), rund=0.001, linie=0)
        for i in range(speichen):
            w = TAU * (i + t) / speichen
            rohr([(0, 0, 0.014), (r * 0.86 * math.cos(w), r * 0.86 * math.sin(w), 0.014)], r * 0.075, stoff(RUSS, matt=True), je=1, n=6, linie=0)


def schlitz(ort, b, h, staerke=1.0, dreh=(0, 0, 0), tiefe=0.012):
    """Glimmender Spalt in einer Fläche nach -y."""
    with gruppe(ort, dreh):
        kiste((0, 0, 0), (b + 0.022, tiefe, h + 0.022), stoff(RUSS, matt=True), rund=0.003, linie=0)
        kiste((0, -0.004, 0), (b, tiefe, h), glimm(KALT, staerke), rund=0.003, linie=0)
        kiste((0, -0.008, 0), (b * 0.7, tiefe, h * 0.45), glimm(KERN, staerke), rund=0.002, linie=0)


def nieten(punkte, r=0.009, farbe=STAHL):
    for p in punkte:
        kugel(p, r, blech(farbe, 0.2), linie=0.004, fein=0.35)


def kabel(punkte, dick=0.014, farbe=GUMMI, **kw):
    return rohr(punkte, dick, blech(farbe, 0, dreck=0), linie=KONTUR * 0.8, n=10, **kw)


def flamme(ort, b, h, t, start=0.0):
    """Kalte Gasflamme, flackert."""
    s = 0.8 + 0.2 * math.sin(TAU * t + start)
    zug = 0.18 * b * math.sin(TAU * t + start * 1.7)
    for f, farbe, dy in ((1.0, TIEF, 0.0), (0.66, KALT, -0.006), (0.34, KERN, -0.012)):
        w, hh = b * f / 2, h * s * f * _lage["licht"] + 0.002
        platte([(-w, 0), (-w * 0.9, hh * 0.3), (zug - w * 0.25, hh * 0.66), (zug, hh), (zug + w * 0.35, hh * 0.6), (w * 0.95, hh * 0.28), (w, 0)],
               0.004, glimm(farbe), (ort[0], ort[1] + dy, ort[2]), linie=0, spitz=True)


# --- Maschinen --------------------------------------------------------------------------------


def toaster(t):
    """Skorpion aus Blech: sechs Beine, glühende Schlitze, das Kabel steht als Stachel über dem Rücken."""
    w = math.sin(TAU * 2 * t)
    for s in (-1, 1):
        for i, y in enumerate((-0.12, 0.01, 0.14)):
            spinnenbein((s * 0.1, y, 0.13), (s * 0.23, y * 1.5, 0), t + (0.5 if (i + (s > 0)) % 2 else 0), 0.09, 0.05, 0.07, 0.016)
    with rumpf(0.1, (0, 2 * w, 0), 0.008 * w, kipp=(8, 22)):
        kiste((0, 0.01, 0), (0.23, 0.37, 0.19), blech("#8f97a3", 0.42, 6, licht=0.7), rund=0.045, unten=True, linie=KONTUR)
        kiste((0, 0.01, -0.01), (0.25, 0.39, 0.045), blech(RUSS, 0.2), rund=0.012, unten=True, linie=KONTUR)
        for s in (-1, 1):
            kiste((s * 0.05, 0.02, 0.187), (0.042, 0.27, 0.014), glimm(KALT, flackern(t, s)), rund=0.003, linie=0.006)
            kiste((s * 0.05, 0.02, 0.19), (0.018, 0.22, 0.014), glimm(KERN, flackern(t, s)), rund=0.003, linie=0)
            # verkohlte Scheiben als gezackte Klingen
            with teil((s * 0.05, 0.02 + s * 0.03, 0.18), (0, s * 5, 90), boden=0.02):
                platte([(-0.09, 0), (-0.1, 0.075), (-0.06, 0.055), (-0.03, 0.1), (0.01, 0.07), (0.05, 0.095), (0.09, 0.05), (0.09, 0)],
                       0.018, blech("#3a2c27", 0.3), linie=KONTUR)
        schlitz((0, -0.178, 0.115), 0.13, 0.026, flackern(t, 1))
        for x in (-0.055, 0, 0.055):
            kiste((x, -0.182, 0.06), (0.03, 0.012, 0.02), stoff(RUSS, matt=True), rund=0.003, linie=0)
        with teil((0.115, -0.06, 0.12), boden=0.02):
            kiste((0.015, 0, 0), (0.04, 0.05, 0.025), blech(RUSS, 0.1), rund=0.006, linie=KONTUR * 0.8)
        wippe = 0.02 * math.sin(TAU * t)
        with teil((0, 0.19, 0.07), wucht=0.8, boden=0.03):
            kabel([(0, 0, 0), (0.0, 0.1, 0.05), (wippe, 0.13, 0.2), (wippe * 2, 0.04, 0.31), (wippe * 2, -0.06, 0.32)], 0.016)
            with gruppe((wippe * 2, -0.07, 0.32), (28, 0, 0)):
                kiste((0, -0.02, 0), (0.07, 0.08, 0.05), blech(RUSS, 0.2), rund=0.014, linie=KONTUR)
                for s in (-1, 1):
                    rohr([(s * 0.018, -0.05, 0), (s * 0.018, -0.12, -0.005)], [0.009, 0.005], blech("#c9d2da", 0.1), je=1, n=8, linie=0.007)


def waschmaschine(t):
    """Verbeulter Kasten auf zwei Kolbenbeinen, das Bullauge glimmt, Schläuche hängen wie Arme."""
    w = math.sin(TAU * t)
    for s in (-1, 1):
        stampfbein(s * 0.115, 0.0, 0.19, t + (0.5 if s > 0 else 0), 0.13, 0.055, 0.14, 0.2, 0.042)
    with rumpf(0.18, (0, 4 * w, 0), 0.012 * abs(math.cos(TAU * t)), kipp=(-24, 20)):
        kiste((0, 0, 0), (0.42, 0.3, 0.4), blech("#bfc0b4", 0.42, 4.2), rund=0.026, unten=True, linie=KONTUR)
        kiste((0, 0, 0), (0.43, 0.31, 0.05), blech(EISEN, 0.5), rund=0.01, unten=True, linie=KONTUR * 0.8)
        with teil((0, 0, 0.4), (0, -3, 0), boden=0.02):
            kiste((0, 0, 0), (0.45, 0.33, 0.035), blech("#6d7168", 0.55), rund=0.01, unten=True, linie=KONTUR)
        kiste((0, -0.15, 0.345), (0.37, 0.02, 0.07), blech(RUSS, 0.15), rund=0.008, linie=0.006)
        schlitz((0.09, -0.163, 0.345), 0.11, 0.018, flackern(t, 2))
        with teil((-0.105, -0.155, 0.345), (0, -9, 0), boden=0.03):
            kiste((0, -0.03, 0), (0.13, 0.08, 0.05), blech("#98a4ab", 0.4), rund=0.008, linie=KONTUR * 0.8)
        bullauge((0, -0.153, 0.175), 0.128, flackern(t, 0.5, 0.2), speichen=3, t=t)
        with teil((0.15, -0.155, 0.175), (0, 0, 0), boden=0.03):
            kiste((0.0, -0.02, 0), (0.035, 0.03, 0.09), blech(STAHL, 0.3), rund=0.008, linie=0.007)
        for s in (-1, 1):
            zug = 0.05 * math.sin(TAU * t + (0 if s > 0 else math.pi))
            with teil((s * 0.21, 0.03, 0.33), boden=0.04):
                kabel([(0, 0, 0), (s * 0.11, zug * 0.3, 0.01), (s * 0.16, zug, -0.13), (s * 0.12, zug * 1.6 - 0.03, -0.24)], 0.026, "#3b3f4a")
                with gruppe((s * 0.12, zug * 1.6 - 0.03, -0.26), (12, 0, 0)):
                    zylinder((0, 0, -0.05), 0.036, 0.06, blech(STAHL, 0.5), rund=0.006, linie=KONTUR)
                    zylinder((0, 0, -0.053), 0.022, 0.004, glimm(KALT, 0.8), rund=0.001, linie=0)


def tumbler(t):
    """Eine Trommel als einzelnes grosses Rad: rollt, das Loch in der Mitte glimmt, hinten schleift das Gehäuse nach."""
    huepf = 0.012 * abs(math.sin(TAU * t))
    r = 0.225
    with rumpf(r + 0.018, (3 * math.sin(TAU * t), 0, 0), huepf, kipp=(0, 58), rest=0.13):
        with gruppe((0, 0, 0), (0, 90, 0)):
            zylinder((0, 0, -0.095), r, 0.19, blech("#a89a72", 0.5, 5), rund=0.028, linie=KONTUR)
            w0 = -45.0 * t
            with gruppe((0, 0, 0), (0, 0, w0)):
                for i in range(8):
                    w = TAU * i / 8
                    with gruppe((r * math.cos(w), r * math.sin(w), 0), (0, 0, math.degrees(w))):
                        kiste((0.004, 0, 0), (0.045, 0.045, 0.2), blech(EISEN, 0.4), rund=0.008, linie=KONTUR * 0.8)
                for z, s in ((-0.099, -1), (0.099, 1)):
                    ring((0, 0, z), r * 0.75, 0.018, blech(STAHL, 0.45), linie=0.007)
                    zylinder((0, 0, z - 0.004), r * 0.68, 0.008, stoff(RUSS, matt=True), rund=0.001, linie=0)
                    for i in range(8):
                        w = TAU * (i + 0.5) / 8
                        kugel((r * 0.5 * math.cos(w), r * 0.5 * math.sin(w), z + s * 0.004), (0.025, 0.025, 0.004), glimm(KALT, flackern(t, i)), linie=0, fein=0.5)
                    kugel((0, 0, z + s * 0.006), (0.05, 0.05, 0.02), glimm(KERN, 1), linie=0.01, fein=0.6)
    # Gabel und mitgeschlepptes Gehäuse
    for s in (-1, 1):
        with teil((s * 0.135, 0.02, 0.25), boden=0.03):
            rohr([(0, 0, 0), (0, 0.17, 0.05), (0, 0.27, -0.08)], [0.024, 0.02, 0.018], blech(EISEN, 0.45), je=1, n=8, linie=KONTUR)
            kugel((s * 0.004, 0, 0), 0.034, blech(STAHL, 0.3), linie=0.008, fein=0.6)
    with teil((0, 0.29, 0.17 + huepf), (12, 0, 0), boden=0.05):
        platte([(-0.16, -0.09), (0.15, -0.1), (0.17, 0.06), (0.1, 0.16), (0.03, 0.1), (-0.05, 0.19), (-0.13, 0.11), (-0.17, 0.12)], 0.045,
               blech("#8f7f55", 0.6), linie=KONTUR, rund=0.008)
        kabel([(0.05, 0.03, 0), (0.07, 0.12, 0.02), (0.05, 0.16, -0.12)], 0.016)


def drohne(t):
    """Schwebt: vier Rotoren an Blecharmen, eine kalte Linse, darunter hängende Greifer. Der Schatten kommt vom Spiel."""
    hoch = 0.34
    schweb = 0.018 * math.sin(TAU * t)
    absturz = 0.0
    if _lage["ko"] is not None:
        absturz = min(1, _lage["ko"] * 1.5) ** 2
    with rumpf(hoch, (6, 3 * math.cos(TAU * t), 0), schweb, kipp=(-16, 24), rest=0.02):
        zylinder((0, 0, 0), 0.125, 0.09, blech("#6d7683", 0.4), rund=0.02, radius2=0.1, linie=KONTUR)
        zylinder((0, 0, 0.085), 0.07, 0.045, blech(EISEN, 0.4), rund=0.015, linie=KONTUR)
        kugel((0, 0, 0.14), 0.022, glimm(KALT, flackern(t, 1)), linie=0.007, fein=0.6)
        bullauge((0, -0.115, 0.035), 0.05, flackern(t, 0, 0.15), dreh=(75, 0, 0))
        for i, (sx, sy) in enumerate(((-1, -1), (1, -1), (1, 1), (-1, 1))):
            with teil((sx * 0.09, sy * 0.08, 0.05), boden=0.03):
                p = (sx * 0.15, sy * 0.11, 0.05)
                rohr([(0, 0, 0), (p[0] * 0.55, p[1] * 0.55, 0.045), p], [0.022, 0.017, 0.015], blech(EISEN, 0.4), je=1, n=8, linie=KONTUR)
                with gruppe(p):
                    zylinder((0, 0, -0.03), 0.026, 0.07, blech(RUSS, 0.2), linie=0.008)
                    ring((0, 0, 0.035), 0.112, 0.009, blech(STAHL, 0.5), linie=0.007)
                    dreh = (45 if i % 2 else 0) + (180 / 2 * t if absturz == 0 else 20 * i) * (1 if i % 2 else -1)
                    for b in range(2):
                        with gruppe((0, 0, 0.045), (9, 0, dreh + 90 * b)):
                            kiste((0, 0, 0), (0.2, 0.03, 0.007), blech("#c3ccd4", 0.3), rund=0.002, linie=0.005)
        for s in (-1, 1):
            zuck = 0.012 * math.sin(TAU * t + s)
            with teil((s * 0.045, 0, 0), boden=0.03):
                rohr([(0, 0, 0.01), (s * 0.06, -0.02, -0.07), (s * (0.02 + zuck), -0.05, -0.16)], [0.014, 0.013, 0.004], blech(STAHL, 0.4), je=1, n=8, linie=KONTUR * 0.9)
        kabel([(0, 0.05, 0), (0.02, 0.08, -0.09), (-0.01, 0.1 + 0.02 * math.sin(TAU * t), -0.19)], 0.011)


def geschirrspueler(t):
    """Panzerwagen auf Ketten: schräger Bug aus genieteten Platten, Tellerscheiben als Rückenkamm."""
    w = math.sin(TAU * 2 * t)
    for s in (-1, 1):
        kette(s * 0.185, 0.46, 0.15, 0.1, t, 14)
    with rumpf(0.09, (1.2 * w, 0, 0), 0.005 * w, kipp=(6, 10), rest=0.06):
        kiste((0, 0.03, 0), (0.3, 0.36, 0.3), blech("#5f7a78", 0.4), rund=0.018, unten=True, linie=KONTUR)
        # Bugplatte wie ein Schneepflug
        with teil((0, -0.2, 0.15), (-24, 0, 0), boden=0.03):
            kiste((0, 0, 0), (0.43, 0.04, 0.3), blech("#7c9592", 0.5, 4), rund=0.012, linie=KONTUR)
            nieten([(x, -0.024, z) for x in (-0.18, 0.18) for z in (-0.11, 0, 0.11)], 0.012)
            schlitz((0, -0.022, 0.055), 0.24, 0.024, flackern(t, 1))
            kiste((0, -0.03, -0.14), (0.45, 0.03, 0.04), blech(STAHL, 0.45), rund=0.006, linie=KONTUR)
        for s in (-1, 1):
            with teil((s * 0.2, 0.05, 0.2), (0, s * 14, 0), boden=0.02):
                kiste((0, 0, 0), (0.028, 0.33, 0.21), blech("#6d8683", 0.55, 4), rund=0.008, linie=KONTUR)
                nieten([(s * 0.018, y, z) for y in (-0.13, 0.13) for z in (-0.07, 0.07)], 0.011)
        # Teller im Korb: Sägezähne auf dem Rücken
        for i in range(4):
            gross = (0.1, 0.122, 0.115, 0.09)[i]
            with teil((0, -0.09 + i * 0.09, 0.32), boden=0.015):
                with gruppe((0, 0, 0.03), (90, 0, 0)):
                    zylinder((0, 0, 0), gross, 0.017, blech("#d5dde0", 0.25, 7), rund=0.005, linie=KONTUR)
                    ring((0, 0, 0.017), gross * 0.62, 0.005, blech(STAHL, 0), linie=0)
        kiste((0, 0.03, 0.3), (0.25, 0.32, 0.014), glimm(KALT, flackern(t, 3) * 0.9), rund=0.004, linie=0.006)
        with teil((0.09, 0.2, 0.2), boden=0.03):
            kabel([(0, 0, 0), (0.02, 0.07, 0.03), (0.02, 0.09, -0.12)], 0.02, "#3b3f4a")


def maehroboter(t):
    """Flacher Käfer: geduckter Panzer, ringsum Klingen, Grasbüschel als Tarnung, ein schmaler Sehschlitz."""
    w = math.sin(TAU * 2 * t)
    for s in (-1, 1):
        rad((s * 0.215, 0.12, 0.1), 0.1, 0.07, t, stollen=9, speichen=9)
        rad((s * 0.17, -0.17, 0.055), 0.055, 0.05, t, speichen=4, schritte=1)
    # Messerscheibe
    with teil((0, -0.03, 0.05), wucht=0.7, boden=0.02):
        with gruppe((0, 0, 0), (0, 0, 60 * t)):
            for i in range(6):
                a = TAU * i / 6
                with gruppe((0.255 * math.cos(a), 0.255 * math.sin(a), 0), (90, 0, math.degrees(a))):
                    platte([(-0.03, -0.03), (0.06, -0.012), (0.1, 0.026), (0.03, 0.03), (-0.03, 0.03)], 0.012, blech("#cfd8de", 0.25), linie=0.008, spitz=True)
    with rumpf(0.07, (1.5 * w, 0, 0), 0.004 * w, kipp=(-8, 17), rest=0.03):
        zylinder((0, 0, 0), 0.25, 0.055, blech(RUSS, 0.25), rund=0.016, linie=KONTUR)
        with teil((0, 0, 0.05), wucht=0.8, boden=0.03):
            formen.drehform([(0.255, 0), (0.25, 0.035), (0.2, 0.085), (0.12, 0.12), (0.0, 0.13)], blech("#4d6347", 0.45, 4), linie=KONTUR)
            for s in (-1, 1):
                platte([(-0.13, 0), (0.12, 0), (0.05, 0.05), (-0.09, 0.055)], 0.02, blech("#3b4d38", 0.4), (s * 0.1, 0.05, 0.08), (0, 0, 90), linie=KONTUR * 0.9)
            kiste((0, 0.12, 0.1), (0.1, 0.09, 0.05), blech(EISEN, 0.4), rund=0.012, linie=KONTUR)
            for i, (x, y, h) in enumerate(((-0.13, 0.1, 0.12), (-0.07, 0.16, 0.14), (0.12, 0.13, 0.13), (0.02, 0.06, 0.09), (0.16, 0.02, 0.09), (-0.17, 0.0, 0.08))):
                formen.grasbueschel((x, y, 0.075), h, blech(("#5c7d3f", "#48682f")[i % 2], 0, dreck=0), start=i, halme=4, breite=0.028, linie=0.007)
        schlitz((0, -0.247, 0.062), 0.2, 0.02, flackern(t, 0.7), tiefe=0.03)
        kugel((0, -0.13, 0.155), (0.032, 0.032, 0.02), glimm(KALT, flackern(t, 2, 0.5)), linie=0.008, fein=0.6)


def mikrowelle(t):
    """Breiter Kasten auf vier hohen Stelzen, darüber eine Schüssel, die den Schild ausstrahlt."""
    w = math.sin(TAU * t)
    for i, (sx, sy) in enumerate(((-1, -1), (1, 1), (1, -1), (-1, 1))):
        spinnenbein((sx * 0.15, sy * 0.08, 0.22), (sx * 0.25, sy * 0.17, 0), t + (0 if i < 2 else 0.5), 0.11, 0.055, 0.04, 0.019)
    with rumpf(0.19, (0, 2.5 * w, 0), 0.01 * math.cos(2 * TAU * t), kipp=(10, -17)):
        kiste((0, 0, 0), (0.42, 0.26, 0.23), blech("#6b6880", 0.4, 4.5), rund=0.022, unten=True, linie=KONTUR)
        kiste((-0.045, -0.13, 0.115), (0.27, 0.02, 0.17), blech(RUSS, 0.2), rund=0.01, linie=0.007)
        kiste((-0.045, -0.138, 0.115), (0.22, 0.014, 0.12), glimm(TIEF, flackern(t, 0)), rund=0.01, linie=0)
        kugel((-0.045, -0.142, 0.11), (0.085, 0.008, 0.045), glimm(KALT, flackern(t, 0)), linie=0, fein=0.6)
        kugel((-0.045, -0.147, 0.11), (0.045, 0.008, 0.022), glimm(KERN, flackern(t, 0)), linie=0, fein=0.6)
        for i in range(4):
            kiste((-0.12 + i * 0.05, -0.15, 0.115), (0.009, 0.006, 0.12), stoff(RUSS, matt=True), rund=0, linie=0)
        for i in range(3):
            kiste((0.15, -0.134, 0.06 + i * 0.055), (0.045, 0.014, 0.022), glimm(KALT, 0.4 + 0.6 * ((i + int(t * 3)) % 3 == 0)), rund=0.004, linie=0.005)
        # Strahler
        with teil((0, 0.03, 0.23), boden=0.04):
            zylinder((0, 0, 0), 0.045, 0.05, blech(EISEN, 0.4), linie=KONTUR)
            rohr([(0, 0, 0.03), (0, 0, 0.13)], 0.018, blech(STAHL, 0.4), je=1, n=8, linie=KONTUR)
            with gruppe((0, 0, 0.13), (26, 0, 18 * math.sin(TAU * t))):
                formen.drehform([(0.02, 0), (0.09, 0.02), (0.135, 0.065), (0.128, 0.07), (0.08, 0.034), (0.0, 0.022)], blech("#9299a8", 0.45), linie=KONTUR)
                formen.drehform([(0.0, 0.026), (0.075, 0.037), (0.1, 0.052), (0.0, 0.05)], glimm(TIEF, 0.9), linie=0)
                rohr([(0, 0, 0.03), (0, 0, 0.13)], [0.01, 0.007], blech(STAHL, 0.2), je=1, n=8, linie=0.007)
                kugel((0, 0, 0.14), 0.027, glimm(KERN, flackern(t, 1)), linie=0.008, fein=0.6)
        for s in (-1, 1):
            with teil((s * 0.21, 0.02, 0.12), boden=0.03):
                for i in range(3):
                    with gruppe((s * (0.015 + i * 0.02), 0, 0), (0, 90, 0)):
                        ring((0, 0, 0), 0.05 - 0.008 * i, 0.009, blech("#a4714b", 0.3), linie=0.005)


def boiler(t):
    """Hoher schmaler Druckkessel, einseitig ein Abgasrohr, die Nähte glimmen und atmen: Der platzt gleich."""
    w = math.sin(TAU * t)
    for i in range(3):
        a = TAU * i / 3 + math.pi / 2
        stampfbein(0.125 * math.cos(a), 0.1 * math.sin(a), 0.14, t + i / 3, 0.09, 0.04, 0.09, 0.12, 0.026)
    druck = 1 + 0.02 * math.sin(TAU * 2 * t)
    with rumpf(0.12, (4, 3.5 * w, 0), 0, kipp=(12, 58), rest=0.1):
        with gruppe((0, 0, 0), (0, 0, 0), (druck, druck, 1)):
            formen.drehform([(0.0, 0), (0.09, 0.012), (0.145, 0.05), (0.158, 0.1), (0.158, 0.15)], blech("#7d7466", 0.5, 4), linie=KONTUR)
            zylinder((0, 0, 0.145), 0.146, 0.034, glimm(KALT, flackern(t, 0, 0.45)), rund=0.002, linie=0)
            zylinder((0, 0, 0.175), 0.16, 0.13, blech("#968c7c", 0.42, 4), rund=0.01, linie=KONTUR)
            zylinder((0, 0, 0.3), 0.146, 0.034, glimm(KALT, flackern(t, 2, 0.45)), rund=0.002, linie=0)
            zylinder((0, 0, 0.33), 0.16, 0.13, blech("#968c7c", 0.5, 4), rund=0.01, linie=KONTUR)
            # Spannbänder und ein Riss, aus dem es leuchtet
            for z in (0.24, 0.395):
                ring((0, 0, z), 0.162, 0.01, blech(EISEN, 0.4), linie=0.006)
            platte([(-0.03, -0.07), (-0.012, -0.02), (-0.034, 0.005), (0.004, 0.075), (0.0, 0.02), (0.026, 0.0), (0.0, -0.03)], 0.02,
                   glimm(KERN, flackern(t, 1, 0.3)), (0.03, -0.155, 0.39), linie=0.009, spitz=True)
        with teil((0, 0, 0.455), boden=0.03):
            formen.drehform([(0.16, 0), (0.155, 0.03), (0.115, 0.075), (0.05, 0.1), (0.0, 0.104)], blech("#7d7466", 0.5, 4), linie=KONTUR)
            zylinder((0, 0, 0.09), 0.03, 0.04, blech(EISEN, 0.4), rund=0.004, linie=KONTUR)
            with gruppe((0, 0, 0.14), (12, 0, 40 * w)):
                ring((0, 0, 0), 0.06, 0.011, blech("#7c2f2b", 0.35), linie=0.008)
                for k in (0, 1.57):
                    rohr([(-0.06 * math.cos(k), -0.06 * math.sin(k), 0), (0.06 * math.cos(k), 0.06 * math.sin(k), 0)], 0.008, blech("#7c2f2b", 0.35), je=1, n=6, linie=0.005)
        # zwei Abgasrohre hinten, Druckflaschen an den Seiten
        for x, h in ((-0.075, 0.5), (0.085, 0.62)):
            with teil((x, 0.17, 0.1), boden=0.05, liegt=(10, 85 if x > 0 else -80, 25)):
                rohr([(0, -0.05, 0), (0, 0.01, 0.02), (0, 0.02, 0.1), (0, 0.02, h)], 0.034, blech("#8a5a40", 0.4), linie=KONTUR)
                zylinder((0, 0.02, h - 0.01), 0.048, 0.04, blech(EISEN, 0.5), rund=0.005, linie=KONTUR)
                zylinder((0, 0.02, h + 0.028), 0.032, 0.004, glimm(KALT, 0.9), rund=0.001, linie=0)
                zylinder((0, 0.02, h * 0.55), 0.044, 0.025, blech(EISEN, 0.4), rund=0.004, linie=0.007)
        for s in (-1, 1):
            with teil((s * 0.185, -0.02, 0.05), boden=0.05):
                formen.drehform([(0.0, 0), (0.05, 0.015), (0.062, 0.05), (0.062, 0.2), (0.045, 0.24), (0.016, 0.255), (0.016, 0.29), (0.0, 0.29)],
                                blech("#5d6b52", 0.45, 5), linie=KONTUR)
                ring((0, 0, 0.13), 0.064, 0.009, blech(EISEN, 0.3), linie=0.006)
                rohr([(0, 0, 0.28), (-s * 0.02, -0.02, 0.33), (-s * 0.06, 0, 0.33)], 0.012, blech(GUMMI, 0), linie=0.007)


def backofen(t):
    """Schwerer Herd: Die Klappe hängt als Kiefer offen, dahinter brennt kaltes Gas, oben ein krummes Ofenrohr."""
    w = math.sin(TAU * t)
    for i, (sx, sy) in enumerate(((-1, -1), (1, 1), (1, -1), (-1, 1))):
        stampfbein(sx * 0.17, sy * 0.1, 0.12, t + (0 if i < 2 else 0.5), 0.1, 0.045, 0.12, 0.13, 0.04)
    glut = flackern(t, 0, 0.2)
    with rumpf(0.1, (0, 2.5 * w, 0), 0.008 * math.cos(2 * TAU * t), kipp=(9, -10)):
        kiste((0, 0.02, 0), (0.5, 0.34, 0.37), blech("#6e2f35", 0.45, 4), rund=0.02, unten=True, linie=KONTUR)
        kiste((0, 0.02, 0.365), (0.54, 0.38, 0.035), blech(RUSS, 0.3), rund=0.01, unten=True, linie=KONTUR)
        kiste((0, -0.155, 0.325), (0.46, 0.02, 0.055), blech(EISEN, 0.35), rund=0.006, linie=0.006)
        for i in range(4):
            with gruppe((-0.165 + i * 0.11, -0.165, 0.325), (90, 0, 0)):
                zylinder((0, 0, 0), 0.021, 0.022, blech(STAHL, 0.3), linie=0.006)
        # Feuerraum
        kiste((0, -0.15, 0.165), (0.42, 0.02, 0.22), stoff("#0c1016", matt=True), rund=0.012, linie=0.008)
        kiste((0, -0.158, 0.09), (0.36, 0.012, 0.05), glimm(TIEF, glut), rund=0.01, linie=0)
        for i in range(5):
            flamme((-0.145 + i * 0.0725, -0.17, 0.07), 0.085, 0.17 - 0.02 * abs(i - 2), t, i * 2.1)
        # Kiefer: aufgeklappte Tür mit Rostzähnen
        with teil((0, -0.16, 0.05), (14 + 7 * math.sin(TAU * t), 0, 0), boden=0.03):
            kiste((0, -0.1, 0), (0.44, 0.2, 0.035), blech("#572329", 0.5), rund=0.01, linie=KONTUR)
            kiste((0, -0.1, 0.019), (0.36, 0.14, 0.006), glimm(TIEF, glut * 0.75), rund=0.003, linie=0)
            for i in range(6):
                platte([(-0.026, 0), (0.026, 0), (0.0, 0.085)], 0.018, blech("#c2c9ce", 0.35), (-0.18 + i * 0.072, -0.19, 0.012), linie=KONTUR * 0.8, spitz=True)
        for s in (-1, 1):
            flamme((s * 0.13, -0.03, 0.4), 0.1, 0.1, t, s * 1.3)
            flamme((s * 0.13, 0.12, 0.4), 0.09, 0.09, t, s * 2.6)
            kiste((s * 0.13, 0.04, 0.408), (0.17, 0.27, 0.012), blech(EISEN, 0.3), rund=0.004, linie=0.007)
        with teil((0.16, 0.16, 0.38), boden=0.05, liegt=(0, 88, 30)):
            rohr([(0, 0, 0), (0, 0, 0.1), (0.05, 0.02, 0.17), (0.04, 0.02, 0.26)], 0.04, blech(EISEN, 0.6), linie=KONTUR, je=3)
            with gruppe((0.038, 0.02, 0.27), (0, -6, 0)):
                zylinder((0, 0, 0), 0.052, 0.03, blech(RUSS, 0.4), rund=0.006, linie=KONTUR)


def kuehlschrank(t):
    """Hoher Klotz: obere Tür hängt offen und gibt kaltes Licht frei, Ketten halten ihn zusammen, Eis wächst heraus."""
    w = math.sin(TAU * t)
    for s in (-1, 1):
        stampfbein(s * 0.115, 0.0, 0.13, t + (0.5 if s > 0 else 0), 0.11, 0.045, 0.18, 0.27, 0.055)
    eis = blech("#a9dcea", 0, licht=0.8, dreck=0)
    with rumpf(0.11, (3, 3.5 * w, 0), 0.01 * abs(math.cos(TAU * t)), kipp=(-8, 66), rest=0.17):
        kiste((0, 0.02, 0), (0.44, 0.34, 0.68), blech("#456879", 0.4, 3.6), rund=0.03, unten=True, linie=KONTUR)
        # untere Tür, eingedrückt
        with teil((0, -0.17, 0.18), (3, 0, 0), boden=0.03):
            kiste((0, 0, 0), (0.42, 0.045, 0.32), blech("#567d8e", 0.42, 3.6), rund=0.014, linie=KONTUR)
            kiste((-0.15, -0.035, 0.06), (0.028, 0.03, 0.17), blech(STAHL, 0.35), rund=0.008, linie=0.008)
        # Kältefach
        kiste((0, -0.15, 0.52), (0.38, 0.02, 0.26), glimm(TIEF, flackern(t, 0)), rund=0.01, linie=0.008)
        kiste((0, -0.158, 0.52), (0.3, 0.014, 0.19), glimm(KALT, flackern(t, 0)), rund=0.02, linie=0)
        kugel((0.02, -0.164, 0.53), (0.1, 0.008, 0.06), glimm(KERN, flackern(t, 0)), linie=0, fein=0.6)
        for z in (0.47, 0.57):
            kiste((0, -0.172, z), (0.37, 0.012, 0.014), stoff(EISEN, matt=True), rund=0.002, linie=0)
        for i in range(6):
            h = (0.09, 0.05, 0.075, 0.045, 0.1, 0.06)[i]
            x = -0.165 + i * 0.066
            rohr([(x, -0.18, 0.655), (x, -0.182, 0.655 - h)], [0.02, 0.003], eis, je=1, n=8, linie=0.007, spitz=True)
        with teil((0.215, -0.16, 0.52), (0, 5, 68 + 7 * w), boden=0.03):
            kiste((-0.2, 0, 0), (0.4, 0.045, 0.31), blech("#567d8e", 0.42, 3.6), rund=0.014, linie=KONTUR)
            kiste((-0.2, 0.024, 0), (0.33, 0.01, 0.24), blech("#c5d6de", 0.1), rund=0.006, linie=0)
            kiste((-0.35, -0.035, -0.02), (0.028, 0.03, 0.15), blech(STAHL, 0.35), rund=0.008, linie=0.008)
        # Eis bricht oben heraus
        with teil((-0.06, 0.05, 0.67), boden=0.04):
            for x, y, h, neig in ((-0.09, 0.0, 0.12, -22), (-0.03, 0.05, 0.18, -8), (0.05, 0.0, 0.13, 14), (0.11, 0.06, 0.08, 30)):
                with gruppe((x, y, -0.02), (0, neig, 0)):
                    zylinder((0, 0, 0), 0.042, h, eis, radius2=0.004, rund=0.002, linie=KONTUR)
        # Kette quer über den Leib
        with teil((0, -0.19, 0.365), boden=0.02):
            for i in range(9):
                x = -0.2 + i * 0.05
                with gruppe((x, -0.012, 0.022 * math.cos(i * 0.8)), (90, 0, 30)):
                    ring((0, 0, 0), 0.022, 0.0085, blech(EISEN, 0.45), linie=0.006)


BAU = {
    "toaster": (toaster, 0.78), "waschmaschine": (waschmaschine, 0.84), "tumbler": (tumbler, 0.92), "drohne": (drohne, 1.0),
    "geschirrspueler": (geschirrspueler, 0.95), "maehroboter": (maehroboter, 0.95), "mikrowelle": (mikrowelle, 0.84),
    "boiler": (boiler, 0.8), "backofen": (backofen, 0.76), "kuehlschrank": (kuehlschrank, 0.78),
}


# WebP: in Spielgrösse ohne sichtbaren Unterschied zu 84, bei fast halber Dateigrösse. Gleich bei den Hunden.
QUALITAET, DECKUNG = 55, 25


# --- Bilder -----------------------------------------------------------------------------------


def leuchten(pfad, staerke=0.55):
    """Lichthof um das kalte Glimmen, damit es im Dunkeln leuchtet statt nur hell bemalt zu wirken."""
    im = Image.open(pfad).convert("RGBA")
    a = np.asarray(im).astype(np.float32) / 255
    r, g, b, alpha = (a[..., i] for i in range(4))
    maske = ((b > 0.62) & (b - r > 0.24) & (g > 0.45)) | ((b > 0.97) & (g > 0.95) & (r > 0.8) & (b - r > 0.04))
    maske = Image.fromarray((maske * alpha * 255).astype(np.uint8))
    hof = sum(np.asarray(maske.filter(ImageFilter.GaussianBlur(q))).astype(np.float32) / 255 * f for q, f in ((3, 0.6), (8, 0.8)))
    hof = np.clip(hof * staerke, 0, 0.75)
    farbe = np.array([0.36, 0.82, 1.0], np.float32)
    aussen = hof * 0.55 * (1 - alpha)
    neu_alpha = alpha + aussen
    neu_alpha[neu_alpha < 0.02] = 0
    innen = a[..., :3] + (1 - a[..., :3]) * hof[..., None] * farbe
    rgb = (innen * alpha[..., None] + farbe * aussen[..., None]) / np.maximum(neu_alpha, 1e-4)[..., None]
    aus = np.dstack([np.clip(rgb, 0, 1), np.clip(neu_alpha, 0, 1)])
    Image.fromarray((aus * 255 + 0.5).astype(np.uint8)).save(pfad)


def aufnehmen(datei, bau, groesse, blick, t=0.0, ko=None, licht=1.0, leinwand=400, unten=110):
    """Rendert ein Rohbild: Standpunkt in der Bildmitte, `unten` px über dem Rand."""
    szene(40)
    formen.stimmung(tinte="#12141c")
    _lage.update(ko=ko, licht=licht, nr=0, still=None, gross=groesse, blick=blick)
    with gruppe((0, 0, 0), (0, 0, blick), groesse):
        bau(t)
    stil.kamera((leinwand, leinwand), neigung=FIGUR, standlinie=unten)
    pfad = ARBEIT / "maschinen" / f"{datei}.png"
    stil.rendern(str(pfad), (leinwand, leinwand))
    leuchten(pfad)
    return pfad


def alle_bilder(name, bau, groesse, phase="", ko=True, probe=False, **kw):
    """Rohbilder einer Maschine: Lauf in drei Ansichten, dazu das Auseinanderfallen."""
    for blick, grad in BLICKE.items():
        for i in range(1 if probe else LAUF):
            aufnehmen(f"{name}{phase}_{blick}_{i}", bau, groesse, grad, t=i / LAUF, **kw)
    if ko:
        for i in (2, 5) if probe else range(KO):
            aufnehmen(f"{name}_ko_{i}", bau, groesse, KO_BLICK, t=0.0, ko=KO_ZEIT[i], licht=KO_LICHT[i], **kw)


def _kasten(bilder):
    k = [im.getchannel("A").point(lambda a: 255 if a > 40 else 0).getbbox() for im in bilder]
    return min(b[0] for b in k), min(b[1] for b in k), max(b[2] for b in k), max(b[3] for b in k)


def zuschneiden(gruppen, unten=110):
    """gruppen: {name: [Bilder]}. Schneidet alle Bilder gleich gross zu. Gibt (Bilder, ueber, Unterkanten) zurück.

    Tiefe Maschinen ragen bei 35 Grad nach vorne unter ihren Standpunkt. Er liegt deshalb `ueber` px über der Standlinie
    (16 px über dem Rand), in allen Folgen gleich weit: Beim Abbiegen und beim k.o. darf nichts springen.
    """
    halb, hoch = 0, 0
    unterkante = {f: _kasten(bilder)[3] - (bilder[0].height - unten) for f, bilder in gruppen.items()}
    ueber = max(0, max(unterkante.values()) - 15)
    for bilder in gruppen.values():
        b, h = bilder[0].size
        x0, y0, x1, _ = _kasten(bilder)
        halb = max(halb, b / 2 - x0 + 8, x1 - b / 2 + 8)
        hoch = max(hoch, h - unten + ueber - y0 + 8)
    halb, hoch = math.ceil(halb), math.ceil(hoch)
    aus = {}
    for folge, bilder in gruppen.items():
        b, h = bilder[0].size
        stand = h - unten + ueber
        aus[folge] = [im.crop((b // 2 - halb, stand - hoch, b // 2 + halb, stand + 16)) for im in bilder]
    return aus, ueber, unterkante


def _blattflaeche(groessen, breite):
    """Fläche der Atlasseite, wenn packen.atlas mit seite_max=breite packt. None, wenn es nicht auf eine Seite passt."""
    x = y = RAND
    zeile = b_max = h_max = 0
    for b, h in groessen:
        if b + 2 * RAND > breite:
            return None
        if x + b + RAND > breite:
            x, y, zeile = RAND, y + zeile + RAND, 0
        zeile = max(zeile, h)
        if y + h + RAND > breite:
            return None
        b_max, h_max = max(b_max, x + b + RAND), max(h_max, y + h + RAND)
        x += b + RAND
    return b_max * h_max


def enger_atlas(name, bilder, ueber):
    """Wie packen.atlas, aber mit der Seitenbreite, die am wenigsten Grafikspeicher braucht. Spart rund ein Sechstel.

    Jedes Bild bekommt den Standpunkt als Anker, `ueber` kommt aus zuschneiden.
    """
    kaesten = {n: im.getchannel("A").getbbox() for n, im in bilder.items()}
    # Reihenfolge wie in packen.atlas
    groessen = [(k[2] - k[0], k[3] - k[1]) for n, k in sorted(kaesten.items(), key=lambda e: (e[1][1] - e[1][3], e[0]))]
    wahl = [(f, b) for b in range(300, SEITE + 1, 4) if (f := _blattflaeche(groessen, b))]
    if not wahl:
        raise SystemExit(f"{name} passt nicht auf eine Atlasseite")
    return atlas(name, bilder, QUALITAET, alpha=DECKUNG, seite_max=min(wahl)[1], anker={n: (im.width / 2, im.height - 16 - ueber) for n, im in bilder.items()})


def folgen_laden(name, phase="", ko=True):
    ordner = ARBEIT / "maschinen"
    g = {blick: [Image.open(ordner / f"{name}{phase}_{blick}_{i}.png") for i in range(LAUF)] for blick in BLICKE}
    if ko:
        g["ko"] = [Image.open(ordner / f"{name}_ko_{i}.png") for i in range(KO)]
    return g


def hoehe_messen(folgen, ueber):
    """Sichtbare Höhe über dem Standpunkt in Weltpixeln, für den LP-Balken."""
    return round(max(im.height - 16 - ueber - _kasten([im])[1] for blick in BLICKE for im in folgen[blick]) / 2)


def eintrag(name, seiten, hoehe, fps):
    return {
        "atlas": seiten,
        "lauf": {b: {"frames": [f"{name}_{b}_{i}" for i in range(LAUF)], "fps": fps, "loop": True} for b in BLICKE},
        "ko": {"frames": [f"{name}_ko_{i}" for i in range(KO)], "fps": 10, "loop": False},
        "hoehe": hoehe,
    }


FPS = {"toaster": 16, "tumbler": 16, "drohne": 16, "maehroboter": 14, "kuehlschrank": 8, "backofen": 9, "boiler": 9, "geschirrspueler": 10}


def packen(name):
    folgen, ueber, unterkante = zuschneiden(folgen_laden(name))
    seiten = enger_atlas(f"maschinen/{name}", {f"{name}_{f}_{i}": im for f, bilder in folgen.items() for i, im in enumerate(bilder)}, ueber)
    hoehe = hoehe_messen(folgen, ueber)
    teil_schreiben("maschinen", {"maschinen": {name: eintrag(name, seiten, hoehe, FPS.get(name, 11))}})
    print(f"{name}: {hoehe} Weltpixel hoch, Atlas {seiten}, Unterkante unter dem Standpunkt {unterkante}")


# --- Kontrollblatt ----------------------------------------------------------------------------

HINTERGRUND = (52, 66, 70)


def reihenblatt(reihen, breite, hoehe, unten_weg, schwarz=0):
    """Rohbilder in Reihen auf dunklem Grund, unten je `unten_weg` px beschnitten. schwarz: So viele Bilder je Reihe
    stehen rechts nochmals als Schwarzbild in Spielgrösse (1 Bildpixel = 1 Weltpixel)."""
    spalten = max(len(r) for r in reihen)
    halb = breite // 2
    aus = Image.new("RGB", (spalten * breite + schwarz * halb, hoehe * len(reihen)), HINTERGRUND)
    for z, reihe in enumerate(reihen):
        for i, im in enumerate(reihe):
            x0, y1 = (im.width - breite) // 2, im.height - unten_weg
            teil_ = im.crop((x0, y1 - hoehe, x0 + breite, y1))
            aus.paste(teil_, (i * breite, z * hoehe), teil_)
        for k in range(schwarz):
            im = reihe[k * (2 if len(reihe) > 6 else 1)]  # je Ansicht das erste Bild
            x0, y1 = (im.width - breite) // 2, im.height - unten_weg
            form = im.crop((x0, y1 - hoehe, x0 + breite, y1)).getchannel("A").resize((halb, hoehe // 2), Image.LANCZOS)
            feld = Image.new("RGB", (halb, hoehe), (150, 156, 150))
            feld.paste((8, 9, 12), (0, hoehe // 4), form)
            aus.paste(feld, (spalten * breite + k * halb, z * hoehe))
    return aus


def blatt(ziel, namen, probe=False):
    """Je Maschine eine Zeile: drei Ansichten, k.o. und die Ansichten als Schwarzbild."""
    reihen = []
    for name in namen:
        muster = [f"{name}_{b}_{i}" for b in BLICKE for i in ((0,) if probe else (0, 3))]
        muster += [f"{name}_ko_{i}" for i in ((2, 5) if probe else (1, 2, 3, 5))]
        reihen.append([Image.open(ARBEIT / "maschinen" / f"{m}.png") for m in muster])
    ziel.parent.mkdir(parents=True, exist_ok=True)
    reihenblatt(reihen, 220, 230, 40, 3).save(ziel)


REFERENZ = ARBEIT.parents[2] / "docs" / "referenz"


def main():
    probe = "--probe" in sys.argv
    namen = formen.gewaehlt(BAU)
    for name in namen:
        bau, groesse = BAU[name]
        if "--packen" not in sys.argv:
            alle_bilder(name, bau, groesse, probe=probe)
        if not probe:
            packen(name)
    if probe:
        blatt(ARBEIT / "maschinen-probe.png", namen, probe=True)
        print(ARBEIT / "maschinen-probe.png")
    else:
        try:
            blatt(REFERENZ / "maschinen-blatt.png", list(BAU))
        except FileNotFoundError:
            print("Kontrollblatt erst, wenn alle Maschinen gerendert sind")


if __name__ == "__main__":
    main()
