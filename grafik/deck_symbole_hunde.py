"""Symbole der Etappe 2: Mechaniken und Talente der sechs anderen Hunde, neue Relikte, Leckerli und Gebiete.

Hängt sich in deck_symbole.SYMBOLE ein, gerendert wird über deck.py. Es gelten dieselben Regeln: eine Form, eine Hauptfarbe,
lesbar bei 24 Pixeln. Was zusammen auf dem Schirm steht, darf nicht dieselbe Grundform und Farbe haben.
"""
import math

import fundstuecke as F
import symbole as S
from deck_symbole import (
    BLAU, GOLD, GRUEN, ROT, absicht_schutz, belag, form, karte, pfeil, plus, stachelkugel, zahnrad_umriss, ziffer_zwei,
)
from formen import TAU, gruppe, kiste, klumpen, kugel, polster, ring, rohr, stern_umriss, stoff, zylinder
from fundstuecke import blase, blitz, bogen, note, strahlen, strich, tennisball
from symbole import L, flach, glanz, kreis_umriss, pfote, schild_umriss, tropfen, tropfen_umriss

HOLZ, STEIN, EIS, STAHL, DUNKEL, ERDE = "#c98a4a", "#98a0aa", "#8fdcfa", "#c3ccd6", "#2a1d1c", "#8a5a34"


def bunter_ball(x, z, r, farbe, y=0.0):
    kugel((x, y, z), r, stoff(farbe, schatten=0.78), linie=L)
    glanz(x - r * 0.35, z + r * 0.4, r * 0.13, r * 0.26, 45, y - r - 0.01)


def flamme(g=1.0, x=0.0, z=0.0, y=0.0):
    p = [(0.0, 0.34), (0.06, 0.18), (0.13, 0.24), (0.25, 0.03), (0.22, -0.17), (0.1, -0.28), (-0.1, -0.28), (-0.22, -0.17), (-0.25, 0.05), (-0.13, 0.16), (-0.08, 0.08)]
    form(p, "#ff7a2e", 0.05, x, z, y, g=g, rund=0)
    belag([(a * 0.62, b * 0.62 - 0.07) for a, b in p], "#ffe27a", x, z, y - 0.05, g)


def berg_umriss():
    return [(-0.33, -0.24), (-0.13, 0.12), (-0.05, 0.03), (0.09, 0.27), (0.33, -0.24)]


def eisblock(farbe=EIS):
    """Würfel aus Eis, schräg von oben."""
    form([(-0.27, 0.13), (-0.27, -0.2), (0, -0.31), (0.27, -0.2), (0.27, 0.13), (0, 0.27)], farbe, 0.08, rund=0.01, schatten=0.9)
    belag([(-0.23, 0.13), (0, 0.035), (0.23, 0.13), (0, 0.235)], "#e4f8ff", y=-0.05)
    belag([(0.02, 0.0), (0.24, 0.095), (0.24, -0.18), (0.02, -0.27)], "#58b4e4", y=-0.05)


# --- Mechaniken -----------------------------------------------------------------------------------


def frost():
    """Blaue Scheibe mit Flocke."""
    kugel((0, 0, 0), (0.29, 0.06, 0.29), stoff("#2f86d8", schatten=0.8), linie=L)
    F.flocke(0, 0, 0.21, -0.09, "#ffffff", 0.027)


def eingefroren():
    """Zahnrad im Eisblock."""
    eisblock()
    with gruppe((-0.005, -0.1, -0.06)):
        belag(zahnrad_umriss(0.165), "#33465a", y=0)
        belag(kreis_umriss(0.06), "#e4f8ff", y=-0.02)
    strich([(-0.21, 0.05), (-0.21, -0.1)], 0.016, "#ffffff", -0.1, 0)


def ball():
    """Roter Ball mit hellem Band: Der Tennisball ist schon ein Relikt."""
    kugel((0, 0, 0), 0.28, stoff("#ff5a4a", schatten=0.8), linie=L)
    strich([(-0.262, -0.02), (-0.13, -0.075), (0, -0.09), (0.13, -0.075), (0.262, -0.02)], 0.045, "#fff4dc", -0.27, 0, je=4)
    glanz(-0.1, 0.13, 0.03, 0.065, 45, -0.3)


def echo_form(farbe="#b06cf0", x=0.0):
    note(x - 0.13, -0.13, 1.45, farbe)
    for r in (0.13, 0.25):
        strich(bogen(x + 0.03, -0.02, r, -42, 42, 8), 0.03, "#e6d0fb", 0.0)


def echo():
    """Note, die nachhallt."""
    echo_form()


def erdhuegel(y=0.0):
    form([(-0.33, -0.2), (-0.25, -0.05), (-0.13, 0.1), (0, 0.15), (0.13, 0.1), (0.25, -0.05), (0.33, -0.2), (0.2, -0.25), (-0.2, -0.25)], ERDE, 0.1, y=y, rund=0.02)
    for x, z in ((-0.1, 0.02), (0.08, 0.05), (-0.17, -0.12), (0.18, -0.1), (0.02, -0.12)):
        kugel((x, y - 0.06, z), (0.032, 0.01, 0.024), flach("#c08a58"), linie=0)


def huegel():
    """Frischer Erdhügel, ein Knochen schaut heraus."""
    with gruppe((0.03, 0.06, 0.15), (0, 62, 0), 0.62):
        S.knochen_symbol()
    erdhuegel(-0.02)


def unbeirrbar():
    """Schild, der vorwärts drängt."""
    absicht_schutz()
    pfeil(0, 0.01, 1.35, "#ffffff", 90)


def spielstunde():
    """Ball, der billiger wird."""
    with gruppe((-0.06, 0, 0.05), groesse=0.86):
        ball()
    pfeil(0.17, -0.12, 1.15, GRUEN, 180, -0.35)


def vorsingen():
    """Mikrofon."""
    with gruppe((0, 0, 0), (0, 35, 0)):
        rohr([(0, 0, -0.33), (0, 0, 0.05)], [0.045, 0.075], stoff("#4a4480"), linie=L, je=1)
        kugel((0, -0.02, 0.17), 0.14, stoff("#d8b4ff", schatten=0.75), linie=L)
        strich([(-0.13, 0.13), (0.13, 0.13)], 0.022, GOLD, -0.16, 0)


def bergecho():
    """Berg, der antwortet."""
    form([(x * 0.86 - 0.05, z * 0.86 - 0.06) for x, z in berg_umriss()], "#7a62c0", 0.08, rund=0.008)
    belag([(-0.055, 0.015), (0.027, 0.17), (0.105, 0.0), (0.05, 0.03), (0.02, -0.02), (-0.015, 0.035)], "#ffffff", y=-0.06)
    for r in (0.12, 0.21):
        strich(bogen(0.06, 0.13, r, 5, 80, 8), 0.026, "#e6d0fb", 0.03)


# --- Talente: Gaius ---------------------------------------------------------------------------------


def uebergewicht():
    """Eisengewicht."""
    ring((0, 0.02, 0.19), 0.085, 0.034, stoff("#6a7482"), dreh=(90, 0, 0), linie=L)
    form([(-0.17, 0.14), (0.17, 0.14), (0.29, -0.28), (-0.29, -0.28)], "#5a6472", 0.14, rund=0.03, schatten=0.7)
    pfote("#ffd35a", 0, -0.09, 0.72, -0.12, 0)


def schwerpunkt():
    """Sockel aus drei Steinen, darunter die Linie, bis zu der er hält."""
    for x, z in ((-0.155, -0.12), (0.155, -0.12), (0, 0.13)):
        kiste((x, 0, z), (0.3, 0.12, 0.24), stoff("#a8b0ba" if z > 0 else "#8a93a0", schatten=0.74), rund=0.03, linie=L)
    strich([(-0.32, -0.29), (0.32, -0.29)], 0.03, GOLD)


def igelfell():
    """Igel."""
    n = 11
    p = []
    for i in range(2 * n + 1):
        w, r = math.radians(200 - 200 * i / (2 * n)), 0.31 if i % 2 else 0.22
        p.append((0.05 + r * math.cos(w), -0.08 + r * math.sin(w)))
    form([*p, (0.2, -0.22), (-0.16, -0.22)][::-1], "#7a4e30", 0.08, rund=0, spitz=True)
    form([(-0.33, -0.14), (-0.2, 0.03), (-0.08, 0.05), (-0.02, -0.08), (-0.06, -0.22), (-0.22, -0.22)], "#f0cfa0", 0.06, y=-0.05, rund=0.02)
    kugel((-0.325, -0.1, -0.135), 0.037, flach(DUNKEL), linie=0)
    kugel((-0.17, -0.1, -0.06), 0.026, flach(DUNKEL), linie=0)


def nachtragend():
    """Schild mit Pflaster: Jeder Treffer wird vermerkt."""
    absicht_schutz()
    for w in (45, -45):
        with gruppe((0, -0.09 - (0.02 if w < 0 else 0), 0.02), (0, w, 0)):
            kiste((0, 0, 0), (0.36, 0.03, 0.12), stoff("#ffd9a8", schatten=0.9), rund=0.014, linie=L * 0.7)
    kiste((0, -0.14, 0.02), (0.09, 0.02, 0.09), flach("#fff6e8"), rund=0.009, linie=0)


