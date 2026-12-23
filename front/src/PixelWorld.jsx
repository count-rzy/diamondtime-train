import { useLayoutEffect, useEffect, useRef, useState } from 'react'
import { makeLayers, panorama, paint } from './scenery'
import { sceneFile } from './world'

const ART = '/art/'

const panes = [
  '89,103 269,103 273,108 273,258 269,262 89,262 85,258 85,108',
  '326,103 508,103 513,108 513,258 508,262 326,262 321,258 321,108',
  '563,103 745,103 750,108 750,258 745,262 563,262 558,258 558,108',
]

const fadeMs = 4000
const arrivalMs = 6400

function useReadyScene(scene, palette, reduced) {
  const [visible, setVisible] = useState({ scene })
  const [outgoing, setOutgoing] = useState(null)
  const stage = palette.stage
  const next = palette.nextStage
  useEffect(() => {
    if (visible.scene === scene && visible.images && scene !== 'valley') return
    const files =
      scene === 'valley' ? [`valley-${stage}.png`, `valley-${next}.png`] : [sceneFile(scene)]
    let pending = files.length
    const images = files.map((file) => {
      const image = new Image()
      image.onload = () => {
        if (--pending) return
        if (visible.scene !== scene) {
          const instant = reduced || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
          setOutgoing(instant ? null : visible)
        }
        setVisible({ scene, images, stage })
      }
      image.src = ART + file
      return image
    })
    return () =>
      images.forEach((image) => {
        image.onload = null
      })
  }, [scene, stage, next, reduced])
  useEffect(() => {
    if (!outgoing) return
    const timer = setTimeout(
      () => setOutgoing(null),
      visible.scene === 'depot' ? arrivalMs : fadeMs,
    )
    return () => clearTimeout(timer)
  }, [outgoing, visible.scene])
  return { visible, outgoing }
}

// All planes share one integrated distance. Pausing never rewinds a tile,
// and time spent in a background tab doesn't turn into a jump.
function useTravel(rate, reduced) {
  const clock = useRef({ travel: 0, speed: 0, draw: new Set() })
  useLayoutEffect(() => {
    const state = clock.current
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    let frame, last
    function tick(now) {
      const dt = last === undefined ? 0 : Math.min(0.05, (now - last) / 1000)
      last = now
      const delta = rate - state.speed
      const change = dt * (delta > 0 ? 0.46 : 1.35)
      state.speed += Math.max(-change, Math.min(change, delta))
      state.travel += dt * state.speed
      state.draw.forEach((draw) => draw(state.travel))
      if (rate || state.speed) frame = requestAnimationFrame(tick)
    }
    function start() {
      cancelAnimationFrame(frame)
      last = undefined
      if (reduced || media?.matches) state.speed = 0
      else if (!document.hidden && (rate || state.speed)) frame = requestAnimationFrame(tick)
    }
    start()
    media?.addEventListener('change', start)
    document.addEventListener('visibilitychange', start)
    return () => {
      cancelAnimationFrame(frame)
      media?.removeEventListener('change', start)
      document.removeEventListener('visibilitychange', start)
    }
  }, [rate, reduced])
  return clock
}

function MovingView({ view, palette, clock }) {
  const canvas = useRef(null)
  const tone = useRef(palette)
  const redraw = useRef(null)
  useLayoutEffect(() => {
    tone.current = palette
    if (!clock.current.speed) redraw.current?.(clock.current.travel)
  }, [palette, clock])
  useLayoutEffect(() => {
    if (!view.images?.[0].naturalWidth) return
    const ctx = canvas.current.getContext('2d')
    // Only two neighboring light phases live in memory. At the boundary
    // promote the already rendered second phase and prepare one new strip.
    const isValley = view.scene === 'valley'
    let phase = isValley ? view.stage : tone.current.stage
    let base = panorama(view.scene, view.images[0], phase)
    let nextPhase = tone.current.nextStage
    let next = panorama(view.scene, view.images[1] || view.images[0], tone.current.nextStage)
    const layers = makeLayers(view.scene, view.images[0])
    const state = clock.current
    function draw(travel) {
      const { stars, stage, stageMix } = tone.current
      if (!isValley && phase !== stage) {
        phase = stage
        base = nextPhase === stage ? next : panorama(view.scene, view.images[0], stage)
        nextPhase = tone.current.nextStage
        next = panorama(view.scene, view.images[0], nextPhase)
      }
      paint(ctx, base, travel)
      if (stageMix || phase !== stage) {
        ctx.globalAlpha = phase === stage ? stageMix : 1
        paint(ctx, next, travel)
        ctx.globalAlpha = 1
      }
      for (const layer of layers) paint(ctx, layer, travel)
      if (stars > 0.3) {
        ctx.fillStyle = `rgba(6,12,35,${(stars - 0.3) * 0.28})`
        ctx.fillRect(0, 0, 836, 164)
      }
    }
    draw(state.travel)
    redraw.current = draw
    state.draw.add(draw)
    return () => {
      state.draw.delete(draw)
      redraw.current = null
    }
  }, [view, clock])
  return (
    <foreignObject x="0" y="100" width="836" height="164">
      <canvas
        ref={canvas}
        data-scene={view.scene}
        data-phase={palette.stage}
        width="836"
        height="164"
        className={view.scene === 'tunnel' ? 'tunnel-passing-lights' : 'window-landscape'}
      />
    </foreignObject>
  )
}

