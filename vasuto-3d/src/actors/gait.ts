import type { BoneName, Pose } from './rig'

/** 歩きと走り。先に足の裏の行き先を決め、床についた足は体の速さと同じだけ後ろへ送る。膝と足首は、そこから逆に解く。だから滑らず、めりこまない */
type V = [number, number, number]
type Bind = Record<BoneName, V>
/** 人ごとの歩き癖。lean 前かがみ、arm 腕の振り、out ひじの開き、elbow 走るときのひじ、bounce 弾み、pace 足の速さ、robe すその長さ（1 は足首まで） */
export type Style = { lean: number; arm: number; out: number; elbow: number; bounce: number; pace: number; robe: number }
const style = (o: Partial<Style> = {}): Style => ({ lean: 13, arm: 1, out: 7, elbow: 78, bounce: 1, pace: 1, robe: 0, ...o })
export const STYLE: Record<string, Style> = {
  yuki: style(), aya: style({ lean: 8, arm: 0.5, out: 15, elbow: 40, bounce: 0.6, robe: 1 }), neo: style({ lean: 19, arm: 1.1, pace: 1.06, robe: 0.35 }), matsu: style({ lean: 5, arm: 0.4, out: 9, elbow: 34, bounce: 0.5, robe: 1 }), cosmos: style({ lean: 9, arm: 0.65, out: 11, elbow: 46, bounce: 0.8, robe: 0.8 }),
  machi: style({ lean: 15, arm: 0.9, out: 13, elbow: 66, bounce: 0.85, pace: 0.96 }), oto: style({ lean: 9, out: 10, elbow: 70, bounce: 1.2 }), hoshi: style({ lean: 9, arm: 0.72, out: 19, elbow: 52, bounce: 1.7, pace: 0.88 }),
}
const D = 180 / Math.PI, TAU = Math.PI * 2, mix1 = (a: number, b: number, k: number) => a + (b - a) * k, cl = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x), sm = (a: number, b: number, x: number) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t) }
/** 二つの姿勢をまぜる */
export const mix = (p: Pose, q: Pose, k: number): Pose => { if (k <= 0) return p; if (k >= 1) return q; const o: Pose = {}; for (const n of new Set([...Object.keys(p), ...Object.keys(q)]) as Set<BoneName | 'y' | 'z'>) { if (n === 'y' || n === 'z') o[n] = mix1(p[n] ?? 0, q[n] ?? 0, k); else { const a = p[n] ?? [0, 0, 0], b = q[n] ?? [0, 0, 0]; o[n] = [mix1(a[0], b[0], k), mix1(a[1], b[1], k), mix1(a[2], b[2], k)] } } return o }

/** 一本の足。つけ根、ひざ、足首の場所から長さと元の角度を出す */
type Leg = { h: number; z: number; a: number; b: number; ra: number; rb: number; ak: number; fz: number }
const leg = (B: Bind, n: [BoneName, BoneName, BoneName]): Leg => { const [p, q, r] = n.map((k) => B[k]); return { h: p[1], z: p[2], a: Math.hypot(p[1] - q[1], p[2] - q[2]), b: Math.hypot(q[1] - r[1], q[2] - r[2]), ra: Math.atan2(q[2] - p[2], p[1] - q[1]), rb: Math.atan2(r[2] - q[2], q[1] - r[1]), ak: r[1], fz: r[2] } }
/** 足首を (z, y) に置くための角度。way は膝の向き */
const solve = (L: Leg, z: number, y: number, pitch: number, way = 1): [number, number, number] => { const dz = z - L.z, dy = y - L.h, d = Math.max(Math.abs(L.a - L.b) + 0.02, Math.min((L.a + L.b) * 0.9985, Math.hypot(dz, dy))), t = Math.atan2(dz, -dy), up = t + way * Math.acos(cl((L.a * L.a + d * d - L.b * L.b) / (2 * L.a * d) * 0.5 + 0.5) * 2 - 1), lo = t - way * Math.acos(cl((L.b * L.b + d * d - L.a * L.a) / (2 * L.b * d) * 0.5 + 0.5) * 2 - 1), u = -(up - L.ra) * D, w = -(lo - L.rb) * D; return [u, w - u, pitch - w] }
/** 着地の間に合う速さで行き来する足先。u は 0 から 1、前半 duty が床の上 */
const travel = (u: number, duty: number, R: number) => { if (u < duty) return R * (1 - (2 * u) / duty); const w = (u - duty) / (1 - duty), m = -Math.min(2.2, (2 * (1 - duty)) / duty) * R, a = w * w, b = a * w; return -R * (2 * b - 3 * a + 1) + m * (b - 2 * a + w) + R * (3 * a - 2 * b) + m * (b - a) }
const sole = (z: number, pitch: number, ak: number, ball: number): [number, number] => { const t = Math.max(0, pitch) / D; return [z - ball * Math.cos(t) + ak * Math.sin(t), ball * Math.sin(t) + ak * Math.cos(t)] }

