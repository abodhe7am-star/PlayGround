import { createRequire } from 'node:module'
import { readFile } from 'node:fs/promises'
import { resolve, join } from 'node:path'

const url = process.env.CAPTURE_URL
const output = resolve(process.env.CAPTURE_DIR || '')
if (!url || !process.env.CAPTURE_DIR) throw new Error('Set CAPTURE_URL and CAPTURE_DIR.')
const runtimeHome = join(process.env.HOME, '.local/share/omgithub-playwright')
const require = createRequire(join(runtimeHome, 'package.json'))
const { chromium } = require('playwright')
const config = JSON.parse(await readFile(join(runtimeHome, process.platform === 'darwin' ? 'metal.json' : 'linux.json'), 'utf8'))
if (process.platform === 'linux') {
  try { process.env.DISPLAY ||= ':' + (await readFile(join(runtimeHome, 'display'), 'utf8')).trim() }
  catch { /* Headless browser installations do not need a display. */ }
}

const temporary = error => Object.assign(error instanceof Error ? error : new Error(String(error)), { exitCode: 75 })
let browser
let exitCode = 0
try {
  try {
    browser = await chromium.launch({ ...config.browser.launchOptions, timeout: 30000 })
  } catch (error) {
    throw temporary(error)
  }

  for (const [name, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
    let page
    try {
      page = await browser.newPage({ viewport: { width, height }, isMobile: name === 'mobile', hasTouch: name === 'mobile' })
      page.setDefaultTimeout(30000)
      const pageErrors = []
      page.on('pageerror', error => pageErrors.push(error.message))
      let response
      try {
        response = await page.goto(url, { waitUntil: 'load', timeout: 45000 })
      } catch (error) {
        throw temporary(error)
      }
      if (!response?.ok()) {
        const status = response?.status()
        throw Object.assign(new Error(`Preview returned HTTP ${status ?? 'no response'}: ${url}`), {
          exitCode: !response || [408, 429, 500, 502, 503, 504].includes(status) ? 75 : 1
        })
      }
      try {
        await page.locator('body').waitFor({ state: 'visible' })
        await page.locator('.brand').waitFor({ state: 'visible' })
        await page.locator('canvas').waitFor({ state: 'visible' })
        await page.waitForFunction(() => {
          const canvas = document.querySelector('canvas')
          return document.title.includes('ساندبوكس') && canvas && canvas.width > 0 && canvas.height > 0
        })
        await page.evaluate(() => document.fonts.ready)
        await page.waitForTimeout(1200)
      } catch (error) {
        throw Object.assign(new Error(`Rendered game did not become ready (${name}): ${error.message}`), { exitCode: 1 })
      }
      if (pageErrors.length) throw new Error(`Browser runtime error (${name}): ${pageErrors.join('; ')}`)
      await page.screenshot({ path: join(output, `final-${name}.png`), timeout: 30000 })
      console.log(`Saved ${name} screenshot: ${join(output, `final-${name}.png`)}`)
    } catch (error) {
      throw error.exitCode ? error : Object.assign(error, { exitCode: browser.isConnected() ? 1 : 75 })
    } finally {
      await page?.close().catch(() => {})
    }
  }
} catch (error) {
  console.error(error)
  exitCode = error.exitCode || 1
} finally {
  try { await browser?.close() }
  catch (error) { console.error(`Could not close capture browser: ${error.message}`); exitCode ||= 75 }
}
process.exitCode = exitCode
