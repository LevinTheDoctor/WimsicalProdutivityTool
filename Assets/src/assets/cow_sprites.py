"""Die Pixel-Kuh: Sprite-Sheets für alle Zustände des Maskottchens.

Gezeichnet wird von Hand als Zeichenraster, nicht aus `reference/kuh.png`
heruntergerechnet – ein Versuch mit `Image.LANCZOS` auf Sprite-Größe ergab nur
matschige Zwischentöne. Das Referenzbild ist die optische Vorlage: weiß mit
schwarzen Flecken, orange Schnauze, Hörner und Rollschuh-Räder statt Hufen.

Nur **ein** Grundraster wird ausgezeichnet; die Frames entstehen daraus durch
kleine Pixel-Operationen (Augen zu, Körper wippt, Räder drehen sich). Das hält
die Datei kurz und sorgt dafür, dass alle Zustände dieselbe Kuh zeigen.

Die Kuh schaut immer nach rechts. Die Gegenrichtung spiegelt das Frontend per
CSS – das spart die Hälfte der Frames und Dateien.
"""

from .raster import Raster, aufpolstern, male, normiere, setze, verschiebe

# --- Grundgestalt ------------------------------------------------------------
# 28 x 18 Pixel, Seitenansicht nach rechts, ohne Räder (die kommen je Frame dazu).
# W = weiß, S = Schatten, K = Fleck/Kontur, N = Schnauze, H = Horn, A = Auge.
KUH_BASIS: Raster = normiere(
    [
        "....................H....H..",
        "...................HH...HH..",
        "..................KKKKKKKK..",
        "..K..............KWWWWWWWWK.",
        "..K..............KWAAWWWWWK.",
        "..K.KKKKKKKKKKKKKKWAAWWWWWK.",
        "..KKKWWWWWWWWWWWWWWWWWWWWWK.",
        ".KKKKWKKKWWWWWWWWWWKNNNNNNNK",
        ".KKKWWKKKKWWWWWWWWWKNKNNKNNK",
        "..KKWWWKKWWWKKKWWWWKNNNNNNNK",
        "...KWWWWWWWKKKKKWWWKNNNNNNK.",
        "...KWWWWWWWKKKKKWWWWKKKKKK..",
        "...KWWWWWWWWKKKWWWWWWWWWKK..",
        "...KKWWWWWWWWWWWWWWWWWWKK...",
        "....KKKWWWKKKKKKWWWKKKKK....",
        "......KWWK....KWWK..........",
        "......KWWK....KWWK..........",
        "......KWWK....KWWK..........",
    ]
)

# Kuhkopf von vorn für das Favicon. Eigene Zeichnung statt eines Ausschnitts
# aus der Seitenansicht: Bei 16 Pixeln Kantenlänge muss jedes Pixel sitzen, und
# frontal ist die Kuh auf Anhieb als Kuh zu erkennen.
KUH_KOPF: Raster = normiere(
    [
        "................",
        "..H..........H..",
        "..HH........HH..",
        "..KKKKKKKKKKKK..",
        "..KWWWWWWWWWWK..",
        "..KWAAWWWWAAWK..",
        "..KWAAWWWWAAWK..",
        "..KKKWWWWWWWWK..",
        "..KKKWWWWWWWWK..",
        "..KKNNNNNNNNKK..",
        "...KNKNNNNKNK...",
        "...KNNNNNNNNK...",
        "...KKKKKKKKKK...",
        "................",
        "................",
        "................",
    ]
)

# Ein Rollschuh: Schiene plus zwei Räder. Die Räder sind 3x3 groß, damit ein
# einzelnes helles Pixel auf der Felge als Drehung erkennbar ist.
SCHUH: Raster = normiere(
    [
        "KKKKKK",
        ".RR.RR",
        ".RR.RR",
    ]
)

# Wo die beiden sichtbaren Schuhe unter den Beinen sitzen.
SCHUH_POSITIONEN = ((5, 18), (13, 18))

# Felgenpixel im Uhrzeigersinn – bei jedem Frame rückt die Markierung weiter.
FELGE = ((0, 0), (1, 0), (1, 1), (0, 1))