const HL: [BoneName, BoneName, BoneName] = ['legL', 'shinL', 'footL'], HR: [BoneName, BoneName, BoneName] = ['legR', 'shinR', 'footR'], FL: [BoneName, BoneName, BoneName] = ['armL', 'foreL', 'handL'], FR: [BoneName, BoneName, BoneName] = ['armR', 'foreR', 'handR']
const BALL = 0.115
/** 二本足。一秒あたりの歩みの数（左右で一つ）と、床にいる割合、足の幅。v は体の大きさで割った速さ */
const beat = (v: number, s: Style) => { const run = sm(2, 3.6, v), duty = mix1(0.6, mix1(0.28, 0.25, s.robe), run); let f = (0.9 + 0.36 * Math.min(v, 2.6) + 0.06 * Math.max(0, v - 2.6)) * s.pace; const top = mix1(mix1(0.325, 0.21, s.robe), mix1(0.42, 0.31, s.robe), run); f = Math.max(f, (v * duty) / (2 * top)); return { run, duty, f, R: (v * duty) / (2 * f) } }
export const cadence = (v: number, s: Style) => beat(v, s).f
export const gait = (B: Bind, p: number, v: number, s: Style): Pose => {
  const { run, duty, R } = beat(v, s), k = sm(0, 0.16, R), o: Pose = {}, c = -0.01 - 0.1 * run * (R / 0.45), lift = mix1(0.055, mix1(0.3, 0.1, s.robe), run) * k, off = (1 - s.robe * 0.55) * k
  const foot = (u: number, L: Leg): [number, number, number] => {
    const z = travel(u, duty, R) + c + L.fz + BALL; let pitch: number, up = 0
    if (u < duty) { const q = u / duty; pitch = q < 0.2 ? mix1(-13, 0, sm(0, 0.2, q)) * (1 - run * 0.6) : mix1(0, mix1(38, 46, run), sm(mix1(0.55, 0.45, run), 1, q)) } else { const w = (u - duty) / (1 - duty); pitch = mix1(mix1(38, 46, run), 0, sm(0, 0.55, w)) + mix1(0, -13 * (1 - run * 0.6), sm(0.6, 1, w)) + run * 38 * Math.sin(Math.PI * cl(w / 0.6)); up = lift * Math.pow(Math.sin(Math.PI * Math.pow(w, mix1(1, 0.72, run))), 1.3) }
    pitch *= off; const [az, ay] = sole(z, pitch, L.ak, BALL); return [az, ay + up, pitch]
  }
  const L = leg(B, HL), Rr = leg(B, HR), len = (L.a + L.b) * 0.992, cap = (q: number) => { const [z, ay] = foot(q, L), d = z - L.z; return Math.sqrt(Math.max(0.01, len * len - d * d)) + ay - L.h }; let y = -0.006
  for (let i = 0; i <= 8; i++) y = Math.min(y, cap((duty * i * 0.999) / 8))
  const u = p / TAU - Math.floor(p / TAU), now = Math.min(-0.006, ...[u, (u + 0.5) % 1].map((q) => (q < duty ? cap(q) : 9))), bob = mix1((now - y) * 0.72, -0.02 * s.bounce * Math.cos(2 * TAU * (u - duty / 2)), run) * k; y += bob
  for (const [a, U, n, side] of [[u, L, HL, 1], [(u + 0.5) % 1, Rr, HR, -1]] as [number, Leg, typeof HL, number][]) { const [z, ay, pitch] = foot(a, U), r = solve({ ...U, h: U.h + y }, z, ay, pitch); o[n[0]] = [r[0], 0, side * mix1(1.2, -1.6, run)]; o[n[1]] = [r[1], 0, 0]; o[n[2]] = [r[2], 0, side * mix1(-1.2, 1.6, run)] }
  // 腕は足と逆に。歩くときは小さく、走るときは大きく
  const w = Math.cos(TAU * (u - 0.03)), A = mix1(15, 40, run) * s.arm * k, e = mix1(16, s.elbow, run), hop = Math.cos(2 * TAU * (u - 0.08))
  o.armL = [w * A - mix1(1, 6, run), 0, mix1(5, s.out, run)]; o.armR = [-w * A - mix1(1, 6, run), 0, -mix1(5, s.out, run)]; o.foreL = [-e + w * A * mix1(0.35, 0.28, run), mix1(0, -10, run), 0]; o.foreR = [-e - w * A * mix1(0.35, 0.28, run), mix1(0, 10, run), 0]; o.handL = [-6, 0, 0]; o.handR = [-6, 0, 0]
  const tw = -w * mix1(3.5, 7, run) * k * (0.5 + s.arm * 0.5); o.spine = [mix1(-2, s.lean, run) * k + hop * run, tw, -Math.sin(TAU * u) * 1.1 * k]; o.head = [-mix1(1, s.lean * 0.7, run) * k - hop * 0.8 * run, -tw * 0.85, Math.sin(TAU * u) * 0.8 * k]
  o.hair = [mix1(3, 12, run) + hop * mix1(1.5, 4, run), w * 3, 0]; o.skirt = [mix1(4, 26, run) + hop * 4, 0, 0]; o.saya = [mix1(6, 26, run), 8, 0]; o.y = y; return o
}

