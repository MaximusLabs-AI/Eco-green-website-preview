import flakes from '../house/flakes.json'
import shapes from '../house/items.json'

const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)]
const motion = document.documentElement.classList.contains('motion')
const desktop = matchMedia('(min-width: 1200px)')
const phone = matchMedia('(max-width: 767.98px)')
const size = () => (desktop.matches ? 'desktop' : phone.matches ? 'phone' : 'tablet')

/* ---- things that play once when they come into view ---- */
if (motion) {
  let late = $$('[data-rise],[data-wipe],[data-once]').filter((el) => el.getBoundingClientRect().top > innerHeight)
  late.forEach((el) => el.classList.add('wait'))
  // anything reached or already passed is shown, however fast the visitor scrolls
  const reveal = () => { late = late.filter((el) => { const r = el.getBoundingClientRect(); const go = r.top < innerHeight * 0.88 && (r.left < innerWidth || r.bottom < 0); if (go) el.classList.remove('wait'); return !go }) }
  addEventListener('scroll', reveal, { passive: true, capture: true }); addEventListener('resize', reveal)
  const count = $('[data-count]')
  const [from, to] = count.dataset.count!.split(',').map(Number)
  const counting = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return
    counting.disconnect()
    const t0 = performance.now()
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / 800); const k = 1 - (1 - p) ** 4
      count.textContent = '$' + Math.round(from + (to - from) * k).toLocaleString('en-US')
      if (p < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }, { threshold: 0.6 })
  counting.observe(count)
}

/* ---- dropdown menu ---- */
{
  const card = $('[data-menu-card]'); const tops = $$<HTMLButtonElement>('[data-menu]'); const slant = $('[data-nav-slant]')
  let open = ''; let timer = 0
  const pick = (link: HTMLElement) => {
    const list = link.closest<HTMLElement>('.menu-list')!
    const links = $$('li a', list)
    links.forEach((a) => a.classList.toggle('on', a === link))
    list.style.setProperty('--i', String(links.indexOf(link)))
    const next = $(`[data-pic-for="${link.dataset.pic}"]`)
    if (next.classList.contains('on')) return
    $$('.menu-pics img').forEach((i) => { i.classList.toggle('was', i.classList.contains('on')); i.classList.toggle('on', i === next) })
  }
  const show = (id: string) => {
    clearTimeout(timer)
    if (id === open) return
    const top = tops.find((b) => b.dataset.menu === id)!
    slant.style.transition = open ? '' : 'opacity 150ms'
    slant.style.setProperty('--x', `${top.offsetLeft - 15}px`)
    slant.style.setProperty('--w', `${top.offsetWidth + 31}px`)
    open = id
    slant.classList.add('on'); card.classList.add('on')
    tops.forEach((b) => b.setAttribute('aria-expanded', String(b === top)))
    $$('[data-list]').forEach((l) => l.classList.toggle('on', l.dataset.list === id))
    pick($(`[data-list="${id}"] li a`))
  }
  const hide = (focusTop = false) => {
    clearTimeout(timer)
    if (!open) return
    if (focusTop) tops.find((b) => b.dataset.menu === open)!.focus()
    open = ''
    slant.classList.remove('on'); card.classList.remove('on')
    tops.forEach((b) => b.setAttribute('aria-expanded', 'false'))
  }
  const later = () => { clearTimeout(timer); timer = window.setTimeout(hide, 150) }
  tops.forEach((b, n) => {
    b.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && show(b.dataset.menu!))
    b.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && later())
    b.addEventListener('click', (e) => (open === b.dataset.menu && (e.detail === 0 || (e as PointerEvent).pointerType !== 'mouse') ? hide() : show(b.dataset.menu!)))
    b.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); show(b.dataset.menu!); $(`[data-list="${b.dataset.menu}"] li a`).focus() }
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); const t = tops[(n + 1) % tops.length]; t.focus(); if (open) show(t.dataset.menu!) }
    })
  })
  card.addEventListener('pointerenter', () => clearTimeout(timer))
  card.addEventListener('pointerleave', later)
  for (const list of $$('[data-list]')) {
    const links = $$('li a', list)
    links.forEach((a, n) => {
      a.addEventListener('pointerenter', () => pick(a)); a.addEventListener('focus', () => pick(a)); a.addEventListener('click', () => hide())
      a.addEventListener('keydown', (e) => {
        const to = { ArrowDown: n + 1, ArrowUp: n - 1 }[e.key as 'ArrowDown']
        if (to === undefined) return
        e.preventDefault()
        if (to < 0) tops.find((b) => b.dataset.menu === open)!.focus(); else links[to % links.length].focus()
      })
    })
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(card.contains(document.activeElement)) })
  document.addEventListener('pointerdown', (e) => { if (!(e.target as Element).closest('[data-header]')) hide() })
  $('[data-header]').addEventListener('focusout', (e) => { const to = e.relatedTarget as Node | null; if (to && !card.contains(to) && !tops.includes(to as HTMLButtonElement)) hide() })
}

