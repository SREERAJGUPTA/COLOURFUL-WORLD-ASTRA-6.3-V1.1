import {
  type P,
  type Params,
  add,
  sub,
  dir,
  clamp,
  rad,
  rot,
  detector,
  glassIndex,
  perp,
  solveBench,
  tint,
  seq,
} from './light.ts'
import { projection, studio } from './studio.ts'
export const ink = '#202631',
  plum = '#75405B',
  teal = '#17666C',
  paper = '#fffefc'
export const fmt = (v: number, k = 1) => (Number.isFinite(v) ? v.toFixed(k) : '—')
export const pictures = new Map<string, HTMLImageElement>()
export class Pad {
  c: CanvasRenderingContext2D
  w: number
  h: number
  s: Params
  id: string
  trace: boolean
  labels: boolean
  missing = false
  gpu = true
  desc = ''
  detail = ''
  action = ''
  target: P = [0, 0]
  hot: P[] = []
  choices: number[] = []
  families: number[] = []
  aims: number[] = []
  constructor(
    c: CanvasRenderingContext2D,
    w: number,
    h: number,
    s: Params,
    id: string,
    trace: boolean,
    labels: boolean,
  ) {
    this.c = c
    this.w = w
    this.h = h
    this.s = s
    this.id = id
    this.trace = trace
    this.labels = labels
  }
  fill(color: string) {
    this.c.fillStyle = color
    this.c.fillRect(0, 0, this.w, this.h)
  }
  photo(name: string, horizon = 0.5, target = horizon, zoom = 1) {
    const im = pictures.get(name),
      { w, h, c } = this
    if (!im?.naturalWidth) {
      this.missing = true
      return
    }
    const k =
      Math.max(
        w / im.width,
        (h * target) / (im.height * horizon),
        (h * (1 - target)) / (im.height * (1 - horizon)),
      ) * zoom
    c.drawImage(
      im,
      (w - im.width * k) / 2,
      h * target - im.height * k * horizon,
      im.width * k,
      im.height * k,
    )
  }
  line(points: P[], color = ink, width = 2, dash: number[] = [], arrow = false) {
    const c = this.c
    c.beginPath()
    points.forEach(([x, y], j) => (j ? c.lineTo(x, y) : c.moveTo(x, y)))
    c.strokeStyle = color
    c.lineWidth = width
    c.setLineDash(dash)
    c.stroke()
    c.setLineDash([])
    if (arrow && points.length >= 2) {
      const i = Math.floor(points.length * 0.5),
        a = points[i - 1],
        b = points[i],
        v = sub(b, a),
        m = add(a, v, 0.58),
        t = Math.atan2(v[1], v[0])
      c.beginPath()
      ;[add(m, dir(t), 6), add(m, dir(t + 2.6), 6), add(m, dir(t - 2.6), 6)].forEach((p) =>
        c.lineTo(...p),
      )
      c.fillStyle = color
      c.fill()
    }
  }
  dot(p: P, r: number, color: string | CanvasGradient, stroke = '') {
    this.c.beginPath()
    this.c.arc(...p, r, 0, Math.PI * 2)
    this.c.fillStyle = color
    this.c.fill()
    if (stroke) {
      this.c.strokeStyle = stroke
      this.c.lineWidth = 1.5
      this.c.stroke()
    }
  }
  box(x: number, y: number, w: number, h: number, color: string, r = 9) {
    const c = this.c
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fillStyle = color
    c.fill()
  }
  tag(str: string, [x, y]: P, color = ink, bg = '#fffefcf2', force = false) {
    if (!this.labels && !force) return
    const { c, w, h } = this,
      size =
        Math.min(19, Math.max(12, w / 83)) *
        Number(getComputedStyle(document.body).getPropertyValue('--size') || 1)
    c.font = '550 ' + size + 'px Inter'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    const tw = Math.min(w - 14, c.measureText(str).width + 22),
      th = size + 14
    x = clamp(x, tw / 2 + 6, w - tw / 2 - 6)
    y = clamp(y, th / 2 + 5, h - th / 2 - 5)
    this.box(x - tw / 2, y - th / 2, tw, th, bg, th / 2)
    c.fillStyle = color
    c.fillText(str, x, y + 1, tw - 14)
  }
  shadow([x, y]: P, rx: number, ry: number) {
    const c = this.c
    c.save()
    c.translate(x, y)
    c.scale(rx, ry)
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    g.addColorStop(0, '#48373269')
    g.addColorStop(1, '#49363200')
    this.dot([0, 0], 1, g)
    c.restore()
  }
  path(ps: P[], color = teal) {
    ps.slice(1).forEach((p, j) => {
      if (!this.s.step || j < this.s.step) this.line([ps[j], p], color, 2.4, [], true)
    })
  }
}
export function prism(p: Pad) {
  const { w, h, c, s, trace, id } = p,
    pair = id === 'B3',
    r = solveBench(s, pair),
    { b, probe, spectrum } = r
  const v = projection(w, h, pair, trace, s.zoom),
    { project: f, scale } = v
  p.fill('#fbf9f5')
  if (!trace) {
    p.photo('atelier', 0.65, 0.66)
    for (const [pt, radius] of [
      [[0, 0], 0.116],
      [add(b.source, [-0.031, 0]), 0.055],
      [b.screen, 0.085],
    ] as [P, number][])
      p.shadow(f(pt, -0.053), radius * scale, radius * scale * 0.53)
    p.gpu = studio(c, w, h, v, s, b)
  }
  const end = (x: number) => f(add(b.screen, perp(b.axis), x))
  if (trace || !p.gpu) {
    c.fillStyle = '#dceceea6'
    for (let poly of pair && !s.remove ? [b.first, b.second] : [b.first]) {
      p.line(
        [...poly, poly[0]].map((e) => f(e)),
        teal,
        2,
      )
      c.fill()
    }
    p.line([end(-0.09), end(0.09)], ink, 7)
    const source = f(b.source)
    p.box(source[0] - 34, source[1] - 10, 34, 20, ink, 4)
  }
  if (!trace) {
    const ticks = seq(181, (j) => dir(j * rad * 2))
    ticks.forEach((a, i) =>
      p.line(
        [f(add([0, 0], a, 0.083), -0.037), f(add([0, 0], a, i % 5 ? 0.082 : 0.079), -0.037)],
        '#4a4645',
        i % 5 ? 0.6 : 1.2,
      ),
    )
  }
  const strip = detector(r, s)
  const colors = strip.map((k) => k.color)
  const show = trace || s.overlay
  if (show && (!trace || !s.step)) {
    const first = probe.points.slice(0, 2).map((e) => f(e))
    if (first.length === 2) {
      p.line(first, '#93816a77', 6)
      p.line(first, s.mode === 1 ? tint(s.wave) : '#fffef6', 3)
    }
    for (let k of spectrum) {
      if (!k.flux) continue
      const path = k.central.points.slice(1).map((e) => f(e))
      c.globalAlpha = trace && s.mode !== 1 ? 0.18 : s.mode === 0 ? 0.33 : 0.93
      p.line(path, tint(k.w), trace ? 1.2 : Math.max(2, scale * 0.0012))
    }
    c.globalAlpha = 1
    if (!trace && pair && r.overlap && r.spread < 0.01) {
      const q = probe.points.slice(1).map((e) => f(e))
      p.line(q, '#fffdf2', 2)
    }
  }
  if (colors.length) {
    const range = pair ? 0.012 : 0.026
    colors.forEach((col, i) => {
      if (!col.match(/\d+/g)?.some((n) => +n > 62)) return
      const u = add(b.screen, perp(b.axis), r.centre + range * (i / 239 - 0.5))
      p.line([f(u, -0.018), f(u, 0.018)], col, trace ? 3 : 1)
    })
  }
  if (trace) {
    const ps = probe.points.map((e) => f(e))
    p.path(ps, plum)
    probe.hits.forEach(({ p: point, n, i, e, tir, face }, j) => {
      if (s.step && j >= s.step) return
      const u = f(point)
      p.line([f(add(point, n, -0.05)), f(add(point, n, 0.05))], teal, 1.6, [2, 4])
      p.dot(u, 4, paper, teal)
      // Entry uses the incoming normal. Emergence is measured in the
      // outside medium, from the opposite normal to the outgoing ray.
      const exit = j === probe.hits.length - 1 && !tir && j > 0 && probe.count > 0
      const adjacent = ps[exit ? j + 2 : j]
      if (!adjacent) return
      const a = Math.atan2(adjacent[1] - u[1], adjacent[0] - u[0]),
        N = f(add(point, n, exit ? -0.05 : 0.05)),
        b = Math.atan2(N[1] - u[1], N[0] - u[0])
      const diff = Math.atan2(Math.sin(b - a), Math.cos(b - a))
      p.line(
        seq(31, (k) => add(u, dir(a + (diff * k) / 30), Math.min(40, scale * 0.016))),
        plum,
        1.3,
      )
      if (!pair || !j || j === probe.hits.length - 1)
        p.tag(
          tir
            ? 'Internal reflection'
            : (exit ? 'Exit ' : 'Entry ') +
                ['AB', 'BC', 'CA'][face] +
                ' · ' +
                fmt((exit ? e : i) / rad) +
                '°',
          s.guided
            ? [u[0] + (j ? 40 : -66), u[1] + (j ? 68 : -65)]
            : [u[0] + (j ? 16 : -32), u[1] + (j ? 52 : -60)],
          teal,
        )
    })
    if (h > 260 && !s.guided) p.tag('Principal plane · dotted normals', [w * 0.19, 26])
  } else {
    p.target = f(pair ? [0.068, 0.088] : [-0.01, 0.087], -0.043)
    p.action = pair ? 'Turn second prism' : 'Turn the prism'
  }
  const sw = Math.min(270, Math.max(115, w * 0.27)),
    sh = w < 720 ? 50 : 76,
    left = w - sw - 18,
    top = s.guided ? 7 : w < 720 ? h - sh - 8 : 16
  if (!trace && p.labels && (h > 190 || s.guided)) {
    p.box(left, top, sw, sh, '#242830ed', 13)
    const x = left + 13,
      y = top + sh - 26,
      l = sw - 26
    colors.forEach((col, i) => {
      c.fillStyle = col
      c.fillRect(x + (l * i) / 240, y, l / 240 + 1, 14)
    })
    p.tag(
      colors.length ? (pair ? 'Centre · 12 mm' : 'Screen · 26 mm') : 'No spot',
      [left + sw / 2, top + (sh - 26) * 0.5],
      paper,
      'transparent',
    )
    p.hot = seq(colors.length, (i) => [x + (l * i) / 240, y + 7] as P)
    p.choices = strip.map((k) => k.wave)
  }
  const first = probe.hits[0],
    last = probe.hits.at(-1)
  p.desc = pair
    ? r.overlap
      ? r.spread < 0.01
        ? 'Directions aligned · near-white overlap'
        : 'Near-white centre · directions differ'
      : !colors.length
        ? 'No light reaches the screen'
        : s.block
          ? 'Blue is missing · incomplete spectrum'
          : s.remove
            ? 'Second prism removed'
            : r.spread < 0.01
              ? 'Parallel · footprints separate'
              : 'Colours spread by ' + fmt(r.spread, 2) + '°'
    : (probe.status === 'Transmitted'
        ? id === 'B1'
          ? 'Refraction ' + fmt(first.e / rad) + '°'
          : s.mode === 1
            ? 'One wavelength'
            : s.glass === 2
              ? 'No dispersion'
              : 'Violet bends more than red'
        : ' ' + probe.status) +
      '  ·  ' +
      s.wave +
      ' nm'
  p.detail = pair
    ? 'Spread ' +
      fmt(r.spread, 4) +
      '° · centre Δxy ' +
      fmt(r.patches[1].delta, 4) +
      ' · weakest band ' +
      fmt((r.patches[1].min / 2.75) * 100, 1) +
      '%'
    : 'n = ' +
      fmt(glassIndex(s.wave, s.glass), 5) +
      '   ·   Exit ' +
      fmt(last && !last.tir ? last.e / rad : NaN) +
      '°   ·   Deviation ' +
      fmt(probe.angle / rad) +
      '°'
}
