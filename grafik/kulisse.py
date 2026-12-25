"""Kulissen der Karten: Pflanzen, Steine, Gebäude, Zeug. Nur Modul, benutzt von karten.py und geschichte.py.

Jede Kulisse ist eine Funktion ohne Ort: Sie baut um den Ursprung, Fuss auf z = 0, vorne ist -y. `vorlage` baut sie
einmal in eine eigene Sammlung, `stelle` setzt beliebig viele Kopien auf die Karte.
Karten sieht man mit 53 Grad, Figuren mit 35 Grad. Kulissen werden darum in y gestaucht und in z gestreckt (HOCH),
dann stehen sie genau so da wie die Figuren daneben.
"""
import math
import random

import bpy

import ansicht
import stil
from formen import (
    F, TAU, blatt_umriss, drehform, grasbueschel, gruppe, halm, kiste, klumpen, kugel, laub, misch, platte, ring, rohr,
    stein, stoff, tuch, zylinder,
)
from haus import dorfhaus, haus

_b, _f = math.radians(ansicht.BODEN), math.radians(ansicht.FIGUR)
HOCH = (1.0, math.sin(_f) / math.sin(_b), math.cos(_f) / math.cos(_b))
_vorlagen = {}


# --- Technik ------------------------------------------------------------------------------------


def leuchtet(farbe, staerke=4.0):
    """Leuchtende Fläche: Fenster, Glut, Lampen. karten.py macht daraus im Lichtlauf eine Lichtquelle."""
    m = stoff(farbe, matt=True)
    name = f"glut_{farbe}"
    if name not in bpy.data.materials:
        m = m.copy()
        m.name = name
        m["glut"] = staerke
    return bpy.data.materials[name]


def neu():
    _vorlagen.clear()


def vorlage(name, bau):
    """Baut die Kulisse einmal. Gibt (Sammlung, halbe Breite, Höhe) in Einheiten zurück."""
    if name in _vorlagen:
        return _vorlagen[name]
    sc = bpy.context.scene
    vorher = set(sc.collection.objects)
    bau()
    bpy.context.view_layer.update()
    teile = [o for o in sc.collection.objects if o not in vorher]
    halb = hoch = 0.0
    for o in teile:
        if o.type == "MESH" and o.data.vertices:
            for e in o.bound_box:
                p = o.matrix_world @ stil.Vector(e)
                halb, hoch = max(halb, abs(p.x)), max(hoch, p.z)
    sammlung = bpy.data.collections.new(f"vorlage_{name}")
    for o in teile:
        sc.collection.objects.unlink(o)
        sammlung.objects.link(o)
    _vorlagen[name] = (sammlung, halb, hoch)
    return _vorlagen[name]


def stelle(sammlung, name, x, y, g=1.0, dreh=0.0, hoehe=0.0):
    """Kopie der Vorlage auf den Weltpunkt (x, y) der Karte. sammlung: Ziel (Grund oder vorn). g < 0 spiegelt."""
    e = bpy.data.objects.new("stand", None)
    e.location = (*ansicht.boden(x, y)[:2], hoehe)
    e.scale = HOCH
    k = bpy.data.objects.new(name, None)
    k.parent = e
    k.scale = (g, abs(g), abs(g))
    k.rotation_euler = (0, 0, math.radians(dreh))
    k.instance_type = "COLLECTION"
    k.instance_collection = _vorlagen[name][0]
    sammlung.objects.link(e)
    sammlung.objects.link(k)
    return k


def fenster_an(teile=None, farbe="#ffbe5c", anteil=1.0, start=1, dunkel="#2c3a52"):
    """Macht aus den hellblauen Tagesfenstern von haus.py erleuchtete oder dunkle. Direkt nach dem Bau aufrufen."""
    r = random.Random(start)
    for o in teile or bpy.context.scene.collection.objects:
        if o.type != "MESH" or not o.data.materials or not o.data.materials[0]:
            continue
        name = o.data.materials[0].name
        if name.startswith("stoff_#a9d3ea"):
            an = r.random() < anteil
            o.data.materials[0] = leuchtet(farbe) if an else stoff(dunkel, matt=True)
            o["an"] = an
            letzter = an
        elif name.startswith("stoff_#d9eef8"):
            o.data.materials[0] = leuchtet("#ffe0a0") if letzter else stoff("#4a5a78", matt=True)


# --- Pflanzen -----------------------------------------------------------------------------------


def baum(h=1.8, farbe="#4f8a3e", start=0, stamm="#6b4a34", breit=1.0, frucht=None, hell=None):
    """Laubbaum mit geschichteter Krone: unten dunkel, oben hell."""
    z = random.Random(start)
    s = stoff(stamm, schatten=0.62, muster=("holz", misch(stamm, "#2a1a14", 0.3), 9, 0, 0.35))
    q = h * 0.05
    rohr([(0, 0, 0), (0.02 * h, 0, h * 0.22), (0, 0, h * 0.5)], [q * 1.5, q, q * 0.8], s)
    for i in range(4):
        w = TAU * i / 4 + 0.6 + z.random()
        rohr([(0, 0, q * 1.1), (q * 2 * math.cos(w), q * 2 * math.sin(w), 0.01)], [q * 0.8, q * 0.3], s, je=2)
        rohr([(0, 0, h * 0.3), (h * 0.12 * math.cos(w), h * 0.12 * math.sin(w), h * 0.46)], [q * 0.7, q * 0.4], s, je=2)
    hell = hell or misch(farbe, "#d8e07a", 0.3)
    dunkel = misch(farbe, "#16302e", 0.38)
    r = h * 0.17
    lagen = [
        (dunkel, [(1.45 * r * breit * math.cos(w), 1.35 * r * breit * math.sin(w), h * 0.5 + r * z.uniform(-0.15, 0.2), r * z.uniform(0.82, 1.05)) for w in [TAU * i / 8 + 0.2 for i in range(8)]] + [(0, 0, h * 0.52, r * 1.4)]),
        (farbe, [(1.05 * r * breit * math.cos(w), 0.95 * r * breit * math.sin(w), h * 0.68 + r * z.uniform(-0.15, 0.25), r * z.uniform(0.8, 1.02)) for w in [TAU * i / 6 for i in range(6)]] + [(0, 0, h * 0.72, r * 1.2)]),
        (misch(farbe, hell, 0.75), [(0.5 * r * breit * math.cos(w) - 0.15 * r, 0.5 * r * math.sin(w), h * 0.86 + r * z.uniform(-0.1, 0.2), r * z.uniform(0.62, 0.8)) for w in [TAU * i / 4 + 0.5 for i in range(4)]]),
    ]
    for i, (c, ballen) in enumerate(lagen):
        laub(ballen, stoff(c, schatten=0.7, rausch=0.32, skala=9 / h, licht=0.1), start + i, korn=r * 0.27, dichte=34, koernung=max(0.02, h * 0.0125), linie=0.013 if i else None)
    if frucht:
        for i in range(20):
            x, y, q, rr = z.choice(lagen[i % 2][1])
            w, v = math.radians(z.uniform(200, 340)), math.radians(z.uniform(-5, 50))
            rr *= 1.1
            kugel((x + rr * math.cos(w) * math.cos(v), y + rr * math.sin(w) * math.cos(v), q + rr * math.sin(v)), h * 0.027, stoff(frucht, licht=0.4), linie=0.01, fein=0.5)


def tanne(h=2.0, farbe="#2f6a4e", start=0, schnee=0.0, stamm="#5a4030", etagen=6):
    z = random.Random(start)
    zylinder((0, 0, 0), h * 0.045, h * 0.25, stoff(stamm))
    for i in range(etagen):
        u = i / etagen
        r = h * 0.25 * (1 - u * 0.8) * z.uniform(0.94, 1.06)
        z0, dz = h * (0.1 + 0.7 * u), h * 0.27 * (1 - 0.2 * u)
        zack = 11 - i % 2
        ton = misch(misch(farbe, "#0f2a2c", 0.3), misch(farbe, "#a8c878", 0.16), u)
        for lage in range(2 if schnee else 1):
            def fn(a, v, r=r, z0=z0, dz=dz, lage=lage, i=i):
                w = TAU * a + i * 0.7
                zipf = 0.5 + 0.5 * math.cos(zack * w)
                rr = r * (1 - v) ** 0.8 * (0.86 if lage else 1) * (1 + 0.16 * (zipf - 0.5) * (1 - v))
                kante = -0.16 * dz * zipf * (1 - v) ** 2 + (0.3 * dz * (1 - v) * (0.4 + zipf * 0.6) if lage else 0)
                return (rr * math.cos(w), rr * math.sin(w), z0 + dz * v + kante + (0.014 * h if lage else 0))
            if lage and z.random() > schnee * 1.6:
                continue
            tuch(fn, stoff("#eef4fb" if lage else ton, schatten=0.76 if lage else 0.66, rausch=0.2, skala=8), 0.012, nu=66, nv=7, linie=0 if lage else 0.014)


def kahl(h=2.0, start=0, holz="#5b5566"):
    """Kahler, knorriger Baum."""
    z = random.Random(start)
    s = stoff(holz, schatten=0.66)

    def ast(p, w, k, l, r, tiefe):
        q = (p[0] + l * math.sin(w), p[1] + l * k, p[2] + l * math.cos(w))
        m = ((p[0] + q[0]) / 2 + 0.1 * l * z.uniform(-1, 1), (p[1] + q[1]) / 2, (p[2] + q[2]) / 2)
        rohr([p, m, q], [r, r * 0.85, r * 0.62], s, je=3, n=8, linie=0.013)
        if tiefe:
            for i in range(3 if tiefe > 1 else 2):
                ast(q, w * 0.7 + (i - (1 if tiefe > 1 else 0.5)) * z.uniform(0.5, 0.85), z.uniform(-0.35, 0.35), l * z.uniform(0.58, 0.76), r * 0.6, tiefe - 1)

    ast((0, 0, 0), 0.05, 0, h * 0.34, h * 0.05, 3)


def busch(b=0.8, h=0.5, farbe="#4f8a3e", start=0, tupfen=None):
    z = random.Random(start)
    n = max(3, round(b / h * 2))
    unten, oben = [], []
    for i in range(n):
        x = b * ((i + 0.5) / n - 0.5) * 0.8
        g = h * z.uniform(0.4, 0.52)
        unten.append((x, z.uniform(-0.1, 0.1) * h, h * 0.32, g))
        if i % 2 == 0 or n < 4:
            oben.append((x * 0.8 - 0.04, 0.02, h * 0.62, g * 0.74))
    laub(unten, stoff(misch(farbe, "#16302e", 0.26), schatten=0.7, rausch=0.3, skala=8), start, korn=h * 0.13, dichte=26, koernung=max(0.017, h * 0.032), linie=0.014)
    laub(oben, stoff(misch(farbe, "#d8e07a", 0.12), schatten=0.72, rausch=0.3, skala=8), start + 1, korn=h * 0.11, dichte=24, koernung=max(0.015, h * 0.028), linie=0.009)
    if tupfen:
        for _ in range(round(b * h * 34) + 5):
            q = z.choice(unten + oben)
            w, v = z.uniform(math.pi, TAU), z.uniform(0.0, 0.8)
            r = q[3] * math.sqrt(1 - v * v) * 1.04
            kugel((q[0] + r * math.cos(w), q[1] + r * math.sin(w), q[2] + q[3] * v), h * 0.075, stoff(tupfen, schatten=0.84), linie=0.007, fein=0.45)


def hecke(b=1.6, h=0.55, farbe="#3f7440", start=0):
    """Geschnittene Hecke, quaderförmig."""
    z = random.Random(start)
    ballen = []
    for i in range(round(b / 0.13)):
        for j in range(3):
            for k in range(3):
                if j == 1 and k == 1:
                    continue
                ballen.append((-b / 2 + 0.09 + i * (b - 0.18) / (round(b / 0.13) - 1), (j - 1) * 0.13, 0.12 + k * (h - 0.2) / 2, 0.12 * z.uniform(0.85, 1.1)))
    klumpen(ballen, stoff(farbe, schatten=0.68, rausch=0.35, skala=11, licht=0.12), koernung=0.024, weich=1)