/** 四本足。ゆっくりなら一本ずつ、速くなると対角の二本が組になる */
const beat4 = (v: number, soft: number) => { const run = sm(1.6, 4.5, v), duty = mix1(0.62, 0.23, run); let f = 1.2 + 0.36 * Math.min(v, 4) + 0.12 * Math.max(0, v - 4); f = Math.max(f * (1 - soft * 0.1), (v * duty) / (2 * mix1(0.09 + soft * 0.015, 0.15 + soft * 0.04, run))); return { run, duty, f, R: (v * duty) / (2 * f) } }
export const cadence4 = (v: number, soft = 0) => beat4(v, soft).f
export const gait4 = (B: Bind, p: number, v: number, soft = 0): Pose => {
  const { run, duty, R } = beat4(v, soft), k = sm(0, 0.08, R), o: Pose = {}, u = p / TAU - Math.floor(p / TAU), lift = mix1(0.05, 0.1, run) * k, legs: [typeof HL, number, number][] = [[HL, 0, 1], [HR, 0.5, 1], [FL, mix1(0.25, 0.5, run), -1], [FR, mix1(0.75, 1, run), -1]]
  let y = -0.004 - 0.02 * soft * k; const one = leg(B, HL), len = (one.a + one.b) * 0.985; y = Math.min(y, Math.sqrt(len * len - R * R) + one.ak - one.h) + mix1(0, -0.026 * Math.cos(2 * TAU * (u - duty / 2)), run) * k
  for (const [n, off, way] of legs) { const L = leg(B, n), a = (u + off) % 1, z = travel(a, duty, R) + L.fz + (way > 0 ? 0.1 - soft * 0.045 : 0.01) * k, w = a < duty ? 0 : (a - duty) / (1 - duty), up = lift * Math.pow(Math.sin(Math.PI * w), 1.2), r = solve({ ...L, h: L.h + y }, z, L.ak + up, Math.sin(Math.PI * w) * 46 * k, way); o[n[0]] = [r[0], 0, 0]; o[n[1]] = [r[1], 0, 0]; o[n[2]] = [r[2], 0, 0] }
  const c = Math.cos(2 * TAU * u), s = Math.sin(TAU * u); o.head = [(-3 + c * mix1(2.5, 4, run)) * k, 0, s * 1.5]; o.hair = [mix1(4, 20, run) * k + c * 9 * run, 0, 0]; o.skirt = [-22 * run, s * mix1(10, 16, run), 0]; o.y = y; return o
}

/** 立った姿勢の足を、床にぴたりとつける。高く上げた足と、跳んでいる間は、そのままにする */
export const ground = (B: Bind, p: Pose, robe = 0): Pose => {
  const y0 = p.y ?? 0; if (y0 > 0.05) return p; const o: Pose = { ...p }; if (robe > 0.6) { const deep = Math.max(y0, -0.045); if (deep !== y0) { o.y = deep; for (const n of ['legL', 'legR', 'shinL', 'shinR', 'footL', 'footR'] as BoneName[]) { const v = p[n]; if (v) o[n] = [v[0] * 0.35, v[1], v[2] * 0.7] } } }
  let y = o.y ?? 0; const set = [HL, HR].map((n) => { const L = leg(B, n), a = o[n[0]] ?? [0, 0, 0], b = o[n[1]] ?? [0, 0, 0], f = o[n[2]] ?? [0, 0, 0], t = L.ra - a[0] / D, w = L.rb - (a[0] + b[0]) / D, z = L.z + L.a * Math.sin(t) + L.b * Math.sin(w), h = L.h + y - L.a * Math.cos(t) - L.b * Math.cos(w); return { n, L, z, h, a, f, pitch: a[0] + b[0] + f[0] } })
  const to = set.map((q) => { const pitch = Math.max(0, Math.min(52, q.pitch)) * (robe > 0.6 ? 0.3 : 1), t = pitch / D; return { pitch, ay: BALL * Math.sin(t) + q.L.ak * Math.cos(t), up: 0 } })
  set.forEach((q, i) => { to[i].up = sm(0.1, 0.24, q.h - to[i].ay) }); set.forEach((q, i) => { if (to[i].up > 0.5) return; const d = q.z - q.L.z, m = (q.L.a + q.L.b) * 0.992; y = Math.min(y, Math.sqrt(Math.max(0.02, m * m - d * d)) + to[i].ay - q.L.h) })
  set.forEach((q, i) => { const k = 1 - to[i].up; if (k <= 0) return; const r = solve({ ...q.L, h: q.L.h + y }, q.z, to[i].ay, to[i].pitch), b = o[q.n[1]] ?? [0, 0, 0]; o[q.n[0]] = [mix1(q.a[0], r[0], k), q.a[1], q.a[2]]; o[q.n[1]] = [mix1(b[0], r[1], k), b[1], b[2]]; o[q.n[2]] = [mix1(q.f[0], r[2], k), q.f[1], q.f[2] - q.a[2] * k * 0.8] }); o.y = y; return o
}