/* ---- phone menu ---- */
{
  const menu = $<HTMLDialogElement>('[data-phone-menu]')
  const close = () => {
    if (!motion) return menu.close()
    menu.classList.add('closing')
    menu.addEventListener('animationend', () => { menu.classList.remove('closing'); menu.close() }, { once: true })
  }
  $('[data-phone-menu-open]').addEventListener('click', () => { menu.showModal(); document.body.style.overflow = 'hidden' })
  $('[data-phone-menu-close]').addEventListener('click', close)
  menu.addEventListener('cancel', (e) => { e.preventDefault(); close() })
  menu.addEventListener('close', () => { document.body.style.overflow = '' })
  menu.addEventListener('click', (e) => { if (e.target === menu) close(); else if ((e.target as Element).closest('a')) menu.close() })
  desktop.addEventListener('change', () => menu.open && menu.close())
  const groups = $$('.pm-group')
  groups.forEach((g) => $('button', g).addEventListener('click', () => {
    const was = g.classList.contains('open')
    groups.forEach((o) => { const on = o === g && !was; o.classList.toggle('open', on); $('button', o).setAttribute('aria-expanded', String(on)) })
  }))
  $$('[data-foot-group]').forEach((b) => b.addEventListener('click', () => b.setAttribute('aria-expanded', String(b.closest('.foot-col')!.classList.toggle('open')))))
}