def denkmal():
    """Goldene Pfote auf einem Sockel."""
    pfote(GOLD, 0, 0.13, 0.86)
    form([(-0.14, -0.04), (0.14, -0.04), (0.17, -0.24), (-0.17, -0.24)], "#b4bcc6", 0.12, y=-0.03, rund=0.01)
    kiste((0, -0.03, -0.28), (0.46, 0.14, 0.09), stoff("#8a93a0"), rund=0.015, linie=L)


def miese_laune():
    """Gewitterwolke mit Gesicht."""
    klumpen([(-0.17, 0, -0.03, 0.14), (-0.06, 0, 0.1, 0.16), (0.12, 0, 0.09, 0.15), (0.2, 0, -0.04, 0.13), (0.0, 0, -0.07, (0.24, 0.1, 0.12))], stoff("#b8404a", schatten=0.76), koernung=0.013, linie=L)
    for s in (-1, 1):
        strich([(s * 0.16, 0.1), (s * 0.045, 0.03)], 0.026, DUNKEL, -0.22, 0)
        kugel((s * 0.095, -0.22, -0.025), (0.034, 0.01, 0.034), flach("#ffffff"), linie=0)
    strich([(-0.08, -0.13), (0, -0.1), (0.08, -0.13)], 0.022, DUNKEL, -0.22, 0, je=4)


# --- Talente: Hera ----------------------------------------------------------------------------------


def warmgespielt():
    """Ball in Flammen."""
    flamme(1.05, 0, 0.03, 0.05)
    tennisball(0, -0.11, 0.17, -0.08)


def ballbesitz():
    """Ball vor dem Schild."""
    absicht_schutz()
    tennisball(0, 0.0, 0.16, -0.06)


def hamsterbacken():
    """Hamster mit vollen Backen."""
    for s in (-1, 1):
        kugel((s * 0.16, 0.03, 0.22), (0.075, 0.04, 0.075), stoff("#d98a3e"), linie=L)
    klumpen([(0, 0, 0.09, (0.21, 0.09, 0.17)), (-0.18, 0, -0.1, (0.16, 0.09, 0.15)), (0.18, 0, -0.1, (0.16, 0.09, 0.15)), (0, 0, -0.1, (0.16, 0.09, 0.15))], stoff("#eda552", schatten=0.82), koernung=0.013, linie=L)
    for s in (-1, 1):
        kugel((s * 0.19, -0.09, -0.11), (0.105, 0.02, 0.1), flach("#ffe4bc"), linie=0)
        kugel((s * 0.085, -0.12, 0.1), (0.03, 0.01, 0.038), flach(DUNKEL), linie=0)
    kugel((0, -0.13, 0.0), (0.035, 0.01, 0.025), flach("#e8607a"), linie=0)
    kiste((0, -0.12, -0.085), (0.075, 0.02, 0.09), flach("#ffffff"), rund=0.009, linie=L * 0.5)


def siebzehn_baelle():
    """Ein Haufen Bälle."""
    farben = ("#ff5a4a", "#cfe83c", BLAU, "#ffb02e", "#e86ac0", "#48c8b0")
    for i, (x, z) in enumerate(((-0.21, -0.17), (0.0, -0.17), (0.21, -0.17), (-0.105, 0.01), (0.105, 0.01), (0, 0.19))):
        bunter_ball(x, z, 0.115, farben[i], -0.01 * i)


# --- Talente: Yuki ----------------------------------------------------------------------------------


def undicht():
    """Tropfender Hahn."""
    m = stoff(STAHL, schatten=0.72, licht=0.3)
    rohr([(0.32, 0, 0.09), (-0.02, 0, 0.09), (-0.14, 0, 0.06), (-0.16, 0, -0.05)], 0.07, m, linie=L)
    rohr([(0.08, 0, 0.1), (0.08, 0, 0.24)], 0.035, m, linie=L, je=1)
    rohr([(-0.03, 0, 0.26), (0.19, 0, 0.26)], 0.042, stoff(ROT), linie=L, je=1)
    tropfen(-0.16, -0.25, 0.075)


def wanne(farbe="#f4f8fc"):
    form([(-0.32, 0.0), (0.32, 0.0), (0.26, -0.2), (0.18, -0.25), (-0.18, -0.25), (-0.26, -0.2)], farbe, 0.12, y=-0.04, rund=0.02, schatten=0.8)
    for s in (-1, 1):
        kugel((s * 0.17, 0, -0.29), 0.04, stoff(GOLD), linie=L)


def schaumbad():
    """Wanne voller Schaum."""
    for x, z, r in ((-0.2, 0.06, 0.09), (0.02, 0.15, 0.11), (0.2, 0.07, 0.09), (-0.1, 0.09, 0.1), (0.1, 0.07, 0.09)):
        blase(x, z, r, 0.02)
    wanne()


def glatt():
    """Bananenschale."""
    gelb = stoff("#ffd42e", schatten=0.78)
    for p in ([(0, 0.12), (-0.16, 0.09), (-0.27, -0.06), (-0.31, -0.2)], [(0, 0.12), (0.16, 0.09), (0.27, -0.06), (0.31, -0.2)], [(0, 0.12), (-0.03, 0.02), (-0.05, -0.12), (0.0, -0.26)]):
        rohr([(x, 0, z) for x, z in p], [0.05, 0.085, 0.07, 0.015], gelb, linie=L, spitz=True)
    rohr([(0, -0.02, 0.1), (0.02, -0.02, 0.29)], [0.075, 0.036], gelb, linie=L, je=1)
    kugel((0.022, -0.04, 0.3), (0.04, 0.04, 0.025), flach("#6a4a20"), linie=0)


def hochspannung():
    """Warndreieck mit Blitz."""
    form([(0, 0.3), (-0.34, -0.27), (0.34, -0.27)], "#ffc81e", 0.08, rund=0.03)
    belag([(0, 0.2), (-0.245, -0.215), (0.245, -0.215)], "#2a2a34", y=-0.05)
    blitz(0, -0.075, 1.0, -0.1)


def ueberschaeumen():
    """Zuber, der überschäumt."""
    form([(-0.2, 0.06), (0.2, 0.06), (0.16, -0.3), (-0.16, -0.3)], "#2f78d0", 0.14, rund=0.02)
    klumpen([(-0.2, 0, 0.07, 0.09), (-0.08, 0, 0.17, 0.11), (0.08, 0, 0.18, 0.11), (0.2, 0, 0.08, 0.09), (0.0, 0, 0.07, 0.11), (-0.2, 0, -0.07, 0.06), (0.17, 0, -0.03, 0.06), (0.19, 0, -0.14, 0.045)], stoff("#f2fbff", schatten=0.86), koernung=0.013, ort=(0, -0.07, 0), linie=L)


# --- Talente: Ivy -----------------------------------------------------------------------------------


def frostschutz():
    """Schild aus Eis."""
    u = schild_umriss(0.52, 0.6)
    form(u, "#dff6ff", schatten=0.85)
    belag([(x * 0.78, z * 0.78) for x, z in u], "#6cc4f0", y=-0.05)
    F.flocke(0, 0.03, 0.16, -0.09, "#ffffff", 0.024)


def ewiges_eis():
    """Eisberg: Das meiste liegt unter Wasser."""
    form([(-0.25, 0.0), (-0.16, 0.16), (-0.06, 0.14), (0.04, 0.31), (0.17, 0.13), (0.25, 0.0)], "#f4fcff", 0.08, schatten=0.86, rund=0)
    form([(-0.3, 0.0), (0.3, 0.0), (0.2, -0.17), (0.05, -0.32), (-0.13, -0.23)], "#4fb2e6", 0.08, rund=0)
    belag([(0.02, 0.0), (0.05, 0.27), (0.15, 0.11), (0.21, 0.02)], "#b8e6fa", y=-0.05)
    strich([(-0.34, 0.0), (0.34, 0.0)], 0.022, "#1f5f9c", -0.06, 0)


def bruchkante():
    """Eisscholle, mitten durchgebrochen."""
    riss = [(0.04, 0.27), (-0.05, 0.1), (0.06, 0.0), (-0.04, -0.12), (0.03, -0.27)]
    form([*[(x - 0.05, z) for x, z in riss], (-0.24, -0.19), (-0.3, 0.05), (-0.2, 0.23)], EIS, 0.08, rund=0, dreh=-5, schatten=0.88)
    form([*[(x + 0.05, z) for x, z in reversed(riss)], (0.22, 0.24), (0.31, 0.02), (0.23, -0.2)], "#5ab8ea", 0.08, rund=0, dreh=5, schatten=0.88)


# --- Talente: Ava -----------------------------------------------------------------------------------


def publikum():
    """Drei Köpfe von hinten."""
    for x, z, g, f in ((-0.18, 0.04, 0.95, "#d9843e"), (0.18, 0.04, 0.95, "#f0dcb4"), (0, -0.1, 1.15, "#7a62c0")):
        y = -0.1 if x == 0 else 0
        for s in (-1, 1):
            form([(s * a, b) for a, b in ((0.02, 0.09), (0.13, 0.0), (0.12, 0.2))][::s], f, 0.05, x, z, y + 0.02, g=g, rund=0.01)
        kugel((x, y, z), (0.135 * g, 0.05, 0.13 * g), stoff(f), linie=L)
        kiste((x, y + 0.01, z - 0.15 * g), (0.24 * g, 0.05, 0.12 * g), stoff(f), rund=0.02, linie=L)


