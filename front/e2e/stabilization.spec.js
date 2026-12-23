import { test as base, expect } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { hashSeed } from '../src/world.js'

const root = path.resolve('..')
const dataDir = path.join(root, '.local-qa', `scenery-${Date.now()}`)
const output = path.join(root, '.local-qa', 'stabilization-browser')
const python = path.join(root, 'back/.venv/Scripts/python.exe')
const env = { ...process.env, LASTTRAIN_DATA_DIR: dataDir, LASTTRAIN_PORT: '8894' }
const launcher = (command, args = []) =>
  execFileSync(python, [path.join(root, 'back/launcher.py'), command, ...args], {
    cwd: root,
    env,
    encoding: 'utf8',
  })
const test = base.extend({
  serverURL: [
    async ({}, use) => {
      launcher('init')
      launcher('start', ['--no-browser'])
      try {
        const { port } = JSON.parse(fs.readFileSync(path.join(dataDir, 'server.json')))
        await use(`http://127.0.0.1:${port}`)
      } finally {
        launcher('stop')
      }
    },
    { scope: 'worker' },
  ],
  baseURL: async ({ serverURL }, use) => use(serverURL),
})

const seedFor = (offset) => {
  for (let index = 0; index < 1000; index++) {
    const candidate = `scene-${index}`
    if (hashSeed(candidate) % 8 === offset) return candidate
  }
  throw new Error('No route seed')
}

test('scenery follows productive progress, holds stops and stays at the depot', async ({
  page,
}) => {
  fs.mkdirSync(output, { recursive: true })
  const errors = []
  const failedAssets = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('response', (response) => {
    if (response.url().includes('/art/') && response.status() >= 400)
      failedAssets.push(response.url())
  })
  const trip = {
    id: 501,
    title: 'Scenery QA',
    description: '',
    starting_station: 'Departure',
    destination_station: 'Depot',
    duration_minutes: 200,
    elapsed_seconds: 2980,
    remaining_seconds: 9020,
    progress: 24.99,
    status: 'active',
    route_seed: seedFor(0),
    breaks: [],
    break_seconds: 0,
    diary_count: 0,
  }
  await page.route(/\/api\/journeys\/(?:\?.*)?$/, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ count: 1, next: null, previous: null, results: [trip] }),
    }),
  )
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('/dashboard')
  const art = page.locator('.rail-region-art')
  await expect(art).toHaveAttribute('href', '/art/rail-forest.png')
  await page.screenshot({ path: path.join(output, 'forest.png') })

  trip.elapsed_seconds = 3001
  trip.remaining_seconds = 8999
  trip.progress = 25.01
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await expect(page.locator('.rail-scene-enter')).toBeVisible()
  await page.screenshot({ path: path.join(output, 'transition-start.png') })
  await page.waitForTimeout(1750)
  await page.screenshot({ path: path.join(output, 'transition-middle.png') })
  await expect(page.locator('.rail-scene-exit')).toHaveCount(0)
  await page.screenshot({ path: path.join(output, 'valley.png') })

  trip.status = 'break'
  trip.progress = 25.01
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await expect(page.locator('.compartment')).not.toHaveClass(/in-motion/)
  await expect(page.locator('.pixel-valley-drift')).toBeVisible()
  await page.screenshot({ path: path.join(output, 'station-break.png') })

  trip.status = 'active'
  trip.route_seed = seedFor(4)
  trip.elapsed_seconds = 0
  trip.remaining_seconds = 12000
  trip.progress = 0
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await expect(page.locator('.rail-region-art').last()).toHaveAttribute(
    'href',
    '/art/rail-tunnel-v3.png',
  )
  await expect(page.locator('.tunnel-passing-lights')).toBeVisible()
  await page.screenshot({ path: path.join(output, 'tunnel.png') })

  trip.status = 'completed'
  trip.elapsed_seconds = 12000
  trip.remaining_seconds = 0
  trip.progress = 100
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await expect(page.locator('.rail-region-art').last()).toHaveAttribute(
    'href',
    '/art/rail-depot.png',
  )
  const platform = page.locator('.depot-platform')
  await expect(page.locator('.depot-entry')).toBeVisible()
  const position = () => platform.evaluate((el) => el.getBoundingClientRect().left)
  const start = await position()
  await page.waitForTimeout(1900)
  expect(await position()).toBeLessThan(start)
  await page.screenshot({ path: path.join(output, 'entry.png') })
  await expect(page.locator('.rail-scene-exit')).toHaveCount(0, { timeout: 8000 })
  const stopped = await position()
  await page.waitForTimeout(1100)
  expect(await position()).toBe(stopped)
  await expect(page.locator('.rail-region-art')).toHaveCount(1)
  await page.screenshot({ path: path.join(output, 'depot.png') })
  await page.reload()
  await expect(platform).toBeVisible()
  await expect(page.locator('.depot-entry')).toHaveCount(0)
  expect(failedAssets).toEqual([])
  expect(errors).toEqual([])
})

