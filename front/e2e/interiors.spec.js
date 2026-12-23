import { test, expect } from './isolated-app'
import path from 'node:path'

test('carriage pages and instruments work with real records on desktop and mobile', async ({
  page,
}) => {
  test.setTimeout(240000)
  page.setDefaultTimeout(12000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (r.status() >= 400 && r.url().includes('/art/')) errors.push(r.url())
  })
  const desktop = { width: 1366, height: 768 }
  const mobile = { width: 390, height: 844 }
  async function capture(name) {
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(290)
    const width = page.viewportSize().width
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      name,
    ).toBeLessThanOrEqual(width + 1)
    await page.screenshot({
      path: path.resolve('../.local-qa/interiors', name + '-' + width + '.png'),
    })
  }
  await page.setViewportSize(desktop)
  await page.goto('/diary')
  await expect(page.locator('.empty-state')).toBeVisible()
  await capture('empty')
  await page.goto('/journeys/new')
  await page.locator('[name=title]').fill('Вечерний экспресс')
  await page.locator('[name=destination_station]').fill('Сосновый перевал')
  await page.locator('.ticket-stub button').click()
  await expect(page.locator('.cabin-heading')).toContainText('Вечерний экспресс')
  await page.goto('/diary')
  await page.locator('.page-heading button').click()
  await page.locator('.diary-modal input').fill('У старого моста')
  await page
    .locator('.diary-modal textarea')
    .fill('За рекой зажглись первые огни. До перевала ещё целый час.')
  await capture('editor')
  await page.locator('.diary-modal button.primary').click()
  await expect(page.locator('.diary-entry')).toContainText('У старого моста')
  await page.reload()
  await page.locator('.diary-search input').fill('моста')
  await expect(page.locator('.diary-entry')).toContainText('У старого моста')
  for (const [room, ready] of [
    ['diary', '.diary-entry'],
    ['history', '.history-card'],
    ['statistics', '.counter'],
    ['settings', '.preferences'],
    ['atlas', '.atlas-map canvas'],
    ['missing', '.not-found'],
  ]) {
    const response = await page.goto('/' + room)
    expect(response.status()).toBe(room === 'missing' ? 404 : 200)
    await page.locator(ready).first().waitFor()
    for (const size of [desktop, mobile, { width: 320, height: 640 }]) {
      await page.setViewportSize(size)
      await capture(room)
    }
    await page.setViewportSize(desktop)
  }
  await page.goto('/settings')
  const toggle = page.locator('.preferences input[type=checkbox]').first()
  const initial = await toggle.isChecked()
  const change = async () =>
    Promise.all([
      page.waitForResponse(
        (r) => r.url().endsWith('/api/settings/') && r.request().method() === 'PATCH' && r.ok(),
      ),
      toggle.click(),
    ])
  await change()
  await page.reload()
  await expect(toggle).toBeChecked({ checked: !initial })
  await change()
  await page.goto('/dashboard')
  await page.locator('.notebook-object').click()
  await expect(page.locator('.notebook-list')).toContainText('У старого моста')
  await capture('book')
  await page.locator('.notebook-toolbar button').click()
  await page.locator('.table-radio').click()
  await page.locator('.play-button').click()
  await expect(page.locator('.receiver')).toHaveAttribute('data-playing', 'true')
  const dial = page.locator('.frequency-scale')
  await expect.poll(async () => Number(await dial.inputValue())).toBeGreaterThan(0)
  await page.locator('.play-button').click()
  await dial.fill('40')
  await dial.press('ArrowRight')
  await expect(dial).toHaveValue('41')
  await page.locator('.play-button').click()
  await expect.poll(async () => Number(await dial.inputValue())).toBeGreaterThan(41)
  await capture('radio')
  await page.setViewportSize(mobile)
  await capture('radio')
  await page.locator('.player-volume button').click()
  await expect(page.locator('.receiver')).toHaveAttribute('data-playing', 'false')
  // Eight seconds of silence, mono PCM at 8 kHz. Only the temporary profile sees it.
  const wav = Buffer.alloc(44 + 8 * 8000 * 2)
  wav.write('RIFF')
  wav.writeUInt32LE(wav.length - 8, 4)
  wav.write('WAVEfmt ', 8)
  wav.writeUInt32LE(16, 16)
  wav.writeUInt16LE(1, 20)
  wav.writeUInt16LE(1, 22)
  wav.writeUInt32LE(8000, 24)
  wav.writeUInt32LE(16000, 28)
  wav.writeUInt16LE(2, 32)
  wav.writeUInt16LE(16, 34)
  wav.write('data', 36)
  wav.writeUInt32LE(wav.length - 44, 40)
  await page
    .locator('.file-button input')
    .setInputFiles({ name: 'test-track.wav', mimeType: 'audio/wav', buffer: wav })
  await expect(page.locator('.playlist-tracks')).toContainText('test-track')
  await page.locator('.play-button').click()
  await expect(dial).toHaveAttribute('max', '8')
  await page.locator('.play-button').click()
  await dial.fill('3')
  await expect(dial).toHaveValue('3')
  await page.locator('.radio-overlay .object-overlay-toolbar button').click()
  await expect(page.locator('.table-radio')).toBeFocused()
  await page.goto('/settings')
  await Promise.all([
    page.waitForResponse(
      (r) => r.url().endsWith('/api/settings/') && r.request().method() === 'PATCH' && r.ok(),
    ),
    page.getByLabel('Язык', { exact: true }).selectOption('en'),
  ])
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await capture('settings-en')
  await page.goto('/diary')
  await page.getByRole('button', { name: 'Edit У старого моста' }).click()
  await page.locator('.diary-modal textarea').fill('Тихий вечер на станции')
  await capture('editor-en')
  await page.locator('.diary-modal button.primary').click()
  await expect(page.locator('.diary-entry')).toContainText('Тихий вечер на станции')
  expect(errors).toEqual([])
})
