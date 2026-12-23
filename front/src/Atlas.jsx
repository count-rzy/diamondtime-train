import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import RailIllustration from './RailIllustration'
import { ArrowLeft, ChevronLeft, ChevronRight, TrainFront } from 'lucide-react'
import { api } from './api'
import { formatNumber, t, useLanguage } from './i18n'
import { deriveWorld, pointOnTrack, sceneFile } from './world'
import { regionAtmosphere } from './journey'
import { panorama, paint } from './scenery'
import { atlasTrack, drawAtlasMap } from './atlas-map'

export default function Atlas({
  embedded = false,
  journeySnapshot,
  worldSnapshot,
  settingsSnapshot,
}) {
  useLanguage()
  const [params] = useSearchParams()
  const journeyId = params.get('journey')
  const [journey, setJourney] = useState(null)
  const [settings, setSettings] = useState({ atmospheric_events: true })
  const [fetchedAt, setFetchedAt] = useState(performance.now())
  const [now, setNow] = useState(performance.now())
  const [error, setError] = useState('')

  useEffect(() => {
    if (embedded) return
    window.scrollTo(0, 0)
    document.querySelector('.shell-main')?.scrollTo(0, 0)
  }, [embedded])

  useEffect(() => {
    if (embedded) return
    let active = true
    async function load() {
      try {
        const [data, options] = await Promise.all([
          api.get(journeyId && /^\d+$/.test(journeyId) ? `/journeys/${journeyId}/` : '/journeys/'),
          api.get('/settings/'),
        ])
        if (!active) return
        setJourney(
          data.results
            ? data.results.find((item) => item.status !== 'completed') || data.results[0] || null
            : data,
        )
        setSettings(options)
        setFetchedAt(performance.now())
        setError('')
      } catch (failure) {
        if (active) setError(failure.message)
      }
    }
    load()
    const refresh = setInterval(() => {
      if (!document.hidden) load()
    }, 30000)
    const tick = setInterval(() => {
      if (!document.hidden) setNow(performance.now())
    }, 1000)
    return () => {
      active = false
      clearInterval(refresh)
      clearInterval(tick)
    }
  }, [journeyId, embedded])

  const world = useMemo(
    () => deriveWorld(journey, (now - fetchedAt) / 1000, settings.atmospheric_events !== false),
    [journey, now, fetchedAt, settings.atmospheric_events],
  )
  if (embedded)
    return (
      <AtlasView
        journey={journeySnapshot}
        world={worldSnapshot}
        atmosphere={settingsSnapshot?.atmosphere}
        embedded
      />
    )
  return (
    <AtlasView journey={journey} world={world} atmosphere={settings.atmosphere} error={error} />
  )
}

