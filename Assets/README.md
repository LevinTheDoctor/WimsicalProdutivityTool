# Asset-Generator

Erzeugt die Pixel-Grafiken für das [Aufgaben-Tool](../README.md) mit Python und
Pillow: das Kuh-Maskottchen, die Quadranten-Icons und alles weitere Pixelige.

## Warum getrennt vom Tool?

Auf dem Arbeitsrechner gibt es kein Python. Deshalb läuft der Generator **nur zu
Hause**, und seine Ergebnisse werden als PNG nach `prodtool/public/sprites/`
geschrieben und **eingecheckt**. Das Tool selbst braucht weder Python noch Pillow.

Man muss den Generator also nur anfassen, wenn sich das Aussehen der Grafiken ändern
soll.

## Voraussetzungen

- Python ≥ 3.13
- [uv](https://docs.astral.sh/uv/) – verwaltet Umgebung und Abhängigkeiten

## Benutzung

```bash
cd Assets
uv sync          # einmalig: Umgebung anlegen, Pillow installieren
uv run assets    # Generator ausführen
```

Ausgabe geht nach `../prodtool/public/sprites/`.

## Aufbau

```
Assets/
├─ pyproject.toml
├─ reference/
│  └─ kuh.png            # Zeichenvorlage für das Maskottchen
└─ src/assets/
   ├─ __init__.py        # Einstiegspunkt von `uv run assets`
   ├─ palette.py         # Farbpalette, deckungsgleich mit dem Dracula-Theme
   └─ cow_sprites.py     # Sprite-Sheets der Kuh (ab Phase 4)
```

### `palette.py`

Enthält zwei Dinge: die Dracula-Farben aus `prodtool/src/index.css` und die
Kuh-Palette. `RASTER_PALETTE` bildet **ein Zeichen auf eine Farbe** ab – damit lassen
sich Sprites als lesbares Textraster schreiben:

```python
IDLE = [
    "..HH....HH..",
    ".WWWWWWWWWW.",
    ".WKKWWWWKKW.",
    ".WWWWNNWWWW.",
    "..RR....RR..",
]
```

`.` ist transparent, `W` weiß, `K` ein schwarzer Fleck, `N` die orange Schnauze,
`H` ein Horn, `R` ein Rollschuh-Rad. Hochskaliert wird immer mit `Image.NEAREST`,
damit die Kanten hart bleiben.

### `reference/kuh.png`

Die handgezeichnete Vorlage: weiß mit schwarzen Flecken, orange Schnauze, Hörner und
Rollschuh-Räder statt Hufen. Die Datei dient als optische Referenz beim Bauen der
Raster – sie wird nicht programmatisch eingelesen.

## Stand

Phase 0 legt nur die Palette und die Zielpfade fest. `cow_sprites.py` mit den
Zuständen `idle`, `rollen`, `freuen` und `schlafen` folgt in Phase 4.
