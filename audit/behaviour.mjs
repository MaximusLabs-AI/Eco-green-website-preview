// Checks what the still designs can't show: other screen sizes, motion, keyboard, forms, no JavaScript.
//   npm run build && npm run behaviour
import { chromium } from 'playwright-core'
import { createServer } from 'node:http'
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'
import { join, dirname, extname } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const DIST = join(HERE, '..', 'dist')
const OUT = join(HERE, 'out')
mkdirSync(OUT, { recursive: true })
const BASE = '/Eco-green-website-preview/'
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' }
const server = createServer((req, res) => {
  let f = join(DIST, req.url.split('?')[0].replace(BASE, '/'))
  if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html')
  if (!existsSync(f)) { res.statusCode = 404; return res.end() }
  res.setHeader('content-type', TYPES[extname(f)] ?? 'text/plain')
  res.end(readFileSync(f))
})
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const SITE = process.argv.find((a) => a.startsWith('http')) ?? `http://127.0.0.1:${server.address().port}${BASE}`
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe' })
let bad = 0
const ok = (name, pass, extra = '') => { if (!pass) bad++; console.log(pass ? 'ok  ' : 'FAIL', name, pass ? '' : extra) }
const shot = (p, name, o = {}) => p.screenshot({ path: join(OUT, `${name}.png`), ...o })
const open = async (width, height, o = {}) => {
  const c = await browser.newContext({ viewport: { width, height }, ...o })
  const p = await c.newPage()
  p.errs = []
  p.on('pageerror', (e) => p.errs.push(e.message))
  p.on('response', (r) => { if (r.status() >= 400) p.errs.push(`${r.status()} ${r.url()}`) })
  await p.goto(SITE, { waitUntil: 'networkidle' })
  return p
}
const jump = (p, sel, dy = 0) => p.evaluate(([s, d]) => { document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, s ? document.querySelector(s).getBoundingClientRect().top + scrollY + d : d) }, [sel, dy])

async function width(w) {
  const p = await open(w, 800)
  await p.evaluate(async () => {
    document.documentElement.style.scrollBehavior = 'auto'
    for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.6) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)) }
  })
  await p.waitForTimeout(900)
  const r = await p.evaluate(() => {
    const W = document.documentElement.clientWidth
    const out = []
    for (const e of document.querySelectorAll('h1,h2,h3,p,a,button,strong,label,input,select,li')) {
      if (!e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || e.closest('.swipe,.items,.skip,.menu-card')) continue
      const g = document.createRange(); g.selectNodeContents(e); const q = g.getBoundingClientRect()
      if (q.width && (q.right > W + 1 || q.left < -1)) out.push(`${e.className}:${e.textContent.trim().slice(0, 24)}`)
    }
    return { over: document.documentElement.scrollWidth - W, out: [...new Set(out)].slice(0, 6), waiting: [...document.querySelectorAll('.wait')].filter((e) => e.checkVisibility() && !e.closest('.swipe')).map((e) => e.className + e.textContent.trim().slice(0, 20)) }
  })
  ok(`width ${w}`, r.over <= 0 && !r.out.length && !r.waiting.length && !p.errs.length, JSON.stringify([r, p.errs]))
  await jump(p, null); await p.waitForTimeout(1200); if (w === 1920) { await shot(p, 'top-1920'); await jump(p, '.services'); await p.waitForTimeout(700); await shot(p, 'services-1920'); await jump(p, '.reviews'); await p.waitForTimeout(700); await shot(p, 'reviews-1920') }
  if (w === 320) { await jump(p, '.story'); await p.waitForTimeout(700); await shot(p, 'story-320') }
  if ([320, 600, 900, 1024, 1200, 1280, 1920].includes(w)) { await jump(p, null); await p.waitForTimeout(400); await shot(p, `w-${w}`, { fullPage: true }) }
  await p.context().close()
}