/* ---- house: tap an item, change season, snow ---- */
{
  type Item = keyof typeof shapes.halo
  const house = $('[data-house]'); const rows = $$('[data-item-row]'); const list = $('[data-items]'); const below = $('[data-signs-phone]')
  const first: Record<string, Item> = { winter: 'furnace', summer: 'central' }
  // the lit item keeps clear of the button above it and the card below it
  const zooms: Record<Item, number> = { furnace: 2.85, ductwork: 1.21, heater: 2.9, boiler: 1.76, thermostat: 4.4, minisplit: 2.9, central: 3.5, rooftop: 3 }
  const phoneZooms: Record<Item, number> = { furnace: 1.85, ductwork: 0.9, heater: 1.9, boiler: 1.35, thermostat: 3, minisplit: 1.5, central: 2.2, rooftop: 1.9 }
  const cards = $$('[data-sign-card]')
  let zoom = false; let lit = 0
  const camera = (id: Item) => {
    const [x, y, w, h] = shapes.halo[id]
    const cx = x + w / 2; const cy = y + h / 2; const at = size()
    // the exact framing drawn in Paper for the four items that have a board
    const drawn: Partial<Record<Item, [number, number]>> = { furnace: [738, 730], boiler: [983, 679], central: [1143, 556], minisplit: [1011, 352] }
    const [wx, wy] = drawn[id] ?? [cx, cy]
    if (at === 'phone') { const z = phoneZooms[id]; return `translate(${195 - z * wx}px, ${200 - z * (id === 'furnace' ? 728 : wy)}px) scale(${z})` }
    if (at === 'tablet') { const z = zooms[id] * 0.6; return `translate(${550 - z * wx}px, ${264 - z * wy}px) scale(${z})` }
    const z = zooms[id]; return `translate(${988 - z * wx}px, ${364 - z * wy}px) scale(${z})`
  }
  const paint = () => {
    const id = house.dataset.item as Item
    const row = rows.find((r) => r.dataset.itemRow === id)!
    house.dataset.zoom = String(zoom)
    if (zoom) house.style.setProperty('--cam', camera(id)); else house.style.removeProperty('--cam')
    rows.forEach((r) => { r.classList.toggle('on', r === row); $('button', r).setAttribute('aria-expanded', String(r === row && zoom)) })
    $$('[data-outline]', house).forEach((p) => p.setAttribute('d', row.dataset.outlinePath!))
    if (zoom) $$('[data-spot-clip],[data-spot-line]', house).forEach((p) => p.setAttribute('d', row.dataset.spot!))
    cards.forEach((c) => c.classList.toggle('on', c.dataset.signCard === id))
    below.hidden = !zoom
    if (zoom) {
      const card = cards.find((c) => c.dataset.signCard === id)!
      below.replaceChildren(...$$('li', card).map((l) => { const p = document.createElement('p'); p.textContent = l.textContent; return p }))
      const box = document.createElement('div'); const go = $('.btn', card).cloneNode(true) as HTMLElement
      const back = document.createElement('button'); back.type = 'button'; back.className = 'btn btn-white'; back.textContent = 'Back to the whole home'; back.addEventListener('click', out)
      box.append(go, back); below.append(box)
    }
    lit = performance.now()
    if (!motion) restartSnow()
  }
  const slide = (row: HTMLElement) => { if (phone.matches) list.scrollTo({ left: row.offsetLeft - 20, behavior: motion ? 'smooth' : 'auto' }) }
  const into = (id: string) => { house.dataset.item = id; zoom = true; paint(); slide(rows.find((r) => r.dataset.itemRow === id)!)
    // the card sits at the bottom of the section: bring it into view on short screens
    if (!phone.matches) $('.cards').scrollIntoView({ block: 'nearest', behavior: motion ? 'smooth' : 'auto' })
  }
  function out() { if (zoom) { zoom = false; paint() } }
  rows.forEach((r) => {
    const id = r.dataset.itemRow!
    $('button', r).addEventListener('click', () => (zoom && house.dataset.item === id ? out() : into(id)))
  })
  $$('[data-hit]').forEach((h) => {
    h.addEventListener('click', () => into(h.dataset.hit!))
  })
  $('[data-zoom-out]').addEventListener('click', (e) => { const id = house.dataset.item; out(); if (!e.detail) $(`[data-item-row="${id}"] button`).focus({ preventScroll: true }) })
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') out() })
  // on phones the row starts with the season's first item, as in the design
  const order = () => {
    const at = rows.findIndex((r) => r.dataset.itemRow === first[house.dataset.season!])
    rows.forEach((r, n) => { r.style.order = phone.matches ? String((n - at + rows.length) % rows.length) : '' })
    list.scrollLeft = 0
  }
  $$('[data-season-button]').forEach((b) => b.addEventListener('click', () => {
    if (house.dataset.season === b.dataset.seasonButton) return
    house.dataset.season = b.dataset.seasonButton!
    $$('[data-season-button]').forEach((o) => o.setAttribute('aria-pressed', String(o === b)))
    if (!zoom) house.dataset.item = first[house.dataset.season]
    order(); paint()
  }))

  /* snow: drawn on three sheets, behind the house, in front of it and over the panel */
  const panel = {
    desktop: [[30, 40, 3], [470, 60, 3.4], [430, 130, 2], [500, 170, 2.6], [20, 210, 2.4], [400, 240, 3], [455, 300, 2.2], [36, 370, 2], [420, 390, 3.4], [470, 430, 2], [24, 520, 3.2], [400, 540, 2.2], [440, 600, 3], [380, 680, 2.4], [30, 700, 2.2], [415, 760, 2.8], [350, 820, 3.2], [22, 850, 2.6], [390, 870, 2]],
    tablet: [[16, 40, 3], [330, 60, 3], [318, 150, 2.2], [14, 230, 2.4], [310, 260, 2.8], [18, 420, 2], [290, 430, 3], [285, 560, 2.2], [16, 640, 3], [262, 690, 2.6]],
    phone: [[372, 40, 3], [330, 70, 2.2], [10, 120, 2.4], [360, 150, 2.6], [8, 230, 2]],
  }
  const phoneZoom = [[372, 40, 3], [330, 70, 2.2], [10, 120, 2.4], [360, 150, 2.6], [8, 230, 2], [376, 700, 2.6], [330, 760, 2.2], [350, 820, 3], [10, 800, 2.4], [300, 730, 2], [6, 900, 3], [378, 930, 2.2]]
  type Sheet = { kind: string; el: HTMLCanvasElement; ctx: CanvasRenderingContext2D; w: number; h: number; list: { x: number; y: number; r: number; o: number; v: number; s: number }[] }
  let sheets: Sheet[] = []; let running = false; let clock = 0; let last = 0; let visible = false
  function restartSnow() {
    const at = size(); const set = flakes[at]; const stage = $('[data-scene]')
    const W = house.clientWidth
    sheets = $$<HTMLCanvasElement>('[data-snow]').map((el) => {
      const kind = el.dataset.snow!; const over = kind === 'panel'
      const w = W; const h = over ? (motion && at === 'phone' ? 1100 : house.offsetHeight) : (at === 'phone' ? (zoom && !motion ? 380 : 560) : stage.clientHeight)
      const dpr = Math.min(2, devicePixelRatio || 1)
      el.width = w * dpr; el.height = h * dpr; el.style.width = `${w}px`; el.style.height = `${h}px`
      const ctx = el.getContext('2d')!; ctx.scale(dpr, dpr); ctx.fillStyle = '#fff'
      const near = zoom && !motion // with motion the same snow keeps falling through every zoom
      const raw = (over ? (at === 'phone' && (near || motion) ? phoneZoom : panel[at]) : kind === 'back' ? (near ? set.zoomBack : set.back) : near ? set.zoomFront : set.front) as number[][]
      const shift = Math.max(0, (W - set.w) / 2)
      const spread = over ? 1 : W / set.w
      return { kind, el, ctx, w, h, list: raw.map(([x, y, r, o], i) => ({ x: over ? x + (at === 'desktop' ? shift : 0) : x * spread, y, r, o: o ?? 0.7, v: h / (8 + ((i * 7) % 13) / 2), s: i })) }
    })
    draw(clock)
    if (motion && visible && house.dataset.season === 'winter') run()
  }
  // snow falls behind the item that is lit, never over it
  function hideOverItem(ctx: CanvasRenderingContext2D) {
    const shown = motion ? Math.min(1, Math.max(0, (performance.now() - lit - 350) / 350)) : 1
    if (!shown) return
    const id = house.dataset.item as Item; const [, tx, ty, z] = camera(id).match(/translate\(([-\d.]+)px, ([-\d.]+)px\) scale\(([\d.]+)\)/)!.map(Number)
    const at = size(); const side = at === 'desktop' ? (house.clientWidth - 1440) / 2 : at === 'phone' ? (house.clientWidth - 390) / 2 : (house.clientWidth - 768) * 0.7
    const path = new Path2D(rows.find((r) => r.dataset.itemRow === id)!.dataset.spot!)
    ctx.save(); ctx.globalAlpha = shown; ctx.globalCompositeOperation = 'destination-out'
    ctx.translate(tx + side, ty); ctx.scale(z, z); ctx.lineWidth = 3; ctx.fill(path); ctx.stroke(path); ctx.restore()
  }
  function draw(t: number) {
    for (const { kind, ctx, w, h, list: fl } of sheets) {
      ctx.clearRect(0, 0, w, h)
      for (const f of fl) {
        const y = t ? ((f.y + 6 + f.v * t) % (h + 12)) - 6 : f.y
        const x = f.x + Math.sin(t * 0.6 + f.s) * 6 - Math.sin(f.s) * 6
        ctx.globalAlpha = f.o; ctx.beginPath(); ctx.arc(x, y, f.r, 0, 7); ctx.fill()
      }
      if (zoom && kind === 'front') hideOverItem(ctx)
    }
  }
  function run() {
    if (running) return
    running = true
    const tick = (now: number) => {
      if (!visible || house.dataset.season !== 'winter' || document.hidden) { running = false; last = 0; return }
      if (last) clock += Math.min(0.1, (now - last) / 1000)
      last = now
      draw(clock)
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (motion && visible && house.dataset.season === 'winter') run() }).observe(house)
  document.addEventListener('visibilitychange', () => { if (motion && visible && house.dataset.season === 'winter') run() })
  let width = innerWidth
  addEventListener('resize', () => { if (innerWidth !== width) { width = innerWidth; order(); paint(); if (motion) restartSnow() } })
  order(); paint(); restartSnow()
}