def stimmgabel():
    m = stoff("#d4dce6", schatten=0.72, licht=0.3)
    with gruppe((0, 0, 0), (0, 24, 0)):
        rohr([(px, 0, pz) for px, pz in ((-0.1, 0.32), (-0.1, 0.05), (-0.06, -0.04), (0, -0.06), (0.06, -0.04), (0.1, 0.05), (0.1, 0.32))], 0.042, m, linie=L, je=4)
        rohr([(0, 0, -0.07), (0, 0, -0.32)], 0.042, m, linie=L, je=1)
        for s in (-1, 1):
            strich(bogen(s * 0.1, 0.2, 0.11, 90 - s * 90 - 35, 90 - s * 90 + 35, 6), 0.022, "#e6d0fb", 0.02)


def mehrstimmig():
    """Drei Noten in drei Farben."""
    for x, z, f in ((-0.2, -0.14, "#ff7ab0"), (-0.01, -0.02, "#b06cf0"), (0.17, -0.2, "#4fc0e8")):
        note(x, z, 1.15, f)


def doppelecho():
    """Echo mal zwei."""
    with gruppe((0, 0.05, 0.02)):
        echo_form()
    ziffer_zwei(0.17, -0.17, 0.95, GOLD, -0.2)


def grosse_buehne():
    """Bühne mit Vorhang."""
    kiste((0, 0.04, 0.02), (0.56, 0.05, 0.5), stoff("#ffe9a0", matt=True), rund=0.01, linie=L)
    belag(stern_umriss(0.13, 0.06), GOLD, 0, 0.0, 0.0)
    for s in (-1, 1):
        form([(s * x, z) for x, z in ((0.05, 0.25), (0.3, 0.25), (0.31, -0.22), (0.2, -0.22), (0.18, 0.0))][::s], "#d8283c", 0.07, y=-0.04, rund=0.01)
    kiste((0, -0.06, 0.255), (0.66, 0.1, 0.09), stoff("#a81c34"), rund=0.02, linie=L)
    kiste((0, -0.06, -0.26), (0.68, 0.12, 0.09), stoff(HOLZ), rund=0.015, linie=L)


# --- Talente: Tschiggi, alle ------------------------------------------------------------------------


def tiefer_graben():
    """Loch, in das ein Pfeil zeigt."""
    kugel((0, 0.02, -0.16), (0.32, 0.05, 0.14), stoff(ERDE), linie=L)
    kugel((0, -0.05, -0.15), (0.22, 0.02, 0.085), flach("#2e1c14"), linie=0)
    pfeil(0, 0.07, 1.55, "#ffb02e", 180, -0.12)


def stollen():
    """Stolleneingang mit Balken."""
    form([(-0.33, -0.27), (-0.28, 0.05), (-0.12, 0.25), (0.12, 0.25), (0.28, 0.05), (0.33, -0.27)], "#8f6a48", 0.06, rund=0.02)
    belag([(-0.15, -0.26), (0.15, -0.26), (0.15, 0.06), (-0.15, 0.06)], "#1d1512", y=-0.04)
    for s in (-1, 1):
        kiste((s * 0.17, -0.06, -0.09), (0.075, 0.06, 0.36), stoff("#e0a35a"), rund=0.012, linie=L * 0.8)
    kiste((0, -0.08, 0.1), (0.48, 0.07, 0.085), stoff("#e0a35a"), rund=0.012, linie=L * 0.8)


def erdarbeiten():
    """Bauhelm."""
    gelb = stoff("#ffc21e", schatten=0.78)
    form([*bogen(0, -0.1, 0.25, 0, 180, 16)], "#ffc21e", 0.12, rund=0.015, schatten=0.78)
    kiste((0, -0.05, -0.13), (0.66, 0.14, 0.085), gelb, rund=0.035, linie=L)
    strich([(0, -0.05), (0, 0.15)], 0.036, "#fff0a8", -0.09, 0)
    for s in (-1, 1):
        strich([(s * 0.12, -0.05), (s * 0.1, 0.09)], 0.022, "#fff0a8", -0.09, 0)


def zeitkapsel():
    """Sanduhr."""
    for z in (-0.27, 0.27):
        kiste((0, 0, z), (0.42, 0.12, 0.085), stoff(HOLZ), rund=0.02, linie=L)
    form([(-0.15, 0.24), (0.15, 0.24), (0.13, 0.11), (0.03, 0.0), (0.13, -0.11), (0.15, -0.24), (-0.15, -0.24), (-0.13, -0.11), (-0.03, 0.0), (-0.13, 0.11)][::-1], "#dff4fb", 0.06, rund=0.005)
    belag([(-0.1, 0.1), (0.1, 0.1), (0.0, 0.0)], "#ffb02e", y=-0.05)
    belag([(-0.12, -0.21), (0.12, -0.21), (0.1, -0.14), (0, -0.08), (-0.1, -0.14)], "#ffb02e", y=-0.05)


def jagdfieber():
    """Angebissenes Zahnrad."""
    p = [(x, z) for x, z in zahnrad_umriss(0.3, 9) if math.hypot(x - 0.24, z - 0.2) > 0.2]
    i = max(range(len(p)), key=lambda k: math.dist(p[k], p[k - 1]))
    p = p[i:] + p[:i]
    w0, w1 = (math.degrees(math.atan2(q[1] - 0.2, q[0] - 0.24)) % 360 for q in (p[-1], p[0]))
    biss = []
    for k in range(1, 8):
        w = math.radians(w0 + (w1 - w0) * k / 8)
        r = 0.2 if k % 2 else 0.155
        biss.append((0.24 + r * math.cos(w), 0.2 + r * math.sin(w)))
    form([*p, *biss], "#e8583a", 0.08, rund=0, schatten=0.8)
    belag(kreis_umriss(0.085), "#22303c", -0.05, -0.05, -0.05)
    for x, z, r in ((0.19, 0.2, 0.036), (0.28, 0.12, 0.026), (0.26, 0.28, 0.026)):
        kugel((x, 0, z), r, flach("#ffb07a"), linie=L * 0.7)


# --- Relikte: Gaius ---------------------------------------------------------------------------------


def breites_halsband():
    """Breites Lederband mit Nieten."""
    ring((0, 0.05, 0.05), 0.25, 0.03, stoff("#5a3420"), dreh=(68, 0, 0), linie=L)
    form([(-0.32, 0.08), (-0.18, -0.02), (0, -0.05), (0.18, -0.02), (0.32, 0.08), (0.31, -0.13), (0.17, -0.24), (0, -0.27), (-0.17, -0.24), (-0.31, -0.13)][::-1], "#a85a2c", 0.1, y=-0.05, rund=0.015)
    for x, z in ((-0.24, -0.06), (-0.12, -0.13), (0, -0.155), (0.12, -0.13), (0.24, -0.06)):
        kugel((x, -0.12, z), 0.042, stoff("#ffd35a"), linie=L * 0.6)


def tuerstopper():
    """Holzkeil unter der Tür."""
    kiste((0.13, 0.05, 0.08), (0.3, 0.06, 0.5), stoff("#6fb0c8"), rund=0.012, linie=L)
    kugel((0.05, -0.02, 0.08), 0.034, stoff(GOLD), linie=L * 0.8)
    form([(-0.34, -0.29), (0.28, -0.29), (0.28, -0.07)], "#f0903a", 0.12, y=-0.07, rund=0.015)
    strich([(-0.34, -0.31), (0.33, -0.31)], 0.02, "#fff0c0", 0.03)


def sandsack():
    """Boxsack an der Kette."""
    for z in (0.3, 0.23):
        ring((0, 0, z), 0.034, 0.014, stoff(STAHL), dreh=(90, 0, 0), linie=L * 0.8)
    for s in (-1, 1):
        strich([(0, 0.21), (s * 0.12, 0.12)], 0.016, STAHL, 0)
    kiste((0, 0, -0.1), (0.32, 0.2, 0.44), stoff("#d8b070", schatten=0.76), rund=0.08, linie=L)
    for z in (0.02, -0.21):
        kiste((0, -0.08, z), (0.325, 0.06, 0.06), flach("#8a5a2c"), rund=0.01, linie=0)
    pfote("#8a5a2c", 0, -0.09, 0.42, -0.13, 0)


def igelkissen():
    """Kissen voller Stacheln."""
    for i in range(12):
        w = TAU * i / 12
        with gruppe((0.24 * math.cos(w) * 1.1, 0.02, 0.19 * math.sin(w)), (0, 90 - math.degrees(w), 0)):
            form([(-0.045, 0), (0.045, 0), (0, 0.13)], "#fff0d0", 0.04, rund=0, spitz=True)
    polster((0, 0, 0), (0.58, 0.18, 0.44), stoff("#3fa870", schatten=0.78), ecken=0.55, linie=L)
    for x, z in ((-0.13, 0.06), (0.0, 0.08), (0.13, 0.06), (-0.07, -0.05), (0.07, -0.05)):
        form([(-0.03, -0.03), (0.03, -0.03), (0, 0.055)], "#fff0d0", 0.02, x, z, -0.12, linie=L * 0.6, rund=0, spitz=True)


