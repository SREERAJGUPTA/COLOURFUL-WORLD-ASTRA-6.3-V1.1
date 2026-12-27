import { rad, clamp, seq, sum, xyz, waves, rgb, type Params, type P } from './light.ts'
const earth = 6371000
// Local flat coordinates above a tangent plane. Add the sea sag to obtain altitude.
export function profile(s: Params, sea: boolean, z: number) {
  if (!sea) {
    const v = -s.heat * 9e-7 * Math.exp(-Math.max(0, z) / s.layer)
    return { n: 1.00027 + v, g: -v / s.layer, temp: 25 - v / 9e-7 }
  }
  if (s.profile < 2)
    return {
      n: 1.00029 - s.profile * z * 1.25e-7,
      g: -s.profile * 1.25e-7,
      temp: 8 + s.profile * z * 0.14,
    }
  const u = Math.tanh((z - s.inversion) / 1.7)
  return { n: 1.00029 - 0.000006 * (1 + u), g: (-0.000006 * (1 - u * u)) / 1.7, temp: 8 + 6 * (1 + u) }
}
export function airPath(s: Params, sea: boolean, a: number, record = false, step = 1) {
  const limit = sea ? s.km * 1000 : 1100 - s.advance,
    curv = sea ? 1 / earth : 0
  let x = 0,
    y = sea ? s.eye : s.roadEye,
    m = Math.tan(a),
    z = y,
    ground = false,
    turn = false
  const points: P[] = record ? [[0, y]] : []
  while (x < limit) {
    const f = profile(s, sea, z),
      k = (f.g / f.n) * (1 + m * m) * (1 - m * x * curv)
    // Midpoint integration of y'' in horizontal distance. Bound altitude travel in thin layers.
    const h = Math.min(
      limit - x,
      step *
        Math.min(
          sea ? 100 : 16,
          (sea ? 0.24 : s.layer * 0.18) / (Math.abs(m + x * curv) + 1e-6),
          Math.sqrt((sea ? 0.05 : 0.004) / (Math.abs(k) + 1e-12)),
        ),
    )
    const v = m + (k * h) / 2,
      X = x + h / 2,
      g = profile(s, sea, y + (v * h) / 2 + (X * X * curv) / 2)
    const next = m + ((h * g.g) / g.n) * (1 + v * v) * (1 - v * X * curv)
    if (m < 0 && next >= 0) turn = true
    m = next
    y += v * h
    x += h
    z = y + (x * x * curv) / 2
    if (record) points.push([x, y])
    if (z <= 0) {
      ground = true
      break
    }
  }
  return { a, z, x, y, m, ground, turn, points }
}
export function fan(s: Params, sea: boolean, step = 1) {
  const n = sea ? 381 : 151,
    span = sea ? 0.013 : 0.024
  const rays = seq(n, (i) => airPath(s, sea, (i / (n - 1) - 0.5) * span, false, step))
  const roots: number[] = []
  for (let j = 1; j < n; j++) {
    let a = rays[j - 1],
      b = rays[j]
    if (!sea || a.ground || b.ground || (a.z - 12) * (b.z - 12) > 0) continue
    for (let k = 0; k < 14; k++) {
      const m = airPath(s, sea, (a.a + b.a) / 2, false, step)
      if ((m.z - 12) * (a.z - 12) > 0) a = m
      else b = m
    }
    if (!roots.length || Math.abs(roots.at(-1)! - a.a) > 1e-7) roots.push(a.a)
  }
  return { rays, roots, span }
}
export function solar(s: Params, set: boolean) {
  const lat = s.lat * rad,
    dec = s.dec * rad,
    a = Math.sin(lat) * Math.sin(dec),
    b = Math.cos(lat) * Math.cos(dec)
  const event = (arc: number) => (Math.acos((Math.sin((-arc / 60) * rad) - a) / b) / rad) * 240
  const clear = event(16),
    air = event(50),
    base = Number.isFinite(clear) ? clear : Number.isFinite(air) ? air : 21600
  const H = (set ? base : -base) + s.clock
  const altitude = Math.asin(clamp(a + b * Math.cos((H / 240) * rad), -1, 1)) / rad
  const lift = (s.refraction * 34) / 60
  return {
    clear,
    air,
    H,
    base,
    altitude,
    apparent: altitude + lift,
    shift: air - clear,
    visible: altitude + lift + 16 / 60 >= -1e-9,
  }
}
export function cell(scatter: number, absorb: number, length = 0.2) {
  const k = scatter + absorb,
    tau = k * length,
    T = Math.exp(-tau)
  const side = k ? (scatter / k) * (1 - T) * Math.exp(-k * 0.025) * 0.75 : 0
  return { tau, T, side }
}
export function chamber(s: Params, clear = false) {
  const content = clear ? 0 : s.concentration
  const mu = 0.015 + content * 0.01 * (s.particle ? 3 : 1.7 * (550 / s.wave) ** 4)
  return !clear && s.remove ? cell(0, 0) : cell(mu, 0.01)
}
export function sky(s: Params) {
  const e = s.sun * rad,
    H = 8400,
    R = earth
  const mass = (Math.sqrt((R * Math.sin(e)) ** 2 + 2 * R * H + H * H) - R * Math.sin(e)) / H
  const power = waves.map((w) => {
    const tau = s.air === 0 ? 0 : 0.1 * (550 / w) ** 4 + (s.air === 2 ? 0.13 : 0)
    const direct = Math.exp(-mass * tau)
    let scattered = 0
    for (let i = 0; i < 16; i++) {
      const h = (i + 0.5) / 16
      scattered += (Math.exp(-tau * (mass * (1 - h) + h * 1.4)) * tau * 1.4 * 0.75) / 16
    }
    return { w, direct, scattered }
  })
  const color = (k: 'direct' | 'scattered', gain: number) =>
    rgb(sum(power.map((p) => xyz(p.w).map((v) => p[k] * v))), gain)
  return { mass, power, sun: color('direct', 1.1), sky: color('scattered', 3.3) }
}
// Integrate frozen-flow Fourier modes over a common pupil and a uniform disc.
const cache = new Map<string, number[]>()
export function flux(t: number, s: Params, size: number) {
  const key = [size, s.correlation].join()
  if (!cache.has(key))
    cache.set(
      key,
      seq(12, (j) => {
        const k = s.correlation ? 0 : 0.14 + 0.047 * j
        let weight = 0
        for (let h = 0; h < 64; h++)
          weight += Math.cos(k * size * 0.5 * Math.sqrt((h + 0.5) / 64) * Math.cos(h * 2.399963))
        return ((weight / 64) * (1 + 2 * Math.cos(k * 1.2))) / 3
      }),
    )
  const gain = cache.get(key)!
  let r = 0
  for (let j = 0; j < 12; j++)
    r += gain[j] * Math.sin(t * (1.55 + j * 1.13 + j * j * 0.013) + s.seed * (j + 1) ** 1.7)
  return 1 + r * s.strength * 0.00075 * (0.34 + 0.66 * Math.exp(-s.elevation / 21))
}
export function series(s: Params, t: number, size: number) {
  const y = seq(121, (i) => flux(t - 6 + i / 20, s, size)),
    avg = y.reduce((a, b) => a + b) / y.length
  return { y, sd: Math.sqrt(y.reduce((a, b) => a + (b - avg) ** 2, 0) / y.length) / avg }
}
