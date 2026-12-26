import flakes from '../house/flakes.json'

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

/* ---- house: heating or cooling, and the snow ---- */
{
  const house = $('[data-house]'); const choices = $$<HTMLAnchorElement>('[data-choose]'); const ask = $('[data-house-ask]')
  // a choice only changes the scene; without JavaScript the links go to the services
  choices.forEach((c) => {
    c.setAttribute('role', 'button'); c.setAttribute('aria-pressed', String(c.dataset.choose === house.dataset.season)); c.removeAttribute('aria-current')
    const choose = (e: Event) => {
      e.preventDefault()
      const season = c.dataset.choose!
      house.dataset.season = season
      ask.textContent = season === 'heating' ? 'No heat now?' : 'No cooling now?'
      choices.forEach((o) => o.setAttribute('aria-pressed', String(o === c)))
      if (motion && season === 'cooling') run()
    }
    c.addEventListener('click', choose)
    c.addEventListener('keydown', (e) => { if (e.key === ' ') choose(e) })
  })

  /* snow: drawn on three sheets, behind the house, in front of it and over the panel */
  const panel = {
    desktop: [[30, 40, 3], [470, 60, 3.4], [430, 130, 2], [500, 170, 2.6], [20, 210, 2.4], [400, 240, 3], [455, 300, 2.2], [36, 370, 2], [420, 390, 3.4], [470, 430, 2], [24, 520, 3.2], [400, 540, 2.2], [440, 600, 3], [380, 680, 2.4], [30, 700, 2.2], [415, 760, 2.8], [350, 820, 3.2], [22, 850, 2.6], [390, 870, 2]],
    tablet: [[16, 40, 3], [330, 60, 3], [318, 150, 2.2], [14, 230, 2.4], [310, 260, 2.8], [18, 420, 2], [290, 430, 3], [285, 560, 2.2], [16, 640, 3], [262, 690, 2.6]],
    phone: [[372, 40, 3], [330, 70, 2.2], [10, 120, 2.4], [360, 150, 2.6], [8, 230, 2], [300, 30, 2]],
  }
  type Sheet = { ctx: CanvasRenderingContext2D; w: number; h: number; list: { x: number; y: number; r: number; o: number; v: number; s: number }[] }
  let sheets: Sheet[] = []; let running = false; let clock = 0; let last = 0; let visible = false
  function makeSnow() {
    const at = size(); const set = flakes[at]; const w = house.clientWidth
    sheets = $$<HTMLCanvasElement>('[data-snow]').map((el) => {
      const kind = el.dataset.snow!; const over = kind === 'panel'
      // on phones the panel snow stops where the picture's own snow begins
      const h = over ? (at === 'phone' ? $('[data-scene]').offsetTop : house.offsetHeight) : $('[data-scene]').clientHeight
      const dpr = Math.min(2, devicePixelRatio || 1)
      el.width = w * dpr; el.height = h * dpr; el.style.width = `${w}px`; el.style.height = `${h}px`
      const ctx = el.getContext('2d')!; ctx.scale(dpr, dpr); ctx.fillStyle = '#fff'
      const raw = (over ? panel[at] : kind === 'back' ? set.back : set.front) as number[][]
      const shift = Math.max(0, (w - set.w) / 2)
      return { ctx, w, h, list: raw.map(([x, y, r, o], i) => ({ x: over ? x + (at === 'desktop' ? shift : 0) : (x * w) / set.w, y, r, o: o ?? 0.7, v: h / (8 + ((i * 7) % 13) / 2), s: i })) }
    })
    draw(clock)
    if (motion) run()
  }
  function draw(t: number) {
    for (const { ctx, w, h, list } of sheets) {
      ctx.clearRect(0, 0, w, h)
      for (const f of list) {
        const y = t ? ((f.y + 6 + f.v * t) % (h + 12)) - 6 : f.y
        const x = f.x + Math.sin(t * 0.6 + f.s) * 6 - Math.sin(f.s) * 6
        ctx.globalAlpha = f.o; ctx.beginPath(); ctx.arc(x, y, f.r, 0, 7); ctx.fill()
      }
    }
  }
  const falling = () => visible && house.dataset.season === 'cooling' && !document.hidden
  function run() {
    if (running || !falling()) return
    running = true
    const tick = (now: number) => {
      if (!falling()) { running = false; last = 0; return }
      if (last) clock += Math.min(0.1, (now - last) / 1000)
      last = now
      draw(clock)
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }
  if (motion) {
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; run() }).observe(house)
    document.addEventListener('visibilitychange', run)
  }
  let width = innerWidth
  addEventListener('resize', () => { if (innerWidth !== width) { width = innerWidth; makeSnow() } })
  makeSnow()
}

