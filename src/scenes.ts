import { Pad, pictures, ink, teal, plum, paper, fmt } from './draw.ts'
import {
  bow,
  drop,
  rad,
  dir,
  clamp,
  seq,
  index,
  waves,
  tint,
  add,
  sub,
  dot,
  unit,
  type P,
} from './light.ts'
import { bowProfile, contributingDrop } from './rain.ts'
import { studio, projection } from './studio.ts'
import { fan, profile, airPath, solar, sky, chamber, series, flux } from './air.ts'
export function scene(p: Pad) {
  p.fill('#fbf9f5')
  switch (p.id) {
    case 'B4':
    case 'B5':
      rain(p)
      break
    case 'B6':
      cells(p)
      break
    case 'C1':
    case 'C2':
    case 'C7':
      sun(p)
      break
    case 'C3':
    case 'C4':
      mirage(p)
      break
    case 'C5':
    case 'C6':
      night(p)
  }
}
function rain(p: Pad) {
  const { s, c, w, h } = p,
    second = p.id === 'B5',
    order = s.order
  const n = index(s.wave, 2),
    a = bow(n, order),
    crown = a.radius / rad - s.sun,
    selected = contributingDrop(s, a.radius)
  if (p.trace) {
    const ray = drop(n, order, s.impact),
      ideal = drop(n, order, a.impact)
    const size = Math.min(w / 5.2, h / 4.15) * s.zoom,
      centre: P = [w * 0.55, h * 0.43],
      f = (u: P) => add(centre, u, size)
    p.fill('#e7f0f2')
    p.photo('coast')
    p.box(0, 0, w, h, '#f5fafad9', 0)
    const v = projection(w, h, false, false, 1)
    p.gpu = studio(c, w, h, { ...v, cx: centre[0], cy: centre[1], scale: size }, s, undefined, 'drop')
    p.dot(centre, size, '#e1f7fa4d', teal)
    for (let j of [-0.04, 0.04]) {
      const bundle = drop(n, order, clamp(s.impact + j, 0, 0.999))
      p.line(bundle.points.map(f), '#48656870', 1.2)
    }
    const aperture = add(ray.points.at(-2)!, ideal.d, 1.65),
      u = f(aperture)
    const angle = Math.acos(clamp(dot(ideal.d, ray.d), -1, 1)) / rad
    ray.points.slice(1, -1).forEach((q) => {
      p.line([centre, f(add(q, q, 0.27))], teal, 1.4, [2, 4])
      p.dot(f(q), 4, paper, teal)
    })
    p.line(ray.points.slice(0, s.step ? s.step + 1 : undefined).map(f), tint(s.wave), 4.5)
    p.path(ray.points.map(f), ink)
    p.dot(u, 6, paper, plum)
    p.tag(
      selected.visible ? 'Eye · ±0.5°' : 'Reference axis',
      [u[0] - 59, u[1] + (order === 2 ? 28 : -2)],
      plum,
    )
    // At the secondary caustic the outgoing branch crosses the incoming beam
    // in this section. Leave the crossing clear at every stage width.
    if (order === 2) {
      const start = f(ray.points[0])
      const beside = centre[0] - 2.6 * Math.min(w / 5.2, h / 4.15) > 180
      p.tag('Sunlight →', beside ? [start[0] - 110, start[1] - 15] : [w * 0.13, h * 0.22])
    } else {
      p.tag('Sunlight →', [
        Math.max(w * 0.13, centre[0] - size * 2.3),
        centre[1] + ray.points[0][1] * size - 24,
      ])
    }
    p.tag(order + ' partial reflection' + (order === 2 ? 's' : ''), [w * 0.81, h * 0.1], teal)
    if (w > 680) p.tag('Water drop · enlarged', [w * 0.18, h * 0.92])
    p.desc = !selected.visible
      ? selected.reason + ' · model drop only'
      : angle <= 0.5
        ? 'Selected ray reaches the eye'
        : 'Ray misses by ' + fmt(angle, 2) + '°'
    p.detail =
      s.wave +
      ' nm · ray angle ' +
      fmt(Math.acos(clamp(-ray.d[0], -1, 1)) / rad, 2) +
      '° · branch power ' +
      fmt(ray.power * 100, 2) +
      '%'
    return
  }
  p.photo('coast', 0.693, 0.754)
  // A cylindrical panorama keeps the horizon level. Project each solved
  // direction independently, including the marker and all pickable bands.
  const horizon = h * 0.754
  const k = Math.min((h * 0.7) / (second ? 54 : 44), w / (second ? 116 : 98))
  const origin: P = [w / 2, horizon + k * s.sun]
  const project = (point: ReturnType<typeof contributingDrop>): P => [
    w / 2 + (k * point.az) / rad,
    horizon - (k * point.alt) / rad,
  ]
  const marker = project(selected)
  if (s.mask !== 3) {
    c.save()
    c.beginPath()
    c.rect(0, 0, w, horizon)
    c.clip()
    // Keep the background sky in Alexander's band. Only the inner side
    // of the primary and outer side of the secondary receive this diffuse light.
    const azX = (x: number) => w / 2 + (k * Math.atan((x - s.observer) / 1500)) / rad
    const start = azX(s.mask === 2 ? 0 : -2300),
      end = azX(s.mask === 1 ? 0 : 2300)
    c.beginPath()
    c.rect(start, 0, end - start, horizon)
    c.clip()
    for (let family = 1; family <= (second ? 2 : 1); family++) {
      const rim = bow(index(410, 2), family).radius
      const edge = seq(181, (i) => project(contributingDrop(s, rim, i - 90)))
      const path = new Path2D()
      if (family === 2) path.rect(0, 0, w, horizon)
      path.moveTo(...edge[0])
      for (const pt of edge) path.lineTo(...pt)
      path.lineTo(edge.at(-1)![0], horizon + h)
      path.lineTo(edge[0][0], horizon + h)
      path.closePath()
      if (family === 1) c.fillStyle = '#f0f8ff25'
      else {
        const edgeFade = c.createRadialGradient(
          ...origin,
          (k * rim) / rad,
          ...origin,
          k * (rim / rad + 9),
        )
        edgeFade.addColorStop(0, '#edf7ff1a')
        edgeFade.addColorStop(1, '#edf7ff00')
        c.fillStyle = edgeFade
      }
      c.fill(path, 'evenodd')
      for (const band of bowProfile(family)) {
        const width = Math.max(1.3, 0.35 * k)
        c.strokeStyle = band.color
        c.lineWidth = width
        c.globalAlpha = clamp((13 * band.strength * band.step * k) / (rad * width))
        c.beginPath()
        let active = false
        for (let angle = -90; angle <= 90; angle += 1.5) {
          const q = contributingDrop(s, band.radius, angle)
          if (!q.visible && !(q.alt >= -1.5 * rad && q.alt <= 0)) {
            active = false
            continue
          }
          if (active) c.lineTo(...project(q))
          else c.moveTo(...project(q))
          active = true
        }
        c.stroke()
      }
      c.globalAlpha = 1
      for (const wave of [410, 450, 480, 530, 575, 605, 660]) {
        const radius = bow(index(wave, 2), family).radius
        for (let angle = -90; angle <= 90; angle++) {
          const q = contributingDrop(s, radius, angle)
          if (!q.visible) continue
          p.hot.push(project(q))
          p.choices.push(wave)
          p.families.push(family)
          p.aims.push(angle)
        }
      }
    }
    c.restore()
  }
  if (s.anti && p.labels) {
    p.line(
      [
        [w / 2, horizon],
        [w / 2, Math.min(h, origin[1])],
      ],
      paper,
      1.4,
      [5, 4],
    )
    p.dot(origin, 5, plum, paper)
    p.tag('Antisolar · −' + s.sun + '°', [w / 2, Math.min(h - 20, origin[1] + 25)])
  }
  if (selected.visible && p.labels) {
    p.dot(marker, 7, tint(s.wave), paper)
    const offset = marker[1] > 47 ? -28 : 28
    if (!s.compare || h > 185)
      p.tag(s.wave + ' nm' + (s.observer ? ' · x ' + fmt(selected.x, 0) + ' m' : ''), [
        marker[0],
        marker[1] + offset,
      ])
  }
  p.tag('Sun behind you · ' + s.sun + '°', [w * 0.18, h * 0.91])
  p.desc = !p.hot.length
    ? 'No bow in visible rain'
    : (order === 2 ? 'Secondary · red inside' : 'Primary · red outside') + ' · crown ' + fmt(crown) + '°'
  p.detail =
    'Radius ' +
    fmt(a.radius / rad, 2) +
    '° · ' +
    (selected.visible
      ? 'Drop x ' + fmt(selected.x, 0) + ' m · height ' + fmt(selected.z, 0) + ' m'
      : selected.reason)
}
function cells(p: Pad) {
  const { w, h, s, c } = p,
    v = projection(w, h, false, p.trace, 1)
  v.angle = 0
  v.tilt = p.trace ? 0 : 0.46
  v.scale = Math.min(w / 0.53, h / 0.34)
  v.cx = w * 0.49
  v.cy = h / 2
  const f = ([x, y]: P, z = 0): P => [
    v.cx + x * v.scale,
    v.cy + (y * Math.cos(v.tilt) - z * Math.sin(v.tilt)) * v.scale,
  ]
  const grad = c.createLinearGradient(0, 0, 0, h)
  grad.addColorStop(0, '#0c1421')
  grad.addColorStop(0.8, '#24354b')
  grad.addColorStop(1, '#141c29')
  c.fillStyle = grad
  c.fillRect(0, 0, w, h)
  if (!p.trace) p.gpu = studio(c, w, h, v, s, undefined, 'cells')
  const color = tint(s.wave)
  for (let j = 0; j < 2; j++) {
    const clear = !j,
      y = j ? 0.072 : -0.072,
      { T, side, tau } = chamber(s, clear),
      removed = j && s.remove
    const left = f([-0.1, y]),
      right = f([0.1, y]),
      end = f([0.15, y])
    if (p.trace || !p.gpu) {
      if (!removed) {
        p.box(left[0], left[1] - 0.033 * v.scale, 0.2 * v.scale, 0.066 * v.scale, '#a3ced43b', 3)
        p.line(
          [
            f([-0.1, y - 0.033]),
            f([0.1, y - 0.033]),
            f([0.1, y + 0.033]),
            f([-0.1, y + 0.033]),
            f([-0.1, y - 0.033]),
          ],
          paper,
          1.5,
        )
      }
      p.path([f([-0.21, y]), left, right, end], paper)
      if (!removed) {
        p.path([f([0, y]), f([0, y + 0.055])], color)
        p.dot(f([0, y + 0.055]), 5, paper)
      }
    } else if (!removed) {
      const g = c.createLinearGradient(...left, ...right)
      for (let i = 0; i <= 10; i++) {
        const a = clamp(side * 2.8 * Math.exp((-tau * i) / 10))
        g.addColorStop(i / 10, color.replace('rgb', 'rgba').replace(')', ',' + a + ')'))
      }
      c.save()
      c.shadowColor = color
      c.shadowBlur = 10
      c.fillStyle = g
      c.fillRect(left[0], left[1] - 3, right[0] - left[0], 6)
      c.restore()
    }
    c.globalAlpha = T
    p.dot(end, 7, color)
    c.globalAlpha = 1
    p.tag(
      clear ? 'Clear water' : removed ? 'Removed' : 'Test cell',
      [w * 0.15, s.compare ? Math.max(clear ? 55 : 90, left[1]) : left[1] - 0.046 * v.scale],
      teal,
    )
    p.tag((s.port ? 'Direct ' : 'Side ') + fmt((s.port ? T : side) * 100, 1) + '%', [
      w * 0.89,
      left[1] - 0.04 * v.scale,
    ])
  }
  const r = chamber(s)
  p.desc = s.remove
    ? 'Test cell removed · no side path'
    : s.port
      ? 'Transmitted ' + fmt(r.T * 100) + '%'
      : 'Side signal ' + fmt(r.side * 100) + '% relative'
  p.detail =
    'Optical depth ' +
    fmt(r.tau, 3) +
    ' · direct ' +
    fmt(r.T * 100) +
    '%' +
    (s.particle ? ' · qualitative' : '')
}
function sun(p: Pad) {
  const { s, id, w, h, c } = p,
    set = id === 'C2',
    day = id === 'C7',
    a = solar(s, set),
    light = sky({ ...s, sun: day ? s.sun : 0, air: day ? s.air : 1 })
  const trueAlt = day ? s.sun : a.altitude,
    lift = day ? ((s.refraction * 34) / 60) * Math.exp(-s.sun / 6) : a.apparent - a.altitude,
    apparent = trueAlt + lift
  const horizon = h * 0.584,
    scale = h * (day ? 0.00645 : 0.27),
    x = w * 0.5,
    y = horizon - scale * apparent,
    R = day ? Math.min(h * 0.043, 20) : (scale * 16) / 60
  if (!p.trace) {
    p.photo('sea', 0.584, 0.584)
    const g = c.createLinearGradient(0, 0, 0, horizon)
    const air = !day || s.air
    g.addColorStop(0, day ? light.sky : '#6f779d')
    g.addColorStop(1, !air ? '#000' : day && s.sun > 8 ? '#d7ebf4' : '#ffba81')
    c.fillStyle = g
    c.fillRect(0, 0, w, horizon)
    if (!day || s.sun < 10 || !s.air) {
      c.fillStyle = !air ? '#030509e8' : '#80373372'
      c.fillRect(0, horizon, w, h - horizon)
    }
    c.save()
    c.beginPath()
    c.rect(0, 0, w, horizon)
    c.clip()
    if (air) {
      const halo = c.createRadialGradient(x, y, 0, x, y, R * 4)
      halo.addColorStop(0, '#fff6c985')
      halo.addColorStop(1, '#ffc87900')
      p.dot([x, y], 4 * R, halo)
    }
    p.dot([x, y], R, day ? light.sun : '#fff4c1')
    c.restore()
    if (!day && p.labels) {
      if (s.refraction && Math.abs(trueAlt) < 1.2) {
        p.tag('True centre', [x + R + 67, horizon - trueAlt * scale], plum)
        c.setLineDash([5, 6])
        p.dot([x, horizon - trueAlt * scale], R, 'transparent', paper)
        c.setLineDash([])
      }
      if (!s.compare || h > 180) p.tag('Sea horizon', [w * 0.16, horizon + 22])
      p.tag('Ideal solar clock · ' + clock(43200 + a.H), [w * (s.compare && w < 520 ? 0.7 : 0.5), 26])
      const u = w * 0.18,
        l = w * 0.64,
        t = h * 0.94
      p.line(
        [
          [u, t],
          [u + l, t],
        ],
        paper,
        2,
      )
      for (const [event, color] of [
        [a.clear, paper],
        [a.air, '#ffcc88'],
      ] as const)
        if (isFinite(event))
          p.dot([u + l * (0.5 + ((event - a.base) * (set ? 1 : -1)) / 1800), t], 5, color)
      p.dot([u + l * (0.5 + s.clock / 1800), t], 7, plum, paper)
    }
  } else {
    const eye: P = [w * 0.18, h * 0.65],
      dx = w * 0.64
    p.fill('#e9f3f6')
    c.fillStyle = '#92c2c5'
    c.beginPath()
    c.moveTo(0, h)
    c.lineTo(0, h * 0.69)
    c.quadraticCurveTo(w * 0.27, h * 0.53, w, h * 1.1)
    c.lineTo(w, h)
    c.fill()
    if (day) {
      const parcel: P = [w * 0.38, h * 0.29],
        sun: P = [w * 0.85, h * (0.51 - s.sun * 0.005)]
      p.dot(sun, 17, light.sun, plum)
      p.path([sun, eye], plum)
      if (s.air) {
        p.path([sun, parcel, eye], teal)
        p.dot(parcel, 5, teal)
        p.tag('Air parcel', [parcel[0], parcel[1] - 22])
      }
      p.tag('Direct', [w * 0.62, h * 0.58], plum)
    } else {
      const mag = h * Math.min(0.22, 0.23 / Math.max(0.1, Math.abs(trueAlt), Math.abs(apparent))),
        m = -trueAlt * mag,
        dy = -lift * mag
      const curve = seq(61, (i) => {
        const u = i / 60
        return [eye[0] + u * dx, eye[1] + m * u + (dy * (1 - Math.exp(-7 * u))) / 7] as P
      })
      const pos = add(eye, [dx, m]),
        virtual = add(eye, [dx, m + dy])
      p.line([eye, [w * 0.9, eye[1]]], ink, 1, [2, 4])
      if (s.step !== 1) p.line([eye, virtual], teal, 2, [7, 6])
      p.line([eye, pos], ink, 1, [2, 5])
      p.line(curve.reverse(), plum, 2.5, [], true)
      p.dot(pos, 11, '#ffc374', plum)
      p.dot(virtual, 10, 'transparent', teal)
      p.tag('True Sun', [pos[0], pos[1] + 29], plum)
      if (s.refraction) p.tag('Apparent', [virtual[0], virtual[1] - 25], teal)
      p.tag('Stratified air · angles enlarged', [w * 0.5, h * 0.09])
    }
    p.dot(eye, 6, teal)
    p.tag('Eye', day ? [eye[0] - 32, eye[1] - 15] : [eye[0], eye[1] + 28])
  }
  if (day) {
    for (let j = 0; j < 2; j++) {
      const left = w * (j ? 0.53 : 0.09),
        l = w * 0.38,
        y = h * 0.96
      p.box(left, y - h * 0.23, l, h * 0.24, '#152336de')
      light.power.forEach(({ w: wave, direct, scattered }, i) => {
        const val = j ? direct : scattered * 3
        c.fillStyle = tint(wave)
        c.fillRect(left + l * 0.06 + (i * l * 0.88) / 61, y, (l * 0.88) / 61 + 1, -h * 0.13 * val)
      })
      p.tag(j ? 'Direct beam' : 'Sky patch ×3', [left + l / 2, y - h * 0.18], paper, 'transparent')
    }
    p.desc = s.air ? 'Air path ' + fmt(light.mass) + ' × vertical' : 'No scattered skylight'
    p.detail =
      '450 nm direct ' +
      fmt(light.power[10].direct * 100) +
      '% · 650 nm ' +
      fmt(light.power[50].direct * 100) +
      '% · disc enlarged'
  } else {
    p.desc =
      (a.visible ? 'Rim visible' : 'Below horizon') +
      ' · ' +
      (!s.refraction && Number.isFinite(a.clear)
        ? 'Geometric time'
        : Number.isFinite(a.shift)
          ? fmt(a.shift, 0) + ' s ' + (set ? 'later' : 'earlier')
          : 'No paired crossing')
    p.detail =
      'Centre ' +
      fmt(a.altitude * 60, 1) +
      '′ · apparent ' +
      fmt(a.apparent * 60, 1) +
      '′ · air ' +
      clock(43200 + (set ? 1 : -1) * a.air) +
      ' / off ' +
      clock(43200 + (set ? 1 : -1) * a.clear)
  }
}
function clock(seconds: number) {
  return isFinite(seconds) ? new Date(Math.round(seconds) * 1000).toISOString().slice(11, 19) : '—'
}
const maps = new Map<string, ReturnType<typeof fan>>()
function mirage(p: Pad) {
  const { s, w, h, c } = p,
    sea = p.id === 'C4',
    key = [sea, s.eye, s.inversion, s.km, s.profile, s.roadEye, s.heat, s.layer, s.advance].join()
  if (!maps.has(key)) {
    if (maps.size >= 36) maps.delete(maps.keys().next().value!)
    maps.set(key, fan(s, sea))
  }
  const { rays, roots, span } = maps.get(key)!,
    selected = airPath(s, sea, s.look * 0.001, true)
  const eye = sea ? s.eye : s.roadEye,
    range = sea ? s.km * 1000 : 1100 - s.advance
  const horizon = h * (sea ? 0.584 : 0.5),
    px = sea ? h / 0.013 : h / 0.17
  if (!p.trace) {
    p.photo(sea ? 'sea' : 'road', sea ? 0.584 : 0.5, sea ? 0.584 : 0.5, sea ? 1 : 1 + s.advance / 600)
    const im = pictures.get(sea ? 'vessel' : 'road')
    if (im?.naturalWidth) {
      const sw = im.width,
        sh = im.height,
        W = Math.min(0.82 * w, (px * 118) / range)
      if (sea) {
        const dips = rays.filter((r) => r.ground).map((r) => r.a)
        const boundary = horizon - px * Math.max(...dips)
        if (isFinite(boundary) && boundary > horizon) {
          c.fillStyle = '#cde3f5'
          c.fillRect(0, horizon - 2, w, boundary - horizon + 2)
        }
      }
      for (let j = 1; j < rays.length; j++) {
        const r = rays[j],
          before = rays[j - 1],
          y = horizon - r.a * px,
          dh = (px * span) / (rays.length - 1)
        if (r.ground || y > h || y < -dh) continue
        if (sea) {
          if (r.z < 0 || r.z >= 30) continue
          const sy = sh * (1 - r.z / 30),
            sy0 = sh * (1 - before.z / 30),
            inv = sy > sy0
          c.save()
          c.translate((w - W) / 2, inv ? y + dh : y)
          if (inv) c.scale(1, -1)
          c.drawImage(
            im,
            0,
            clamp(Math.min(sy, sy0), 0, sh - 1),
            sw,
            Math.max(1, Math.abs(sy0 - sy)),
            0,
            0,
            W,
            dh + 0.7,
          )
          c.restore()
        } else if (r.turn && r.m > 0) {
          const width = Math.min(
            w * 0.68,
            Math.max(0, (horizon - r.a * px - horizon) * 8 + range * 0.04),
          )
          const sy = sh * (0.5 - r.m * 1.3)
          c.globalAlpha = clamp(0.35 + r.m * 80)
          c.drawImage(im, sw / 2 - 24, sy, 48, 1, (w - width) / 2, y, width, dh + 1)
          c.globalAlpha = 1
        }
      }
    } else p.missing = true
    const q: P = [w / 2, horizon - s.look * 0.001 * px]
    if (p.labels) {
      p.dot(q, 7, 'transparent', paper)
      p.dot(q, 2, teal)
    }
    p.tag(sea ? s.km + ' km · sea level' : 'Surface ' + (25 + s.heat) + ' °C · dry asphalt', [
      w * 0.23,
      h * 0.9,
    ])
  } else {
    p.fill('#edf4f5')
    const left = 0.085 * w,
      L = 0.68 * w,
      base = 0.73 * h,
      k = h / (sea ? 61 : Math.max(10, range * 0.011))
    const f = ([x, y]: P): P => [left + (L * x) / range, base - k * y]
    const terrain = seq(81, (j) => {
      let x = (range * j) / 80
      return f([x, sea ? (-x * x) / 12742000 : 0])
    })
    p.line(terrain, sea ? teal : '#705c4e', 3)
    const observer = f([0, eye])
    const others = sea ? roots : [-0.009, -0.007, -0.004, 0]
    for (let a of others) {
      const points = airPath(s, sea, a, true).points.map(f).reverse()
      p.line(points, teal, 1.6, [], true)
    }
    if (s.step !== 1)
      p.line([observer, f([range, eye + range * Math.tan(selected.a)])], ink, 1.4, [7, 5])
    const pts = selected.points.map(f).reverse()
    p.line(s.step === 1 ? pts.slice(0, Math.ceil(pts.length / 2)) : pts, plum, 2.8, [], true)
    p.dot(observer, 6, ink)
    p.tag('Eye', [observer[0], observer[1] + 28])
    p.tag('Height ×' + fmt((k * range) / L, 0) + ' · ' + (sea ? s.km + ' km' : range + ' m'), [
      w * 0.36,
      h * 0.09,
    ])
    if (sea) p.line([terrain[80], add(terrain[80], [0, -30 * k])], ink, 5)
    const top = sea ? 36 : 3
    for (let j = 0; j < 2; j++) {
      const pts = seq(101, (i) => {
        const { n, temp } = profile(s, sea, (i * top) / 100)
        return [
          w * (0.8 + 0.15 * (j ? clamp((n - 1.0002) / 0.0001) : temp / 85)),
          h * (0.76 - i * 0.0053),
        ] as P
      })
      p.line(pts, j ? teal : plum, 2)
    }
    p.tag('T · n', [w * 0.89, h * 0.15])
    const z = profile(s, sea, 0)
    p.tag(fmt(z.temp, 0) + ' °C · ' + fmt(z.n, 6), [w * 0.81, h * 0.89], teal)
    if (w > 540) p.tag('Selected ray', [w * 0.68, h * 0.1], plum)
  }
  p.desc = sea
    ? roots.length > 1
      ? 'Superior mirage · ' + roots.length + ' paths'
      : s.profile === 1
        ? 'Looming · upright'
        : s.profile === 0
          ? 'Neutral · upright'
          : 'One resolved path'
    : selected.ground
      ? 'Ray meets the road'
      : selected.turn
        ? 'Sky ray turns above the road'
        : 'Direct sightline'
  p.detail = sea
    ? '12 m mark · ' + roots.map((a) => fmt(a * 1000, 2)).join(' / ') + ' mrad'
    : 'Eye ' + fmt(eye) + ' m · ' + fmt(s.look) + ' mrad · ' + fmt(selected.x, 0) + ' m traced'
}
function night(p: Pad) {
  const { c, w, h, s } = p,
    pair = p.id === 'C6',
    t = s.time
  p.photo('night', 0.76, 0.83)
  for (let i = 0; i < 175; i++) {
    const x = w * ((i * 0.751417) % 1),
      y = h * 0.71 * ((i * i * 0.3711) % 1)
    p.dot([x, y], i % 6 === 0 ? 1 : 0.6, '#eff6ff9d')
  }
  const star = series(s, t, 0),
    planet = series(s, t, s.size)
  for (let j = 0; j < (pair ? 2 : 1); j++) {
    const x = w * (pair ? (s.compare ? (j ? 0.78 : 0.43) : j ? 0.69 : 0.31) : 0.5),
      y =
        h * 0.45 - Math.min(h * 0.0034, Math.max(0, h * 0.45 - (p.trace ? 86 : 42)) / 85) * s.elevation,
      u: P = [x, y]
    const signal = flux(t, s, j ? s.size : 0)
    const glow = c.createRadialGradient(...u, 0, ...u, 24)
    glow.addColorStop(0, '#ffffff')
    glow.addColorStop(0.26, '#bfe2ff66')
    glow.addColorStop(1, '#80c1ff00')
    c.globalAlpha = clamp(signal * 0.72)
    p.dot(u, 24, glow)
    p.dot(u, 3.1, paper)
    c.globalAlpha = 1
    p.tag(
      (j ? 'Planet' : 'Star') + (s.compare && w < 440 ? '' : ' · ' + fmt(signal, 2) + ' ×'),
      [x, y - 39],
      j ? plum : teal,
    )
    if (p.trace) {
      const eye: P = [x, h * 0.68],
        Y = h * 0.51
      for (let i = -1; i <= 1; i++)
        p.path(
          [u, [x + i * 19 + (8 * Math.sin(t * 2 + i) * s.strength) / 100, Y], eye],
          i ? '#c9d4df' : '#ffda93',
        )
      p.dot(eye, 5, paper)
      for (let i = 0; i < 3; i++)
        p.line(
          seq(65, (k) => [
            x - w * 0.15 + (k * w * 0.3) / 64,
            Y + 7 * i + Math.sin(k * 0.23 + i + t * 2) * s.strength * 0.05,
          ]),
          '#70cddd99',
          1.8,
        )
      if (j) {
        const center: P = [w * 0.89, h * 0.33]
        p.dot(center, 31, '#112444be', paper)
        for (let k = 0; k < 64; k++)
          p.dot(
            add(center, dir(k * 2.399963), s.size * 0.46 * Math.sqrt((k + 0.5) / 64)),
            1.5,
            '#ffcc91',
          )
        p.tag('Enlarged disc', [w * 0.88, h * 0.5])
      }
    }
  }
  const x = 0.08 * w,
    y = h * 0.846,
    L = w * 0.84
  p.box(x - 10, h * 0.725, L + 20, h * 0.245, '#081427e0', 12)
  p.line(
    [
      [x, y],
      [x + L, y],
    ],
    '#aec6d2',
    1,
    [4, 4],
  )
  for (let j = 0; j < (pair ? 2 : 1); j++)
    p.line(
      (j ? planet : star).y.map((v, i) => [x + (L * i) / 120, y - (v - 1) * h * 0.17]),
      j ? '#ffbea3' : '#84e2ec',
      2.1,
      j ? [6, 3] : [],
    )
  p.tag(
    h < 180 ? '6 s' : '6 s · relative flux',
    [h < 180 ? w * 0.07 : w * 0.2, h * 0.76],
    paper,
    'transparent',
  )
  if (p.trace) p.tag('Illustrative turbulence', [w * 0.5, h * 0.072])
  p.desc = pair
    ? planet.sd < star.sd * 0.98
      ? 'Planet steadier'
      : 'Similar variability'
    : s.strength
      ? 'Star brightness varies'
      : 'Steady intensity'
  p.detail =
    'Star σ/mean ' +
    fmt(star.sd * 100, 2) +
    '%' +
    (pair ? ' · planet ' + fmt(planet.sd * 100, 2) + '%' : ' · seed ' + s.seed)
}
