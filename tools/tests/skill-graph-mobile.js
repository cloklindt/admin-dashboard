// Run in a fresh touch-enabled Chromium session using playwright-cli run-code.
async page => {
  const origin = new URL(page.url()).origin
  if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)) {
    throw Error('Open the local dashboard first')
  }
  await page.route('**/api/**', route => route.abort())
  await page.route('**/skill-usage.json', route => route.fulfill({ json: {
    lastUpdated: '2026-01-01', usage: {}, recentEvents: [],
  } }))
  await page.addInitScript(() => {
    const payload = btoa(JSON.stringify({ exp: Date.now() / 1000 + 300 }))
    localStorage.setItem('admin_token', `fixture.${payload}.fixture`)
  })
  const assert = (condition, message) => { if (!condition) throw Error(message) }
  const menu = page.getByRole('button', { name: 'Menu', exact: true })
  const graph = page.getByRole('group', { name: 'Skill graph nodes' })
  const node = graph.getByRole('button', { name: 'Ship to Production (/ship)', exact: true })
  const viewport = page.locator('.skill-graph-viewport')
  const details = page.getByRole('heading', { name: 'Ship to Production', exact: true })
  const ring = node.locator('.skill-graph-focus-ring')

  for (const [width, height] of [[375, 667], [390, 844], [640, 360]]) {
    await page.setViewportSize({ width, height })
    await page.goto(`${origin}/skill-graph`)
    await node.waitFor()
    assert(await page.evaluate(() => {
      const main = document.querySelector('main')
      const elements = [...document.querySelectorAll('.skill-graph-header button, .skill-graph-filters button, .skill-graph-legend, .skill-graph-viewport')]
      return document.documentElement.scrollWidth <= innerWidth && main.scrollWidth <= main.clientWidth && elements.every(el => {
        const rect = el.getBoundingClientRect()
        return rect.left >= 0 && rect.right <= innerWidth
      })
    }), `Content clips or overflows at ${width}×${height}`)
    const canvas = await viewport.boundingBox()
    const legend = await page.locator('.skill-graph-legend').boundingBox()
    const filters = await page.locator('.skill-graph-filters').boundingBox()
    assert(filters.y + filters.height <= canvas.y && legend.y >= canvas.y + canvas.height, 'Graph controls overlap the viewport')
    await menu.click()
    await page.getByRole('link', { name: 'Skill Graph', exact: true }).click()
    assert(await menu.getAttribute('aria-expanded') === 'false', 'Navigation did not collapse')
    await page.getByRole('button', { name: 'Layered', exact: true }).click()
    await node.focus()
    // Use real Tab navigation from the preceding graph control to establish keyboard focus.
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Tab')
    assert(await ring.evaluate(el => {
      const bounds = el.getBoundingClientRect()
      const canvas = el.closest('.skill-graph-viewport').getBoundingClientRect()
      return getComputedStyle(el).visibility === 'visible' && bounds.left >= canvas.left && bounds.right <= canvas.right && bounds.top >= canvas.top && bounds.bottom <= canvas.bottom
    }), 'Focused graph node is clipped')
    await page.keyboard.press('Enter')
    await details.waitFor()
    await page.getByRole('button', { name: 'Close skill details' }).click()
    await details.waitFor({ state: 'detached' })
  }

  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(`${origin}/skill-graph`)
  await page.getByRole('button', { name: 'Layered', exact: true }).click()
  await node.waitFor()
  const target = node.locator('.skill-graph-hit-target')
  await target.scrollIntoViewIfNeeded()
  const bounds = await target.boundingBox()
  await page.touchscreen.tap(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)
  await details.waitFor()
  assert(await node.getAttribute('aria-pressed') === 'true', 'Tap did not select the node')
  await page.getByRole('button', { name: 'Close skill details' }).click()
  await details.waitFor({ state: 'detached' })

  // A real touch gesture over the graph scrolls it without changing selection.
  const cdp = await page.context().newCDPSession(page)
  await viewport.evaluate(el => { el.scrollLeft = 0; el.scrollTop = 0; el.scrollIntoView({ block: 'center' }) })
  await target.scrollIntoViewIfNeeded()
  const start = await target.boundingBox()
  const x = start.x + start.width / 2, y = start.y + start.height / 2
  const initialScroll = await viewport.evaluate(el => el.scrollLeft)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
  for (let i = 1; i <= 8; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - i * 15, y }] })
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await page.waitForFunction(initial => document.querySelector('.skill-graph-viewport').scrollLeft > initial + 50, initialScroll)
  assert(await graph.locator('[aria-pressed="true"]').count() === 0, 'Panning selected a node')
  await cdp.detach()
}
