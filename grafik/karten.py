"""Die zehn Kartenbilder aus src/karten/geometrie/*.json, dazu Bauplatz, Falle, Decke und Lampenschein.

grafik/blender.sh grafik/karten.py [1 ... 10 sprites bewegung blatt] [--grob] [--linien]
  --grob    halbe Auflösung, nur ins Arbeitsverzeichnis (Probe)
  --linien  legt Wege, Plätze und Lampen der Simulation als Linien über die Probe
Ohne Blender, nur Boden neu malen und zusammensetzen (Bilder vom letzten Lauf im Arbeitsverzeichnis):
  uv run --no-project --python 3.13 --with bpy==5.2.5 --with pillow python grafik/karten.py 1 --malen

Ablauf je Karte: Der Boden wird gemalt (malen.py), die Kulissen (kulisse.py) werden in Blender zweimal gerendert:
einmal nur Farbe, einmal weiss mit Dämmerung, Schatten und Lampenlicht. Farbe mal Licht ergibt das Bild. Was Figuren
verdecken darf, liegt in der Sammlung `vorn` und wird für sich gerendert.
"""
import json
import math
import random
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
import malen  # noqa: E402
from malen import B, H, Bild, X, Y, f, kreis, linie_abstand, rauschen, stufe, wasser, weg  # noqa: E402

WURZEL = Path(__file__).resolve().parent.parent
ARBEIT = WURZEL / "node_modules" / ".cache" / "grafik" / "karten"
HOCH_PX = 81.9  # eine Einheit Höhe einer Kulisse in Weltpixeln auf dem Bild
TIEF_PX = 57.4  # eine Einheit Tiefe (y) einer Kulisse
ZUSATZ = {}  # Bühnen ohne Geometriedatei, etwa die Talkarte aus geschichte.py


# --- Karte als Bühne ----------------------------------------------------------------------------


class Karte:
    def __init__(self, nr):
        self.nr = nr
        self.geo = ZUSATZ.get(nr) or json.loads((WURZEL / f"src/karten/geometrie/karte{nr:02d}.json").read_text())
        self.wege = [[(p["x"], p["y"]) for p in w["punkte"]] for w in self.geo["wege"] if not w.get("luft")]
        self.luft = [[(p["x"], p["y"]) for p in w["punkte"]] for w in self.geo["wege"] if w.get("luft")]
        self.plaetze = [(p["x"], p["y"]) for p in self.geo["plaetze"]]
        self.korb = (self.geo["korb"]["x"], self.geo["korb"]["y"])
        self.ziel = self.wege[0][-1]
        self.laternen = [(p["x"], p["y"]) for p in self.geo["laternen"]]
        self.lampen, self.stuecke, self.lichter = [], [], []
        self.zufall = random.Random(nr * 101)
        self.d, self.s = np.full((H, B), 1e9, np.float32), np.zeros((H, B), np.float32)
        self.je_weg = []
        for w in self.wege:
            d, s = linie_abstand(w)
            self.je_weg.append((d, s))
            naeher = d < self.d
            self.d, self.s = np.where(naeher, d, self.d), np.where(naeher, s, self.s)
        self.dziel = kreis(*self.ziel)
        self.sperre = self.d[::2, ::2] < 36
        for x, y in self.plaetze:
            self.sperren(x, y, 47)
        self.sperren(*self.korb, 52)
        self.sperren(*self.ziel, 66)
        self._summe = None

    def sperren(self, x, y, r):
        self.sperre |= kreis(x, y)[::2, ::2] < r
        self._summe = None

    def zone(self, art):
        """Maske und Strecke innerhalb der Zone, dazu Abstand zum Weg."""
        for z in self.geo["zonen"]:
            if z["art"] == art:
                d, s = self.je_weg[z["weg"]]
                yield d, s, z["von"], z["bis"]

    def punkt(self, wegnr, strecke):
        """Punkt auf dem Weg nach entzerrter Strecke."""
        w = self.wege[wegnr]
        for (x0, y0), (x1, y1) in zip(w, w[1:]):
            l = math.hypot(x1 - x0, (y1 - y0) / 0.8)
            if strecke <= l and l:
                return x0 + (x1 - x0) * strecke / l, y0 + (y1 - y0) * strecke / l
            strecke -= l
        return w[-1]

    # Alles Aufgestellte wird zuerst nur notiert, gebaut wird in `buehne`.
    def setze(self, name, x, y, g=1.0, dreh=0.0, vorn=False, hoehe=0.0):
        self.stuecke.append((name, x, y, g, dreh, vorn, hoehe))

    def frei(self, name, x, y, g):
        """Würde die Kulisse Weg, Platz, Ziel oder Körbchen verdecken?"""
        if self._summe is None:
            self._summe = np.pad(np.cumsum(np.cumsum(self.sperre, 0), 1), ((1, 0), (1, 0)))
        halb, hoch = self.masse(name)
        r, h = halb * 100 * abs(g) * 0.92, hoch * HOCH_PX * abs(g)
        x0, x1 = (int(np.clip(v, 0, 1200)) for v in (x - r, x + r))
        y0, y1 = (int(np.clip(v, 0, 540)) for v in (y - h, y + r * 0.5))
        q = self._summe
        return q[y1, x1] - q[y0, x1] - q[y1, x0] + q[y0, x0] == 0

    def masse(self, name):
        import kulisse

        return kulisse.vorlage(name, KULISSEN[name])[1:]

    def streue(self, namen, n, flaeche, g=(0.8, 1.2), abstand=18, start=0, dreh=None, versuche=30, sperren=0.0):
        """Verteilt bis zu n Kulissen zufällig. flaeche(x, y) -> Wahrscheinlichkeit. Hält Wege und Plätze frei."""
        r = random.Random(self.nr * 1000 + start)
        gesetzt = []
        for _ in range(n * versuche):
            if len(gesetzt) >= n:
                break
            x, y = r.uniform(-20, 1220), r.uniform(-10, 575)
            if r.random() > flaeche(x, y) or any((x - a) ** 2 + ((y - b) / 0.8) ** 2 < abstand**2 for a, b in gesetzt):
                continue
            name, q = r.choice(namen), r.uniform(*g)
            if not self.frei(name, x, y, q):
                continue
            gesetzt.append((x, y))
            self.setze(name, x, y, q * (1 if r.random() < 0.5 else -1), r.uniform(-18, 18) if dreh is None else r.uniform(*dreh))
        if sperren:
            for x, y in gesetzt:
                self.sperren(x, y, sperren)
        return gesetzt

    def licht(self, x, y, hoehe=0.6, kraft=1.0, farbe=(1.0, 0.62, 0.28), radius=0.12):
        """Warmes Punktlicht. hoehe in Einheiten über dem Boden."""
        self.lichter.append((x, y, hoehe, kraft, farbe, radius))

    def saum(self, namen, von=0.0, bis=1e9, schritt=26, seite=0, start=0, g=(0.7, 1.1), abstand=(36, 42), chance=0.8):
        """Kleine Büschel entlang der Wegränder, unten am Rand so tief, dass sie den Weg nicht verdecken."""
        r = random.Random(self.nr * 77 + start)
        for nr, w in enumerate(self.wege):
            t = max(0, von)
            laenge = sum(math.hypot(b[0] - a[0], (b[1] - a[1]) / 0.8) for a, b in zip(w, w[1:]))
            while t < min(bis, laenge - 40):
                x, y = self.punkt(nr, t)
                x2, y2 = self.punkt(nr, t + 4)
                dx, dy = x2 - x, (y2 - y) / 0.8
                l = math.hypot(dx, dy) or 1
                for sg in (-1, 1):
                    if (seite and sg != seite) or r.random() > chance:
                        continue
                    name, q = r.choice(namen), r.uniform(*g)
                    # Neben senkrechten Stücken zählt die halbe Breite, sonst ragt das Büschel in den Weg
                    a = r.uniform(*abstand) + self.masse(name)[0] * 80 * q * abs(dy) / l
                    px, py = x - sg * a * dy / l, y + sg * a * dx / l * 0.8
                    hoch = self.masse(name)[1] * HOCH_PX * q
                    px += r.uniform(-6, 6)
                    if 0 <= px < 1200 and 0 <= py < 540:
                        # Unterhalb des Wegs so weit wegrücken, dass die Spitzen höchstens den Rand berühren
                        oben = int(np.clip(py - hoch, 0, 539))
                        if self.d[2 * oben, int(2 * px)] < 30 and sg * dx > 0:
                            py += hoch * 0.8
                        if self.d[int(2 * min(py, 539)), int(2 * px)] > 33 and not any((px - u) ** 2 + ((q_ - v) / 0.8) ** 2 < 48**2 for u, v in self.plaetze for q_ in (py, py - hoch * 0.5, py - hoch)):
                            self.setze(name, px, py, q * r.choice((-1, 1)), r.uniform(-25, 25))
                t += schritt * r.uniform(0.6, 1.4)

    # Lampen am Ziel --------------------------------------------------------------------------
    def lichterkette(self, pfosten, je=(5, 5, 5, 5), hoehe=0.86, durchhang=0.2):
        """Lampen an einer Schnur. pfosten: Abstände vom Ziel in Weltpixeln, je: Birnen in jedem Feld."""
        zx, zy = self.ziel

        def bau():
            import kulisse as ku

            holz = ku.stoff("#6f5140", muster=("holz", "#573c2e", 10, 0, 0.3))
            p = [(x / 100, y / -TIEF_PX) for x, y in pfosten]
            for x, y in p:
                ku.zylinder((x, y, 0), 0.05, 0.05, ku.stoff("#77757a"), linie=0.01)
                ku.rohr([(x, y, 0), (x, y, hoehe + 0.08)], 0.026, holz, je=1, n=10, linie=0.012)
                ku.kugel((x, y, hoehe + 0.1), 0.036, ku.stoff("#8a6a4c"), linie=0.01, fein=0.5)
            for (x0, y0), (x1, y1), n in zip(p, p[1:], je):
                punkte = [(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, hoehe - 4 * durchhang * t * (1 - t)) for t in [k / 12 for k in range(13)]]
                ku.rohr(punkte, 0.008, ku.stoff("#2c2a2c", matt=True), je=1, n=6, linie=0.006)
                for k in range(n):
                    t = (k + 0.5) / n
                    with ku.gruppe((x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, hoehe - 4 * durchhang * t * (1 - t) - 0.075)):
                        ku.birne()

        KULISSEN[f"ziel{self.nr}"] = bau
        self.setze(f"ziel{self.nr}", zx, zy)
        for (x0, y0), (x1, y1), n in zip(pfosten, pfosten[1:], je):
            for k in range(n):
                t = (k + 0.5) / n
                z = hoehe - 4 * durchhang * t * (1 - t) - 0.075
                self.lampen.append((zx + x0 + (x1 - x0) * t, zy + y0 + (y1 - y0) * t - z * HOCH_PX))

    def ziellaternen(self, orte, name, g, hoehe):
        """Einzelne Laternen, orte als Abstände vom Ziel. hoehe: Mitte des Glases der Vorlage in Einheiten."""
        for x, y in orte:
            self.setze(name, self.ziel[0] + x, self.ziel[1] + y, g)
            self.lampen.append((self.ziel[0] + x, self.ziel[1] + y - hoehe * g * HOCH_PX))


KULISSEN = {}


def kulissen():
    """Die gemeinsamen Vorlagen. Ortsbezogene kommen in den Kartenfunktionen dazu."""
    import kulisse as ku

    KULISSEN.update({
        "gras1": lambda: ku.gras(0.2, "#4f8a3c", 1), "gras2": lambda: ku.gras(0.26, "#5f9a42", 2, 9), "gras3": lambda: ku.gras(0.15, "#6da24a", 3, 6),
        "stein1": lambda: ku.felsen(0.3, 0.2, "#8b8c90", 1), "stein2": lambda: ku.felsen(0.42, 0.28, "#7e838a", 4),
        "korb": ku.koerbchen, "napf": ku.napf, "ball": ku.ball, "fass": ku.fass, "regenfass": lambda: ku.fass(0.5, "#6f5a48", True),
        "kisten": ku.kistenstapel, "laterne_an": lambda: ku.laterne(an=True),
        "feuerschale": ku.feuerschale, "lagerfeuer": ku.lagerfeuer,
    })


# --- Orte ---------------------------------------------------------------------------------------

ERDE = dict(art="erde", grund="#b8956c", hell="#cdac80", dunkel="#a17f5a", rille="#8d6c4c", steine=("#c9b697", "#a89a86", "#8f8478", "#d6c6a6"), rand="#33241c")


def wiese(k, grund, dunkel, hell, start, halme):
    b = Bild(grund)
    b.flecken(start, 70, [dunkel, hell], [0.41, 0.57], 0.012)
    b.flecken(start + 1, 24, [dunkel, hell], [0.35, 0.65], 0.012, deckung=0.6)
    b.striche(start + 2, 26000, halme, np.ones((H, B), np.float32), (3, 7), 0.9, deckung=120)
    return b


