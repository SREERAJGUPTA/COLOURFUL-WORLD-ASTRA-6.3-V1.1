import './style.css'
import { guide } from './guide.ts'
import {
  BookOpen,
  SlidersHorizontal,
  Maximize,
  ChevronDown,
  Eye,
  Waypoints,
  Columns2,
  RotateCcw,
  Pause,
  Play,
  Rotate3d,
  ArrowRight,
  MoveHorizontal,
  X,
  FastForward,
  Scan,
  createElement,
} from 'lucide'
import { lessons, initial, type Control } from './lessons.ts'
import { clamp, type Params, index, bow, solveBench, samples, tint } from './light.ts'
import { Pad, pictures, prism, plum, teal } from './draw.ts'
import { onLoss, resetGPU } from './studio.ts'
import { scene } from './scenes.ts'
const $ = <T extends HTMLElement = HTMLElement>(q: string) => document.querySelector<T>(q)!
const icon = (i: typeof X) => createElement(i).outerHTML
const btn = (act: string, text: string, i?: typeof X) =>
  '<button data-act="' +
  act +
  '" aria-label="' +
  text +
  '" title="' +
  text +
  '">' +
  (i ? icon(i) : '') +
  '<span>' +
  text +
  '</span></button>'
const cv = $<HTMLCanvasElement>('canvas'),
  c = cv.getContext('2d')!,
  dialog = $<HTMLDialogElement>('dialog'),
  area = $('#area'),
  handle = $('#handle'),
  article = $('article')
const settings = {
  reduced: matchMedia('(prefers-reduced-motion:reduce)').matches,
  labels: true,
  large: false,
  cinematic: true,
}
try {
  Object.assign(settings, JSON.parse(localStorage.getItem('lumina.1') || '{}'))
} catch {}
const save = () => {
  try {
    localStorage.setItem('lumina.1', JSON.stringify(settings))
  } catch {}
}
type Session = { s: Params; view: number; paused: boolean; fixed: number; variable: number }
const states: Record<string, Session> = {}
let id = '',
  session: Session,
  s: Params,
  question = lessons.B2,
  controls: Control[],
  frame: Pad,
  folded = true
let travel = 0,
  lastZoom = 1,
  lastAt = 0
let request = 0,
  prev = 0,
  intro = 0,
  align = 0,
  from: Params = {},
  lastMessage = 0,
  version = 0

let drag:
  | { id: number; x: number; y: number; start: number; key: string; owner: HTMLElement; moved: boolean }
  | undefined
const views = ['Experience', 'Trace', 'Compare'],
  isBench = () => /^B[123]$/.test(id),
  isDrop = () => /^B[45]$/.test(id),
  isStar = () => /^C[56]$/.test(id)
$('#flower').innerHTML = Array.from(
  { length: 5 },
  (_, j) =>
    '<path transform="rotate(' +
    j * 72 +
    ')" d="M0 0Q-12 -12 -2 -18L0 -15L2 -18Q12 -12 0 0" fill="' +
    ['#ac5778', '#d793a5', '#80435d', '#d891a2', '#a35778'][j] +
    '"/>',
).join('')
for (const [act, i] of Object.entries({
  notes: BookOpen,
  settings: SlidersHorizontal,
  full: Maximize,
  close: X,
}))
  $('[data-act=' + act + ']').innerHTML = icon(i)
