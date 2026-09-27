import { useCallback, useEffect, useRef, useState } from 'react'
import type { CalendarEvent, Ticket } from '../../../shared/types.ts'
import { spiele } from '../../shared/sound.ts'
import { holeZeiger } from '../dock/zeiger.ts'
import { briefingZeilen } from './briefing.ts'
import { abonniere } from './ereignisse.ts'
import {
  DAUER,
  EINSCHLAFEN_NACH,
  naechsterZustand,
  type KuhEreignis,
  type KuhZustand,
} from './kuhZustand.ts'
import type { KuhManifest } from './manifest.ts'

interface KuhProps {
  /** Die Dock-Leiste, auf der die Kuh läuft. */
  leisteRef: React.RefObject<HTMLDivElement | null>
  bewegungErlaubt: boolean
  /** Ob sie auf das vergrößerte Dock reagieren soll. */
  reagiertAufDock: boolean
  /** Namen der getragenen Anziehsachen. */
  sachen: string[]
  tickets: Ticket[]
  events: CalendarEvent[]
  /** Klick auf die Kuh – öffnet den Ankleide-Kasten. */
  beiKlick: () => void
  /** Aus, solange der Ankleide-Kasten offen ist – sonst überlappen beide. */
  zeigtBriefing: boolean
}

/** Laufgeschwindigkeit in Bildschirmpixeln pro Sekunde. */
const TEMPO = 26

/** Wie weit ein vergrößertes Dock-Symbol nach links und rechts „drückt". */
const EINFLUSS = 95

/** Wie hoch der Buckel unter dem Zeiger die Kuh anhebt, in Pixeln. */
const BUCKEL_MAX = 30

/** Erdbeschleunigung in Pixeln pro Sekunde², und wie stark sie abprallt. */
const SCHWERKRAFT = 1100
const ABPRALL = 0.32

/** Anfangsgeschwindigkeit eines Hüpfers nach oben. */
const SPRUNG = 260

/**
 * Das Maskottchen: eine Pixel-Kuh auf Rollschuhen, die auf dem Dock hin und her
 * fährt.
 *
 * Sie steht nicht einfach auf einer geraden Linie: Unter dem Mauszeiger wölbt
 * sich das Dock durch das vergrößerte Symbol nach oben, und die Kuh wird davon
 * **angehoben**. Zieht der Zeiger weiter, verliert sie den Boden und **fällt**
 * mit Schwerkraft zurück, mit einem kleinen Abpraller beim Aufkommen.
 *
 * Position, Höhe und Frame werden direkt am Element gesetzt statt über State –
 * sonst würde die Komponente sechzigmal pro Sekunde neu rendern.
 */
