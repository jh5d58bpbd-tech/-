import { BufferGeometry, CanvasTexture, CircleGeometry, DepthTexture, FloatType, Float32BufferAttribute, Group, InstancedBufferAttribute, InstancedMesh, Frustum, Matrix4, Mesh, OrthographicCamera, PlaneGeometry, Quaternion, Scene, ShaderMaterial, Vector3, WebGLRenderTarget } from 'three'
import type { PerspectiveCamera, WebGLRenderer } from 'three'
import { DoubleSide } from 'three'
import { COMMON, U, light, neon } from './material'
import { MAKE, orbit } from './forms'
import { Crowd } from './crowd'
import type { Item } from './crowd'
import { Sculpt } from './sculpt'
import { faceTexture, filigreeTexture, noiseTexture } from './bakes'
import { stone, water } from './ground'
import type { Physics } from '../game/physics'

/** 神域零区の配置図。+z が門、-z が神殿。単位はメートル */
export const PLACE = { start: new Vector3(0, 0.1, 54), arena: new Vector3(0, 0, -34), arenaR: 23, altar: new Vector3(0, 4.5, -70), foes: [[0.5, 0, 17], [-30, 0, 24], [-41, 0, 3], [29, 0, 12], [47, 3.2, 12], [-9, 0, -33], [9, 0, -33], [0, 0, -46]] as [number, number, number][], arenaFrom: 5 }

const signTexture = () => {
  const c = document.createElement('canvas'), W = 128, H = 512; c.width = W * 8; c.height = H; const g = c.getContext('2d')!; g.fillStyle = '#000'; g.fillRect(0, 0, c.width, H); g.textAlign = 'center'; g.textBaseline = 'middle'
  const pass = (color: string, blur: number, f: () => void) => { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = g.strokeStyle = color; g.shadowColor = color; g.shadowBlur = blur; f(); g.restore() }
  ;['夜光', '夢遊', '月輪', '無限', '電々', '蓮華', '神楽', '零'].forEach((w, i) => { const x = i * W + W / 2, draw = () => { g.font = '100px Kagura, serif'; [...w].forEach((ch, j) => g.fillText(ch, x, w.length === 1 ? 180 : 92 + j * 122)); g.lineWidth = 3; for (let r = 0; r < 3; r++) { g.beginPath(); for (let a = 0; a <= 120; a++) { const t = (a / 120) * Math.PI * 2, R = 44 - r * 13 + (6 - r) * Math.cos(t * (6 + r * 2 + (i % 3))); g.lineTo(x + Math.cos(t) * R, 372 + Math.sin(t) * R) } g.stroke() } for (let b = 0; b < 5; b++) g.fillRect(i * W + 26, 446 + b * 11, 20 + ((i * 37 + b * 53) % 58), 4) }; pass('#0f0', 18, draw); pass('#f00', 0, draw) })
  const t = new CanvasTexture(c); t.anisotropy = 4; return t
}

/** 作る順。最初に歩ける所と題字に映る物が先、残りは遊びながら足していく */
const FIRST = ['torii', 'lantern', 'fence', 'ward', 'temple', 'pagoda', 'megalith'], REST = ['folk', 'folk2', 'bridge', 'lotus', 'coral', 'coral2', 'sign', 'stupa', 'spiral', 'stone', 'jelly']
/** 導きの道。敵や神殿まで歩ける点のつながり */
export const WAY: Record<string, [number, number, number, string]> = { a: [0, 50, 0, 'b'], b: [0, 24, 0, 'ac'], c: [0, 11, 0, 'bdwe'], d: [0, -6, 0, 'cf'], f: [0, -15, 0, 'dg'], g: [0, -34, 0, 'fh'], h: [0, -54, 0, 'gi'], i: [0, -61, 0.1, 'hj'], j: [0, -69, 4.5, 'i'], w: [-14, 11, 0, 'cxz'], x: [-20.5, 19.5, 0, 'wy'], y: [-30, 24, 0, 'x'], z: [-20.5, 4.5, 0, 'wv'], v: [-32, -1, 0, 'zu'], u: [-41, 3, 0, 'v'], e: [14, 11, 0, 'ck'], k: [25, 12, 0, 'el'], l: [34, 12, 0, 'km'], m: [43, 12, 3.2, 'ln'], n: [47, 12, 3.2, 'm'] }

