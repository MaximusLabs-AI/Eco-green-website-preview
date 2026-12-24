// Compares the built homepage with the Paper design, both ways, and gives a score out of 10.
//   npm run build && npm run audit
// Paper side: audit/paper/*.jsx (the design's own code) and *.png (Paper's own exports).
// Checks: every word (text, place, font, size, weight, line height, colour), every picture, every section height,
// and every 12px square of the page. 10/10 is only given when nothing at all is left over in either direction.
import { chromium } from 'playwright-core'
import { createServer } from 'node:http'
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync } from 'node:fs'
import { join, dirname, extname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PNG } from 'pngjs'
import { toHtml } from './jsx2html.mjs'

const HERE = dirname(fileURLToPath(import.meta.url)); const DIST = join(HERE, '..', 'dist'); const OUT = join(HERE, 'out'); mkdirSync(OUT, { recursive: true })
const BASE = '/Eco-green-website-preview/'
const LIVE = process.argv.find((a) => a.startsWith('http'))
const pictures = JSON.parse(readFileSync(join(HERE, 'paper/pictures.json'), 'utf8'))
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' }
const FONTS = `@font-face{font-family:"Josefin Sans";src:url(${BASE}fonts/josefin-sans.woff2);font-weight:100 700}@font-face{font-family:"Open Sans";src:url(${BASE}fonts/open-sans.woff2);font-weight:300 800}`
const TOKENS = ':root{--color-ink:#1A2228;--color-muted:#56616A;--color-white:#fff;--color-soft:#F3F6F8;--color-line:#D8DFE4;--color-slate:#2B363E;--color-on-slate:#C9D3DA;--color-mint:#11F795;--color-green:#067A4A;--color-field:#8B979F}'
const paperPage = (name) => `<!doctype html><meta charset=utf-8><style>${FONTS}${TOKENS}*{margin:0;padding:0}body{margin:0}${name.startsWith('house-') && !name.includes('phone') ? 'body>div{height:900px}' : ''}</style>` + toHtml(readFileSync(join(HERE, 'paper', name + '.jsx'), 'utf8')).replace(/url\(paper:(\w+)\.\w+\)/g, (_, id) => pictures[id] ? `url(${BASE}img/${pictures[id]}.${pictures[id].startsWith('nav-') ? 'svg' : 'webp'})` : `url(/house/${id}.png)`)
  // Paper's export draws the five stars 1.035em apart; browsers pick another star font, so the reference uses the export's width
  .replace(/<(p|span)([^>]*?font-size:(\d+)px[^>]*)>★★★★★/g, (_, t, a, z) => `<${t}${a.replace('style="', `style="width:${z * 5.175}px;height:1em;`)}>`)

const server = createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0])
  if (url.startsWith('/paper/')) { res.setHeader('content-type', 'text/html'); return res.end(paperPage(url.slice(7))) }
  if (url.startsWith('/house/')) { res.setHeader('content-type', 'image/png'); return res.end(readFileSync(join(HERE, 'paper/img', url.slice(7)))) }
  let f = join(DIST, url.replace(BASE, '/')); if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html')
  if (!url.startsWith(BASE) || !existsSync(f)) { res.statusCode = 404; return res.end() }
  res.setHeader('content-type', TYPES[extname(f)] ?? 'application/octet-stream'); res.end(readFileSync(f))
})
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const ORIGIN = `http://127.0.0.1:${server.address().port}`; const SITE = LIVE ?? ORIGIN + BASE