def blumen(farben=("#e9e4f2", "#d98aa8", "#e6c65a"), n=7, h=0.26, b=0.5, gras="#5f9444", start=0):
    z = random.Random(start)
    grasbueschel((0, 0.04, 0), h * 0.8, stoff(gras), start + 3, 9, linie=0.009)
    for i in range(n):
        x, y, hh = (i / max(1, n - 1) - 0.5) * b, z.uniform(-0.12, 0.08), h * z.uniform(0.7, 1.1)
        kx = x + 0.1 * hh * z.uniform(-1, 1)
        rohr([(x, y, 0), (kx, y, hh)], 0.011, stoff("#4d7f3c"), linie=0.007, je=1, n=6)
        c = stoff(farben[i % len(farben)], schatten=0.82)
        for k in range(5):
            w = TAU * k / 5 + i
            kugel((kx + 0.042 * math.cos(w), y + 0.03 * math.sin(w), hh + 0.02 * math.sin(w)), (0.034, 0.03, 0.022), c, linie=0.008, fein=0.4)
        kugel((kx, y - 0.01, hh + 0.022), 0.024, stoff("#e8b43c"), linie=0, fein=0.4)


def farn(h=0.5, farbe="#5a8a3c", start=0, wedel=9):
    z = random.Random(start)
    for i in range(wedel):
        w = TAU * i / wedel + z.uniform(-0.2, 0.2)
        l = h * z.uniform(0.85, 1.15)
        m = stoff(misch(farbe, "#1f4030", 0.35 * z.random()), schatten=0.72)
        with gruppe((0, 0, 0.02), (0, 0, math.degrees(w))):
            def fn(u, v, l=l):
                zack = 0.72 + 0.28 * abs(math.sin(u * 26))
                q = (v - 0.5) * 0.36 * l * math.sin(math.pi * min(1, u * 0.93 + 0.07)) ** 0.7 * zack
                return (l * u, q, l * (0.85 * u - 0.72 * u * u) - 0.35 * abs(q))
            tuch(fn, m, 0.008, nu=34, nv=4, linie=0.009)


def schilf(h=0.75, start=0, n=9, kolben=3):
    z = random.Random(start)
    for i in range(n):
        t = (i + 0.5) / n * 2 - 1
        halm((t * h * 0.2, z.uniform(-0.1, 0.1), 0), h * z.uniform(0.6, 1.0), t * h * 0.32 + z.uniform(-0.05, 0.05), h * 0.06, stoff(z.choice(("#6f9440", "#83a34a", "#55803c"))), 0.011)
    for i in range(kolben):
        x, l = (i - (kolben - 1) / 2) * h * 0.18, h * (1.05 - 0.13 * i)
        y = z.uniform(-0.08, 0.08)
        rohr([(x, y, 0), (x + 0.02, y, l)], 0.011, stoff("#7f8a48"), linie=0.008, je=2, n=8)
        rohr([(x + 0.016, y, l * 0.74), (x + 0.02, y, l * 0.92)], 0.034, stoff("#6f422a"), linie=0.011, je=2, n=10)


def pilze(farbe="#b8442f", start=0):
    z = random.Random(start)
    for x, y, h in ((-0.1, 0, 0.3), (0.12, -0.08, 0.2), (0.02, 0.12, 0.17)):
        rohr([(x, y, 0.01), (x + 0.01, y, h * 0.65)], [h * 0.16, h * 0.11], stoff("#e6d6bb"), linie=0.01)
        drehform([(h * 0.44, h * 0.55), (h * 0.42, h * 0.68), (h * 0.27, h * 0.87), (0, h * 0.95)], stoff(farbe, licht=0.2), (x, y, 0), linie=0.013, n=20)
        for _ in range(4):
            w, q = z.uniform(math.pi, TAU), z.uniform(0.15, 0.33)
            kugel((x + q * h * math.cos(w), y + q * h * math.sin(w), h * (0.93 - 0.75 * q * q * 2)), h * 0.05, stoff("#f0e6d2", matt=True), linie=0, fein=0.4)


def gras(h=0.22, farbe="#5c9240", start=0, halme=7):
    grasbueschel((0, 0, 0), h, stoff(farbe, schatten=0.75), start, halme, 0.042, 0.6, linie=0.009)


def wurzelstock(moos="#7d9a3a"):
    s = stoff("#7a5439", schatten=0.64, muster=("holz", "#64422d", 9, 0, 0.3))
    teile = [(0, 0, 0.1, (0.24, 0.24, 0.12)), (0, 0, 0.24, (0.18, 0.18, 0.16))]
    for i in range(6):
        w = TAU * i / 6 + 0.3
        teile += [((0.13 + k * 0.055) * math.cos(w), (0.13 + k * 0.055) * math.sin(w), 0.09 - 0.014 * k, 0.08 - 0.01 * k) for k in range(5)]
    klumpen(teile, s, koernung=0.018)
    zylinder((0, 0, 0.34), 0.175, 0.045, stoff("#c9a272"), rund=0.01)
    for r in (0.05, 0.1, 0.14):
        ring((0, 0, 0.387), r, 0.005, stoff("#94693f", matt=True), linie=0)
    klumpen([(-0.17, -0.14, 0.2, 0.05), (-0.2, -0.13, 0.14, 0.055), (-0.13, -0.18, 0.13, 0.045)], stoff(moos, rausch=0.3, skala=10), koernung=0.013, linie=0.01)


def stamm_liegend(l=1.5, r=0.15, moos="#7d9a3a", start=0):
    z = random.Random(start)
    with gruppe((-l / 2, 0, r), (0, 90, 0)):
        zylinder((0, 0, 0), r, l, stoff("#70503a", schatten=0.62, muster=("streifen", "#5a3e2c", 14, 1, 0.35)), radius2=r * 0.85, rund=0.02)
        for zz in (-0.004, l - 0.004):
            zylinder((0, 0, zz), r * 0.8, 0.01, stoff("#c9a272", matt=True), linie=0)
    for i in range(3):
        x = l * (0.25 + 0.25 * i - 0.5)
        rohr([(x, -0.02, r * 1.6), (x + 0.08, -0.1, r * 1.6 + 0.16)], [0.035, 0.022], stoff("#70503a"), linie=0.012, je=2)
    klumpen([(x, z.uniform(-0.05, 0.05), r * 1.85, (0.09, 0.09, 0.05)) for x in [l * (-0.36 + 0.09 * i) for i in range(5)]], stoff(moos, rausch=0.35, skala=10), koernung=0.02, linie=0.01)


# --- Steine und Zeug ----------------------------------------------------------------------------


def felsen(b=0.7, h=0.45, farbe="#868a90", start=0, moos=None, schnee=False):
    z = random.Random(start)
    for i, (x, y, g) in enumerate(((0, 0.05, 1.0), (0.42, -0.08, 0.6), (-0.4, -0.1, 0.45))[: 2 + z.randrange(2) if b > 0.5 else 1]):
        ton = misch(farbe, "#5d6470", 0.25 * i)
        stein((x * b, y * b, 0), (b * g, b * g * 0.85, h * g), stoff(ton, schatten=0.62, rausch=0.12, skala=5, licht=0.12), start * 7 + i, kantig=0.5)
        if schnee:
            klumpen([(x * b + b * g * (k / 4 - 0.5) * 0.55, y * b + 0.02, h * g * (0.84 + 0.06 * math.sin(math.pi * k / 4)), (b * g * 0.17, b * g * 0.24, h * g * 0.13)) for k in range(5)], stoff("#eef4fb", schatten=0.82), koernung=0.02, linie=0.01)
        elif moos:
            klumpen([(x * b + b * g * z.uniform(-0.12, 0.1), y * b + b * g * z.uniform(-0.12, 0.1), h * g * 0.76, (b * g * 0.17, b * g * 0.15, h * g * 0.13)) for k in range(5)], stoff(moos, rausch=0.35, skala=9), koernung=0.02, linie=0.009)


def zaun(b=1.2, h=0.5, farbe="#a87f55", start=0, latten=True):
    z = random.Random(start)
    dunkel = misch(farbe, "#4a3226", 0.35)
    if latten:
        for q in (0.3, 0.72):
            kiste((0, 0.03, h * q), (b, 0.035, 0.06), stoff(dunkel), rund=0.008, linie=0.011)
        n = round(b / 0.17)
        for i in range(n):
            k = h * z.uniform(0.94, 1.05)
            platte([(-0.055, 0), (0.055, 0), (0.055, k - 0.06), (0, k), (-0.055, k - 0.06)], 0.03, stoff(misch(farbe, "#d8b080", 0.45 * z.random())), (-b / 2 + (i + 0.5) * b / n, -0.01, 0), (0, z.uniform(-2.2, 2.2), 0), rund=0.006, linie=0.012)
    else:  # Weidezaun aus Rundholz
        for x in (-b / 2, 0, b / 2):
            zylinder((x, 0, 0), 0.05, h * z.uniform(0.95, 1.1), stoff(farbe, muster=("holz", dunkel, 12, 0, 0.3)), rund=0.015)
        for q in (0.4, 0.8):
            rohr([(-b / 2 - 0.05, -0.05, h * (q + z.uniform(-0.04, 0.04))), (b / 2 + 0.05, -0.05, h * (q + z.uniform(-0.04, 0.04)))], 0.03, stoff(misch(farbe, "#d8b080", 0.2)), linie=0.012, je=1, n=8)


def fass(h=0.42, farbe="#8f6540", wasser=False):
    r = h * 0.38
    drehform([(r * 0.82, 0), (r, h * 0.35), (r, h * 0.65), (r * 0.84, h), (r * 0.7, h), (r * 0.7, h * 0.93), (0, h * 0.93)], stoff(farbe, muster=("streifen", misch(farbe, "#4a3020", 0.35), 16, 0, 0.3)), n=24)
    for q in (0.2, 0.8):
        ring((0, 0, h * q), r * 0.95, 0.014, stoff("#4c5058"), linie=0.007)
    if wasser:
        zylinder((0, 0, h * 0.93), r * 0.68, 0.01, stoff("#5f93ad", matt=True), linie=0)


def kistenstapel(start=0, farbe="#a47a4c"):
    z = random.Random(start)
    for x, y, zz, g, w in ((-0.17, 0, 0, 0.32, 6), (0.2, -0.04, 0, 0.28, -12), (-0.08, 0.02, 0.32, 0.25, 20)):
        with gruppe((x, y, zz), (0, 0, w)):
            kiste((0, 0, 0), (g, g, g), stoff(misch(farbe, "#7a5436", 0.4 * z.random())), rund=0.012, unten=True)
            for q in (0.13, 0.87):
                kiste((0, 0, g * q), (g + 0.025, g + 0.025, g * 0.14), stoff(misch(farbe, "#d8b080", 0.25)), rund=0.008, linie=0.008)


def korb_mit(farbe="#b8442f", start=0):
    z = random.Random(start)
    zylinder((0, 0, 0), 0.17, 0.2, stoff("#a9804e", muster=("streifen", "#86602f", 20, 2, 0.45)), radius2=0.22, rund=0.02)
    for _ in range(15):
        w, r = z.uniform(0, TAU), 0.17 * math.sqrt(z.random())
        kugel((r * math.cos(w), r * math.sin(w), 0.2 + 0.05 * (1 - r / 0.17)), 0.055, stoff(farbe, licht=0.35), linie=0.009, fein=0.45)