/* ---- service panels on desktop ---- */
{
  const panels = $$('.panel')
  panels.forEach((p) => $('.panel-bar', p).addEventListener('click', (e) => {
    panels.forEach((o) => o.classList.toggle('open', o === p))
    if (!e.detail) $<HTMLAnchorElement>('.panel-body .btn', p).focus({ preventScroll: true })
  }))
}

/* ---- rows that move left and right ---- */
const ease = (p: number) => 1 - (1 - p) ** 4
for (const row of $$('[data-swipe]')) {
  const name = row.dataset.swipe!; const cards = [...row.children] as HTMLElement[]
  const prev = document.querySelector<HTMLButtonElement>(`[data-prev="${name}"]`); const next = document.querySelector<HTMLButtonElement>(`[data-next="${name}"]`)
  const bar = document.querySelector<HTMLElement>(`[data-swipe-bar="${name}"] i`); const pos = document.querySelector(`[data-pos="${name}"]`)
  let moving = 0
  const max = () => row.scrollWidth - row.clientWidth
  const starts = () => cards.map((c) => Math.min(max(), c.offsetLeft - cards[0].offsetLeft))
  const index = () => { const s = starts(); return s.reduce((b, x, i) => (Math.abs(x - row.scrollLeft) < Math.abs(s[b] - row.scrollLeft) ? i : b), 0) }
  const update = () => {
    if (prev && next) { prev.disabled = row.scrollLeft < 4; next.disabled = row.scrollLeft > max() - 4 }
    if (bar) bar.style.transform = `translateX(${(max() > 0 ? row.scrollLeft / max() : 0) * (bar.parentElement!.clientWidth - bar.offsetWidth)}px)`
    // on desktop a card that has slid away doesn't leave a sliver in the page margin
    if (name === 'reviews') cards.forEach((c) => { const left = c.offsetLeft + c.offsetWidth - row.offsetLeft - row.scrollLeft; c.classList.toggle('gone', desktop.matches && left < cards[0].offsetLeft - row.offsetLeft) })
    if (pos) { const n = index(); [...pos.children].forEach((c, i) => c.classList.toggle('on', i === n)) }
  }
  const go = (by: number) => {
    const s = starts(); const now = row.scrollLeft
    const to = by > 0 ? s.find((x) => x > now + 4) : [...s].reverse().find((x) => x < now - 4)
    if (to === undefined) return
    cancelAnimationFrame(moving)
    if (!motion) { row.scrollLeft = to; return }
    row.style.scrollSnapType = 'none'
    const t0 = performance.now()
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / 450); row.scrollLeft = now + (to - now) * ease(p)
      if (p < 1) moving = requestAnimationFrame(step); else row.style.scrollSnapType = ''
    }
    moving = requestAnimationFrame(step)
  }
  prev?.addEventListener('click', () => go(-1)); next?.addEventListener('click', () => go(1))
  row.addEventListener('keydown', (e) => { if (e.target === row && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); go(e.key === 'ArrowRight' ? 1 : -1) } })
  row.addEventListener('scroll', update, { passive: true }); addEventListener('resize', update); update()
}