def karte1(k):
    """Garten: Vor dem Haus."""
    import kulisse as ku

    KULISSEN.update({
        "haus": ku.wohnhaus, "schopf": ku.gartenhaus, "leine": ku.waescheleine, "karre": ku.schubkarre, "kanne": ku.giesskanne, "stuhl": ku.gartenstuhl,
        "vogelbad": ku.vogelbad, "vogelhaus": ku.vogelhaus, "hecke": lambda: ku.hecke(1.5, 0.55, "#3c6f40"),
        "baum1": lambda: ku.baum(1.9, "#4c8640", 1), "baum2": lambda: ku.baum(1.6, "#5c9040", 5, breit=1.15), "apfelbaum": lambda: ku.baum(1.7, "#558c3e", 8, frucht="#c8443a"),
        "busch1": lambda: ku.busch(0.8, 0.46, "#467f40", 1), "busch2": lambda: ku.busch(0.7, 0.42, "#4c8440", 2, "#d98aa8"), "busch3": lambda: ku.busch(0.9, 0.5, "#3f7644", 3, "#e6e0f0"),
        "blumen1": lambda: ku.blumen(start=1), "blumen2": lambda: ku.blumen(("#d0607c", "#e6c65a", "#c8a0d8"), 8, 0.24, 0.55, start=2), "blumen3": lambda: ku.blumen(("#e9e4f2",), 6, 0.2, 0.4, start=3),
        "zaun": lambda: ku.zaun(1.2, 0.5, "#a98a66"), "beet1": lambda: ku.beet(1.35, 0.6, "kopfsalat", 1), "beet2": lambda: ku.beet(1.35, 0.6, "tomaten", 2), "beet3": lambda: ku.beet(1.1, 0.6, "karotten", 3),
        "schilf": lambda: ku.schilf(0.6, 2, 8, 2), "kuebel": lambda: ku.busch(0.5, 0.4, "#467f40", 7, "#d0607c"),
    })
    zx, zy = k.ziel
    k.setze("haus", 925, 118, 0.66)
    k.licht(925, 196, 0.55, 60)
    k.setze("korb", *k.korb, 0.82)
    k.setze("napf", 1052, 262, 0.75)
    k.setze("ball", 968, 262, 0.8)
    k.lichterkette([(-92, -36), (-34, -46), (36, -50), (74, -8), (62, 40)], (5, 7, 4, 4), 0.66, 0.13)
    # Links: Schopf mit Beeten, unten Teich und Pflanzplatz
    k.setze("schopf", 112, 400, 0.92, 8)
    k.licht(150, 440, 0.45, 20)
    k.setze("regenfass", 178, 408, 0.9)
    k.setze("karre", 205, 452, 0.85, -14)
    k.setze("kanne", 268, 466, 0.85)
    for name, x, y in (("beet2", 640, 482), ("beet1", 640, 525), ("beet3", 772, 490), ("beet1", 778, 532)):
        k.setze(name, x, y, 0.86)
    k.setze("kanne", 712, 512, 0.75, 160)
    # Mitte: Wäscheleine, Vogelbad in der Schlaufe, Feuerschale mit Stühlen
    k.setze("leine", 700, 122, 0.72)
    k.setze("vogelbad", 632, 336, 0.7)
    k.setze("vogelhaus", 246, 128, 0.72)
    k.setze("feuerschale", 962, 440, 0.8)
    k.licht(962, 446, 0.75, 55, (1.0, 0.5, 0.18))
    k.setze("stuhl", 905, 452, 0.8, 60)
    k.setze("stuhl", 1016, 462, 0.8, -55)
    k.setze("laterne_an", 736, 268, 0.62)
    k.licht(736, 276, 0.7, 24)
    k.setze("laterne_an", 367, 340, 0.6)
    k.licht(372, 348, 0.7, 24)
    k.setze("laterne_an", 120, 152, 0.62)
    k.licht(120, 160, 0.7, 24)
    # Rahmen: Bäume, Hecken und Zaun
    for name, x, y, g in (("baum1", 60, 128, 1.0), ("apfelbaum", 182, 100, 0.86), ("baum2", 330, 92, 0.95), ("baum1", 470, 84, 0.88), ("apfelbaum", 590, 78, 0.78),
                          ("baum2", 1130, 128, 1.05), ("baum1", 1190, 220, 1.0), ("baum2", 1165, 430, 1.0), ("baum1", 40, 535, 0.95), ("baum2", 1090, 545, 0.95), ("baum1", 1205, 545, 1.0)):
        k.setze(name, x, y, g * k.zufall.choice((1, -1)), k.zufall.uniform(0, 360))
    for x in range(20, 800, 118):
        k.setze("zaun", x, 60, 0.98)
    k.setze("hecke", 1118, 308, 0.9, 90)
    k.setze("hecke", 1118, 380, 0.9, 90)
    for name, x, y, g in (("busch2", 792, 172, 0.75), ("busch3", 1052, 172, 0.8), ("busch1", 1085, 200, 0.9), ("busch2", 415, 232, 0.62), ("busch1", 35, 330, 0.9), ("busch2", 45, 268, 0.8),
                          ("busch3", 850, 500, 0.9), ("busch2", 505, 455, 0.75), ("busch1", 545, 476, 0.8), ("kuebel", 868, 186, 0.6), ("kuebel", 985, 186, 0.6)):
        k.setze(name, x, y, g)
    # Teich mit Schilf und Steinen
    for x, y, n, g in ((336, 474, "schilf", 0.75), (462, 482, "schilf", 0.75), (350, 510, "stein2", 0.8), (440, 512, "stein1", 0.9), (395, 516, "stein1", 1.1), (372, 462, "stein1", 0.8)):
        k.setze(n, x, y, g)
    k.sperren(396, 488, 62)
    k.saum(["gras1", "gras2", "gras3", "gras3", "gras3"], start=1, schritt=17)
    k.saum(["stein1", "blumen3"], start=2, schritt=88, g=(0.55, 0.8), abstand=(43, 47), chance=0.6)
    k.setze("baum2", 6, 335, 0.95, 40, vorn=True)
    k.streue(["blumen1", "blumen2", "blumen3"], 34, lambda x, y: 0.8, (0.6, 0.95), 42, 2)
    k.streue(["gras1", "gras2", "gras3"], 170, lambda x, y: 1.0, (0.55, 1.0), 17, 3)

    def boden():
        b = wiese(k, "#5d9440", "#4a8038", "#73a64a", 11, ("#4a8a34", "#83b452", "#3c7434", "#92bd5a"))
        streif = np.sin((X * 0.9 + Y * 1.35) / 21)
        b.mal(1.09, stufe(streif, -0.15, 0.15))
        # Blumenrabatte vor dem Haus und Gartenerde bei den Beeten
        for x, y, a, c in ((925, 180, 165, 24), (706, 508, 160, 46)):
            q = np.hypot((X - x) / a, (Y - y) / c) + (rauschen(31, 14, 2) - 0.5) * 0.3
            b.lege("#6b4d38", stufe(q, 1.0, 0.97))
            b.kiesel(32, 1500, ("#7f5f48", "#5a4030"), stufe(q, 0.95, 0.8), (0.8, 2))
        e = 56 - kreis(396, 488)
        wasser(b, e, X * 0.8, ("#2f6478", "#41809a", "#5f9fae", "#9fd0d6"), 6, 26, False, Y)
        d = np.minimum(k.d, k.dziel - 24)
        weg(b, d, k.s, dict(ERDE, bord=None), start=2)
        zielplatz(b, k)
        trittsteine(b, [(934, 268), (926, 232), (925, 196)], 4)
        return b

    return boden, dict(himmel=(0.155, 0.21, 0.44), sonne=(0.9, 0.74, 0.9), kraft=1.2, richtung=(-0.62, 0.3, 0.72), winkel=5, satt=1.1)


STEINPLATTEN = dict(art="pflaster", toene=("#a39c90", "#938d84", "#b0a898", "#8a8680"), stein=(17, 12), unruhe=0.3, rand="#2e2824", bord="#aaa294", bordlaenge=15, moos="#66803c")


def zielplatz(b, k, stil=None, r=52, start=8):
    """Gepflasterter Platz am Ziel, dort stehen die Lampen."""
    w = np.arctan2((Y - k.ziel[1]) / 0.8, X - k.ziel[0]) * r
    weg(b, k.dziel - r + 32, w, stil or STEINPLATTEN, start=start)


def trittsteine(b, punkte, start):
    """Flache Platten entlang eines Fusswegs."""
    r = random.Random(start)
    lage = Image.new("RGBA", (B, H))
    z = ImageDraw.Draw(lage)
    for (x0, y0), (x1, y1) in zip(punkte, punkte[1:]):
        n = max(1, round(math.hypot(x1 - x0, (y1 - y0) / 0.8) / 21))
        for i in range(n):
            x, y = 2 * (x0 + (x1 - x0) * i / n) + r.uniform(-5, 5), 2 * (y0 + (y1 - y0) * i / n) + r.uniform(-3, 3)
            p = [(r.uniform(0.85, 1.1) * 18 * math.cos(w), r.uniform(0.85, 1.1) * 12.5 * math.sin(w)) for w in [math.tau * q / 9 for q in range(9)]]
            z.polygon([(x + a * 1.12, y + c * 1.15 + 3) for a, c in p], fill=(40, 44, 38, 190))
            t = r.randint(-10, 12)
            z.polygon([(x + a, y + c) for a, c in p], fill=(158 + t, 154 + t, 146 + t, 255))
            z.polygon([(x + a * 0.8 - 1.5, y + c * 0.72 - 2) for a, c in p], fill=(178 + t, 174 + t, 164 + t, 255))
    b.ueber(lage)


def karte2(k):
    """Garten: Obstwiese im Abendrot."""
    import kulisse as ku

    KULISSEN.update({
        "apfel1": lambda: ku.baum(1.7, "#5f8c38", 11, frucht="#c8402f", breit=1.1), "apfel2": lambda: ku.baum(1.55, "#74923a", 14, frucht="#d87a30", breit=1.15), "apfel3": lambda: ku.baum(1.6, "#86923c", 17, frucht="#c8402f"),
        "leiter": ku.leiter, "ballen": ku.heuballen, "heu": lambda: ku.heuballen(False), "bienen": ku.bienenstoecke, "karren": ku.handkarren, "scheune": ku.scheune,
        "korb_rot": lambda: ku.korb_mit("#c8402f", 1), "korb_gelb": lambda: ku.korb_mit("#d9a53c", 2), "weide": lambda: ku.zaun(1.5, 0.5, "#8f7150", 2, False),
        "wblume1": lambda: ku.blumen(("#d9553c", "#e6e0d0"), 7, 0.24, 0.5, "#8a9a44", 4), "wblume2": lambda: ku.blumen(("#7f86c8", "#e8c44c"), 8, 0.27, 0.55, "#7f9440", 5),
        "hgras1": lambda: ku.gras(0.34, "#a8a04a", 6, 11), "hgras2": lambda: ku.gras(0.28, "#8f9c44", 7, 9), "hgras3": lambda: ku.gras(0.2, "#7f9a42", 8, 7),
        "busch1": lambda: ku.busch(0.8, 0.46, "#5a7f3a", 1), "busch2": lambda: ku.busch(0.7, 0.42, "#6a8438", 2, "#c84a3a"), "stumpf": ku.wurzelstock,
    })
    k.setze("korb", *k.korb, 0.82)
    k.setze("napf", 1052, 360, 0.75)
    k.lichterkette([(-68, -20), (-60, 54), (6, 78), (72, 56), (110, 38)], (5, 6, 6, 3), 0.56, 0.08)
    k.setze("scheune", 935, 508, 0.9)
    k.licht(935, 530, 0.5, 55)
    k.setze("heu", 1012, 520, 0.8)
    k.setze("karren", 205, 186, 0.72, 6)
    k.setze("bienen", 82, 178, 0.85)
    for x, y, g in ((1108, 430, 0.9), (1062, 470, 0.8), (708, 482, 0.85)):
        k.setze("ballen", x, y, g, 12)
    k.setze("laterne_an", 520, 210, 0.62)
    k.licht(520, 214, 0.7, 26)
    k.setze("laterne_an", 292, 206, 0.62)
    k.licht(292, 210, 0.7, 26)
    k.setze("laterne_an", 868, 330, 0.62)
    k.licht(868, 336, 0.7, 26)
    for n, x, y, g in (("korb_rot", 625, 206, 0.8), ("korb_gelb", 655, 200, 0.75), ("korb_rot", 318, 470, 0.8), ("korb_gelb", 868, 212, 0.75), ("korb_rot", 452, 468, 0.7), ("stumpf", 700, 205, 0.75)):
        k.setze(n, x, y, g)
    # Baumreihen
    for i, (x, y, g) in enumerate(((60, 92, 1.0), (185, 82, 0.92), (310, 86, 0.95), (430, 76, 0.85), (560, 74, 0.82), (690, 74, 0.82), (820, 74, 0.85), (960, 78, 0.9), (1090, 100, 0.98), (1185, 170, 1.0),
                                  (30, 420, 1.0), (118, 480, 1.0), (246, 488, 0.95), (386, 512, 0.95), (60, 560, 1.0), (185, 575, 1.0), (488, 578, 0.75), (650, 565, 0.75), (1150, 310, 1.0), (1185, 440, 1.0), (1125, 565, 1.0))):
        k.setze(("apfel1", "apfel2", "apfel3")[i % 3], x, y, g * (1, -1)[i % 2], i * 67)
    k.setze("leiter", 262, 500, 0.95, -8)
    k.setze("leiter", 1100, 340, 0.9, 10)
    for x in range(60, 1200, 150):
        k.setze("weide", x, 34, 0.98)
    k.sperren(935, 480, 70)
    k.saum(["hgras1", "hgras2", "hgras3", "hgras3"], start=1, schritt=15, g=(0.5, 0.95))
    k.saum(["stein1", "wblume1"], start=2, schritt=95, g=(0.55, 0.8), abstand=(44, 48), chance=0.6)
    k.streue(["busch1", "busch2"], 9, lambda x, y: 0.7, (0.6, 0.85), 110, 5)
    k.streue(["wblume1", "wblume2"], 42, lambda x, y: 0.8, (0.6, 0.95), 38, 2)
    k.streue(["hgras1", "hgras2", "hgras3"], 260, lambda x, y: 1.0, (0.6, 1.05), 15, 3)

    def boden():
        b = wiese(k, "#8a9a44", "#6f8a3c", "#a8a650", 21, ("#7a8a34", "#b8b45a", "#5f7a34", "#c8b860"))
        # Gemähte Bahnen und Fallobst
        streif = np.sin((X * 0.25 - Y * 1.3) / 13 + 2 * rauschen(28, 120))
        b.mal(1.07, stufe(streif, -0.1, 0.1))
        b.lege("#8a6a44", stufe(np.hypot((X - 935) / 95, (Y - 530) / 30), 1.05, 0.9) * 0.8)
        b.kiesel(33, 260, ("#c8402f", "#d9a53c"), (k.d > 44).astype(np.float32) * stufe(rauschen(34, 60), 0.52, 0.6), (2.0, 2.8), "#3a2418")
        weg(b, k.d, k.s, dict(ERDE, grund="#ab8558", hell="#c29c6a", dunkel="#94704a", rille="#7a5a3c"), start=12)
        zielplatz(b, k, dict(ERDE, grund="#bfa06c", hell="#d2b47c", dunkel="#a98a58", rille="#a98a58"))
        trittsteine(b, [(966, 292), (996, 322)], 6)
        return b

    return boden, dict(himmel=(0.21, 0.19, 0.38), sonne=(1.0, 0.62, 0.4), kraft=1.75, richtung=(-0.8, 0.2, 0.5), winkel=4, satt=1.08)