def beet(b=1.3, t=0.55, art="kopfsalat", start=0):
    """Hochbeet mit Gemüse."""
    z = random.Random(start)
    kiste((0, 0, 0), (b, t, 0.18), stoff("#8a6444", muster=("holz", "#6f4e34", 8, 2, 0.35)), rund=0.015, unten=True)
    kiste((0, 0, 0.165), (b - 0.1, t - 0.1, 0.03), stoff("#4a3428", rausch=0.2), rund=0.01, linie=0.008)
    reihen = 2
    for j in range(reihen):
        for i in range(round(b / 0.21)):
            x, y = -b / 2 + 0.14 + i * 0.21, t * (0.22 - 0.44 * j)
            if art == "kopfsalat":
                c = ("#8fb84a", "#7a4a62")[(i + j) % 5 == 0]
                klumpen([(x, y, 0.22, 0.07)] + [(x + 0.06 * math.cos(w), y + 0.06 * math.sin(w), 0.21, 0.045) for w in [TAU * k / 7 for k in range(7)]], stoff(c, rausch=0.3, skala=14), koernung=0.015, linie=0.009, weich=1)
            elif art == "tomaten":
                if j == 0 or i % 2:
                    rohr([(x, y, 0.18), (x, y, 0.62)], 0.012, stoff("#a9804e"), linie=0.007, je=1, n=6)
                    laub([(x, y, 0.32, 0.075), (x + 0.02, y, 0.44, 0.07), (x, y, 0.54, 0.05)], stoff("#4f8038", rausch=0.3, skala=12), i, korn=0.028, dichte=14, koernung=0.014, linie=0.009)
                    for k in range(3):
                        kugel((x + z.uniform(-0.06, 0.06), y - 0.08, z.uniform(0.28, 0.5)), 0.03, stoff("#c8402c", licht=0.4), linie=0.007, fein=0.4)
            else:
                grasbueschel((x, y, 0.18), 0.2, stoff("#6f9a3c"), i, 5, 0.03, linie=0.007)
                kugel((x, y - 0.01, 0.19), 0.03, stoff("#d9772e"), linie=0.007, fein=0.4)


def laterne(h=1.05, an=True, glas="#ffdf96", farbe="#3a4048", stil_="stab", schein=1.0):
    """Laterne. an=False: dunkles Glas, im Spiel leuchtet darüber das Bild `lampenschein`. Mitte des Glases bei z = h."""
    m = stoff(farbe, schatten=0.6)
    g = leuchtet(glas, 7.0 * schein) if an else stoff("#6d6a62", schatten=0.7, licht=0.5)
    if stil_ == "stab":
        zylinder((0, 0, 0), 0.08, 0.06, m, rund=0.012)
        rohr([(0, 0, 0.04), (0, 0, h - 0.1)], 0.026, m, je=1, n=10, linie=0.012)
    elif stil_ == "haken":
        rohr([(-0.12, 0, 0), (-0.12, 0, h + 0.1), (-0.06, 0, h + 0.24), (0.0, 0, h + 0.18), (0, 0, h + 0.13)], 0.018, m, linie=0.011, n=10)
    elif stil_ == "stein":
        kiste((0, 0, 0), (0.16, 0.16, h - 0.08), stoff("#7f7b76", rausch=0.1), rund=0.02, unten=True)
    zylinder((0, 0, h - 0.11), 0.075, 0.03, m, rund=0.008, linie=0.01)
    zylinder((0, 0, h - 0.085), 0.056, 0.17, g, radius2=0.066, rund=0.01, linie=0.008)
    drehform([(0.1, h + 0.085), (0.085, h + 0.11), (0.03, h + 0.17), (0, h + 0.18)], m, n=16, linie=0.011)


def ziellampe():
    """Kleine Lampe auf schlankem Pflock, am Ziel zu zwanzigst. Dunkel: Den Schein legt das Spiel darüber."""
    zylinder((0, 0, 0), 0.03, 0.3, stoff("#6f5140"), rund=0.006, linie=0.011)
    zylinder((0, 0, 0.29), 0.055, 0.03, stoff("#3a4048"), rund=0.008, linie=0.009)
    zylinder((0, 0, 0.32), 0.042, 0.17, stoff("#8b8678", schatten=0.7, licht=0.6), radius2=0.05, rund=0.012, linie=0.009)
    drehform([(0.074, 0.485), (0.06, 0.51), (0.02, 0.55), (0, 0.56)], stoff("#3a4048"), n=16, linie=0.01)


def birne(an=False):
    """Glühbirne einer Lichterkette, Mitte bei z = 0."""
    zylinder((0, 0, 0.035), 0.024, 0.035, stoff("#33302e"), rund=0.006, linie=0.007)
    kugel((0, 0, 0), (0.043, 0.043, 0.05), leuchtet("#ffdf96", 7) if an else stoff("#8b8678", schatten=0.72, licht=0.7), linie=0.011, fein=0.7)


def feuerschale():
    for w in (0.4, 2.5, 4.6):
        rohr([(0.1 * math.cos(w), 0.1 * math.sin(w), 0.16), (0.22 * math.cos(w), 0.22 * math.sin(w), 0)], 0.018, stoff("#34363c"), linie=0.011, je=2)
    drehform([(0, 0.12), (0.18, 0.15), (0.28, 0.27), (0.29, 0.29), (0.25, 0.28), (0, 0.24)], stoff("#4a4648"), n=28)
    for i in range(3):
        rohr([(0.18 * math.cos(i * 2.1), 0.18 * math.sin(i * 2.1), 0.28), (-0.1 * math.cos(i * 2.1), -0.1 * math.sin(i * 2.1), 0.36)], 0.032, stoff("#5a3c2a"), linie=0.01, je=1, n=8)
    flamme(0.42, (0, 0, 0.27))


def flamme(h, ort=(0, 0, 0)):
    for f, k, y in (("#ff8a30", 1.0, 0.02), ("#ffc04a", 0.72, -0.02), ("#fff0b0", 0.42, -0.05)):
        b, q = h * 0.42 * k, h * k
        platte([(-b, 0), (b, 0), (b * 1.05, q * 0.3), (b * 0.5, q * 0.62), (b * 0.3, q * 0.42), (0, q), (-b * 0.45, q * 0.5), (-b * 0.75, q * 0.7), (-b * 1.05, q * 0.3)], 0.02, leuchtet(f, 5.0), (ort[0], ort[1] + y, ort[2]), linie=0)


def lagerfeuer():
    for i in range(9):
        w = TAU * i / 9
        stein((0.3 * math.cos(w), 0.3 * math.sin(w), 0), (0.16, 0.14, 0.13), stoff("#77757a", rausch=0.1), i, kantig=0.4)
    for i in range(4):
        w = TAU * i / 4 + 0.4
        rohr([(0.2 * math.cos(w), 0.2 * math.sin(w), 0.03), (0, 0, 0.24)], 0.035, stoff("#4f3526"), linie=0.011, je=1, n=8)
    flamme(0.5, (0, 0, 0.06))


def steinmann(schnee=False):
    z = 0
    for i, (b, h) in enumerate(((0.46, 0.2), (0.34, 0.16), (0.25, 0.13), (0.15, 0.1))):
        stein((0.02 * (-1) ** i, 0, z), (b, b * 0.8, h * 1.1), stoff(("#7f858c", "#9a968e", "#6f777f", "#a8a59c")[i], rausch=0.08), i, unten=False, kantig=0.25) if i else stein((0, 0, 0), (b, b * 0.8, h * 1.2), stoff("#7f858c"), 3)
        z += h * 0.95 if i else h * 1.5
    if schnee:
        kugel((-0.02, 0, z + 0.02), (0.07, 0.07, 0.035), stoff("#eef4fb"), linie=0.008)


def wegweiser(schnee=False):
    kiste((0, 0, 0), (0.075, 0.075, 0.9), stoff("#7f5a3c"), rund=0.015, unten=True)
    for z, s, f in ((0.76, 1, "#b58a58"), (0.55, -1, "#a67a4a")):
        platte([(-0.24 * s, -0.07), (0.2 * s, -0.07), (0.3 * s, 0), (0.2 * s, 0.07), (-0.24 * s, 0.07)], 0.04, stoff(f), (0.02 * s, -0.055, z), (0, 3 * s, 0), rund=0.01)
        kiste((-0.02 * s, -0.08, z), (0.28, 0.01, 0.02), stoff("#5a3a26", matt=True), rund=0, linie=0)
    if schnee:
        kugel((0, 0, 0.92), (0.07, 0.07, 0.04), stoff("#eef4fb"), linie=0.008)


# --- Garten -------------------------------------------------------------------------------------


def gartenhaus():
    """Schopf mit Pultdach, Werkzeug an der Wand und Lampe."""
    w = stoff("#7d6a58", muster=("streifen", "#6a5848", 9, 0, 0.12))
    kiste((0, 0, 0), (1.15, 0.85, 0.85), w, rund=0.01, unten=True)
    platte([(-0.575, 0), (0.575, 0), (0, 0.42)], 0.85, w, (0, 0, 0.85), linie=0.014)
    for s in (-1, 1):
        with gruppe((0, -0.03, 1.31), (0, s * 36, 0)):
            for i in range(4):
                kiste((s * (0.1 + i * 0.195), 0, 0.0), (0.21, 1.1, 0.05), stoff(misch("#6e3a32", "#a86a4a", 0.2 * (i % 2)), schatten=0.64), rund=0.012, linie=0.011)
    kiste((-0.2, -0.43, 0), (0.42, 0.04, 0.72), stoff("#4d6b58", muster=("streifen", "#3f594a", 12, 0, 0.15)), rund=0.01, unten=True)
    kugel((-0.06, -0.47, 0.36), 0.02, stoff("#c9a04a"), linie=0.007, fein=0.5)
    kiste((0.3, -0.43, 0.5), (0.27, 0.03, 0.27), stoff("#d8c8a8"), rund=0.008)
    kiste((0.3, -0.45, 0.5), (0.21, 0.02, 0.21), leuchtet("#ffc56a"), rund=0, linie=0)
    kiste((0.3, -0.465, 0.5), (0.02, 0.015, 0.21), stoff("#d8c8a8", matt=True), rund=0, linie=0)
    for x, h in ((0.5, 0.62), (0.44, 0.55)):
        rohr([(x, -0.47, 0.02), (x + 0.03, -0.45, h)], 0.013, stoff("#a9804e"), linie=0.008, je=1, n=8)
    kiste((0.505, -0.48, 0.06), (0.1, 0.02, 0.13), stoff("#6d747c"), rund=0.01, linie=0.008)


def waescheleine(b=2.1):
    farben = ("#dfe6ec", "#c86a5c", "#6f93b8", "#e6d9b4", "#7fa08a", "#dfe6ec")
    for s in (-1, 1):
        rohr([(s * b / 2, 0, 0), (s * b / 2, 0, 0.92)], 0.03, stoff("#8a6444"), je=1, n=10)
        rohr([(s * b / 2, -0.16, 0.88), (s * b / 2, 0.16, 0.88)], 0.02, stoff("#8a6444"), je=1, n=8, linie=0.01)
    leine = lambda x: 0.88 - 0.07 * (1 - (2 * x / b) ** 2)
    rohr([(x * b / 10, 0, leine(x * b / 10)) for x in range(-5, 6)], 0.006, stoff("#d8d2c4", matt=True), linie=0.006, je=1, n=6)
    for i, c in enumerate(farben):
        x0, bb, hh = -b / 2 + 0.17 + i * (b - 0.3) / 6, (0.27, 0.2, 0.25, 0.28, 0.18, 0.22)[i], (0.42, 0.3, 0.36, 0.45, 0.26, 0.38)[i]
        tuch(lambda u, v, x0=x0, bb=bb, hh=hh, i=i: (x0 + bb * u, 0.035 * math.sin(u * 9 + i) * (1 - v) - 0.03 * (1 - v), leine(x0 + bb * u) - hh * (1 - v)), stoff(c, schatten=0.74), 0.012, nu=16, nv=6, linie=0.011)


def schubkarre():
    platte([(-0.32, 0.18), (0.3, 0.18), (0.42, 0.42), (-0.36, 0.42)], 0.36, stoff("#4f7a62"), rund=0.02)
    kugel((0, 0, 0.42), (0.31, 0.14, 0.09), stoff("#4a3428", rausch=0.3, skala=12), linie=0.01)
    with gruppe((0.44, 0, 0.13), (90, 0, 0)):
        ring((0, 0, 0), 0.1, 0.035, stoff("#2f3136"))
    for s in (-1, 1):
        rohr([(0.42, s * 0.05, 0.15), (-0.3, s * 0.18, 0.24), (-0.72, s * 0.2, 0.36)], 0.018, stoff("#a9804e"), linie=0.01, je=2)
        rohr([(-0.25, s * 0.16, 0.2), (-0.32, s * 0.17, 0)], 0.018, stoff("#4c5058"), linie=0.01, je=1)