/* ---- rows that move left and right ---- */
const ease = (p: number) => 1 - (1 - p) ** 4
for (const row of $$('[data-swipe]')) {
  const name = row.dataset.swipe!; const cards = [...row.children] as HTMLElement[]
  const prev = document.querySelector<HTMLButtonElement>(`[data-prev="${name}"]`); const next = document.querySelector<HTMLButtonElement>(`[data-next="${name}"]`)
  const pos = document.querySelector(`[data-pos="${name}"]`)
  let moving = 0
  const max = () => row.scrollWidth - row.clientWidth
  const starts = () => cards.map((c) => Math.min(max(), c.offsetLeft - cards[0].offsetLeft))
  const index = () => { const s = starts(); return s.reduce((b, x, i) => (Math.abs(x - row.scrollLeft) < Math.abs(s[b] - row.scrollLeft) ? i : b), 0) }
  const update = () => {
    if (prev && next) { prev.disabled = row.scrollLeft < 4; next.disabled = row.scrollLeft > max() - 4 }
    // on desktop a card that has slid away doesn't leave a sliver in the page margin
    if (name === 'reviews') cards.forEach((c) => { const left = c.offsetLeft + c.offsetWidth - row.offsetLeft - row.scrollLeft; c.classList.toggle('gone', desktop.matches && left < cards[0].offsetLeft - row.offsetLeft) })
    if (pos) { const n = index(); [...pos.children].forEach((c, i) => c.classList.toggle('on', i === n)) }
  }
  const go = (by: number) => {
    const s = starts().sort((a, b) => a - b); const now = row.scrollLeft
    // the small work photos move a screen at a time, other rows one card
    const far = name === 'work' ? row.clientWidth - 50 : 0
    const to = by > 0 ? s.findLast((x) => x > now + 4 && x <= now + far) ?? s.find((x) => x > now + 4) : s.find((x) => x < now - 4 && x >= now - far) ?? s.findLast((x) => x < now - 4)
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
// a service that was chosen on the page is already picked in the form
document.addEventListener('click', (e) => {
  const ask = (e.target as Element).closest<HTMLElement>('[data-for]')?.dataset.for
  if (ask) $<HTMLSelectElement>('select[name="for"]').value = ask
})
if (phone.matches) $<HTMLSelectElement>('select[name="for"]').selectedIndex = 0

/* ---- a service opens a small booking form right there, so the visitor keeps their place ---- */
{
  const card = $<HTMLDialogElement>('[data-ask-card]'); const form = $<HTMLFormElement>('form', card); const root = document.documentElement
  const close = () => {
    if (!motion) return card.close()
    card.classList.add('closing')
    card.addEventListener('animationend', () => card.close(), { once: true })
  }
  $$('[data-ask]').forEach((a) => {
    a.setAttribute('aria-haspopup', 'dialog')
    a.addEventListener('click', (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return
      e.preventDefault()
      // the chosen service stays green behind the form and after it closes
      if (a.closest('.rows')) $$('.rows a').forEach((r) => { r.classList.toggle('on', r === a); r.classList.toggle('picked', r === a) })
      $('h2', card).textContent = a.dataset.ask!; $<HTMLInputElement>('[name="service"]', form).value = a.dataset.ask!
      $('[data-note]', form).hidden = true; $$('[aria-invalid]', form).forEach((i) => i.removeAttribute('aria-invalid'))
      // the space of the scrollbar is kept, so nothing behind shifts
      if (innerWidth > root.clientWidth) root.style.scrollbarGutter = 'stable'
      root.style.overflow = 'hidden'
      card.showModal()
      // typing can start at once with a keyboard; on a phone the keyboard waits for a tap
      $(matchMedia('(hover: hover)').matches ? '[name="name"]' : 'h2', card).focus()
    })
  })
  $('[data-ask-close]').addEventListener('click', close)
  card.addEventListener('cancel', (e) => { e.preventDefault(); close() })
  card.addEventListener('close', () => { card.classList.remove('closing'); root.style.overflow = root.style.scrollbarGutter = '' })
  // only a press that starts on the dimmed page closes it, not a text selection dragged out of a field
  card.addEventListener('pointerdown', (e) => { if (e.target === card) close() })
}

/* ---- booking buttons go straight to the form at the bottom, without scrolling through the whole page ---- */
document.addEventListener('click', (e) => {
  if (e.defaultPrevented || !(e.target as Element).closest('a[href="#estimate"]')) return
  const root = document.documentElement; const form = $('.estimate')
  root.style.scrollBehavior = 'auto'
  setTimeout(() => { root.style.scrollBehavior = '' }, 100)
  if (motion) form.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 350, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' })
})

/* ---- floating island ---- */
{
  const island = $('[data-island]'); const button = $('.island-button', island); const card = $('[data-island-card]'); const call = $('.call-bar a', island)
  const covered = new Set<Element>(); let past = false; let shown = false
  const ring = () => { if (!motion) return; for (const b of [button, call]) { b.classList.remove('ring'); void b.offsetWidth; b.classList.add('ring') } }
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
  const third = $('.services')
  const place = () => { past = third.getBoundingClientRect().top < innerHeight / 2; update() }
  addEventListener('scroll', place, { passive: true }); addEventListener('resize', place); place()
  const zones = new IntersectionObserver((list) => { for (const e of list) e.isIntersecting ? covered.add(e.target) : covered.delete(e.target); update() })
  $$('[data-form-zone]').forEach((z) => zones.observe(z))
  button.addEventListener('click', () => toggle(card.hidden))
  button.addEventListener('pointerenter', ring)
  button.addEventListener('animationend', () => button.classList.remove('ring'))
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !card.hidden) { toggle(false); button.focus() } })
  document.addEventListener('pointerdown', (e) => { if (!island.contains(e.target as Node)) toggle(false) })
}

/* ---- related services: the photo changes by itself, the circles show and choose which one ---- */
{
  const box = $('[data-slides]'); const pics = $$('img', box); const dots = $('.dots', box); const buttons = $$<HTMLButtonElement>('button', dots)
  let now = pics.findIndex((p) => p.classList.contains('on')); let auto = motion; let seen = false; let held = false; let timer = 0
  const show = (i: number) => { now = i; pics.forEach((p, n) => p.classList.toggle('on', n === i)); buttons.forEach((b, n) => b.setAttribute('aria-pressed', String(n === i))) }
  const plan = () => { clearTimeout(timer); if (auto && seen && !held) timer = window.setTimeout(() => { show((now + 1) % pics.length); plan() }, 4500) }
  const hold = (on: boolean) => () => { held = on; plan() }
  dots.hidden = false
  // choosing one stops the automatic change
  buttons.forEach((b, i) => b.addEventListener('click', () => { auto = false; show(i); plan() }))
  box.addEventListener('pointerenter', hold(true)); box.addEventListener('pointerleave', hold(false))
  box.addEventListener('focusin', hold(true)); box.addEventListener('focusout', hold(false))
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; plan() }, { threshold: 0.3 }).observe(box)
}