def grundstein():
    """Behauener Stein mit Pfote."""
    kiste((0, 0, 0), (0.58, 0.14, 0.42), stoff(STEIN, schatten=0.74), rund=0.03, linie=L)
    belag([(-0.23, -0.15), (0.23, -0.15), (0.23, 0.15), (-0.23, 0.15)], "#c4cad2", y=-0.075)
    pfote("#5a6472", 0, 0.01, 0.62, -0.1, 0)
    for x in (-0.24, 0.0, 0.24):
        form([(-0.05, 0), (0.05, 0), (0.0, 0.1)], GRUEN, 0.05, x, -0.27, -0.1, rund=0, linie=L * 0.7, spitz=True)


def stossstange():
    """Verchromte Stossstange mit Scheinwerfern."""
    for s in (-1, 1):
        kugel((s * 0.21, 0, 0.12), (0.105, 0.05, 0.105), stoff(STAHL), linie=L)
        kugel((s * 0.21, -0.05, 0.12), (0.07, 0.01, 0.07), flach("#fff0a0"), linie=0)
    kiste((0, 0, 0.12), (0.2, 0.06, 0.13), stoff(DUNKEL), rund=0.015, linie=L)
    kiste((0, -0.05, -0.09), (0.68, 0.12, 0.16), stoff("#dfe6ee", schatten=0.72, licht=0.4), rund=0.05, linie=L)
    kiste((0, -0.12, -0.07), (0.56, 0.01, 0.035), flach("#ffffff"), rund=0.004, linie=0)
    for s in (-1, 1):
        kiste((s * 0.15, -0.09, -0.11), (0.07, 0.1, 0.26), stoff(ROT), rund=0.03, linie=L)


# --- Relikte: Hera ----------------------------------------------------------------------------------


def ballnetz():
    """Netz voller Bälle."""
    for x, z, f in ((-0.1, -0.02, "#ff5a4a"), (0.1, -0.02, "#cfe83c"), (0, -0.17, BLAU)):
        bunter_ball(x, z, 0.125, f, 0.03)
    netz = "#fff4dc"
    for s in (-1, 1):
        strich([(0, 0.28), (s * 0.13, 0.13), (s * 0.24, -0.04), (s * 0.18, -0.22), (0, -0.32)], 0.017, netz, -0.12, L * 0.7, je=4)
        strich([(s * 0.13, 0.13), (-s * 0.05, -0.04), (-s * 0.2, -0.2)], 0.014, netz, -0.13, 0, je=3)
    ring((0, -0.1, 0.29), 0.05, 0.02, stoff(ROT), dreh=(90, 0, 0), linie=L)


def wurfarm():
    """Ballschleuder."""
    m = stoff("#3f7fe0", schatten=0.76)
    rohr([(-0.29, 0, -0.29), (-0.1, 0, -0.12), (0.03, 0, 0.0)], [0.055, 0.04, 0.045], m, linie=L)
    p = bogen(0.14, 0.12, 0.17, 225 - 110, 225 + 110, 14)
    rohr([(x, 0, z) for x, z in p], 0.04, m, linie=L, je=1)
    tennisball(0.14, 0.12, 0.135, -0.03)


def holzkiste(z=0.0):
    kiste((0, 0, z - 0.14), (0.6, 0.14, 0.3), stoff("#b87a42", schatten=0.76), rund=0.015, linie=L)
    for dz in (-0.075, 0.075):
        kiste((0, -0.07, z - 0.14 + dz), (0.58, 0.03, 0.115), stoff("#dc9c58"), rund=0.01, linie=L * 0.6)


def ballkiste():
    """Kiste, bis oben voll Bälle."""
    for x, z, f in ((-0.18, 0.06, "#cfe83c"), (0.18, 0.06, BLAU), (0.0, 0.1, "#ff5a4a")):
        bunter_ball(x, z, 0.125, f, 0.02)
    holzkiste()


def backentasche():
    """Bauchtasche, die nicht mehr zugeht."""
    bunter_ball(0, 0.12, 0.125, "#cfe83c", 0.03)
    strich([(-0.33, 0.12), (-0.24, 0.04)], 0.035, "#7a2f5c", 0.03)
    strich([(0.33, 0.12), (0.24, 0.04)], 0.035, "#7a2f5c", 0.03)
    form([(-0.27, 0.08), (0.27, 0.08), (0.28, -0.08), (0.16, -0.24), (-0.16, -0.24), (-0.28, -0.08)][::-1], "#e8559a", 0.13, y=-0.02, rund=0.03)
    strich([(-0.2, 0.0), (0.2, 0.0)], 0.022, "#fff0d8", -0.1, 0)
    kiste((0.17, -0.11, -0.045), (0.035, 0.02, 0.085), flach(GOLD), rund=0.009, linie=0)


def flutlicht():
    """Lichtmast."""
    rohr([(0, 0.02, 0.02), (0, 0.02, -0.33)], 0.032, stoff("#6a7482"), linie=L, je=1)
    kiste((0, 0, 0.14), (0.58, 0.08, 0.32), stoff("#4c5664"), rund=0.03, linie=L)
    for i in range(3):
        for k in range(2):
            kugel((-0.18 + 0.18 * i, -0.05, 0.215 - 0.15 * k), (0.066, 0.01, 0.06), flach("#fff3a0"), linie=0)


def ersatzball():
    """Eingepackter Ball mit Schleife."""
    kugel((0, 0, -0.04), 0.245, stoff("#ff8a2e", schatten=0.8), linie=L)
    strich([(0, 0.19), (0, -0.27)], 0.034, "#fff4dc", -0.25, 0)
    strich([(-0.235, -0.04), (0.235, -0.04)], 0.034, "#fff4dc", -0.25, 0)
    for s in (-1, 1):
        form([(0, 0), (s * 0.16, 0.1), (s * 0.17, -0.05)][::s], "#fff4dc", 0.05, 0, 0.21, -0.1, rund=0.015)
    kugel((0, -0.15, 0.215), 0.042, stoff("#fff4dc"), linie=L * 0.7)


# --- Relikte: Yuki ----------------------------------------------------------------------------------


def giesskanne():
    m = "#3fae6a"
    rohr([(px, 0.03, pz) for px, pz in bogen(0.14, 0.0, 0.17, 100, -80, 10)], 0.032, stoff("#2f8f52"), linie=L, je=1)
    rohr([(-0.05, 0.02, -0.16), (-0.27, 0.02, 0.12)], [0.055, 0.035], stoff(m), linie=L, je=1)
    form([(-0.12, 0.12), (0.16, 0.12), (0.19, -0.25), (-0.15, -0.25)], m, 0.14, rund=0.025)
    with gruppe((-0.28, -0.02, 0.15), (0, -40, 0)):
        kiste((0, 0, 0), (0.17, 0.1, 0.06), stoff("#ffd23a"), rund=0.015, linie=L)
    for x, z in ((-0.35, 0.02), (-0.31, -0.09), (-0.25, -0.0)):
        kugel((x, 0, z), 0.026, flach("#6cc4f0"), linie=L * 0.6)


def badeente():
    """Rosa Ente mit Badehaube auf der Welle."""
    rosa = stoff("#ff8fb8", schatten=0.8)
    klumpen([(0.02, 0, -0.06, (0.23, 0.1, 0.12)), (0.2, 0, 0.03, (0.08, 0.07, 0.08)), (-0.09, 0, 0.13, (0.13, 0.1, 0.125))], rosa, koernung=0.013, linie=L)
    form([(-0.2, 0.13), (-0.31, 0.09), (-0.3, 0.05), (-0.2, 0.05)], "#ff9a2e", 0.08, y=-0.05, rund=0.015)
    form([(-0.22, 0.16), (0.03, 0.16), *bogen(-0.095, 0.17, 0.12, 5, 175, 10)], BLAU, 0.1, y=-0.05, rund=0.01)
    kugel((-0.13, -0.12, 0.115), (0.022, 0.01, 0.028), flach(DUNKEL), linie=0)
    strich([(-0.32 + 0.64 * i / 16, -0.2 + 0.03 * math.sin(i * 1.18)) for i in range(17)], 0.05, "#4fb2f0", -0.12, L)


def gummistiefel():
    form([(-0.14, 0.3), (0.09, 0.3), (0.1, -0.05), (0.27, -0.1), (0.32, -0.19), (0.31, -0.27), (-0.15, -0.27)][::-1], "#ffcf24", 0.14, rund=0.03)
    kiste((0.08, 0, -0.28), (0.5, 0.17, 0.065), stoff("#a85a1c"), rund=0.015, linie=L)
    kiste((-0.025, -0.02, 0.27), (0.27, 0.16, 0.08), stoff("#f09a1c"), rund=0.02, linie=L)


def kupferdraht():
    """Rolle Kupferdraht, ein Ende steht ab."""
    for i, r in enumerate((0.23, 0.175, 0.12)):
        ring((-0.03, -0.02 * i, -0.02), r, 0.038, stoff(("#e07a3a", "#f09a58", "#c8642a")[i]), dreh=(90, 0, 0), linie=L)
    strich([(0.19, 0.06), (0.27, 0.17), (0.2, 0.27), (0.31, 0.32)], 0.024, "#f09a58", -0.03, L, je=4)