def giesskanne():
    zylinder((0, 0, 0), 0.12, 0.22, stoff("#6f93a8"), radius2=0.1, rund=0.015)
    rohr([(0.09, 0, 0.07), (0.27, 0, 0.27)], [0.03, 0.02], stoff("#6f93a8"), je=1, linie=0.011)
    kugel((0.28, 0, 0.28), (0.03, 0.045, 0.045), stoff("#5c7d90"), dreh=(0, 45, 0), linie=0.009, fein=0.5)
    rohr([(-0.09, 0, 0.05), (-0.21, 0, 0.16), (-0.06, 0, 0.3), (0.06, 0, 0.22)], 0.014, stoff("#5c7d90"), linie=0.009, je=4, n=8)


def gartenstuhl(farbe="#8f5a42"):
    m = stoff(farbe)
    for i in range(4):
        kiste((0, -0.14 + i * 0.09, 0.25 - i * 0.012), (0.4, 0.075, 0.025), m, rund=0.006, linie=0.01)
        kiste((0, 0.17 + i * 0.018, 0.34 + i * 0.1), (0.4, 0.025, 0.08), m, rund=0.006, linie=0.01)
    for s in (-1, 1):
        kiste((s * 0.17, -0.13, 0), (0.04, 0.04, 0.25), m, rund=0.006, unten=True, linie=0.01)
        kiste((s * 0.17, 0.17, 0), (0.04, 0.04, 0.25), m, rund=0.006, unten=True, linie=0.01)
        kiste((s * 0.23, -0.02, 0.4), (0.055, 0.38, 0.025), m, rund=0.006, linie=0.01)


def vogelbad():
    st = stoff("#9a968e", rausch=0.08)
    drehform([(0.17, 0), (0.17, 0.05), (0.08, 0.1), (0.06, 0.32), (0.1, 0.38), (0.27, 0.46), (0.28, 0.5), (0.24, 0.5), (0.2, 0.46), (0, 0.45)], st, n=26)
    zylinder((0, 0, 0.462), 0.215, 0.012, stoff("#6f9fb4", matt=True), linie=0)
    kugel((-0.06, -0.04, 0.476), (0.09, 0.04, 0.004), stoff("#b8dbe4", matt=True), linie=0, fein=0.5)


def vogelhaus():
    rohr([(0, 0, 0), (0, 0, 0.8)], 0.028, stoff("#8a6444"), je=1)
    kiste((0, 0, 0.78), (0.3, 0.26, 0.26), stoff("#c8ac7c"), rund=0.015, unten=True)
    kugel((0, -0.13, 0.92), (0.055, 0.012, 0.055), stoff("#33241c", matt=True), linie=0.008)
    for s in (-1, 1):
        with gruppe((0, 0, 1.2), (0, s * 42, 0)):
            kiste((s * 0.13, 0, 0), (0.32, 0.36, 0.035), stoff("#8a3f34"), rund=0.01)


def ball(farbe="#b8d048"):
    kugel((0, 0, 0.09), 0.09, stoff(farbe, schatten=0.7, licht=0.4))
    rohr([(-0.065, -0.058, 0.12), (-0.02, -0.092, 0.09), (0.0, -0.08, 0.03)], 0.007, stoff("#eef0e0", matt=True), linie=0, n=6)


def napf(farbe="#7f3f3a"):
    drehform([(0.16, 0), (0.12, 0.09), (0.1, 0.09), (0.09, 0.05), (0, 0.045)], stoff(farbe), n=24)
    zylinder((0, 0, 0.055), 0.088, 0.012, stoff("#6fa8c0", matt=True), linie=0)


def koerbchen():
    """Ronjas Körbchen, von oben gut lesbar."""
    n = 26
    klumpen([(0.36 * math.cos(TAU * i / n), 0.36 * math.sin(TAU * i / n), 0.12 + (0.05 if math.sin(TAU * i / n) > -0.4 else -0.03), 0.105) for i in range(n)], stoff("#5f7391", schatten=0.68), koernung=0.024)
    kugel((0, 0, 0.09), (0.33, 0.33, 0.08), stoff("#dccdb0", schatten=0.76), linie=0.01)
    kugel((0.08, 0.12, 0.17), (0.17, 0.1, 0.07), stoff("#a8c4dc", schatten=0.74), dreh=(0, 0, 20), linie=0.012)
    with gruppe((-0.12, -0.1, 0.18), (0, 0, 35)):
        rohr([(-0.07, 0, 0), (0.07, 0, 0)], 0.022, stoff("#efe6d2"), linie=0.009, je=1, n=8)
        for sx in (-1, 1):
            for sy in (-1, 1):
                kugel((sx * 0.085, sy * 0.025, 0), 0.032, stoff("#efe6d2"), linie=0.009, fein=0.5)


def wohnhaus():
    haus(drehung=0, neigung=0)
    fenster_an(anteil=0.8, start=4)


# --- Obstwiese ----------------------------------------------------------------------------------


def leiter(h=1.3):
    m = stoff("#b08a5a")
    with gruppe((0, 0, 0), (-14, 0, 4)):
        for s in (-1, 1):
            rohr([(s * 0.16, 0, 0), (s * 0.1, 0, h)], 0.022, m, je=1, n=8, linie=0.01)
        for i in range(7):
            q = (i + 0.7) / 7.4
            rohr([(-0.16 + 0.06 * q, 0, h * q), (0.16 - 0.06 * q, 0, h * q)], 0.016, m, je=1, n=8, linie=0.008)


def heuballen(rund=True):
    s = stoff("#c9a552", schatten=0.68, muster=("streifen", "#a98438", 17, 2, 0.4), rausch=0.12)
    if rund:
        with gruppe((-0.3, 0, 0.33), (0, 90, 0)):
            zylinder((0, 0, 0), 0.33, 0.6, stoff("#c9a552", schatten=0.68, muster=("streifen", "#a98438", 15, 1, 0.4)), rund=0.05)
            for q in (0.15, 0.45):
                ring((0, 0, q), 0.332, 0.008, stoff("#7f8a92"), linie=0)
            for r in (0.09, 0.18, 0.27):
                ring((0, 0, 0.602), r, 0.01, stoff("#a98438", matt=True), linie=0)
    else:
        for x, y, z in ((-0.24, 0, 0), (0.26, 0.02, 0), (0.0, 0, 0.29)):
            kiste((x, y, z), (0.48, 0.32, 0.28), s, rund=0.04, unten=True)


def bienenstoecke():
    for i, (x, c) in enumerate(((-0.36, "#c9a65a"), (0.0, "#7f9ab0"), (0.36, "#b8705a"))):
        for sx in (-0.1, 0.1):
            kiste((x + sx, 0, 0), (0.05, 0.2, 0.12), stoff("#6f5140"), rund=0.008, unten=True, linie=0.009)
        for k in range(2 + i % 2):
            kiste((x, 0, 0.12 + 0.19 * k), (0.3, 0.3, 0.18), stoff(misch(c, "#ffffff", 0.08 * k)), rund=0.012, unten=True)
        top = 0.12 + 0.19 * (2 + i % 2)
        kiste((x, 0, top), (0.35, 0.35, 0.05), stoff("#8d9298"), rund=0.012, unten=True)
        kiste((x, -0.155, 0.16), (0.16, 0.02, 0.03), stoff("#2a1f1a", matt=True), rund=0, linie=0)
        kiste((x, -0.19, 0.125), (0.24, 0.08, 0.02), stoff("#a98a66"), rund=0.005, linie=0.008)


def handkarren(ladung="#c8443a"):
    holz, dunkel = stoff("#9a7048", muster=("holz", "#7f5836", 8, 2, 0.3)), stoff("#6a4a32")
    kiste((0, 0, 0.32), (0.95, 0.5, 0.05), holz, rund=0.01)
    for s in (-1, 1):
        kiste((0, s * 0.25, 0.42), (0.95, 0.035, 0.18), holz, rund=0.01)
        kiste((s * 0.47, 0, 0.42), (0.035, 0.5, 0.18), holz, rund=0.01)
        with gruppe((-0.05, s * 0.31, 0.25), (90, 0, 0)):
            ring((0, 0, 0), 0.23, 0.026, dunkel)
            zylinder((0, 0, -0.03), 0.045, 0.06, dunkel, rund=0.01)
            for i in range(4):
                rohr([(0.22 * math.cos(i * TAU / 8), 0.22 * math.sin(i * TAU / 8), 0), (-0.22 * math.cos(i * TAU / 8), -0.22 * math.sin(i * TAU / 8), 0)], 0.014, dunkel, je=1, n=6, linie=0.007)
        rohr([(0.45, s * 0.16, 0.32), (1.0, s * 0.13, 0.05)], 0.022, dunkel, je=1, n=8, linie=0.01)
    z = random.Random(5)
    if ladung:
        for _ in range(46):
            x, y = z.uniform(-0.4, 0.4), z.uniform(-0.19, 0.19)
            kugel((x, y, 0.44 + 0.13 * (1 - (x / 0.45) ** 2) * (1 - (y / 0.25) ** 2)), 0.062, stoff(z.choice((ladung, misch(ladung, "#e8c04a", 0.4))), licht=0.3), linie=0.009, fein=0.45)


def scheune():
    """Feldscheune mit offenem Tor und Heu."""
    w = stoff("#7a4a3a", muster=("streifen", "#643a2e", 7, 0, 0.14))
    kiste((0, 0, 0), (1.9, 1.2, 1.0), w, rund=0.01, unten=True)
    platte([(-0.95, 0), (0.95, 0), (0.55, 0.5), (0, 0.72), (-0.55, 0.5)], 1.2, w, (0, 0, 1.0), linie=0.015)
    for s in (-1, 1):
        for (x0, z0), (x1, z1), n in (((1.06, 0.93), (0.56, 1.55), 4), ((0.58, 1.53), (0.0, 1.78), 3)):
            for i in range(n):
                t0 = (i + 0.5) / n
                l = math.hypot(x1 - x0, z1 - z0)
                with gruppe((s * (x0 + (x1 - x0) * t0), -0.02, z0 + (z1 - z0) * t0), (0, s * math.degrees(math.atan2(z1 - z0, x0 - x1)), 0)):
                    kiste((0, 0, 0), (l / n + 0.02, 1.5, 0.05), stoff(misch("#5f6670", "#8a929c", 0.25 * (i % 2)), schatten=0.66), rund=0.01, linie=0.011)
    kiste((0, -0.6, 0), (0.92, 0.03, 0.84), stoff("#f0e2c8"), rund=0.01, unten=True)
    kiste((0, -0.61, 0), (0.8, 0.03, 0.78), leuchtet("#d98f3c", 2.0), rund=0, unten=True, linie=0)
    for s in (-1, 1):
        with gruppe((s * 0.44, -0.62, 0), (0, 0, -s * 62)):
            kiste((s * 0.2, 0, 0), (0.4, 0.035, 0.78), w, rund=0.008, unten=True)
            platte([(-0.17, 0.04), (-0.12, 0.04), (0.17, 0.72), (0.12, 0.72)], 0.02, stoff("#f0e2c8"), (s * 0.2, -0.025, 0), linie=0)
    klumpen([(x, -0.62, 0.07, (0.14, 0.1, 0.1)) for x in (-0.25, 0, 0.22)], stoff("#c9a552", rausch=0.3, skala=14), koernung=0.02)
    kiste((0, -0.61, 1.22), (0.34, 0.03, 0.3), stoff("#f0e2c8"), rund=0.008)
    kiste((0, -0.625, 1.22), (0.27, 0.02, 0.23), stoff("#33221c", matt=True), rund=0, linie=0)


# --- Wald ---------------------------------------------------------------------------------------


def moosfels(b=1.0, h=0.8, start=0):
    felsen(b, h, "#6f7a78", start, "#6f8f3c")