def unterholz(k, farn=("farn1", "farn2"), start=5):
    """Farn über dem Weg in den Unterholz-Zonen: hinten im Grund, vorne in `vorn`, dort verschwinden die Füsse."""
    r = random.Random(k.nr * 31 + start)
    for z in k.geo["zonen"]:
        if z["art"] != "unterholz":
            continue
        t = z["von"] + 4
        while t < z["bis"] - 2:
            x, y = k.punkt(z["weg"], t)
            for dy, vorn, g in ((-27, False, 0.62), (30, True, 0.62)):
                k.setze(r.choice(farn), x + r.uniform(-5, 5), y + dy + r.uniform(-3, 3), g * r.uniform(0.85, 1.15), r.uniform(0, 360), vorn)
            if r.random() < 0.75:
                k.setze(r.choice(farn), x + r.uniform(-5, 5), y + r.uniform(-14, 12), 0.36 * r.uniform(0.85, 1.2), r.uniform(0, 360))
            t += 15


def unterholz_boden(b, k, farbe="#4f6f34", dunkel="#36552c"):
    for d, s, von, bis in k.zone("unterholz"):
        n = rauschen(71, 13)
        m = stufe(s + (n - 0.5) * 34, von - 4, von + 4) * stufe(s + (n - 0.5) * 34, bis + 4, bis - 4) * stufe(d, 33, 31)
        b.lege(farbe, m * stufe(n, 0.34, 0.4), 0.88)
        b.lege(dunkel, m * stufe(rauschen(72, 9), 0.55, 0.6), 0.8)
        b.striche(73, 30000, ("#7f9c44", "#3c6430", "#5f8438"), m, (4, 8), 1.1, deckung=190)


def waldboden(k, start, grund="#4f6a3a", dunkel="#3c5a36", hell="#6b7a3e", laub=("#a8703a", "#8a5a34", "#c08a44", "#74562f"), menge=9000):
    b = Bild(grund)
    b.flecken(start, 60, [dunkel, hell], [0.42, 0.58], 0.014)
    b.flecken(start + 1, 22, ["#5a4a32", hell], [0.36, 0.66], 0.014, deckung=0.7)
    b.striche(start + 2, 16000, ("#3f6a34", "#74904a", "#33552f", "#8a9a50"), np.ones((H, B), np.float32), (3, 7), 0.9, deckung=120)
    b.laub(start + 3, menge, laub, stufe(rauschen(start + 4, 50), 0.42, 0.66) * (k.d > 34))
    return b


WALDERDE = dict(ERDE, grund="#97795a", hell="#ad8f6c", dunkel="#7f6248", rille="#6a4e3a", steine=("#a8a294", "#8a867c", "#b0703a", "#c08a44"), rand="#241c18")


def wald_kulissen():
    import kulisse as ku

    KULISSEN.update({
        "tanne1": lambda: ku.tanne(2.1, "#2f6650", 1), "tanne2": lambda: ku.tanne(1.8, "#38704e", 2), "tanne3": lambda: ku.tanne(2.3, "#285a50", 3, etagen=7),
        "buche1": lambda: ku.baum(1.8, "#6f7f34", 21, "#5a4438"), "buche2": lambda: ku.baum(1.7, "#b06a2e", 24, "#5a4438", hell="#e0a040"), "buche3": lambda: ku.baum(1.9, "#8f7a30", 27, "#54423a", hell="#d0a848"),
        "farn1": lambda: ku.farn(0.5, "#5f8f3c", 1), "farn2": lambda: ku.farn(0.42, "#749a42", 2, 8), "pilze1": lambda: ku.pilze(), "pilze2": lambda: ku.pilze("#a87a44", 3),
        "stamm": lambda: ku.stamm_liegend(1.5, 0.15), "stumpf": ku.wurzelstock, "moos1": lambda: ku.moosfels(0.9, 0.7, 2), "moos2": lambda: ku.moosfels(0.6, 0.42, 5), "moos3": lambda: ku.moosfels(1.2, 1.0, 8),
        "wgras1": lambda: ku.gras(0.24, "#5f8440", 11), "wgras2": lambda: ku.gras(0.18, "#7a8f44", 12, 6), "busch1": lambda: ku.busch(0.8, 0.46, "#3f6a3c", 1), "busch2": lambda: ku.busch(0.7, 0.42, "#5f7434", 2, "#7a3a52"),
        "bank1": lambda: ku.wurzelbank(1.5, 0.5, 1), "bank2": lambda: ku.wurzelbank(1.2, 0.4, 2), "bank3": lambda: ku.wurzelbank(1.7, 0.55, 3), "stoss": ku.holzstoss,
        "ziellicht": ku.ziellampe, "haken": lambda: ku.laterne(0.95, True, stil_="haken"),
    })


def bogen(n, r, von, bis):
    """n Orte auf einem Kreisbogen um das Ziel, Winkel in Grad (0 rechts, 90 unten)."""
    return [(r * math.cos(w), 0.8 * r * math.sin(w)) for w in [math.radians(von + (bis - von) * i / (n - 1)) for i in range(n)]]


def karte3(k):
    """Wald: Hohlweg zwischen Erdwänden, dichter Nadelwald, Nebel."""
    wald_kulissen()
    k.setze("korb", *k.korb, 0.82)
    k.setze("napf", 942, 412, 0.75)
    k.ziellaternen(bogen(20, 60, -150, 150), "ziellicht", 0.9, 0.42)
    # Erdwände über den Wegen: oben durchgehend, sonst wo Platz ist
    r = random.Random(3)
    for t in range(40, 780, 58):
        x, y = k.punkt(0, t)
        k.setze(f"bank{1 + t // 58 % 3}", x, y - 27, r.uniform(0.62, 0.75) * r.choice((1, -1)))
    for x, y, n, g in ((448, 241, "bank2", 0.4), (505, 242, "bank1", 0.4), (640, 250, "bank2", 0.42), (570, 377, "bank2", 0.4), (672, 377, "bank1", 0.4)):
        k.setze(n, x, y, g)
    for n, x, y, g, d in (("stamm", 165, 420, 0.95, 12), ("moos1", 330, 215, 0.5, 0), ("moos1", 1012, 300, 0.75, 0), ("moos3", 1030, 200, 0.8, 20), ("stoss", 1010, 480, 0.85, 0), ("moos2", 640, 212, 0.42, 0),
                          ("stumpf", 570, 334, 0.62, 0), ("stumpf", 292, 410, 0.8, 30), ("stamm", 600, 488, 0.8, -7), ("pilze1", 655, 482, 0.8, 0), ("pilze2", 120, 420, 0.9, 0), ("pilze1", 322, 416, 0.8, 0), ("pilze2", 838, 455, 0.8, 0), ("moos2", 90, 300, 0.8, 0)):
        k.setze(n, x, y, g, d)
    for x, y in ((135, 268), (372, 226), (860, 330), (455, 506)):
        k.setze("haken", x, y, 0.72)
        k.licht(x, y + 6, 0.8, 26)
    baeume = ("tanne1", "tanne2", "tanne3", "tanne1", "buche3", "tanne2")
    for i in range(17):
        k.setze(baeume[i % 6], -10 + i * 76 + r.uniform(-14, 14), 62 + r.uniform(-20, 14) - (18 if i % 2 else 0), r.uniform(0.85, 1.05), r.uniform(0, 360))
    for i in range(16):
        k.setze(baeume[(i + 2) % 6], 10 + i * 78 + r.uniform(-14, 14), 548 + r.uniform(-14, 22), r.uniform(0.54, 0.66) if 380 < i * 78 < 830 else r.uniform(0.9, 1.1), r.uniform(0, 360))
    for n, x, y, g in (("tanne3", 30, 348, 0.9), ("buche2", 85, 390, 0.9), ("tanne1", 45, 470, 1.0), ("tanne2", 215, 490, 0.9), ("tanne3", 1080, 150, 1.0), ("tanne1", 1140, 240, 1.0), ("buche2", 1090, 340, 0.95), ("tanne2", 1170, 370, 1.05), ("tanne3", 1100, 460, 1.0), ("tanne1", 980, 110, 0.85)):
        k.setze(n, x, y, g, r.uniform(0, 360))
    k.setze("tanne2", 24, 250, 0.9, 0, vorn=True)
    unterholz(k)
    k.sperre |= np.any([(s[::2, ::2] > v - 10) & (s[::2, ::2] < e + 10) & (d[::2, ::2] < 50) for d, s, v, e in k.zone("unterholz")], axis=0)
    k.saum(["wgras1", "wgras2", "wgras2"], start=1, schritt=20, g=(0.6, 0.95))
    k.saum(["stein1", "pilze2"], start=2, schritt=90, g=(0.5, 0.75), abstand=(43, 47), chance=0.6)
    k.streue(["farn1", "farn2"], 60, lambda x, y: 0.9, (0.55, 0.95), 36, 2, (0, 360))
    k.streue(["busch1", "busch2", "moos2"], 12, lambda x, y: 0.7, (0.6, 0.9), 90, 5)
    k.streue(["pilze1", "pilze2"], 12, lambda x, y: 0.7, (0.5, 0.75), 80, 6)
    k.streue(["wgras1", "wgras2"], 130, lambda x, y: 1.0, (0.6, 1.0), 17, 3)

    def boden():
        b = waldboden(k, 31)
        weg(b, k.d, k.s, WALDERDE, start=22)
        zielplatz(b, k)
        unterholz_boden(b, k)
        return b

    return boden, dict(himmel=(0.13, 0.215, 0.36), sonne=(0.78, 0.94, 0.94), kraft=1.5, richtung=(-0.45, 0.35, 0.8), winkel=7, satt=1.08, kontrast=1.12, danach=lambda k, a: nebel(k, a, "#7f9fa8", 0.32, 3))


def nebel(k, a, farbe, dichte, start):
    """Bodennebel in Schwaden, auf Wegen und Plätzen dünner."""
    n = rauschen(start, 130, 4, 2.6)
    m = stufe(n, 0.5, 0.78) * dichte
    m = m * (0.35 + 0.65 * stufe(k.d, 30, 90))
    for x, y in k.plaetze:
        m = m * (0.4 + 0.6 * stufe(kreis(x, y), 40, 90))
    return a * (1 - m[..., None]) + f(farbe) * m[..., None]