def blitzableiter():
    """Stange auf dem Dachfirst, der Blitz schlägt ein."""
    form([(-0.32, -0.29), (0.32, -0.29), (0.0, -0.06)], "#b8443a", 0.1, rund=0.01)
    rohr([(0, 0.02, -0.08), (0, 0.02, 0.18)], 0.026, stoff(STAHL), linie=L, je=1)
    kugel((0, 0, 0.17), 0.05, stoff(GOLD), linie=L)
    with gruppe((0.16, -0.05, 0.2), (0, 35, 0)):
        blitz(0, 0, 1.0, 0)


def regentonne():
    form([(-0.2, 0.12), (0.2, 0.12), (0.245, -0.08), (0.2, -0.3), (-0.2, -0.3), (-0.245, -0.08)][::-1], "#9a6236", 0.14, rund=0.02)
    for z, b in ((0.02, 0.475), (-0.2, 0.465)):
        kiste((0, -0.05, z), (b, 0.08, 0.05), stoff("#6a7482"), rund=0.01, linie=L * 0.6)
    kugel((0, -0.04, 0.12), (0.215, 0.05, 0.065), stoff("#4fb2f0", matt=True), linie=L)
    tropfen(0, 0.22, 0.05)


# --- Relikte: Ivy -----------------------------------------------------------------------------------


def kuehlakku():
    """Flacher blauer Akku mit Griffmulde."""
    with gruppe((0, 0, 0), (0, -12, 0)):
        kiste((0, 0, 0), (0.44, 0.12, 0.6), stoff("#2f78d0"), rund=0.055, linie=L)
        kiste((0, -0.06, -0.06), (0.33, 0.02, 0.36), flach("#6cc4f0"), rund=0.009, linie=0)
        F.flocke(0, -0.06, 0.13, -0.08, "#ffffff", 0.021)
        kiste((0, -0.06, 0.21), (0.2, 0.02, 0.06), flach("#173f78"), rund=0.009, linie=0)


def schneekugel():
    kugel((0, 0, 0.05), 0.25, stoff("#bfeaff", schatten=0.9), linie=L)
    kugel((0, -0.05, -0.08), (0.19, 0.21, 0.08), flach("#ffffff"), linie=0)
    form([(0, 0.2), (0.1, 0.02), (0.05, 0.02), (0.12, -0.1), (-0.12, -0.1), (-0.05, 0.02), (-0.1, 0.02)][::-1], "#2f8f5c", 0.02, y=-0.27, linie=0, rund=0)
    for x, z in ((-0.14, 0.13), (0.13, 0.16), (0.17, 0.0), (-0.16, 0.0)):
        kugel((x, -0.28, z), 0.02, flach("#ffffff"), linie=0)
    form([(-0.2, -0.16), (0.2, -0.16), (0.26, -0.3), (-0.26, -0.3)], ROT, 0.16, y=-0.05, rund=0.02)


def thermometer():
    with gruppe((0, 0, 0), (0, 22, 0)):
        rohr([(0, 0, -0.18), (0, 0, 0.27)], 0.075, stoff("#f4fbff", schatten=0.86), linie=L, je=1)
        kugel((0, 0, -0.22), 0.12, stoff("#f4fbff", schatten=0.86), linie=L)
        kugel((0, -0.1, -0.22), (0.08, 0.02, 0.08), flach(BLAU), linie=0)
        strich([(0, -0.2), (0, 0.02)], 0.03, BLAU, -0.09, 0)
        for z in (0.09, 0.17, 0.25):
            strich([(0.015, z), (0.05, z)], 0.012, DUNKEL, -0.08, 0)


def streusalz():
    """Salzstreuer, kopfüber."""
    with gruppe((0.05, 0, 0.09), (0, 218, 0)):
        kiste((0, 0, -0.06), (0.24, 0.16, 0.3), stoff("#e4f4fa", schatten=0.86), rund=0.03, linie=L)
        kiste((0, -0.07, -0.1), (0.18, 0.03, 0.18), flach("#ffffff"), rund=0.01, linie=0)
        kiste((0, 0, 0.14), (0.26, 0.17, 0.12), stoff("#e8443a"), rund=0.04, linie=L)
    for x, z in ((-0.17, -0.1), (-0.24, -0.18), (-0.12, -0.2), (-0.2, -0.29), (-0.07, -0.29), (-0.3, -0.28)):
        kiste((x, 0, z), (0.055, 0.05, 0.055), stoff("#ffffff"), rund=0.01, linie=L * 0.7, dreh=(0, 30, 0))


def gefrierbeutel():
    """Durchsichtiger Beutel mit Verschluss, darin Eiswürfel."""
    form([(-0.24, 0.2), (0.24, 0.2), (0.27, -0.29), (-0.27, -0.29)], "#d4f0fa", 0.08, rund=0.03, schatten=0.9)
    for x, z, w in ((-0.11, -0.17, 10), (0.1, -0.18, -12), (0.0, -0.02, 24)):
        with gruppe((x, -0.06, z), (0, w, 0)):
            kiste((0, 0, 0), (0.16, 0.04, 0.16), stoff("#58b4e4", schatten=0.9), rund=0.02, linie=L * 0.6)
            belag([(-0.05, 0.0), (0.0, 0.05), (-0.05, 0.05)], "#ffffff", y=-0.03)
    kiste((0, -0.02, 0.22), (0.54, 0.09, 0.08), stoff("#e8559a"), rund=0.02, linie=L)


def schlittschuhe():
    form([(-0.15, 0.3), (0.06, 0.3), (0.07, 0.03), (0.22, -0.02), (0.28, -0.14), (-0.17, -0.14)][::-1], "#f4f8fc", 0.12, rund=0.03, schatten=0.8)
    for x in (-0.1, 0.18):
        strich([(x, -0.15), (x, -0.24)], 0.026, STAHL, 0)
    strich([(-0.24, -0.26), (0.26, -0.26), (0.33, -0.19)], 0.03, "#8fb4d0", 0, je=3)
    for z in (0.2, 0.11, 0.02):
        strich([(-0.02, z), (0.07, z + 0.02)], 0.018, ROT, -0.08, 0)
    kiste((-0.045, -0.02, 0.29), (0.25, 0.14, 0.065), stoff("#6cc4f0"), rund=0.02, linie=L)


# --- Relikte: Ava -----------------------------------------------------------------------------------


def grosse_muschel():
    """Jakobsmuschel."""
    n = 7
    p = []
    for i in range(n):
        w = math.radians(170 - 160 * (i + 0.5) / n)
        p += [(0.29 * math.cos(w + a) * 1.05, -0.12 + 0.36 * math.sin(w + a) + b) for a, b in ((0.16, 0), (0.06, 0.03), (-0.06, 0.03), (-0.16, 0))]
    form([*p, (0.09, -0.24), (0.13, -0.3), (-0.13, -0.3), (-0.09, -0.24)][::-1], "#ff9a8a", 0.09, rund=0.01, schatten=0.8)
    for i in range(1, n):
        w = math.radians(170 - 160 * i / n)
        strich([(0.05 * math.cos(w), -0.2), (0.25 * math.cos(w), -0.12 + 0.29 * math.sin(w))], 0.013, "#c8505a", -0.06, 0)


def notenheft():
    with gruppe((0, 0, 0), (0, -8, 0)):
        kiste((0, 0, 0), (0.46, 0.07, 0.6), stoff("#fffaf0", schatten=0.86), rund=0.015, linie=L)
        kiste((-0.2, -0.03, 0), (0.07, 0.03, 0.6), flach("#7a3fc0"), rund=0.006, linie=0)
        for z in (0.17, 0.09, -0.13, -0.21):
            strich([(-0.13, z), (0.19, z)], 0.009, "#a89c90", -0.05, 0)
        note(-0.04, 0.02, 1.0, "#5a2f9c", -0.08)


def kopfhoerer():
    rohr([(x, 0.02, z) for x, z in bogen(0, 0.0, 0.24, 180, 0, 14)], 0.038, stoff("#3c3a4c"), linie=L, je=1)
    for s in (-1, 1):
        kiste((s * 0.235, 0, -0.1), (0.12, 0.14, 0.27), stoff("#e8559a"), rund=0.05, linie=L)
        kiste((s * 0.155, 0, -0.1), (0.07, 0.13, 0.22), stoff("#3c3a4c"), rund=0.03, linie=L)


def metronom():
    form([(-0.09, 0.3), (0.09, 0.3), (0.24, -0.29), (-0.24, -0.29)], "#a8602e", 0.14, rund=0.02)
    belag([(-0.06, 0.24), (0.06, 0.24), (0.14, -0.14), (-0.14, -0.14)], "#ffe9c0", y=-0.08)
    strich([(-0.01, -0.18), (0.13, 0.27)], 0.022, "#4a5260", -0.11, L * 0.6)
    kiste((0.075, -0.14, 0.1), (0.11, 0.04, 0.08), stoff(GOLD), rund=0.015, linie=L * 0.7, dreh=(0, 17, 0))
    kiste((0, -0.03, -0.26), (0.54, 0.16, 0.08), stoff("#7a3f1c"), rund=0.015, linie=L)