function Depot() {
  // Use the actual depot painting for both the platform and the nearer
  // masonry. The left edge of the hall travels in with its first column.
  return (
    <g className="depot">
      <g className="depot-platform">
        <image
          id="depot-painting"
          className="rail-region-art"
          href={ART + sceneFile('depot')}
          y="60"
          width="836"
          height="279"
          preserveAspectRatio="none"
        />
        <svg
          x="-7"
          y="98"
          width="42"
          height="169"
          viewBox="194 92 38 178"
          preserveAspectRatio="none"
          overflow="hidden"
        >
          <use href="#depot-painting" />
        </svg>
      </g>
      <g className="depot-pillars">
        {[0, 420].map((x) => (
          <svg
            key={x}
            x={x}
            y="98"
            width="62"
            height="169"
            viewBox="194 103 38 140"
            preserveAspectRatio="none"
            overflow="hidden"
          >
            <use href="#depot-painting" />
            <rect x="194" y="103" width="38" height="140" fill="#0c101d" opacity=".38" />
          </svg>
        ))}
      </g>
    </g>
  )
}

function Backdrop({ view, palette, clock }) {
  const { scene } = view
  if (scene === 'depot') return <Depot />
  return (
    <>
      <g opacity={view.images ? 0 : 1}>
        <Still scene={scene} palette={palette} />
      </g>
      <MovingView view={view} palette={palette} clock={clock} />
      {(scene === 'valley' || scene === 'forest') && (
        <image href={`${ART}valley-fog.png`} className="pixel-fog" width="836" height="470" />
      )}
      {(scene === 'valley' || scene === 'forest') && (
        <image
          href={`${ART}distant-birds.png`}
          className="pixel-distant-birds"
          width="836"
          height="470"
          opacity={Math.max(0, 1 - palette.stars) * 0.75}
        />
      )}
    </>
  )
}

function Still({ scene, palette }) {
  return scene === 'valley' ? (
    <g className="pixel-valley-drift">
      <image
        href={`${ART}valley-${palette.stage}.png`}
        width="836"
        height="470"
        opacity={1 - palette.stageMix}
      />
      <image
        href={`${ART}valley-${palette.nextStage}.png`}
        width="836"
        height="470"
        opacity={palette.stageMix}
      />
      <image
        href={`${ART}architecture-lights.png`}
        className="pixel-architecture-lights"
        width="836"
        height="470"
        opacity={Math.max(0.22, palette.glow)}
        style={{ '--layer-opacity': Math.max(0.22, palette.glow) }}
      />
      <image
        href={`${ART}water-shimmer.png`}
        className="pixel-water-shimmer"
        width="836"
        height="470"
      />
    </g>
  ) : (
    <image
      className="rail-region-art"
      href={`${ART}${sceneFile(scene)}`}
      width="836"
      height="470"
      preserveAspectRatio="xMidYMid slice"
      style={{ filter: `brightness(${(1.22 - palette.stars * 0.42).toFixed(2)})` }}
    />
  )
}