/* ---- the 2:30 a.m. story: the marker follows the scroll ---- */
if (motion) {
  const story = $('[data-story]'); const rows = $$('.story-row', story); let at = 2; let queued = false
  const place = (n: number) => { story.style.setProperty('--my', `${rows[n].offsetTop}px`); story.style.setProperty('--mh', `${rows[n].offsetHeight}px`) }
  // on narrow phones the chosen row can grow by a line while its padding moves in
  story.addEventListener('transitionend', () => place(at))
  const mark = () => {
    queued = false
    const line = innerHeight * 0.55
    let n = rows.findIndex((r) => r.getBoundingClientRect().bottom > line)
    if (n < 0) n = rows.length - 1
    if (n === at && story.style.length) return
    at = n
    rows.forEach((r, i) => r.classList.toggle('on', i === n))
    place(n)
  }
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(mark) } }, { passive: true })
  addEventListener('resize', () => { story.removeAttribute('style'); mark() })
  mark()
}

/* ---- questions ---- */
{
  const tabs = $$<HTMLButtonElement>('[role="tab"]')
  const pick = (t: HTMLButtonElement) => tabs.forEach((o) => {
    const on = o === t
    o.setAttribute('aria-selected', String(on)); o.tabIndex = on ? 0 : -1
    document.getElementById(o.getAttribute('aria-controls')!)!.classList.toggle('on', on)
  })
  tabs.forEach((t, n) => {
    t.addEventListener('click', () => pick(t))
    t.addEventListener('keydown', (e) => {
      const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key as 'ArrowRight']
      if (!by) return
      e.preventDefault(); const to = tabs[(n + by + tabs.length) % tabs.length]; pick(to); to.focus()
    })
  })
}