function AtlasView({ journey, world, atmosphere, error = '', embedded = false }) {
  useLanguage()
  const [selectedIndex, setSelectedIndex] = useState(null)
  const [selectedPoint, setSelectedPoint] = useState(null)
  const canvas = useRef(null)
  const palette = useMemo(() => regionAtmosphere(world, atmosphere), [world, atmosphere])
  const currentIndex = world?.region?.index || 0
  const index = Math.max(0, Math.min(selectedIndex ?? currentIndex, (world?.route.length || 1) - 1))
  const region = world?.route[index]
  const fraction =
    index < currentIndex ? 1 : index > currentIndex ? 0 : (world?.regionFraction ?? 0)
  const track = useMemo(() => (region ? atlasTrack(region.points) : []), [region])
  const marker = region ? pointOnTrack(track, fraction) : [40, 215]
  const restStops =
    journey?.breaks?.filter((item) => {
      const distance = item.at_minutes * 100
      return distance >= region.start && distance <= region.end
    }) || []

  useEffect(() => {
    if (region)
      drawAtlasMap(canvas.current, region, journey.route_seed || journey.id, fraction, palette)
  }, [region, journey, fraction, palette])

  useEffect(() => setSelectedPoint(null), [index])

  const depot = world?.arriving && index === currentIndex
  const previous = world?.route[index - 1]
  const following = world?.route[index + 1]
  const startName = previous ? '← ' + t('rail.region.' + previous.id) : t('rail.departure_station')
  const endName = following
    ? t('rail.region.' + following.id) + ' →'
    : t('rail.destination_station')
  const pointLabel =
    selectedPoint === 'train'
      ? `${t('rail.current_location')}: ${formatNumber(Math.round(world?.distanceMeters || 0))} ${t('rail.meters')}`
      : selectedPoint === 'start'
        ? startName
        : selectedPoint === 'end'
          ? following
            ? endName
            : `${t('rail.destination_station')}: ${journey?.destination_station || t('rail.region.' + region?.id)}`
          : restStops.find((stop) => String(stop.id) === selectedPoint)
            ? t('rail.station_break')
            : ''

  function keyDown(event) {
    if (!world) return
    if (event.key === 'ArrowLeft') setSelectedIndex(Math.max(0, index - 1))
    if (event.key === 'ArrowRight') setSelectedIndex(Math.min(world.route.length - 1, index + 1))
  }

  return (
    <div className={`atlas-page ${embedded ? 'atlas-embedded' : ''}`}>
      {!embedded && (
        <header className="atlas-heading">
          <div>
            <span className="eyebrow">{t('rail.railway')}</span>
            <h1>{t('rail.atlas')}</h1>
            <p>{t('rail.atlas_intro')}</p>
          </div>
          <Link className="button secondary" to="/dashboard">
            <ArrowLeft size={16} />
            {t('rail.return_carriage')}
          </Link>
        </header>
      )}
      {error && (
        <p role="alert" className="error-box">
          {error}
        </p>
      )}
      {!world ? (
        <div className="atlas-empty">
          <RailIllustration kind="train" />
          <p>{t('rail.no_journey')}</p>
          <Link className="button primary" to="/journeys/new">
            {t('ui.new_journey')}
          </Link>
        </div>
      ) : (
        <>
          <div className="atlas-panorama" style={{ backgroundColor: palette.skyTop }}>
            {depot ? (
              <img alt="" src="/art/rail-depot.png" />
            ) : (
              <AtlasLandscape scene={region.scene} palette={palette} />
            )}
            <strong>
              {depot ? t('rail.depot') : t('rail.region.' + region.id)} · {palette.name}
            </strong>
          </div>
          <div className="atlas-status">
            <strong>{journey.title}</strong>
            <span>
              {t('rail.distance')}: {formatNumber(Math.round(world.distanceMeters))} /{' '}
              {formatNumber(world.totalMeters)} {t('rail.meters')}
            </span>
            <span>
              {t('rail.remaining')}: {formatNumber(Math.round(world.remainingMeters))}{' '}
              {t('rail.meters')}
            </span>
            <span>{t('status.' + journey.status)}</span>
          </div>
          <div
            className="atlas-frame"
            tabIndex={0}
            onKeyDown={keyDown}
            aria-label={t('rail.map_keyboard')}
          >
            <div className="atlas-map" role="group" aria-label={t('rail.region.' + region.id)}>
              <canvas
                data-region={region.id}
                data-phase={palette.stage}
                ref={canvas}
                aria-hidden="true"
              />
              <div className="atlas-map-title">
                {t('rail.region.' + region.id)} · {String(index + 1).padStart(2, '0')}
              </div>
              <button
                className="atlas-marker station start"
                style={{ left: '4%', top: '34%' }}
                onClick={() => setSelectedPoint('start')}
                aria-label={startName}
                title={startName}
              >
                {previous ? '←' : '◆'}
              </button>
              <button
                className="atlas-marker station end"
                style={{ left: '94%', top: '34%' }}
                onClick={() => setSelectedPoint('end')}
                aria-label={endName}
                title={endName}
              >
                {following ? '→' : '◆'}
              </button>
              {restStops.map((stop) => {
                const [x, y] = pointOnTrack(
                  track,
                  (stop.at_minutes * 100 - region.start) / (region.end - region.start),
                )
                return (
                  <button
                    key={stop.id}
                    className="atlas-marker rest"
                    style={{ left: `${x / 10}%`, top: `${y / 4.2}%` }}
                    onClick={() => setSelectedPoint(String(stop.id))}
                    aria-label={t('rail.station_break')}
                    title={t('rail.station_break')}
                  >
                    ✚
                  </button>
                )
              })}
              {index === currentIndex && (
                <button
                  className="atlas-marker train"
                  style={{ left: `${marker[0] / 10}%`, top: `${marker[1] / 4.2}%` }}
                  onClick={() => setSelectedPoint('train')}
                  aria-label={t('rail.inspect_train')}
                  title={t('rail.inspect_train')}
                >
                  <TrainFront size={19} />
                </button>
              )}
              <div className="atlas-map-scale">
                0 ━━━ {formatNumber(region.end - region.start)} {t('rail.meters')}
              </div>
            </div>
          </div>
          {pointLabel && (
            <div className="atlas-point-info" role="status">
              {pointLabel}
            </div>
          )}
          <div className="atlas-navigation">
            <button
              className="button secondary"
              onClick={() => setSelectedIndex(index - 1)}
              disabled={index === 0}
              title={
                index === 0
                  ? t(world.route.length === 1 ? 'rail.single_region' : 'rail.route_start')
                  : undefined
              }
            >
              <ChevronLeft size={16} />
              {t('rail.previous_region')}
            </button>
            <div>
              <strong>{t('rail.region.' + region.id)}</strong>
              <small>
                {index + 1} / {world.route.length} · {formatNumber(region.end - region.start)}{' '}
                {t('rail.meters')}
              </small>
              <small>
                {t('rail.stops')}: {restStops.length}
              </small>
            </div>
            <button
              className="button secondary"
              onClick={() => setSelectedIndex(index + 1)}
              disabled={index === world.route.length - 1}
              title={
                index === world.route.length - 1
                  ? t(world.route.length === 1 ? 'rail.single_region' : 'rail.route_end')
                  : undefined
              }
            >
              {t('rail.next_region')}
              <ChevronRight size={16} />
            </button>
          </div>
          <p className="atlas-navigation-hint">
            {t(world.route.length === 1 ? 'rail.single_region' : 'rail.navigate_hint')}
          </p>
          {selectedIndex !== null && selectedIndex !== currentIndex && (
            <button className="button subtle atlas-follow" onClick={() => setSelectedIndex(null)}>
              {t('rail.follow_train')}
            </button>
          )}
        </>
      )}
    </div>
  )
}

