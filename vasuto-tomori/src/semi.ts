// 怨霊の攻め。どの攻めも、合図→ため→実行→隙。隙のあいだだけ、大きくほどける。
// 国の怨霊は、それぞれひとつ、自分だけの攻めを持つ。ぬしは殻が割れるたび、攻めをひとつずつ増やす。
import { Vector3 } from 'three'
import { sound } from '@hito/core/audio'
import type { Battle } from './battle'
import type { C3 } from './build'
import type { Foe, Way } from './foe'

const RED: C3 = [1, 0.22, 0.3], RED2: C3 = [0.7, 0.1, 0.35], GIN: C3 = [0.8, 0.9, 1], YAMI: C3 = [0.56, 0.42, 1], KIN: C3 = [1, 0.8, 0.42]
/** ための長さと、隙の長さ（秒）。強い攻めほど、どちらも長い */
export const MA: Partial<Record<Way, [number, number]>> = { leap: [0, 0.95], dash: [0.95, 1.3], koe: [1.0, 1.5], echo: [0.7, 1.9], awa: [1.1, 1.5], wake: [1.15, 1.6], mirror: [1.7, 1.7], kiri: [1.0, 1.7], shots: [0.8, 1.4], slam: [0, 1.4], call: [0.9, 1.5], blink: [0.7, 0.9] }
/** 国ごとの、怨霊の攻め。焦り、後悔、さみしさ、別れ、言えなかった言葉、自分責め、意地、忘れられる怖さ */
export const SIG: Way[] = ['dash', 'echo', 'koe', 'wake', 'awa', 'mirror', 'leap', 'kiri']
/** ぬしの攻め。殻がひとつ割れるごとに、うしろのものが加わる */
export const NUSHI: Way[][] = [['dash', 'dash', 'shots', 'slam'], ['echo', 'blink', 'slam', 'shots'], ['koe', 'call', 'slam', 'koe'], ['wake', 'shots', 'slam', 'wake'], ['awa', 'shots', 'blink', 'slam'], ['mirror', 'slam', 'shots', 'mirror'], ['dash', 'slam', 'call', 'leap', 'shots', 'dash'], ['kiri', 'blink', 'shots', 'slam'], ['dash', 'echo', 'koe', 'awa', 'wake', 'mirror', 'kiri', 'slam']]
const SAY: Partial<Record<Way, string>> = {
  dash: '焦りは、まっすぐ走る。横へよけると、つまずいて隙ができる。', echo: '後悔は、あなたの通った所をなぞる。同じ道を、もどらないで。', koe: 'さみしさの声は、遠いほど強い。そばへ寄ると、とどかない。',
  wake: '別れは、地面に線を引く。線の外へ。', awa: '言えなかった言葉の泡。まっすぐ、弧、追ってくるもの。光で、打ち返せる。', mirror: '鏡のあいだ、光ははね返る。闇で、受けとめて。', kiri: '霧にふれると、しるしが薄れる。霧の外へ。モクの声でも、はれる。',
}
const at = (p: Vector3, y: number, d: number) => new Vector3(p.x + Math.sin(y) * d, p.y, p.z + Math.cos(y) * d)
/** 地面の帯。ための長さで、満ちていく */
const strip = (b: Battle, p: Vector3, y: number, L: number, w: number, t: number, ok: () => boolean) => { const o = b.blaze.put(17, RED, RED2, t, (q) => { if (!ok()) q.t = q.l }); o.m.position.set(p.x, p.y + 0.1, p.z); o.m.rotation.y = y; o.m.scale.set(w, 1, L) }
/** 円の予告のあと、柱が立つ */
export const boom = (b: Battle, p: Vector3, r: number, t: number, c: C3, ok: () => boolean = () => true) => { b.g.fit(p, 0.2); const o = b.blaze.put(4, RED, RED2, t, (q) => { if (!ok()) q.t = q.l }); o.m.scale.set(r, 1, r); o.m.position.set(p.x, p.y + 0.1, p.z); b.wait(t, () => { if (!ok()) return; b.blaze.pillar(p, r * 0.7, 4, c, YAMI, 0.45); b.blaze.ring(p, r * 1.2, c, YAMI, 0.4); sound.play('heavy', 1.5); b.burn(p, r) }) }

