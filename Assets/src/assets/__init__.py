"""Asset-Generator für das Aufgaben-Tool.

Wird nur zu Hause ausgeführt (am Arbeitsrechner ist kein Python verfügbar).
Die Ergebnisse landen als PNG in `prodtool/public/sprites/` und werden
eingecheckt – das Tool selbst braucht deshalb kein Python.

Stand Phase 0: nur die Palette und die Zielpfade. Die Sprite-Erzeugung kommt
mit Phase 4 in `cow_sprites.py` dazu.
"""

from pathlib import Path

from . import palette

# Von src/assets/ drei Ebenen hoch zum Repo-Wurzelverzeichnis.
REPO_WURZEL = Path(__file__).resolve().parents[3]
SPRITE_ZIEL = REPO_WURZEL / "prodtool" / "public" / "sprites"
REFERENZ = Path(__file__).resolve().parents[2] / "reference"


def main() -> None:
    """Einstiegspunkt von `uv run assets`."""
    print("Asset-Generator für das Aufgaben-Tool")
    print(f"  Palette:     {len(palette.RASTER_PALETTE)} Rasterfarben")
    print(f"  Vorlage aus: {REFERENZ}")
    print(f"  Sprites nach: {SPRITE_ZIEL}")
    print()
    print("Phase 4 ergänzt hier die Sprite-Erzeugung (cow_sprites.py).")
