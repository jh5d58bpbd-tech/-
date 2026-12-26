import { AdditiveBlending, Color, Mesh, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, WebGLRenderer } from 'three'
import { Spirit, loadSpirit } from './actors/spirit'
import type { Act } from './actors/spirit'
import { U } from './world/material'
import { applyTone } from './world/palette'
import { noiseTexture } from './world/noise'
import font from './font/kaisei.woff2'

/** 八体を回して見るための一枚。ゲームと同じ体、同じ質感を使う */
const NAMES: [string, string][] = [['焦り', '時計の針と切符'], ['さみしさ', '消えた看板の光'], ['後悔', '描きかけの絵と松'], ['意地', '石の仮面と小さな家'], ['別れ', '星屑と切符'], ['言えなかった言葉', '音符と波'], ['自分責め', '渦巻きと門'], ['忘れられる怖さ', '月の影']]
const ACTS: [Act, string][] = [['idle', '待つ'], ['move', '近づく'], ['attack', 'せまる'], ['unravel', 'ほどける'], ['light', '光になる']]
const face = new FontFace('Kaisei', `url(${font})`); document.fonts.add(face); void face.load().catch(() => {})
const $ = <T extends HTMLElement>(q: string) => document.querySelector<T>(q)!, cv = $<HTMLCanvasElement>('#c')
const r = new WebGLRenderer({ canvas: cv, antialias: true }), scene = new Scene(), cam = new PerspectiveCamera(30, 1, 0.1, 60); r.setClearColor('#0c0e30'); applyTone(); U.uNoi.value = noiseTexture(); U.uFogK.value = 0
;(U.uRimL.value as Color).setRGB(0.95, 0.62, 0.45); (U.uRimR.value as Color).setRGB(0.4, 0.55, 1.1); (U.uRimT.value as Color).setRGB(0.6, 0.65, 0.95)
// うしろの月明かりと、足もとの霧
const back = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ depthWrite: false, depthTest: false, uniforms: { uTime: U.uTime, uA: { value: 1 } }, vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=vec4(position.xy,.999,1.); }', fragmentShader: 'varying vec2 v; uniform float uA; void main(){ vec2 p=vec2(v.x*uA,v.y); float m=exp(-dot(p-vec2(0.,.15),p-vec2(0.,.15))*1.1); vec3 c=mix(vec3(.035,.04,.15),vec3(.13,.14,.38),m)+vec3(.2,.2,.42)*exp(-pow((v.y+.72)*3.2,2.))*.35; gl_FragColor=vec4(c,1.); }' })); back.frustumCulled = false; back.renderOrder = -9; scene.add(back)
const mist = new Mesh(new PlaneGeometry(9, 9), new ShaderMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uTime: U.uTime, uNoi: U.uNoi }, vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform float uTime; uniform sampler2D uNoi; void main(){ float n=texture2D(uNoi,v*.09+vec2(uTime*.006,uTime*.003)).g,d=length(v); gl_FragColor=vec4(vec3(.2,.24,.5)*smoothstep(3.6,.2,d)*(.15+n*.75)-vec3(.12,.12,.2)*exp(-d*d*2.2),1.); }' })); mist.rotation.x = -Math.PI / 2; mist.position.y = 0.01; scene.add(mist)
let on: Spirit[] = [], at = 0, all = false, yaw = 0.35, tilt = 0.06, zoom = 1, spin = true, act: Act = 'idle', turn = 0, hold = 0
const list = $('#l'), acts = $('#a'), still = matchMedia('(prefers-reduced-motion: reduce)').matches
const mark = () => { [...list.children].forEach((e, i) => e.setAttribute('aria-pressed', String(all ? i === 8 : i === at))); [...acts.children].forEach((e, i) => e.setAttribute('aria-pressed', String(ACTS[i][0] === act))); $('#n').textContent = all ? '八つの思い' : NAMES[at][0]; $('#d').textContent = all ? '' : NAMES[at][1] }
const go = (a: Act) => { act = a; hold = 0; for (const s of on) { s.play(a, a === 'light' ? 0.05 : 0.3, 1, true) } mark() }
const show = async (i: number, many = false) => {
  const my = ++turn; $('#w').hidden = false; at = i; all = many; mark(); const ids = many ? NAMES.map((_, k) => k) : [i], d = await Promise.all(ids.map(loadSpirit)); if (my !== turn) return; for (const s of on) { scene.remove(s.mesh); s.mesh.skeleton.dispose(); s.mesh.material.dispose() }
  on = d.map((q, k) => { const s = new Spirit(q, ids[k]);  scene.add(s.mesh); return s }); $('#w').hidden = true; go('idle')
}
const add = (to: HTMLElement, t: string, f: () => void) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.addEventListener('click', f); to.append(b) }
NAMES.forEach(([n], i) => add(list, n, () => void show(i))); add(list, 'ならべる', () => { yaw = 0; void show(0, true) }); ACTS.forEach(([a, n]) => add(acts, n, () => go(a)))
const pts = new Map<number, [number, number]>(); let gap = 0
cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); spin = false; gap = 0 })
cv.addEventListener('pointermove', (e) => { const p = pts.get(e.pointerId); if (!p) return; if (pts.size === 1) { yaw += (e.clientX - p[0]) * 0.008; tilt = Math.max(-0.1, Math.min(0.9, tilt + (e.clientY - p[1]) * 0.005)) } pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoom = Math.max(0.45, Math.min(1.6, (zoom * gap) / d)); gap = d } })
for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, (e) => { pts.delete((e as PointerEvent).pointerId); gap = 0 }); cv.addEventListener('wheel', (e) => { e.preventDefault(); zoom = Math.max(0.45, Math.min(1.6, zoom * Math.exp(e.deltaY * 0.001))) }, { passive: false })
addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') yaw -= 0.2; if (e.key === 'ArrowRight') yaw += 0.2 })
let last = 0, clock = 0
const step = (dt: number) => {
  clock += dt; U.uTime.value = clock; hold += dt; if (spin && !still && !all) yaw = 0.35 + Math.sin(clock * 0.35) * 0.6
  if (on[0]) { const T = on[0].len(act); if (act === 'attack' && hold > T) go('idle'); else if (act === 'unravel' && hold > T) go('light'); else if (act === 'light' && hold > T + 0.9) go('idle') }
  for (const s of on) { s.update(dt); const to = act === 'unravel' ? 1.3 : act === 'light' ? 1.3 : 0; s.u.uLoose.value += (to - s.u.uLoose.value) * Math.min(1, dt * 3); s.u.uDis.value = act === 'light' ? Math.min(1, hold / 1.1) : 0 }
  const w = innerWidth, h = innerHeight, asp = w / h, pr = Math.min(devicePixelRatio, 2); if (cv.width !== Math.round(w * pr) || cv.height !== Math.round(h * pr)) { r.setPixelRatio(pr); r.setSize(w, h, false) } back.material.uniforms.uA.value = asp
  const tall = asp < 0.9, mid = all && tall ? 2.25 : 1.12; if (all) on.forEach((s, k) => tall ? s.mesh.position.set((k % 4 - 1.5) * 1.3, k < 4 ? 2.35 : 0, 0) : s.mesh.position.set((k - 3.5) * 1.22, 0, 0))
  if (tall && w <= 700) cam.setViewOffset(w, h, 0, 88, w, h); else cam.clearViewOffset()
  const D = (all ? tall ? 10.4 / asp : Math.max(5.4, 21 / asp) : Math.max(5.6, 3.5 / asp)) * zoom, c = Math.cos(tilt); cam.aspect = asp; cam.position.set(Math.sin(yaw) * D * c, mid + 0.03 + Math.sin(tilt) * D, Math.cos(yaw) * D * c); cam.lookAt(0, mid, 0); cam.updateProjectionMatrix(); (U.uHero.value as { set(x: number, y: number, z: number): void }).set(0, 1, 0); r.render(scene, cam)
}
const loop = (t: number) => { step(Math.min(0.05, (t - last) / 1000)); last = t; requestAnimationFrame(loop) }
Object.assign(window, { Z: { show, go, step, set: (y: number, t: number, z: number) => { yaw = y; tilt = t; zoom = z; spin = false }, r } })
void show(0).then(() => { if (!location.search.includes('debug')) requestAnimationFrame(loop) }).catch((e: unknown) => { console.error(e); $('#w').textContent = 'この端末では表示できませんでした' })
