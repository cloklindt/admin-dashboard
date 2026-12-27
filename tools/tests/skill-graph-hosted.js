// Run against the local hosted preview or a legitimately authenticated hosted session.
async page => {
  const origin = new URL(page.url()).origin
  const requests = []
  page.on('request', request => requests.push(new URL(request.url()).pathname))
  const assert = (condition, message) => { if (!condition) throw Error(message) }
  await page.goto(`${origin}/graph/`)
  await page.getByRole('heading', { name: 'Skill Graph', exact: true }).waitFor()
  await page.getByText('Live telemetry unavailable', { exact: false }).waitFor()
  assert(await page.evaluate(() => localStorage.getItem('admin_token') === null), 'Graph requires a clean admin session')
  await page.getByRole('button', { name: 'Layered', exact: true }).tap()
  const node = page.getByRole('button', { name: 'Ship to Production (/ship)', exact: true })
  const target = node.locator('.skill-graph-hit-target')
  await target.scrollIntoViewIfNeeded()
  const bounds = await target.boundingBox()
  await page.touchscreen.tap(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)
  await page.getByRole('heading', { name: 'Ship to Production', exact: true }).waitFor()
  await page.reload()
  await page.getByRole('heading', { name: 'Skill Graph', exact: true }).waitFor()
  assert(!requests.some(path => path.startsWith('/api/') || path === '/skill-usage.json'), 'Catalog requested backend or usage data')
  await page.goto(`${origin}/skill-graph`)
  await page.waitForURL('**/login')
}