def kirchenglocke():
    kugel((0, 0.02, -0.26), 0.065, stoff("#6a4a20"), linie=L)
    form([(-0.06, 0.24), (0.06, 0.24), (0.15, 0.13), (0.18, -0.08), (0.29, -0.22), (-0.29, -0.22), (-0.18, -0.08), (-0.15, 0.13)][::-1], "#f0b02a", 0.14, rund=0.025)
    ring((0, 0.02, 0.28), 0.05, 0.022, stoff("#c8860e"), dreh=(90, 0, 0), linie=L)
    strich([(-0.2, -0.13), (0.2, -0.13)], 0.018, "#b8780c", -0.09, 0)
    glanz(-0.07, 0.06, 0.022, 0.08, 10, -0.1)


def schallplatte():
    kugel((0, 0, 0), (0.3, 0.04, 0.3), flach("#26242e"), linie=L)
    for r in (0.25, 0.2, 0.15):
        ring((0, -0.045, 0), r, 0.007, flach("#5a566c"), dreh=(90, 0, 0), linie=0)
    kugel((0, -0.05, 0), (0.115, 0.01, 0.115), flach("#ff5a8a"), linie=0)
    kugel((0, -0.07, 0), (0.027, 0.01, 0.027), flach("#fff4dc"), linie=0)
    for d in (35, 215):
        strich(bogen(0, 0, 0.22, d, d + 28, 5), 0.02, "#d8d4ea", -0.07, 0)


# --- Relikte: Tschiggi ------------------------------------------------------------------------------


def alte_schaufel():
    """Rostige Schaufel mit geflicktem Stiel, steckt in der Erde."""
    with gruppe((0, 0, 0.03), (0, -12, 0)):
        rohr([(0, 0, -0.02), (0, 0, 0.27)], 0.032, stoff("#a8784a"), linie=L, je=1)
        kiste((0, 0, 0.13), (0.1, 0.09, 0.09), stoff("#e8dcc4"), rund=0.02, linie=L * 0.8)
        rohr([(-0.09, 0, 0.29), (0.09, 0, 0.29)], 0.036, stoff("#7a5432"), linie=L, je=1)
        form([(-0.15, 0.0), (0.15, 0.0), (0.15, -0.2), (0.0, -0.34), (-0.15, -0.2)][::-1], "#b8623a", 0.07, y=-0.03, rund=0.015)
        for x, z, r in ((-0.06, -0.07, 0.035), (0.07, -0.15, 0.045), (-0.03, -0.2, 0.025)):
            kugel((x, -0.075, z), (r, 0.01, r * 0.8), flach("#7a3820"), linie=0)
    form([(-0.3, -0.31), (-0.16, -0.21), (0.0, -0.24), (0.17, -0.2), (0.31, -0.31)][::-1], "#6a4428", 0.1, y=-0.12, rund=0.015)


def grabkralle():
    """Kralle mit drei Zinken."""
    with gruppe((0, 0, 0), (0, 28, 0)):
        rohr([(0, 0, 0.03), (0, 0, 0.31)], 0.045, stoff("#3fae6a"), linie=L, je=1)
        for x in (-0.15, 0, 0.15):
            rohr([(0, 0, 0.03), (x, 0, -0.04), (x * 1.1, 0, -0.18), (x * 0.95 - 0.02, 0, -0.3)], [0.032, 0.036, 0.032, 0.012], stoff(STAHL, schatten=0.72), linie=L, spitz=True)
        kugel((0, -0.03, 0.02), 0.055, stoff("#8a93a0"), linie=L)


def wuehlkiste():
    """Kiste voll Erde, Knochen und Krimskrams."""
    with gruppe((-0.12, 0.05, 0.13), (0, 70, 0), 0.6):
        S.knochen_symbol()
    bunter_ball(0.17, 0.09, 0.09, "#ff5a4a", 0.04)
    klumpen([(-0.19, 0, 0.0, 0.08), (-0.06, 0, 0.035, 0.08), (0.08, 0, 0.02, 0.085), (0.2, 0, 0.0, 0.07)], stoff("#6a4428"), koernung=0.013, linie=L)
    holzkiste(-0.02)


def stirnlampe():
    form([(-0.33, 0.13), (0.33, 0.13), (0.33, -0.03), (-0.33, -0.03)], "#e8443a", 0.05, y=0.03, rund=0.012)
    kugel((0, 0, 0.04), (0.17, 0.08, 0.17), stoff("#4c5664"), linie=L)
    kugel((0, -0.08, 0.04), (0.115, 0.02, 0.115), flach("#fff3a0"), linie=0)
    strahlen((-150, -120, -90, -60, -30), 0.21, 0.32, 0.026, "#ffe27a", 0, 0.04, -0.02)


def spitzhacke():
    with gruppe((0, 0, 0), (0, 40, 0)):
        rohr([(0, 0, -0.33), (0, 0, 0.2)], 0.036, stoff(HOLZ), linie=L, je=1)
        rohr([(-0.31, -0.02, 0.05), (-0.16, -0.02, 0.17), (0, -0.02, 0.2), (0.16, -0.02, 0.17), (0.31, -0.02, 0.05)], [0.012, 0.046, 0.056, 0.046, 0.012], stoff("#8fa0b4", schatten=0.72), linie=L, spitz=True)
        kiste((0, -0.05, 0.2), (0.11, 0.08, 0.13), stoff("#5a6472"), rund=0.02, linie=L * 0.8)


def schatztruhe():
    """Holztruhe mit Gold."""
    klumpen([(-0.16, 0, 0.03, 0.065), (-0.05, 0, 0.07, 0.07), (0.07, 0, 0.06, 0.07), (0.17, 0, 0.03, 0.06)], stoff("#ffd23a"), koernung=0.013, linie=L)
    form([(-0.28, 0.17), (0.28, 0.17), (0.24, 0.3), (-0.24, 0.3)], "#8a4a24", 0.1, y=0.05, rund=0.02)
    kiste((0, -0.03, -0.14), (0.58, 0.16, 0.28), stoff("#a85c2c", schatten=0.76), rund=0.02, linie=L)
    for x in (-0.2, 0.2):
        kiste((x, -0.1, -0.14), (0.06, 0.04, 0.28), stoff(GOLD), rund=0.01, linie=L * 0.6)
    kiste((0, -0.12, -0.05), (0.12, 0.04, 0.12), stoff(GOLD), rund=0.02, linie=L * 0.7)
    kugel((0, -0.15, -0.055), 0.022, flach(DUNKEL), linie=0)


# --- Relikte für alle -------------------------------------------------------------------------------


def klapperkiste():
    """Blechdose, in der es klappert."""
    with gruppe((0, 0, -0.02), (0, 14, 0)):
        kiste((0, 0, -0.05), (0.36, 0.16, 0.34), stoff("#38a89c", schatten=0.76), rund=0.03, linie=L)
        kiste((0, 0, 0.15), (0.4, 0.18, 0.09), stoff("#2a7f78"), rund=0.02, linie=L)
        belag(stern_umriss(0.12, 0.055), "#ffe27a", 0, -0.06, -0.09)
    for s in (-1, 1):
        for r in (0.27, 0.34):
            strich(bogen(0, -0.02, r, 90 - s * 90 - 20, 90 - s * 90 + 20, 5), 0.021, "#fff0c0", 0.03)


def regenmantel():
    """Gelber Mantel mit Kapuze."""
    m = "#ffd024"
    for s in (-1, 1):
        form([(s * x, z) for x, z in ((0.1, 0.1), (0.22, 0.05), (0.34, -0.16), (0.23, -0.21), (0.12, -0.08))][::s], m, 0.09, y=0.02, rund=0.02)
    form([(-0.15, 0.1), (0.15, 0.1), (0.23, -0.3), (-0.23, -0.3)], m, 0.12, rund=0.02)
    kugel((0, -0.02, 0.17), (0.15, 0.07, 0.145), stoff(m), linie=L)
    kugel((0, -0.09, 0.155), (0.09, 0.02, 0.095), flach("#7a5410"), linie=0)
    strich([(0, 0.02), (0, -0.28)], 0.012, "#b8860c", -0.09, 0)
    for z in (-0.06, -0.17):
        kugel((0.05, -0.08, z), 0.022, flach("#2f78d0"), linie=0)


def pfotenwachs():
    """Flache Dose, Deckel daneben."""
    kugel((-0.02, 0, -0.02), (0.28, 0.07, 0.28), stoff("#c3ccd6"), linie=L)
    kugel((-0.02, -0.06, -0.02), (0.225, 0.02, 0.225), flach("#ffe08a"), linie=0)
    pfote("#d99a2c", -0.02, -0.01, 0.8, -0.1, 0)


def rabattmarken():
    """Marke mit Zacken und Prozentzeichen."""
    n = 16
    p = []
    for i in range(2 * n):
        w = TAU * i / (2 * n)
        p.append(((0.31 if i % 2 else 0.27) * math.cos(w), (0.31 if i % 2 else 0.27) * math.sin(w)))
    form(p, "#e83a6a", 0.07, rund=0)
    strich([(-0.12, -0.14), (0.12, 0.14)], 0.03, "#ffffff", -0.07, 0)
    for s in (-1, 1):
        ring((s * 0.105, -0.07, -s * 0.095), 0.045, 0.021, flach("#ffffff"), dreh=(90, 0, 0), linie=0)


