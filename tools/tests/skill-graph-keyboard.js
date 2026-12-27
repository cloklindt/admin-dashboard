// Run with playwright-cli run-code --filename=tools/tests/skill-graph-keyboard.js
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
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(`${origin}/skill-graph`)

  const graph = page.getByRole('group', { name: 'Skill graph nodes' })
  const node = graph.getByRole('button', { name: 'Ship to Production (/ship)', exact: true })
  const details = page.getByRole('heading', { name: 'Ship to Production', exact: true })
  const ring = node.locator('.skill-graph-focus-ring')
  const assert = (condition, message) => { if (!condition) throw Error(message) }
  await node.waitFor()
  const buttons = graph.getByRole('button')
  assert(await buttons.count() > 0, 'No named graph controls')
  assert(await buttons.evaluateAll(els => els.every(el => el.tabIndex === 0 && el.getAttribute('aria-label'))), 'Some graph nodes are not labelled or tabbable')

  async function tabToNode() {
    for (let i = 0; i < 80; i++) {
      await page.keyboard.press('Tab')
      if (await node.evaluate(el => el === document.activeElement)) return
    }
    throw Error('Tab did not reach the named graph node')
  }

  for (const mode of ['Network', 'Layered']) {
    await page.getByRole('button', { name: mode, exact: true }).click()
    await tabToNode()
    assert(await ring.evaluate(el => getComputedStyle(el).visibility === 'visible'), 'Missing visible keyboard focus')
    await page.keyboard.down('Enter')
    await page.keyboard.down('Enter')
    await page.keyboard.up('Enter')
    await details.waitFor()
    assert(await node.getAttribute('aria-pressed') === 'true', 'Selection is not announced')
    await page.keyboard.press('Space')
    await details.waitFor({ state: 'detached' })
    assert(await node.getAttribute('aria-pressed') === 'false', 'Deselection is not announced')
    await page.keyboard.press('Space')
    await details.waitFor()
    await page.keyboard.press('Enter')
    await details.waitFor({ state: 'detached' })
  }

  // Layered positions are stable for real pointer click and drag.
  const circle = node.locator('circle').nth(1)
  await circle.click()
  await details.waitFor()
  await page.getByRole('button', { name: 'Close skill details' }).click()
  await details.waitFor({ state: 'detached' })
  const bounds = await circle.boundingBox()
  const x = bounds.x + bounds.width / 2
  const y = bounds.y + bounds.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 40, y + 40, { steps: 10 })
  await page.waitForFunction(({ x, y }) => {
    const circle = document.querySelector('[aria-label="Ship to Production (/ship)"] circle:nth-of-type(2)')
    const bounds = circle.getBoundingClientRect()
    return Math.hypot(bounds.x + bounds.width / 2 - x, bounds.y + bounds.height / 2 - y) > 20
  }, { x, y })
  await page.mouse.up()
  assert(await node.getAttribute('aria-pressed') === 'false', 'Dragging selected the node')
  assert(await details.count() === 0, 'Dragging opened the details panel')
}