async function desktop() {
  const p = await open(1440, 900)
  await p.keyboard.press('Tab')
  ok('first Tab is the skip link', await p.evaluate(() => document.activeElement.className === 'skip'))
  await p.focus('[data-menu="heating"]'); await p.keyboard.press('ArrowDown'); await p.waitForTimeout(350)
  ok('arrow key opens the menu', await p.evaluate(() => document.activeElement.textContent.startsWith('Furnace repair')))
  await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown')
  ok('picture follows the link', await p.evaluate(() => document.querySelector('.menu-pics .on').dataset.picFor === 'heating-2'))
  await p.keyboard.press('Escape'); await p.waitForTimeout(250)
  ok('Escape closes the menu', await p.evaluate(() => document.activeElement.dataset.menu === 'heating' && !document.querySelector('.menu-card.on')))
  await p.hover('[data-menu="heating"]'); await p.waitForTimeout(350); await p.hover('[data-menu="cooling"]'); await p.waitForTimeout(130)
  await shot(p, 'mid-menu', { clip: { x: 440, y: 0, width: 1000, height: 600 } })
  await p.mouse.move(100, 700); await p.waitForTimeout(450)
  ok('menu closes when you leave', !(await p.$('.menu-card.on')))
  await jump(p, '.house')
  for (const s of ['winter', 'summer']) {
    await p.click(`[data-season-button="${s}"]`); await p.waitForTimeout(900)
    for (const i of ['ductwork', 'heater', 'thermostat', 'rooftop']) {
      await p.click(`[data-item-row="${i}"] button`); await p.waitForTimeout(1050)
      if (s === 'winter') await shot(p, `z-${i}`)
    }
    await p.keyboard.press('Escape'); await p.waitForTimeout(700)
  }
  ok('Escape zooms out', await p.evaluate(() => document.querySelector('.house').dataset.zoom === 'false'))
  await p.click('[data-season-button="winter"]'); await p.waitForTimeout(300)
  const listAt = () => p.evaluate(() => [...document.querySelectorAll('[data-item-row]')].map((r) => Math.round(r.getBoundingClientRect().top - document.querySelector('.house').getBoundingClientRect().top)).join())
  const still = await listAt(); const was = await p.getAttribute('.house', 'data-item')
  await p.mouse.move(1000, 500); await p.mouse.move(700, 400, { steps: 8 }); await p.waitForTimeout(200)
  ok('hovering the house changes nothing', (await p.getAttribute('.house', 'data-item')) === was)
  for (const i of ['furnace', 'boiler', 'minisplit']) {
    await p.click(`[data-item-row="${i}"] button`); await p.waitForTimeout(900)
    ok(`${i}: list stays put, one card on the right`, (await listAt()) === still && await p.evaluate((n) => { const c = [...document.querySelectorAll('.sign-card')].filter((e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true })); const r = c[0]?.getBoundingClientRect(); return c.length === 1 && c[0].dataset.signCard === n && r.left > 480 && r.bottom <= innerHeight + 1 }, i), await listAt())
  }
  await p.keyboard.press('Escape'); await p.waitForTimeout(700)
  ok('no island over the house', await p.evaluate(() => !document.querySelector('.island').classList.contains('show')))
  await jump(p, '.services', 50); await p.waitForTimeout(400)
  ok('island shows from the third section', await p.evaluate(() => document.querySelector('.island').classList.contains('show')))
  await jump(p, '#book'); await p.waitForTimeout(400)
  ok('island hides over a form', await p.evaluate(() => !document.querySelector('.island').classList.contains('show')))
  await p.click('.book button'); ok('empty form asks for details', (await p.textContent('.book [data-note]')).includes('add your name'))
  await p.fill('.book [name=name]', 'Test'); await p.fill('.book [name=phone]', '555'); await p.click('.book button')
  ok('form says it is a preview', (await p.textContent('.book [data-note]')).includes('nothing was sent'))
  await jump(p, '.services'); await p.click('.panel:nth-child(3) .panel-bar'); await p.waitForTimeout(600); await shot(p, 'panel-3')
  await p.click('#tab-cooling')
  ok('question tabs switch', await p.evaluate(() => document.querySelector('#faq-cooling').checkVisibility() && !document.querySelector('#faq-heating').checkVisibility()))
  await p.click('#faq-cooling details:nth-child(3) summary'); await p.waitForTimeout(350)
  ok('one answer open at a time', (await p.$$('#faq-cooling details[open]')).length === 1)
  await jump(p, '.reviews'); await p.waitForTimeout(1200)
  ok('count ends at $150', (await p.textContent('[data-count]')) === '$150')
  ok('no errors on desktop', !p.errs.length, p.errs.join())
  await p.context().close()
}

async function phone() {
  const p = await open(390, 844, { hasTouch: true, isMobile: true })
  await p.tap('[data-phone-menu-open]'); await p.waitForTimeout(400)
  await p.tap('.pm-list li:nth-child(2) button'); await p.waitForTimeout(400)
  ok('phone menu opens one group at a time', (await p.$$('.pm-group.open')).length === 1); await shot(p, 'phone-cooling')
  await p.tap('.pm-list li:nth-child(2) .pm-links a'); await p.waitForTimeout(700)
  ok('phone menu closes on a link', await p.evaluate(() => !document.querySelector('dialog').open))
  await jump(p, '.house', 120); await p.tap('.winter [data-hit="boiler"]'); await p.waitForTimeout(1300)
  ok('tapping the picture zooms in', await p.evaluate(() => document.querySelector('.house').dataset.item === 'boiler' && document.querySelector('.house').dataset.zoom === 'true'))
  await shot(p, 'phone-boiler')
  await p.tap('.signs-phone .btn-white'); await p.waitForTimeout(700)
  ok('phone back button', await p.evaluate(() => document.querySelector('.house').dataset.zoom === 'false'))
  await jump(p, '.reviews'); await p.tap('[data-next="reviews"]'); await p.waitForTimeout(700)
  ok('phone review arrow moves', await p.evaluate(() => document.querySelector('[data-pos] i:nth-child(2)').className === 'on'))
  await p.tap('.foot-col:nth-child(1) button'); await p.waitForTimeout(400)
  ok('footer group opens', (await p.$$('.foot-col.open')).length === 1)
  ok('no errors on the phone', !p.errs.length, p.errs.join())
  await p.context().close()
}

async function tablet() {
  const p = await open(768, 1024)
  await jump(p, '.house'); await p.click('[data-item-row="boiler"] button'); await p.waitForTimeout(1200); await shot(p, 'tablet-boiler')
  ok('no errors on the tablet', !p.errs.length, p.errs.join())
  await p.context().close()
}

async function noScript() {
  const p = await open(1440, 900, { javaScriptEnabled: false })
  const n = await p.locator('h2:visible').count()
  ok('readable without JavaScript', n === 12, `${n} headings visible`)
  await p.context().close()
}

const caught = (name, job) => job.catch((e) => ok(name, false, e.message.split('\n').slice(0, 3).join(' ')))
await Promise.all([caught('desktop', desktop()), caught('phone', phone()), caught('tablet', tablet()), caught('no script', noScript())])
const sizes = [320, 360, 430, 600, 767, 768, 900, 1024, 1199, 1200, 1280, 1366, 1536, 1920, 2560]
for (let i = 0; i < sizes.length; i += 5) await Promise.all(sizes.slice(i, i + 5).map((w) => caught(`width ${w}`, width(w))))
await browser.close()
server.close()
console.log(bad ? `${bad} failed` : 'All passed')
