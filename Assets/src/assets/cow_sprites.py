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

from dataclasses import dataclass, field

from .raster import Raster, aufpolstern, groesse, male, normiere, setze, verschiebe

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



# --- Anziehsachen -------------------------------------------------------------
# Jedes Teil ist ein eigenes kleines Raster mit einem Ankerpunkt in den
# Koordinaten von KUH_BASIS. Gerendert wird es als **eigene Ebene**: gleiche
# Leinwand, gleiche Frameanzahl, gleiche Bewegung. Das Frontend legt die Ebene
# einfach über die Kuh, statt für jede Kombination eigene Sprites zu brauchen –
# vier Teile ergäben sonst sechzehn Sprite-Sätze je Zustand.


@dataclass(frozen=True)
class Anziehsache:
    name: str
    beschriftung: str
    raster: Raster
    # Ankerpunkt (x, y) in KUH_BASIS-Koordinaten.
    x: int
    y: int


ANZIEHSACHEN: tuple[Anziehsache, ...] = (
    Anziehsache(
        name="hut",
        beschriftung="Hut",
        # Zylinder mit Krempe, sitzt zwischen den Hörnern auf dem Kopf.
        raster=normiere(
            [
                "..PPPP..",
                "..PPPP..",
                "..PPPP..",
                "..KKKK..",
                "PPPPPPPP",
            ]
        ),
        x=18,
        y=-3,
    ),
    Anziehsache(
        name="brille",
        beschriftung="Sonnenbrille",
        # Seitenansicht: ein dunkles Glas über dem Auge, Bügel nach hinten.
        raster=normiere(
            [
                "DKKKKD",
                ".KCCK.",
                ".KKKK.",
            ]
        ),
        x=18,
        y=3,
    ),
    Anziehsache(
        name="kopfhoerer",
        beschriftung="Kopfhörer",
        # Bügel über den Kopf, Muschel an der sichtbaren Seite.
        raster=normiere(
            [
                "..LLLLLL..",
                ".L......L.",
                "KL......LK",
                "KK......KK",
                "KK......KK",
                ".K........",
            ]
        ),
        x=17,
        y=0,
    ),
    Anziehsache(
        name="becher",
        beschriftung="Kaffeebecher",
        # Becher auf dem Rücken, mit aufsteigendem Dampf.
        raster=normiere(
            [
                ".C..C.",
                "..C.C.",
                ".KKKK.",
                "KOOOOK",
                "KWWWWK",
                "KWWWWK",
                ".KKKK.",
            ]
        ),
        x=7,
        y=-2,
    ),
)


# --- Frames -------------------------------------------------------------------
# Alle Frames aller Zustände teilen sich dieselbe Leinwand, sonst würde das
# Sprite-Sheet beim Zustandswechsel springen. Oben bleibt Luft für Funken und
# das "Z".
FRAME_BREITE = 28
FRAME_HOEHE = 24

# Höhe von KUH_BASIS plus die drei Zeilen, die die Rollschuhe brauchen.
_MIT_SCHUHEN_HOEHE = 21


@dataclass(frozen=True)
class Frame:
    """Beschreibt einen Einzelframe, unabhängig von der gezeichneten Ebene.

    Aus derselben Beschreibung entstehen die Kuh **und** jede Anziehsache –
    nur so bewegen sich Hut und Brille pixelgenau mit.
    """

    #: Radphase der Rollschuhe.
    phase: int = 0
    #: Körperversatz nach oben (das Wippen beim Rollen).
    bob: int = 0
    #: Anhebung des ganzen Frames (der Hüpfer beim Freuen).
    huepfer: int = 0
    augen_zu: bool = False
    funken: bool = False
    #: Stufe des aufsteigenden „Z" beim Schlafen, sonst `None`.
    z_stufe: int | None = None


ZUSTANDS_FRAMES: dict[str, list[Frame]] = {
    "idle": [Frame(), Frame(augen_zu=True)],
    "rollen": [Frame(phase=p, bob=p % 2) for p in range(4)],
    "freuen": [
        Frame(phase=p, huepfer=h, funken=True)
        for p, h in enumerate((0, 2, 3, 1))
    ],
    "schlafen": [Frame(augen_zu=True, z_stufe=z) for z in (0, 1)],
}

