"""Werkzeuge, um Pixel-Grafiken aus Zeichenrastern zu bauen.

Ein Raster ist eine Liste gleich langer Zeichenketten; jedes Zeichen steht über
`palette.RASTER_PALETTE` für genau eine Farbe. Das hält die Sprites im Quelltext
lesbar und versionierbar – ein Diff zeigt, welche Pixel sich geändert haben.
"""

from typing import Iterable

from PIL import Image

from .palette import RASTER_PALETTE, Farbe

# Ein Raster: Zeilen von oben nach unten.
Raster = list[str]


def normiere(zeilen: Iterable[str]) -> Raster:
    """Füllt alle Zeilen mit `.` auf die Länge der längsten auf.

    Dadurch müssen die Raster im Quelltext nicht bis aufs Zeichen genau gleich
    lang sein – beim Zeichnen zählt nur, was tatsächlich gesetzt wurde.
    """
    zeilen = list(zeilen)
    breite = max((len(zeile) for zeile in zeilen), default=0)
    return [zeile.ljust(breite, ".") for zeile in zeilen]


def groesse(raster: Raster) -> tuple[int, int]:
    """(Breite, Höhe) in Pixeln."""
    return (len(raster[0]) if raster else 0, len(raster))


def setze(raster: Raster, x: int, y: int, zeichen: str) -> Raster:
    """Setzt ein einzelnes Pixel und gibt ein neues Raster zurück.

    Außerhalb liegende Koordinaten werden ignoriert, damit Aufrufer nicht bei
    jedem Funken und jedem `Z` die Grenzen prüfen müssen.
    """
    breite, hoehe = groesse(raster)
    if not (0 <= x < breite and 0 <= y < hoehe):
        return list(raster)
    neu = list(raster)
    zeile = neu[y]
    neu[y] = zeile[:x] + zeichen + zeile[x + 1 :]
    return neu


def male(raster: Raster, x: int, y: int, teil: Raster) -> Raster:
    """Kopiert ein kleineres Raster hinein; `.` im Teil bleibt durchsichtig."""
    ergebnis = list(raster)
    for dy, zeile in enumerate(teil):
        for dx, zeichen in enumerate(zeile):
            if zeichen != ".":
                ergebnis = setze(ergebnis, x + dx, y + dy, zeichen)
    return ergebnis


def verschiebe(raster: Raster, dx: int, dy: int) -> Raster:
    """Verschiebt den Inhalt; herausgeschobene Pixel fallen weg."""
    breite, hoehe = groesse(raster)
    leer = ["." * breite for _ in range(hoehe)]
    return male(leer, dx, dy, raster) if (dx, dy) != (0, 0) else list(raster)


def aufpolstern(raster: Raster, oben: int = 0, unten: int = 0) -> Raster:
    """Ergänzt leere Zeilen, z. B. um Platz für Funken oder ein `Z` zu schaffen."""
    breite, _ = groesse(raster)
    leerzeile = "." * breite
    return [leerzeile] * oben + list(raster) + [leerzeile] * unten


def zu_bild(raster: Raster) -> Image.Image:
    """Rechnet ein Raster in ein RGBA-Bild in Originalgröße um."""
    breite, hoehe = groesse(raster)
    bild = Image.new("RGBA", (breite, hoehe), (0, 0, 0, 0))
    pixel = bild.load()
    assert pixel is not None
    for y, zeile in enumerate(raster):
        for x, zeichen in enumerate(zeile):
            farbe: Farbe = RASTER_PALETTE.get(zeichen, RASTER_PALETTE["."])
            pixel[x, y] = farbe
    return bild


def sprite_sheet(frames: list[Raster], faktor: int) -> Image.Image:
    """Montiert Frames waagerecht und skaliert mit NEAREST hoch.

    `Image.NEAREST` ist hier zwingend: jede andere Interpolation würde die
    harten Pixelkanten weichzeichnen und die Pixel-Optik zerstören.
    """
    bilder = [zu_bild(frame) for frame in frames]
    breite = sum(bild.width for bild in bilder)
    hoehe = max(bild.height for bild in bilder)
    blatt = Image.new("RGBA", (breite, hoehe), (0, 0, 0, 0))
    x = 0
    for bild in bilder:
        blatt.paste(bild, (x, 0))
        x += bild.width
    return blatt.resize((breite * faktor, hoehe * faktor), Image.NEAREST)