# Alle Frames aller Zustände haben dieselbe Leinwand, sonst würde das Sprite-
# Sheet beim Zustandswechsel springen. Oben bleibt Luft für Funken und das "Z".
FRAME_BREITE = 28
FRAME_HOEHE = 24


def _mit_schuhen(kuh: Raster, phase: int) -> Raster:
    """Setzt die Rollschuhe unter die Kuh und dreht die Räder gemäß `phase`."""
    raster = aufpolstern(kuh, unten=3)
    for schuh_x, schuh_y in SCHUH_POSITIONEN:
        raster = male(raster, schuh_x, schuh_y, SCHUH)
        # Beide Räder eines Schuhs bekommen dieselbe Drehphase.
        for rad_x in (schuh_x + 1, schuh_x + 4):
            dx, dy = FELGE[phase % len(FELGE)]
            raster = setze(raster, rad_x + dx, schuh_y + 1 + dy, "L")
    return raster


def _frame(kuh: Raster, phase: int = 0, huepfer: int = 0) -> Raster:
    """Baut einen fertigen Frame: Schuhe dran, auf Leinwandgröße, unten bündig.

    `huepfer` hebt die ganze Kuh um so viele Pixel an – dadurch bleibt der
    Boden fest, während sie in der Luft ist.
    """
    raster = _mit_schuhen(kuh, phase)
    fehlend = FRAME_HOEHE - len(raster)
    raster = aufpolstern(raster, oben=max(0, fehlend))
    return verschiebe(raster, 0, -huepfer) if huepfer else raster


def _augen_zu(kuh: Raster) -> Raster:
    """Ersetzt das Auge durch einen Lidstrich – für Blinzeln und Schlafen."""
    raster = list(kuh)
    for y, zeile in enumerate(raster):
        for x, zeichen in enumerate(zeile):
            if zeichen == "A":
                # Obere Augenreihe wird weiß, die untere zum geschlossenen Lid.
                raster = setze(raster, x, y, "W" if y % 2 == 0 else "K")
    return raster


def _funken(raster: Raster) -> Raster:
    """Streut gelbe Funken über den Kopf – die Kuh freut sich."""
    for x, y in ((15, 2), (26, 1), (21, 0)):
        raster = setze(raster, x, y, "Y")
    return raster


def _schlaf_z(raster: Raster, stufe: int) -> Raster:
    """Zeichnet ein aufsteigendes `Z` über dem Kopf; `stufe` hebt es an."""
    z: Raster = normiere(["CCC", "..C", ".C.", "C..", "CCC"])
    return male(raster, 24, 1 - stufe, z)


# --- Zustände ----------------------------------------------------------------


def idle() -> list[Raster]:
    """Steht da und blinzelt gelegentlich."""
    return [_frame(KUH_BASIS), _frame(_augen_zu(KUH_BASIS))]


def rollen() -> list[Raster]:
    """Rollt: Räder drehen sich, der Körper wippt einen Pixel."""
    # Der Körper wippt, die Schuhe bleiben auf der Straße – deshalb wird nur
    # das Basisraster verschoben, nicht der fertige Frame.
    return [
        _frame(verschiebe(KUH_BASIS, 0, -1) if phase % 2 else KUH_BASIS, phase)
        for phase in range(4)
    ]


def freuen() -> list[Raster]:
    """Hüpft und funkt – Reaktion auf ein erledigtes Ticket."""
    return [_funken(_frame(KUH_BASIS, phase, huepfer)) for phase, huepfer in enumerate((0, 2, 3, 1))]


def schlafen() -> list[Raster]:
    """Schläft: Augen zu, ein `Z` steigt auf."""
    schlafend = _augen_zu(KUH_BASIS)
    return [_schlaf_z(_frame(schlafend), stufe) for stufe in (0, 1)]


# Zustand -> (Frames, Bilder pro Sekunde). Die fps landen im Manifest, damit das
# Frontend keine Zahlen doppelt pflegen muss.
ZUSTAENDE = {
    "idle": (idle, 2),
    "rollen": (rollen, 8),
    "freuen": (freuen, 10),
    "schlafen": (schlafen, 1),
}
