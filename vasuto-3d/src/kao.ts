import { BufferGeometry, Color, Mesh, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, Vector4, WebGLRenderer } from 'three'
import { loadPerson } from './actors/people'
import { Rig } from './actors/rig'
import type { Pose } from './actors/rig'
import { STYLE, SEE, TURN, cadence, cadence4, gait, gait4, ground, lookback, seat, seeoff } from './actors/gait'
import { moves, sample } from './actors/moves'
import { CAT, DOG } from './actors/poses'
import { CAST, MATES } from './game/cast'
import { U } from './world/material'
import { applyTone } from './world/palette'
import { noiseTexture } from './world/noise'
import font from './font/kaisei.woff2'

/** 人物だけを、設定画と同じ角度で見くらべる一枚。ゲームと同じ体、同じ質感を使う */
const pics = import.meta.glob<string>('./kao/*.webp', { query: '?url', import: 'default', eager: true })
const ALL = [...CAST.map((c) => ({ id: c.id, name: c.name, scale: 1, beast: false })), ...MATES.map((m) => ({ id: m.id, name: m.name, scale: m.id === 'cat' ? 0.62 : 0.66, beast: true }))]
const TURNS: [string, number][] = [['正面', 0], ['右', -Math.PI / 2], ['後ろ', Math.PI], ['左', Math.PI / 2]], ACTS = ['立つ', '歩く', '走る', 'ほどく', '聞く', '見送る', '振り返る'], WILD = ['立つ', '歩く', '走る', '座る', '遠吠え']
const face = new FontFace('Kaisei', `url(${font})`); document.fonts.add(face); void face.load().catch(() => {})
const $ = <T extends HTMLElement>(q: string) => document.querySelector<T>(q)!, cv = $<HTMLCanvasElement>('#c')
const r = new WebGLRenderer({ canvas: cv, antialias: true }), scene = new Scene(), cam = new PerspectiveCamera(20, 1, 0.1, 60); r.setClearColor('#14161f'); applyTone(); U.uNoi.value = noiseTexture(); U.uFogK.value = 0; (U.uBeamA.value as Vector4).w = 0; U.uRimK.value = 0.18 // 設定画の色と見くらべるので、まわりの灯りの色はほとんど乗せない
;(U.uRimL.value as Color).setRGB(0.95, 0.5, 0.45); (U.uRimR.value as Color).setRGB(0.3, 0.7, 1); (U.uRimT.value as Color).setRGB(0.6, 0.6, 0.9)
const back = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ depthWrite: false, depthTest: false, uniforms: { uA: { value: 1 } }, vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=vec4(position.xy,.999,1.); }', fragmentShader: 'varying vec2 v; uniform float uA; void main(){ vec2 p=vec2(v.x*uA,v.y-.1); gl_FragColor=vec4(mix(vec3(.05,.055,.085),vec3(.105,.115,.17),exp(-dot(p,p)*1.2)),1.); }' })); back.frustumCulled = false; back.renderOrder = -9; scene.add(back)
const pad = new Mesh(new PlaneGeometry(4, 4), new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uFeet: U.uFeet, uK: { value: 1 } }, vertexShader: 'varying vec3 w; void main(){ vec4 q=modelMatrix*vec4(position,1.); w=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }', fragmentShader: 'varying vec3 w; uniform vec4 uFeet[8]; uniform float uK; void main(){ float d=length(w.xz),a=.5*smoothstep(.75*uK,.05,d); for(int i=0;i<8;i++){ vec4 f=uFeet[i]; if(f.w<=0.) continue; vec2 e=w.xz-f.xz; float u=max(f.y,0.); a=max(a,.9*exp(-dot(e,e)/(.03*f.w+u*.16))*smoothstep(.4,.03,u)); } gl_FragColor=vec4(vec3(.02,.02,.045),a); }' })); pad.rotation.x = -Math.PI / 2; pad.position.y = 0.002; scene.add(pad)
const rig = new Rig(new BufferGeometry()); scene.add(rig.mesh); const u = rig.mesh.material.uniforms
// ユキのとなりには、いつもモクがいる。どちらから見ても脚に重ならないよう、画面の左どなり、設定画と同じ側に立つ
const dog = new Rig(new BufferGeometry()); scene.add(dog.mesh); dog.mesh.visible = false; let moku = false; void loadPerson('moku').then((h) => { dog.wear(h); dog.four = true; dog.root.scale.setScalar(0.5); dog.mesh.material.uniforms.uFur.value = 1; moku = true })
let at = 0, yaw = 0, tilt = 0.02, zoom = 1, act = '立つ', turn = 0, hold = 0, sheet = false, bind = false
const list = $('#l'), acts = $('#a'), art = $('#s')
const add = (to: HTMLElement, t: string, f: () => void, c = '') => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.className = c; b.addEventListener('click', f); to.append(b); return b }
const mark = () => { [...list.children].forEach((e, i) => e.setAttribute('aria-pressed', String(i === at))); [...acts.children].forEach((e) => { if ((e as HTMLElement).dataset.k) e.setAttribute('aria-pressed', String((e as HTMLElement).dataset.k === act)) }); $('#n').textContent = ALL[at].name }
const near = () => { let b = 0, q = 9; TURNS.forEach(([, a], i) => { const d = Math.abs(Math.atan2(Math.sin(yaw - a), Math.cos(yaw - a))); if (d < q) { q = d; b = i } }); return b }
const bar = () => {
  acts.replaceChildren(); const m = ALL[at]; if (m.id !== 'moku') add(acts, sheet ? '設定画をしまう' : '設定画とくらべる', () => { sheet = !sheet; if (sheet) { yaw = TURNS[near()][1]; tilt = 0.02; zoom = 1; act = '立つ' } bar() }, 'see')
  if (sheet && m.id !== 'moku') TURNS.forEach(([t, a]) => add(acts, t, () => { yaw = a; tilt = 0.02 })); else for (const k of m.beast ? WILD : ACTS) add(acts, k, () => { act = k; hold = 0; mark() }).dataset.k = k
  mark()
}
const show = async (i: number) => { const my = ++turn; $('#w').hidden = false; at = i; act = '立つ'; hold = 0; bar(); const m = ALL[i], h = await loadPerson(m.id); if (my !== turn) return; rig.wear(h); rig.four = m.beast; rig.root.scale.setScalar(m.scale); u.uFur.value = m.beast ? 1 : 0; pad.material.uniforms.uK.value = m.scale; const p = pics[`./kao/${m.id}.webp`]; art.style.backgroundImage = p ? `url(${p})` : 'none'; $('#w').hidden = true }
ALL.forEach((m, i) => add(list, m.name, () => void show(i)))
const pose = (t: number): Pose => {
  const m = ALL[at], B = rig.binds; if (bind || (sheet && act === '立つ')) return {}
  if (m.beast) { const S = m.id === 'cat' ? CAT : DOG, soft = m.id === 'cat' ? 1 : 0, v = act === '走る' ? 8 : 2.2; return act === '歩く' || act === '走る' ? gait4(B, t * cadence4(v, soft) * 6.2832, v, soft) : act === '座る' ? seat(B, S.sit(t)) : act === '遠吠え' ? seat(B, S.howl(t % 2)) : S.stand(t) }
  const c = CAST[at], S = moves(c.id, c.style), G = STYLE[c.id] ?? STYLE.yuki, f = (p: Pose) => ground(B, p, G.robe), v = act === '走る' ? c.speed : 1.5
  return act === '歩く' || act === '走る' ? gait(B, t * cadence(v, G) * 6.2832, v, G) : act === 'ほどく' ? f(sample(S.hit[Math.floor(t / 1.15) % 3], t % 1.15)) : act === '聞く' ? f(S.listen(t, 0.5 + 0.5 * Math.sin(t))) : act === '見送る' ? f(seeoff(t % (SEE + 0.6))) : act === '振り返る' ? f(lookback(t % (TURN + 0.5), 1)) : f(S.idle(t))
}
const pts = new Map<number, [number, number]>(); let gap = 0
cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); gap = 0 })
cv.addEventListener('pointermove', (e) => { const p = pts.get(e.pointerId); if (!p) return; if (pts.size === 1) { yaw -= (e.clientX - p[0]) * 0.008; tilt = Math.max(-0.1, Math.min(0.9, tilt + (e.clientY - p[1]) * 0.005)) } pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoom = Math.max(0.28, Math.min(1.6, (zoom * gap) / d)); gap = d } })
for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, (e) => { pts.delete((e as PointerEvent).pointerId); gap = 0 }); cv.addEventListener('wheel', (e) => { e.preventDefault(); zoom = Math.max(0.28, Math.min(1.6, zoom * Math.exp(e.deltaY * 0.001))) }, { passive: false })
addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') yaw -= 0.2; if (e.key === 'ArrowRight') yaw += 0.2 })
let last = 0, clock = 0
const step = (dt: number) => {
  clock += dt; hold += dt; U.uTime.value = clock; const m = ALL[at], w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio, 2); rig.asDrawn = bind || (sheet && act === '立つ'); rig.pose(pose(hold), sheet || bind ? 60 : 16, dt, 60); rig.sync(1)
  const by = moku && m.id === 'yuki' && !sheet && !bind; dog.mesh.visible = by
  if (by) { const v = act === '走る' ? 8 : 2.2, B = dog.binds; dog.root.position.set(-Math.cos(yaw) * 0.44, 0, Math.sin(yaw) * 0.44); dog.root.rotation.y = 0.2; dog.pose(act === '歩く' || act === '走る' ? gait4(B, hold * cadence4(v, 0) * 6.2832, v, 0) : act === '聞く' || act === '見送る' ? seat(B, DOG.sit(clock)) : DOG.stand(clock), 16, dt, 60); dog.sync(1) }
  if (cv.width !== Math.round(w * pr) || cv.height !== Math.round(h * pr)) { r.setPixelRatio(pr); r.setSize(w, h, false) }
  const F = U.uFeet.value as Vector4[]; F.forEach((o) => o.set(0, -99, 0, 0)); (m.beast ? ['handL', 'handR', 'footL', 'footR'] as const : ['footL', 'footR'] as const).forEach((n, i) => { const p = rig.bones[{ handL: 5, handR: 8, footL: 11, footR: 14 }[n]].matrixWorld.elements; F[i].set(p[12], Math.max(0, p[13] - rig.binds[n][1] * m.scale), p[14], m.beast ? 0.5 : 1) })
  // 人の高さが、画面の決まった割合になるように引く。設定画と並べるときは左右に分ける
  const tall = h > w * 1.1, top = tall ? 0.03 : 0.05, low = tall ? w <= 700 ? 236 / h : 0.14 : 0.13, room = 1 - top - low, H = (m.beast ? 1.12 : 1.76) * (m.beast ? 1 : m.scale) * zoom, half = sheet && m.id !== 'moku', px = Math.min(h * room, (w * (half ? 0.5 : 1)) / (m.beast ? 1.15 : zoom < 0.7 ? 0.4 : 0.52)), D = (H * h) / px / (2 * Math.tan((cam.fov * Math.PI) / 360)), mid = zoom < 0.75 && !m.beast ? 1.5 - (zoom - 0.28) * 1.2 : H / zoom / 2, c = Math.cos(tilt)
  back.material.uniforms.uA.value = cam.aspect = w / h; cam.position.set(Math.sin(yaw) * D * c, mid + Math.sin(tilt) * D, Math.cos(yaw) * D * c); cam.lookAt(0, mid, 0); cam.setViewOffset(w, h, half ? -w / 4 : 0, h * ((low - top) / 2), w, h); (U.uHero.value as { set(x: number, y: number, z: number): void }).set(0, 1, 0)
  art.hidden = !half; if (half) { const e = px * (m.beast ? 1 : 720 / 700 / 1.0) * 1, eh = e, ew = (e * 420) / 720, cy = h * (top + room / 2); art.style.cssText += `;width:${ew}px;height:${eh}px;left:${w / 4 - ew / 2}px;top:${cy - eh / 2}px;background-position:${near() * 33.333}% 0` }
  r.render(scene, cam)
}
const loop = (t: number) => { step(Math.min(0.05, (t - last) / 1000)); last = t; requestAnimationFrame(loop) }
Object.assign(window, { K: { ALL, show, step, r, u, rig, set: (o: { y?: number; t?: number; z?: number; act?: string; bind?: boolean }) => { yaw = o.y ?? yaw; tilt = o.t ?? tilt; zoom = o.z ?? zoom; act = o.act ?? act; bind = o.bind ?? bind; hold = 0 } } })
void show(0).then(() => { if (!location.search.includes('debug')) requestAnimationFrame(loop) }).catch((e: unknown) => { console.error(e); $('#w').textContent = 'この端末では表示できませんでした' })
