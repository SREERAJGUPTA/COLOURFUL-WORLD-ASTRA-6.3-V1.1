import * as T from 'three'
import { type P, type Params, rad, rot, seq, type solveBench } from './light.ts'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
let renderer: T.WebGLRenderer | undefined,
  failed = false
export function resetGPU() {
  renderer?.dispose()
  renderer = undefined
  failed = false
}
export let notifyLoss = () => {}
export function onLoss(f: () => void) {
  notifyLoss = f
}
const glass = new T.ShaderMaterial({
  uniforms: { shutter: { value: 0 } },
  transparent: true,
  depthWrite: false,
  side: T.DoubleSide,
  vertexShader: `varying vec3 N; varying vec3 p;
void main(){N=normalize(normalMatrix*normal); p=position*vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz)); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `uniform float shutter;varying vec3 N;varying vec3 p;
void main(){
vec3 n=normalize(N); vec3 r=reflect(vec3(0.,0.,-1.),n);
float f=pow(1.-abs(n.z),2.4);
float u=(p.x*9.+p.y*4.+p.z*2.)/(1.+length(p)*4.)+r.x*.65;
float spec=smoothstep(.12,.34,cos(u*3.))*.24 + smoothstep(.96,1.,cos(u*7.+r.y*2.))*.48;
if(shutter!=0.){
 float dz=fwidth(gl_FragCoord.z);
 float dv=clamp(shutter*u,-2.*fwidth(u),2.*fwidth(u));
 if(dz<.0002){
 for(int i=1;i<=3;i++){
 float t=u+dv*(float(i)/3.-.5);
 spec+=smoothstep(.12,.34,cos(t*3.))*.24+smoothstep(.96,1.,cos(t*7.+r.y*2.))*.48;
 }
 spec*=.25;
 }
}
float strip=pow(abs(dot(n,normalize(vec3(-.4,.8,.45)))),18.);
vec3 col=mix(vec3(.18,.4,.5),vec3(.82,.95,.99),.45+.35*r.y+.2*sin(u*4.));
col+=spec+strip+f*.55;
gl_FragColor=vec4(col,.30+.45*f+.14*spec+.12*abs(r.x));
}`,
})
const metal = new T.MeshStandardMaterial({ color: 0xbcb9b7, metalness: 0.25, roughness: 0.32 })
const black = new T.MeshStandardMaterial({ color: 0x313741, metalness: 0.22, roughness: 0.27 })
const white = new T.MeshStandardMaterial({ color: 0xfdf8ef, roughness: 0.5 })
const lamp = new T.MeshBasicMaterial({ color: 0xfff4bf })
const rim = new T.LineBasicMaterial({ color: 0xeaffff, transparent: true, opacity: 0.82 })
const dark = new T.LineBasicMaterial({ color: 0x486072, transparent: true, opacity: 0.55 })
const cache = new Map<string, T.BufferGeometry>()
function geom(key: string, create: () => T.BufferGeometry) {
  if (!cache.has(key)) cache.set(key, create())
  return cache.get(key)!
}
const sphere = geom('drop', () => new T.SphereGeometry(1, 80, 48))
const cylinder = geom('cylinder', () => new T.CylinderGeometry(1, 1, 1, 96))
const box = geom('box', () => new RoundedBoxGeometry(1, 1, 1, 2, 0.035))
type Bench = ReturnType<typeof solveBench>['b']
export function projection(w: number, h: number, pair: boolean, top: boolean, zoom: number) {
  const scale = Math.min(w / (pair ? 0.627 : 0.62), h / (top ? 0.35 : 0.307)) * zoom
  const angle = rad * (pair ? -8 : -34),
    tilt = top ? 0 : rad * 43
  const cx = w * 0.423,
    cy = h * (top ? 0.455 : 0.54)
  const project = (p: P, z = 0): P => {
    const [x, y] = rot(p, angle)
    return [cx + scale * x, cy + scale * (y * Math.cos(tilt) - z * Math.sin(tilt))]
  }
  return { scale, angle, tilt, cx, cy, project }
}
type View = ReturnType<typeof projection>
export function studio(
  c: CanvasRenderingContext2D,
  w: number,
  h: number,
  v: View,
  s: Params,
  b?: Bench,
  mode = 'prism',
) {
  if (failed) return false
  try {
    if (!renderer) {
      renderer = new T.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      })
      renderer.domElement.addEventListener('webglcontextlost', (e) => {
        e.preventDefault()
        failed = true
        notifyLoss()
      })
      renderer.domElement.addEventListener('webglcontextrestored', () => {
        failed = false
        notifyLoss()
      })
    }
    const r = renderer,
      sc = new T.Scene(),
      g = new T.Group(),
      { cx, cy, scale, angle, tilt } = v
    glass.uniforms.shutter.value = s.shutter || 0
    const ratio = Math.min(1.5, devicePixelRatio, (s.active ? 940 : 1800) / w)
    if (r.domElement.width !== Math.floor(w * ratio) || r.domElement.height !== Math.floor(h * ratio))
      r.setSize(w * ratio, h * ratio, false)
    const camera = new T.OrthographicCamera(
      -cx / scale,
      (w - cx) / scale,
      cy / scale,
      (cy - h) / scale,
      0.001,
      20,
    )
    camera.position.z = 5
    const key = new T.DirectionalLight(0xfff4e8, 2.2),
      back = new T.DirectionalLight(0xe6faff, 2.4)
    key.position.set(-3, 4, 3)
    back.position.set(3, 2, -2)
    sc.add(g, key, back, new T.HemisphereLight(0xfffdf5, 0xb6bbcf, 1.64))
    g.rotation.set(-tilt, 0, -angle, 'XYZ')
    function mesh(
      geo: T.BufferGeometry,
      mat: T.Material,
      x: number,
      y: number,
      z: number,
      a = 1,
      b = 1,
      d = 1,
    ) {
      const o = new T.Mesh(geo, mat)
      o.position.set(x, -y, z)
      o.scale.set(a, b, d)
      g.add(o)
      return o
    }
    function disc(x: number, y: number, z: number, diam: number, depth: number, mat = metal) {
      const o = mesh(cylinder, mat, x, y, z, diam / 2, depth, diam / 2)
      o.rotation.x = Math.PI / 2
      return o
    }
    function lampAt(x: number, y: number, k = 1) {
      for (let [dx, len, size, mat] of [
        [-0.034, 0.052, 0.034, metal],
        [-0.061, 0.006, 0.035, black],
        [-0.008, 0.012, 0.028, black],
        [-0.001, 0.003, 0.021, metal],
        [0, 0.002, 0.014, lamp],
      ] as const) {
        const o = mesh(cylinder, mat, x + dx * k, y, 0, (size * k) / 2, len * k, (size * k) / 2)
        o.rotation.z = Math.PI / 2
      }
      for (let i = 0; i < 6; i++) {
        const o = mesh(
          cylinder,
          black,
          x - (0.049 + i * 0.0015) * k,
          y,
          0,
          0.0171 * k,
          0.00055 * k,
          0.0171 * k,
        )
        o.rotation.z = Math.PI / 2
      }
      disc(x - 0.032 * k, y, -0.028, 0.009, 0.04)
      disc(x - 0.032 * k, y, -0.048, 0.047, 0.007, black)
      disc(x - 0.032 * k, y, -0.045, 0.046, 0.004)
    }
    const temporary: T.BufferGeometry[] = []
    function prism(ps: P[]) {
      const sh = new T.Shape(ps.map(([x, y]) => new T.Vector2(x, -y)))
      const geo = new T.ExtrudeGeometry(sh, {
        depth: 0.072,
        bevelEnabled: true,
        bevelSegments: 3,
        bevelSize: 0.00085,
        bevelThickness: 0.001,
        steps: 1,
      })
      mesh(geo, glass, 0, 0, -0.036)
      const edges = new T.EdgesGeometry(geo, 12)
      const edge = new T.LineSegments(edges, rim)
      edge.position.z = -0.036
      g.add(edge)
      const border = new T.EdgesGeometry(geo, 26),
        ink = new T.LineSegments(border, dark)
      ink.position.z = -0.036
      g.add(ink)
      temporary.push(geo, edges, border)
    }
    if (b) {
      disc(0, 0, -0.047, 0.171, 0.009, black)
      disc(0, 0, -0.042, 0.172, 0.007)
      disc(0, 0, -0.038, 0.16, 0.002, white)
      prism(b.first)
      lampAt(...b.source)
      if (b.pair && !s.remove) {
        const x = b.second.reduce((a, p) => a + p[0], 0) / 3,
          y = b.second.reduce((a, p) => a + p[1], 0) / 3
        mesh(box, metal, x, y, -0.044, 0.133, 0.12, 0.012).rotation.z = -s.twist * rad
        prism(b.second)
      }
      const [x, y] = b.screen,
        a = Math.atan2(b.axis[1], b.axis[0])
      mesh(box, metal, x, y, -0.046, 0.034, 0.197, 0.009).rotation.z = -a
      mesh(box, white, x, y, 0.018, 0.005, 0.184, 0.12).rotation.z = -a
    } else if (mode === 'drop') {
      mesh(sphere, glass, 0, 0, 0)
    } else
      for (let j = 0; j < 2; j++) {
        const y = j ? 0.072 : -0.072
        lampAt(-0.139, y, 0.92)
        mesh(box, black, 0, y, -0.049, 0.254, 0.093, 0.006)
        if (!j || !s.remove) {
          mesh(box, glass, 0, y, 0, 0.2, 0.066, 0.084)
          const outline = new T.LineSegments(
            geom('cellEdges', () => new T.EdgesGeometry(new T.BoxGeometry(0.2, 0.066, 0.084))),
            rim,
          )
          outline.position.y = -y
          g.add(outline)
        }
        mesh(box, white, 0.15, y, 0, 0.005, 0.075, 0.09)
      }
    r.render(sc, camera)
    c.drawImage(r.domElement, 0, 0, w, h)
    temporary.forEach((t) => t.dispose())
    return true
  } catch (e) {
    console.warn('Scientific fallback', e)
    failed = true
    return false
  }
}