export function Kuh({
  leisteRef,
  bewegungErlaubt,
  reagiertAufDock,
  sachen,
  tickets,
  events,
  beiKlick,
  zeigtBriefing,
}: KuhProps) {
  const [manifest, setManifest] = useState<KuhManifest | null>(null)
  const [zustand, setZustand] = useState<KuhZustand>('rollen')
  const [redet, setRedet] = useState(false)
  // Die Blickrichtung steckt zusätzlich im State, weil die Sprechblase sie
  // beim Rendern braucht. Gesetzt wird sie nur beim Wenden – also alle paar
  // Sekunden, nicht in jedem Frame.
  const [blicktLinks, setBlicktLinks] = useState(false)

  const huelleRef = useRef<HTMLDivElement | null>(null)
  // Laufzeitwerte in Refs: Sie ändern sich pro Frame und dürfen kein Rendern auslösen.
  const position = useRef(0)
  const richtung = useRef<1 | -1>(1)
  const hoehe = useRef(0)
  const steigen = useRef(0)
  const frame = useRef(0)
  const zustandRef = useRef<KuhZustand>('rollen')
  useEffect(() => {
    zustandRef.current = zustand
  }, [zustand])

  const melde = useCallback((ereignis: KuhEreignis) => {
    setZustand((vorher) => naechsterZustand(vorher, ereignis))
  }, [])

  // Manifest einmalig laden. Scheitert das, bleibt die Kuh unsichtbar – das
  // Tool soll wegen eines fehlenden Sprites nicht kaputtgehen.
  useEffect(() => {
    let abgebrochen = false
    fetch('/sprites/kuh.json')
      .then((antwort) => antwort.json() as Promise<KuhManifest>)
      .then((geladen) => {
        if (!abgebrochen) setManifest(geladen)
      })
      .catch(() => undefined)
    return () => {
      abgebrochen = true
    }
  }, [])

  // Zustandswechsel nach Ablauf der Mindestdauer.
  useEffect(() => {
    const dauer = DAUER[zustand]
    if (!Number.isFinite(dauer)) return
    const timer = window.setTimeout(() => melde('weiter'), dauer)
    return () => window.clearTimeout(timer)
  }, [zustand, melde])

  // Einschlafen nach Inaktivität; jede Eingabe stellt die Uhr zurück.
  useEffect(() => {
    let timer = 0
    const neuStarten = () => {
      window.clearTimeout(timer)
      if (zustandRef.current === 'schlafen') melde('aktivitaet')
      timer = window.setTimeout(() => melde('langeweile'), EINSCHLAFEN_NACH)
    }
    neuStarten()
    for (const art of ['mousemove', 'keydown', 'pointerdown'] as const) {
      window.addEventListener(art, neuStarten, { passive: true })
    }
    return () => {
      window.clearTimeout(timer)
      for (const art of ['mousemove', 'keydown', 'pointerdown'] as const) {
        window.removeEventListener(art, neuStarten)
      }
    }
  }, [melde])

  // Jubel von außen (erledigtes Ticket).
  useEffect(() => abonniere(() => melde('jubel')), [melde])

  // Die Animationsschleife: Frame weiterzählen, laufen, fallen.
  useEffect(() => {
    if (manifest === null) return
    const element = huelleRef.current
    if (element === null) return

    // Die PNGs sind vorskaliert; im Browser wird exakt halbiert.
    const skala = manifest.faktor / 2
    const breite = manifest.frameBreite * skala

    if (!bewegungErlaubt) {
      element.style.setProperty('--bgx', '0px')
      element.style.transform = 'translate(0px, 0px)'
      return
    }

    let laufend = true
    let letzte = performance.now()
    let seitFrame = 0
    let id = 0

    const schritt = (jetzt: number) => {
      if (!laufend) return
      // Bei einem Tab-Wechsel kann die Pause riesig sein – begrenzen, sonst
      // schießt die Kuh beim Zurückkommen quer über den Bildschirm.
      const delta = Math.min(jetzt - letzte, 100)
      letzte = jetzt

      const aktuell = manifest.zustaende[zustandRef.current]

      seitFrame += delta
      const frameDauer = 1000 / aktuell.fps
      if (seitFrame >= frameDauer) {
        frame.current =
          (frame.current + Math.floor(seitFrame / frameDauer)) % aktuell.frames
        seitFrame %= frameDauer
        // Eine Variable für alle Ebenen: Kuh und Kleidung teilen sich den Frame.
        element.style.setProperty('--bgx', `${-frame.current * breite}px`)
      }

      // Waagerecht laufen – nur im Zustand „rollen".
      if (zustandRef.current === 'rollen') {
        const bahn = (leisteRef.current?.clientWidth ?? 0) - breite
        position.current += (richtung.current * TEMPO * delta) / 1000
        if (position.current <= 0) {
          position.current = 0
          if (richtung.current !== 1) {
            richtung.current = 1
            setBlicktLinks(false)
          }
        } else if (position.current >= bahn) {
          position.current = Math.max(0, bahn)
          if (richtung.current !== -1) {
            richtung.current = -1
            setBlicktLinks(true)
          }
        }
      }

      // Senkrecht: Wie hoch ist der Boden hier gerade?
      let buckel = 0
      if (reagiertAufDock) {
        const zeiger = holeZeiger()
        if (zeiger !== null) {
          const abstand = Math.abs(position.current + breite / 2 - zeiger)
          if (abstand < EINFLUSS) {
            const naehe = 1 - abstand / EINFLUSS
            // Dieselbe quadratische Kurve wie die Dock-Vergrößerung, damit die
            // Kuh genau der Wölbung folgt, die sie anhebt.
            buckel = BUCKEL_MAX * naehe ** 2
          }
        }
      }

      const sekunden = delta / 1000
      if (hoehe.current <= buckel && steigen.current <= 0) {
        // Auf dem Boden bzw. vom Buckel getragen.
        if (steigen.current < -60) {
          // Mit Schwung aufgekommen: kleiner Abpraller.
          steigen.current = -steigen.current * ABPRALL
        } else {
          steigen.current = 0
        }
        hoehe.current = buckel
      } else {
        steigen.current -= SCHWERKRAFT * sekunden
        hoehe.current += steigen.current * sekunden
        if (hoehe.current < buckel) hoehe.current = buckel
      }

      element.style.transform =
        `translate(${position.current}px, ${-hoehe.current}px) scaleX(${richtung.current})`

      id = requestAnimationFrame(schritt)
    }

    id = requestAnimationFrame(schritt)
    return () => {
      laufend = false
      cancelAnimationFrame(id)
    }
  }, [manifest, bewegungErlaubt, reagiertAufDock, leisteRef])

  // Bei jedem Zustandswechsel vorn im Sheet anfangen.
  useEffect(() => {
    frame.current = 0
  }, [zustand])

  if (manifest === null) return null

  const skala = manifest.faktor / 2
  const breite = manifest.frameBreite * skala
  const hoeheSprite = manifest.frameHoehe * skala
  const aktuell = manifest.zustaende[zustand]

  /** Nur Sachen zeichnen, für die es auch wirklich Sprites gibt. */
  const getragen = manifest.anziehsachen.filter((sache) => sachen.includes(sache.name))

  const ebene = (bild: string, zIndex: number) => (
    <span
      key={bild}
      aria-hidden
      className="pixelig absolute inset-0"
      style={{
        zIndex,
        backgroundImage: `url(/sprites/${bild})`,
        backgroundSize: `${aktuell.frames * breite}px ${hoeheSprite}px`,
        // `--bgx` setzt die Animationsschleife – alle Ebenen folgen ihr.
        backgroundPosition: 'var(--bgx, 0px) 0px',
        backgroundRepeat: 'no-repeat',
        imageRendering: 'pixelated',
      }}
    />
  )

  const anstupsen = () => {
    // Hüpfer: Startgeschwindigkeit nach oben, die Schwerkraft macht den Rest.
    steigen.current = SPRUNG
    setRedet(true)
  }

  return (
    <div
      ref={huelleRef}
      className="absolute bottom-full left-0"
      style={{ width: breite, height: hoeheSprite }}
    >
      {redet && zeigtBriefing && (
        <Sprechblase
          zeilen={briefingZeilen(tickets, events, new Date().toISOString().slice(0, 10))}
          gespiegelt={blicktLinks}
        />
      )}

      <button
        type="button"
        onPointerEnter={anstupsen}
        onPointerLeave={() => setRedet(false)}
        onFocus={anstupsen}
        onBlur={() => setRedet(false)}
        onClick={() => {
          spiele('muh')
          melde('jubel')
          beiKlick()
        }}
        aria-label="Kuh anstupsen und anziehen"
        title="Anstupsen – klicken zum Anziehen"
        className="absolute inset-0 cursor-pointer"
      >
        {ebene(aktuell.datei, 0)}
        {getragen.map((sache, index) => ebene(sache.dateien[zustand], index + 1))}
      </button>
    </div>
  )
}

interface SprechblaseProps {
  zeilen: string[]
  /** Läuft die Kuh nach links, ist ihr Inhalt gespiegelt – das gilt nicht für Text. */
  gespiegelt: boolean
}

/** Pixel-Sprechblase über der Kuh mit dem Tages-Briefing. */
function Sprechblase({ zeilen, gespiegelt }: SprechblaseProps) {
  return (
    <div
      // Die Hülle wird beim Laufen nach links gespiegelt; das hier dreht den
      // Text wieder zurück, damit er lesbar bleibt.
      style={gespiegelt ? { transform: 'scaleX(-1)' } : undefined}
      className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 w-60 -translate-x-1/2"
    >
      <div className="pixelrahmen m-1 bg-flaeche p-2 text-[11px] leading-snug text-text">
        {zeilen.map((zeile) => (
          <p key={zeile}>{zeile}</p>
        ))}
      </div>
    </div>
  )
}