const bow = (t: number, a: number, b: number) => sm(0, a, t) * (1 - sm(b, b + 0.7, t))
/** 見送る。片手を胸に、もう片方の手のひらをゆっくり空へ。光を目で追う */
export const SEE = 3.4
export const seeoff = (t: number): Pose => { const k = bow(t, 0.9, SEE - 0.7), b = Math.sin(t * 1.7), u = sm(0.3, 2, t); return { legL: [-5, 0, 3], shinL: [8, 0, 0], legR: [5, 0, -4], shinR: [5, 0, 0], spine: [-5 * k + b, -7 * k, 0], head: [(-9 - 13 * u) * k - b, 9 * k, 3 * k], armR: [-(30 + 34 * u) * k, 0, -(8 + 5 * k)], foreR: [-(48 - 20 * u) * k - 12, 0, 0], handR: [-22 * k, 0, 0], armL: [-24 * k, 0, 6], foreL: [-84 * k - 10, -44 * k, 0], handL: [-8, 0, 0], hair: [6 + b * 3, b * 3, 0], y: -0.004 } }
/** ふり返る。頭、肩の順に、うしろへ顔を向ける。way は向く側 */
export const TURN = 3.2
export const lookback = (t: number, way = 1): Pose => { const h = bow(t, 0.7, TURN - 1), s = bow(t - 0.12, 1, TURN - 1.05), b = Math.sin(t * 1.6); return { legL: [-4 - way * 3 * s, 0, 4], shinL: [8, 0, 0], legR: [4 + way * 3 * s, 0, -5], shinR: [6, 0, 0], spine: [2 + b * 0.8, way * 48 * s, 0], head: [-3 - b * 0.6, way * 64 * h, way * 5 * h], armL: [-4 - way * 10 * s, 0, 9 + 3 * s], foreL: [-20, 0, 0], armR: [-4 + way * 10 * s, 0, -9 - 3 * s], foreR: [-20, 0, 0], hair: [4 + b * 2, -way * 26 * h, 0], y: -0.004 } }
/** 四本足が座る。体を起こす角度と足の曲げを、その子の骨の長さから決めて、足の裏を床にそろえる */
export const seat = (B: Bind, p: Pose, drop = 0.2): Pose => {
  const k = Math.min(1, Math.abs(p.hips?.[0] ?? 0) / 40); if (k < 0.02) return p
  const s = p.spine?.[0] ?? 0, C = B.hips, S = B.spine, A = B.armL, L = B.legL, N = B.shinL, F = B.footL, up = (y: number, z: number, d: number) => y * Math.cos(d / D) - z * Math.sin(d / D)
  const y = -drop, high = (h: number) => C[1] + y + up(S[1] - C[1], S[2] - C[2], h) + up(A[1] - S[1], A[2] - S[2], h + s) - A[1] * 0.99
  let a = -65, b = 0; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (high(m) > 0) a = m; else b = m }
  const h = (a + b) / 2, base = C[1] + y + up(L[1] - C[1], L[2] - C[2], h), w = 38, T = -Math.acos(Math.max(-0.25, Math.min(1, (base - F[1] - (N[1] - F[1]) * Math.cos(w / D)) / (L[1] - N[1])))) * D, o: Pose = { ...p, y: y * k, hips: [h * k, 0, 0] }
  for (const [n, v] of [['armL', -h - s], ['armR', -h - s], ['foreL', 0], ['foreR', 0], ['handL', 0], ['handR', 0], ['legL', T - h], ['legR', T - h], ['shinL', w - T], ['shinR', w - T], ['footL', -w], ['footR', -w]] as [BoneName, number][]) { const q = p[n] ?? [0, 0, 0]; o[n] = [v * k, q[1], q[2]] }
  return o
}
