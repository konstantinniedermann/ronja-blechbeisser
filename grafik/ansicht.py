"""Die Ansicht des Spiels: Boden 53.13 Grad von oben, Figuren 35 Grad (Spec §10). Nur Modul.

Massstab wie stil.py: 1 Blender-Einheit = 100 Weltpixel = 200 Bildpixel.

Boden (Karten, Bauplätze, Fallen):
  ansicht.kamera_boden((2400, 1080)); ... ; stil.rendern(pfad, (2400, 1080))
  boden(x, y) nimmt Weltpixel wie die Karten in src/karten/ (0, 0 oben links, Mitte 600, 270). Mit der Kamera
  darüber landet der Punkt genau auf Bildpixel (2x, 2y). Eine Höhe z hebt ihn um 120 Bildpixel je Einheit.
  Kreise auf dem Boden werden von selbst zu Ellipsen 1 : 0.8, wie die Reichweiten in der Simulation.
  Halbe Karten: kamera_boden((1200, 1080), mitte_x=-3) und mitte_x=3.
  Einzelne Bodenbilder: kamera_boden((b, h)), Gegenstand um den Ursprung, er liegt in der Bildmitte.
Figuren (Hunde, Maschinen, Bosse):
  ansicht.kamera_figur((b, h)); Figur auf (0, 0, 0): Bildmitte, 16 Bildpixel über dem unteren Bildrand.
  Danach hund.kontur_ausrichten(obj) nach jedem hund.stelle(...).
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import stil  # noqa: E402

FIGUR = 35
BODEN = 53.13
WELT = (1200, 540)
STAUCHUNG = 0.8


def kamera_figur(groesse, standlinie=stil.STANDLINIE_PX, mitte_x=0.0):
    """Kamera für eine Figur, groesse in Bildpixeln."""
    return stil.kamera(groesse, neigung=FIGUR, mitte_x=mitte_x, standlinie=standlinie)


def kamera_boden(groesse, standlinie=None, mitte_x=0.0):
    """Kamera für Boden und Karten, groesse in Bildpixeln. Der Ursprung liegt in der Bildmitte (oder `standlinie` px
    über dem unteren Bildrand)."""
    if standlinie is None:
        standlinie = groesse[1] / 2
    return stil.kamera(groesse, neigung=math.degrees(math.asin(STAUCHUNG)), mitte_x=mitte_x, standlinie=standlinie)


def boden(x, y, mitte=(WELT[0] / 2, WELT[1] / 2)):
    """Weltpixel der Karte -> (X, Y, 0) in Blender. mitte=(0, 0): Abstand vom Ursprung statt Kartenpunkt."""
    return (x - mitte[0]) / 100, -(y - mitte[1]) / (100 * STAUCHUNG), 0.0