def eieruhr():
    """Ei mit Zifferblatt."""
    p = [(0.225 * math.cos(w) * (1 - 0.13 * math.sin(w)), 0.3 * math.sin(w)) for w in [TAU * i / 36 for i in range(36)]]
    form(p, "#fff4e0", 0.12, rund=0.02, schatten=0.84)
    kiste((0, -0.04, -0.05), (0.47, 0.12, 0.09), stoff(ROT), rund=0.02, linie=L)
    for i in range(5):
        strich([(-0.16 + 0.08 * i, -0.07), (-0.16 + 0.08 * i, -0.03)], 0.012, "#ffffff", -0.12, 0)
    form([(-0.035, 0.0), (0.035, 0.0), (0, -0.08)][::-1], DUNKEL, 0.02, 0, 0.09, -0.09, linie=0)


def wetterhahn():
    form([(-0.27, 0.2), (-0.17, 0.27), (-0.1, 0.17), (-0.04, 0.08), (0.08, 0.07), (0.13, 0.26), (0.27, 0.28), (0.3, 0.1), (0.2, -0.04), (0.05, -0.09), (-0.09, -0.07), (-0.17, 0.03), (-0.19, 0.14)][::-1], "#3a4454", 0.06, rund=0.008)
    form([(-0.22, 0.26), (-0.2, 0.33), (-0.16, 0.3), (-0.13, 0.33), (-0.11, 0.24)][::-1], ROT, 0.05, y=-0.02, rund=0.005)
    rohr([(0, 0.02, -0.07), (0, 0.02, -0.33)], 0.026, stoff("#8a93a0"), linie=L, je=1)
    strich([(-0.24, -0.2), (0.2, -0.2)], 0.024, GOLD, -0.02)
    form([(-0.07, -0.07), (0.07, 0), (-0.07, 0.07)][::-1], GOLD, 0.05, 0.24, -0.2, -0.02, rund=0.005)


def goldzahn():
    """Backenzahn aus Gold."""
    form([(-0.2, 0.2), (-0.1, 0.25), (0, 0.2), (0.1, 0.25), (0.2, 0.2), (0.24, 0.05), (0.18, -0.1), (0.15, -0.28), (0.07, -0.28), (0.0, -0.08), (-0.07, -0.28), (-0.15, -0.28), (-0.18, -0.1), (-0.24, 0.05)][::-1], GOLD, 0.12, rund=0.03)
    glanz(-0.11, 0.09, 0.028, 0.07, 15, -0.09)
    for x, z in ((0.25, 0.27), (-0.28, -0.12)):
        form(stern_umriss(0.085, 0.026, 4), "#fff6c8", 0.03, x, z, -0.08, linie=L * 0.7, rund=0, spitz=True)


def fotokopie():
    """Zweimal dasselbe Blatt, das hintere kommt blass."""
    for x, z, y, f, r in ((0.11, 0.08, 0.05, "#dfe8f0", "#a8b8c8"), (-0.08, -0.05, -0.02, "#ffffff", "#3a5a8c")):
        kiste((x, y, z), (0.38, 0.04, 0.48), stoff(f, schatten=0.88), rund=0.012, linie=L)
        with gruppe((x, y - 0.05, z)):
            pfote(r, 0, 0.03, 0.72, 0, 0)
            strich([(-0.12, -0.17), (0.12, -0.17)], 0.018, r, 0, 0)


def baustrahler():
    """Strahler auf dem Dreibein."""
    for x in (-0.2, 0.0, 0.2):
        strich([(0, -0.03), (x, -0.33)], 0.026, "#4c5664", 0.03)
    kiste((0, 0, 0.13), (0.5, 0.13, 0.33), stoff("#ffb01e"), rund=0.03, linie=L)
    kiste((0, -0.06, 0.13), (0.38, 0.03, 0.21), flach("#fffbd8"), rund=0.012, linie=0)
    for x in (-0.09, 0.09):
        strich([(x, 0.03), (x, 0.23)], 0.011, "#8a6a10", -0.09, 0)


def wanderrucksack():
    for s in (-1, 1):
        kiste((s * 0.24, 0.02, -0.12), (0.13, 0.12, 0.22), stoff("#9a4a2a"), rund=0.03, linie=L)
    kiste((0, 0, -0.06), (0.42, 0.18, 0.46), stoff("#c8643a"), rund=0.07, linie=L)
    rohr([(-0.23, -0.02, 0.24), (0.23, -0.02, 0.24)], 0.085, stoff("#4a9a8a"), linie=L, je=1)
    kiste((0, -0.08, -0.16), (0.28, 0.06, 0.18), stoff("#e0884e"), rund=0.03, linie=L * 0.8)
    for s in (-1, 1):
        strich([(s * 0.1, 0.15), (s * 0.1, -0.05)], 0.02, "#ffe0a0", -0.12, 0)


# --- Leckerli ---------------------------------------------------------------------------------------


def kraftbruehe():
    """Dampfende Suppentasse."""
    ring((0.25, 0.02, -0.06), 0.075, 0.028, stoff("#e8dcc4"), dreh=(90, 0, 0), linie=L)
    form([(-0.26, 0.02), (0.26, 0.02), (0.18, -0.24), (-0.18, -0.24)], "#fff4e0", 0.14, rund=0.03, schatten=0.82)
    kugel((0, -0.05, 0.02), (0.265, 0.05, 0.075), stoff("#f0a02e", matt=True), linie=L)
    for x, z in ((-0.1, 0.03), (0.08, 0.0), (0.0, 0.045)):
        kugel((x, -0.1, z), (0.032, 0.01, 0.018), flach("#7ab83a"), linie=0)
    for x in (-0.12, 0.0, 0.12):
        strich([(x, 0.13), (x + 0.03, 0.19), (x - 0.01, 0.25), (x + 0.02, 0.32)], 0.02, "#ffffff", 0.03, je=3)


def apportierholz():
    """Kräftiger Ast mit einem Blatt."""
    m = stoff("#9a6236", schatten=0.74)
    rohr([(-0.3, 0, -0.2), (-0.05, 0, -0.05), (0.3, 0, 0.18)], 0.07, m, linie=L)
    rohr([(0.02, 0, 0.0), (0.0, 0, 0.21)], [0.05, 0.036], m, linie=L, je=1)
    for x, z in ((-0.31, -0.205), (0.315, 0.19)):
        kugel((x, -0.05, z), (0.05, 0.03, 0.062), flach("#f0cf9a"), linie=0, dreh=(0, -35, 0))
    form([(0, 0), (0.09, 0.05), (0.17, 0.0), (0.09, -0.05)], GRUEN, 0.03, 0.02, 0.22, -0.02, rund=0, dreh=-30)


def badesalz():
    """Bauchiges Glas mit violettem Salz."""
    kiste((0, 0, -0.08), (0.42, 0.16, 0.42), stoff("#e8f4fc", schatten=0.88), rund=0.075, linie=L)
    kiste((0, -0.07, -0.13), (0.34, 0.03, 0.27), flach("#b06cf0"), rund=0.014, linie=0)
    for x, z in ((-0.1, -0.08), (0.03, -0.15), (0.11, -0.07), (-0.06, -0.2), (0.1, -0.22)):
        kiste((x, -0.09, z), (0.045, 0.02, 0.045), flach("#e6ccff"), rund=0.005, linie=0, dreh=(0, 40, 0))
    kiste((0, 0, 0.17), (0.28, 0.16, 0.12), stoff(HOLZ), rund=0.03, linie=L)
    kiste((0, 0, 0.255), (0.12, 0.1, 0.07), stoff("#a86a38"), rund=0.02, linie=L)


def wassereis():
    """Eis am Stiel, angebissen."""
    with gruppe((0, 0, 0), (0, 16, 0)):
        rohr([(0, 0.01, -0.12), (0, 0.01, -0.32)], 0.036, stoff("#f0cf9a"), linie=L, je=1)
        form([(-0.15, -0.14), (0.15, -0.14), (0.15, 0.1), (0.1, 0.13), (0.09, 0.2), (0.02, 0.21), (-0.01, 0.29), (-0.09, 0.28), (-0.15, 0.2)], "#4fc8e8", 0.1, rund=0.02)
        belag([(-0.115, -0.11), (0.115, -0.11), (0.115, 0.0), (-0.115, 0.0)], "#ff6a8a", y=-0.06)
        strich([(-0.08, 0.06), (-0.08, 0.17)], 0.018, "#ffffff", -0.07, 0)


def hustenbonbon():
    """Grünes rundes Bonbon im gedrehten Papier."""
    with gruppe((0, 0, 0), (0, 28, 0)):
        for s in (-1, 1):
            form([(s * 0.13, 0), (s * 0.33, 0.13), (s * 0.29, 0.0), (s * 0.33, -0.13)][::-s], "#c8f0a0", 0.04, rund=0.005)
        kugel((0, -0.02, 0), (0.18, 0.08, 0.18), stoff("#4aae4a"), linie=L)
        for r in (0.115,):
            strich(bogen(0, 0, r, 150, 400, 12), 0.022, "#e4ffd0", -0.11, 0)


