"""Packt Einzelbilder zu WebP-Atlanten und fügt die Manifest-Teile zusammen.

Als Skript: teile/{hunde,maschinen,karten,fundgrube}.json -> manifest.json (Vertrag `Manifest` in
src/shared/types.ts). Fehlende Teile werden gemeldet und übersprungen.
Als Modul: atlas(...), webp(...) und teil_schreiben(...) für alle anderen Skripte. Namen dürfen Ordner enthalten:
atlas("maschinen/toaster", {...}) schreibt public/assets/maschinen/toaster_0.webp und .json.
Braucht pillow: uv run --no-project --python 3.13 --with pillow python grafik/packen.py
"""
import json
import sys
from pathlib import Path

from PIL import Image

ASSETS = Path(__file__).resolve().parent.parent / "public" / "assets"
SEITE = 2048
RAND = 2
TEILE = ("hunde", "maschinen", "karten", "fundgrube")


def webp(bild, name, qualitaet=88, alpha=100):
    """Speichert ein Bild unter public/assets/<name>.webp ohne Metadaten. Gibt den Pfad im Manifest zurück.

    alpha: Qualität der Deckung, 100 = verlustfrei. Darunter gibt es weniger Zwischenstufen am Rand."""
    ziel = ASSETS / f"{name}.webp"
    ziel.parent.mkdir(parents=True, exist_ok=True)
    bild.save(ziel, "WEBP", quality=qualitaet, alpha_quality=alpha, method=6, exact=False)
    return f"{name}.webp"


def deckend(bild):
    """Kasten (x0, y0, x1, y1) der sichtbar deckenden Bildpunkte. Schwächere Randpunkte zählen nicht."""
    return bild.getchannel("A").point(lambda w: 255 * (w > 96)).getbbox()


def angeschnitten(bild):
    """Berührt das Motiv den Bildrand (unten 1 px, sonst 2 px Luft), fehlt vermutlich ein Stück."""
    x0, y0, x1, y1 = deckend(bild)
    return x0 < 2 or y0 < 2 or x1 > bild.width - 2 or y1 > bild.height - 1


def atlas(name, bilder, qualitaet=88, seite_max=SEITE, anker=None, alpha=100):
    """bilder: {bildname: Pfad oder Image}. Beschneidet, packt in Zeilen, schreibt Phaser-JSON-Hash.

    Gibt [json-Pfade] zurück; bei Bedarf mehrere Seiten <name>_0, <name>_1, ...
    anker: {bildname: (x, y)} in Bildpixeln des ganzen Bilds. Phaser setzt den Ursprung der Figur dann von selbst.
    seite_max über SEITE nur für Bildfolgen der Menüs, die nie auf die Grafikkarte kommen.
    """
    teile = []
    for bildname, quelle in bilder.items():
        im = (quelle if isinstance(quelle, Image.Image) else Image.open(quelle)).convert("RGBA")
        kasten = im.getchannel("A").getbbox() or (0, 0, 1, 1)
        teile.append((bildname, im.crop(kasten), kasten, im.size))
    teile.sort(key=lambda t: (-t[1].height, t[0]))
    seiten, x, y, zeile = [], seite_max, seite_max, 0
    for bildname, im, kasten, ganz in teile:
        b, h = im.size
        if b + 2 * RAND > seite_max or h + 2 * RAND > seite_max:
            raise ValueError(f"{bildname} ist grösser als {seite_max} px")
        if x + b + RAND > seite_max:
            x, y, zeile = RAND, y + zeile + RAND, h
        if not seiten or y + h + RAND > seite_max:
            seiten.append([])
            x, y, zeile = RAND, RAND, h
        seiten[-1].append((bildname, im, kasten, ganz, x, y))
        x += b + RAND
    pfade = []
    for i, seite in enumerate(seiten):
        breite = max(x + im.width for _, im, _, _, x, _ in seite) + RAND
        hoehe = max(y + im.height for _, im, _, _, _, y in seite) + RAND
        blatt = Image.new("RGBA", (breite, hoehe))
        frames = {}
        for bildname, im, kasten, ganz, x, y in seite:
            blatt.paste(im, (x, y))
            frames[bildname] = {
                "frame": {"x": x, "y": y, "w": im.width, "h": im.height},
                "rotated": False,
                "trimmed": True,
                "spriteSourceSize": {"x": kasten[0], "y": kasten[1], "w": im.width, "h": im.height},
                "sourceSize": {"w": ganz[0], "h": ganz[1]},
            }
            if anker and bildname in anker:
                ax, ay = anker[bildname]
                frames[bildname]["pivot"] = {"x": round(ax / ganz[0], 5), "y": round(ay / ganz[1], 5)}
        datei = f"{name}_{i}"
        webp(blatt, datei, qualitaet, alpha)
        meta = {"image": Path(datei).name + ".webp", "size": {"w": breite, "h": hoehe}, "scale": "1"}
        (ASSETS / f"{datei}.json").write_text(json.dumps({"frames": frames, "meta": meta}, separators=(",", ":")))
        pfade.append(f"{datei}.json")
    return pfade


def teil_schreiben(name, daten):
    """Schreibt oder ergänzt public/assets/teile/<name>.json (oberste Ebene und eine Ebene darunter)."""
    ziel = ASSETS / "teile" / f"{name}.json"
    ziel.parent.mkdir(parents=True, exist_ok=True)
    alt = json.loads(ziel.read_text()) if ziel.exists() else {}
    _mischen(alt, daten)
    ziel.write_text(json.dumps(alt, indent=1, ensure_ascii=False, sort_keys=True) + "\n")


def _mischen(ziel, quelle):
    for k, v in quelle.items():
        if isinstance(v, dict) and isinstance(ziel.get(k), dict):
            ziel[k].update(v)
        else:
            ziel[k] = v


def zusammenfuegen():
    """Fügt die Teile zusammen. Gibt die Namen der fehlenden zurück."""
    manifest = {"hunde": {}, "ronja": {}, "maschinen": {}, "karten": {}, "sprites": {}, "bilder": {}}
    fehlt = []
    for teil in TEILE:
        pfad = ASSETS / "teile" / f"{teil}.json"
        if pfad.exists():
            _mischen(manifest, json.loads(pfad.read_text()))
        else:
            fehlt.append(teil)
            print(f"packen: teile/{teil}.json fehlt noch, übersprungen", file=sys.stderr)
    (ASSETS / "manifest.json").write_text(json.dumps(manifest, indent=1, ensure_ascii=False, sort_keys=True) + "\n")
    return fehlt


if __name__ == "__main__":
    zusammenfuegen()