/** ための始まり。範囲を、地面に描く。返り値が true なら、いつもの丸い予告はいらない */
export function omen(b: Battle, f: Foe, l: number): boolean {
  const g = b.g, me = g.me.pos, ok = () => f.live && f.st === 'wind' && f.stun <= 0; if (SAY[f.way]) g.teach(`semi-${f.way}`, SAY[f.way]!, 5)
  switch (f.way) {
    case 'dash': { const o = b.blaze.put(17, RED, RED2, l, (q) => { q.m.position.set(f.pos.x, f.pos.y + 0.1, f.pos.z); q.m.rotation.y = f.yaw; if (!ok()) q.t = q.l }); o.m.scale.set(f.k.r * 1.9, 1, 9.5); for (let i = 0; i < 4; i++) b.wait(l * (0.2 + i * 0.2), () => { if (ok()) sound.play('swing', 0.9 + i * 0.25) }); return true }
    case 'echo': { const P = b.path.slice(-1)[0] ? [b.path.at(-4) ?? me.clone(), b.path.at(-2) ?? me.clone(), me.clone()] : [me.clone()]; P.forEach((p, i) => { sound.play('pulse', 0.8 + i * 0.2); boom(b, p.clone(), f.big ? 2 : 1.6, l + 0.1 + i * 0.42, [0.6, 0.75, 1]) }); return true }
    case 'koe': { const o = b.blaze.put(1, GIN, YAMI, l, (q, k) => { q.m.position.set(f.pos.x, f.pos.y + 0.14, f.pos.z); q.m.scale.setScalar(3.3 * (1 - k * 0.25)); if (!ok()) q.t = q.l }); void o; b.wait(l * 0.5, () => ok() && sound.play('listen', 0.6)); return false }
    case 'awa': { const n = f.big ? 6 : 3; for (let i = 0; i < n; i++) { const a = f.yaw + (i - (n - 1) / 2) * 0.55; b.awa(f, a, i % 3, l) } sound.play('gather', 1.4); return false }
    case 'wake': { const y = f.yaw + (f.big ? 0 : 1.57), p = at(me, y, -7); f.goal.copy(p); f.aim = y; strip(b, p, y, 14, 1.8, l, ok); if (f.big) strip(b, at(me, y + 1.57, -7), y + 1.57, 14, 1.8, l, ok); return true }
    case 'mirror': { b.blaze.put(11, GIN, [0.55, 0.65, 1], l, (q) => { q.m.position.copy(at(f.pos, f.yaw, f.k.r + 0.5)); q.m.position.y += 1 * f.k.size; q.m.rotation.y = f.yaw; q.m.scale.setScalar(1.25 * f.k.size); if (!ok()) q.t = q.l }); sound.play('just', 0.6); return false }
    case 'kiri': { const n = f.big ? 4 : 2; for (let i = 0; i < n; i++) { const p = i ? at(me, f.yaw + i * 2.1, 3.6) : me.clone(); b.mistat(p, i ? 1.9 : 1.6, l) } return true }
    default: return false
  }
}
/** 実行 */
export function strike(b: Battle, f: Foe): boolean {
  const p = f.pos.clone()
  switch (f.way) {
    case 'dash': sound.play('dodge', 0.7); b.shake += 0.15; return true
    case 'koe': for (let k = 0; k < (f.big ? 3 : 2); k++) b.wait(k * 0.5, () => { if (!f.live) return; b.shocks.push({ p, r: 3.2, max: f.big ? 11 : 8, hit: false }); const o = b.blaze.put(1, GIN, YAMI, 0.8, (q, g) => q.m.scale.setScalar(3.2 + g * (f.big ? 7.8 : 4.8))); o.m.position.set(p.x, p.y + 0.14, p.z); sound.play('listen', 0.7 + k * 0.1) }); return true
    case 'echo': case 'awa': case 'kiri': return true
    case 'wake': for (let i = 0; i < 8; i++) b.wait(i * 0.035, () => { for (const [y, o] of (f.big ? [[f.aim, f.goal], [f.aim + 1.57, at(at(f.goal, f.aim, 7), f.aim + 1.57, -7)]] : [[f.aim, f.goal]]) as [number, Vector3][]) { const q = at(o, y, 0.9 + i * 1.75); q.y = b.g.ground(q.x, q.z); b.blaze.pillar(q, 0.75, 3.4, [1, 0.6, 0.45], YAMI, 0.45); b.burn(q, 0.98) } }); sound.play('heavy', 0.9); b.shake += 0.4; if (f.big) b.fan(f, 5, 1.3, 6.5); return true
    case 'mirror': b.fan(f, f.big ? 14 : 8, 6.283 * (1 - 1 / (f.big ? 14 : 8)), 6.4); sound.play('just', 0.8); return true
    default: return false
  }
}
/** 隙。金の輪が、残りの時間を見せる */
export function gap(b: Battle, f: Foe) {
  const l = f.gap; if (f.sort === 'chibi' || l < 0.5) return; b.g.teach('gap', '金の輪は、隙のしるし。いまなら、大きくほどける。', 5)
  const o = b.blaze.put(1, KIN, [1, 0.6, 0.3], l, (q, g) => { q.m.position.set(f.pos.x, f.pos.y + 0.13, f.pos.z); q.m.scale.setScalar(f.k.r * (2.3 - g * 1.0)); if (!f.live || f.gap <= 0) q.t = q.l; q.m.material.uniforms.uG.value = 0.12 }); o.m.position.copy(f.pos)
}
