// 五人の見くらべ。土台は本人の試作（人物の切り替え・向き・歩く）。体はゲームと同じもの、横に設定画
import { Color, CircleGeometry, Mesh, MeshBasicMaterial, PerspectiveCamera, Scene, SRGBColorSpace, Vector3, WebGLRenderer } from 'three'
import type { Object3D, ShaderMaterial, Texture } from 'three'
import { LOOK, Walker } from './being'
import { L } from './look'
import P10 from '../docs/situ5/10-rino-fixed.jpg?url'
import P11 from '../docs/situ5/11-ena-fixed.jpg?url'
import P12 from '../docs/situ5/12-ren-fixed.jpg?url'
import P13 from '../docs/situ5/13-konoha-fixed.jpg?url'
import P14 from '../docs/situ5/14-mayoi-fixed.jpg?url'

const $ = <T extends HTMLElement>(q: string) => document.querySelector(q) as T
const HITO = [['rino', 'リノ', P10], ['ena', 'エナ', P11], ['ren', 'レン', P12], ['mori', 'コノハ', P13], ['mayoi', 'マヨイ', P14]] as const
const sc = new Scene(); sc.background = new Color(0x232838)
const cam = new PerspectiveCamera(26, 1, 0.1, 60), r = new WebGLRenderer({ antialias: true }); r.outputColorSpace = SRGBColorSpace; document.body.prepend(r.domElement)
const yuka = new Mesh(new CircleGeometry(1.25, 48).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: 0x2f3650 })); yuka.position.y = -0.01; sc.add(yuka)
const all = new Map<string, Walker>(); let cur: Walker | null = null, want = 0, yaw = 0, aruku = false, kao = false, cute = true, n = 0
const size = () => { r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix() }; size(); addEventListener('resize', size)
const btn = (nav: string, t: string, f: (b: HTMLButtonElement) => void, on?: boolean) => { const b = document.createElement('button'); b.textContent = t; if (on !== undefined) b.setAttribute('aria-pressed', String(on)); b.onclick = () => f(b); $(nav).append(b); return b }
const pick = async (id: string, pic: string, b?: HTMLButtonElement) => {
  const me = ++n; for (const x of $('#hito').children) x.setAttribute('aria-pressed', String(x === b)); $<HTMLImageElement>('#e').src = pic; $('#omo').textContent = '読み込み中'
  let w = all.get(id); if (!w) { w = new Walker(id); w.easy = true; w.tojiru = true; w.see(false); sc.add(w.rig.root, w.rig.mesh); all.set(id, w) } await w.ready; if (me !== n) return; cur?.see(false); cur = w; w.see(true); w.pos.set(0, 0, 0)
  w.step(1 / 60); omosa()
}
/** この人ひとりの、三角形・描く回数・絵の枚数 */
const omosa = () => { if (!cur) return; let t = 0, c = 0; const e = new Set<Texture>(); cur.rig.mesh.traverseVisible((o: Object3D) => { const m = o as Mesh; if (!m.isMesh) return; const g = m.geometry, k = Math.min(g.drawRange.count, (g.index ? g.index.count - g.drawRange.start : undefined) ?? g.getAttribute('position')?.count ?? 0); t += k / 3; c++; for (const u of Object.values((m.material as ShaderMaterial).uniforms ?? {})) if ((u.value as Texture | null)?.isTexture) e.add(u.value as Texture) }); $('#omo').textContent = `三角形 ${Math.round(t).toLocaleString()}　描く回数 ${c}　絵 ${e.size}枚` }
for (const [id, na, pic] of HITO) { const b = btn('#hito', na, (x) => void pick(id, pic, x), false); if (id === 'mayoi') void pick(id, pic, b) }
for (const [t, a] of [['正面', 0], ['斜め', 0.785], ['横', 1.57], ['後ろ', 3.1416]] as const) btn('#muki', t, () => { want = a })
btn('#muki', '顔', (b) => { kao = !kao; b.setAttribute('aria-pressed', String(kao)) }, false)
btn('#muki', '歩く', (b) => { aruku = !aruku; b.setAttribute('aria-pressed', String(aruku)) }, false)
btn('#muki', '物語の等身', (b) => { cute = !cute; b.setAttribute('aria-pressed', String(!cute)) }, false)
btn('#muki', '設定画', (b) => { const e = $('#e'); e.hidden = !e.hidden; b.setAttribute('aria-pressed', String(!e.hidden)) }, true)
$('#e').onclick = () => $('#e').classList.toggle('dai')
let px: number | null = null; const cv = r.domElement; cv.onpointerdown = (e) => { px = e.clientX; cv.setPointerCapture(e.pointerId) }; cv.onpointermove = (e) => { if (px === null) return; want += (e.clientX - px) * 0.011; px = e.clientX }; cv.onpointerup = cv.onpointercancel = () => { px = null }
const at = new Vector3(0, 0.9, 0), eye = new Vector3(0, 1.05, 5.9 * Math.max(1, 0.72 / (innerWidth / innerHeight))); let was = performance.now()
const tick = (now: number) => {
  requestAnimationFrame(tick); const dt = Math.min(0.05, (now - was) / 1000); was = now; LOOK.cute += ((cute ? 1 : 0) - LOOK.cute) * (1 - Math.exp(-6 * dt)); LOOK.tatakai = false
  yaw += (want - yaw) * (1 - Math.exp(-7 * dt)); const wide = Math.max(1, 0.72 / cam.aspect), k = 1 - Math.exp(-5 * dt), h = kao ? (LOOK.cute > 0.5 ? 1.24 : 1.48) : 0.9; at.y += (h - at.y) * k; eye.y += ((kao ? h + 0.06 : 1.05) - eye.y) * k; eye.z += ((kao ? 2.5 : 5.9) * wide - eye.z) * k; cam.position.copy(eye); cam.lookAt(at); (L.uEye.value as Vector3).copy(eye)
  if (cur) { cur.v = aruku ? 1.5 : 0; cur.yaw = yaw; cur.step(dt) } r.render(sc, cam)
}
requestAnimationFrame(tick); Object.assign(window, { ready: () => !!cur && !/読み込み/.test($('#omo').textContent ?? '') })
