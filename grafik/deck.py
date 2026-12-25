"""Bilder für das Kartenspiel: Hunde, Maschinen, Orte im Hochformat, Titelbild und App-Symbole.

grafik/blender.sh grafik/deck.py probe                     Kontrollblatt mit je einem Beispiel
grafik/blender.sh grafik/deck.py hunde [name ...]          Kampfbilder und Kartenbilder der Hunde
grafik/blender.sh grafik/deck.py maschinen [name ...]
grafik/blender.sh grafik/deck.py orte [name ...]
grafik/blender.sh grafik/deck.py titel icons
Die Module daneben stammen aus ronja-td und werden hier nur benutzt.
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import bpy  # noqa: E402, F401
import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402

import ansicht  # noqa: E402
import hund  # noqa: E402
import stil  # noqa: E402

WURZEL = Path(__file__).resolve().parent.parent
LAGER = WURZEL / "node_modules" / ".cache" / "grafik"
ASSETS = WURZEL / "public" / "assets"
HUNDE = ("ronja", "gaius", "hera", "yuki", "ivy", "ava", "tschiggi")
GROESSE = {"ronja": 1.1, "ivy": 1.06}
ZUBEHOER = {"yuki": ["weste"]}
KAMPFBREITE, KAMPFHOEHE = 400, 330  # Leinwand im Massstab 1, gerendert wird doppelt
ANGRIFF = {"ronja": "schnappen", "gaius": "schnappen", "hera": "wurf", "yuki": "stampfen", "ivy": "schuetteln", "ava": "heulen", "tschiggi": "graben"}
#            Pose, Phase, Drehung, Kopfdrehung
KAMPF = {
    "ruhe": ("stand", 0.0, 24, -34),
    "ausholen": (None, 3 / 7, 24, -34),
    "angriff": (None, 4 / 7, 24, -30),
    "treffer": ("treffer", 0.45, 24, -20),
    "muede": ("muede", 0.0, -14, -30),
}
#            Pose, Phase, Drehung, Kopfdrehung
KARTEN = {
    "biss": ("schnappen", 3 / 7, -30, -10), "bellen": ("bellen", 4 / 7, -34, -10), "heulen": ("heulen", 4 / 7, -30, 0),
    "wurf": ("wurf", 4 / 7, -30, -10), "graben": ("graben", 3 / 7, -30, 0), "stampfen": ("stampfen", 3 / 7, -30, 0),
    "schuetteln": ("schuetteln", 4 / 7, -40, 0), "lauf": ("lauf", 0.5, -14, -8), "sprung": ("sprung", 0.6, -18, -8),
    "fall": ("fall", 0.2, -24, 0), "pirouette": ("pirouette", 0.12, -20, 0), "sitz": ("sitz", 0.2, -40, 0),
    "schmusen": ("schmusen", 0.2, -36, 0), "liegen": ("liegen", 0.2, -26, 0), "wache": ("wache", 0.0, -42, -10),
}


def speichern(im, name, qualitaet=80, alpha=80):
    ziel = ASSETS / f"{name}.webp"
    ziel.parent.mkdir(parents=True, exist_ok=True)
    im.save(ziel, "WEBP", quality=qualitaet, alpha_quality=alpha, method=6)
    return ziel


def hundebild(pfad, name, pose, phase, drehung, schau, breite=KAMPFBREITE, hoehe=KAMPFHOEHE, masse=2):
    ueber = {"schau": schau}
    if pose == "muede" and hund.daten(name)["ohr"]["typ"] != "haenge":
        ueber["ohr"] = (3.2, 3.2)
    zubehoer = list(ZUBEHOER.get(name) or hund.daten(name).get("traegt", ["geschirr"]))
    if name == "hera" and pose in ("stand", "wache", "sitz", "lauf"):
        zubehoer.append("ball")
    sc = stil.leer()
    sc.cycles.samples = 24
    ansicht.kamera_figur((breite, hoehe), standlinie=60)
    hund.kontur_ausrichten(hund.stelle(name, pose, phase, drehung=drehung, groesse=GROESSE.get(name, 1.0), zubehoer=zubehoer, ueber=ueber))
    stil.rendern(str(pfad), (breite * masse, hoehe * masse))
    return Image.open(pfad).convert("RGBA")


def zusammen_schneiden(bilder, rand=6):
    """Gleicher Ausschnitt für alle: Beim Bildwechsel darf nichts springen. Unten bleibt die Standlinie."""
    k = [b.getchannel("A").getbbox() for b in bilder.values()]
    x0, y0 = min(b[0] for b in k) - rand, min(b[1] for b in k) - rand
    x1, y1 = max(b[2] for b in k) + rand, max(b[3] for b in k) + rand
    b, h = next(iter(bilder.values())).size
    halb = max(b / 2 - x0, x1 - b / 2)
    kasten = (max(0, int(b / 2 - halb)), max(0, y0), min(b, int(b / 2 + halb)), min(h, y1))
    return {n: im.crop(kasten) for n, im in bilder.items()}


def hunde(namen):
    for name in namen or HUNDE:
        bilder = {}
        for art, (pose, phase, dreh, schau) in KAMPF.items():
            bilder[art] = hundebild(LAGER / "hunde" / f"{name}_{art}.png", name, pose or ANGRIFF[name], phase, dreh, schau)
        if name == "ronja":
            for i in range(6):
                bilder[f"dreh{i}"] = hundebild(LAGER / "hunde" / f"{name}_dreh{i}.png", name, "pirouette", i / 6, 0, 0)
        for art, im in zusammen_schneiden(bilder).items():
            speichern(im, f"figuren/{name}_{art}")
        for art, (pose, phase, dreh, schau) in KARTEN.items():
            im = hundebild(LAGER / "hunde" / f"{name}_k_{art}.png", name, pose, phase, dreh, schau, masse=1)
            speichern(im.crop(im.getchannel("A").getbbox()), f"karten/{name}_{art}", 78, 70)
        print(name, "fertig", flush=True)


def maschinenbild(name, t=0.0, ko=None, licht=1.0, blick=-22, leinwand=520, unten=150, masse=2, **mehr):
    import bosse
    import maschinen as M
    from formen import gruppe, szene, stimmung

    bau, groesse = {**M.BAU, **bosse.BAU}[name]
    szene(40)
    stimmung(tinte="#12141c")
    M._lage.update(ko=ko, licht=licht, nr=0, still=None, gross=groesse, blick=blick)
    with gruppe((0, 0, 0), (0, 0, blick), groesse):
        bau(t, **mehr)
    stil.kamera((leinwand, leinwand), neigung=22, standlinie=unten)
    pfad = LAGER / "maschinen" / f"{name}{mehr.get('phase', '')}_{t}_{ko}.png"
    stil.rendern(str(pfad), (leinwand * masse, leinwand * masse))
    M.leuchten(pfad)
    return Image.open(pfad).convert("RGBA")


def maschinen(namen):
    import bosse
    import maschinen as M

    for name in namen or [*M.BAU, *bosse.BAU]:
        gross = name in bosse.BAU
        kw = {"leinwand": 760, "unten": 230} if gross else {}
        bilder = {}
        for phase in range(3 if name == "werk" else 1):
            mehr = {"phase": phase} if name == "werk" else {}
            vor = f"p{phase + 1}_" if name == "werk" else ""
            bilder[f"{vor}0"] = maschinenbild(name, 0.0, **kw, **mehr)
            bilder[f"{vor}1"] = maschinenbild(name, 0.5, **kw, **mehr)
        mehr = {"phase": 2} if name == "werk" else {}
        bilder["ko"] = maschinenbild(name, 0.0, ko=0.55, licht=0.1, **kw, **mehr)
        for art, im in zusammen_schneiden(bilder).items():
            if gross:
                im = im.resize((round(im.width * 0.8), round(im.height * 0.8)), Image.LANCZOS)
            speichern(im, f"figuren/{name}_{art}", 76)
        print(name, "fertig", flush=True)


HOCH = (900, 1300)
ORTE = ("garten", "obst", "lichtung", "furt", "muehle", "markt", "gassen", "berg", "pass", "hof", "hof_morgen", "heimweg")


def orte(namen):
    import kacheln
    import malen
    from geschichte import aufnahme, vor_himmel, vignette

    for ort in namen or ORTE:
        _, bauen, lampen, stimmung, hinten = kacheln.ORTE[ort][:5]
        male = kacheln.ORTE[ort][5] if len(kacheln.ORTE[ort]) > 5 else None

        def bau(ort=ort, bauen=bauen, lampen=lampen, hinten=hinten):
            kacheln.kamera(ort)
            cam = bpy.context.scene.camera.data
            cam.sensor_fit = "VERTICAL"
            cam.angle = math.radians(42)
            bauen()
            return lampen, hinten

        vorn, deckt, himmel, punkt = aufnahme(f"hoch_{ort}", bau, stimmung, HOCH)
        a = vor_himmel(vorn, deckt, np.asarray(himmel(*HOCH), np.float32))
        if male:
            male(a, punkt)
        speichern(malen.als_bild(vignette(a)).convert("RGB"), f"orte/{ort}", 70)
        print(ort, "fertig", flush=True)


def probe():
    teile = [hundebild(LAGER / "probe" / f"{n}.png", n, "stand", 0.0, 24, -34) for n in ("ronja", "gaius")]
    teile += [hundebild(LAGER / "probe" / "r2.png", "ronja", "schnappen", 4 / 7, 24, -30), hundebild(LAGER / "probe" / "r3.png", "ronja", "pirouette", 0.12, -20, 0)]
    teile += [maschinenbild("toaster"), maschinenbild("schnitter", leinwand=760, unten=230), maschinenbild("werk", leinwand=760, unten=230, phase=0), maschinenbild("kuehlschrank", ko=0.55, licht=0.1)]
    blatt = Image.new("RGB", (4 * 600, 2 * 600), "#4d6354")
    for i, im in enumerate(teile):
        im.thumbnail((600, 600))
        blatt.paste(im, (i % 4 * 600, i // 4 * 600), im)
    blatt.save(LAGER / "probe.png")


if __name__ == "__main__":
    was, *rest = sys.argv[1:]
    LAGER.mkdir(parents=True, exist_ok=True)
    {"hunde": hunde, "maschinen": maschinen, "orte": orte, "probe": lambda _: probe()}[was](rest)