#: Bilder pro Sekunde je Zustand.
ZUSTANDS_TEMPO: dict[str, int] = {"idle": 2, "rollen": 8, "freuen": 10, "schlafen": 1}


def _augen_zu(kuh: Raster) -> Raster:
    """Ersetzt das Auge durch einen Lidstrich – für Blinzeln und Schlafen."""
    raster = list(kuh)
    augen_y = [y for y, zeile in enumerate(raster) if "A" in zeile]
    if not augen_y:
        return raster
    oben = min(augen_y)
    for y, zeile in enumerate(raster):
        for x, zeichen in enumerate(zeile):
            if zeichen == "A":
                # Obere Augenreihe wird weiß, die untere zum geschlossenen Lid.
                raster = setze(raster, x, y, "W" if y == oben else "K")
    return raster


def _auf_leinwand(koerper: Raster, huepfer: int) -> Raster:
    """Bringt eine Ebene auf Leinwandgröße: unten bündig, dann anheben.

    Diese Funktion gilt für die Kuh **und** für jede Anziehsache. Nur dadurch
    sitzen die Teile in jedem Frame an derselben Stelle.
    """
    _, hoehe = groesse(koerper)
    raster = aufpolstern(koerper, oben=max(0, FRAME_HOEHE - hoehe))
    return verschiebe(raster, 0, -huepfer) if huepfer else raster


def _funken(raster: Raster) -> Raster:
    """Streut gelbe Funken über den Kopf – die Kuh freut sich."""
    for x, y in ((15, 2), (26, 1), (21, 0)):
        raster = setze(raster, x, y, "Y")
    return raster


def _schlaf_z(raster: Raster, stufe: int) -> Raster:
    """Zeichnet ein aufsteigendes `Z` über dem Kopf; `stufe` hebt es an."""
    z: Raster = normiere(["CCC", "..C", ".C.", "C..", "CCC"])
    return male(raster, 24, 1 - stufe, z)


def kuh_frame(frame: Frame) -> Raster:
    """Zeichnet die Kuh selbst für einen Frame – mit Rollschuhen."""
    koerper = _augen_zu(KUH_BASIS) if frame.augen_zu else list(KUH_BASIS)
    if frame.bob:
        koerper = verschiebe(koerper, 0, -frame.bob)

    # Die Schuhe wippen nicht mit: Sie stehen auf der Straße.
    mit_schuhen = aufpolstern(koerper, unten=_MIT_SCHUHEN_HOEHE - len(koerper))
    for schuh_x, schuh_y in SCHUH_POSITIONEN:
        mit_schuhen = male(mit_schuhen, schuh_x, schuh_y, SCHUH)
        for rad_x in (schuh_x + 1, schuh_x + 4):
            dx, dy = FELGE[frame.phase % len(FELGE)]
            mit_schuhen = setze(mit_schuhen, rad_x + dx, schuh_y + 1 + dy, "L")

    raster = _auf_leinwand(mit_schuhen, frame.huepfer)
    if frame.funken:
        raster = _funken(raster)
    if frame.z_stufe is not None:
        raster = _schlaf_z(raster, frame.z_stufe)
    return raster


# Um so viele Zeilen rutscht der Körper nach unten, wenn die Ebene auf
# Leinwandhöhe gebracht wird. Anziehsachen müssen denselben Versatz bekommen –
# sonst fielen Teile mit negativem Anker (ein Hut sitzt über dem Kopf) aus dem
# Raster heraus und würden stillschweigend abgeschnitten.
_VERSATZ = FRAME_HOEHE - _MIT_SCHUHEN_HOEHE


def sache_frame(frame: Frame, sache: Anziehsache) -> Raster:
    """Zeichnet **nur** eine Anziehsache, in derselben Lage wie die Kuh."""
    leer = ["." * FRAME_BREITE for _ in range(FRAME_HOEHE)]
    # Die Sache sitzt am Körper, wippt also mit ihm mit.
    ebene = male(leer, sache.x, sache.y + _VERSATZ - frame.bob, sache.raster)
    return verschiebe(ebene, 0, -frame.huepfer) if frame.huepfer else ebene
