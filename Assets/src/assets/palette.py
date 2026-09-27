"""Farbpalette für alle generierten Pixel-Assets.

Eine gemeinsame Palette für Kuh, Icons und Rahmen sorgt dafür, dass die Sprites
zum Dracula-Theme der Oberfläche passen. Die Zeichenraster in `cow_sprites.py`
verweisen später über genau diese Einbuchstaben-Schlüssel auf die Farben.
"""

from typing import Final

# RGBA-Tupel; Alpha 0 bedeutet transparent.
Farbe = tuple[int, int, int, int]

# --- Dracula: identisch mit den Tokens in src/index.css -----------------------
HINTERGRUND: Final[Farbe] = (0x28, 0x2A, 0x36, 255)
ZEILE: Final[Farbe] = (0x44, 0x47, 0x5A, 255)
TEXT: Final[Farbe] = (0xF8, 0xF8, 0xF2, 255)
GEDIMMT: Final[Farbe] = (0x62, 0x72, 0xA4, 255)
LILA: Final[Farbe] = (0xBD, 0x93, 0xF9, 255)
GRUEN: Final[Farbe] = (0x50, 0xFA, 0x7B, 255)
PINK: Final[Farbe] = (0xFF, 0x79, 0xC6, 255)
ORANGE: Final[Farbe] = (0xFF, 0xB8, 0x6C, 255)
ROT: Final[Farbe] = (0xFF, 0x55, 0x55, 255)
GELB: Final[Farbe] = (0xF1, 0xFA, 0x8C, 255)
CYAN: Final[Farbe] = (0x8B, 0xE9, 0xFD, 255)

TRANSPARENT: Final[Farbe] = (0, 0, 0, 0)

# --- Kuh: weiß mit schwarzen Flecken, orange Schnauze, Rollschuh-Räder --------
KUH_WEISS: Final[Farbe] = (0xF8, 0xF8, 0xF2, 255)
KUH_SCHATTEN: Final[Farbe] = (0xC8, 0xC8, 0xD4, 255)
KUH_FLECK: Final[Farbe] = (0x1E, 0x1F, 0x29, 255)
KUH_SCHNAUZE: Final[Farbe] = (0xFF, 0xB8, 0x6C, 255)
KUH_HORN: Final[Farbe] = (0xE6, 0xD8, 0xB0, 255)
KUH_AUGE: Final[Farbe] = (0x1E, 0x1F, 0x29, 255)
ROLLE: Final[Farbe] = (0xBD, 0x93, 0xF9, 255)

# Zeichen → Farbe. Ein Zeichen im Raster entspricht genau einem Pixel.
# Der Punkt steht für transparent, damit sich Raster gut lesen lassen.
RASTER_PALETTE: Final[dict[str, Farbe]] = {
    ".": TRANSPARENT,
    "W": KUH_WEISS,
    "S": KUH_SCHATTEN,
    "K": KUH_FLECK,
    "N": KUH_SCHNAUZE,
    "H": KUH_HORN,
    "A": KUH_AUGE,
    "R": ROLLE,
    "L": LILA,
    "G": GRUEN,
    "P": PINK,
    "O": ORANGE,
    "Y": GELB,
    "C": CYAN,
    "D": GEDIMMT,
    "T": TEXT,
}
