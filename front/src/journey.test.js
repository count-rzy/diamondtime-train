import { deriveWorld, buildRoute } from './world'
import { describe, expect, it } from 'vitest'
import {
  atmosphere,
  regionAtmosphere,
  formatTime,
  journeyStage,
  progressFromRemaining,
  remainingFromSnapshot,
} from './journey'

describe('journey clock', () => {
  const journey = { duration_minutes: 60, remaining_seconds: 1800, progress: 50, status: 'active' }
  it('advances from a server snapshot without resetting on render', () => {
    expect(progressFromRemaining(journey, 900)).toBe(75)
    expect(remainingFromSnapshot(journey, 900)).toBe(900)
    expect(formatTime(900)).toBe('00:15:00')
  })
  it('holds time while paused and arrives at completion', () => {
    expect(remainingFromSnapshot({ ...journey, status: 'paused' }, 900)).toBe(1800)
    expect(progressFromRemaining({ ...journey, status: 'completed' })).toBe(100)
  })
  it('changes visual phase with journey progress', () => {
    expect(atmosphere(0).name).toBe('Dawn')
    expect(atmosphere(50).name).toBe('Sunset')
    expect(atmosphere(15).skyTop).not.toBe(atmosphere(80).skyTop)
    expect(atmosphere(100, 60).name).toBe('Night')
    expect(atmosphere(100, 2880).name).toBe('Night')
  })
  it('names the approach and arrival from progress', () => {
    expect(journeyStage(25)).toBe('Open country')
    expect(journeyStage(50)).toBe('Midway')
    expect(journeyStage(75)).toBe('Far country')
    expect(journeyStage(100)).toBe('Arrival')
  })
})

it('cycles through six local phases continuously on a multi-hour route and honors overrides', () => {
  const trip = { id: 31, status: 'active', duration_minutes: 1060, elapsed_seconds: 0 }
  const route = buildRoute(trip)
  const phases = ['dawn', 'morning', 'afternoon', 'sunset', 'twilight', 'night']
  expect(new Set(route.map((r) => r.id)).size).toBe(8)
  for (const part of route) {
    const last = part.index === route.length - 1
    for (const [index, name] of phases.entries()) {
      const distance = part.start + (part.end - part.start) * (index / (last ? 5 : 6))
      const world = deriveWorld(trip, distance * 0.6)
      expect(regionAtmosphere(world).name.toLowerCase()).toBe(name)
      expect(regionAtmosphere(world, 'night').stage).toBe('night')
    }
    if (!last) {
      const at = part.end * 0.6
      expect(regionAtmosphere(deriveWorld(trip, at - 0.01)).skyTop).toBe(
        regionAtmosphere(deriveWorld(trip, at)).skyTop,
      )
    }
  }
})