def karte4(k):
    """Wald: Lichtung im Mondlicht, mit Steinkreis und Lagerfeuer."""
    import kulisse as ku

    wald_kulissen()
    KULISSEN.update({
        "zelt": ku.zelt, "hochsitz": ku.hochsitz, "menhir1": lambda: ku.menhir(0.85, 1), "menhir2": lambda: ku.menhir(0.7, 4), "menhir3": lambda: ku.menhir(0.95, 7),
        "mblume": lambda: ku.blumen(("#c8d0f0", "#a8a0dc"), 7, 0.24, 0.5, "#5a8a50", 8), "mgras1": lambda: ku.gras(0.3, "#6a9458", 13, 9), "mgras2": lambda: ku.gras(0.22, "#7fa05c", 14, 7),
    })
    k.setze("korb", *k.korb, 0.82)
    k.setze("napf", 1058, 384, 0.75)
    # Steinkreis um das Ziel, dazwischen die Lampen
    for n, x, y, g in (("menhir1", 965, 212, 0.7), ("menhir3", 1022, 208, 0.75), ("menhir2", 1068, 240, 0.75), ("menhir1", 1082, 292, 0.75)):
        k.setze(n, x, y, g)
    k.ziellaternen(bogen(20, 60, -152, 138), "ziellicht", 0.9, 0.42)
    k.setze("lagerfeuer", 692, 240, 0.62)
    k.licht(692, 246, 0.7, 60, (1.0, 0.5, 0.18))
    k.setze("stamm", 700, 275, 0.45, 4)
    k.setze("zelt", 118, 468, 0.95, 10)
    k.licht(116, 492, 0.4, 24)
    k.setze("hochsitz", 92, 168, 0.82)
    k.setze("stoss", 292, 480, 0.85)
    for n, x, y, g, d in (("stumpf", 535, 256, 0.62, 0), ("stumpf", 262, 178, 0.6, 40), ("moos1", 806, 142, 0.6, 0), ("moos3", 1050, 460, 0.8, 0), ("stamm", 460, 478, 0.9, -8), ("moos2", 405, 212, 0.5, 0), ("moos2", 550, 215, 0.42, 0),
                          ("pilze1", 520, 482, 0.8, 0), ("pilze2", 700, 470, 0.8, 0), ("pilze1", 1000, 440, 0.8, 0), ("stumpf", 845, 480, 0.85, 0)):
        k.setze(n, x, y, g, d)
    for x, y in ((130, 232), (832, 192), (132, 392)):
        k.setze("haken", x, y, 0.72)
        k.licht(x, y + 6, 0.8, 26)
    r = random.Random(4)
    baeume = ("buche1", "tanne2", "buche3", "tanne1", "buche2", "tanne3")
    for i in range(16):
        k.setze(baeume[i % 6], -8 + i * 82 + r.uniform(-14, 14), 62 + r.uniform(-16, 12), r.uniform(0.82, 1.0), r.uniform(0, 360))
    for i in range(15):
        x = 5 + i * 86 + r.uniform(-14, 14)
        k.setze(baeume[(i + 3) % 6], x, 556 + r.uniform(-8, 18), r.uniform(0.68, 0.8) if 300 < x < 820 else r.uniform(0.9, 1.08), r.uniform(0, 360))
    for n, x, y, g in (("tanne1", 6, 232, 1.0), ("tanne3", 1120, 180, 1.0), ("buche1", 1170, 280, 1.0), ("tanne2", 1130, 400, 0.95), ("tanne1", 1180, 480, 1.0), ("buche3", 1000, 128, 0.85), ("tanne2", 28, 500, 0.9)):
        k.setze(n, x, y, g, r.uniform(0, 360))
    k.setze("buche1", 4, 378, 0.9, 0, vorn=True)
    unterholz(k)
    k.sperre |= np.any([(s[::2, ::2] > v - 10) & (s[::2, ::2] < e + 10) & (d[::2, ::2] < 50) for d, s, v, e in k.zone("unterholz")], axis=0)
    k.sperren(692, 240, 40)
    k.saum(["mgras1", "mgras2", "mgras2"], start=1, schritt=18, g=(0.55, 0.9))
    k.streue(["mblume"], 26, lambda x, y: 0.9 if 220 < x < 880 and 150 < y < 480 else 0.25, (0.6, 0.9), 44, 2)
    k.streue(["farn1", "farn2"], 34, lambda x, y: 0.05 if 220 < x < 880 and 150 < y < 440 else 0.9, (0.6, 0.95), 36, 4, (0, 360))
    k.streue(["busch1", "busch2"], 10, lambda x, y: 0.1 if 220 < x < 880 and 150 < y < 440 else 0.9, (0.6, 0.9), 90, 5)
    k.streue(["mgras1", "mgras2"], 210, lambda x, y: 1.0, (0.55, 1.0), 16, 3)

    def boden():
        b = waldboden(k, 41, "#4f7a48", "#406a42", "#6a8a4c", menge=4000)
        # Die Lichtung selbst: helle Wiese
        q = np.hypot((X - 560) / 420, (Y - 268) / 205) + (rauschen(48, 60) - 0.5) * 0.5
        hell = wiese(k, "#74a058", "#5f8f50", "#8ab062", 44, ("#5f9048", "#9cc070", "#4c7f44", "#a8c87c"))
        m = stufe(q, 1.0, 0.94)[..., None]
        b.a = b.a * (1 - m) + hell.a * m
        weg(b, k.d, k.s, dict(WALDERDE, grund="#a68a68", hell="#bca07c", dunkel="#8c7052"), start=24)
        zielplatz(b, k)
        unterholz_boden(b, k, "#527a40", "#3a6038")
        return b

    return boden, dict(himmel=(0.13, 0.19, 0.45), sonne=(0.62, 0.8, 1.1), kraft=1.45, richtung=(-0.4, 0.45, 0.8), winkel=3, satt=1.05, danach=lambda k, a: nebel(k, a, "#8fa8cc", 0.16, 5))


# --- Bach ---


def bach5():
    """Mittellinie und halbe Breite des Bachs auf Karte 5: schmal zwischen den Plätzen, breit an den Furten."""
    linie = [(548, -30), (530, 60), (525, 130), (508, 200), (503, 235), (497, 303), (490, 390), (476, 450), (455, 580)]
    return linie, 21 + 29 * np.exp(-(((Y - 235) / 30) ** 2)) + 29 * np.exp(-(((Y - 390) / 30) ** 2)) + 40 * stufe(Y, 425, 510)


def bach6():
    linie = [(1240, 224), (960, 222), (850, 220), (770, 214), (680, 206), (600, 200), (515, 212), (430, 216), (320, 217), (200, 216), (90, 230), (-40, 236)]
    return linie, 54 + 34 * np.exp(-(((X - 598) / 46) ** 2)) * (Y < 205)


def bach_kulissen():
    import kulisse as ku

    KULISSEN.update({
        "weide1": lambda: ku.weide(2.0, "#7f9f4c", 1), "weide2": lambda: ku.weide(1.8, "#8fa850", 5), "erle": lambda: ku.baum(1.7, "#4f8a50", 31), "birke": lambda: ku.baum(1.75, "#86a04a", 34, "#c8c4b8", 0.9),
        "schilf1": lambda: ku.schilf(0.75, 1), "schilf2": lambda: ku.schilf(0.6, 4, 8, 2), "boot": ku.boot, "steg": ku.steg, "rosen": ku.seerosen, "ente": ku.ente, "steinmann": ku.steinmann,
        "bgras1": lambda: ku.gras(0.26, "#5a9650", 21, 9), "bgras2": lambda: ku.gras(0.2, "#74a854", 22, 7), "bblume": lambda: ku.blumen(("#e8c84a", "#dfe4f4"), 7, 0.24, 0.5, "#5a9650", 9), "iris": lambda: ku.blumen(("#7a70c8",), 5, 0.36, 0.4, "#4f8a48", 10),
        "fels1": lambda: ku.felsen(0.55, 0.36, "#84898c", 2, "#6f9448"), "fels2": lambda: ku.felsen(0.8, 0.55, "#777f86", 6, "#6f9448"), "busch1": lambda: ku.busch(0.8, 0.46, "#467f50", 1), "busch2": lambda: ku.busch(0.7, 0.42, "#5a8a48", 2, "#e6dcb0"),
        "farn1": lambda: ku.farn(0.45, "#5a964a", 1), "ziellicht": ku.ziellampe, "haken": lambda: ku.laterne(0.95, True, stil_="haken"), "stoss": ku.holzstoss, "stumpf": ku.wurzelstock,
        "muehle": ku.muehle, "rad": lambda: ku.muehlrad(0), "saecke": ku.saecke, "muehlstein": ku.muehlstein, "karren": lambda: ku.handkarren(""),
    })


SANDWEG = dict(ERDE, grund="#bda680", hell="#d2bd96", dunkel="#a38c68", rille="#927a58", steine=("#c4beb0", "#9aa0a2", "#7f888c", "#d8d0bc"))
BACHFARBEN = ("#27586e", "#37778f", "#5b9cac", "#a6d6da")


def bachboden(k, start, linie, breite, inseln=False):
    b = wiese(k, "#5c9652", "#4a8248", "#76a85a", start, ("#4a8a44", "#86b862", "#3c7440", "#98c46c"))
    d, s = linie_abstand(linie)
    e = breite - d
    # Kies und Sand am Ufer
    n = rauschen(start + 5, 16)
    ufer = stufe(e + (n - 0.5) * 14, -13, -10)
    b.lege("#a89878", ufer * 0.9)
    b.kiesel(start + 6, 6000, ("#c4beb0", "#9aa0a2", "#7f888c", "#b8a888"), ufer * 0.7, (1.0, 3.0), "#3a3a38")
    if inseln:  # Bauplätze im Bach stehen auf kleinen Inseln
        for x, y in k.plaetze:
            if d[int(2 * y), int(2 * x)] < 60:
                e = np.minimum(e, kreis(x, y) + (rauschen(start + 7, 14) - 0.5) * 3 - 46)
    return b, e, s


def furt(b, k, e, start):
    """Weg unter flachem Wasser mit Trittsteinen. Vorher sind Bach und Weg schon gemalt."""
    for d, s, von, bis in k.zone("furt"):
        e = e + (rauschen(start + 2, 18) - 0.5) * 22
        im = stufe(d, 33, 31) * stufe(e, -1, 2)
        n = rauschen(start, 11)
        flach = im * (0.5 + 0.5 * stufe(e, 0, 16))
        b.lege("#6fa6b0", flach, 0.6)
        b.lege("#4a889c", flach * stufe(n, 0.5, 0.56), 0.4)
        # Kräuselung und ein Schaumsaum, wo das Wasser auf den Weg läuft
        quer = rauschen(start + 3, 40, 3)
        b.lege("#dff2f0", im * stufe(np.sin((X + Y * 0.6) / 3.1 + quer * 34), 0.86, 0.97) * stufe(rauschen(start + 4, 14), 0.46, 0.56), 0.55)
        b.lege("#eaf7f5", im * stufe(np.abs(e - 2.5), 1.5, 0.6) * stufe(rauschen(start + 5, 8), 0.36, 0.44), 0.7)
        # Randsteine: Der Weg bleibt auch im Wasser lesbar
        b.lege("#e4f4f2", stufe(np.abs(d - 32.5), 1.8, 0.7) * stufe(e, -1, 2) * stufe(rauschen(start + 1, 9), 0.4, 0.46), 0.9)


def furtsteine(k, name="stein1"):
    r = random.Random(k.nr * 7)
    for z in k.geo["zonen"]:
        t = z["von"] + 6
        while t < z["bis"]:
            x, y = k.punkt(z["weg"], t)
            x2, y2 = k.punkt(z["weg"], t + 3)
            quer = abs(x2 - x) < abs(y2 - y)
            for sg in (-1, 1):
                a = 36 + r.uniform(0, 3)
                g = r.uniform(0.5, 0.72)
                dx, dy = (sg * (a + 8), 0) if quer else (0, sg * a * 0.8 + (10 if sg > 0 else 0))
                if all((x + dx - u) ** 2 + ((y + dy - v) / 0.8) ** 2 > 46**2 for u, v in k.plaetze):
                    k.setze(name, x + dx, y + dy, g, r.uniform(0, 360))
            t += 17


def karte5(k):
    """Bach: Furt. Zwei Wege waten durch denselben Bach."""
    bach_kulissen()
    linie, breite = bach5()
    d, _ = linie_abstand(linie)
    k.sperre |= (breite - d)[::2, ::2] > -8
    k.setze("korb", *k.korb, 0.82)
    k.setze("napf", 1058, 374, 0.75)
    k.ziellaternen(bogen(20, 62, -81, 150), "ziellicht", 0.9, 0.42)
    furtsteine(k)
    k.setze("boot", 468, 492, 0.8, 24)
    k.setze("steg", 562, 482, 0.8, 0)
    k.setze("rosen", 440, 528, 0.9)
    k.setze("ente", 492, 520, 0.8)
    k.setze("ente", 520, 532, -0.65)
    k.setze("ente", 497, 315, 0.6)
    for n, x, y, g in (("schilf1", 398, 474, 0.9), ("schilf2", 392, 520, 0.9), ("schilf1", 548, 464, 0.7), ("schilf2", 560, 78, 0.8), ("schilf1", 486, 78, 0.85), ("schilf2", 466, 200, 0.55), ("schilf2", 548, 196, 0.6), ("schilf2", 520, 342, 0.5), ("fels2", 372, 482, 0.7), ("fels1", 600, 470, 0.8), ("fels1", 575, 60, 0.9),
                          ("steinmann", 1088, 275, 0.8), ("stoss", 640, 520, 0.85), ("stumpf", 800, 195, 0.6), ("fels2", 245, 270, 0.55), ("fels1", 640, 322, 0.5), ("fels1", 255, 330, 0.6), ("busch2", 375, 178, 0.6)):
        k.setze(n, x, y, g)
    for x, y in ((640, 340), (125, 340), (905, 200), (590, 500)):
        k.setze("haken", x, y, 0.72)
        k.licht(x, y + 6, 0.8, 26)
    r = random.Random(5)
    namen = ("erle", "weide1", "birke", "erle", "weide2", "birke")
    for i, x in enumerate((-5, 80, 165, 250, 335, 420, 640, 725, 810, 895, 985, 1075, 1165)):
        k.setze(namen[i % 6], x + r.uniform(-10, 10), 72 + r.uniform(-14, 14), r.uniform(0.85, 0.98), r.uniform(0, 360))
    for i, x in enumerate((10, 95, 185, 275, 720, 800, 885, 970, 1060, 1150)):
        k.setze(namen[(i + 1) % 6], x + r.uniform(-10, 10), (578 if x < 200 else 552) + r.uniform(-12, 14), r.uniform(0.88, 1.0), r.uniform(0, 360))
    for n, x, y, g in (("weide1", 1130, 200, 1.0), ("erle", 1180, 320, 1.0), ("weide2", 1120, 440, 0.95), ("birke", 40, 330, 0.9), ("erle", 18, 548, 0.8)):
        k.setze(n, x, y, g, r.uniform(0, 360))
    k.setze("erle", 6, 285, 0.85, 0, vorn=True)
    k.saum(["bgras1", "bgras2", "bgras2"], start=1, schritt=17, g=(0.55, 0.9))
    k.saum(["stein1", "iris"], start=2, schritt=100, g=(0.5, 0.75), abstand=(44, 48), chance=0.6)
    k.streue(["bblume", "iris"], 30, lambda x, y: 0.8, (0.6, 0.9), 44, 2)
    k.streue(["busch1", "busch2", "farn1", "fels1"], 14, lambda x, y: 0.8, (0.6, 0.85), 80, 5)
    k.streue(["bgras1", "bgras2"], 190, lambda x, y: 1.0, (0.55, 1.0), 16, 3)

    def boden():
        b, e, s = bachboden(k, 51, linie, breite)
        e2 = wasser(b, e, s, BACHFARBEN, 54, 30)
        weg(b, k.d, k.s, SANDWEG, start=52)
        furt(b, k, e2, 55)
        zielplatz(b, k)
        return b

    return boden, dict(himmel=(0.17, 0.225, 0.42), sonne=(1.0, 0.74, 0.8), kraft=1.35, richtung=(-0.6, 0.3, 0.7), winkel=5, satt=1.08, danach=lambda k, a: nebel(k, a, "#b8c8d8", 0.13, 6))


