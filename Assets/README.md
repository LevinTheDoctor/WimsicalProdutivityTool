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

Die Ausgabe geht nach `../prodtool/public/`:

- `sprites/kuh-*.png` und `sprites/kuh.json` – die Sprite-Sheets des Maskottchens
  und ihr Manifest (Framegröße, Frameanzahl, Tempo)
- `sprites/icons/*.png` – Dock- und Quadranten-Symbole, je gedimmt und aktiv
- `favicon.png` und `favicon-192.png` – der Kuhkopf als Browser-Symbol

## Aufbau

```
Assets/
├─ pyproject.toml
├─ reference/
│  └─ kuh.png            # Zeichenvorlage für das Maskottchen
└─ src/assets/
   ├─ __init__.py        # Einstiegspunkt von `uv run assets`
   ├─ palette.py         # Farbpalette, deckungsgleich mit dem Dracula-Theme
   ├─ raster.py          # Zeichenraster → Bild, Sprite-Sheets, NEAREST
   ├─ cow_sprites.py     # Kuh: Grundraster, Frames, Kopf fürs Favicon
   └─ icons.py           # 16x16-Symbole fürs Dock und die Quadranten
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

### Ein Grundraster, viele Frames

Ausgezeichnet ist nur **eine** Kuh. Die zwölf Frames der vier Zustände entstehen
daraus durch kleine Pixel-Operationen: Augen schließen, Körper um ein Pixel
anheben, Felgenmarkierung weiterdrehen, Funken oder ein `Z` darüberlegen. Das
hält die Datei kurz und sorgt dafür, dass alle Zustände dieselbe Kuh zeigen.

Die Kuh ist nur nach rechts gezeichnet – die Gegenrichtung spiegelt das Frontend
per CSS.