export default function PixelWorld({
  palette,
  progress,
  particles,
  weather = true,
  scene = 'valley',
  event = null,
  motionRate = 0,
  reduced = false,
}) {
  const { visible, outgoing } = useReadyScene(scene, palette, reduced)
  const clock = useTravel(motionRate, reduced)
  const rain = weather ? Math.max(0, Math.min(0.75, (progress - 28) / 12, (53 - progress) / 12)) : 0

  return (
    <svg
      className="cabin-art pixel-art"
      viewBox="0 0 836 470"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <clipPath id="pixel-panes">
          {panes.map((points) => (
            <polygon key={points} points={points} />
          ))}
        </clipPath>
        <radialGradient id="pixel-lamp-glow">
          <stop stopColor="#ffd087" stopOpacity=".42" />
          <stop offset=".3" stopColor="#d47c43" stopOpacity=".12" />
          <stop offset="1" stopColor="#d47c43" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="836" height="470" fill="#0a152b" />
      <g clipPath="url(#pixel-panes)">
        <rect width="836" height="470" fill={palette.skyTop} />
        {outgoing && (
          <g key={outgoing.scene} className="rail-scene-exit">
            <Backdrop view={outgoing} palette={palette} clock={clock} />
          </g>
        )}
        <g
          key={visible.scene}
          className={
            outgoing ? (visible.scene === 'depot' ? 'depot-entry' : 'rail-scene-enter') : ''
          }
          style={{ animationDuration: fadeMs + 'ms', '--arrival-duration': arrivalMs + 'ms' }}
        >
          <Backdrop view={visible} palette={palette} clock={clock} />
        </g>
        {event && (
          <g className="rail-world-event" aria-hidden="true">
            {['freight', 'passenger'].includes(event) ? (
              <g transform="translate(180 234)">
                <rect width="150" height="19" fill="#1b2734" stroke="#65717a" strokeWidth="2" />
                <rect x="15" y="3" width="22" height="8" fill="#e6b77b" />
                <rect x="50" y="3" width="22" height="8" fill="#e6b77b" />
                <circle cx="22" cy="21" r="5" fill="#171c25" />
                <circle cx="125" cy="21" r="5" fill="#171c25" />
              </g>
            ) : event === 'birds' ? (
              <path
                d="M270 145q8 -8 16 0q8 -8 16 0 M328 162q7 -7 14 0q7 -7 14 0"
                fill="none"
                stroke="#252c3d"
                strokeWidth="3"
              />
            ) : (
              <g transform="translate(610 216)">
                <rect width="6" height="75" fill="#29323b" />
                <circle cx="3" cy="8" r="7" fill="#d7975b" />
                <rect x="-12" y="71" width="31" height="4" fill="#4c5360" />
              </g>
            )}
          </g>
        )}
        {rain > 0 && (
          <g opacity={rain}>
            {[0, 1, 2, 3].map((frame) => (
              <image
                key={frame}
                href={`${ART}rain-${frame}.png`}
                className="pixel-rain-frame"
                width="836"
                height="470"
                opacity={frame === 0 ? 1 : 0}
                style={{ animationDelay: `${-frame * 0.25}s` }}
              />
            ))}
          </g>
        )}
        <image href={`${ART}glass.png`} width="836" height="470" />
        <image href={`${ART}glass-rain.png`} width="836" height="470" opacity={rain} />
        {particles && palette.stars > 0 && (
          <g opacity={palette.stars}>
            {[172, 232, 351, 457, 611, 690].map((x, index) => (
              <svg
                key={x}
                className="pixel-firefly"
                x={x}
                y={174 + (index % 3) * 18}
                width="8"
                height="8"
                viewBox="0 0 8 8"
                style={{ animationDelay: `${-index * 0.37}s` }}
              >
                <image href={`${ART}firefly-strip.png`} width="32" height="8" />
              </svg>
            ))}
          </g>
        )}
      </g>

      <image href={`${ART}carriage.png`} width="836" height="470" />
      <image href={`${ART}carriage-detail.png`} width="836" height="470" />
      <image
        href={`${ART}lamp-light.png`}
        className="pixel-lamp-light"
        width="836"
        height="470"
        opacity={palette.glow}
        style={{ '--layer-opacity': palette.glow }}
      />
      <circle cx="45" cy="79" r="82" fill="url(#pixel-lamp-glow)" opacity={palette.glow} />
      <circle cx="791" cy="79" r="82" fill="url(#pixel-lamp-glow)" opacity={palette.glow} />
      {particles && (
        <g opacity={Math.max(0.22, palette.glow) * 0.68}>
          {[
            [54, 173],
            [69, 247],
            [33, 329],
            [93, 295],
            [769, 179],
            [799, 256],
            [739, 316],
            [810, 355],
          ].map(([x, y], index) => (
            <rect
              key={`${x}-${y}`}
              className="pixel-dust-mote"
              x={x}
              y={y}
              width={index % 3 === 0 ? 2 : 1}
              height="1"
              fill="#ffd6a0"
              style={{ animationDelay: `${-index * 0.8}s` }}
            />
          ))}
        </g>
      )}
    </svg>
  )
}