def hochsitz():
    m = stoff("#7a5a40", muster=("holz", "#5f442f", 9, 0, 0.3))
    for x in (-0.3, 0.3):
        for y in (-0.25, 0.25):
            rohr([(x * 1.3, y * 1.3, 0), (x, y, 1.15)], 0.035, m, je=1, n=8)
    for a, b in (((-0.38, -0.31, 0.15), (0.32, -0.26, 0.95)), ((0.38, -0.31, 0.15), (-0.32, -0.26, 0.95))):
        rohr([a, b], 0.02, m, je=1, n=8, linie=0.01)
    kiste((0, 0, 1.15), (0.8, 0.7, 0.05), m, rund=0.01)
    for y in (-0.33, 0.33):
        kiste((0, y, 1.32), (0.8, 0.035, 0.3), stoff("#8a6848", muster=("streifen", "#6f5238", 9, 0, 0.12)), rund=0.008)
    for x in (-0.38, 0.38):
        kiste((x, 0, 1.32), (0.035, 0.7, 0.3), stoff("#8a6848"), rund=0.008)
        for y in (-0.32, 0.32):
            kiste((x, y, 1.45), (0.04, 0.04, 0.4), m, rund=0.006, unten=True, linie=0.01)
    for i in range(3):
        kiste((0, -0.28 + 0.28 * i, 1.88 + 0.04 * (i == 1)), (0.98, 0.31, 0.04), stoff(("#4f5f48", "#5c6e54", "#4f5f48")[i]), rund=0.01, dreh=(-10 + 10 * i, 0, 0))
    for i in range(6):
        rohr([(-0.12, -0.62 + 0.045 * i, 0.1 + 0.19 * i), (0.12, -0.62 + 0.045 * i, 0.1 + 0.19 * i)], 0.016, m, je=1, n=6, linie=0.009)
    for x in (-0.12, 0.12):
        rohr([(x, -0.65, 0), (x, -0.36, 1.2)], 0.022, m, je=1, n=8, linie=0.01)


def holzstoss(schnee=False, lang=5):
    for reihe in range(3):
        n = lang - reihe
        for i in range(n):
            x, z = (i - (n - 1) / 2) * 0.2, 0.1 + reihe * 0.175
            with gruppe((x, 0, z), (90, 0, 0)):
                zylinder((0, 0, -0.35), 0.1, 0.7, stoff(("#70503a", "#7d5a42")[(i + reihe) % 2], schatten=0.6), rund=0.01)
                zylinder((0, 0, 0.345), 0.082, 0.01, stoff("#c9a272", matt=True), linie=0)
                ring((0, 0, 0.357), 0.045, 0.005, stoff("#94693f", matt=True), linie=0)
    if schnee:
        klumpen([((i / 6 - 0.5) * lang * 0.17, -0.02, 0.58 - 0.22 * abs(i / 3 - 1), (0.12, 0.33, 0.07)) for i in range(7)], stoff("#eef4fb", schatten=0.82), koernung=0.026)


def wurzelbank(b=1.5, h=0.45, start=0, erde="#5a4334", moos="#5f8038"):
    """Erdwand am Hohlweg: Böschung mit Wurzeln, Steinen und Moosdecke. Vorne -y ist die Wand."""
    z = random.Random(start)
    n = 9
    klumpen([(b * (i / (n - 1) - 0.5) * 0.9, 0.06, h * 0.4, (b * 0.09, 0.2, h * z.uniform(0.45, 0.55))) for i in range(n)], stoff(erde, rausch=0.25, skala=7, schatten=0.6), koernung=0.032)
    klumpen([(b * ((i + z.uniform(-0.4, 0.4)) / (n - 1) - 0.5) * 0.95, z.uniform(0.04, 0.16), h * z.uniform(0.82, 0.92), (b * z.uniform(0.06, 0.12), z.uniform(0.19, 0.27), h * z.uniform(0.14, 0.26))) for i in range(n)] + [(b * z.uniform(-0.45, 0.45), -0.12, h * z.uniform(0.62, 0.85), 0.055) for _ in range(10)],
            stoff(moos, rausch=0.35, skala=9), koernung=0.026, linie=0.012)
    for i in range(6):
        x = b * z.uniform(-0.42, 0.42)
        rohr([(x, -0.06, h * 0.85), (x + z.uniform(-0.1, 0.1), -0.18, h * 0.5), (x + z.uniform(-0.2, 0.2), -0.17, h * z.uniform(0.05, 0.25))], [0.03, 0.022, 0.009], stoff("#8a6a4c"), linie=0.009, je=4, n=8)
    for i in range(3):
        stein((b * z.uniform(-0.4, 0.4), -0.14, h * z.uniform(0.05, 0.4)), (0.17, 0.14, 0.13), stoff("#7e838a"), start + i, unten=False)


def menhir(h=0.9, start=0):
    z = random.Random(start)
    stein((0, 0, 0), (h * 0.42, h * 0.32, h * 1.12), stoff("#737a82", rausch=0.12, licht=0.12), start, kantig=0.3)
    klumpen([(z.uniform(-0.1, 0.1) * h, -0.04, h * (0.86 - 0.05 * i), (0.09 * h, 0.12 * h, 0.05)) for i in range(4)], stoff("#6f8f3c", rausch=0.35, skala=9), koernung=0.02, linie=0.01)
    ring((0, -h * 0.17, h * 0.52), h * 0.075, 0.011, stoff("#454c56", matt=True), (82, 0, 0), linie=0)


def zelt():
    m = stoff("#a8683c", schatten=0.66)
    platte([(-0.55, 0), (0.55, 0), (0, 0.72)], 0.95, m, (0, 0.1, 0), linie=0.015)
    platte([(-0.4, 0.0), (0.12, 0), (0.0, 0.56)], 0.02, leuchtet("#ffb458", 2.6), (0.0, -0.385, 0.01), linie=0)
    platte([(0.12, 0), (0.44, 0), (0.0, 0.6)], 0.03, stoff("#c98a55"), (0, -0.41, 0.01), linie=0.01)
    rohr([(0, -0.42, 0.68), (0, -0.85, 0.0)], 0.007, stoff("#d8d2c4", matt=True), je=1, n=6, linie=0.005)
    rohr([(0, -0.44, 0), (0, -0.44, 0.78)], 0.02, stoff("#7a5a40"), je=1, n=8, linie=0.01)


# --- Bach ---------------------------------------------------------------------------------------


def weide(h=2.0, farbe="#7f9f48", start=0):
    """Trauerweide mit hängenden Ruten."""
    z = random.Random(start)
    rohr([(0, 0, 0), (0.05 * h, 0, h * 0.25), (-0.02 * h, 0, h * 0.55)], [h * 0.09, h * 0.06, h * 0.045], stoff("#6f5a48", schatten=0.6, muster=("holz", "#54443a", 9, 0, 0.35)))
    laub([(0.2 * h * math.cos(w), 0.18 * h * math.sin(w), h * 0.72, h * 0.15) for w in [TAU * i / 6 for i in range(6)]] + [(0, 0, h * 0.82, h * 0.18)], stoff(farbe, schatten=0.7, rausch=0.3, skala=5), start, korn=h * 0.045, dichte=26, koernung=0.028)
    for i in range(30):
        w = TAU * i / 30 + z.uniform(-0.1, 0.1)
        r, l = h * z.uniform(0.24, 0.36), h * z.uniform(0.32, 0.55)
        c = stoff(misch(farbe, "#35603a", 0.5 * z.random()), schatten=0.74)
        p = [(r * math.cos(w), r * math.sin(w), h * 0.74), (1.18 * r * math.cos(w), 1.18 * r * math.sin(w), h * 0.74 - l * 0.5), (1.14 * r * math.cos(w), 1.14 * r * math.sin(w), h * 0.74 - l)]
        rohr(p, [h * 0.028, h * 0.032, h * 0.006], c, linie=0.01, je=4, n=8)


def boot(farbe="#8a4038"):
    n = 24
    aussen = [(0.72 * math.copysign(abs(math.cos(TAU * i / n)) ** 0.8, math.cos(TAU * i / n)), 0.29 * math.sin(TAU * i / n)) for i in range(n)]
    with gruppe((0, 0, 0.12)):
        platte([(x * 0.86, y * 0.8) for x, y in aussen], 0.16, stoff(farbe), (0, 0, 0), (90, 0, 0))
        platte(aussen, 0.06, stoff("#e0d2b4"), (0, 0, 0.11), (90, 0, 0))
        platte([(x * 0.88, y * 0.8) for x, y in aussen], 0.05, stoff("#6a4a34", matt=True), (0, 0, 0.125), (90, 0, 0), linie=0.008)
        for x in (-0.28, 0.2):
            kiste((x, 0, 0.16), (0.13, 0.48, 0.03), stoff("#b08a5a"), rund=0.008, linie=0.01)
    rohr([(-0.3, -0.1, 0.32), (0.55, -0.42, 0.16)], 0.018, stoff("#c9a272"), je=1, n=8, linie=0.009)


def steg(l=1.1):
    holz = ("#a08058", "#8f7048", "#ab8c64")
    for i in range(round(l / 0.13)):
        kiste((-l / 2 + 0.065 + i * 0.13, 0, 0.16), (0.115, 0.52, 0.04), stoff(holz[i % 3]), rund=0.008, linie=0.01)
    for x in (-l / 2 + 0.08, l / 2 - 0.08):
        for y in (-0.24, 0.24):
            zylinder((x, y, -0.05), 0.045, 0.42, stoff("#6f5a48"), rund=0.012)


def muehle():
    """Wassermühle: Steinsockel, Fachwerk, steiles Dach. Das Rad ist eine eigene Kulisse."""
    st = stoff("#8f8a82", schatten=0.66, muster=("flecken", "#7a7670", 7, 0.55))
    wand = stoff("#d8c8a4", schatten=0.72)
    holz = stoff("#5f4232")
    kiste((0, 0, 0), (1.9, 1.3, 0.75), st, rund=0.03, unten=True)
    kiste((0, 0, 0.75), (1.8, 1.2, 0.8), wand, rund=0.01, unten=True)
    v = -0.61
    for x in (-0.87, -0.3, 0.3, 0.87):
        kiste((x, v, 0.75), (0.08, 0.04, 0.8), holz, rund=0.006, unten=True, linie=0.009)
    for zz in (0.79, 1.5):
        kiste((0, v, zz), (1.82, 0.04, 0.08), holz, rund=0.006, linie=0.009)
    for s in (-1, 1):
        rohr([(s * 0.83, v - 0.01, 0.84), (s * 0.36, v - 0.01, 1.46)], 0.032, holz, je=1, n=6, linie=0.009)
    platte([(-0.9, 0), (0.9, 0), (0, 0.98)], 1.2, wand, (0, 0, 1.55), linie=0.014)
    rohr([(0, v, 1.55), (0, v, 2.4)], 0.035, holz, je=1, n=6, linie=0.009)
    kiste((0, v, 1.86), (0.9, 0.04, 0.07), holz, rund=0.006, linie=0.009)
    for s in (-1, 1):
        with gruppe((0, -0.02, 2.59), (0, s * 47.5, 0)):
            for i in range(7):
                kiste((s * (0.1 + i * 0.205), 0, 0), (0.225, 1.55, 0.06), stoff(misch("#6a3c34", "#9a6450", 0.28 * (i % 2)), schatten=0.62, muster=("streifen", "#5a322c", 8, 1, 0.12)), rund=0.012, linie=0.011)
    for x, zz, b, h, an in ((-0.58, 1.14, 0.3, 0.34, 1), (0.58, 1.14, 0.3, 0.34, 1), (-0.22, 2.08, 0.22, 0.24, 1)):
        kiste((x, v - 0.015, zz), (b + 0.07, 0.04, h + 0.07), holz, rund=0.008, linie=0.01)
        kiste((x, v - 0.035, zz), (b, 0.02, h), leuchtet("#ffc56a"), rund=0, linie=0)
        kiste((x, v - 0.048, zz), (0.025, 0.015, h), holz, rund=0, linie=0)
        kiste((x, v - 0.048, zz), (b, 0.015, 0.025), holz, rund=0, linie=0)
    kiste((0.05, -0.66, 0), (0.42, 0.05, 0.72), stoff("#4a3428"), rund=0.01, unten=True)
    kiste((0.05, -0.675, 0), (0.33, 0.04, 0.66), stoff("#7f5a3c", muster=("streifen", "#64452e", 11, 0, 0.14)), rund=0.008, unten=True, linie=0.008)