def trueffel():
    """Dunkle Knolle, angeschnitten."""
    klumpen([(-0.1, 0, 0.05, 0.16), (0.09, 0, 0.09, 0.15), (0.14, 0, -0.08, 0.15), (-0.06, 0, -0.11, 0.17), (-0.19, 0, -0.06, 0.1)], stoff("#5a4038", schatten=0.7), koernung=0.014, linie=L)
    kugel((0.06, -0.17, -0.03), (0.155, 0.02, 0.14), flach("#d8b48c"), linie=L * 0.7)
    for p in ([(-0.05, 0.0), (0.05, 0.03), (0.15, 0.0)], [(-0.03, -0.08), (0.06, -0.05), (0.14, -0.09)], [(0.05, 0.08), (0.05, -0.12)]):
        strich(p, 0.011, "#fff4e0", -0.2, 0, je=3)
    for x, z in ((-0.17, 0.1), (-0.2, -0.04), (-0.12, -0.17), (0.02, 0.17)):
        kugel((x, -0.15, z), 0.02, flach("#8a6a5c"), linie=0)


def lakritze():
    """Geschichtetes Lakritzkonfekt."""
    with gruppe((0, 0, 0), (0, -14, 0)):
        for z, f in ((-0.2, "#26222c"), (-0.1, "#ff7ab0"), (0.0, "#26222c"), (0.1, "#ffe27a"), (0.2, "#26222c")):
            kiste((0, 0, z), (0.44, 0.16, 0.115), stoff(f, schatten=0.8), rund=0.022, linie=L)
        for z in (0.2, 0.0, -0.2):
            strich([(-0.15, z + 0.015), (-0.02, z + 0.015)], 0.011, "#8a84a0", -0.09, 0)


def kraeuterkeks():
    """Kleeblatt aus grünem Teig."""
    p = []
    for k in range(3):
        w0 = 90 + 120 * k
        p += bogen(0.15 * math.cos(math.radians(w0)), 0.04 + 0.15 * math.sin(math.radians(w0)), 0.145, w0 - 115, w0 + 115, 12)
    form([(0.03, -0.05), (-0.03, -0.05), (-0.06, -0.32), (0.04, -0.32)][::-1], "#6f8f34", 0.07, y=0.03, rund=0.01)
    form(p, "#93b84a", 0.1, rund=0.01, schatten=0.78)
    for x, z in ((0, 0.19), (-0.06, 0.12), (0.07, 0.11), (-0.15, -0.03), (-0.2, 0.04), (0.15, -0.03), (0.2, 0.04), (0, 0.0)):
        kugel((x, -0.06, z), 0.022, flach("#4a6a1c"), linie=0)


# --- Gebiete: die Ortsregeln ------------------------------------------------------------------------


def gebiet_wald():
    """Dickicht: eine Tanne im Gestrüpp."""
    rohr([(0, 0.03, -0.31), (0, 0.03, -0.18)], 0.045, stoff("#7a5432"), linie=L, je=1)
    for z, b in ((-0.12, 0.3), (0.03, 0.235), (0.17, 0.165)):
        form([(-b, z - 0.1), (b, z - 0.1), (0, z + 0.16)], "#2f9a5c", 0.08, y=-0.02 * (z + 0.2) * 5, rund=0.012)


def gebiet_bach():
    """Strömung: drei Wellen."""
    for z, f in ((0.17, "#8fd8fa"), (0.0, "#4fb2f0"), (-0.17, "#2f78d0")):
        strich([(-0.29 + 0.58 * i / 24, z + 0.045 * math.sin(i * TAU / 12)) for i in range(25)], 0.05, f, 0, L)


def gebiet_pass():
    """Gegenwind: ein Gipfel, um den es bläst."""
    form([(x * 0.95, z * 0.95) for x, z in berg_umriss()], "#5f7396", 0.08, rund=0.008)
    belag([(-0.125, 0.09), (-0.085, 0.0), (-0.05, 0.03), (-0.01, 0.0), (0.03, 0.05), (0.08, -0.01), (0.12, 0.04), (0.17, 0.02), (0.085, 0.23), (-0.045, 0.05)][::-1], "#ffffff", y=-0.06)
    for z, a, b in ((-0.08, -0.34, 0.12), (-0.18, -0.2, 0.3)):
        strich([(a, z), (b, z)], 0.028, "#dff4f2", -0.12, L * 0.8)
    strich(bogen(0.12, -0.02, 0.06, 270, 450, 7), 0.028, "#dff4f2", -0.12, L * 0.8)


SYMBOLE = {
    # Mechaniken
    "zustand_nass": S.nass, "zustand_frost": frost, "zustand_eingefroren": eingefroren, "ball": ball, "echo": echo, "huegel": huegel,
    # Kartenfolgen, die einen Zug oder ein paar Echos lang gelten
    "zustand_unbeirrbar": unbeirrbar, "zustand_spielstunde": spielstunde, "zustand_vorsingen": vorsingen, "zustand_bergecho": bergecho,
    # Talente
    "zustand_uebergewicht": uebergewicht, "zustand_schwerpunkt": schwerpunkt, "zustand_igelfell": igelfell, "zustand_nachtragend": nachtragend,
    "zustand_denkmal": denkmal, "zustand_mieseLaune": miese_laune,
    "zustand_warmgespielt": warmgespielt, "zustand_ballbesitz": ballbesitz, "zustand_hamsterbacken": hamsterbacken, "zustand_siebzehnBaelle": siebzehn_baelle,
    "zustand_undicht": undicht, "zustand_schaumbad": schaumbad, "zustand_glatt": glatt, "zustand_hochspannung": hochspannung, "zustand_ueberschaeumen": ueberschaeumen,
    "zustand_frostschutz": frostschutz, "zustand_raureif": F.ivy_raureif, "zustand_ewigesEis": ewiges_eis, "zustand_bruchkante": bruchkante,
    "zustand_publikum": publikum, "zustand_stimmgabel": stimmgabel, "zustand_mehrstimmig": mehrstimmig, "zustand_doppelecho": doppelecho, "zustand_grosseBuehne": grosse_buehne,
    "zustand_tieferGraben": tiefer_graben, "zustand_stollen": stollen, "zustand_erdarbeiten": erdarbeiten, "zustand_zeitkapsel": zeitkapsel,
    "zustand_jagdfieber": jagdfieber,
    # Relikte der Hunde
    "relikt_breitesHalsband": breites_halsband, "relikt_tuerstopper": tuerstopper, "relikt_sandsack": sandsack, "relikt_igelkissen": igelkissen,
    "relikt_grundstein": grundstein, "relikt_stossstange": stossstange,
    "relikt_ballnetz": ballnetz, "relikt_wurfarm": wurfarm, "relikt_ballkiste": ballkiste, "relikt_backentasche": backentasche,
    "relikt_flutlicht": flutlicht, "relikt_ersatzball": ersatzball,
    "relikt_giesskanne": giesskanne, "relikt_badeente": badeente, "relikt_gummistiefel": gummistiefel, "relikt_kupferdraht": kupferdraht,
    "relikt_blitzableiter": blitzableiter, "relikt_regentonne": regentonne,
    "relikt_kuehlakku": kuehlakku, "relikt_schneekugel": schneekugel, "relikt_thermometer": thermometer, "relikt_streusalz": streusalz,
    "relikt_gefrierbeutel": gefrierbeutel, "relikt_schlittschuhe": schlittschuhe,
    "relikt_grosseMuschel": grosse_muschel, "relikt_notenheft": notenheft, "relikt_kopfhoerer": kopfhoerer, "relikt_metronom": metronom,
    "relikt_kirchenglocke": kirchenglocke, "relikt_schallplatte": schallplatte,
    "relikt_alteSchaufel": alte_schaufel, "relikt_grabkralle": grabkralle, "relikt_wuehlkiste": wuehlkiste, "relikt_stirnlampe": stirnlampe,
    "relikt_spitzhacke": spitzhacke, "relikt_schatztruhe": schatztruhe,
    # Relikte für alle
    "relikt_klapperkiste": klapperkiste, "relikt_regenmantel": regenmantel, "relikt_pfotenwachs": pfotenwachs, "relikt_rabattmarken": rabattmarken,
    "relikt_eieruhr": eieruhr, "relikt_wetterhahn": wetterhahn, "relikt_goldzahn": goldzahn, "relikt_fotokopie": fotokopie,
    "relikt_baustrahler": baustrahler, "relikt_wanderrucksack": wanderrucksack,
    # Leckerli
    "leckerli_kraftbruehe": kraftbruehe, "leckerli_apportierholz": apportierholz, "leckerli_badesalz": badesalz, "leckerli_wassereis": wassereis,
    "leckerli_hustenbonbon": hustenbonbon, "leckerli_trueffel": trueffel, "leckerli_lakritze": lakritze, "leckerli_kraeuterkeks": kraeuterkeks,
    # Gebiete
    "gebiet_wald": gebiet_wald, "gebiet_bach": gebiet_bach, "gebiet_pass": gebiet_pass,
}