$('#views').innerHTML = views.map((v, j) => btn('view' + j, v, [Eye, Waypoints, Columns2][j])).join('')
const load = (name: string, retry = false) => {
  if (pictures.has(name) && !retry) return
  const im = new Image()
  pictures.set(name, im)
  im.onload = im.onerror = () => dirty()
  im.src = './' + name + '.webp'
}
function assets() {
  for (let name of isBench()
    ? ['atelier']
    : isDrop()
      ? ['coast']
      : isStar()
        ? ['night']
        : id === 'C3'
          ? ['road']
          : id === 'C4'
            ? ['sea', 'vessel']
            : id.startsWith('C')
              ? ['sea']
              : [])
    load(name)
}
const fresh = (): Session => ({
  s: initial(id),
  view: 0,
  paused: settings.reduced || /^C[12]$/.test(id),
  fixed: 0,
  variable: 0,
})
function route() {
  if (dialog.open) dialog.close()
  // Discard controls belonging to the previous experiment before syncing the new one.
  article.replaceChildren()
  stopDrag()
  travel = intro = align = lastAt = 0
  prev = 0
  const hash = location.hash.slice(1).toUpperCase()
  id = Object.hasOwn(lessons, hash) ? hash : 'B2'
  question = lessons[id]
  session = states[id] ??= fresh()
  s = session.s
  document.title = id + ' · ' + question.title + ' | Lumina Atelier'
  if (session.view === 1 && isDrop() && !settings.reduced) travel = performance.now()
  assets()
  layout()
}
function panel() {
  controls = [...question.controls]
  if (isDrop() && session.view === 1)
    controls = [
      ['impact', 'Impact b / R', 0.01, 0.998, 0.001, ''],
      question.controls[3],
      question.controls[0],
      ...question.controls.slice(1, 3),
      question.controls[5],
    ]
  if (id === 'B5' && session.view === 1) controls.push(['order', 'Reflections', 1, 2, 1, ''])
  if (session.view === 2) {
    const v = controls[session.variable] || controls[0]
    controls = [v]
  }
}
const value = (f: Control, v: number) => f[6]?.[v] ?? Number(v.toFixed(3)) + f[5]
const keyValue = (v: number) => Number(v.toFixed(3))
function field([key, name, min, max, step, unit, opts]: Control) {
  const attrs =
    ' data-key="' +
    key +
    '" min="' +
    min +
    '" max="' +
    max +
    '" step="' +
    step +
    '" value="' +
    keyValue(s[key]) +
    '" aria-label="' +
    name +
    '"'
  return (
    '<div class="field"><div class="row"><label for="f-' +
    key +
    '">' +
    name +
    '</label>' +
    (opts ? '' : '<span class="val"><input type="number" ' + attrs + '>' + unit + '</span>') +
    '</div>' +
    (opts
      ? '<select id="f-' +
        key +
        '" ' +
        attrs +
        '>' +
        opts
          .map(
            (o, i) =>
              '<option value="' + i + '" ' + (s[key] === i ? 'selected' : '') + '>' + o + '</option>',
          )
          .join('') +
        '</select>'
      : '<input id="f-' + key + '" type="range" class="' + key + '" ' + attrs + '>') +
    '</div>'
  )
}
function sync() {
  document.querySelectorAll<HTMLInputElement>('[data-key]').forEach((el) => {
    const v = s[el.dataset.key!]
    if (el !== document.activeElement || el.type !== 'number') el.value = String(keyValue(v))
    el.style.setProperty(
      '--percent',
      ((v - Number(el.min)) / (Number(el.max) - Number(el.min))) * 100 + '%',
    )
  })
}
function layout() {
  panel()
  document.body.classList.toggle('large', settings.large)
  $('#choose').innerHTML = '<b>' + id + '</b>' + question.title + icon(ChevronDown)
  $('#heading small').textContent =
    id === 'B2' && !session.view ? 'Lumina Atelier' : question.room + '  ·  ' + question.level
  $('h1').textContent = question.question
  $('#stage').className = session.view || !isBench() ? 'outside' : ''
  views.forEach((_, i) =>
    $('[data-act=view' + i + ']').setAttribute('aria-pressed', String(session.view === i)),
  )
  $('#controls').innerHTML = controls.slice(0, 3).map(field).join('')
  $('#controls').classList.toggle('folded', folded)
  $('#transport').innerHTML =
    btn(
      'pause',
      session.paused ? (/^C[12]$/.test(id) ? 'Play 4×' : 'Play') : 'Pause',
      session.paused ? Play : Pause,
    ) +
    (session.view === 1 ? btn('step', 'Step', FastForward) : '') +
    btn('reset', 'Reset view', Scan) +
    btn('restart', 'Restart', RotateCcw)
  const a =
    session.view === 2
      ? btn('variable', 'Compare variable')
      : id === 'B3'
        ? btn('align', 'Align prisms')
        : isDrop()
          ? btn('drop', session.view === 1 ? 'Back to coast' : 'Inspect drop')
          : id === 'B6'
            ? btn('clear', 'Clear both')
            : /^C[12]$/.test(id)
              ? btn('contact', 'Rim contact')
              : isStar()
                ? btn('replay', 'Replay seed')
                : id === 'C4'
                  ? btn('invert', 'Inversion')
                  : id === 'C3'
                    ? btn('straight', 'No heat')
                    : id === 'C7'
                      ? btn('dusk', 'At dusk')
                      : id === 'B2'
                        ? btn('follow', 'Follow colour')
                        : btn('normal', 'Normal incidence')
  $('#actions').innerHTML = a + btn('why', 'Why?')
  $('#overlay').hidden = !!session.view || !isBench()
  $('#overlay').setAttribute('aria-pressed', String(!!s.overlay))
  $('[data-act=more]').textContent = innerWidth <= 760 && folded ? 'All controls' : 'More controls'
  $('[data-act=link]').innerHTML =
    (isBench()
      ? 'Explore the sky'
      : id === 'C7'
        ? 'Compare Tyndall'
        : id === 'B6'
          ? 'Compare sky'
          : isDrop()
            ? 'Prism bench'
            : 'Next experiment') + icon(ArrowRight)
  sync()
  dirty()
}
function dirty() {
  if (!request && !document.hidden) request = requestAnimationFrame(render)
}
onLoss(dirty)
function draw(params: Params, x: number, y: number, w: number, h: number, trace: boolean) {
  c.save()
  c.translate(x, y)
  c.beginPath()
  c.rect(0, 0, w, h)
  c.clip()
  const p = new Pad(c, w, h, params, id, trace, settings.labels)
  if (isBench()) prism(p)
  else scene(p)
  c.restore()
  return p
}
function render(now: number) {
  request = 0
  const dt = prev ? (now - prev) / 1000 : 0
  prev = now
  if (isStar() && !session.paused && !dialog.open) {
    s.time += dt
    dirty()
  }
  if (/^C[12]$/.test(id) && !session.paused && !dialog.open) {
    const event = airModel.solar(s, id === 'C2'),
      stop = (id === 'C2' ? 1 : -1) * ((s.refraction ? event.air : event.clear) - event.base)
    const next = s.clock + dt * 4
    if ((s.clock < stop && next >= stop) || next >= 900) {
      s.clock = next >= 900 ? 900 : stop
      session.paused = true
      layout()
    } else {
      s.clock = next
      sync()
      dirty()
    }
  }
  if (align) {
    const u = clamp((now - align) / 650),
      a = u * u * (3 - 2 * u)
    s.twist = from.twist * (1 - a)
    s.gap = 1 + (from.gap - 1) * (1 - a)
    if (u === 1) align = 0
    else dirty()
    sync()
  }
  const w = area.clientWidth,
    h = area.clientHeight,
    dpr = Math.min(devicePixelRatio, 1.75)
  if (!w || !h) return
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
    cv.width = Math.round(w * dpr)
    cv.height = Math.round(h * dpr)
  }
  c.setTransform(dpr, 0, 0, dpr, 0, 0)
  c.clearRect(0, 0, w, h)
  let zoom = s.zoom
  if (travel) {
    const u = clamp((now - travel) / 620)
    zoom = 0.23 + 0.77 * u * u * (3 - 2 * u)
    if (u < 1) dirty()
    else travel = 0
  }
  if (intro) {
    const u = clamp((now - intro) / 1900)
    zoom = 1 + 1.6 * (1 - u) ** 4
    if (u === 1) intro = 0
    else dirty()
  }
  $('#skip').hidden = !intro
  $('[data-act=pause]').hidden = !isStar() && !/^C[12]$/.test(id) && !intro && !travel && !align
  if (session.view === 2) {
    const f = controls[0],
      stack = w < 610,
      W = stack ? w : w / 2,
      H = stack ? h / 2 : h
    const a = draw({ ...s, compare: 1, [f[0]]: session.fixed }, 0, 0, W, H, false)
    frame = draw({ ...s, compare: 1 }, stack ? 0 : W, stack ? H : 0, W, H, false)
    const compareX = isStar() ? 0 : W * 0.16
    a.tag('A · ' + value(f, session.fixed), [compareX, 22], teal, undefined, true)
    c.save()
    c.translate(stack ? 0 : W, stack ? H : 0)
    frame.tag('B · ' + value(f, s[f[0]]), [compareX, 22], plum, undefined, true)
    c.restore()
    c.fillStyle = '#fffefc'
    c.fillRect(stack ? 0 : W - 1, stack ? H - 1 : 0, stack ? w : 2, stack ? 2 : h)
    frame.detail = 'A · ' + a.desc
  } else {
    const shutter =
      intro && lastAt && settings.cinematic && !settings.reduced && now > lastAt
        ? clamp(((zoom - lastZoom) * 4.2) / (now - lastAt) / zoom, -0.035, 0.035)
        : 0
    lastAt = now
    lastZoom = zoom
    frame = draw(
      { ...s, zoom, shutter, active: +!!(drag || intro || travel || align) },
      0,
      0,
      w,
      h,
      session.view === 1,
    )
  }
  handle.hidden = !frame.action || session.view !== 0 || !settings.labels
  if (!handle.hidden) {
    handle.innerHTML = icon(isBench() ? Rotate3d : MoveHorizontal) + frame.action
    handle.style.left =
      clamp(
        w < 600 ? w * 0.43 : frame.target[0],
        handle.offsetWidth / 2 + 5,
        w - handle.offsetWidth / 2 - 5,
      ) + 'px'
    handle.style.top =
      clamp(
        w < 600 && h > 300 ? Math.min(h - 87, frame.target[1] + 22) : frame.target[1] + 29,
        40,
        h - 34,
      ) + 'px'
  }
  $('#result').textContent = frame.desc
  $('#detail').textContent = frame.detail
  $('#retry').hidden = frame.gpu && !frame.missing
  cv.setAttribute('aria-description', frame.desc + ' ' + frame.detail)
  cv.dataset.version = String(++version)
}
function settle() {
  clearTimeout(lastMessage)
  lastMessage = window.setTimeout(
    () => ($('#announce').textContent = frame.desc + ' ' + frame.detail),
    380,
  )
}
function update(key: string, x: number) {
  const f = controls.find((f) => f[0] === key)
  if (!f || !Number.isFinite(x)) return
  const v = +clamp(f[2] + Math.round((x - f[2]) / f[4]) * f[4], f[2], f[3]).toFixed(5)
  s[key] = v
  if (key === 'wave' && isDrop()) s.impact = bow(index(v, 2), s.order).impact
  if (key === 'clock' && !session.paused) {
    session.paused = true
    const el = $('[data-act=pause]')
    el.innerHTML = icon(Play) + '<span>Play 4×</span>'
    el.setAttribute('aria-label', 'Play 4×')
  }
  if (key === 'order') {
    s.impact = bow(index(s.wave, 2), v).impact
    s.step = 0
  }
  travel = intro = align = 0
  sync()
  dirty()
  settle()
}
document.addEventListener('input', (e) => {
  const el = e.target as HTMLInputElement
  if (el.dataset.key && el.value !== '' && el.type !== 'number') update(el.dataset.key, +el.value)
})
document.addEventListener('change', (e) => {
  const el = e.target as HTMLInputElement
  if (el.dataset.key) {
    update(el.dataset.key, +el.value)
    el.value = String(keyValue(s[el.dataset.key]))
  }
})
function stopDrag() {
  const d = drag
  drag = undefined
  if (d) dirty()
  if (d && d.owner.hasPointerCapture(d.id)) d.owner.releasePointerCapture(d.id)
}
for (let el of [cv, handle]) {
  el.onpointerdown = (e) => {
    if (drag || !e.isPrimary) return
    intro = travel = align = 0
    dirty()
    const key = controls[0][0]
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, key, start: s[key], owner: el, moved: false }
    el.setPointerCapture(e.pointerId)
  }
  el.onpointermove = (e) => {
    if (!drag || e.pointerId !== drag.id) return
    const dx = e.clientX - drag.x
    if (Math.abs(dx) < 3 && !drag.moved) return
    drag.moved = true
    const f = controls[0]
    update(drag.key, drag.start + (dx * (f[3] - f[2])) / Math.min(620, area.clientWidth * 0.8))
  }
  el.onpointerup = (e) => {
    if (!drag || e.pointerId !== drag.id) return
    if (!drag.moved && el === handle) update(drag.key, drag.start + 2)
    if (!drag.moved && el === cv && session.view === 0) {
      const rect = cv.getBoundingClientRect(),
        x = e.clientX - rect.x,
        y = e.clientY - rect.y
      let d = 26,
        j = -1
      frame.hot.forEach(([u, v], i) => {
        let l = Math.hypot(x - u, y - v)
        if (l < d) {
          d = l
          j = i
        }
      })
      if (j >= 0 && frame.choices[j]) {
        update('wave', frame.choices[j])
        if (isDrop()) {
          s.step = 0
          s.order = frame.families[j]
          s.impact = bow(index(s.wave, 2), s.order).impact
          s.aim = frame.aims[j]
        }
        view(1)
      } else if (isDrop() || (isBench() && j >= 0)) {
        return stopDrag()
      } else if (isStar() || isBench()) view(1)
      else if (/^C[34]$/.test(id)) {
        update(
          'look',
          id === 'C4' ? (0.584 - y / rect.height) * 13 : (0.5 - y / rect.height) * 0.17 * 1000,
        )
        view(1)
      } else {
        const f = controls[0]
        update(f[0], f[2] + (x / rect.width) * (f[3] - f[2]))
      }
    }
    stopDrag()
  }
  el.onlostpointercapture = el.onpointercancel = stopDrag
  el.onkeydown = (e) => {
    if (['ArrowRight', 'ArrowLeft'].includes(e.key)) {
      e.preventDefault()
      let f = controls[0]
      update(f[0], s[f[0]] + (e.key === 'ArrowRight' ? 1 : -1) * f[4])
    }
  }
}
window.onblur = stopDrag
new ResizeObserver(() => {
  stopDrag()
  lastAt = 0
  dirty()
}).observe(area)
document.addEventListener('visibilitychange', () => {
  prev = 0
  if (document.hidden) {
    cancelAnimationFrame(request)
    request = 0
  } else dirty()
})
function view(i: number) {
  if (i === 2 && session.view !== 2) {
    session.variable = /^C[12]$/.test(id) ? 1 : 0
    const f = question.controls[session.variable]
    session.fixed = s[f[0]] === f[2] ? question.init[f[0]] || f[3] : f[2]
    if (id === 'B4' || id === 'B5') session.fixed = s.sun === 10 ? 32 : 10
    if (isBench() && id !== 'B3') session.fixed = s.inc === 50 ? 60 : 50
  }
  if (i === 1 && isDrop()) {
    s.order ||= id === 'B5' ? 2 : 1
    s.impact ||= bow(index(s.wave, 2), s.order).impact
  }
  travel = i === 1 && isDrop() && !settings.reduced ? performance.now() : 0
  session.view = i
  layout()
}
function open(title: string, html: string) {
  $('h2').textContent = title
  article.innerHTML = html
  sync()
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
}
function measures() {
  if (id !== 'B3') return ''
  const r = solveBench(s, true),
    mid = r.patches[1]
  const chart = mid.weights
    .map(
      (v, i) =>
        '<rect x="' +
        i * 5 +
        '" y="' +
        (64 - v * 19) +
        '" width="5" height="' +
        v * 19 +
        '" fill="' +
        tint(400 + i * 5) +
        '"/>',
    )
    .join('')
  const xy = mid.xy.every(Number.isFinite) ? mid.xy.map((v) => v.toFixed(4)).join(', ') : 'no signal'
  return (
    '<details open><summary>Central spectrum · 400–700 nm</summary><svg viewBox="0 0 305 68" role="img" aria-label="Received spectral power"><rect width="305" height="68" rx="3" fill="#242830"/>' +
    chart +
    '<path d="M0 11.75H305" stroke="white" stroke-dasharray="4,4"/></svg><p>Dashed line shows the clear beam. Centre xy (' +
    xy +
    '), reference (0.3333, 0.3333). Minimum band power at left, centre and right is ' +
    r.patches.map((k) => ((k.min / 2.75) * 100).toFixed(0) + '%').join(' · ') +
    '. The centre needs over 43.6% per band and full beam coverage. Edges are sampled 1.8 mm from the centre.</p></details>'
  )
}
function notebook() {
  const pic = document.createElement('canvas')
  pic.width = 980
  pic.height = 490
  const state = { ...s, step: 0, order: s.order || (id === 'B5' ? 2 : 1) }
  if (isDrop()) Object.assign(state, { impact: s.impact || bow(index(s.wave, 2), state.order).impact })
  const p = new Pad(pic.getContext('2d')!, 980, 490, state, id, true, true)
  if (isBench()) prism(p)
  else scene(p)
  return (
    '<img alt="Labelled trace" src="' + pic.toDataURL() + '"><p>' + p.desc + ' · ' + p.detail + '</p>'
  )
}
function choose() {
  open(
    'Experiments',
    Object.entries(lessons)
      .map(
        ([k, v]) =>
          (k === 'B1' || k === 'C1'
            ? '<small>' +
              (k === 'B1' ? 'Wing B · The world of colour' : 'Wing C · Atmospheric optics') +
              '</small>'
            : '') +
          '<a href="#' +
          k +
          '" class="' +
          (k === id ? 'current' : '') +
          '"><b class="id">' +
          k +
          '</b>' +
          v.title +
          '<span>' +
          v.room +
          '</span></a>',
      )
      .join(''),
  )
}
$('#choose').onclick = choose
$('#overlay').onclick = () => {
  s.overlay = +!s.overlay
  layout()
}
$('#retry').onclick = () => {
  resetGPU()
  for (let name of pictures.keys()) load(name, true)
  dirty()
}
$('#skip').onclick = () => {
  intro = 0
  dirty()
}
function settingsPanel() {
  open(
    'Classroom settings',
    (['labels', 'large', 'reduced', 'cinematic'] as const)
      .map(
        (key, i) =>
          '<p>' +
          btn(
            key,
            ['Labels', 'Large text', 'Reduced motion', 'Cinematic blur'][i] +
              ' · ' +
              (settings[key] ? 'On' : 'Off'),
          ) +
          '</p>',
      )
      .join('') +
      btn('notes', 'Notebook') +
      btn('reset', 'Reset view') +
      btn('full', 'Fullscreen'),
  )
}
document.addEventListener('click', (e) => {
  const el = e.target as HTMLElement,
    act = el.closest('button')?.dataset.act
  if (el.closest('article a')) dialog.close()
  if (!act) return
  intro = travel = align = 0
  dirty()
  if (act.startsWith('view')) {
    view(+act.slice(-1))
    return
  }
  if (act.startsWith('pick-')) {
    update('wave', +act.slice(5))
    dialog.close()
    if (isBench()) view(1)
    return
  }
  if (act.startsWith('var-')) {
    session.variable = +act.slice(4)
    let f = question.controls[session.variable]
    session.fixed = s[f[0]]
    dialog.close()
    layout()
    return
  }
  switch (act) {
    case 'close':
      dialog.close()
      return
    case 'pause':
      if (!isStar() && !/^C[12]$/.test(id)) return
      session.paused = !session.paused
      prev = 0
      break
    case 'step':
      s.step =
        (s.step + 1) %
        ((isDrop() ? s.order + 2 : id === 'B3' ? 5 : id === 'B6' || isBench() ? 3 : 2) + 1)
      session.paused = true
      break
    case 'restart':
    case 'again':
      session = states[id] = fresh()
      s = session.s
      dialog.close()
      break
    case 'reset':
      s.zoom = 1
      view(0)
      dialog.close()
      return
    case 'why':
    case 'notes':
      open(
        act === 'why' ? 'Why it happens' : question.title,
        '<small>' +
          id +
          ' · ' +
          question.level +
          '</small><h3>' +
          question.question +
          '</h3>' +
          (act === 'notes' ? notebook() : '<p>' + frame.desc + '</p>') +
          '<p>' +
          question.why +
          '</p>' +
          measures() +
          '<details><summary>Deeper maths</summary>' +
          question.math +
          '</details><p><b>Try next</b> · ' +
          question.transfer +
          '</p>' +
          (question.slide
            ? '<details><summary>Class slide · schematic reference</summary><img src="./study-' +
              question.slide +
              '.webp" alt="' +
              question.title +
              ' classroom reference"><p>Use the live trace for directions and measurements. ' +
              (isStar()
                ? 'The source size is magnified. Planets can also twinkle.'
                : isDrop()
                  ? 'Each marked drop represents a different line of sight.'
                  : '') +
              '</p></details>'
            : '') +
          (act === 'why' ? btn('notes', 'Open notebook') : btn('print', 'Print notebook')),
      )
      return
    case 'print':
      window.print()
      return
    case 'guide':
      open('Guided question', '')
      guide(id, article, (state, trace) => {
        dialog.close()
        s = session.s = state
        session.paused = true
        view(trace ? 1 : 0)
        cv.focus()
        settle()
      })
      return
    case 'more':
      if (innerWidth <= 760 && folded) {
        folded = false
        break
      }
      open(
        'Experiment controls',
        controls.map(field).join('') +
          (controls.some((f) => f[0] === 'wave')
            ? '<p>Teaching samples</p>' +
              samples
                .map((v, j) =>
                  btn(
                    'pick-' + v,
                    ['Violet', 'Indigo', 'Blue', 'Green', 'Yellow', 'Orange', 'Red'][j] + ' · ' + v,
                  ),
                )
                .join('')
            : '') +
          (innerWidth <= 760 ? btn('fold', 'Collapse controls') : '') +
          btn('close', 'Done'),
      )
      return
    case 'fold':
      dialog.close()
      folded = true
      break
    case 'variable':
      open('Hold A here and vary B', question.controls.map(([k, n], i) => btn('var-' + i, n)).join(''))
      return
    case 'settings':
      settingsPanel()
      return
    case 'labels':
    case 'large':
    case 'reduced':
    case 'cinematic':
      settings[act] = !settings[act]
      save()
      settingsPanel()
      break
    case 'full':
      dialog.close()
      if (document.fullscreenElement) document.exitFullscreen()
      else
        document.documentElement
          .requestFullscreen()
          ?.catch(() => open('Fullscreen', 'Use your browser’s fullscreen command.'))
      return
    case 'align':
      s.remove = s.block = 0
      if (settings.reduced) {
        s.twist = 0
        s.gap = 1
      } else {
        from = { ...s }
        align = performance.now()
      }
      break
    case 'follow': {
      const d = (states.B4 ??= { ...fresh(), s: initial('B4') })
      d.s.wave = s.wave
      d.s.order = 1
      d.s.impact = bow(index(s.wave, 2), 1).impact
      d.view = 1
      location.hash = 'B4'
      return
    }
    case 'drop':
      view(session.view === 1 ? 0 : 1)
      return
    case 'contact': {
      const { solar } = airModel
      const a = solar(s, id === 'C2')
      s.clock = (id === 'C2' ? 1 : -1) * ((s.refraction ? a.air : a.clear) - a.base)
      if (!isFinite(s.clock)) s.clock = 0
      session.paused = true
      break
    }
    case 'replay':
      s.time = 6
      prev = 0
      session.paused = false
      break
    case 'clear':
      s.concentration = 0
      s.remove = 0
      break
    case 'dusk':
      s.sun = 0
      break
    case 'normal':
      s.inc = 0
      s.apex = 41
      s.glass = 2
      s.height = 0
      s.distance = 270
      break
    case 'straight':
      s.heat = 0
      break
    case 'invert':
      s.profile = 2
      s.eye = 6
      s.km = 8
      s.inversion = 16
      break
    case 'link':
      location.hash = isBench()
        ? 'B4'
        : isDrop()
          ? 'B2'
          : id === 'B6'
            ? 'C7'
            : id === 'C7'
              ? 'B6'
              : Object.keys(lessons)[Object.keys(lessons).indexOf(id) + 1]
      return
  }
  layout()
  if (['pause', 'step', 'restart'].includes(act)) $('[data-act=' + act + ']').focus()
})
import * as airModel from './air.ts'
dialog.onclose = () => {
  prev = 0
  dirty()
}
window.onhashchange = route
route()
handle.onclick = (e) => {
  if (!e.detail) update(controls[0][0], s[controls[0][0]] + 1)
}
if (!location.hash && !settings.reduced) intro = performance.now()
document.fonts.ready.then(dirty)