// The strip is a still from the same two light phases as the carriage.
// Only the blend changes on clock ticks, never the decoded textures.
function AtlasLandscape({ scene, palette }) {
  const ref = useRef(null)
  const [tiles, setTiles] = useState(null)
  const { stage, nextStage, stageMix } = palette
  useEffect(() => {
    let active = true
    const cache = new Map()
    const phases = [stage, nextStage]
    const requests = phases.map((phase) => {
      const file = scene === 'valley' ? `valley-${phase}.png` : sceneFile(scene)
      if (!cache.has(file)) {
        const image = new Image()
        image.src = '/art/' + file
        cache.set(
          file,
          image.decode().then(() => image),
        )
      }
      return cache.get(file)
    })
    Promise.all(requests)
      .then((images) => {
        if (active)
          setTiles({ stage, planes: images.map((image, i) => panorama(scene, image, phases[i])) })
      })
      .catch(() => {
        /* Keep the last painted landscape during an unavailable phase. */
      })
    return () => {
      active = false
    }
  }, [scene, stage, nextStage])
  useEffect(() => {
    if (!tiles) return
    const ctx = ref.current.getContext('2d')
    paint(ctx, tiles.planes[0], 0)
    ctx.globalAlpha = tiles.stage === stage ? stageMix : 1
    paint(ctx, tiles.planes[1], 0)
    ctx.globalAlpha = 1
  }, [tiles, stage, stageMix])
  return <canvas ref={ref} width="836" height="164" aria-hidden="true" />
}
