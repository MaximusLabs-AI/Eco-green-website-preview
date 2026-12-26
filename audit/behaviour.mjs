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
      if (!e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || e.closest('.swipe,.grid,.latest,.skip,.menu-card')) continue
      const g = document.createRange(); g.selectNodeContents(e); const q = g.getBoundingClientRect()
      if (q.width && (q.right > W + 1 || q.left < -1)) out.push(`${e.className}:${e.textContent.trim().slice(0, 24)}`)
    }
    return { over: document.documentElement.scrollWidth - W, out: [...new Set(out)].slice(0, 6), waiting: [...document.querySelectorAll('.wait')].filter((e) => e.checkVisibility() && !e.closest('.swipe')).map((e) => e.className + e.textContent.trim().slice(0, 20)) }
  })
  ok(`width ${w}`, r.over <= 0 && !r.out.length && !r.waiting.length && !p.errs.length, JSON.stringify([r, p.errs]))
  await jump(p, null); await p.waitForTimeout(1200); if (w === 1920) { await shot(p, 'top-1920'); await jump(p, '.services'); await p.waitForTimeout(700); await shot(p, 'services-1920'); await jump(p, '.reviews'); await p.waitForTimeout(700); await shot(p, 'reviews-1920') }
  if (w === 320) { await jump(p, '.night'); await p.waitForTimeout(700); await shot(p, 'night-320') }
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
  await jump(p, '.house'); await p.waitForTimeout(300)
  const y0 = await p.evaluate(() => scrollY)
  await p.click('[data-choose="cooling"]'); await p.waitForTimeout(950); await shot(p, 'house-summer')
  ok('Cooling turns the house to snow', await p.evaluate((y) => document.querySelector('.house').dataset.season === 'cooling' && getComputedStyle(document.querySelector('.cooling')).opacity === '1' && document.querySelector('[data-house-ask]').textContent === 'No cooling now?' && Math.abs(scrollY - y) < 2, y0))
  await p.waitForTimeout(2500)
  ok('and stays in that section', await p.evaluate((y) => Math.abs(scrollY - y) < 2 && document.querySelector('[data-choose="cooling"]').ariaPressed === 'true', y0))
  const tags = () => p.evaluate(() => [...document.querySelectorAll('.tag')].filter((t) => t.checkVisibility({ visibilityProperty: true })).map((t) => t.textContent).join())
  ok('Cooling names its appliances', await tags() === 'Mini split,Thermostat,Ductwork,Central AC,Rooftop unit')
  await p.focus('[data-choose="heating"]'); await p.keyboard.press('Space'); await p.waitForTimeout(1000)
  ok('Heating works from the keyboard and names its own', await tags() === 'Furnace,Water heater,Boiler,Radiator,Thermostat,Mini split' && await p.evaluate((y) => Math.abs(scrollY - y) < 2, y0))
  await jump(p, '.house')
  ok('no island over the house', await p.evaluate(() => !document.querySelector('.island').classList.contains('show')))
  await jump(p, '.services', 50); await p.waitForTimeout(400)
  ok('island shows from the third section', await p.evaluate(() => document.querySelector('.island').classList.contains('show')))
  await jump(p, null); await p.waitForTimeout(300); await jump(p, '#reviews'); await p.waitForTimeout(400)
  ok('island shows after a jump down the page', await p.evaluate(() => document.querySelector('.island').classList.contains('show')))
  const slide = () => p.evaluate(() => [...document.querySelectorAll('.related-pic img')].findIndex((i) => i.classList.contains('on')) + '' + [...document.querySelectorAll('.dots button')].findIndex((b) => b.ariaPressed === 'true'))
  await p.mouse.move(1400, 300); await jump(p, '.related', 100); await p.waitForTimeout(1500); ok('related photo starts on the crane', await slide() === '11'); await shot(p, 'slide-crane')
  await p.waitForTimeout(4500); ok('then changes by itself, with its circle', await slide() === '22'); await shot(p, 'slide-commercial')
  await p.hover('.related-pic'); await p.waitForTimeout(5000); ok('waits while the mouse is on it', await slide() === '22')
  await p.click('.dots button:nth-child(1)'); await p.mouse.move(1400, 300); await p.waitForTimeout(5500); ok('a circle chooses the photo and stops the change', await slide() === '00'); await shot(p, 'slide-snowmelt')
  await jump(p, '#estimate'); await p.waitForTimeout(400)
  ok('island hides over a form', await p.evaluate(() => !document.querySelector('.island').classList.contains('show')))
  await p.click('.estimate button[type=submit]'); ok('empty form asks for details', (await p.textContent('.estimate [data-note]')).includes('add your name'))
  await p.fill('.estimate [name=name]', 'Test'); await p.fill('.estimate [name=phone]', '555'); await p.click('.estimate button[type=submit]')
  ok('form says it is a preview', (await p.textContent('.estimate [data-note]')).includes('nothing was sent'))
  const look = (sel) => p.evaluate((q) => { const e = document.querySelector(q); return getComputedStyle(e, '::before').transform }, sel)
  const flat = (t) => t === 'none' || t === 'matrix(1, 0, 0, 1, 0, 0)'
  await jump(p, '#heating'); await p.mouse.move(5, 5); await p.waitForTimeout(400)
  ok('furnace row is green at rest', flat(await look('#heating li:nth-child(1) a')) && !flat(await look('#heating li:nth-child(3) a')))
  await p.hover('#heating li:nth-child(3) a'); await p.waitForTimeout(400); await shot(p, 'row-hover')
  ok('only the row under the mouse is green', !flat(await look('#heating li:nth-child(1) a')) && flat(await look('#heating li:nth-child(3) a')))
  await jump(p, '.grid', -120); await p.hover('.tile-3 a'); await p.waitForTimeout(400); await shot(p, 'tile-hover')
  ok('only the work photo under the mouse is slate', !flat(await look('.tile-2 .tile-name')) && flat(await look('.tile-3 .tile-name')))
  await jump(p, '.service-heating'); await p.waitForTimeout(700)
  const spot = await p.evaluate(() => scrollY); const still = () => p.evaluate((y) => Math.abs(scrollY - y) < 2, spot)
  const up = () => p.evaluate(() => document.querySelector('.ask').open)
  await p.click('.service-heating .rows li:nth-child(3) a'); await p.waitForTimeout(500); await shot(p, 'ask-desktop')
  ok('a service opens its form in place', await up() && await still() && await p.textContent('#ask-title') === 'Boilers, water and steam' && await p.inputValue('.ask [name=service]') === 'Boilers, water and steam')
  const green = () => p.evaluate(() => [...document.querySelectorAll('.rows a')].filter((a) => getComputedStyle(a, '::before').transform === 'none' || getComputedStyle(a, '::before').transform === 'matrix(1, 0, 0, 1, 0, 0)').map((a) => a.dataset.ask).join())
  ok('the chosen service stays green behind it', await green() === 'Boilers, water and steam')
  ok('and is ready to type in', await p.evaluate(() => document.activeElement.name === 'name'))
  await p.click('.ask [type=submit]'); ok('empty pop-up asks for details', (await p.textContent('.ask [data-note]')).includes('add your name'))
  await p.fill('.ask [name=name]', 'Test'); await p.fill('.ask [name=phone]', '555'); await p.click('.ask [type=submit]')
  ok('pop-up says it is a preview', (await p.textContent('.ask [data-note]')).includes('nothing was sent'))
  await p.keyboard.press('Escape'); await p.waitForTimeout(400)
  ok('Escape returns to the same service', !(await up()) && await still() && await p.evaluate(() => document.activeElement.dataset.ask === 'Boilers, water and steam'))
  await p.mouse.move(5, 300); await p.waitForTimeout(400); ok('and stays green after closing', await green() === 'Boilers, water and steam')
  await p.click('.service-heating .btn'); await p.waitForTimeout(400); const named = await p.textContent('#ask-title'); await p.mouse.click(20, 300); await p.waitForTimeout(400)
  ok('the button opens it too, a click outside closes it', named === 'Heating service' && !(await up()) && await still())
  await jump(p, '.repair'); await p.waitForTimeout(700); await p.click('.repair a[href="#estimate"]'); await p.waitForTimeout(80)
  ok('Book a repair goes straight to the form', await p.evaluate(() => { const r = document.querySelector('.estimate').getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight / 2 }))
  await p.click('.tile-4 a'); ok('the form already knows the service', (await p.inputValue('select[name=for]')) === 'Boiler')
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
  await p.waitForTimeout(1200); await jump(p, '.house'); await p.waitForTimeout(300); const at = await p.evaluate(() => scrollY); await p.tap('[data-choose="cooling"]'); await p.waitForTimeout(2500)
  ok('phone: Cooling stays in that section', await p.evaluate((y) => document.querySelector('.house').dataset.season === 'cooling' && Math.abs(scrollY - y) < 2, at))
  await jump(p, '.service-cooling .rows'); await p.waitForTimeout(700)
  const row = await p.evaluate(() => scrollY); await p.tap('.service-cooling .rows li:nth-child(1) a'); await p.waitForTimeout(500); await shot(p, 'ask-phone')
  ok('phone: a service opens its form at the bottom', await p.evaluate((y) => { const r = document.querySelector('.ask').getBoundingClientRect(); return document.querySelector('.ask').open && Math.abs(r.bottom - innerHeight) < 1 && r.width === innerWidth && Math.abs(scrollY - y) < 2 }, row))
  await p.tap('[data-ask-close]'); await p.waitForTimeout(400); ok('phone: it closes', await p.evaluate(() => !document.querySelector('.ask').open))
  await jump(p, '.scene'); await p.waitForTimeout(900); await shot(p, 'phone-summer')
  await jump(p, '.reviews'); await p.tap('[data-next="reviews"]'); await p.waitForTimeout(700)
  ok('phone review arrow moves', await p.evaluate(() => document.querySelector('[data-pos] i:nth-child(2)').className === 'on'))
  const bar = () => p.evaluate(() => { const r = document.querySelector('.call-bar').getBoundingClientRect(); return document.querySelector('.island').classList.contains('show') && Math.abs(r.bottom - innerHeight) < 1 && r.width === innerWidth && document.querySelector('.call-bar a').href === 'tel:+18478582381' })
  ok('phone: call bar sits at the bottom', await bar())
  ok('phone: the form asks to choose, with an arrow', await p.evaluate(() => document.querySelector('select[name=for] option').text === 'Choose one' && document.querySelector('.select svg').checkVisibility()))
  await jump(p, '.house'); await p.waitForTimeout(500); ok('phone: no bar over the house', !(await bar()))
  ok('phone: the whole house fits under its buttons', await p.evaluate(() => { const r = document.querySelector('.scene').getBoundingClientRect(); return r.top < 250 && r.bottom <= innerHeight }))
  const row2 = (q) => p.evaluate((s) => Math.round(document.querySelector(s).scrollLeft), q)
  await jump(p, '.grid', -100); await p.waitForTimeout(500); await shot(p, 'work-phone')
  await p.tap('[data-next="work"]'); await p.waitForTimeout(700); const one = await row2('.grid'); await p.tap('[data-next="work"]'); await p.waitForTimeout(700); const two = await row2('.grid')
  ok('phone: work photos move a screen at a time, to the end', one === 332 && two > one && await p.evaluate(() => document.querySelector('[data-next="work"]').disabled), `${one} ${two}`)
  await p.tap('[data-prev="work"]'); await p.waitForTimeout(700); await p.tap('[data-prev="work"]'); await p.waitForTimeout(700); ok('phone: and back to the start', await row2('.grid') === 0)
  await jump(p, '.service-heating .rows', -200); await p.waitForTimeout(500); await p.tap('.call-bar a:nth-child(2)'); await p.waitForTimeout(450); await shot(p, 'bar-to-form')
  ok('phone: Book a visit goes straight to the form, with the service tapped earlier', await p.evaluate(() => { const r = document.querySelector('.estimate').getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight / 2 && !document.querySelector('.island').classList.contains('show') && document.querySelector('select[name=for]').value === 'Central AC' }), JSON.stringify(await p.evaluate(() => [document.querySelector('.estimate').getBoundingClientRect().top, document.querySelector('.island').className, document.querySelector('select[name=for]').value])))
  const small = await p.evaluate(() => [...document.querySelectorAll('a,button,summary,input,select')].filter((e) => e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && !e.closest('.skip,.dots')).map((e) => [e.textContent.trim().slice(0, 30), e.getBoundingClientRect()]).filter(([, r]) => r.height < 43.5 || r.width < 43.5).map(([t, r]) => `${t} ${Math.round(r.width)}x${Math.round(r.height)}`))
  ok('phone: everything to tap is at least 44px', !small.length, small.join(' | '))
  await p.tap('.foot-col:nth-child(1) button'); await p.waitForTimeout(400)
  ok('footer group opens', (await p.$$('.foot-col.open')).length === 1)
  ok('no errors on the phone', !p.errs.length, p.errs.join())
  await p.context().close()
}

async function tablet() {
  const p = await open(768, 1024)
  await jump(p, '.house'); await p.click('[data-choose="cooling"]'); await p.waitForTimeout(1000); await shot(p, 'tablet-summer')
  ok('no errors on the tablet', !p.errs.length, p.errs.join())
  await p.context().close()
}

async function noScript() {
  const p = await open(1440, 900, { javaScriptEnabled: false })
  const n = await p.locator('h2:visible').count()
  ok('readable without JavaScript', n === 13, `${n} headings visible`)
  await p.context().close()
}

const caught = (name, job) => job.catch((e) => ok(name, false, e.message.split('\n').slice(0, 3).join(' ')))
await Promise.all([caught('desktop', desktop()), caught('phone', phone()), caught('tablet', tablet()), caught('no script', noScript())])
const sizes = [320, 360, 430, 600, 767, 768, 900, 1024, 1199, 1200, 1280, 1366, 1536, 1920, 2560]
for (let i = 0; i < sizes.length; i += 5) await Promise.all(sizes.slice(i, i + 5).map((w) => caught(`width ${w}`, width(w))))
await browser.close()
server.close()
console.log(bad ? `${bad} failed` : 'All passed')
