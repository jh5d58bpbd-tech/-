/** 書き出し用。ゲームと同じ動きを毎秒24枚で読みとり、JSON にする： npx vite build --ssr tools/people/clips.ts --outDir 置き場 && node 置き場/clips.js 人物の置き場 > 動き.json */
import { readFileSync, readdirSync } from 'node:fs'
import { SEE, STYLE, TURN, cadence, cadence4, gait, gait4, ground, lookback, seat, seeoff } from '../../src/actors/gait'
import { moves, sample } from '../../src/actors/moves'
import { CAT, DOG } from '../../src/actors/poses'
import type { Pose, BoneName } from '../../src/actors/rig'
type B = Record<BoneName, [number, number, number]>
const dir = process.argv[2], KIND: Record<string, 'wave' | 'sword' | 'spiral'> = { yuki: 'wave', aya: 'spiral', neo: 'sword', matsu: 'spiral', machi: 'sword', cosmos: 'spiral', oto: 'wave', hoshi: 'wave' }, WALK = 1.5, RUN: Record<string, number> = { yuki: 6.6, aya: 6, neo: 7.7, matsu: 5.9, machi: 5.7, cosmos: 6, oto: 6.5, hoshi: 5.6 }, FPS = 24
const out: Record<string, Record<string, { len: number; keys: Pose[] }>> = {}
const bake = (len: number, f: (t: number) => Pose, n = Math.max(12, Math.round(len * FPS))) => ({ len, keys: Array.from({ length: n + 1 }, (_, i) => f((len * i) / n)) })
/** くり返しの継ぎ目を、終わりの三割でつなぐ */
const loop = (len: number, f: (t: number) => Pose) => bake(len, (t) => { const k = Math.max(0, (t / len - 0.7) / 0.3), a = f(t), b = f(t - len), o: Pose = {}; for (const n of new Set([...Object.keys(a), ...Object.keys(b)]) as Set<BoneName | 'y' | 'z'>) { if (n === 'y' || n === 'z') o[n] = (a[n] ?? 0) * (1 - k) + (b[n] ?? 0) * k; else { const p = a[n] ?? [0, 0, 0], q = b[n] ?? [0, 0, 0]; o[n] = [0, 1, 2].map((i) => p[i] * (1 - k) + q[i] * k) as [number, number, number] } } return o })
for (const f of readdirSync(dir).filter((f) => f.endsWith('.bin'))) {
  const id = f.slice(0, -4), b = readFileSync(`${dir}/${f}`), bind = JSON.parse(b.subarray(4, 4 + b.readUInt32LE(0)).toString()).bind as B
  if (KIND[id]) {
    const S = moves(id, KIND[id]), G = STYLE[id], g = (p: Pose) => ground(bind, p, G.robe), step = (v: number) => bake(1 / cadence(v, G), (t) => gait(bind, t * cadence(v, G) * Math.PI * 2, v, G), 24)
    out[id] = { idle: loop(4, (t) => g(S.idle(t))), walk: step(WALK), run: step(RUN[id]), unravel: bake(S.hit[2].len + 0.3, (t) => g(sample(S.hit[2], t))), listen: loop(3.2, (t) => g(S.listen(t, 0.7))), seeoff: bake(SEE, (t) => g(seeoff(t))), lookback: bake(TURN, (t) => g(lookback(t, 1))) }
  } else { const S = id === 'cat' ? CAT : DOG, soft = id === 'cat' ? 1 : 0, step = (v: number) => bake(1 / cadence4(v, soft), (t) => gait4(bind, t * cadence4(v, soft) * Math.PI * 2, v, soft), 24); out[id] = { idle: loop(4, S.stand), walk: step(2.4), run: step(8.5), sit: loop(3.6, (t) => seat(bind, S.sit(t))), howl: bake(1.2, (t) => seat(bind, S.howl(t))) } }
}
process.stdout.write(JSON.stringify(out))