def muehlrad(dreh=0.0):
    """Rad, Achse in Blickrichtung quer (x-Achse nach hinten): man sieht es schräg von vorne."""
    holz, nass = stoff("#7a5a40"), stoff("#4f3c2e")
    with gruppe((0, 0, 0.62), (90, 0, 0)):
        with gruppe((0, 0, 0), (0, 0, dreh)):
            for z in (-0.13, 0.13):
                ring((0, 0, z), 0.62, 0.035, holz, linie=0.012)
                ring((0, 0, z), 0.42, 0.02, holz, linie=0.009)
                for i in range(6):
                    w = TAU * i / 6
                    rohr([(0, 0, z), (0.62 * math.cos(w), 0.62 * math.sin(w), z)], 0.026, holz, je=1, n=8, linie=0.01)
            for i in range(12):
                w = TAU * i / 12 + 0.26
                with gruppe((0.62 * math.cos(w), 0.62 * math.sin(w), 0), (0, 0, math.degrees(w))):
                    kiste((0.0, 0, 0), (0.2, 0.03, 0.32), nass, rund=0.006, linie=0.01)
        zylinder((0, 0, -0.24), 0.075, 0.48, stoff("#4c5058"), rund=0.015)


def saecke():
    for x, y, g, w in ((-0.18, 0, 1, 8), (0.16, 0.03, 0.92, -10), (0.02, -0.17, 0.85, 4)):
        with gruppe((x, y, 0), (0, w, 0), g):
            klumpen([(0, 0, 0.13, (0.15, 0.12, 0.14)), (0, 0, 0.27, (0.12, 0.1, 0.1)), (0, 0, 0.39, (0.05, 0.045, 0.05)), (0, 0, 0.45, (0.08, 0.06, 0.025))], stoff("#cdb88f", rausch=0.12), koernung=0.02)
            ring((0, 0, 0.385), 0.052, 0.012, stoff("#7a5436"), linie=0.006)


def muehlstein():
    with gruppe((0, 0, 0.27), (72, 0, 0)):
        zylinder((0, 0, -0.06), 0.28, 0.12, stoff("#9a968e", rausch=0.1), rund=0.02)
        zylinder((0, 0, 0.055), 0.065, 0.012, stoff("#3a3634", matt=True), linie=0)
        for i in range(8):
            w = TAU * i / 8
            rohr([(0.09 * math.cos(w), 0.09 * math.sin(w), 0.062), (0.24 * math.cos(w + 0.3), 0.24 * math.sin(w + 0.3), 0.062)], 0.007, stoff("#6f6c66", matt=True), je=1, n=5, linie=0)


def seerosen():
    z = random.Random(4)
    for i in range(6):
        x, y, r = z.uniform(-0.35, 0.35), z.uniform(-0.3, 0.3), z.uniform(0.08, 0.13)
        platte([(0, 0)] + [(r * math.cos(w), r * math.sin(w)) for w in [0.3 + (TAU - 0.6) * k / 16 for k in range(17)]], 0.012, stoff("#5f8f4c"), (x, y, 0.012), (90, 0, z.uniform(0, 360)), linie=0.009)
        if i % 3 == 0:
            for k in range(6):
                w = TAU * k / 6
                kugel((x + 0.04 * math.cos(w), y + 0.04 * math.sin(w), 0.045), (0.035, 0.035, 0.022), stoff("#eadfe8"), linie=0.007, fein=0.4)
            kugel((x, y, 0.06), 0.02, stoff("#e8b43c"), linie=0, fein=0.4)


def ente():
    klumpen([(0.02, 0, 0.1, (0.2, 0.13, 0.105)), (0.19, 0, 0.16, (0.07, 0.05, 0.05)), (-0.14, 0, 0.2, 0.065), (-0.15, 0, 0.29, (0.085, 0.075, 0.08))], stoff("#d8cdb8"), koernung=0.014)
    klumpen([(0.06, -0.12, 0.13, (0.11, 0.03, 0.06)), (0.13, -0.12, 0.15, (0.06, 0.02, 0.03))], stoff("#a08c70"), koernung=0.012, linie=0.01)
    rohr([(-0.22, 0, 0.28), (-0.31, 0, 0.265)], [0.032, 0.022], stoff("#d98a34"), linie=0.011, je=2)
    kugel((-0.185, -0.065, 0.315), 0.016, stoff("#2a1d1c", matt=True), linie=0)


# --- Dorf ---------------------------------------------------------------------------------------

DACH = ("#8a4234", "#7a4a3c", "#6a3a34", "#5a4a4c")


def dorf(breite=1.1, hoehe=1.2, farbe="#d8bf94", dach=0, giebel=True, start=0, anteil=0.7, laden="#5a4434"):
    dorfhaus((0, 0, 0), breite, hoehe, farbe, DACH[dach], laden, giebel=giebel, start=start)
    for o in bpy.context.scene.collection.objects:
        if o.type == "EMPTY" and o.parent is None:
            o.rotation_euler = (0, 0, 0)  # dorfhaus kippt sich für die Seitenansicht nach vorn
    fenster_an(anteil=anteil, start=start)


def fachwerk(breite=1.2, hoehe=1.5, farbe="#dccba8", dach="#6f3f38", start=0, balken="#4a342a", vorkragen=0.08):
    """Altstadthaus mit Riegelwerk, vorkragendem Obergeschoss und Giebel nach vorne."""
    z = random.Random(start)
    t = 1.1
    holz, wand = stoff(balken), stoff(farbe, schatten=0.72)
    kiste((0, 0, 0), (breite, t, 0.62), stoff("#8f8a82", schatten=0.66, muster=("flecken", "#7d7972", 7, 0.55)), rund=0.02, unten=True)
    b2, t2 = breite + 2 * vorkragen, t + vorkragen
    kiste((0, 0, 0.62), (b2, t2, hoehe - 0.62), wand, rund=0.01, unten=True)
    v = -t2 / 2 - 0.01
    n = max(3, round(b2 / 0.42))
    stock = max(1, round((hoehe - 0.62) / 0.62))
    sh = (hoehe - 0.62) / stock
    for k in range(stock + 1):
        kiste((0, v, 0.62 + k * sh), (b2 + 0.03, 0.05, 0.075), holz, rund=0.006, linie=0.009)
    for k in range(stock):
        for i in range(n + 1):
            kiste((-b2 / 2 + 0.03 + i * (b2 - 0.06) / n, v, 0.62 + k * sh), (0.055, 0.04, sh), holz, rund=0.005, unten=True, linie=0.008)
        for i in range(n):
            x = -b2 / 2 + (i + 0.5) * b2 / n
            if i % 2 == (k + start) % 2 or n <= 3 and i == 1:
                an = z.random() < 0.72
                kiste((x, v - 0.015, 0.62 + (k + 0.52) * sh), (0.24, 0.03, sh * 0.56), stoff("#e6dcc4"), rund=0.006, linie=0.009)
                kiste((x, v - 0.032, 0.62 + (k + 0.52) * sh), (0.19, 0.02, sh * 0.48), leuchtet("#ffc56a") if an else stoff("#2c3a52", matt=True), rund=0, linie=0)
                kiste((x, v - 0.045, 0.62 + (k + 0.52) * sh), (0.02, 0.012, sh * 0.48), stoff("#e6dcc4", matt=True), rund=0, linie=0)
                kiste((x, v - 0.045, 0.62 + (k + 0.6) * sh), (0.19, 0.012, 0.02), stoff("#e6dcc4", matt=True), rund=0, linie=0)
            else:
                s = 1 if i % 4 < 2 else -1
                w = b2 / n / 2 - 0.05
                rohr([(x - s * w, v, 0.66 + k * sh), (x + s * w, v, 0.58 + (k + 1) * sh)], 0.024, holz, je=1, n=6, linie=0.008)
    g = b2 * 0.68
    platte([(-b2 / 2, 0), (b2 / 2, 0), (0, g)], t2, wand, (0, 0, hoehe), linie=0.013)
    kiste((0, v, hoehe + g * 0.36), (b2 * 0.6, 0.04, 0.05), holz, rund=0.005, linie=0.008)
    rohr([(0, v, hoehe), (0, v, hoehe + g * 0.94)], 0.026, holz, je=1, n=6, linie=0.008)
    kiste((0.0, v - 0.02, hoehe + g * 0.2), (0.2, 0.03, 0.2), leuchtet("#ffc56a") if start % 3 else stoff("#2c3a52", matt=True), rund=0.006, linie=0.01)
    w = math.degrees(math.atan2(g, b2 / 2))
    lang = math.hypot(g, b2 / 2) + 0.18
    for s in (-1, 1):
        with gruppe((0, -0.02, hoehe + g + 0.03), (0, s * w, 0)):
            m = 8
            for i in range(m):
                kiste((s * (i + 0.5) * lang / m, 0, 0), (lang / m + 0.02, t2 + 0.22, 0.055), stoff(misch(dach, "#c08a6a", 0.16 * (i % 2)), schatten=0.62, muster=("streifen", misch(dach, "#2a1a1a", 0.35), 9, 1, 0.12)), rund=0.012, linie=0.01)
    # Tür und Kamin
    kiste((-breite * 0.2, -t / 2 - 0.01, 0), (0.34, 0.05, 0.54), holz, rund=0.01, unten=True, linie=0.01)
    kiste((-breite * 0.2, -t / 2 - 0.03, 0), (0.26, 0.04, 0.49), stoff("#6f4a34", muster=("streifen", "#573826", 13, 0, 0.14)), rund=0.008, unten=True, linie=0.007)
    kiste((breite * 0.24, -t / 2 - 0.01, 0.34), (0.24, 0.04, 0.26), leuchtet("#ffc56a") if start % 2 else stoff("#2c3a52", matt=True), rund=0.006, linie=0.012)
    kiste((b2 * 0.22, 0.2, hoehe + g * 0.45), (0.17, 0.17, g * 0.75), stoff("#8a6a5c", muster=("streifen", "#6f5348", 15, 2, 0.25)), rund=0.01, unten=True)


def turm(h=2.6):
    """Torturm mit Uhr und Spitzdach."""
    st = stoff("#9a948a", schatten=0.66, muster=("flecken", "#86817a", 7, 0.55))
    kiste((0, 0, 0), (0.8, 0.8, h * 0.62), st, rund=0.02, unten=True)
    kiste((0, 0, h * 0.62), (0.9, 0.9, 0.08), stoff("#aaa49a"), rund=0.015, unten=True)
    drehform([(0.66, 0), (0.5, h * 0.12), (0.22, h * 0.3), (0, h * 0.42)], stoff("#5c3a38", schatten=0.6, muster=("streifen", "#472c2c", 9, 2, 0.2)), (0, 0, h * 0.65), (0, 0, 45), n=4)
    with gruppe((0, -0.41, h * 0.47), (90, 0, 0)):
        zylinder((0, 0, 0), 0.22, 0.03, stoff("#4a3a30"), rund=0.008)
        zylinder((0, 0, 0.025), 0.18, 0.015, leuchtet("#ffe6b0", 2.8), linie=0)
        rohr([(0, 0, 0.045), (0, 0.13, 0.045)], 0.012, stoff("#2a1f1a", matt=True), je=1, n=5, linie=0)
        rohr([(0, 0, 0.045), (0.09, -0.03, 0.045)], 0.012, stoff("#2a1f1a", matt=True), je=1, n=5, linie=0)
    kiste((0, -0.41, h * 0.22), (0.16, 0.03, 0.34), leuchtet("#ffc56a"), rund=0.008, linie=0.014)
    kugel((0, 0, h * 1.08), 0.05, stoff("#c9a04a", licht=0.4), linie=0.009)