/* runs in the page: what a visitor can see inside `root` */
const measure = ([rootSel, skip]) => {
  const root = document.querySelector(rootSel); const o = root.getBoundingClientRect(); const vw = innerWidth
  const clipOf = (el) => {
    let c = [0, -1e9, vw, 1e9]
    for (let p = el; p && p !== document.documentElement; p = p.parentElement) {
      const s = getComputedStyle(p); if (s.overflowX === 'visible' && s.overflowY === 'visible') continue
      if (p === document.body) continue
      const r = p.getBoundingClientRect(); c = [Math.max(c[0], r.left), Math.max(c[1], r.top), Math.min(c[2], r.right), Math.min(c[3], r.bottom)]
    }
    return c
  }
  const seen = (el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true })
  const inside = (r, c) => r.right - 2 > c[0] && r.left + 2 < c[2] && r.bottom - 6 > c[1] && r.top + 6 < c[3]
  const words = []; const pics = []; let beyond = 0; let last = null
  const add = (el, t, r, c) => {
    if (!inside(r, c)) { beyond++; return }
    const s = getComputedStyle(el)
    words.push({ t, x: r.left - o.left, y: r.top - o.top, end: r.right - o.left, size: s.fontSize, weight: s.fontWeight, line: s.lineHeight, font: s.fontFamily.split(',')[0].replace(/"/g, ''), color: s.color })
  }
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n
  while ((n = walk.nextNode())) {
    const el = n.parentElement
    if (!n.data.trim() || el.closest('select,script,style,title,desc') || (skip && el.closest(skip)) || !seen(el)) continue
    const c = clipOf(el); const re = /\S+/g; let m
    while ((m = re.exec(n.data))) { const g = document.createRange(); g.setStart(n, m.index); g.setEnd(n, m.index + m[0].length); const r = g.getClientRects()[0]; const w = words.at(-1)
      // a word split over two pieces of text ("running." + "”") is still one word
      if (last && m.index === 0 && w && Math.abs(w.end - (r.left - o.left)) < 0.1 && Math.abs(w.y - (r.top - o.top)) < 1 && inside(r, c)) { w.t += m[0]; w.end = r.right - o.left } else add(el, m[0], r, c)
      last = m.index + m[0].length === n.data.length }
  }
  for (const s of root.querySelectorAll('select')) {
    if (!seen(s) || (skip && s.closest(skip)) || !s.selectedOptions[0]?.text) continue
    const cs = getComputedStyle(s); const r = s.getBoundingClientRect(); const h = parseFloat(cs.fontSize) * 1.362
    const x = document.createElement('canvas').getContext('2d'); x.font = `${cs.fontWeight} ${cs.fontSize} "Open Sans"`
    let at = r.left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft)
    for (const w of s.selectedOptions[0].text.split(' ')) { add(s, w, new DOMRect(at, r.top + r.height / 2 - h / 2, x.measureText(w).width, h), clipOf(s)); at += x.measureText(w + ' ').width }
  }
  for (const i of root.querySelectorAll('*')) {
    const src = i.tagName === 'IMG' ? (i.currentSrc || i.src) : ''; const bg = getComputedStyle(i).backgroundImage
    const url = bg.startsWith('url') ? bg : src
    if (!url || i.closest('.scene') || !seen(i) || (skip && i.closest(skip))) continue
    const name = url.match(/([\w-]+)\.\w+["')]*$/)?.[1]; if (url.includes('/house/')) continue
    const r = i.getBoundingClientRect(); const c = clipOf(i); if (!inside(r, c)) { beyond++; continue }
    const L = Math.max(r.left, c[0]); const T = Math.max(r.top, c[1])
    pics.push({ name, x: L - o.left, y: T - o.top, w: Math.min(r.right, c[2]) - L, h: Math.min(r.bottom, c[3]) - T })
  }
  return { words, pics, beyond, h: o.height, w: o.width }
}

const TOL = 0.75 // px
function compare(board, paper, build, log) {
  let checks = 0
  const near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
  const used = new Set()
  for (const w of paper.words) {
    checks++
    let best = -1
    build.words.forEach((b, i) => { if (!used.has(i) && b.t === w.t && (best < 0 || near(w, b) < near(w, build.words[best]))) best = i })
    const b = build.words[best]
    if (!b || near(w, b) > 60) { log(board, 'In Paper, not in the build', `"${w.t}" at ${Math.round(w.x)}, ${Math.round(w.y)}`); continue }
    used.add(best)
    const off = []
    if (process.env.WHY && (Math.abs(w.x - b.x) > 0.3 || Math.abs(w.y - b.y) > 0.3)) console.log('  near', board, w.t, (b.x - w.x).toFixed(2), (b.y - w.y).toFixed(2))
    if (Math.abs(w.x - b.x) > TOL || Math.abs(w.y - b.y) > TOL || Math.abs(w.end - b.end) > TOL) off.push(`moved by ${(b.x - w.x).toFixed(1)}, ${(b.y - w.y).toFixed(1)}, ends ${(b.end - w.end).toFixed(1)} off`)
    for (const k of ['font', 'size', 'weight', 'line', 'color']) if (w[k] !== b[k]) off.push(`${k} ${b[k]}, Paper has ${w[k]}`)
    if (off.length) log(board, 'Different', `"${w.t}" at ${Math.round(w.x)}, ${Math.round(w.y)}: ${off.join('; ')}`)
  }
  build.words.forEach((b, i) => { if (!used.has(i)) { checks++; log(board, 'In the build, not in Paper', `"${b.t}" at ${Math.round(b.x)}, ${Math.round(b.y)}`) } })
  const usedPics = new Set()
  for (const p of paper.pics) {
    checks++
    const i = build.pics.findIndex((b, n) => !usedPics.has(n) && b.name === p.name && near(p, b) < 60); const b = build.pics[i]
    if (!b) { log(board, 'In Paper, not in the build', `picture ${p.name} at ${Math.round(p.x)}, ${Math.round(p.y)}`); continue }
    usedPics.add(i)
    if (['x', 'y', 'w', 'h'].some((k) => Math.abs(p[k] - b[k]) > TOL)) log(board, 'Different', `picture ${p.name}: ${['x', 'y', 'w', 'h'].map((k) => b[k].toFixed(1))}, Paper has ${['x', 'y', 'w', 'h'].map((k) => p[k].toFixed(1))}`)
  }
  build.pics.forEach((b, i) => { if (!usedPics.has(i)) { checks++; log(board, 'In the build, not in Paper', `picture ${b.name} at ${Math.round(b.x)}, ${Math.round(b.y)}`) } })
  return checks
}

// Paper's exporter softens photos and rounds hairlines a little differently from a browser (its own 390 board exports 3px
// shorter than its own code measures). So each section is lined up first (3px at most), every 12px square may sit 1px off (2px sideways, letters),
// and colours are averaged over 3px cells. Exact places are the job of the word, picture and section checks above.
const B = 12; const LIMIT = 17 // of 255; letter smoothing alone reaches 16 on words that sit in exactly the same place
// Phone sections start on fractions of a pixel, which Paper and Chrome round differently, so half-pixel steps inside that same 1px are tried last.
const NEAR = [-2, -1, 0, 1, 2].flatMap((u) => [-1, 0, 1].map((v) => [u, v])).sort((a, b) => Math.hypot(...a) - Math.hypot(...b)).concat([[0, 0.5], [0, -0.5]])
// A square counts as the same when it matches Paper's export, or Paper's own code drawn by the same browser as the build
// (own: a picture of audit/paper/*.jsx), which rules out differences that come only from Paper's exporter.
function pixels(board, a, b, areas, masks, sectionAt, log, own) {
  // a is Paper, b the build: {png, dx, dy} offsets into each picture; areas: [x, y, w, h] on the board
  const px = (A, x, y, c) => A.png.data[((y + A.dy) * A.png.width + x + A.dx) * 4 + c] ?? 0
  const diff = (x, y, sx, sy, step = 1, A = a) => {
    let s = 0; let n = 0
    for (let j = 0; j < B; j += 3) for (let i = 0; i < B; i += 3) for (let c = 0; c < 3; c++) {
      let d = 0
      for (let v = 0; v < 3; v += step) for (let u = 0; u < 3; u += step) d += (px(A, x + i + u + sx, y + j + v + Math.floor(sy), c) + px(A, x + i + u + sx, y + j + v + Math.ceil(sy), c)) / 2 - (b.png.data[((y + j + v + b.dy) * b.png.width + x + i + u + b.dx) * 4 + c] ?? 0)
      s += Math.abs(d) / (step === 1 ? 9 : 4); n++
    }
    return s / n
  }
  let checks = 0; const bad = []
  for (const [ax, ay, aw, ah] of areas) {
    let line = 0
    if (sectionAt) {
      let best = 1e9
      for (const t of [0, -1, 1, -2, 2, -3, 3]) { let s = 0; for (let y = ay + 12; y + B < ay + ah - 12; y += 24) for (let x = ax; x + B <= ax + aw; x += 24) s += diff(x, y, 0, t); if (s < best * 0.98) { best = s; line = t } }
    }
    for (let y = ay; y + B <= ay + ah; y += B) for (let x = ax; x + B <= ax + aw; x += B) {
      if (masks.some(([mx, my, mw, mh]) => x + B > mx && x < mx + mw && y + B > my && y < my + mh)) continue
      checks++
      let ok = false
      for (const [u, v] of NEAR) if (diff(x, y, u, v + line) <= LIMIT) { ok = true; break }
      if (!ok && own) for (const [u, v] of NEAR) if (diff(x, y, u, v, 1, { png: own, dx: 0, dy: 0 }) <= LIMIT) { ok = true; break }
      if (!ok) bad.push([x, y])
    }
  }
  if (process.env.WHY) for (const [x, y] of bad) console.log(board, x, y, Math.min(...NEAR.map(([u, v]) => diff(x, y, u, v))).toFixed(1), own ? Math.min(...NEAR.map(([u, v]) => diff(x, y, u, v, 1, { png: own, dx: 0, dy: 0 }))).toFixed(1) : '')
  const left = new Set(bad.map(String))
  while (left.size) {
    const stack = [[...left][0]]; left.delete(stack[0]); let r = [1e9, 1e9, 0, 0]; let n = 0
    while (stack.length) {
      const [x, y] = stack.pop().split(',').map(Number); n++; r = [Math.min(r[0], x), Math.min(r[1], y), Math.max(r[2], x + B), Math.max(r[3], y + B)]
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const k = `${x + i * B},${y + j * B}`; if (left.delete(k)) stack.push(k) }
    }
    log(board, 'Looks different', `${n} squares in ${sectionAt?.(r[1]) ?? 'the board'}, from ${r[0]}, ${r[1]} to ${r[2]}, ${r[3]}`, n)
  }
  return checks
}
const png = (name) => PNG.sync.read(readFileSync(join(HERE, 'paper', name + '.png')))

const SECTIONS = { topbar: 'contact bar', header: 'header', hero: 'hero', facts: 'highlights', book: 'booking form', house: 'house', services: 'services', electrical: 'electrical', work: 'work photos', story: '24/7 story', reviews: 'reviews', pricing: 'prices', areas: 'areas', faq: 'questions', related: 'related services', footer: 'footer' }
const issues = []; const totals = {}; const notes = []
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe' })
const open = async (w, h, url) => { const c = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' }); const p = await c.newPage(); p.on('pageerror', (e) => issues.push(['Page', 'Script error', e.message, 1])); await p.goto(url, { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready); return p }
const loadAll = (p) => p.evaluate(async () => { document.querySelectorAll('img').forEach((i) => { i.loading = 'eager' }); await Promise.all([...document.images].filter((i) => i.checkVisibility()).map((i) => i.decode().catch(() => {}))) })
const paperData = async (w, name) => { const p = await open(w, 900, `${ORIGIN}/paper/${name}`); const d = await p.evaluate(measure, ['body > div', '[layer-name^="Floating island"]']); return [d, p] }
const run = (name, list) => { totals[name] = totals[name] ?? { checks: 0, bad: 0 }; return { log: (b, kind, text, n = 1) => { totals[name].bad += n; issues.push([b, kind, text, n]) }, add: (n) => { totals[name].checks += n } } }
const save = (name, buf) => { writeFileSync(join(OUT, name + '.png'), buf); return PNG.sync.read(buf) }

async function home(w, vh) {
  const name = `Homepage ${w}`; const t = run(name)
  const [[paper, pp], p] = await Promise.all([paperData(w, `home-${w}`), open(w, vh, SITE)])
  await loadAll(p)
  const build = await p.evaluate(measure, ['body', '.island,.skip,dialog,.scene'])
  const secs = await p.evaluate((k) => k.map((c) => { const r = document.querySelector('.' + c).getBoundingClientRect(); return [r.top + scrollY, r.height] }), Object.keys(SECTIONS))
  const psecs = await pp.evaluate(() => [...document.querySelector('body > div').children].filter((c) => !/^Floating/.test(c.getAttribute('layer-name') ?? '')).map((c) => { const r = c.getBoundingClientRect(); return [r.top, r.height] }))
  Object.values(SECTIONS).forEach((s, i) => { t.add(1); if (!psecs[i] || Math.abs(psecs[i][1] - secs[i][1]) > 0.6) t.log(name, 'Different', `${s} is ${secs[i][1].toFixed(1)} high, Paper has ${psecs[i]?.[1].toFixed(1)}`) })
  if (psecs.length !== secs.length) t.log(name, 'Different', `${secs.length} sections, Paper has ${psecs.length}`)
  t.add(compare(name, paper, build, t.log))
  const shot = save(`home-${w}`, await p.screenshot({ fullPage: true })); const ref = png(`home-${w}`)
  const isl = await pp.evaluate(() => { const r = document.querySelector('[layer-name^="Floating island"]').getBoundingClientRect(); return [r.left, r.top, r.width, r.height] })
  const at = (y) => Object.values(SECTIONS)[secs.findLastIndex((s) => s[0] <= y + 6)]
  t.add(pixels(name, { png: ref, dx: 0, dy: 0 }, { png: shot, dx: 0, dy: 0 }, secs.map(([top, h]) => [0, Math.round(top), w, Math.round(h)]), [[isl[0] - 36, isl[1] - 24, isl[2] + 72, isl[3] + 72]], at, t.log, PNG.sync.read(await pp.screenshot({ fullPage: true }))))
  notes.push(`${name}: ${build.beyond} words or pictures sit past the edge of the swipe rows, closed answers or menus; Paper draws ${paper.beyond}.`)
  // the island: same words, size and distance from the right edge
  const it = run(`Island ${w}`)
  const pi = await pp.evaluate(measure, ['[layer-name^="Floating island"]', null])
  await p.evaluate(() => { document.querySelector('.services').scrollIntoView(); scrollBy(0, 100) }); await p.waitForTimeout(250)
  const bi = await p.evaluate(measure, ['.island-button', null]); it.add(compare(`Island ${w}`, pi, bi, it.log))
  const right = await p.evaluate(() => innerWidth - document.querySelector('.island-button').getBoundingClientRect().right)
  it.add(3); if (Math.abs(pi.w - bi.w) > TOL || Math.abs(pi.h - bi.h) > TOL) it.log(`Island ${w}`, 'Different', `size ${bi.w.toFixed(1)} by ${bi.h}, Paper has ${pi.w.toFixed(1)} by ${pi.h}`)
  if (Math.abs(right - (w - isl[0] - isl[2])) > TOL) it.log(`Island ${w}`, 'Different', `${right.toFixed(1)} from the right edge, Paper has ${(w - isl[0] - isl[2]).toFixed(1)}`)
  if (w === 1440) {
    await p.click('.island-button'); const [io] = await paperData(w, 'island-open'); const bo = await p.evaluate(measure, ['.island-card', null])
    it.add(1 + compare('Island open', io, bo, it.log)); if (Math.abs(io.h - bo.h) > TOL || Math.abs(io.w - bo.w) > TOL) it.log('Island open', 'Different', `size ${bo.w} by ${bo.h}, Paper has ${io.w} by ${io.h}`)
  }
  await p.context().close(); await pp.context().close()
}

async function menu(id) {
  const name = `${id === 'heating' ? 'Heating' : 'Cooling'} menu`; const t = run(name)
  const [[paper, pp], p] = await Promise.all([paperData(1440, `menu-${id}`), open(1440, 900, SITE)])
  await loadAll(p); await p.hover(`[data-menu="${id}"]`); if (id === 'cooling') await p.hover(`[data-list="cooling"] li:nth-child(3) a`)
  await p.waitForTimeout(150); await loadAll(p)
  const build = await p.evaluate(measure, ['body', '.island,.skip,dialog,.scene,.menu-pics img:not(.on)'])
  for (const k of ['words', 'pics']) { build[k] = build[k].filter((i) => i.y < 600); paper[k] = paper[k].filter((i) => i.y < 600) }
  for (const i of build.pics) i.h = Math.min(i.h, 620 - i.y) // the board ends at 620
  t.add(compare(name, paper, build, t.log))
  const shot = save(`menu-${id}`, await p.screenshot())
  t.add(pixels(name, { png: png(`menu-${id}`), dx: 0, dy: 0 }, { png: shot, dx: 0, dy: 0 }, [[0, 0, 1440, 620]], [], null, t.log, PNG.sync.read(await pp.screenshot())))
  await p.context().close(); await pp.context().close()
}
async function phoneMenu() {
  const name = 'Phone menu'; const t = run(name)
  const [[paper, pp], p] = await Promise.all([paperData(390, 'phone-menu'), open(390, 844, SITE)])
  await p.click('[data-phone-menu-open]'); await p.waitForTimeout(100)
  const build = await p.evaluate(measure, ['dialog', null]); t.add(compare(name, paper, build, t.log))
  t.add(pixels(name, { png: png('phone-menu'), dx: 0, dy: 0 }, { png: save('phone-menu', await p.screenshot()), dx: 0, dy: 0 }, [[0, 0, 390, 844]], [], null, t.log, PNG.sync.read(await pp.screenshot())))
  await p.context().close(); await pp.context().close()
}
async function house(file, w, season, item, words) {
  const name = `House ${w === 390 ? 'on a phone ' : ''}${file.replace('house-', '').replace('phone-', '').replace('-', ' ')}`; const t = run(name)
  const p = await open(w, 1200, SITE)
  if (season === 'summer') await p.click('[data-season-button="summer"]')
  if (item) await p.click(`[data-item-row="${item}"] button`)
  await p.waitForTimeout(200)
  await p.evaluate(() => { document.activeElement.blur(); const y = document.querySelector('.house').offsetTop; scrollTo(0, y); const s = document.createElement('style'); s.textContent = '.island{display:none!important}'; document.head.append(s) }); await p.mouse.move(2, 2)
  const build = await p.evaluate(measure, ['.house', '.skip,.scene'])
  let own
  const drawn = { 'house-summer': 'summer-home' }[file]
  if (drawn) own = PNG.sync.read(readFileSync(join(HERE, 'paper/img', drawn + '.png'))) // the house picture placed on that board
  if (words) { const [paper, pp] = await paperData(w, file); t.add(compare(name, paper, build, t.log) + 1); if (Math.abs(paper.h - build.h) > 0.6) t.log(name, 'Different', `${build.h} high, Paper has ${paper.h}`); own = PNG.sync.read(await pp.screenshot({ fullPage: true })); await pp.context().close() }
  const box = await p.evaluate(() => { const r = document.querySelector('.house').getBoundingClientRect(); return r.top })
  const shot = save(file, await p.screenshot()); const ref = png(file)
  t.add(pixels(name, { png: ref, dx: 0, dy: 0 }, { png: shot, dx: 0, dy: Math.round(box) }, [[0, 0, w, Math.min(ref.height, 1190)]], [], null, t.log, own))
  await p.context().close()
}
async function reviewStates() {
  const ref = png('reviews-2-and-3'); const p = await open(1440, 1200, SITE); await loadAll(p)
  await p.addStyleTag({ content: '.island{display:none!important}' })
  for (const [n, dy] of [[2, 0], [3, ref.height - 1065]]) {
    const name = `Review ${n}`; const t = run(name)
    await p.click('[data-next="reviews"]'); await p.waitForTimeout(150)
    const top = await p.evaluate(() => { document.activeElement.blur(); const e = document.querySelector('.reviews'); scrollTo(0, e.offsetTop); return Math.round(e.getBoundingClientRect().top) }); await p.mouse.move(2, 2)
    t.add(pixels(name, { png: ref, dx: 0, dy }, { png: save(`review-${n}`, await p.screenshot()), dx: 0, dy: top }, [[0, 0, 1440, 1060]], [], null, t.log))
  }
  await p.context().close()
}

async function servicesOpen() {
  const [[, pp], p] = await Promise.all([paperData(1440, 'services-open'), open(1440, 1200, SITE)]); await loadAll(p); await loadAll(pp)
  await p.addStyleTag({ content: '.island{display:none!important}' }); const own = PNG.sync.read(await pp.screenshot({ fullPage: true })); const ref = png('services-open')
  for (const [n, id] of [[2, 'Replace'], [3, 'Maintain']]) {
    const name = `Services, ${id} open`; const t = run(name)
    await p.click(`.panel:nth-child(${n}) .panel-bar`); await p.waitForTimeout(150)
    const top = await p.evaluate(() => { document.activeElement.blur(); const e = document.querySelector('.services'); scrollTo(0, e.offsetTop); return Math.round(e.getBoundingClientRect().top) }); await p.mouse.move(2, 2)
    const [paper, build] = [await pp.evaluate(measure, [`body > div > div:nth-child(${n - 1})`, null]), await p.evaluate(measure, ['.services', null])]
    t.add(1 + compare(name, paper, build, t.log)); if (Math.abs(paper.h - build.h) > 0.6) t.log(name, 'Different', `${build.h} high, Paper has ${paper.h}`)
    const crop = new PNG({ width: 1440, height: 988 }); PNG.bitblt(own, crop, 0, (n - 2) * 988, 1440, 988, 0, 0)
    t.add(pixels(name, { png: ref, dx: 0, dy: (n - 2) * 988 }, { png: save(`services-${n}`, await p.screenshot()), dx: 0, dy: top }, [[0, 0, 1440, 984]], [], null, t.log, crop))
  }
  await p.context().close(); await pp.context().close()
}

const t0 = Date.now()
await Promise.all([home(1440, 900), home(768, 1024), home(390, 844)])
await Promise.all([menu('heating'), menu('cooling'), phoneMenu(), reviewStates(), servicesOpen()])
await Promise.all([house('house-furnace', 1440, 'winter', 'furnace', true), house('house-boiler', 1440, 'winter', 'boiler', true), house('house-summer', 1440, 'summer', null), house('house-central', 1440, 'summer', 'central', true), house('house-mini-split', 1440, 'summer', 'minisplit', true), house('house-phone-furnace', 390, 'winter', 'furnace', true), house('house-phone-central', 390, 'summer', 'central', true)])
await browser.close(); server.close()

const all = Object.values(totals).reduce((a, t) => ({ checks: a.checks + t.checks, bad: a.bad + t.bad }), { checks: 0, bad: 0 })
const mark = (t) => (t.bad === 0 ? '10' : Math.min(9.9, Math.floor(100 * (1 - t.bad / Math.max(t.checks, 1))) / 10).toFixed(1))
const score = issues.length ? Math.min(9.9, Number(mark(all))) : 10
const md = [`# Paper versus build`, ``, `**Score: ${score}/10** · ${all.checks} checks, ${issues.length} left to fix · ${LIVE ? 'live site' : 'local build'}`, ``, `| Board | Checks | Left | Score |`, `| --- | --- | --- | --- |`, ...Object.entries(totals).map(([n, t]) => `| ${n} | ${t.checks} | ${t.bad} | ${mark(t)} |`), ``, `## Left to fix`, ``, ...(issues.length ? issues.map(([b, k, t]) => `- ${b} · ${k}: ${t}`) : ['Nothing.']), ``, `## Not compared one to one`, ``, ...notes.map((n) => `- ${n}`), ``]
writeFileSync(join(HERE, 'report.md'), md.join('\n'))
console.log(`Score ${score}/10, ${all.checks} checks, ${issues.length} issues, ${Math.round((Date.now() - t0) / 1000)}s`)
for (const [n, t] of Object.entries(totals)) console.log(`  ${n}: ${mark(t)} (${t.bad} of ${t.checks})`)
