import { useCallback, useEffect, useRef, useState } from 'react'
import { spiele } from '../../shared/sound.ts'
import { holeZeiger } from '../dock/zeiger.ts'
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
  /** Ob sie über vergrößerte Dock-Symbole springen soll. */
  weichtAus: boolean
}

/** Laufgeschwindigkeit in Bildschirmpixeln pro Sekunde. */
const TEMPO = 26

/**
 * Ab diesem Abstand zum Mauszeiger fängt die Kuh an zu steigen. Er entspricht
 * grob dem Einflussbereich der Dock-Vergrößerung – genau dort ragt ein Symbol
 * aus der Leiste heraus, und genau dort muss sie darüber.
 */
const AUSWEICH_RADIUS = 95

/** Wie hoch sie über ein vergrößertes Symbol steigt, in Pixeln. */
const SPRUNGHOEHE = 34

/**
 * Das Maskottchen: eine Pixel-Kuh auf Rollschuhen, die auf dem Dock hin und her
 * fährt, sich über erledigte Tickets freut und nach fünf Minuten einschläft.
 *
 * Position und Frame werden **direkt am Element** gesetzt statt über State –
 * sonst würde die Komponente sechzigmal pro Sekunde neu rendern.
 */
export function Kuh({ leisteRef, bewegungErlaubt, weichtAus }: KuhProps) {
  const [manifest, setManifest] = useState<KuhManifest | null>(null)
  const [zustand, setZustand] = useState<KuhZustand>('rollen')

  const kuhRef = useRef<HTMLDivElement | null>(null)
  // Laufzeitwerte in Refs: sie ändern sich pro Frame und dürfen kein Rendern auslösen.
  const position = useRef(0)
  const richtung = useRef<1 | -1>(1)
  const frame = useRef(0)
  // Der Zustand wird zusätzlich in einem Ref gehalten, damit die
  // Animationsschleife ihn lesen kann, ohne bei jedem Wechsel neu zu starten.
  // Geschrieben wird im Effekt – während des Renders dürfen Refs nicht.
  const zustandRef = useRef<KuhZustand>('rollen')
  useEffect(() => {
    zustandRef.current = zustand
  }, [zustand])

  /** Ereignis an die Zustandsmaschine geben. */
  const melde = useCallback((ereignis: KuhEreignis) => {
    setZustand((vorher) => naechsterZustand(vorher, ereignis))
  }, [])

  // Manifest einmalig laden. Scheitert das, bleibt die Kuh einfach unsichtbar –
  // das Tool soll wegen eines fehlenden Sprites nicht kaputtgehen.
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

  // Die eigentliche Animationsschleife: Frame weiterzählen und laufen.
  useEffect(() => {
    if (manifest === null) return
    const element = kuhRef.current
    if (element === null) return

    // Die PNGs sind vorskaliert; im Browser wird exakt halbiert.
    const skala = manifest.faktor / 2
    const breite = manifest.frameBreite * skala

    if (!bewegungErlaubt) {
      // Bei reduzierter Bewegung: erster Frame, feste Position, kein rAF.
      element.style.backgroundPosition = '0px 0px'
      element.style.transform = 'translate(0px, 0px)'
      return
    }

    let laufend = true
    let letzte = performance.now()
    let seitFrame = 0
    let id = 0

    const schritt = (jetzt: number) => {
      if (!laufend) return
      const delta = jetzt - letzte
      letzte = jetzt

      const aktuell = manifest.zustaende[zustandRef.current]

      // Frames weiterzählen.
      seitFrame += delta
      const frameDauer = 1000 / aktuell.fps
      if (seitFrame >= frameDauer) {
        // Modulo statt Schleife: bei einem Tab-Wechsel kann delta groß sein.
        frame.current = (frame.current + Math.floor(seitFrame / frameDauer)) % aktuell.frames
        seitFrame %= frameDauer
        element.style.backgroundPosition = `${-frame.current * breite}px 0px`
      }

      // Nur beim Rollen bewegt sie sich vorwärts.
      if (zustandRef.current === 'rollen') {
        const bahn = (leisteRef.current?.clientWidth ?? 0) - breite
        position.current += (richtung.current * TEMPO * delta) / 1000
        if (position.current <= 0) {
          position.current = 0
          richtung.current = 1
        } else if (position.current >= bahn) {
          position.current = Math.max(0, bahn)
          richtung.current = -1
        }
      }

      // Über ein vergrößertes Dock-Symbol steigen. Der Zeiger markiert die
      // Stelle, an der ein Symbol am größten ist und aus der Leiste ragt.
      let hoehe = 0
      if (weichtAus) {
        const zeiger = holeZeiger()
        if (zeiger !== null) {
          const abstand = Math.abs(position.current + breite / 2 - zeiger)
          if (abstand < AUSWEICH_RADIUS) {
            // Kosinus statt einer Geraden: Ansteigen und Absetzen laufen weich
            // aus, das wirkt wie ein Sprung statt wie eine Rampe.
            const naehe = 1 - abstand / AUSWEICH_RADIUS
            hoehe = SPRUNGHOEHE * (1 - Math.cos(naehe * Math.PI)) / 2
          }
        }
      }

      // Spiegeln statt zweiter Sprite-Sätze: die Kuh ist nach rechts gezeichnet.
      element.style.transform =
        `translate(${position.current}px, ${-hoehe}px) scaleX(${richtung.current})`

      id = requestAnimationFrame(schritt)
    }

    id = requestAnimationFrame(schritt)
    return () => {
      laufend = false
      cancelAnimationFrame(id)
    }
  }, [manifest, bewegungErlaubt, leisteRef, weichtAus])

  // Bei jedem Zustandswechsel vorn im Sheet anfangen.
  useEffect(() => {
    frame.current = 0
  }, [zustand])

  if (manifest === null) return null

  const skala = manifest.faktor / 2
  const breite = manifest.frameBreite * skala
  const hoehe = manifest.frameHoehe * skala
  const aktuell = manifest.zustaende[zustand]

  return (
    <div
      ref={kuhRef}
      onClick={() => {
        melde('jubel')
        spiele('muh')
      }}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          melde('jubel')
          spiele('muh')
        }
      }}
      aria-label="Die Kuh anstupsen"
      title="Anstupsen"
      className="pixelig absolute bottom-full left-0 cursor-pointer"
      style={{
        width: breite,
        height: hoehe,
        backgroundImage: `url(/sprites/${aktuell.datei})`,
        // Das ganze Sheet auf halbe Größe bringen; `auto` hält das Seitenverhältnis.
        backgroundSize: `${aktuell.frames * breite}px ${hoehe}px`,
        backgroundRepeat: 'no-repeat',
        imageRendering: 'pixelated',
      }}
    />
  )
}
