"""Bilder für das Kartenspiel: Hunde, Maschinen, Orte im Hochformat, Titelbild und App-Symbole.

grafik/blender.sh grafik/deck.py hunde [name ...]           alle sieben Hunde: Kampfbilder und Kartenposen
grafik/blender.sh grafik/deck.py maschinen [name ...]
grafik/blender.sh grafik/deck.py orte [name ...]
grafik/blender.sh grafik/deck.py symbole [name ...]
grafik/blender.sh grafik/deck.py bilder [name ...]         Titelbild, Aktbilder, Schlussbilder, dazu akt1_gaius usw. für die anderen Hunde (--grob: Probe ins Zwischenlager)
grafik/blender.sh grafik/deck.py icons
grafik/blender.sh grafik/deck.py alles                     alles neu, samt Kontrollblättern
grafik/blender.sh grafik/deck.py blatt [name ...]           Kontrollblätter nach docs/referenz/, Bilder in Spielgrösse (doppelte Auflösung)
hunde, maschinen, orte, bilder und symbole nehmen dazu --fehlende: Was schon in public/assets liegt, bleibt unberührt.
Die Module daneben stammen aus ronja-td und werden hier nur benutzt.
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import bpy  # noqa: E402, F401
import numpy as np  # noqa: E402
from PIL import Image, ImageDraw  # noqa: E402

import ansicht  # noqa: E402
import hund  # noqa: E402
import stil  # noqa: E402

WURZEL = Path(__file__).resolve().parent.parent
LAGER = WURZEL / "node_modules" / ".cache" / "grafik"
ASSETS = WURZEL / "public" / "assets"
HUNDE = ("ronja", "gaius", "hera", "yuki", "ivy", "ava", "tschiggi")
GROESSE = {"ronja": 1.1, "ivy": 1.06}
KAMPFGROESSE = {"gaius": 0.9, ("gaius", "pirouette"): 0.81, ("ava", "pirouette"): 0.93}  # Der Grösste ragt sonst aus dem Rahmen, den sich alle teilen
ZUBEHOER = {"yuki": ["weste"]}
KAMPFBREITE, KAMPFHOEHE = 400, 330  # Leinwand im Massstab 1, gerendert wird doppelt
RAHMEN = (68, 153, 732, 607)  # Ausschnitt aller Kampfbilder, 664 x 454: Darauf rechnet src/ui/kampf/buehne.ts, die Pfoten stehen immer gleich hoch
ANGRIFF = {"ronja": "schnappen", "gaius": "schnappen", "hera": "wurf", "yuki": "stampfen", "ivy": "schuetteln", "ava": "heulen", "tschiggi": "graben"}
#            Pose, Phase, Drehung, Kopfdrehung
KAMPF = {
    "ruhe": ("stand", 0.0, 24, -34),
    "ausholen": (None, 3 / 7, 24, -34),
    "angriff": (None, 4 / 7, 24, -30),
    "treffer": ("treffer", 0.45, 24, -20),
    "muede": ("muede", 0.0, -14, -30),
}
# Beim Ausholen dreht sich der Kopf mit. Damit das Gesicht zu sehen bleibt, schauen diese zwei weiter zu uns
SCHAU = {("hera", "ausholen"): -76, ("ivy", "ausholen"): -60}
#            Pose, Phase, Drehung, Kopfdrehung
KARTEN = {
    "biss": ("schnappen", 3 / 7, 14, -24), "bellen": ("bellen", 4 / 7, -34, -10), "heulen": ("heulen", 4 / 7, -30, 0),
    "wurf": ("wurf", 4 / 7, -30, -10), "graben": ("graben", 3 / 7, -30, 0), "stampfen": ("stampfen", 3 / 7, -30, 0),
    "schuetteln": ("schuetteln", 4 / 7, -40, 0), "lauf": ("lauf", 0.5, -14, -8), "sprung": ("sprung", 0.6, -18, -8),
    "fall": ("fall", 0.2, -24, 0), "pirouette": ("pirouette", 0.12, -20, 0), "sitz": ("sitz", 0.2, -40, 0),
    "schmusen": ("schmusen", 0.2, -36, 0), "liegen": ("liegen", 0.2, -26, 0), "wache": ("wache", 0.0, -42, -10),
}


def fehlt(name):
    """Mit --fehlende wird nur gerendert, was noch nicht da ist: Jeder neue Lauf ändert sonst die Bytes aller Bilder."""
    return "--fehlende" not in sys.argv or not (ASSETS / f"{name}.webp").exists()


def speichern(im, name, qualitaet=80, alpha=80):
    ziel = ASSETS / f"{name}.webp"
    ziel.parent.mkdir(parents=True, exist_ok=True)
    im.save(ziel, "WEBP", quality=qualitaet, alpha_quality=alpha, method=6)
    return ziel


def hundebild(pfad, name, pose, phase, drehung, schau, breite=KAMPFBREITE, hoehe=KAMPFHOEHE, masse=2, mal=1.0):
    ueber = {"schau": schau}
    if pose == "muede" and hund.daten(name)["ohr"]["typ"] != "haenge":
        ueber["ohr"] = (3.2, 3.2)
    zubehoer = list(ZUBEHOER.get(name) or hund.daten(name).get("traegt", ["geschirr"]))
    if name == "hera" and (pose in ("stand", "wache", "sitz", "lauf") or pose == "wurf" and phase < 0.5):
        zubehoer.append("ball")
    sc = stil.leer()
    sc.cycles.samples = 24
    ansicht.kamera_figur((breite, hoehe), standlinie=60)
    hund.kontur_ausrichten(hund.stelle(name, pose, phase, drehung=drehung, groesse=GROESSE.get(name, 1.0) * mal, zubehoer=zubehoer, ueber=ueber))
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


def kampfbilder(name):
    lagen = {art: (pose or ANGRIFF[name], *rest) for art, (pose, *rest) in KAMPF.items()}
    lagen |= {f"dreh{i}": ("pirouette", i / 6, 0, 0) for i in range(6)}
    for art, (pose, phase, dreh, schau) in lagen.items():
        im = hundebild(LAGER / "hunde" / f"{name}_{art}.png", name, pose, phase, dreh, SCHAU.get((name, art), schau), mal=KAMPFGROESSE.get((name, pose), KAMPFGROESSE.get(name, 1.0)))
        x0, y0, x1, y1 = im.getchannel("A").getbbox()
        if x0 < RAHMEN[0] or y0 < RAHMEN[1] or x1 > RAHMEN[2] or y1 > RAHMEN[3]:
            print(f"{name}_{art}: ragt aus dem Rahmen {(x0, y0, x1, y1)}")
        speichern(im.crop(RAHMEN), f"figuren/{name}_{art}")


def hunde(namen):
    for name in namen or HUNDE:
        if fehlt(f"figuren/{name}_dreh5"):
            kampfbilder(name)
        for art, (pose, phase, dreh, schau) in KARTEN.items():
            if fehlt(f"karten/{name}_{art}"):
                im = hundebild(LAGER / "hunde" / f"{name}_k_{art}.png", name, pose, phase, dreh, schau)
                speichern(im.crop(im.getchannel("A").getbbox()), f"karten/{name}_{art}", 78, 70)
        print(name, "fertig", flush=True)


AKT1 = ("toaster", "waschmaschine", "drohne", "tumbler", "maehroboter", "mikrowelle", "schnitter")
# Wald, Bach und Pass
GEBIETE = ("laubblaeser", "holzspalter", "haecksler", "hochdruckreiniger", "tauchsieder", "pumpe", "schneekanone", "seilwinde")
MASCHINEN = (*AKT1, "geschirrspueler", "boiler", "backofen", "kuehlschrank", "kehrmaschine", "laufband", "presse", "werk", *GEBIETE)


# Alle schauen nach links unten zu Ronja. Der Tumbler ist ein Rad: Erst quer gestellt rollt er dorthin.
BLICK = {"tumbler": -100}


def maschinenbild(name, t=0.0, ko=None, licht=1.0, blick=-22, leinwand=520, unten=150, masse=2, **mehr):
    import bosse
    import deck_maschinen
    import maschinen as M
    from formen import gruppe, szene, stimmung

    bau, groesse = {**M.BAU, **bosse.BAU, **deck_maschinen.BAU}[name]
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


def ko_einpassen(bilder, luft=1.3, unten=150):
    """Trümmer liegen weit herum. Damit ihretwegen nicht jedes Bild breite leere Ränder bekommt, werden sie um den Standpunkt kleiner."""
    def halb(im):
        x0, _, x1, _ = im.getchannel("A").getbbox()
        return max(im.width / 2 - x0, x1 - im.width / 2)

    ko = bilder["ko"]
    g = max(0.7, min(1.0, luft * max(halb(im) for n, im in bilder.items() if n != "ko") / halb(ko)))
    klein = ko.resize((round(ko.width * g), round(ko.height * g)), Image.LANCZOS)
    stand = ko.height - 2 * unten
    aus = Image.new("RGBA", ko.size)
    aus.paste(klein, ((ko.width - klein.width) // 2, round(stand - stand * g)))
    return {**bilder, "ko": aus}


def maschinen(namen):
    """Alle im gleichen Massstab: Bildgrösse mal ein fester Wert gibt im Spiel die richtigen Grössenverhältnisse."""
    import bosse

    for name in namen or MASCHINEN:
        if not fehlt(f"figuren/{name}_ko"):
            continue
        kw = {"leinwand": 760, "unten": 230} if name in bosse.BAU else {}
        kw["blick"] = BLICK.get(name, -22)
        bilder = {}
        for phase in range(3 if name == "werk" else 1):
            mehr = {"phase": phase} if name == "werk" else {}
            vor = f"p{phase + 1}_" if name == "werk" else ""
            bilder[f"{vor}0"] = maschinenbild(name, 0.0, **kw, **mehr)
            bilder[f"{vor}1"] = maschinenbild(name, 0.5, **kw, **mehr)
        mehr = {"phase": 2} if name == "werk" else {}
        bilder["ko"] = maschinenbild(name, 0.0, ko=0.55, licht=0.1, **kw, **mehr)
        for art, im in zusammen_schneiden(ko_einpassen(bilder, unten=kw.get("unten", 150))).items():
            speichern(im, f"figuren/{name}_{art}", 80)
        print(name, "fertig", flush=True)


def orte(namen):
    import deck_orte as O
    import malen
    from geschichte import aufnahme, vor_himmel, vignette

    for ort in [n for n in namen if n != "--grob"] or O.ORTE:
        if "--grob" not in namen and not fehlt(f"orte/{ort}"):
            continue
        bauen, lampen, stimmung, hinten, kamera = {**O.ORTE, **O.BILDER}[ort]

        def bau():
            O.kamera(**kamera)
            bauen()
            return lampen, hinten

        vorn, deckt, himmel, _ = aufnahme(f"hoch_{ort}", bau, stimmung, O.GROESSE)
        a = vor_himmel(vorn, deckt, np.asarray(himmel(*O.GROESSE), np.float32))
        im = malen.als_bild(vignette(a)).convert("RGB")
        if "--grob" in namen:
            im.save(LAGER / f"grob_{ort}.png")
        else:
            im.save(LAGER / f"ort_{ort}.png")
            speichern(im, f"orte/{ort}", 82)
        print(ort, "fertig", flush=True)


def bilder(namen):
    """Titelbild, Aktbilder und Schlussbilder."""
    import deck_orte as O

    orte([*([n for n in namen if n != "--grob"] or O.BILDER), *[n for n in namen if n == "--grob"]])


def icons(_=()):
    """App-Symbole: Ronja vor einem Zahnrad, im Maul eine Schraube. Deckend und randvoll, auch für den iOS-Startbildschirm."""
    import deck_symbole as D
    import symbole as S
    from formen import gruppe, kiste, szene, verlauf

    ziel = WURZEL / "public" / "icons"
    ziel.mkdir(parents=True, exist_ok=True)
    for name, rand, groessen in (("icon", 1.0, (512, 192)), ("icon-maskable", 0.8, (512,))):
        szene(64)
        stil.kamera((512, 512), neigung=0, standlinie=256)
        kiste((0, 9, 0), (6, 0.1, 6), verlauf([(-1.3, "#e0683c"), (0.0, "#8a3f6a"), (1.3, "#232a5c")]), rund=0, linie=0)
        with gruppe((0, 0, 0), groesse=rand):
            with gruppe((0, 6, 0.05), (0, 11, 0), 4.1):
                D.form(D.zahnrad_umriss(0.29, 10), "#7f93a6", 0.1, linie=0.018)
                D.belag(S.kreis_umriss(0.17), "#7fe6ff", y=-0.06)
            S.ronja((-0.13, 0, -2.2), 3.7, -62, maul=0.35, zunge=False)
            with gruppe((0.07, -2.6, -0.17), (0, 82, 0), 1.6):
                D.schraube()
        pfad = LAGER / "icons" / f"{name}.png"
        stil.rendern(str(pfad), (512, 512))
        for g in groessen:
            im = Image.open(pfad).convert("RGB").resize((g, g), Image.LANCZOS)
            # Neu aufgebaut, damit keine Textblöcke mit Dateipfaden aus Blender mitkommen
            Image.frombytes("RGB", im.size, im.tobytes()).save(ziel / f"{name}-{g}.png", optimize=True)
    print("Icons fertig", flush=True)


def alles(_=()):
    """Jedes Bild neu, danach die Kontrollblätter."""
    for satz in (hunde, orte, maschinen, symbole, bilder, icons, blatt):
        satz([])


def symbole(namen):
    """Ohne Namen alle; was dort nicht mehr vorkommt, fliegt aus dem Ordner."""
    import deck_symbole as D

    for name in namen or D.SYMBOLE:
        if fehlt(f"symbole/{name}"):
            speichern(D.rendern(name, LAGER / "symbole"), f"symbole/{name}", 86, 90)
    if not namen:
        for p in (ASSETS / "symbole").glob("*.webp"):
            if p.stem not in D.SYMBOLE:
                p.unlink()
    print("Symbole fertig", flush=True)


def symbolblatt():
    """Je Symbol 96, 48 und 24 Bildpunkte auf dunklem und 24 auf hellem Grund."""
    import deck_symbole as D

    b, h, spalten = 150, 118, 12
    aus = Image.new("RGB", (spalten * b, math.ceil(len(D.SYMBOLE) / spalten) * h), "#26323c")
    z = ImageDraw.Draw(aus)
    for i, name in enumerate(D.SYMBOLE):
        im = Image.open(ASSETS / "symbole" / f"{name}.webp").convert("RGBA")
        x, y = i % spalten * b, i // spalten * h
        aus.paste("#e8dcc0", (x + 104, y + 74, x + 134, y + 104))
        for g, dx, dy in ((96, 2, 4), (40, 100, 2), (24, 107, 46), (24, 107, 77)):
            k = im.resize((g, g), Image.LANCZOS)
            aus.paste(k, (x + dx, y + dy), k)
        z.text((x + 3, y + h - 14), name[:24], fill="#c8d4dc")
    return aus


def blatt_schreiben(im, name):
    ziel = WURZEL / "docs" / "referenz" / f"{name}.webp"
    for q in (80, 65, 50, 35):
        im.save(ziel, "WEBP", quality=q, method=6)
        if ziel.stat().st_size <= 300_000:
            break
    print(ziel.name, im.size, ziel.stat().st_size // 1000, "KB")


def raster(namen, zelle, spalten, grund, breite):
    """Bilder auf gleicher Standlinie, `breite` Bildpixel breit gezeigt (doppelt so viel wie CSS-Pixel im Spiel)."""
    b, h = zelle
    aus = Image.new("RGB", (spalten * b, math.ceil(len(namen) / spalten) * h), grund)
    z = ImageDraw.Draw(aus)
    for i, name in enumerate(namen):
        im = Image.open(ASSETS / f"{name}.webp").convert("RGBA")
        g = min(1.0, breite / im.width, (h - 24) / im.height)
        im = im.resize((round(im.width * g), round(im.height * g)), Image.LANCZOS)
        x, y = i % spalten * b, i // spalten * h
        aus.paste(im, (x + (b - im.width) // 2, y + h - 18 - im.height), im)
        z.text((x + 4, y + h - 14), name.split("/")[-1], fill="#ffffff")
    return aus


def vorhanden(ordner, muster="*"):
    return sorted(f"{ordner}/{p.stem}" for p in (ASSETS / ordner).glob(f"{muster}.webp"))


BESETZUNG = {
    "garten": ("toaster_0", "waschmaschine_1"), "obst": ("schnitter_0",), "markt": ("geschirrspueler_0", "boiler_1"),
    "gassen": ("kehrmaschine_0",), "berg": ("laufband_0", "presse_0"), "hof": ("werk_p1_0",),
    "wald": ("laubblaeser_0", "holzspalter_0", "gaius_ruhe"), "lichtung": ("haecksler_0", "hera_ruhe"), "furt": ("hochdruckreiniger_0", "tauchsieder_0", "yuki_ruhe"),
    "muehle": ("pumpe_0", "ivy_ruhe"), "pass": ("schneekanone_0", "seilwinde_0", "ava_ruhe"), "heimweg": ("toaster_0", "kehrmaschine_0", "tschiggi_ruhe"),
}


def buehnen():
    """Ausschnitt eines Handys (390 x 844), Gegner auf 45 %, Hund auf 60 % der Höhe. Dunkel: der Kartenfächer."""
    b, h = 600, 1300
    aus = Image.new("RGB", (6 * 400, 2 * 867))
    for i, (ort, figuren) in enumerate(BESETZUNG.items()):
        *gegner, hund_ = figuren if figuren[-1].endswith("_ruhe") else (*figuren, "ronja_ruhe")
        im = Image.open(ASSETS / "orte" / f"{ort}.webp").convert("RGBA").crop((150, 0, 750, h))
        for k, name in enumerate([*gegner, hund_]):
            f = Image.open(ASSETS / "figuren" / f"{name}.webp").convert("RGBA")
            f = f.resize((round(f.width * 0.69), round(f.height * 0.69)), Image.LANCZOS)
            x, y = (160, 0.62) if name == hund_ else ((300 if len(gegner) == 1 else 270 + 200 * k), 0.47)
            if name == hund_:
                f = f.resize((round(f.width * 0.85), round(f.height * 0.85)), Image.LANCZOS)
            im.alpha_composite(f, (max(0, x - f.width // 2), round(h * y) - f.height))
        im.alpha_composite(Image.new("RGBA", (b, round(h * 0.28)), (10, 12, 24, 130)), (0, round(h * 0.72)))
        aus.paste(im.convert("RGB").resize((400, 867), Image.LANCZOS), (i % 6 * 400, i // 6 * 867))
    return aus


BLAETTER = {
    "buehnen": lambda: blatt_schreiben(buehnen(), "blatt_buehnen"),
    "figuren": lambda: blatt_schreiben(raster([n for x in HUNDE for n in vorhanden("figuren", f"{x}_*")], (200, 150), 11, "#5d7f4a", 190), "blatt_figuren"),
    "maschinen": lambda: blatt_schreiben(raster([n for m in MASCHINEN for n in vorhanden("figuren", f"{m}_*")], (300, 280), 6, "#4a5a63", 300), "blatt_maschinen"),
    "bilder": lambda: blatt_schreiben(raster([f"orte/{n}" for n in ("titel", "akt1", "akt2", "akt3", "ende_sieg", "ende_schlaf")], (400, 600), 3, "#26323c", 390), "blatt_bilder"),
    "symbole": lambda: blatt_schreiben(symbolblatt(), "blatt_symbole"),
    "karten": lambda: blatt_schreiben(raster(vorhanden("karten"), (170, 170), 15, "#7a5a8c", 160), "blatt_karten"),
}


def blatt(namen):
    for n in namen or BLAETTER:
        BLAETTER[n]()


if __name__ == "__main__":
    was, *rest = [a for a in sys.argv[1:] if a != "--fehlende"]
    LAGER.mkdir(parents=True, exist_ok=True)
    {"hunde": hunde, "maschinen": maschinen, "orte": orte, "symbole": symbole, "bilder": bilder, "icons": icons, "alles": alles, "blatt": blatt}[was](rest)