/* ---- forms: this preview is not connected, and says so ---- */
for (const form of $$<HTMLFormElement>('[data-form]')) {
  form.addEventListener('submit', (e) => {
    e.preventDefault()
    const note = $('[data-note]', form); const empty = $$<HTMLInputElement>('input[required]', form).filter((i) => !i.value.trim())
    $$<HTMLInputElement>('input[required]', form).forEach((i) => i.setAttribute('aria-invalid', String(empty.includes(i))))
    note.hidden = false; note.classList.toggle('bad', empty.length > 0)
    note.textContent = empty.length ? 'Please add your name and phone number.' : 'This is a design preview, so nothing was sent. To book now, call (847) 858-2381.'
    empty[0]?.focus()
  })
}
document.addEventListener('click', (e) => {
  const help = (e.target as Element).closest<HTMLElement>('[data-help]')?.dataset.help
  if (!help) return
  const select = $<HTMLSelectElement>('select[name="help"]')
  const match = { 'Central AC': 'AC', 'Ductwork and vents': 'Something else' }[help] ?? help
  if ([...select.options].some((o) => o.text === match)) select.value = match
})
{
  const s = $<HTMLSelectElement>('[data-blank-on-phone]')
  if (phone.matches) s.selectedIndex = 0
}

/* ---- floating island ---- */
{
  const island = $('[data-island]'); const button = $('.island-button', island); const card = $('[data-island-card]')
  const covered = new Set<Element>(); let past = false; let shown = false
  const ring = () => { if (!motion) return; button.classList.remove('ring'); void button.offsetWidth; button.classList.add('ring') }
  const toggle = (on: boolean) => { card.hidden = !on; button.setAttribute('aria-expanded', String(on)) }
  const update = () => {
    const on = past && covered.size === 0
    if (on === shown) return
    shown = on
    island.classList.toggle('show', on); island.classList.toggle('hide', !on)
    if (on) setTimeout(ring, 300); else toggle(false)
  }
  island.classList.add('hide')
  // from the third section on, never over the house
  new IntersectionObserver(([e]) => { past = e.isIntersecting || e.boundingClientRect.top < 0; update() }, { rootMargin: '0px 0px -50% 0px' }).observe($('.services'))
  const zones = new IntersectionObserver((list) => { for (const e of list) e.isIntersecting ? covered.add(e.target) : covered.delete(e.target); update() })
  $$('[data-form-zone]').forEach((z) => zones.observe(z))
  button.addEventListener('click', () => toggle(card.hidden))
  button.addEventListener('pointerenter', ring)
  button.addEventListener('animationend', () => button.classList.remove('ring'))
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !card.hidden) { toggle(false); button.focus() } })
  document.addEventListener('pointerdown', (e) => { if (!island.contains(e.target as Node)) toggle(false) })
}
