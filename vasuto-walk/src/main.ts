import './style.css'
import { Painter, type RGB, type Tex } from './gl'
import { Doll, type Look } from './doll'
import { Turn } from './turn'
import { World, deep, type Cam, type Light } from './world'
import { Wisp } from './wisp'
import { sound } from './audio'
import { save } from './save'
const ART = import.meta.glob('./art/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!
const clamp = (a: number, b: number, x: number) => Math.min(b, Math.max(a, x)), mix = (a: number, b: number, t: number) => a + (b - a) * t, soft = (dt: number, r: number) => 1 - Math.exp(-dt * r), step = (a: number, b: number, x: number) => { const t = clamp(0, 1, (x - a) / (b - a)); return t * t * (3 - 2 * t) }
/** 歩ける所（左、右、手前、奥）と、よける物（横、奥、半径） */
const FLOOR = [[-10.8, 4.6, -5.3, -1.5], [4.3, 6.25, -5.3, -1.6], [6, 12.6, -5.3, -3.55], [-3.2, -2.0, -1.8, 1.0], [-1.0, 1.0, -1.8, 1.0], [2.0, 2.45, -1.8, 1.0], [-3.2, 3.2, 0.4, 1.0], [5.12, 6.08, -2.7, 13.3]], STONE = [[-5.1, -1.9, 0.42], [4.62, -2.2, 0.36]]
const free = (x: number, y: number) => FLOOR.some(([a, b, c, d]) => x >= a && x <= b && y >= c && y <= d)
const floor = (x: number, y: number) => (x > 4.3 && x < 6.7 ? 0.115 * step(-2.6, -2.2, y) : 0)
type Foe = { x: number; y: number; w: Wisp; left: number; done: boolean; say: string; after: string; light: Light; full: number }
const PETAL: RGB[] = [[1, 0.66, 0.82], [1, 0.8, 0.9], [0.95, 0.55, 0.75]]
const BACK = [[4.3, 9.2, 14.1, 0, 6.4, 0.3, 0.17, 0.36], [-3.8, 4.1, 3.6, 0, 4.8, 0.62, 0.32, 0.13], [-11.2, -5.4, 2.3, 0.3, 4, 0.6, 0.3, 0.12], [-12.8, -5, 0.1, 3, 10, 0.2, 0.15, 0.42], [-5, 4.2, 0.1, 3.1, 9.4, 0.27, 0.19, 0.5]]
const boot = async () => {
  const cv = $<HTMLCanvasElement>('#view'), small = matchMedia('(pointer:coarse)').matches || Math.min(screen.width, screen.height) < 700, p = new Painter(cv), gl = p.gl, world = new World(gl, small)
  const pic = async (n: string, o: { mip?: boolean; wrap?: boolean } = {}): Promise<Tex> => { const im = new Image(); im.crossOrigin = 'anonymous'; im.src = ART[`./art/${n}.webp`]; await im.decode(); return p.tex(im, o.wrap, o.mip) }
  const names = ['c_yuki', 'c_yuki_f', 'c_moku', 'c_moku_f', 'yf', 'yf_f', 'yb', 'yb_f', 'sky_eki', 'moon_a', 'cloud_a', 'far_eki', 'mid_eki', 'viaduct', 'train'], t = Object.fromEntries(await Promise.all(names.map(async (n) => [n, await pic(n, { mip: /^(moon|c_yuki$|c_moku$|y[fb]$)/.test(n), wrap: n === 'cloud_a' })] as const))) as Record<string, Tex>
  const side = new Doll('yuki', t.c_yuki, t.c_yuki_f, 246), dog = new Doll('moku', t.c_moku, t.c_moku_f, 92), front = new Turn(t.yf, t.yf_f, 382, 232), back = new Turn(t.yb, t.yb_f, 429, 165); side.y = dog.y = 0
  const me = { x: -1.2, y: -4.2, vx: 0, vy: 0, face: 0 as 0 | 1 | 2, flip: 1, dir: 1, run: 0 }, pet = { x: -2.2, y: -4.0, dir: 1 }
  const cam: Cam = { x: 0, y: -10, z: 1.6, yaw: 0, kx: 1, ky: 2.5, hor: -0.1 }, foes: Foe[] = [
    { x: -2.55, y: 0.85, w: new Wisp(0, 0, 0, 3, false), left: 3, done: false, say: '帰りの切符を、なくした', after: '思い出した。北の駅だった', light: { x: -0.2, y: 0, z: 2, r: 0 }, full: 9 },
    { x: 5.6, y: 12.3, w: new Wisp(0, 0, 1, 4, true), left: 4, done: false, say: '灯りが消えたら、待つ人も帰ってしまう', after: 'ただいま、と言えた', light: { x: 5.6, y: 10, z: 2, r: 0 }, full: 60 }]
  const lights: Light[] = [{ x: -8.4, y: -1, z: 2, r: 7.2 }, foes[0].light, foes[1].light], wave: Light = { x: 0, y: 0, z: 0, r: 0 }
  let state: 'title' | 'play' | 'end' = 'title', time = 0, charge = 0, hold = false, beam: { x: number; y: number; z: number; tx: number; ty: number; tz: number; t: number; pow: number; foe: Foe | null } | null = null, stick = { x: 0, y: 0 }, act = 0, orbit = 0, tipAt = 0, moved = 0, fade = 1, shake = 0, near: Foe | null = null, D = 6.2, ended = 0, walkTo: { x: number; y: number } | null = null
  const line = (s: string, ms = 4200) => { const e = $('#line'); e.textContent = s; e.classList.toggle('on', !!s); clearTimeout(tipAt); if (s && ms) tipAt = window.setTimeout(() => e.classList.remove('on'), ms) }, goal = (s: string) => { $('#goal').textContent = s }
  // ---- 画質。重ければ段を下げる
  const STEPS = [[2, 3], [1.5, 3], [1.2, 3], [1, 2], [0.8, 2]]; let lv = small ? 1 : 0, avg = 16, slow = 0, dirty = true
  const fit = () => { const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, STEPS[lv][0], Math.sqrt(2.6e6 / (w * h))); p.size(Math.max(2, Math.round(w * d)), Math.max(2, Math.round(h * d))); world.layers = STEPS[lv][1]; const asp = w / h, tall = asp < 1; cam.ky = tall ? 2.05 : 2.5; cam.kx = cam.ky / asp; cam.hor = tall ? -0.16 : -0.1 }
  // ---- 見る位置へ移す。1mを1000/奥行きの大きさで描く
  const K = 1000, view = (): number[] => [0, (-cam.hor * K) / cam.ky, cam.kx / K, cam.ky / K]
  const at = (x: number, y: number, z: number) => { const a = x - cam.x, b = y - cam.y, c = Math.cos(cam.yaw), s = Math.sin(cam.yaw), w = a * s + b * c; return { u: ((a * c - b * s) / w) * K, v: ((z - cam.z) / w) * K, w } }
  const local = (x: number, y: number, z: number, unit = 150, near = 0) => { const q = at(x, y, z), k = K / q.w / unit, v = view(); p.cam([-(q.u - v[0]) / k, -(q.v - v[1]) / k, v[2] * k, v[3] * k], deep(q.w - near)); return q }
  /** 地面の上に描くとき、画面の高さから奥行きを出す */
  const onFloor = (g: number) => { const h = cam.ky * (cam.z - g), b = deep(1) - deep(1e9); return [deep(1e9) + (b * cam.hor) / h - 0.0004, -b / h] }
  const lit = (x: number, y: number) => lights.reduce((m, l) => Math.max(m, step(0, 1.6, l.r - Math.hypot(x - l.x, y - l.y))), 0)
  const petals = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), z: Math.random(), s: 0.6 + Math.random() * 0.8, r: Math.random() * 6 }))
  const sky = () => {
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); const v = view(), yaw = Math.tan(cam.yaw) * K; p.cam([v[0] + yaw, v[1], v[2], v[3]], 0); const px = (x: number, d: number) => ((x - cam.x) / (d - cam.y)) * K, one: RGB = [1, 1, 1], dusk: RGB = [0.86, 0.84, 0.94]
    p.pic(t.sky_eki); p.quad(-2200, -420, 4400, 1750, dusk); const mx = 430 - cam.x * 4, my = 400, r = 128; p.glows(); p.glow(mx, my, r * 3.4, [1, 0.86, 0.75], 0.17); p.glow(mx, my, r * 1.9, [1, 0.86, 0.75], 0.14); p.pic(t.moon_a); const R = r / 0.8; p.quad(mx - R, my - R, R * 2, R * 2, [0.84, 0.85, 0.86]); p.pic(t.cloud_a); const u = (time * 0.0016) % 1; p.quad(-1600, 60, 3200, 720, dusk, 0.8, [u, 0, u + 1.1, 1])
    const lay = (n: string, x0: number, d: number, m: number, y: number, c: RGB) => { const k = (m / (d - cam.y)) * K, T = t[n]; p.pic(T); p.quad(px(x0, d), y, T.w * k, T.h * k, c) }; lay('far_eki', -120, 170, 0.115, -30, dusk); lay('mid_eki', -28, 62, 0.036, -24, one); p.shade(-2400, -1600, 4800, 1592, [0.13, 0.11, 0.36], [0.2, 0.19, 0.5]); const d = 40, k = (0.03 / (d - cam.y)) * K, vy = -45, vx = px(-14, d), tr = (time % 26) / 11; if (tr < 1) { p.pic(t.train); p.quad(vx + (-1900 + tr * 5300) * k, vy + (460 - 104) * k, 1900 * k, 130 * k) } p.pic(t.viaduct); p.quad(vx, vy, 3400 * k, 460 * k); p.glows(); for (let i = 0; i < 3; i++) p.glow(-700 + i * 600, -10, 460, [0.75, 0.5, 0.75], -0.2, 90)
    // 絵の細いすき間から空がのぞかないよう、建物の奥に下地の色を置く
    p.cam(v, 0); p.pic(p.white); for (const [x0, x1, y, z0, z1, r, g, b] of BACK) { const a = at(x0, y, z0), c = at(x1, y, z1), k = 0.3 + 0.7 * lit((x0 + x1) / 2, 0); if (Math.min(a.w, c.w) < 0.4 || (y < 10 && cam.y > -3.6)) continue; const col: RGB = [r * k, g * k, b * mix(1.2, 1, k)], q = (x: number, z: number, w: number) => p.v(x, ((z - cam.z) / w) * K, 0, 0, ...col, 1); q(a.u, z0, a.w); q(c.u, z0, c.w); q(c.u, z1, c.w); q(a.u, z1, a.w) } p.flush()
  }
  const figure = (shade: number) => {
    const g = floor(me.x, me.y), L = lit(me.x, me.y), k = mix(0.66, 1, L), look: Look = { amb: [0.9 * k, 0.85 * k, 0.98 * k], rim: L > 0.5 ? [1, 0.68, 0.5] : [0.5, 0.6, 1], side: 1 }, q = at(me.x, me.y, g)
    const one = (mir: boolean) => { const sx = Math.max(0.12, me.flip); if (me.face === 0) { side.draw(p, look, time, mir) } else (me.face === 1 ? back : front).draw(p, look, 246, side.phase, me.run, sx, 1, time, mir) }
    p.cam([-(q.u) / (K / q.w / 150), -(q.v - view()[1]) / (K / q.w / 150), (cam.kx / K) * (K / q.w / 150), (cam.ky / K) * (K / q.w / 150)], ...(onFloor(g) as [number, number])); p.glows(); p.glow(0, 0, 62, [0.03, 0.02, 0.1], -0.75 * shade, 13); one(true); local(me.x, me.y, g); one(false)
    // 体の光
    const aura = Math.max(charge, beam ? 1 - beam.t : 0); if (aura > 0.02) { const s = 1 + Math.sin(time * 18) * 0.05; p.glows(); p.glow(0, 128, 150 * s * (0.6 + aura * 0.6), [0.35, 0.85, 1], 0.34 * aura, 210 * s); p.glow(0, 150, 60 * s, [1, 0.8, 0.55], 0.5 * aura); for (let i = 0; i < 9; i++) { const a = i * 0.7 + time * 3.2, r = (1 - ((time * 0.9 + i / 9) % 1)) * 130; p.glow(Math.cos(a) * r, 140 + Math.sin(a) * r * 0.8, 7, i % 2 ? [0.6, 1, 1] : [1, 0.85, 0.6], aura) } p.flush() }
  }
  const hound = () => { const g = floor(pet.x, pet.y), L = lit(pet.x, pet.y), k = mix(0.66, 1, L), look: Look = { amb: [0.9 * k, 0.88 * k, k], rim: [1, 0.68, 0.5], side: 1 }, q = at(pet.x, pet.y, g), s = K / q.w / 150; p.cam([-q.u / s, -(q.v - view()[1]) / s, (cam.kx / K) * s, (cam.ky / K) * s], ...(onFloor(g) as [number, number])); p.glows(); p.glow(0, 0, 50, [0.03, 0.02, 0.1], -0.7, 10); dog.draw(p, look, time, true); local(pet.x, pet.y, g); dog.draw(p, look, time, false) }
  const soul = (f: Foe) => { if (f.done && f.w.fade < 0.02) return; const big = f.w.size > 1; local(f.x, f.y, floor(f.x, f.y) + (big ? 1.6 : 1.35), big ? 260 : 270); f.w.draw(p, time, f.left); p.flush() }
  const ray = () => {
    if (!beam) return; const b = beam, e = Math.min(1, b.t * 2.4), along = Math.abs(b.ty - b.y) / (Math.hypot(b.tx - b.x, b.ty - b.y) || 1), a = Math.max(0, 1 - b.t) ** 0.7 * mix(1, 0.34, along), N = 26; for (let i = 0; i < N; i++) { const u = 0.1 + (i / (N - 1)) * e * 0.9, x = mix(b.x, b.tx, u), y = mix(b.y, b.ty, u), z = mix(b.z, b.tz, u), q = local(x, y, z, 150, 0.25); if (q.w < 0.3) continue; const w = (34 + b.pow * 40) * (0.7 + 0.3 * Math.sin(u * 30 - time * 40)); p.glows(); p.glow(0, 0, w * 1.9, [0.2, 0.65, 1], 0.2 * a); p.glow(Math.sin(u * 22 - time * 30) * 14, Math.cos(u * 22 - time * 30) * 14, w * 0.5, [1, 0.72, 0.5], 0.4 * a); p.glow(0, 0, w * 0.55, [0.85, 1, 1], 0.5 * a) }
    for (let i = 0; i < 3; i++) { const u = clamp(0, 1, b.t * 1.8 - i * 0.16); if (u <= 0 || u >= 1) continue; local(b.x, b.y, b.z, 150, 0.1); p.flat(); const r = 40 + u * 170; let ox = r, oy = 0; for (let j = 1; j <= 40; j++) { const g = (j / 40) * 6.2832, x = Math.cos(g) * r, y = Math.sin(g) * r * 0.9; p.seg(ox, oy, x, y, 2.2, 2.2, [0.6, 0.95, 1], (1 - u) * 0.7); ox = x; oy = y } } p.flush()
  }
  const draw = () => {
    world.shoot(cam, p.w, p.h, time, lights, wave); p.begin(time); sky(); world.lay(p.frame)
    const list: [number, () => void][] = [[at(me.x, me.y, 0).w, () => figure(1)], [at(pet.x, pet.y, 0).w, hound], ...foes.map((f) => [at(f.x, f.y, 0).w, () => soul(f)] as [number, () => void])]; list.sort((a, b) => b[0] - a[0]); for (const [w, f] of list) if (w > 0.4) f(); ray()
    // 花びら。絵の奥行きの中を舞う
    gl.enable(gl.DEPTH_TEST); p.leaves(); for (let j = 0; j < 5; j++) { const w = 1.7 + j * j * 0.55, k = K / w; p.cam(view(), deep(w)); for (let i = j; i < petals.length; i += 5) { const q = petals[i], X = ((((q.x * 14 - time * 0.34 * q.s - cam.x) % 14) + 14) % 14) - 7, Y = ((((q.y * 5 - time * 0.24 * q.s) % 5) + 5) % 5) - 1.1; p.spin(X * k, Y * k, 0.026 * k, 0.017 * k, q.r + time * q.s * 1.4, PETAL[i % 3], 0.85) } }
    p.flush(); p.end({ bloom: 0.55, edge: 0.55, grey: 0, grain: 1, fade: [0.04, 0.03, 0.14], f: fade })
  }
  // ---- 動き
  const fire = () => {
    if (beam || charge < 0.12) { charge = 0; return } const f = foes.find((v) => !v.done && Math.hypot(v.x - me.x, v.y - me.y) < 7.5) ?? null, a = me.face === 1 ? [0, 1] : me.face === 2 ? [0, -1] : [me.dir, 0], pow = charge, tx = f ? f.x : me.x + a[0] * 5, ty = f ? f.y : me.y + a[1] * 5; if (f) turn(f.x - me.x, f.y - me.y)
    beam = { x: me.x, y: me.y, z: floor(me.x, me.y) + 1.02, tx, ty, tz: f ? 1.45 : 1.1, t: 0, pow, foe: f }; charge = 0; side.pose = 'reach'; sound.play('light'); sound.play('sigh'); shake = 0.25 + pow * 0.4
  }
  const hit = (f: Foe, pow: number) => {
    f.left = Math.max(0, f.left - (pow > 0.85 ? 2 : 1)); f.w.shake = 1; sound.play('untie'); if (f.left > 0) { f.w.mood = 'murmur'; line(`「${f.say}」`); sound.voice(); return }
    f.done = true; f.w.mood = 'light'; window.setTimeout(() => { f.w.gone = 1 }, 1500); sound.play('open'); sound.scene('calm'); Object.assign(wave, { x: f.x, y: f.y, z: 1.2, r: 0.01 }); line(`「${f.after}」`, 6000); near = null; const rest = foes.filter((v) => !v.done); if (rest.length) window.setTimeout(() => { if (!foes.some((v) => !v.done)) return; goal(rest[0].y > 5 ? '川ぞいの小路の奥へ' : '駅の中へ'); line('駅に灯りが戻った。次は、右の小路の奥へ') }, 5200); else { goal(''); window.setTimeout(() => { state = 'end'; document.body.dataset.s = 'end' }, 9000); ended = 1 }
  }
  const turn = (x: number, y: number) => { const f = Math.abs(y) > Math.abs(x) * 1.15 ? (y > 0 ? 1 : 2) : 0; if (f !== me.face) { me.face = f; me.flip = 0.15 } if (f === 0 && Math.abs(x) > 0.05) me.dir = x > 0 ? 1 : -1 }
  const update = (dt: number) => {
    time += dt; fade += ((state === 'title' ? 0.0 : 0) - fade) * soft(dt, 1.6); let x = 0, y = 0
    if (state === 'play') { x = stick.x + key.x; y = stick.y + key.y; if (walkTo) { const a = walkTo.x - me.x, b = walkTo.y - me.y, l = Math.hypot(a, b); if (l < 0.2 || x || y) walkTo = null; else { x = a / l; y = b / l } } } const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l } if (charge > 0 || beam) { x *= 0.25; y *= 0.25 }
    const top = 1.75, s = soft(dt, 7); me.vx += (x * top - me.vx) * s; me.vy += (y * top - me.vy) * s; const nx = me.x + me.vx * dt, ny = me.y + me.vy * dt; if (free(nx, ny)) { me.x = nx; me.y = ny } else if (free(nx, me.y)) { me.x = nx; me.vy *= 0.5; if (Math.abs(me.vy) > 0.3) for (const e of [0.02, -0.02]) if (free(me.x + e * 6, ny)) { me.x += e; break } } else if (free(me.x, ny)) { me.y = ny; me.vx *= 0.5; for (const e of [0.02, -0.02]) if (free(nx, me.y + e * 6)) { me.y += e; break } } else { me.vx *= 0.3; me.vy *= 0.3; if (l > 0.1) for (const [a, b] of [[0.03, 0], [-0.03, 0], [0, 0.03], [0, -0.03]]) if (free(me.x + a, me.y + b) && free(nx + a * 14, ny + b * 14)) { me.x += a; me.y += b; break } }
    // 柱などは、ふちに沿って回りこむ
    for (const [a, b, r] of STONE) { const ex = me.x - a, ey = me.y - b, e = Math.hypot(ex, ey) || 0.01; if (e < r) { const c = me.vx * ey - me.vy * ex, sg = c >= 0 ? 1 : -1, qx = a + (ex / e) * r + (ey / e) * sg * l * dt * 1.2, qy = b + (ey / e) * r - (ex / e) * sg * l * dt * 1.2; if (free(qx, qy)) { me.x = qx; me.y = qy } else { me.x = a + (ex / e) * r; me.y = b + (ey / e) * r } } }
    const v = Math.hypot(me.vx, me.vy); moved += v * dt; if (l > 0.12 && !beam) turn(me.vx, me.vy); me.flip += (1 - me.flip) * soft(dt, 13); me.run += (Math.min(1, v / top) - me.run) * soft(dt, 6); side.dir = me.dir; side.speed = v * 150; const old = Math.floor(side.phase / Math.PI); side.step(dt, top * 150); if (Math.floor(side.phase / Math.PI) !== old && v > 0.4) sound.play('step')
    { const a = me.face === 0 ? [-me.dir * 0.95, -0.12] : [me.x > 5.6 ? -0.5 : 0.5, me.face === 1 ? 0.55 : -0.4], tx = me.x + a[0], ty = me.y + a[1], ex = tx - pet.x, ey = ty - pet.y, e = Math.hypot(ex, ey), sp = e > 0.25 ? Math.min(2.6, e * 2.2) : 0, mx = pet.x + (ex / (e || 1)) * sp * dt, my = pet.y + (ey / (e || 1)) * sp * dt; pet.x = mx; pet.y = my; if (Math.abs(ex) > 0.12 && sp > 0.2) pet.dir = ex > 0 ? 1 : -1; dog.dir = pet.dir; dog.speed = sp * 150; dog.step(dt, 260) }
    if (hold && state === 'play' && !beam) { charge = Math.min(1, charge + dt / 1.1); side.pose = 'heart' } else if (!beam && side.pose !== 'none') side.pose = 'none'
    if (beam) { const was = beam.t; beam.t += dt / 1.15; if (was < 0.42 && beam.t >= 0.42 && beam.foe) hit(beam.foe, beam.pow); if (beam.t >= 1) { beam = null; side.pose = 'none' } } shake = Math.max(0, shake - dt * 1.4)
    for (const f of foes) { f.w.step(dt, f.left); if (state === 'title') f.light.r = 24; else if (!f.done && f.light.r > 0) f.light.r = Math.max(0, f.light.r - dt * 9); if (f.done) f.light.r = Math.min(f.full, f.light.r + dt * (2.4 + f.light.r * 0.55)) } if (wave.r > 0) { wave.r += dt * (2.4 + wave.r * 0.55); if (wave.r > 34) wave.r = 0 }
    const n = foes.find((f) => !f.done && Math.hypot(f.x - me.x, f.y - me.y) < 4.6) ?? null; if (n !== near && state === 'play') { near = n; if (n) { sound.scene('dive'); line('体の波動で、結び目をほどく。長く押すほど強い', 6000) } else if (!foes.some((f) => f.done && f.w.fade > 0.1)) sound.scene('town') } act += ((near ? 1 : 0) - act) * soft(dt, 1.3)
    // ---- 見る位置。小路では後ろから、向きあうとゆっくり回りこむ
    const lane = step(-2.2, 0.4, me.y) * step(4.4, 5, me.x), inside = me.x < 4 ? step(-1.2, 0.3, me.y) : 0, tall = innerWidth < innerHeight; D += (mix(mix(6.1, 4.9, lane), mix(4.7, 4.3, lane), act) + (tall ? 0.5 : 0) + inside * 0.4 - D) * soft(dt, 1.4); orbit = Math.sin(time * 0.33) * 0.2 * act * (1 - lane * 0.55) + Math.sin(time * 0.21) * 0.012
    const lead = me.face === 0 ? me.dir * 0.55 * (1 - lane) : 0; let tx = mix(clamp(innerWidth > innerHeight ? -5.4 : -9, 8.2, me.x + lead), clamp(5.2, 5.9, me.x * 0.6 + 2.24), lane), yaw = orbit + lane * 0.05 + (ended ? 0.1 : 0); if (inside) tx = mix(tx, clamp(-2.6, 1.6, me.x), inside); if (state === 'title') { tx = 2.4 + Math.sin(time * 0.12) * 1.5; yaw = 0.03 }
    const cx = tx - Math.sin(yaw) * D * 0.9 * (1 - lane * 0.6), cy = state === 'title' ? -8.6 : clamp(-10.6, 7.8, me.y - D * Math.cos(yaw)), cz = 1.58 + floor(me.x, me.y) * 0.9, r = soft(dt, state === 'title' ? 0.8 : 2.6); cam.x += (cx - cam.x) * r; cam.y += (cy - cam.y) * r; cam.z += (cz - cam.z) * r + Math.sin(time * 41) * shake * 0.006; cam.yaw += (yaw - cam.yaw) * r
    $('#charge').style.setProperty('--c', String(charge)); document.body.classList.toggle('near', !!near)
    if (state === 'play' && moved > 5) $('#help').classList.add('off')
  }
  // ---- 指、キー、マウス
  const key = { x: 0, y: 0 }, down = new Set<string>(), keys = () => { const d = (a: string[], b: string[]) => { let r = 0; for (const v of down) if (a.includes(v)) r = 1; else if (b.includes(v)) r = -1; return r }; key.x = d(['ArrowRight', 'KeyD'], ['ArrowLeft', 'KeyA']); key.y = d(['ArrowUp', 'KeyW'], ['ArrowDown', 'KeyS']) } // 両方押したときは、後から押した方
  const release = () => { if (hold) { hold = false; fire() } }
  addEventListener('keydown', (e) => { if (/^(Arrow|Key[WASD]$)/.test(e.code)) { if (!e.repeat) down.delete(e.code); down.add(e.code); keys(); e.preventDefault() } if (e.code === 'Space' && state === 'play') { e.preventDefault(); if (!e.repeat) hold = true } }); addEventListener('keyup', (e) => { down.delete(e.code); keys(); if (e.code === 'Space') release() }); addEventListener('blur', () => { down.clear(); keys(); stick = { x: 0, y: 0 }; hold = false; charge = 0 })
  let pid = -1, ox = 0, oy = 0, far = false; const nub = $('#nub'); cv.addEventListener('pointerdown', (e) => { sound.wake(); if (state !== 'play' || pid >= 0) return; pid = e.pointerId; cv.setPointerCapture(pid); ox = e.clientX; oy = e.clientY; far = false; walkTo = null; nub.style.translate = `${ox}px ${oy}px` })
  cv.addEventListener('pointermove', (e) => { if (e.pointerId !== pid) return; const x = e.clientX - ox, y = e.clientY - oy, l = Math.hypot(x, y), m = Math.min(1, l / 52); if (l > 8) { far = true; nub.classList.add('on') } if (!far) return; stick = { x: (x / (l || 1)) * m, y: (-y / (l || 1)) * m }; $('#nub i').style.translate = `${(x / (l || 1)) * m * 40}px ${(y / (l || 1)) * m * 40}px` })
  const up = (e: PointerEvent) => { if (e.pointerId !== pid) return; pid = -1; stick = { x: 0, y: 0 }; nub.classList.remove('on'); if (far) return; const nx = (e.clientX / innerWidth) * 2 - 1, ny = 1 - (e.clientY / innerHeight) * 2, ty = (ny - cam.hor) / cam.ky; const w = ty < -0.02 ? Math.min(16, cam.z / -ty) : 14, a = (nx / cam.kx) * w; walkTo = { x: cam.x + a * Math.cos(cam.yaw) + w * Math.sin(cam.yaw), y: cam.y + w * Math.cos(cam.yaw) - a * Math.sin(cam.yaw) } }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); addEventListener('contextmenu', (e) => e.preventDefault())
  const b = $('#wave'); b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); hold = true }); b.addEventListener('pointerup', release); b.addEventListener('pointercancel', release)
  $('#mute').addEventListener('click', () => { save.mute = !save.mute; sound.wake(); sound.vol(); $('#mute').setAttribute('aria-pressed', String(save.mute)); $('#mute span').textContent = save.mute ? '音を出す' : '音を消す' })
  $('#go').addEventListener('click', () => { sound.wake(); sound.scene('town'); $('#go').blur(); state = 'play'; document.body.dataset.s = 'play'; goal('駅の中へ'); line('消えた駅の灯りを、戻しにいく') }); $('#again').addEventListener('click', () => location.reload()); $('#stay').addEventListener('click', () => { state = 'play'; document.body.dataset.s = 'play'; goal('灯りの戻った街を歩く') })
  addEventListener('resize', () => { dirty = true }); fit(); cam.x = 2.4; cam.y = -8.6; await world.ready(cam); document.body.dataset.s = 'title'
  let last = performance.now(); const frame = (now: number) => { requestAnimationFrame(frame); const raw = now - last; last = now; if (dirty) { dirty = false; fit() } update(Math.min(0.05, raw / 1000)); draw(); if (raw < 400) avg += (raw - avg) * 0.05; if (avg > 25 && !document.hidden && time > 4) { if (++slow > 50 && lv < STEPS.length - 1) { lv++; slow = 0; avg = 16; dirty = true } } else slow = Math.max(0, slow - 1) }
  requestAnimationFrame(frame); if (import.meta.env.DEV || location.hash === '#test') Object.assign(window, { G: { me, pet, cam, foes, lights, world, p, wave, hit, fire, update, draw, set: (o: Record<string, number>) => { charge = o.charge ?? charge; act = o.act ?? act }, get state() { return state }, get lv() { return lv }, get beam() { return beam } } })
}
boot().catch((e: Error) => { console.error(e); document.body.dataset.s = 'fail'; $('#fail').textContent = e.message })