test('window pixels move across regions, hold on pause and resume on mobile', async ({ page }) => {
  fs.mkdirSync(output, { recursive: true })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const trip = {
    id: 502,
    title: 'Window QA',
    starting_station: 'North',
    destination_station: 'South',
    duration_minutes: 200,
    elapsed_seconds: 300,
    remaining_seconds: 11700,
    progress: 2.5,
    status: 'active',
    route_seed: seedFor(0),
    breaks: [],
    diary_count: 0,
  }
  await page.route(/\/api\/journeys\/(?:\?.*)?$/, (route) =>
    route.fulfill({
      json: { count: 1, next: null, previous: null, results: [trip] },
    }),
  )
  // Keep exposure identical across samples so light changes cannot mimic motion.
  await page.route('**/api/settings/', async (route) => {
    const response = await route.fetch()
    await route.fulfill({ response, json: { ...(await response.json()), atmosphere: 'morning' } })
  })
  const refresh = () => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  const frame = page.locator('.cabin-art canvas')
  const sample = () =>
    frame.evaluate((canvas) => {
      const ctx = canvas.getContext('2d')
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data
      let top = 0,
        bottom = 0,
        holes = 0
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] !== 255) holes++
        if (i < canvas.width * 4 * 40) top = Math.imul(top ^ data[i], 16777619)
        if (i > canvas.width * 4 * 124) bottom = Math.imul(bottom ^ data[i], 16777619)
      }
      return { top, bottom, holes }
    })
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('/dashboard')
  await expect(page.locator('.rail-region-art')).toHaveAttribute('href', '/art/rail-forest.png')
  const settled = async () => {
    await expect(page.locator('.rail-scene-exit')).toHaveCount(0)
    await expect(frame).toBeVisible()
    await expect.poll(async () => (await sample()).holes).toBe(0)
  }
  await settled()
  await expect(frame).toHaveAttribute('data-phase', 'morning')
  const moving = async () => {
    const before = await sample()
    await page.waitForTimeout(650)
    const after = await sample()
    expect(after.holes).toBe(0)
    expect(after.top).not.toBe(before.top)
    expect(after.bottom).not.toBe(before.bottom)
  }
  await moving()
  const fps = await page.evaluate(async () => {
    const times = []
    do {
      times.push(await new Promise(requestAnimationFrame))
    } while (times.at(-1) - times[0] < 3000)
    return ((times.length - 1) * 1000) / (times.at(-1) - times[0])
  })
  console.log('Forest requestAnimationFrame per second', fps.toFixed(1))
  trip.status = 'paused'
  await refresh()
  await expect(page.locator('.compartment')).not.toHaveClass(/in-motion/)
  await page.waitForTimeout(1250)
  const held = await sample()
  await page.waitForTimeout(700)
  expect(await sample()).toEqual(held)
  await page.setViewportSize({ width: 390, height: 844 })
  expect(await sample()).toEqual(held)
  trip.status = 'active'
  await refresh()
  await expect(page.locator('.compartment')).toHaveClass(/in-motion/)
  await moving()
  await page.screenshot({ path: path.join(output, 'mobile-moving.png') })
  await page.locator('.atlas-object').click()
  const map = page.locator('.atlas-map canvas')
  await expect(map).toHaveAttribute('data-region', 'forest')
  await expect(map).toHaveAttribute('data-phase', await frame.getAttribute('data-phase'))
  await expect(page.locator('.atlas-panorama canvas')).toBeVisible()
  await page.locator('.atlas-overlay .object-overlay-toolbar button').click()
  await page.locator('.table-radio').click()
  await expect(page.locator('.radio-overlay')).toBeVisible()
  await page.locator('.radio-overlay .object-overlay-toolbar button').click()
  for (const offset of [1, 2, 3, 5, 6, 7]) {
    trip.route_seed = seedFor(offset)
    await refresh()
    await expect(page.locator('.rail-scene-enter canvas')).toBeVisible()
    await settled()
    await moving()
  }
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.waitForTimeout(200)
  const still = await sample()
  await page.waitForTimeout(800)
  expect(await sample()).toEqual(still)
  expect(errors).toEqual([])
})
