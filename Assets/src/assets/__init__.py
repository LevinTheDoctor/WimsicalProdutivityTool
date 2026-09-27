"""Asset-Generator für das Aufgaben-Tool.

Wird nur zu Hause ausgeführt (am Arbeitsrechner ist kein Python verfügbar).
Die Ergebnisse landen als PNG in `prodtool/public/sprites/` und werden
eingecheckt – das Tool selbst braucht deshalb kein Python.

Alles wird mit `Image.NEAREST` hochskaliert, damit die Pixelkanten hart
bleiben. Im Browser wird dann höchstens halbiert (also exakt 2:1), was mit
`image-rendering: pixelated` ohne Flimmern aussieht.
"""

import json
from pathlib import Path

from . import cow_sprites, icons
from .raster import sprite_sheet

# Von src/assets/ drei Ebenen hoch zum Repo-Wurzelverzeichnis.
REPO_WURZEL = Path(__file__).resolve().parents[3]
PUBLIC = REPO_WURZEL / "prodtool" / "public"
SPRITE_ZIEL = PUBLIC / "sprites"
ICON_ZIEL = SPRITE_ZIEL / "icons"
REFERENZ = Path(__file__).resolve().parents[2] / "reference"

# Vergrößerungsfaktor für alle erzeugten PNGs.
FAKTOR = 4


def schreibe_kuh() -> dict[str, object]:
    """Erzeugt die Sprite-Sheets der Kuh und liefert die Daten fürs Manifest."""
    zustaende: dict[str, object] = {}
    for name, frames in cow_sprites.ZUSTANDS_FRAMES.items():
        fps = cow_sprites.ZUSTANDS_TEMPO[name]
        datei = f"kuh-{name}.png"
        bilder = [cow_sprites.kuh_frame(frame) for frame in frames]
        sprite_sheet(bilder, FAKTOR).save(SPRITE_ZIEL / datei)
        zustaende[name] = {"datei": datei, "frames": len(frames), "fps": fps}
        print(f"  {datei}  ({len(frames)} Frames, {fps} fps)")
    return zustaende


def schreibe_anziehsachen() -> list[dict[str, object]]:
    """Erzeugt je Anziehsache und Zustand ein eigenes Sprite-Sheet.

    Eine Ebene je Teil statt einer Zeichnung je Kombination: Bei vier Teilen
    wären das sonst sechzehn Sätze pro Zustand. Das Frontend legt die Ebenen
    einfach übereinander – sie teilen sich Leinwand und Bewegung.
    """
    sachen: list[dict[str, object]] = []
    for sache in cow_sprites.ANZIEHSACHEN:
        dateien: dict[str, str] = {}
        for zustand, frames in cow_sprites.ZUSTANDS_FRAMES.items():
            datei = f"kuh-{sache.name}-{zustand}.png"
            bilder = [cow_sprites.sache_frame(frame, sache) for frame in frames]
            sprite_sheet(bilder, FAKTOR).save(SPRITE_ZIEL / datei)
            dateien[zustand] = datei
        sachen.append(
            {"name": sache.name, "beschriftung": sache.beschriftung, "dateien": dateien}
        )
        print(f"  kuh-{sache.name}-*.png  ({sache.beschriftung})")
    return sachen


def schreibe_icons() -> None:
    """Erzeugt je Icon eine gedimmte und eine aktive Fassung.

    Beide entstehen aus demselben Raster – nur das Tintenzeichen wird getauscht.
    So bleibt die Zeichnung an einer Stelle gepflegt.
    """
    ICON_ZIEL.mkdir(parents=True, exist_ok=True)
    for name, raster in icons.ICONS.items():
        for suffix, farbzeichen in (("", "D"), ("-aktiv", "L")):
            eingefaerbt = icons.eingefaerbt(raster, farbzeichen)
            sprite_sheet([eingefaerbt], FAKTOR).save(ICON_ZIEL / f"{name}{suffix}.png")
    print(f"  icons/  ({len(icons.ICONS)} Symbole, je gedimmt und aktiv)")


def schreibe_favicon() -> None:
    """Erzeugt das Favicon als Kuhkopf in zwei Größen.

    Zwei Dateien statt einer: 32 Pixel für den Tab – das ist das Doppelte der
    Zeichnung und bleibt dadurch pixelgenau – und 192 Pixel für Lesezeichen und
    den Startbildschirm, wo das Bild groß dargestellt wird.
    """
    for kante, faktor in ((32, 2), (192, 12)):
        name = "favicon.png" if kante == 32 else f"favicon-{kante}.png"
        sprite_sheet([cow_sprites.KUH_KOPF], faktor).save(PUBLIC / name)
        print(f"  {name}  ({kante}x{kante})")


def main() -> None:
    """Einstiegspunkt von `uv run assets`."""
    SPRITE_ZIEL.mkdir(parents=True, exist_ok=True)
    print(f"Asset-Generator → {SPRITE_ZIEL}")
    print(f"  Vorlage: {REFERENZ / 'kuh.png'}")

    zustaende = schreibe_kuh()
    anziehsachen = schreibe_anziehsachen()
    schreibe_icons()
    schreibe_favicon()

    # Manifest: Framegröße und Geschwindigkeit stehen nur hier, damit das
    # Frontend keine Zahlen doppelt pflegen muss.
    manifest = {
        "frameBreite": cow_sprites.FRAME_BREITE,
        "frameHoehe": cow_sprites.FRAME_HOEHE,
        "faktor": FAKTOR,
        "zustaende": zustaende,
        "anziehsachen": anziehsachen,
    }
    (SPRITE_ZIEL / "kuh.json").write_text(
        json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )
    print("  kuh.json")
    print("Fertig.")