def karte6(k):
    """Bach: Alte Mühle. Der Bach treibt das Rad und umspült die Bauplätze."""
    import kulisse as ku

    bach_kulissen()
    linie, breite = bach6()
    d, _ = linie_abstand(linie)
    k.sperre |= (breite - d)[::2, ::2] > -8
    k.sperren(600, 130, 95)
    k.setze("korb", *k.korb, 0.82)
    k.setze("napf", 648, 496, 0.75)
    # Oben bleibt zwischen zwei Bauplätzen nur ein schmaler Streifen
    k.ziellaternen([(x, y) for y in (-60, -46) for x in (-17, -6, 6, 17)] + bogen(12, 62, 28, 152), "ziellicht", 0.9, 0.42)
    furtsteine(k)
    k.setze("muehle", 600, 112, 0.86)
    k.licht(600, 172, 0.5, 60)
    for n, x, y, g, w in (("saecke", 492, 150, 0.75, 0), ("muehlstein", 712, 142, 0.75, -12), ("kisten", 466, 130, 0.7, 0), ("fass", 738, 100, 0.8, 0), ("karren", 90, 470, 0.85, 8), ("stoss", 1010, 505, 0.85, 0), ("fels2", 100, 330, 0.7, 0), ("fels1", 1120, 360, 0.8, 0),
                          ("ente", 575, 232, 0.6, 0), ("ente", 1080, 236, 0.65, 0), ("ente", 622, 240, -0.5, 0), ("rosen", 100, 236, 0.75, 0), ("rosen", 1130, 226, 0.75, 0), ("schilf1", 60, 208, 0.6, 0), ("schilf2", 30, 288, 0.8, 0), ("schilf1", 1010, 284, 0.7, 0), ("schilf2", 1165, 286, 0.8, 0), ("schilf2", 1100, 196, 0.45, 0),
                          ("saecke", 455, 478, 0.75, 0), ("fass", 420, 480, 0.8, 0), ("muehlstein", 860, 480, 0.8, 10), ("steinmann", 820, 470, 0.7, 0), ("stumpf", 290, 486, 0.8, 0)):
        k.setze(n, x, y, g, w)
    for x, y in ((150, 390), (1100, 412), (538, 502), (672, 502)):
        if k.d[2 * y, 2 * x] > 40:
            k.setze("haken", x, y, 0.72)
            k.licht(x, y + 6, 0.8, 26)
    r = random.Random(6)
    namen = ("birke", "erle", "weide2", "erle", "weide1", "birke")
    for i, x in enumerate((-5, 80, 165, 250, 335, 420, 800, 885, 970, 1055, 1140, 1210)):
        k.setze(namen[i % 6], x + r.uniform(-10, 10), 76 + r.uniform(-14, 10), r.uniform(0.85, 0.98), r.uniform(0, 360))
    for i, x in enumerate((5, 95, 185, 280, 375, 470, 850, 940, 1030, 1120, 1200)):
        k.setze(namen[(i + 4) % 6], x + r.uniform(-10, 10), 564 + r.uniform(-4, 14), r.uniform(0.8, 0.9), r.uniform(0, 360))
    for n, x, y, g in (("weide2", 60, 412, 0.95), ("erle", 1160, 440, 1.0), ("weide1", 1185, 520, 1.0)):
        k.setze(n, x, y, g, r.uniform(0, 360))
    k.setze("birke", 1192, 300, 0.85, 0, vorn=True)
    k.saum(["bgras1", "bgras2", "bgras2"], start=1, schritt=18, g=(0.5, 0.85))
    k.streue(["bblume", "iris"], 24, lambda x, y: 0.8, (0.6, 0.9), 44, 2)
    k.streue(["busch1", "busch2", "farn1"], 12, lambda x, y: 0.8, (0.55, 0.85), 80, 5)
    k.streue(["bgras1", "bgras2"], 170, lambda x, y: 1.0, (0.55, 1.0), 16, 3)

    def boden():
        b, e, s = bachboden(k, 61, linie, breite, True)
        q = np.hypot((X - 600) / 150, (Y - 140) / 40)
        b.lege("#94836a", stufe(q + (rauschen(68, 14) - 0.5) * 0.4, 1.05, 0.98) * (e < -4))
        # Das Wasser fliesst an den Inseln vorbei
        e2 = wasser(b, e, s, ("#234e6a", "#33708c", "#5894a8", "#a6d6da"), 64, 30, quer=d * np.sign(Y - 215) + 300)
        weg(b, k.d, k.s, dict(SANDWEG, grund="#ab9a80", hell="#c0b096", dunkel="#91806a"), start=62)
        furt(b, k, e2, 65)
        zielplatz(b, k)
        trittsteine(b, [(600, 446), (600, 468)], 6)
        return b

    return boden, dict(himmel=(0.15, 0.19, 0.42), sonne=(0.72, 0.74, 1.05), kraft=1.3, richtung=(-0.45, 0.4, 0.8), winkel=4, satt=1.07, danach=lambda k, a: nebel(k, a, "#a8bcd8", 0.17, 9))


# --- Dorf ---

LATERNE_G = 0.8


def dorf_kulissen():
    import kulisse as ku

    KULISSEN.update({
        "haus1": lambda: ku.dorf(1.25, 1.25, "#d8b98a", 0, True, 1), "haus2": lambda: ku.dorf(1.35, 1.15, "#b8c0ae", 1, False, 2, laden="#4a6a58"), "haus3": lambda: ku.dorf(1.1, 1.45, "#cfa088", 2, True, 3, laden="#4a5a74"), "haus4": lambda: ku.dorf(1.3, 1.3, "#d8d0bc", 0, False, 4, laden="#7a3f34"),
        "riegel1": lambda: ku.fachwerk(1.2, 1.5, "#d8c49c", "#74403a", 1), "riegel2": lambda: ku.fachwerk(1.05, 1.75, "#cdb0a0", "#6a4a44", 2), "riegel3": lambda: ku.fachwerk(1.35, 1.4, "#c4c8b8", "#7f4a3c", 3), "riegel4": lambda: ku.fachwerk(1.15, 1.85, "#dcd2ba", "#5f3f40", 4),
        "stand1": lambda: ku.marktstand("#a8443a", 0), "stand2": lambda: ku.marktstand("#3f6f8a", 1), "stand3": lambda: ku.marktstand("#5a7f4a", 2), "brunnen": ku.brunnen, "ziehbrunnen": ku.ziehbrunnen, "turm": ku.turm,
        "kuebel1": lambda: ku.kuebel("#c8505c", 1), "kuebel2": lambda: ku.kuebel("#d8b44a", 2), "bank": ku.bank, "mauer1": lambda: ku.mauer(1.2, 0.42, 1), "mauer2": lambda: ku.mauer(1.0, 0.36, 2, False),
        "karren": ku.handkarren, "karren2": lambda: ku.handkarren("#d9a53c"), "saecke": ku.saecke, "korb_rot": lambda: ku.korb_mit("#c8402f", 1), "korb_gelb": lambda: ku.korb_mit("#d9a53c", 2),
        "laterne_dorf": lambda: ku.laterne(1.05, True), "laterne_wand": lambda: ku.laterne(0.9, True), "ziellicht": ku.ziellampe, "leine": lambda: ku.waescheleine(1.6),
        "linde": lambda: ku.baum(1.75, "#6f8a40", 41, breit=1.05), "busch1": lambda: ku.busch(0.7, 0.4, "#4f7a40", 1), "ugras": lambda: ku.gras(0.16, "#6a8a48", 31, 6), "holz": lambda: ku.holzstoss(False, 4),
    })


def dorf_laternen(k):
    for x, y in k.laternen:
        # Führt hinter der Laterne ein Weg durch, gehört sie vor die Figuren
        davor = bool((k.d[2 * (y - 80) : 2 * y, 2 * x] < 32).any())
        k.setze("laterne_dorf", x, y, LATERNE_G, vorn=davor)
        k.licht(x + 20, y + 16, 1.0, 62)


PLATTEN = dict(art="pflaster", toene=("#b3a48c", "#a4967f", "#bfb198", "#998c78"), stein=(15, 10.5), unruhe=0.24, rand="#3a302a", bord="#cfc4ae", bordlaenge=16)


def dorfboden(start, toene=("#77716c", "#6d6864", "#827b74", "#68645f"), stein=(24, 16), moos="#5f7844"):
    b = Bild(toene[0])
    fuge, wer, hoehe = malen.zellen(*stein, start, 0.26)
    c = np.stack([f(t) for t in toene])
    b.a = c[(wer * len(toene)).astype(int).clip(0, len(toene) - 1)] * (0.95 + 0.1 * ((wer * 31) % 1))[..., None]
    b.mal(1.1, stufe(hoehe, -0.14, -0.34) * stufe(fuge, 0.08, 0.16))
    b.mal(0.86, stufe(hoehe, 0.14, 0.36))
    b.lege("#3c3836", stufe(fuge, 0.12, 0.05), 0.85)
    n = rauschen(start + 1, 60)
    b.lege(moos, stufe(fuge, 0.2, 0.1) * stufe(n, 0.52, 0.62), 0.75)
    b.mal(0.88, stufe(rauschen(start + 2, 80), 0.48, 0.4))
    return b


def karte7(k):
    """Dorf: Marktplatz am Feierabend."""
    dorf_kulissen()
    k.setze("korb", *k.korb, 0.82)
    k.setze("napf", 470, 302, 0.65)
    # Vier Bauplätze rahmen das Ziel ein: Die Lampen stehen links am Rand und in drei versetzten Spalten davor, weit genug, dass jede einzeln erlischt
    links = [(-39, -29), (-50, -16), (-54, -1), (-47.5, 14), (-43.5, 30), (-43.5, 46), (-47, 61), (-48, 76), (-48, 91), (-48, 106)]
    mitte = [(-30, 40), (-30, 54), (-31, 69), (-31, 84), (-31, 99)]
    rechts = [(-17, 46), (-14, 61), (-14, 76), (-14, 91), (-14, 106)]
    k.ziellaternen([*links, *mitte, *rechts], "ziellicht", 0.9, 0.42)
    k.sperren(k.ziel[0] - 31, k.ziel[1] + 75, 44)
    dorf_laternen(k)
    k.setze("brunnen", 397, 278, 0.58)
    k.sperren(392, 265, 42)
    # Häuserzeilen: oben sieht man die Fassaden, unten die Dächer
    namen = ("haus1", "riegel1", "haus2", "haus3", "riegel3", "haus4", "riegel2")
    x = -20
    r = random.Random(7)
    for i in range(12):
        n = namen[i % 7]
        x += 104 if i else 0
        k.setze(n, x + r.uniform(-4, 4), 54 + r.uniform(-4, 4), 0.84)
        k.licht(x, 92, 0.5, 16)
    for i, xx in enumerate((-10, 105, 222, 335, 770, 885, 1000, 1115, 1215)):
        k.setze(namen[(i * 3 + 1) % 7], xx, (664 if xx == 770 else 632) + r.uniform(-6, 6), 0.86, 0)
    for i, xx in enumerate((452, 560, 668)):
        k.setze(namen[(i * 2 + 1) % 7], xx, 662, 0.84)
    for n, xx, y, g in (("riegel4", 40, 218, 0.8), ("haus3", 42, 432, 0.78), ("riegel1", 1060, 200, 0.84), ("haus2", 1172, 205, 0.86), ("riegel3", 1120, 446, 0.88)):
        k.setze(n, xx, y, g)
        k.licht(xx, y + 40, 0.5, 18)
    for n, xx, y, g, w in (("stand1", 1030, 292, 0.72, 0), ("stand2", 1118, 300, 0.72, 0), ("stand3", 200, 512, 0.72, 0), ("stand1", 306, 516, 0.72, 0), ("stand2", 800, 512, 0.72, 0), ("stand3", 905, 508, 0.72, 0), ("karren", 1012, 440, 0.7, 8),
                           ("kisten", 255, 480, 0.7, 0), ("korb_rot", 372, 500, 0.7, 0), ("korb_gelb", 850, 494, 0.7, 0), ("saecke", 960, 492, 0.7, 0), ("fass", 748, 494, 0.75, 0),
                           ("kuebel2", 535, 182, 0.62, 0), ("kuebel1", 671, 182, 0.62, 0), ("korb_gelb", 407, 172, 0.62, 0), ("saecke", 685, 372, 0.6, 0), ("fass", 1000, 235, 0.7, 0), ("bank", 1035, 370, 0.7, 0), ("kuebel2", 985, 395, 0.62, 0)):
        k.setze(n, xx, y, g, w)
    for xx, y in ((260, 500), (852, 500), (1074, 300)):
        k.licht(xx, y, 0.7, 34)
    k.streue(["ugras"], 60, lambda x, y: 0.8, (0.5, 0.9), 26, 3)

    def boden():
        b = dorfboden(71)
        weg(b, k.d, k.s, PLATTEN, start=72)
        zielplatz(b, k, dict(PLATTEN, toene=("#c8b48c", "#b8a27c", "#d2c29c", "#ab9672"), stein=(12, 9)))
        return b

    return boden, dict(himmel=(0.17, 0.18, 0.4), sonne=(0.95, 0.66, 0.72), kraft=1.35, richtung=(-0.6, 0.3, 0.72), winkel=4, satt=1.08)