def marktstand(farbe="#a8443a", art=0):
    """Marktstand mit gestreiftem Tuchdach und Auslage."""
    holz = stoff("#8a6444")
    for x in (-0.5, 0.5):
        for y, h in ((-0.3, 0.72), (0.3, 0.92)):
            kiste((x, y, 0), (0.045, 0.045, h), holz, rund=0.006, unten=True, linie=0.01)
    kiste((0, -0.1, 0.3), (1.05, 0.5, 0.05), stoff("#a47a4c"), rund=0.01)
    tuch(lambda u, v: (-0.52 + 1.04 * u, -0.36, 0.29 - 0.24 * v + 0.0), stoff(misch(farbe, "#e6dcc4", 0.75)), 0.012, nu=12, nv=3, linie=0.01)
    n = 8
    for i in range(n):
        c = farbe if i % 2 else "#e6dcc4"
        x0, x1 = -0.6 + 1.2 * i / n, -0.6 + 1.2 * (i + 1) / n
        tuch(lambda u, v, x0=x0, x1=x1: (x0 + (x1 - x0) * u, -0.46 + 0.86 * v, 0.72 + 0.24 * v - 0.03 * math.sin(math.pi * v)), stoff(c, schatten=0.74), 0.02, nu=4, nv=8, linie=0.009)
        platte([(0, 0), (1.2 / n, 0), (1.2 / n * 0.85, -0.1), (1.2 / n * 0.5, -0.13), (1.2 / n * 0.15, -0.1)], 0.015, stoff(c, schatten=0.74), (x0, -0.47, 0.73), linie=0.008)
    z = random.Random(art)
    waren = (("#c8443a", "#8fb84a", "#d9a53c"), ("#d9772e", "#e6d08a", "#7a4a62"), ("#b88a5a", "#d8b078", "#a06a40"))[art % 3]
    for i in range(3):
        kiste((-0.33 + 0.33 * i, -0.15, 0.33), (0.28, 0.3, 0.07), stoff("#7a5436"), rund=0.008, unten=True, linie=0.009)
        for _ in range(13):
            kugel((-0.33 + 0.33 * i + z.uniform(-0.1, 0.1), -0.15 + z.uniform(-0.11, 0.11), 0.42), 0.042, stoff(waren[i], licht=0.3), linie=0.008, fein=0.4)


def brunnen():
    """Achteckiger Dorfbrunnen mit Säule."""
    st = stoff("#9a968e", schatten=0.66, muster=("flecken", "#86827a", 7, 0.55))
    drehform([(0.62, 0), (0.62, 0.07), (0.52, 0.09), (0.52, 0.32), (0.58, 0.34), (0.58, 0.41), (0.46, 0.41), (0.46, 0.3), (0, 0.3)], st, n=8)
    drehform([(0.455, 0.31), (0.455, 0.345), (0, 0.345)], stoff("#5a94ac", matt=True), n=24, linie=0)
    for r in (0.2, 0.33):
        ring((0, 0, 0.35), r, 0.006, stoff("#a8d2dc", matt=True), linie=0)
    drehform([(0.13, 0.3), (0.1, 0.4), (0.08, 0.95), (0.13, 1.0), (0.13, 1.06), (0.05, 1.1), (0, 1.1)], st, n=16)
    kugel((0, 0, 1.17), 0.085, stoff("#a8a49a"))
    for w in (0.6, 2.6, 4.7):
        c, s = math.cos(w), math.sin(w)
        rohr([(0.07 * c, 0.07 * s, 0.8), (0.17 * c, 0.17 * s, 0.82), (0.2 * c, 0.2 * s, 0.78)], 0.018, stoff("#6a5a40"), linie=0.009, je=3, n=8)
        rohr([(0.2 * c, 0.2 * s, 0.77), (0.23 * c, 0.23 * s, 0.6), (0.24 * c, 0.24 * s, 0.36)], [0.013, 0.016, 0.024], stoff("#cfe8ee", matt=True), linie=0.005, je=3, n=8)


def ziehbrunnen():
    st = stoff("#8f8a82", schatten=0.66, muster=("flecken", "#7a766f", 8, 0.55))
    drehform([(0.33, 0), (0.33, 0.36), (0.36, 0.38), (0.36, 0.43), (0.25, 0.43), (0.25, 0.1), (0, 0.1)], st, n=20)
    zylinder((0, 0, 0.12), 0.25, 0.02, stoff("#2a3a48", matt=True), linie=0)
    for s in (-1, 1):
        kiste((s * 0.31, 0, 0.36), (0.055, 0.055, 0.6), stoff("#6f5140"), rund=0.008, unten=True, linie=0.01)
        with gruppe((0, 0, 1.14), (0, s * 38, 0)):
            for i in range(2):
                kiste((s * (0.12 + 0.22 * i), 0, 0), (0.24, 0.6, 0.04), stoff(("#7a4a3c", "#8f5a48")[i]), rund=0.01, linie=0.01)
    rohr([(-0.31, 0, 0.78), (0.31, 0, 0.78)], 0.03, stoff("#8a6444"), je=1, n=8, linie=0.01)
    rohr([(0.05, 0, 0.78), (0.05, 0, 0.5)], 0.008, stoff("#d8c8a0", matt=True), je=1, n=5, linie=0.005)
    zylinder((0.05, 0, 0.38), 0.06, 0.12, stoff("#8a6444"), radius2=0.075, rund=0.01, linie=0.01)


def kuebel(farbe="#c8505c", start=0):
    drehform([(0.15, 0), (0.21, 0.24), (0.24, 0.25), (0.24, 0.31), (0, 0.31)], stoff("#93593f"), n=22)
    with gruppe((0, 0, 0.26)):
        busch(0.5, 0.36, "#467f40", start, farbe)


def bank():
    m = stoff("#8f5f40")
    for i in range(3):
        kiste((0, -0.1 + i * 0.1, 0.25), (0.95, 0.08, 0.035), m, rund=0.008, linie=0.01)
    for i in range(2):
        kiste((0, 0.17 + 0.02 * i, 0.38 + 0.12 * i), (0.95, 0.03, 0.09), m, rund=0.008, linie=0.01)
    for s in (-1, 1):
        kiste((s * 0.38, 0.02, 0), (0.05, 0.36, 0.24), stoff("#3a4048"), rund=0.01, unten=True, linie=0.01)


def mauer(b=1.2, h=0.42, start=0, efeu=True, farbe="#8f8b84"):
    z = random.Random(start)
    reihen = 3
    for k in range(reihen):
        x = -b / 2 - (0.09 if k % 2 else 0)
        while x < b / 2 - 0.02:
            l = z.uniform(0.18, 0.32)
            a, e = max(x, -b / 2), min(x + l, b / 2)
            if e - a > 0.06:
                kiste(((a + e) / 2, 0, (k + 0.5) * h / reihen), (e - a - 0.008, 0.24, h / reihen - 0.008), stoff(misch(farbe, "#6a6864", 0.5 * z.random()), rausch=0.08), rund=0.025, linie=0.011)
            x += l
    kiste((0, 0, h), (b + 0.03, 0.3, 0.06), stoff(misch(farbe, "#c8c4ba", 0.35)), rund=0.018)
    if efeu:
        ballen = [(b * z.uniform(-0.45, 0.45), -0.13, h * z.uniform(0.35, 1.08), z.uniform(0.05, 0.09)) for _ in range(13)]
        laub(ballen, stoff("#46743c", rausch=0.3, skala=10), start, korn=0.032, dichte=10, koernung=0.018, linie=0.01)


# --- Berge --------------------------------------------------------------------------------------


def schneehaufen(b=0.9, h=0.22, start=0):
    z = random.Random(start)
    klumpen([(b * (i / 5 - 0.5) * 0.8, z.uniform(-0.05, 0.05), 0.0, (b * 0.2, b * 0.17, h * (0.5 + 0.5 * math.sin(math.pi * (i + 0.5) / 6) * z.uniform(0.8, 1.1)))) for i in range(6)], stoff("#e8f0fa", schatten=0.82), koernung=0.026, linie=0.009)


def fels_gross(b=1.8, h=1.6, start=0, farbe="#6f788a", schnee=True):
    """Felszacken aus mehreren kantigen Blöcken mit Schneebändern."""
    z = random.Random(start)
    for i, (x, y, g, q) in enumerate(((0.05, 0.25, 0.62, 1.0), (-0.3, 0.05, 0.5, 0.72), (0.32, 0.0, 0.48, 0.6), (-0.05, -0.2, 0.46, 0.42), (0.5, -0.18, 0.28, 0.24))):
        ton = misch(farbe, ("#565e72", "#8a93a4")[i % 2], 0.22)
        bb, hh = b * g, h * q * z.uniform(0.9, 1.1)
        stein((x * b, y * b * 0.6, 0), (bb, bb * 0.8, hh), stoff(ton, schatten=0.58, rausch=0.14, skala=3, licht=0.1), start * 9 + i, kantig=0.5, dreh=(0, 0, z.uniform(-30, 30)))
        if schnee:
            klumpen([(x * b + bb * (k / 5 - 0.5) * 0.6, y * b * 0.6 + 0.02, hh * (0.84 + 0.07 * math.sin(math.pi * k / 5)), (bb * 0.14, bb * 0.24, hh * 0.075 + 0.02)) for k in range(6)], stoff("#e8f0fa", schatten=0.8), koernung=0.03, linie=0.011)


def berghuette():
    w = stoff("#6f4c36", muster=("streifen", "#573a29", 9, 2, 0.2))
    kiste((0, 0, 0), (1.5, 1.0, 0.24), stoff("#7e838a", rausch=0.1), rund=0.02, unten=True)
    kiste((0, 0, 0.24), (1.4, 0.92, 0.68), w, rund=0.01, unten=True)
    platte([(-0.7, 0), (0.7, 0), (0, 0.46)], 0.92, w, (0, 0, 0.92), linie=0.014)
    for s in (-1, 1):
        with gruppe((0, -0.03, 1.4), (0, s * 33.5, 0)):
            kiste((s * 0.47, 0, 0), (0.98, 1.25, 0.05), stoff("#5a4a44"), rund=0.01)
            klumpen([(s * (0.08 + 0.16 * i), y, 0.05, (0.13, 0.24, 0.065)) for i in range(6) for y in (-0.38, 0, 0.38)], stoff("#e8f0fa", schatten=0.8), koernung=0.032, linie=0.011)
    v = -0.47
    for x in (-0.42, 0.42):
        kiste((x, v, 0.6), (0.3, 0.03, 0.28), stoff("#d8c8a4"), rund=0.008, linie=0.011)
        kiste((x, v - 0.018, 0.6), (0.24, 0.02, 0.22), leuchtet("#ffc56a"), rund=0, linie=0)
        kiste((x, v - 0.03, 0.6), (0.02, 0.012, 0.22), stoff("#d8c8a4", matt=True), rund=0, linie=0)
    kiste((0, v, 0.24), (0.3, 0.04, 0.54), stoff("#8a3f34"), rund=0.01, unten=True)
    kiste((0.42, 0.18, 1.1), (0.2, 0.2, 0.5), stoff("#7e838a", rausch=0.1), rund=0.015, unten=True)


def stangen(schnee=True):
    """Schneestange am Strassenrand."""
    rohr([(0, 0, 0), (0, 0, 0.85)], 0.028, stoff("#c8683a"), je=1, n=10)
    for z in (0.3, 0.62):
        zylinder((0, 0, z), 0.031, 0.12, stoff("#e6e2d8"), rund=0.004, linie=0.006)
    if schnee:
        klumpen([(0, 0, 0.02, (0.12, 0.1, 0.05))], stoff("#e8f0fa", schatten=0.82), koernung=0.02, linie=0.008)


def leitstein(schnee=True):
    stein((0, 0, 0), (0.24, 0.2, 0.34), stoff("#8a8f98", rausch=0.1), 5, kantig=0.25)
    if schnee:
        kugel((0, 0, 0.27), (0.1, 0.09, 0.045), stoff("#e8f0fa", schatten=0.82), linie=0.009)


# --- Werk ---------------------------------------------------------------------------------------


def kalt(farbe="#7fe0f4", staerke=4.0):
    m = leuchtet(farbe, staerke)
    m["kalt"] = 1
    return m


BLECH = ("#4e5662", "#5b6470", "#3f4652")


def halle(b=2.4, h=1.3, t=1.4):
    """Fabrikhalle mit Sägezahndach und kalt leuchtenden Fensterbändern."""
    w = stoff("#5a5358", schatten=0.6, muster=("streifen", "#4c464c", 12, 2, 0.16))
    kiste((0, 0, 0), (b, t, h), w, rund=0.015, unten=True)
    v = -t / 2
    n = round(b / 0.6)
    for i in range(n + 1):
        kiste((-b / 2 + i * b / n, v, 0), (0.07, 0.07, h), stoff(BLECH[0]), rund=0.01, unten=True, linie=0.011)
    for i in range(n):
        x = -b / 2 + (i + 0.5) * b / n
        kiste((x, v - 0.005, h * 0.58), (b / n * 0.62, 0.03, h * 0.36), stoff("#2f343c"), rund=0.008, linie=0.011)
        for a in (-1, 1):
            for c in (0, 1):
                an = (i * 3 + a + c * 2) % 5 != 0
                kiste((x + a * b / n * 0.15, v - 0.025, h * (0.49 + 0.17 * c)), (b / n * 0.25, 0.02, h * 0.13), kalt() if an else stoff("#1f2a36", matt=True), rund=0, linie=0)
    kiste((0, 0, h), (b + 0.08, t + 0.08, 0.06), stoff(BLECH[1]), rund=0.01, unten=True)
    for i in range(n):
        x = -b / 2 + i * b / n
        platte([(0, 0), (b / n, 0), (0, 0.34)], t, stoff("#4a4f59", schatten=0.6), (x, 0, h + 0.05), linie=0.012)
        klumpen([(x + b / n * (0.2 + 0.2 * k), y, h + 0.05 + 0.3 * (0.86 - 0.21 * k), (0.09, 0.2, 0.035)) for k in range(4) for y in (-0.4, 0, 0.4)], stoff("#cfd8e6", schatten=0.8), koernung=0.03, linie=0.009)