export class Stage {
  crowds: Crowd[] = []; private L: Record<string, Item[]> = {}; private mat = neon({ inst: true }); private queue: string[] = []; lod = 46; keep = 1; folkK = 1; floorLow = stone(true); private rt: WebGLRenderTarget | null = null; private fr = new Frustum(); private pv = new Matrix4()
  
  group = new Group(); floor = stone(); mist: InstancedMesh; rings: Mesh[] = []; beacon: Mesh; barrier: Mesh
  constructor(scene: Scene, ph: Physics, r3: WebGLRenderer) {
    U.uSign.value = signTexture(); U.uNoi.value = noiseTexture(); U.uFil.value = filigreeTexture(r3); U.uFace.value = faceTexture()
    let seed = 7731; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, r = (a: number, b: number) => a + R() * (b - a)
    const L = this.L
    const add = (k: string, x: number, y: number, z: number, s = 1, ry = 0, o: { sx?: number; rz?: number; hit?: boolean; hue?: number } = {}) => {
      const m = new Matrix4().makeTranslation(x, y, z).multiply(new Matrix4().makeRotationY(ry)).multiply(new Matrix4().makeRotationZ(o.rz ?? 0)).multiply(new Matrix4().makeScale(s * (o.sx ?? 1), s, s))
      const far = Math.abs(x) > 62 || z < -96 || z > 70; (L[k] ??= []).push([m, [o.hue ?? R(), R(), R(), 1]])
      if (o.hit === false || far) return
      const c = (rad: number, h: number, dx = 0) => ph.cylinder(x + dx * Math.cos(ry), y + h / 2, z - dx * Math.sin(ry), rad, h)
      if (k === 'torii') { c(s * 0.75, 13 * s, s * 10.5); c(s * 0.75, 13 * s, -s * 10.5) } else if (k === 'lantern') c(0.55 * s, 3 * s); else if (k === 'ward') ph.box(x, y + 5, z, 1.2 * s, 5, 1.2 * s, ry); else if (k === 'fence') ph.box(x, y + 1.5, z, 2 * s, 1.5, 0.25, ry)
      else if (k === 'pagoda') ph.box(x, y + 10, z, 7 * s, 10, 7 * s, ry); else if (k === 'megalith') ph.box(x, y + 10, z, 10.6 * s, 10, 10.6 * s, ry); else if (k === 'spiral') c(8.4 * s, 20); else if (k === 'stupa') c(9.6 * s, 14 * s); else if (k.startsWith('coral')) c(0.8 * s, 5 * s)
    }
    // 参道：大鳥居、連なる小鳥居、灯籠
    add('torii', 0, 0, 45, 1.02, 0, { hue: 0.1 }); for (const z of [36, 30, 24, 18, 12, 6]) add('torii', 0, 0, z, 0.66, 0, { hue: 0.1 }); add('torii', 0, 0, -9.5, 1.75, 0, { hue: 0.1 })
    for (let z = 52; z > -4; z -= 7) for (const s of [-1, 1]) if (Math.abs(z - 10) > 5) add('lantern', s * 8.4, 0, z, 1, 0.5)
    for (let z = 58; z > -6; z -= 4) for (const s of [-1, 1]) if (Math.abs(z - 11) > 6) add('fence', s * 10.2, 0, z, 1, Math.PI / 2)
    // 西：蓮の庭
    ph.arch(-34, 12, 11, 1.9, 1.7); add('bridge', -34, 0, 12, 1, 0, { hit: false })
    for (const [x, z, s] of [[-27, 17, 0.42], [-40, 18, 0.5], [-29, 5, 0.36], [-42, 7, 0.34], [-36, 20, 0.28], [-33, 3, 0.3]]) add('lotus', x, -0.05, z, s, R() * 6, { hit: false })
    for (const [x, z, s] of [[-50, 12, 1.15], [-19, 26, 0.95], [-46, 27, 1.2], [-17, -1, 0.9], [-50, -3, 1], [-30, 29, 0.85]]) add(R() < 0.5 ? 'coral' : 'coral2', x, 0, z, s, R() * 6)
    for (const [x, z] of [[-23, 1], [-23, 23], [-45, 1], [-47, 21]]) add('lantern', x, 0, z, 1.1, R())
    add('stupa', -52, 0, -22, 0.95); add('pagoda', -34, 0, -20, 0.62, 0.1); add('spiral', -58, 0, 44, 0.9); add('pagoda', -40, 0, 48, 0.86, 0.2); add('megalith', -21, 0, 50, 0.56); add('stupa', -62, 0, 14, 0.7)
    // 東：夜光の裏通りと、階段の上の高台
    add('megalith', 23, 0, 34, 0.66, 0.02); add('megalith', 38, 0, 36, 0.72, 0.05); add('pagoda', 22, 0, 52, 0.7); add('megalith', 25, 0, -13.5, 0.62); add('pagoda', 40, 0, -14, 0.72, 0.1); add('spiral', 56, 0, 30, 0.85); add('stupa', 60, 0, -10, 0.8)
    for (const [x, y, z, sx] of [[18.5, 7, 26.6, 1], [26, 10, 26.4, 1], [33, 6.4, 27.6, -1], [40, 9.6, 27.8, 1], [20, 8, -6.2, 1], [29, 11, -6.4, -1], [36, 6.6, -7, 1], [44, 8.4, -7.2, -1]]) add('sign', x, y, z, 0.82, z > 0 ? Math.PI / 2 : -Math.PI / 2, { sx, hit: false })
    for (const [x, z] of [[16, 21], [16, 1], [33, 21.5], [33, 0]]) add('lantern', x, 0, z, 1.05, R()); add('pagoda', 56, 3.2, 12, 0.5, 0.4, { hue: 0.2 }); add('coral2', 46, 3.2, 20, 0.6); add('coral', 46, 3.2, 4, 0.62)
    // 奥：曼荼羅の広場を結界柱で囲む
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + Math.PI / 12, x = Math.sin(a) * 25, z = -34 + Math.cos(a) * 25; if (Math.abs(x) > 8) add('ward', x, 0, z, 1, -a) }
    for (const s of [-1, 1]) { add('pagoda', s * 36, 0, -52, 0.95, s * 0.2); add('megalith', s * 47, 0, -38, 0.78, 0.1); add('coral', s * 17, 4.5, -72, 0.8); add('lantern', s * 8, 4.5, -68, 1.25); add('lantern', s * 14, 4.5, -68, 1.25); add('ward', s * 12.6, 0, -58.5, 0.8); add('stupa', s * 34, 0, -80, 0.8) }
    add('temple', 0, 4.5, -83, 1, 0, { hit: false, hue: 0.1 }); ph.box(0, 9, -83, 13, 5, 5.4, 0)
    for (let i = 0; i < 8; i++) for (const s of [-1, 1]) ph.cylinder(-12.3 + (i * 24.6) / 7, 8, -83 + s * 5.5, 0.5, 7)
    // 遠景：霧の底から立ち上がる街。奥の正面は曼荼羅のために空ける
    for (let i = 0; i < 74; i++) { const a = (i / 74) * Math.PI * 2 + r(-0.03, 0.03), q = r(92, 215), x = Math.sin(a) * q, z = -8 + Math.cos(a) * q * 1.05; if (z < -90 && Math.abs(x) < 52) continue; const k = ['megalith', 'pagoda', 'spiral', 'stupa', 'megalith'][Math.floor(R() * 5)]; add(k, x, r(-44, -16), z, r(1.1, 2.1), R() * 3) }
    for (const [x, z, s] of [[-66, -118, 1.7], [68, -122, 1.8], [-46, -150, 1.3], [50, -156, 1.4]]) add('pagoda', x, -26, z, s, 0.3)
    for (let i = 0; i < 26; i++) { const a = R() * 6.28, q = r(26, 90); add('stone', Math.sin(a) * q, r(9, 40), -10 + Math.cos(a) * q, r(0.4, 1.7), R() * 6, { rz: R() * 3, hit: false }) }
    for (let i = 0; i < 18; i++) { const a = R() * 6.28, q = r(20, 70); add('jelly', Math.sin(a) * q, r(9, 26), -8 + Math.cos(a) * q, r(0.4, 1), R() * 6, { hit: false }) }
    // 灯を持って神殿へ向かう、思い出の人影。通り道の外側だけに置く
    const walk = (x: number, z: number, ry: number, y = 0) => add(R() < 0.45 ? 'folk2' : 'folk', x + r(-0.8, 0.8), y, z + r(-1.4, 1.4), r(0.72, 1.08), ry + r(-0.4, 0.4), { hit: false })
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) walk(s * r(12, 14.5), 50 - i * 6.4, Math.PI); for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.28; if (Math.abs(Math.sin(a)) > 0.3) walk(Math.sin(a) * 28.5, -34 + Math.cos(a) * 28, a + Math.PI) } for (const s of [-1, 1]) for (let i = 0; i < 5; i++) walk(s * (5 + i * 2.4), -72.5, 0, 4.5); for (const [x, z] of [[-46, 13], [-47, 9], [-27, -6], [-38, 25], [22, 22], [30, 20], [38, 2], [27, 1]]) walk(x, z, R() * 6)
    this.queue = [...FIRST, ...REST]

    // 石の地面、段、縁
    const P: number[] = [], N: number[] = [], K: number[] = [], quad = (a: Vector3, b: Vector3, c: Vector3, d: Vector3, k = 0) => { const n = new Vector3().crossVectors(b.clone().sub(a), d.clone().sub(a)).normalize(); for (const v of [a, b, c, a, c, d]) { P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z); K.push(k) } }
    const V = (x: number, y: number, z: number) => new Vector3(x, y, z)
    const slab = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, k = 0) => { quad(V(x0, y1, z1), V(x1, y1, z1), V(x1, y1, z0), V(x0, y1, z0), k); quad(V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1), k); quad(V(x1, y0, z0), V(x0, y0, z0), V(x0, y1, z0), V(x1, y1, z0), k); quad(V(x0, y0, z0), V(x0, y0, z1), V(x0, y1, z1), V(x0, y1, z0), k); quad(V(x1, y0, z1), V(x1, y0, z0), V(x1, y1, z0), V(x1, y1, z1), k) }
    const solid = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, k = 0) => { slab(x0, x1, y0, y1, z0, z1, k); ph.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, 0) }
    solid(-70, 66, -14, 0, -66, 66); solid(-44, 44, -14, 4.5, -96, -65.4, 1)
    for (let i = 0; i < 15; i++) solid(-11, 11, 0, 4.5 - i * 0.3, -65.4 + i * 0.5, -65.4 + (i + 1) * 0.5, i % 2)
    for (const s of [-1, 1]) solid(Math.min(s * 11, s * 12.2), Math.max(s * 11, s * 12.2), 0, 4.9, -65.4, -57.4, 1)
    solid(41, 66, 0, 3.2, 0, 25, 1); for (let i = 0; i < 10; i++) solid(41 - (i + 1) * 0.55, 41 - i * 0.55, 0, 3.2 - i * 0.32, 6, 18, i % 2)
    const fg = new BufferGeometry(); fg.setAttribute('position', new Float32BufferAttribute(P, 3)); fg.setAttribute('normal', new Float32BufferAttribute(N, 3)); fg.setAttribute('aK', new Float32BufferAttribute(K, 1)); const f = new Mesh(fg, this.floor); f.userData.floor = true; f.renderOrder = 2; this.group.add(f); const fl = new Mesh(fg, this.floorLow); fl.layers.set(1); this.group.add(fl)
    // 見えない境
    ph.box(-61, 10, 0, 1, 20, 100, 0); ph.box(61, 10, 0, 1, 20, 100, 0); ph.box(0, 10, 61, 70, 20, 1, 0); ph.box(0, 14, -91, 70, 20, 1, 0); for (const s of [-1, 1]) ph.box(s * 32, 10, -64.6, 19.8, 14, 0.8, 0), ph.box(s * 24, 12, -80, 1, 12, 16, 0)
    const pond = new Mesh(new CircleGeometry(1, 64), water()); pond.rotation.x = -Math.PI / 2; pond.scale.set(17, 13, 1); pond.position.set(-34, 0.05, 12); pond.renderOrder = 8; pond.userData.noMir = true; this.group.add(pond)

    // 大曼荼羅を囲む輪
    for (const [q, n, gold, z] of [[47, 48, true, -134]] as [number, number, boolean, number][]) { const m = new Mesh(orbit(q, n, gold), neon({ glow: 0.8 })); m.position.set(0, 45, z - 8); m.layers.enable(1); this.rings.push(m); this.group.add(m) }
    // 漂う霧と、斜めに差す光
    const n = 26, mg = new PlaneGeometry(1, 1), ai = new Float32Array(n * 4)
    this.mist = new InstancedMesh(mg, light({ vertexShader: `attribute vec4 aI; varying vec2 vU; varying float vF; varying vec4 vI; uniform float uTime; void main(){ vU=uv-.5; vI=aI; vec3 c=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz+vec3(sin(uTime*.07+aI.x*6.)*7.,sin(uTime*.05+aI.y*6.)*1.,0.); vec4 v=viewMatrix*vec4(c,1.); v.xy+=position.xy*vec2(aI.z*60.+30.,aI.w*8.+7.); vF=smoothstep(14.,44.,-v.z); gl_Position=projectionMatrix*v; }`, fragmentShader: `varying vec2 vU; varying float vF; varying vec4 vI; ${COMMON} void main(){ if(uMir>.5) discard; float d=length(vU*2.); float a=pow(max(0.,1.-d),1.6)*(.2+1.1*cloud(vU*vec2(5.,3.)+vI.x*40.+uTime*.03)); vec3 c=mix(uFogB,mix(uB,uC,step(.55,vI.y)),.4); gl_FragColor=vec4(c*a*vF*.17,1.); }` }), n)
    for (let i = 0; i < n; i++) { const a = R() * 6.28, q = i < 12 ? r(24, 60) : r(80, 170); this.mist.setMatrixAt(i, new Matrix4().makeTranslation(Math.sin(a) * q, i < 12 ? r(0.5, 3) : r(-10, 12), -14 + Math.cos(a) * q)); ai.set([R(), R(), R(), R()], i * 4) }
    mg.setAttribute('aI', new InstancedBufferAttribute(ai, 4)); this.mist.frustumCulled = false; this.mist.renderOrder = 20; this.mist.userData.noMir = true; this.group.add(this.mist)
    const shafts: [number, number, number, number, number][] = [[-14, -50, 26, 5, 0.12], [13, -52, 28, 6, -0.1], [0, -62, 34, 9, 0], [-30, 14, 24, 5, 0.16], [26, 10, 22, 5, -0.12], [5, 22, 20, 3.4, -0.14], [-5, 34, 22, 3.6, 0.12]], sg = new PlaneGeometry(1, 1)
    const sm = new InstancedMesh(sg, light({ side: DoubleSide, vertexShader: `varying vec2 vU; varying float vF; varying vec3 vC; void main(){ vU=uv; vec3 c=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz; vec3 e=cameraPosition-c; vec3 r=normalize(vec3(e.z,0.,-e.x)); vec3 up=(instanceMatrix*vec4(0.,1.,0.,0.)).xyz; float w=length((instanceMatrix*vec4(1.,0.,0.,0.)).xyz); vec3 p=c+r*position.x*w*(1.5-uv.y)+up*position.y; vF=smoothstep(3.,14.,length(e)); vC=c; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`, fragmentShader: `varying vec2 vU; varying float vF; varying vec3 vC; ${COMMON} void main(){ if(uMir>.5) discard; float x=abs(vU.x-.5)*2.; float a=pow(1.-x,2.)*smoothstep(0.,.25,vU.y)*smoothstep(1.,.45,vU.y); a*=.55+.6*tn(vec2(vU.x*7.+vC.x,vU.y*1.3+uTime*.13)); gl_FragColor=vec4(mix(uKey,uC,.5+.5*sin(vC.x))*a*vF*.13,1.); }` }), shafts.length)
    shafts.forEach(([x, z, h, w, t], i) => sm.setMatrixAt(i, new Matrix4().compose(new Vector3(x, h / 2 - 0.5, z), new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), t), new Vector3(w, h, 1)))); sm.frustumCulled = false; sm.renderOrder = 21; sm.userData.noMir = true; this.group.add(sm)
    // 鎮めたあとに立つ光の柱と、戦いの間だけ広場を閉じる結界
    const col = (rad: number, h: number, body: string) => { const p: number[] = [], u: number[] = [], id: number[] = [], S = 48; for (let i = 0; i <= S; i++) { const a = (i / S) * Math.PI * 2; for (const y of [0, 1]) { p.push(Math.sin(a) * rad, y * h, Math.cos(a) * rad); u.push(i / S, y) } } for (let i = 0; i < S; i++) id.push(i * 2, i * 2 + 2, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 1); const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(p, 3)); g.setAttribute('uv', new Float32BufferAttribute(u, 2)); g.setIndex(id); const m = new Mesh(g, light({ side: DoubleSide, uniforms: { uK: { value: 0 } }, vertexShader: 'varying vec2 vU; varying vec3 vW; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: `varying vec2 vU; varying vec3 vW; uniform float uK; ${COMMON} void main(){ if(uMir>.5||uK<.01) discard; ${body} }` })); m.renderOrder = 22; m.visible = false; m.userData.noMir = true; this.group.add(m); return m }
    this.beacon = col(1.5, 60, 'float a=pow(1.-vU.y,2.)*(.45+.55*sin(vU.x*50.+uTime*2.+vU.y*20.)); gl_FragColor=vec4(mix(uG,iris(vU.y*2.-uTime*.3),.35)*a*uK*.9,1.);'); this.beacon.position.copy(PLACE.altar)
    this.barrier = col(PLACE.arenaR + 0.6, 9, 'vec2 q=vec2(vU.x*96.,vU.y*6.); q.x+=step(1.,mod(q.y,2.))*.5; vec2 f=abs(fract(q)-.5); float e=smoothstep(.06,.0,abs(max(f.x*1.7+f.y,f.y*1.6)-.72)); float near=smoothstep(9.,1.,length(vW.xz-uHero.xz)); float a=(e*(.12+near)+.03)*pow(1.-vU.y,1.6); gl_FragColor=vec4(mix(uB,uC,vU.y+near*.5)*a*uK,1.);'); this.barrier.position.copy(PLACE.arena)
    scene.add(this.group)
  }
  /** 次の一種類を形にする。残りがあれば true。一度に作らないので、画面が止まらない */
  build(): boolean {
    const k = this.queue.shift(); if (!k) return false; const items = this.L[k]; if (!items) return this.queue.length > 0
    const human = k.startsWith('folk'), hi = MAKE[k](); Sculpt.lo = true; const lo = human ? hi : MAKE[k](); Sculpt.lo = false
    this.crowds.push(new Crowd(this.group, items, hi, lo, this.mat, neon({ inst: true, far: true, folk: human }), false)); return this.queue.length > 0
  }
  get waiting() { return this.queue.length }
  get firstLeft() { return this.queue.length - REST.length }
  /** 目に入る物だけを、距離に応じた細かさで並べ直す */
  arrange(cam: PerspectiveCamera, mirror: boolean, dt: number) {
    this.fr.setFromProjectionMatrix(this.pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const e = cam.position
    for (const c of this.crowds) { c.age = Math.min(1, c.age + dt * 0.7); c.low.uniforms.uIn.value = c.age; const human = c.low.uniforms.uFolk.value > 0; c.update(e, this.fr, human ? 0 : this.lod, mirror, human ? 1 : this.keep, human ? this.folkK : 1) }
  }
  update(t: number, open: number) { this.rings.forEach((m, i) => { m.rotation.z = t * [0.03, -0.022, -0.06][i] * (1 + open * 2); m.rotation.y = Math.sin(t * 0.11 + i) * 0.09; m.position.z = -142 }) }
  /** 動かない物の影を焼く。最初と、すべてが揃ったときの二回だけ */
  bakeShadow(r: WebGLRenderer, scene: Scene) {
    const S = 2048, rt = (this.rt ??= (() => { const t = new WebGLRenderTarget(S, S); t.depthTexture = new DepthTexture(S, S, FloatType); return t })())
    const c = new OrthographicCamera(-78, 78, 78, -78, 1, 260), d = U.uMoonD.value as Vector3; c.position.copy(d).multiplyScalar(130).add(new Vector3(0, 0, -14)); c.lookAt(0, 0, -14); c.updateMatrixWorld()
    const solid = new Set<unknown>(this.crowds.filter((e) => !e.low.uniforms.uFolk.value).map((e) => { e.all(); return e.mir })); const hide: { visible: boolean }[] = []; scene.traverse((o) => { if (o instanceof Mesh && !solid.has(o) && !o.userData.floor && o.visible) { hide.push(o); o.visible = false } })
    U.uSh.value = null; const m = new ShaderMaterial({ side: DoubleSide, vertexShader: `void main(){ vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\ngl_Position=projectionMatrix*modelViewMatrix*p; }`, fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }' }); scene.overrideMaterial = m
    const o = r.getRenderTarget(); r.setRenderTarget(rt); r.clear(); r.render(scene, c); r.setRenderTarget(o); scene.overrideMaterial = null; m.dispose(); hide.forEach((e) => { e.visible = true }); this.crowds.forEach((e) => e.done())
    U.uSh.value = rt.depthTexture; (U.uShM.value as Matrix4).multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)
  }
}