def karte8(k):
    """Dorf: Altstadt bei Nacht, enge Gassen zwischen Riegelhäusern."""
    dorf_kulissen()
    k.setze("korb", *k.korb, 0.82)
    k.setze("napf", 1082, 370, 0.75)
    k.ziellaternen(bogen(20, 66, -95, 90), "ziellicht", 0.9, 0.42)
    dorf_laternen(k)
    namen = ("riegel1", "riegel2", "riegel3", "riegel4")
    r = random.Random(8)
    for i, (x, y, g) in enumerate(((-10, 78, 0.86), (92, 74, 0.84), (190, 78, 0.86), (290, 72, 0.84), (392, 74, 0.84), (494, 66, 0.82), (704, 66, 0.82), (790, 66, 0.84), (892, 78, 0.84), (994, 96, 0.86), (1100, 92, 0.86), (1204, 98, 0.86),
                                   (-18, 354, 0.78), (82, 354, 0.78), (1150, 470, 0.86))):
        k.setze(namen[(i * 3 + i // 4) % 4], x, y, g)
        if i % 2 == 0:
            k.licht(x, y + 42, 0.5, 14)
    for i, x in enumerate((-5, 105, 215, 325, 770, 880, 990, 1100, 1210)):
        k.setze(namen[(i * 3 + 1) % 4], x, 650 + r.uniform(-8, 8), 0.88)
    for i, x in enumerate((430, 560, 680)):
        k.setze(namen[(i + 2) % 4], x, 695, 0.86)
    k.setze("turm", 1130, 268, 0.92)
    k.licht(1120, 312, 0.6, 36)
    for n, x, y, g, w in (("ziehbrunnen", 270, 224, 0.62, 0), ("fass", 398, 238, 0.65, 0), ("saecke", 420, 128, 0.6, 0), ("kuebel1", 795, 226, 0.55, 0), ("bank", 985, 398, 0.7, 0), ("fass", 860, 394, 0.7, 0),
                           ("karren2", 300, 476, 0.72, 6), ("kisten", 395, 478, 0.7, 0), ("holz", 200, 480, 0.75, 0), ("fass", 556, 486, 0.72, 0), ("leine", 780, 470, 0.66, 0), ("kuebel2", 725, 480, 0.6, 0), ("saecke", 880, 470, 0.7, 0), ("kuebel1", 960, 440, 0.62, 0), ("korb_rot", 1010, 460, 0.7, 0), ("kuebel1", 470, 358, 0.55, 0), ("mauer2", 90, 452, 0.75, 0), ("mauer1", 20, 454, 0.75, 0), ("fass", 1000, 180, 0.7, 0), ("kisten", 1040, 190, 0.7, 0)):
        k.setze(n, x, y, g, w)
    for x, y in ((418, 484), (1062, 440)):
        k.setze("laterne_wand", x, y, 0.72)
        k.licht(x, y + 8, 0.8, 30)
    k.streue(["ugras"], 50, lambda x, y: 0.8, (0.5, 0.9), 26, 3)

    def boden():
        b = dorfboden(81, ("#5f6068", "#565860", "#696a72", "#50525a"), (18, 12), "#4a6844")
        weg(b, k.d, k.s, dict(PLATTEN, toene=("#a39a90", "#968d84", "#b0a69a", "#8a827a"), bord="#bfb6aa", stein=(13, 9.5)), start=82)
        zielplatz(b, k, dict(PLATTEN, toene=("#b8a88c", "#a8987c", "#c4b698", "#9c8c72"), stein=(12, 9)))
        return b

    return boden, dict(himmel=(0.13, 0.165, 0.4), sonne=(0.62, 0.72, 1.1), kraft=1.25, richtung=(-0.5, 0.35, 0.8), winkel=3, satt=1.08)


# --- Berge ---


def berg_kulissen():
    import kulisse as ku

    KULISSEN.update({
        "stanne1": lambda: ku.tanne(2.0, "#2f5f60", 1, 1.0), "stanne2": lambda: ku.tanne(1.7, "#356a66", 2, 1.0), "stanne3": lambda: ku.tanne(2.2, "#2a5558", 3, 0.7, etagen=7), "kahl2": lambda: ku.kahl(1.5, 6),
        "wand1": lambda: ku.fels_gross(1.9, 1.7, 1), "wand2": lambda: ku.fels_gross(1.7, 1.4, 2), "wand3": lambda: ku.fels_gross(2.1, 1.9, 3), "sfels1": lambda: ku.felsen(0.6, 0.42, "#78808f", 2, schnee=True), "sfels2": lambda: ku.felsen(0.85, 0.6, "#6f788a", 6, schnee=True),
        "haufen1": lambda: ku.schneehaufen(0.9, 0.2, 1), "haufen2": lambda: ku.schneehaufen(0.6, 0.14, 2), "huette": ku.berghuette, "stange": ku.stangen, "leitstein": ku.leitstein, "steinmann": lambda: ku.steinmann(True), "wegweiser": lambda: ku.wegweiser(True),
        "stoss": lambda: ku.holzstoss(True), "rgras": lambda: ku.gras(0.24, "#b8a878", 41, 8), "ziellicht": ku.ziellampe, "haken": lambda: ku.laterne(0.95, True, stil_="haken"),
    })


def schneeboden(k, start, grund="#c6d2e6", dunkel="#aebdd8", hell="#dde6f2"):
    b = Bild(grund)
    b.flecken(start, 80, [dunkel, hell], [0.42, 0.56], 0.03)
    b.flecken(start + 1, 26, [dunkel, hell], [0.34, 0.66], 0.02, deckung=0.6)
    # Windrippen
    w = np.sin(Y / 4.2 + X / 60 + 5 * rauschen(start + 2, 70, 3, 2.5))
    b.lege("#eef4fb", stufe(w, 0.72, 0.95) * stufe(rauschen(start + 3, 50), 0.5, 0.62), 0.55)
    b.kiesel(start + 4, 700, ("#8a92a2", "#747c8e"), stufe(rauschen(start + 5, 40), 0.55, 0.66), (1.2, 3.4), "#3c4252")
    # Aperer Fels
    n = rauschen(start + 6, 55)
    b.lege("#7f8798", stufe(n, 0.735, 0.75))
    b.lege("#6c7486", stufe(n, 0.735, 0.75) * stufe(rauschen(start + 7, 12), 0.52, 0.56), 0.8)
    return b


PASS = dict(ERDE, grund="#8f8580", hell="#a59b94", dunkel="#78706e", rille="#645c5c", steine=("#b8b8c0", "#8a8c98", "#dde4ee", "#6c6e7a"), rand="#262530", saum="#7f8cae")


def karte9(k):
    """Berge: Passstrasse in Kehren, Schnee und Fels."""
    berg_kulissen()
    k.setze("korb", *k.korb, 0.82)
    k.ziellaternen(bogen(10, 57, 78, 282) + bogen(10, 76, 84, 276), "ziellicht", 0.85, 0.42)
    k.setze("huette", 62, 268, 0.82)
    k.licht(66, 312, 0.5, 50)
    k.setze("stoss", 62, 372, 0.7)
    k.setze("wegweiser", 258, 484, 0.75)
    k.setze("napf", 112, 412, 0.75)
    r = random.Random(9)
    for i in range(9):
        k.setze(f"wand{1 + i % 3}", 40 + i * 142 + r.uniform(-10, 10), 58 + r.uniform(-8, 6) - (16 if 330 < 40 + i * 142 < 1000 else 0), r.uniform(0.8, 0.95) * r.choice((1, -1)), 0)
    for i, x in enumerate((30, 150, 290, 420, 545, 680, 810, 940, 1070, 1190)):
        n = ("stanne1", "wand2", "stanne3", "stanne2", "sfels2", "stanne2", "stanne1", "wand1", "stanne3", "stanne1")[i]
        k.setze(n, x, 546 + r.uniform(-4, 14), r.uniform(0.66, 0.8), r.uniform(0, 360) if n[0] == "s" else 0)
    for n, x, y, g in (("sfels1", 700, 345, 0.7), ("sfels2", 910, 335, 0.55), ("stanne2", 1108, 248, 0.55), ("stanne1", 1130, 300, 0.75), ("stanne3", 1175, 320, 0.7),
                       ("sfels2", 1085, 310, 0.6), ("stanne3", 70, 180, 0.7), ("stanne2", 122, 170, 0.62), ("stanne1", 25, 455, 0.9), ("stanne2", 100, 480, 0.85), ("stanne3", 188, 520, 0.8), ("kahl2", 912, 508, 0.8), ("stanne1", 1040, 528, 0.8), ("stanne3", 1120, 548, 0.9),
                       ("steinmann", 660, 440, 0.85), ("sfels2", 510, 460, 0.8), ("haufen1", 440, 470, 0.9), ("haufen1", 790, 480, 0.9), ("haufen2", 660, 232, 0.7)):
        k.setze(n, x, y, g, r.uniform(0, 360) if n.startswith("stanne") else 0)
    k.setze("stanne2", 1190, 235, 0.72, 0, vorn=True)
    for x, y in ((396, 352), (862, 482), (660, 390), (1030, 320), (450, 494)):
        k.setze("haken", x, y, 0.72)
        k.licht(x, y + 6, 0.8, 30)
    k.saum(["stange"], start=4, schritt=150, seite=1, g=(0.56, 0.62), abstand=(39, 41), chance=0.75)
    k.saum(["leitstein", "haufen2", "haufen2"], start=1, schritt=40, g=(0.45, 0.7), abstand=(41, 46), chance=0.7)
    k.streue(["sfels1", "haufen1", "haufen2"], 40, lambda x, y: 0.8, (0.45, 0.85), 46, 2)
    k.streue(["rgras"], 50, lambda x, y: 0.8, (0.5, 0.9), 30, 3)

    def boden():
        b = schneeboden(k, 91)
        weg(b, k.d, k.s, PASS, start=92)
        b.lege("#dfe8f4", stufe(k.d, 24, 31) * (k.d < 32) * stufe(rauschen(97, 12), 0.5, 0.56), 0.75)
        zielplatz(b, k, dict(STEINPLATTEN, moos=None, toene=("#a09c9c", "#908e92", "#b0aca8", "#86848a")))
        return b

    return boden, dict(himmel=(0.16, 0.205, 0.42), sonne=(0.98, 0.72, 0.78), kraft=1.0, richtung=(-0.65, 0.3, 0.65), winkel=4, satt=1.1, kontrast=1.12)


KALT = (0.25, 0.8, 1.0)


def karte10(k):
    """Berge: Das Werk. Rechts Fabrik und kaltes Licht, links das letzte warme Lager."""
    import kulisse as ku

    berg_kulissen()
    KULISSEN.update({
        "halle1": lambda: ku.halle(2.4, 1.3, 1.4), "halle2": lambda: ku.halle(1.8, 1.6, 1.3), "schlot": ku.schlot, "schlot2": lambda: ku.schlot(3.0, 0.3), "kessel": ku.kessel, "leitung": ku.rohrleitung, "zahnrad": ku.zahnrad, "zahnrad2": lambda: ku.zahnrad(0.24, "#7a4c38"),
        "schrott1": lambda: ku.schrott(1), "schrott2": lambda: ku.schrott(5), "strahler": ku.strahler, "gitter": ku.gitterzaun, "tonne": lambda: ku.fass(0.42, "#5a6a74"), "tonne2": lambda: ku.fass(0.42, "#8a5038"), "zelt": ku.zelt, "kahl3": lambda: ku.kahl(1.5, 9, "#453f48"),
    })
    k.setze("korb", *k.korb, 0.82)
    k.ziellaternen(bogen(11, 57, 118, 259) + bogen(9, 84, 146, 228), "ziellicht", 0.85, 0.42)
    r = random.Random(10)
    # Oben das Werk
    k.setze("schlot2", 1010, 30, 0.95)
    k.setze("schlot", 640, 22, 0.95)
    for n, x, y, g in (("halle2", 470, 48, 0.84), ("halle1", 660, 46, 0.86), ("halle1", 975, 46, 0.88), ("halle2", 1160, 46, 0.88)):
        k.setze(n, x, y, g)
        k.licht(x, y + 46, 0.6, 42, KALT)
    for n, x, y, g in (("kessel", 1165, 252, 0.8), ("halle2", 1178, 352, 0.6), ("kessel", 890, 90, 0.55), ("tonne", 762, 100, 0.7), ("tonne2", 745, 92, 0.7), ("schrott2", 365, 92, 0.7)):
        k.setze(n, x, y, g)
    k.licht(1130, 285, 0.6, 46, KALT)
    # Links das Lager
    for n, x, y, g in (("zelt", 70, 345, 0.85), ("stanne1", 30, 150, 0.85), ("stanne2", 95, 118, 0.8), ("stanne3", 165, 98, 0.75), ("stanne1", 250, 82, 0.7), ("stanne2", 28, 250, 0.8), ("stanne3", 40, 470, 0.9), ("stanne1", 120, 500, 0.9), ("stanne2", 212, 536, 0.8), ("sfels2", 310, 490, 0.8), ("stoss", 95, 420, 0.65), ("napf", 105, 200, 0.75), ("kahl3", 380, 505, 0.8)):
        k.setze(n, x, y, g, r.uniform(0, 360) if n.startswith("stanne") else 0)
    k.licht(72, 372, 0.4, 30)
    k.setze("lagerfeuer", 128, 335, 0.55)
    k.licht(128, 340, 0.7, 45, (1.0, 0.5, 0.18))
    # Unten Rohre, Schrott, Zaun
    for n, x, y, g, w in (("leitung", 510, 506, 0.8, 0), ("schrott1", 720, 480, 0.85, 0), ("zahnrad", 785, 478, 0.9, 20), ("tonne", 440, 480, 0.8, 0), ("tonne2", 462, 492, 0.8, 0), ("leitung", 890, 500, 0.95, 0), ("schrott2", 1000, 490, 0.95, 0), ("zahnrad", 1062, 480, 1.0, -15), ("kessel", 1145, 528, 0.85, 0),
                          ("schrott1", 1090, 340, 0.6, 0), ("zahnrad2", 1052, 270, 0.8, 0), ("tonne2", 575, 215, 0.6, 0), ("tonne", 690, 345, 0.55, 0), ("tonne", 462, 222, 0.55, 0)):
        k.setze(n, x, y, g, w)
    for x in range(420, 1220, 112):
        k.setze("gitter", x, 545, 0.95)
    for x, y in ((757, 228), (1072, 366), (1112, 270), (700, 502), (962, 502)):
        k.setze("strahler", x, y, 0.7)
        k.licht(x + 20, y + 14, 1.2, 60, KALT)
    for x, y in ((282, 236), (150, 455), (309, 372)):
        k.setze("haken", x, y, 0.72)
        k.licht(x, y + 6, 0.8, 34)
    k.streue(["sfels1", "haufen1", "haufen2"], 26, lambda x, y: 0.9 if x < 420 else 0.3, (0.45, 0.8), 46, 2)
    k.streue(["schrott1", "schrott2", "zahnrad2", "tonne", "tonne2"], 12, lambda x, y: 0.8 if x > 480 else 0.0, (0.4, 0.65), 90, 4)
    k.streue(["rgras"], 26, lambda x, y: 0.8, (0.5, 0.9), 34, 3)

    def boden():
        b = schneeboden(k, 101, "#a3aec4", "#8b97b0", "#bcc6d8")
        # Rechts zertrampelter, russiger Werkhof
        q = stufe(X + (rauschen(108, 90) - 0.5) * 420, 390, 520)
        hof = Bild("#5b6070")
        hof.flecken(102, 50, ["#4d5262", "#6b7182"], [0.42, 0.58], 0.02)
        hof.flecken(103, 14, ["#454a5a", "#8a93a6"], [0.34, 0.7], 0.02, deckung=0.7)
        hof.kiesel(104, 5000, ("#7a8092", "#4a4e5c", "#7a5a4c"), np.full((H, B), 0.5, np.float32), (0.8, 2.6), "#2a2c38")
        oel = stufe(rauschen(105, 34), 0.72, 0.735)
        hof.lege("#23262f", oel, 0.85)
        hof.lege("#5fa8c0", stufe(np.abs(rauschen(105, 34) - 0.775), 0.012, 0.004), 0.5)
        m = q[..., None]
        b.a = b.a * (1 - m) + hof.a * m
        weg(b, k.d, k.s, dict(PLATTEN, toene=("#8f929c", "#858892", "#9a9da6", "#7c7f8a"), stein=(26, 19), unruhe=0.1, rand="#20222c", bord="#a8a48c", bordlaenge=20), start=106)
        zielplatz(b, k, dict(STEINPLATTEN, moos=None))
        return b

    return boden, dict(himmel=(0.125, 0.165, 0.33), sonne=(0.72, 0.78, 1.0), kraft=1.1, richtung=(-0.5, 0.35, 0.8), winkel=5, satt=1.08, kontrast=1.1, nacht=(0.8, 0.9, 1.0), danach=lambda k, a: nebel(k, a, "#7fa0b8", 0.14, 11))


BAU = {1: karte1, 2: karte2, 3: karte3, 4: karte4, 5: karte5, 6: karte6, 7: karte7, 8: karte8, 9: karte9, 10: karte10}


# --- Blender ------------------------------------------------------------------------------------


def buehne(k, stimmung):
    """Baut die Szene. Gibt die Sammlungen (grund, vorn) zurück."""
    import bpy

    import kulisse as ku

    sc = bpy.context.scene
    grund, vorn = (bpy.data.collections.new(n) for n in ("grund", "vorn"))
    for c in (grund, vorn):
        sc.collection.children.link(c)
    for name, x, y, g, dreh, ist_vorn, hoehe in k.stuecke:
        ku.vorlage(name, KULISSEN[name])
        ku.stelle(vorn if ist_vorn else grund, name, x, y, g, dreh, hoehe)
    return grund, vorn


def weiss(stimmung):
    """Macht alle Stoffe weiss, Glut wird zur Lichtquelle. Dazu Himmel und Sonne der Stimmung."""
    import bpy
    from mathutils import Vector

    sc = bpy.context.scene
    for m in bpy.data.materials:
        if not m.node_tree:
            continue
        n, l = m.node_tree.nodes, m.node_tree.links
        aus = next(q for q in n if q.type == "OUTPUT_MATERIAL")
        if m.name.startswith("tinte"):
            s = n.new("ShaderNodeBsdfTransparent")
        elif m.get("glut"):
            s = n.new("ShaderNodeEmission")
            s.inputs[0].default_value = (1.0, 0.72, 0.36, 1) if not m.get("kalt") else (0.35, 0.85, 1.0, 1)
            s.inputs[1].default_value = m["glut"]
        else:
            s = n.new("ShaderNodeBsdfDiffuse")
            s.inputs[0].default_value = (0.9, 0.9, 0.9, 1)
        l.new(s.outputs[0], aus.inputs[0])
    w = bpy.data.worlds.new("himmel")
    sc.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (*stimmung["himmel"], 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = 1 / 0.9
    so = bpy.data.lights.new("sonne", "SUN")
    so.energy = stimmung["kraft"]
    so.color = stimmung["sonne"]
    so.angle = math.radians(stimmung.get("winkel", 5))
    o = bpy.data.objects.new("sonne", so)
    o.rotation_euler = Vector(stimmung["richtung"]).to_track_quat("Z", "Y").to_euler()
    sc.collection.objects.link(o)


def lampe(ort, kraft, farbe, radius):
    import bpy

    p = bpy.data.lights.new("lampe", "POINT")
    p.energy, p.color, p.shadow_soft_size = kraft, farbe, radius
    o = bpy.data.objects.new("lampe", p)
    o.location = ort
    bpy.context.scene.collection.objects.link(o)


def lichtlauf(k, stimmung):
    """Zweiter Lauf einer Karte: weisse Kulissen auf weissem Boden, Dämmerung, Sonne und Lampen."""
    import bpy

    import ansicht

    weiss(stimmung)
    sc = bpy.context.scene
    m = bpy.data.materials.new("bodenweiss")
    m.use_nodes = True
    m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.9, 0.9, 0.9, 1)
    m.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 1
    m.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0
    netz = bpy.data.meshes.new("boden")
    netz.from_pydata([(-9, -7, 0), (9, -7, 0), (9, 7, 0), (-9, 7, 0)], [], [(0, 1, 2, 3)])
    netz.materials.append(m)
    boden = bpy.data.objects.new("boden", netz)
    sc.collection.objects.link(boden)
    for x, y, hoehe, kraft, farbe, radius in k.lichter:
        lampe((*ansicht.boden(x, y)[:2], hoehe * 1.365), kraft, farbe, radius)
    return boden


def karte_rendern(nr, grob):
    import bpy

    import ansicht
    import kulisse as ku
    import stil
    from formen import szene

    ordner = ARBEIT / f"karte{nr:02d}"
    ordner.mkdir(parents=True, exist_ok=True)
    sc = szene(16 if grob else 40)
    grafikkarte(sc)
    ku.neu()
    KULISSEN.clear()
    kulissen()
    k = Karte(nr)
    # Die Schattenseite der Comicstoffe muss zum Licht der Karte passen, darum die Stimmung vor dem Bau.
    stil.LICHT = stil.Vector(LICHT_VON).normalized()
    _, stimmung = BAU[nr](k)
    grund, vorn = buehne(k, stimmung)
    hat_vorn = bool(vorn.objects)
    ansicht.kamera_boden((B, H))

    def lauf(name, art):
        sc.render.resolution_x, sc.render.resolution_y = B, H
        sc.render.resolution_percentage = 50 if grob else 100
        sc.render.image_settings.file_format = art
        sc.render.image_settings.color_mode = "RGBA"
        if art == "OPEN_EXR":
            sc.render.image_settings.color_depth = "16"
        sc.render.filepath = str(ordner / name)
        bpy.ops.render.render(write_still=True)

    vorn.hide_render = True
    lauf("farbe_grund.png", "PNG")
    if hat_vorn:
        vorn.hide_render, grund.hide_render = False, True
        lauf("farbe_vorn.png", "PNG")
        grund.hide_render = False
    boden = lichtlauf(k, stimmung)
    sc.cycles.samples = 24 if grob else 96
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 2
    sc.cycles.diffuse_bounces = 2
    for o in vorn.objects:
        o.visible_camera = False
    lauf("licht_grund.exr", "OPEN_EXR")
    if hat_vorn:
        for o in vorn.objects:
            o.visible_camera = True
        for o in [*grund.objects, boden]:
            o.visible_camera = False
        # Wo die Krone eines Baums im Grund einen vorderen durchdringt, bliebe es schwarz: solche Nachbarn weglassen
        gross = [o.parent.location for o in vorn.objects if o.parent and not o.name.startswith("farn")]
        for o in grund.objects:
            if o.parent and any((o.parent.location - g).length < 1.6 for g in gross):
                o.hide_render = True
        lauf("licht_vorn.exr", "OPEN_EXR")
    for teil in ("grund", "vorn") if hat_vorn else ("grund",):
        im = bpy.data.images.load(str(ordner / f"licht_{teil}.exr"))
        a = np.empty(im.size[0] * im.size[1] * 4, np.float32)
        im.pixels.foreach_get(a)
        np.save(ordner / f"licht_{teil}.npy", a.reshape(im.size[1], im.size[0], 4)[::-1].astype(np.float16))
        (ordner / f"licht_{teil}.exr").unlink()
    if not hat_vorn:
        for n in ("farbe_vorn.png", "licht_vorn.npy"):
            (ordner / n).unlink(missing_ok=True)


LICHT_VON = (-0.5, -0.1, 0.8)


def grafikkarte(sc):
    """Rechnet auf der Grafikkarte, wenn es eine gibt."""
    import bpy

    p = bpy.context.preferences.addons["cycles"].preferences
    try:
        p.compute_device_type = "METAL"
        p.get_devices()
        for d in p.devices:
            d.use = d.type == "METAL"
        sc.cycles.device = "GPU"
    except TypeError:
        sc.cycles.device = "CPU"


# --- Zusammensetzen -----------------------------------------------------------------------------


def lade_licht(pfad):
    a = np.load(pfad).astype(np.float32)
    if a.shape[1] != B:
        a = np.stack([np.asarray(Image.fromarray(a[..., i], "F").resize((B, H), Image.BICUBIC)) for i in range(4)], -1)
    return a


def lade_farbe(pfad):
    im = Image.open(pfad).convert("RGBA")
    return np.asarray(im if im.size == (B, H) else im.resize((B, H), Image.BICUBIC), np.float32) / 255


def zusammensetzen(nr, linien=False):
    """Malt den Boden und verrechnet ihn mit den Bildern aus Blender. Gibt (Karte, grund, vorn oder None) zurück."""
    ordner = ARBEIT / f"karte{nr:02d}"
    k = Karte(nr)
    k.masse = lambda _name: (0.1, 0.1)
    boden, stimmung = BAU[nr](k)
    b = boden()
    k.boden = b
    farbe, licht = lade_farbe(ordner / "farbe_grund.png"), lade_licht(ordner / "licht_grund.npy")
    a = farbe[..., 3:]
    gemalt = np.clip(b.a, 0, 1) * (1 - a) + farbe[..., :3] * a
    fertig = malen.beleuchten(gemalt, licht[..., :3], stimmung)
    if stimmung.get("danach"):
        fertig = stimmung["danach"](k, fertig)
    r = np.hypot((X - 600) / 780, (Y - 270) / 400)
    fertig = fertig * (1 - 0.34 * stufe(r, 0.72, 1.25))[..., None]
    grund = malen.als_bild(fertig)
    vorn = None
    if (ordner / "farbe_vorn.png").exists():
        fv, lv = lade_farbe(ordner / "farbe_vorn.png"), lade_licht(ordner / "licht_vorn.npy")
        hell = lv[..., :3] / np.maximum(lv[..., 3:], 0.05)
        q = malen.beleuchten(fv[..., :3], hell * (lv[..., 3:] > 0.02), dict(stimmung, schein=0))
        vorn = malen.als_bild(q * (1 - 0.34 * stufe(r, 0.72, 1.25))[..., None], fv[..., 3])
    # Wie viel vom Weg liegt unter Kulissen?
    band = (k.d < 28) & (X > 0)
    k.verdeckt = float((a[..., 0] > 0.5)[band].mean())
    plaetze = np.zeros((H, B), bool)
    for x, y in k.plaetze:
        plaetze |= kreis(x, y) < 42
    k.platz_verdeckt = float((a[..., 0] > 0.5)[plaetze].mean())
    return k, grund, vorn


def schein_bild(g=256):
    """Lampenschein: heller Kern, weicher Hof. Warm, für additives Überlagern."""
    y, x = np.mgrid[0:g, 0:g].astype(np.float32)
    r = np.hypot(x - g / 2 + 0.5, y - g / 2 + 0.5) / (g / 2)
    hof = np.clip(1 - r, 0, 1) ** 2.6 * 0.36 + np.exp(-((r / 0.2) ** 2)) * 0.22
    kern = np.exp(-((r / 0.062) ** 2))
    alpha = np.clip(hof + kern, 0, 1) * stufe(r, 1.0, 0.85)
    t = np.clip(kern * 1.2 + np.exp(-((r / 0.13) ** 2)) * 0.5, 0, 1)[..., None]
    c = f("#ff9a3c") * (1 - t) + f("#fff0c4") * t
    return malen.als_bild(c, alpha)


def mit_licht(k, grund, vorn=None, an=20):
    """Bild, wie es im Spiel mit leuchtenden Lampen aussieht."""
    a = np.asarray(grund.convert("RGB"), np.float32) / 255
    s = np.asarray(schein_bild(), np.float32) / 255
    n = s.shape[0]
    plus = np.zeros((H + 2 * n, B + 2 * n, 3), np.float32)
    for x, y in k.lampen[:an]:
        u, v = int(2 * x - n / 2) + n, int(2 * y - n / 2) + n
        plus[v : v + n, u : u + n] += s[..., :3] * s[..., 3:]
    a = np.clip(a + plus[n:-n, n:-n] * 0.6, 0, 1)
    im = malen.als_bild(a)
    if vorn:
        im.paste(vorn, (0, 0), vorn)
    return im


def linienbild(k, im):
    """Zeichnet Wege, Plätze, Korb und Lampen der Simulation über das Bild."""
    im = im.copy()
    z = ImageDraw.Draw(im)
    for w in k.wege:
        z.line([(2 * x, 2 * y) for x, y in w], fill="#ff2050", width=2)
    d = k.d
    rand = np.abs(d - 32) < 0.6
    a = np.asarray(im).copy()
    a[rand] = (0, 255, 255)
    im = Image.fromarray(a)
    z = ImageDraw.Draw(im)
    for w in k.luft:
        z.line([(2 * x, 2 * y) for x, y in w], fill="#ffffff", width=1)
    for i, (x, y) in enumerate(k.plaetze):
        z.ellipse((2 * x - 84, 2 * y - 67, 2 * x + 84, 2 * y + 67), outline="#ffe000", width=3)
        z.text((2 * x, 2 * y), str(i), fill="#ffffff")
    for x, y in k.lampen:
        z.ellipse((2 * x - 4, 2 * y - 4, 2 * x + 4, 2 * y + 4), outline="#ff00ff", width=2)
    for x in (120, 1080):
        z.line((2 * x, 0, 2 * x, H), fill="#808080")
    return im


def speichern(nr, k, grund, vorn):
    from packen import teil_schreiben, webp

    haelfte = lambda im, i: im.crop((i * 1200, 0, (i + 1) * 1200, H))
    eintrag = {
        "grund": [webp(haelfte(grund, i), f"karten/karte{nr:02d}_{'lr'[i]}", 91) for i in (0, 1)],
        "vorschau": webp(mit_licht(k, grund, vorn).crop((240, 0, 2160, H)).resize((512, 288), Image.LANCZOS), f"karten/karte{nr:02d}_klein", 80),
        "lampen": [{"x": round(x, 1), "y": round(y, 1)} for x, y in k.lampen],
    }
    if vorn:
        eintrag["vorn"] = [webp(haelfte(vorn, i), f"karten/karte{nr:02d}_vorn_{'lr'[i]}", 91) for i in (0, 1)]
    teil_schreiben("karten", {"karten": {str(nr): eintrag}})


def sprite_rendern(name, groesse, bau, mal=(0.86, 0.88, 0.98), figur=False):
    """Einzelnes Bild auf dem Boden, um die Bildmitte. Gibt ein Bild zurück."""
    import ansicht
    from formen import szene

    import stil

    sc = szene(48)
    grafikkarte(sc)
    if figur:
        ansicht.kamera_figur(groesse)
    else:
        ansicht.kamera_boden(groesse)
    bau()
    pfad = ARBEIT / "sprites" / f"{name}.png"
    stil.rendern(str(pfad), groesse)
    a = np.asarray(Image.open(pfad).convert("RGBA"), np.float32) / 255
    return malen.als_bild(a[..., :3] * np.array(mal, np.float32), a[..., 3])


def sprites():
    """Bauplatz, Falle, Decke und Lampenschein in einem Atlas."""
    import kulisse as ku
    from packen import atlas, teil_schreiben

    bilder = {
        "bauplatz": sprite_rendern("bauplatz", (200, 176), ku.bauplatz, (0.78, 0.8, 0.9)),
        "falle": sprite_rendern("falle", (128, 112), ku.falle),
        "decke": sprite_rendern("decke", (376, 312), ku.kuscheldecke, (0.76, 0.78, 0.9)),
        "lampenschein": schein_bild(),
    }
    pfade = atlas("karten/zeug", bilder, 90)
    assert len(pfade) == 1
    teil_schreiben("karten", {"sprites": {n: {"atlas": pfade[0], "frames": [n], "fps": 0, "loop": False} for n in bilder}})


RAD = (598, 196, 0.66)  # Mühlrad auf Karte 6: Fuss und Grösse. Es fehlt im Kartenbild, weil es sich als Sprite dreht


def wasser_glanz(nr, anzahl):
    """Glanzstreifen, die den Bach hinunterziehen: Bildfolge in halber Auflösung (1 Bildpixel = 1 Weltpixel).

    Jeder Streifen wandert ein Stück mit der Strömung, blendet dabei ein und aus und beginnt wieder vorn. So schliesst sich die Folge.
    """
    ordner = ARBEIT / f"karte{nr:02d}"
    k = Karte(nr)
    linie, breite = (bach5 if nr == 5 else bach6)()
    d, s = linie_abstand(linie)
    e = breite - d
    if nr == 6:
        for x, y in k.plaetze:
            e = np.minimum(e, kreis(x, y) - 48)
    frei = 1 - lade_farbe(ordner / "farbe_grund.png")[..., 3]
    deckt = stufe(e, 3, 8) * frei
    nass = deckt > 0.01
    quer, s, deckt = (d * np.sign((X - 500) if nr == 5 else (Y - 215)))[nass], s[nass], deckt[nass]
    r = np.random.default_rng(nr)
    # Ein Streifen je rund 380 Weltpixel² Wasser: Strecke, Lage quer, halbe Länge, halbe Breite, Beginn, Kraft
    streifen = [(r.uniform(s.min(), s.max()), r.uniform(quer.min(), quer.max()), r.uniform(9, 21), r.uniform(0.7, 1.25), r.random(), r.uniform(0.6, 1)) for _ in range(int((s.max() - s.min()) * (quer.max() - quer.min()) / 380))]
    weit = 6.5 * anzahl  # Weg eines Streifens je Durchlauf, rund 58 Weltpixel in der Sekunde
    bilder = {}
    for i in range(anzahl):
        m = np.zeros_like(s)
        for ort, q, lang, dick, beginn, kraft in streifen:
            t = (i / anzahl + beginn) % 1
            u = (s - ort - weit * (t - 0.5)) / lang
            da = np.abs(u) < 1
            v = np.abs(quer[da] - q - 1.6 * np.sin(s[da] / 17 + q)) / (dick * np.sqrt(1 - u[da] ** 2) + 0.05)
            m[da] = np.maximum(m[da], stufe(v, 1.25, 0.6) * kraft * math.sin(math.pi * t) ** 0.7)
        a = np.zeros((H, B), np.float32)
        a[nass] = m * deckt * 0.8
        bilder[f"wasser{nr}_{i}"] = malen.als_bild(np.broadcast_to(f("#d8f2f4"), (H, B, 3)), a).resize((1200, 540), Image.BOX)
    return bilder


def bewegung():
    """Bachglanz für Karte 5 und 6 und das drehende Mühlrad. Braucht die fertigen Karten im Arbeitsverzeichnis."""
    import kulisse as ku
    from packen import atlas, teil_schreiben, webp

    eintrag = {}
    for nr, n in ((5, 12), (6, 8)):
        bilder = wasser_glanz(nr, n)
        pfade = atlas(f"karten/wasser{nr}", bilder, 70)
        assert len(pfade) == 1
        eintrag[f"wasser{nr}"] = {"atlas": pfade[0], "frames": list(bilder), "fps": 9, "loop": True}
    # Rad im Licht der Karte: Der Fuss liegt 180 Bildpixel unter dem oberen Rand, waagrecht mittig
    b, h = 200, 240
    x0, y0 = 2 * RAD[0] - b // 2, 2 * RAD[1] - h // 2 - 60
    licht = lade_licht(ARBEIT / "karte06" / "licht_grund.npy")[y0 : y0 + h, x0 : x0 + b, :3]
    farbton = licht.mean((0, 1)) * 0.82
    raeder = {}
    for i in range(8):
        def bau(i=i):
            with ku.gruppe((0, 0, 0), groesse=ku.HOCH):
                with ku.gruppe(groesse=RAD[2]):
                    ku.muehlrad(-7.5 * i)
        im = sprite_rendern(f"rad{i}", (b, h + 120), bau, (1, 1, 1)).crop((0, 0, b, h))
        a = np.asarray(im, np.float32) / 255
        q = malen.beleuchten(a[..., :3], np.broadcast_to(farbton, (h, b, 3)).astype(np.float32), dict(schein=0))
        raeder[f"muehlrad_{i}"] = malen.als_bild(q, a[..., 3])
    pfade = atlas("karten/muehlrad", raeder, 88)
    eintrag["muehlrad"] = {"atlas": pfade[0], "frames": list(raeder), "fps": 8, "loop": True}
    teil_schreiben("karten", {"sprites": eintrag})
    # Die Vorschau zeigt das Rad stehend
    im = Image.open(ARBEIT / "probe06.png").convert("RGB")
    im.paste(raeder["muehlrad_0"], (x0, y0), raeder["muehlrad_0"])
    im.save(ARBEIT / "probe06_rad.png")
    webp(im.crop((240, 0, 2160, H)).resize((512, 288), Image.LANCZOS), "karten/karte06_klein", 80)


def blatt():
    """Kontrollblatt docs/referenz/karten-blatt.png aus den fertigen Dateien, mit Bauplätzen und brennenden Lampen."""
    from packen import ASSETS

    m = json.loads((ASSETS / "teile" / "karten.json").read_text())
    zeug = json.loads((ASSETS / m["sprites"]["bauplatz"]["atlas"]).read_text())
    q = zeug["frames"]["bauplatz"]
    r, v = q["frame"], q["spriteSourceSize"]
    platz = Image.open(ASSETS / "karten" / zeug["meta"]["image"]).convert("RGBA").crop((r["x"], r["y"], r["x"] + r["w"], r["y"] + r["h"]))
    aus = Image.new("RGB", (2 * 960 + 24, 5 * 440 + 8), "#14181c")
    for nr in BAU:
        if nr > 10:
            continue
        e, k = m["karten"][str(nr)], Karte(nr)
        k.lampen = [(p["x"], p["y"]) for p in e["lampen"]]
        teile = {}
        for art in ("grund", "vorn"):
            if art in e:
                teile[art] = Image.new("RGBA", (B, H))
                for i, pfad in enumerate(e[art]):
                    teile[art].paste(Image.open(ASSETS / pfad).convert("RGBA"), (i * 1200, 0))
        for x, y in k.plaetze:
            teile["grund"].alpha_composite(platz, (int(2 * x - q["sourceSize"]["w"] / 2 + v["x"]), int(2 * y - q["sourceSize"]["h"] / 2 + v["y"])))
        if nr == 6:
            rad = json.loads((ASSETS / m["sprites"]["muehlrad"]["atlas"]).read_text())
            w = rad["frames"]["muehlrad_0"]
            r_, v_ = w["frame"], w["spriteSourceSize"]
            stand = Image.open(ASSETS / "karten" / rad["meta"]["image"]).convert("RGBA").crop((r_["x"], r_["y"], r_["x"] + r_["w"], r_["y"] + r_["h"]))
            teile["grund"].alpha_composite(stand, (2 * RAD[0] - 100 + v_["x"], 2 * RAD[1] - 180 + v_["y"]))
        im = mit_licht(k, teile["grund"], teile.get("vorn")).resize((960, 432), Image.LANCZOS)
        i = nr - 1
        aus.paste(im, (8 + i % 2 * 968, 8 + i // 2 * 440))
    ziel = WURZEL / "docs" / "referenz" / "karten-blatt.png"
    aus.quantize(200, dither=Image.Dither.FLOYDSTEINBERG).save(ziel, optimize=True)


def main():
    from pruefen import lampen_im_platz

    wahl = [a for a in sys.argv[1:] if not a.startswith("-")] or [*map(str, BAU), "sprites", "bewegung", "blatt"]
    grob, nur_malen, linien = ("--" + n in sys.argv for n in ("grob", "malen", "linien"))
    for teil in wahl:
        if not teil.isdigit():
            {"sprites": sprites, "bewegung": bewegung, "blatt": blatt}[teil]()
            continue
        nr = int(teil)
        if not nur_malen:
            karte_rendern(nr, grob)
        else:
            KULISSEN.clear()
            kulissen()
        k, grund, vorn = zusammensetzen(nr)
        print(f"karte {nr}: Weg verdeckt {k.verdeckt:.1%}, Plätze {k.platz_verdeckt:.1%}, Lampen {len(k.lampen)}", flush=True)
        if linien:
            linienbild(k, grund).save(ARBEIT / f"linien{nr:02d}.png")
        mit_licht(k, grund, vorn).save(ARBEIT / f"probe{nr:02d}.png")
        if not grob:
            assert len(k.lampen) == 20, f"Karte {nr}: {len(k.lampen)} statt 20 Lampen"
            zu = lampen_im_platz(k.lampen, k.plaetze)
            assert not zu, f"Karte {nr}: Posten verdecken Lampen (Lampe, Platz) {zu}"
            speichern(nr, k, grund, vorn)


if __name__ == "__main__":
    main()