def schlot(h=2.6, r=0.26):
    drehform([(r * 1.25, 0), (r * 1.2, 0.2), (r, 0.24), (r * 0.72, h - 0.16), (r * 0.86, h - 0.12), (r * 0.86, h), (r * 0.62, h), (r * 0.6, h - 0.2), (0, h - 0.2)],
             stoff("#6a4a44", schatten=0.58, muster=("streifen", "#553a36", 13, 2, 0.2)), n=26)
    for q in (0.45, 0.72):
        ring((0, 0, h * q), r * (1 - 0.28 * q) + 0.01, 0.022, stoff("#33383f"), linie=0.009)
    for q in (0.86, 0.9):
        zylinder((0, 0, h * q), r * 0.8, 0.05, stoff("#a8a298"), rund=0.004, linie=0.006)


def kessel(h=1.1):
    st = stoff("#5a626e", schatten=0.58, muster=("flecken", "#6f4a3a", 3.2, 0.62), licht=0.15)
    drehform([(0.3, 0.16), (0.42, 0.26), (0.44, h * 0.75), (0.3, h * 0.95), (0, h)], st, n=30)
    for q in (0.34, 0.62):
        ring((0, 0, h * q + 0.08), 0.445, 0.02, stoff("#3f4652"), linie=0.009)
    for i in range(4):
        w = TAU * i / 4 + 0.7
        kiste((0.3 * math.cos(w), 0.3 * math.sin(w), 0), (0.07, 0.07, 0.25), stoff("#33383f"), rund=0.01, unten=True, linie=0.01)
    with gruppe((0, -0.44, h * 0.5), (90, 0, 0)):
        zylinder((0, 0, -0.02), 0.14, 0.05, stoff("#33383f"), rund=0.01)
        zylinder((0, 0, 0.026), 0.1, 0.012, kalt(), linie=0)
    rohr([(0.1, 0, h * 0.95), (0.1, 0, h * 1.15), (0.5, 0, h * 1.18), (0.62, 0, h * 0.8), (0.62, 0, 0)], 0.055, stoff("#6f7682"), linie=0.012)


def rohrleitung(l=1.6, h=0.5):
    m = stoff("#6a717c", schatten=0.58, muster=("flecken", "#7a4c38", 3.5, 0.64), licht=0.15)
    rohr([(-l / 2, 0, 0), (-l / 2, 0, h * 0.8), (-l / 2 + 0.15, 0, h), (l / 2 - 0.15, 0, h), (l / 2, 0, h * 0.8), (l / 2, 0, 0)], 0.075, m, je=5)
    for x in (-l / 4, l / 4):
        with gruppe((x, 0, h), (0, 90, 0)):
            zylinder((0, 0, -0.03), 0.1, 0.06, stoff("#4c535e"), rund=0.01)
        kiste((x, 0, 0), (0.06, 0.12, h - 0.06), stoff("#3a4048"), rund=0.008, unten=True, linie=0.01)
    with gruppe((0, -0.02, h + 0.1)):
        ring((0, 0, 0.06), 0.09, 0.016, stoff("#9a3f34"), linie=0.009)
        zylinder((0, 0, -0.04), 0.02, 0.1, stoff("#4c535e"), linie=0.008)


def zahnrad(r=0.36, rost="#6f4a3a"):
    p = []
    for i in range(12):
        for d, q in ((-0.36, 0.8), (-0.2, 1.0), (0.2, 1.0), (0.36, 0.8)):
            w = TAU * (i + d) / 12
            p.append((r * q * math.cos(w), r * q * math.sin(w)))
    with gruppe((0, 0, r * 0.72), (-24, 8, 0)):
        platte(p, 0.09, stoff("#5f656e", schatten=0.58, muster=("flecken", rost, 4, 0.52)), linie=0.013)
        with gruppe((0, -0.05, 0), (90, 0, 0)):
            zylinder((0, 0, -0.01), r * 0.42, 0.03, stoff("#474d57"), rund=0.008)
            zylinder((0, 0, 0.018), r * 0.17, 0.012, stoff("#1c2028", matt=True), linie=0)


def schrott(start=0):
    """Schrotthaufen aus Blechen, Trommeln und Kabeln."""
    z = random.Random(start)
    klumpen([(0, 0, 0.05, (0.42, 0.3, 0.13))], stoff("#4a4446", rausch=0.3, skala=8), koernung=0.03)
    for i in range(7):
        kiste((z.uniform(-0.32, 0.32), z.uniform(-0.22, 0.2), z.uniform(0.1, 0.24)), (z.uniform(0.16, 0.32), z.uniform(0.12, 0.24), 0.03), stoff(z.choice(("#7a828c", "#8a8f88", "#6f4a3a", "#5b6470"))), rund=0.008, dreh=(z.uniform(-50, 50), z.uniform(-50, 50), z.uniform(0, 180)), linie=0.011)
    with gruppe((0.1, -0.12, 0.24), (62, 14, 0)):
        ring((0, 0, 0), 0.14, 0.04, stoff("#8a9098", licht=0.2), linie=0.012)
        zylinder((0, 0, -0.02), 0.11, 0.02, stoff("#2a323c"), linie=0.007)
    rohr([(-0.3, -0.18, 0.12), (-0.42, -0.26, 0.2), (-0.36, -0.36, 0.04), (-0.55, -0.4, 0.02)], 0.018, stoff("#2a2c30"), linie=0.008, n=8)


def strahler():
    """Kalte Hoflampe des Werks."""
    rohr([(0, 0, 0), (0, 0, 1.3), (0.06, -0.02, 1.42), (0.24, -0.06, 1.44)], 0.03, stoff("#3a4048"))
    kiste((0.3, -0.08, 1.4), (0.24, 0.16, 0.07), stoff("#4c535e"), rund=0.012, dreh=(0, 12, 0))
    kiste((0.3, -0.1, 1.355), (0.19, 0.13, 0.025), kalt("#bff2ff", 8), rund=0.006, dreh=(0, 12, 0), linie=0)


def gitterzaun(b=1.2, h=0.6):
    m = stoff("#59616c")
    for x in (-b / 2, 0, b / 2):
        zylinder((x, 0, 0), 0.026, h + 0.06, m, rund=0.008, linie=0.01)
    for z in (0.08, h):
        rohr([(-b / 2, 0, z), (b / 2, 0, z)], 0.014, m, je=1, n=6, linie=0.008)
    for i in range(round(b / 0.1)):
        x = -b / 2 + 0.05 + i * 0.1
        kiste((x, 0, h / 2 + 0.04), (0.014, 0.014, h - 0.08), m, rund=0, linie=0.005)


# --- Einzelbilder -------------------------------------------------------------------------------


def pfote(ort, g, m):
    x, y, z = ort
    kugel((x, y - 0.03 * g, z), (0.11 * g, 0.09 * g, 0.012), m, linie=0)
    for i, w in enumerate((-62, -21, 21, 62)):
        w = math.radians(w)
        kugel((x + 0.17 * g * math.sin(w), y - 0.02 * g + 0.18 * g * math.cos(w), z), (0.046 * g, 0.058 * g, 0.012), m, linie=0)


def bauplatz():
    """Freier Bauplatz: festgetretene Erde mit Pfote, ein Kranz aus Feldsteinen."""
    zylinder((0, 0, -0.03), 0.38, 0.035, stoff("#8f7354", muster=("flecken", "#9f8262", 5, 0.52)), linie=0.012)
    zylinder((0, 0, 0.004), 0.29, 0.006, stoff("#a98c68", muster=("flecken", "#b59a76", 6, 0.55)), linie=0)
    pfote((0, -0.02, 0.012), 0.92, stoff("#6f543c", matt=True))
    z = random.Random(2)
    n = 15
    for i in range(n):
        w = TAU * i / n + z.uniform(-0.05, 0.05)
        stein((0.385 * math.cos(w), 0.385 * math.sin(w), -0.01), (z.uniform(0.13, 0.165), z.uniform(0.11, 0.14), z.uniform(0.09, 0.13)), stoff(z.choice(("#a8a49c", "#96938e", "#b8b2a6")), licht=0.15), i, dreh=(0, 0, math.degrees(w) + 90), kantig=0.35, linie=0.014)


def falle():
    """Riesige Schlagfalle. Köder ist eine Steckdose: Maschinen können da nicht vorbei."""
    kiste((0, 0, 0.03), (0.46, 0.34, 0.05), stoff("#b88f5c", muster=("streifen", "#a57c4a", 12, 1, 0.3)), rund=0.015)
    m = stoff("#aab2ba", licht=0.4)
    rohr([(0.0, -0.15, 0.075), (0.0, 0.15, 0.075)], 0.026, stoff("#7a828c"), linie=0.01, je=1)
    rohr([(0.0, -0.13, 0.08), (0.18, -0.13, 0.13), (0.2, -0.1, 0.135), (0.2, 0.1, 0.135), (0.18, 0.13, 0.13), (0.0, 0.13, 0.08)], 0.016, m, linie=0.011, je=1, n=8)
    with gruppe((-0.13, 0, 0.06)):
        kiste((0, 0, 0.02), (0.15, 0.17, 0.035), stoff("#efe9dc"), rund=0.02, linie=0.011)
        zylinder((0, 0, 0.034), 0.056, 0.008, stoff("#d5cdbd"), linie=0.006)
        for y in (-0.022, 0.022):
            zylinder((0, y, 0.04), 0.011, 0.005, stoff("#2a2422", matt=True), linie=0)
    rohr([(-0.03, 0.09, 0.075), (0.19, 0.03, 0.135)], 0.009, m, linie=0.007, je=1, n=6)


def kuscheldecke():
    """Ausgebreitete Kuscheldecke, Umkreis 80 Weltpixel, mit Falten und Fransen."""
    def fn(u, v, auf=0.0, r0=0.0, r1=0.8):
        w, r = TAU * u, r0 + (r1 - r0) * v
        eck = 1 + 0.05 * math.cos(4 * w) + 0.018 * math.sin(7 * w + 1)
        falte = 0.05 * math.sin(5 * w + 3 * r) * (r / 0.8) ** 1.5 + 0.022 * math.sin(11 * w) * (r / 0.8) ** 3
        return (r * eck * math.cos(w), r * eck * math.sin(w), 0.07 + falte + auf)

    for i in range(56):
        w = i / 56
        a, b = fn(w, 0.98), fn(w, 1.06)
        rohr([a, (b[0], b[1], 0.02)], 0.016, stoff("#e6eef4"), linie=0.008, je=1, n=6)
    # Kontur an einer Lage darunter: Die Naht des Rundtuchs bekäme sonst auch eine
    tuch(lambda u, v: fn(u, v, -0.045), stoff("#7fb0d8", schatten=0.72), 0.03, nu=120, nv=20, linie=0.016)
    tuch(fn, stoff("#7fb0d8", schatten=0.72), 0.03, nu=120, nv=20, linie=0)
    for r0, r1, c in ((0.6, 0.69, "#dfeaf2"), (0.52, 0.55, "#dfeaf2")):
        tuch(lambda u, v, r0=r0, r1=r1: fn(u, v, 0.02, r0, r1), stoff(c, schatten=0.74), 0.004, nu=120, nv=3, linie=0)
    pfote((0, -0.03, 0.105), 1.9, stoff("#dfeaf2", schatten=0.76))
