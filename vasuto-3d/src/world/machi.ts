import { BufferGeometry, Float32BufferAttribute, Matrix4, Mesh, Vector3 } from 'three'
import { COMMON, raw } from './material'
import type { Sculpt } from './sculpt'

type C3 = [number, number, number]
const V = (x: number, y: number, z: number) => new Vector3(x, y, z)
const TILE: C3 = [0.05, 0.062, 0.17], BEAM: C3 = [0.1, 0.045, 0.06], TIMBER: C3 = [0.15, 0.066, 0.07]
/** 塗りの番号。30 は瓦、31 は板張りと灯りのもれる窓 */
const KAWARA = 30, ITA = 31

/** 瓦の切り妻屋根。棟は間口にそう。原点は表の中央の軒下、奥が -z。軒先はすこし反る */
export const yane = (F: Sculpt, w: number, D: number, y: number, rise: number, out = 0.85, seed = 0) => {
  const N = 6, half = D / 2 + out, W = w / 2 + 0.32, tone = 0.8 + ((seed * 7) % 5) * 0.09, c = TILE.map((v) => v * tone) as C3
  for (const s of [1, -1]) { // 表の流れと裏の流れ
    const rows = Array.from({ length: N + 1 }, (_, i) => { const t = i / N, yy = y + rise * Math.pow(t, 1.18) - 0.28 * (1 - t), z = -D / 2 + s * half * (1 - t); return Array.from({ length: 7 }, (_, j) => { const u = j / 3 - 1, a = Math.pow(Math.abs(u), 5) * 0.22 * (1 - t); return V(u * W * s, yy + a, z) }) })
    F.grid(rows, { c, k: KAWARA, flat: false }, w / 0.3, Math.hypot(half, rise) / 0.34)
    const e = rows[0]; F.grid([e.map((p) => V(p.x, p.y - 0.2, p.z - s * 0.05)), e], { c: BEAM, flat: true }); F.grid([e.map((p) => V(p.x, y - 0.12, -D / 2 + s * (D / 2 - 0.05))), e.map((p) => V(p.x, p.y - 0.2, p.z - s * 0.05))], { c: BEAM.map((v) => v * 0.7) as C3, k: 2, flat: true }, w / 0.5, 1)
  }
  F.move(0, 0, -D / 2, () => { F.block(w + 0.75, 0.34, 0.42, y + rise - 0.1, { c: c.map((v) => v * 1.25) as C3 }, 1, 1, 0.1); for (const e of [-1, 1]) F.move(e * (W + 0.02), 0, 0, () => F.block(0.3, 0.62, 0.5, y + rise - 0.14, { c: c.map((v) => v * 1.4) as C3 }, 1, 1, 0.1)) })
  for (const e of [-1, 1]) { const x = e * (w / 2 - 0.02); F.grid([[V(x, y, -D), V(x, y, 0)], [V(x, y + rise * 0.9, -D / 2 - 0.02), V(x, y + rise * 0.9, -D / 2 + 0.02)]], { c: TIMBER, flat: true }); for (const s of [1, -1]) F.tube([[e * W, y + rise + 0.02, -D / 2], [e * W, y + rise * 0.42 - 0.1, -D / 2 + s * half * 0.5], [e * W, y - 0.12, -D / 2 + s * half]], 0.1, 4, { c: c.map((v) => v * 1.3) as C3 }) }
}
/** 板張りの壁。柱と、灯りのもれる格子窓 */
export const kabe = { c: TIMBER, k: ITA } as const

/** 地面の行灯。和紙を木の枠でかこむ */
export const andon = (F: Sculpt, x: number, y: number, z: number, h = 0.62) => F.move(x, y, z, () => {
  F.block(0.4, 0.09, 0.4, 0, { c: BEAM }, 1, 1, 0.02); F.block(0.27, h, 0.27, 0.09, { c: [0.6, 0.27, 0.11], e: [1, 0.55, 0.2] }, 1, 1, 0.02); F.block(0.42, 0.07, 0.42, h + 0.09, { c: BEAM }, 1, 1, 0.02)
  for (const a of [-1, 1]) for (const b of [-1, 1]) F.move(a * 0.15, 0, b * 0.15, () => F.block(0.045, h + 0.1, 0.045, 0.05, { c: BEAM }, 1, 1, 0.01))
})

/** 屋台。布の庇と、木の台と、吊りあんどん */
export const yatai = (F: Sculpt, m: Matrix4, c: C3) => F.at(m, () => {
  F.block(2.3, 0.86, 0.95, 0, { c: TIMBER, k: 2 }, 9, 1, 0.03); F.block(2.5, 0.07, 1.15, 0.86, { c: BEAM.map((v) => v * 1.5) as C3 }, 1, 1, 0.02); for (const a of [-1, 1]) for (const b of [-1, 1]) F.move(a * 1.15, 0, b * 0.55, () => F.block(0.08, b > 0 ? 2.15 : 2.6, 0.08, 0, { c: BEAM }, 1, 1, 0.01))
  for (let i = 0; i < 6; i++) { const x0 = -1.35 + i * 0.45, q = i % 2 ? c : ([0.42, 0.33, 0.3] as C3); F.grid([[V(x0, 2.02, 1.05), V(x0 + 0.45, 2.02, 1.05)], [V(x0, 2.2, 0.95), V(x0 + 0.45, 2.2, 0.95)], [V(x0, 2.72, -0.7), V(x0 + 0.45, 2.72, -0.7)]], { c: q, flat: true }) }
  for (let i = 0; i < 7; i++) F.move(-0.95 + i * 0.32, 0.93, 0.1 + (i % 2) * 0.22, () => F.lathe([[0.1, 0], [0.13, 0.06], [0.08, 0.16 + (i % 3) * 0.05], [0.01, 0.2 + (i % 3) * 0.05]], 7, { c: ([[0.5, 0.2, 0.1], [0.3, 0.4, 0.5], [0.5, 0.36, 0.14]] as C3[])[i % 3] })); F.move(0, 1.7, 0.5, () => F.lathe([[0.08, -0.2], [0.17, -0.1], [0.17, 0.1], [0.08, 0.2]], 8, { c: [0.6, 0.27, 0.1], e: [1, 0.52, 0.2] }))
})
/** 小さな木の卓と、丸い腰かけ */
export const taku = (F: Sculpt, x: number, z: number, ry: number) => F.at(new Matrix4().makeTranslation(x, 0, z).multiply(new Matrix4().makeRotationY(ry)), () => { F.block(1.15, 0.07, 0.8, 0.66, { c: BEAM.map((v) => v * 1.9) as C3, k: 2 }, 5, 1, 0.02); for (const a of [-1, 1]) for (const b of [-1, 1]) F.move(a * 0.48, 0, b * 0.3, () => F.block(0.07, 0.66, 0.07, 0, { c: BEAM }, 1, 1, 0.01)); for (const a of [-1, 1]) F.move(a * 0.95, 0, 0, () => F.lathe([[0.17, 0], [0.2, 0.36], [0.24, 0.4], [0.24, 0.46], [0.01, 0.47]], 10, { c: TIMBER })); F.move(0.1, 0.73, 0, () => F.lathe([[0.07, 0], [0.09, 0.05], [0.09, 0.2], [0.05, 0.24]], 7, { c: [0.6, 0.27, 0.1], e: [1, 0.55, 0.22] })) })

/** 街の中心の結晶。六角の柱が寄りそって立ち、内から静かに灯る */
export const kessho = () => {
  const P: number[] = [], N: number[] = [], K: number[] = [], tri = (a: Vector3, b: Vector3, c: Vector3, k: number) => { const n = new Vector3().crossVectors(b.clone().sub(a), c.clone().sub(a)).normalize(); for (const v of [a, b, c]) { P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z); K.push(k) } }
  const pillar = (x: number, z: number, r: number, h: number, tilt: number, dir: number, k: number) => {
    const m = new Matrix4().makeTranslation(x, 0.1, z).multiply(new Matrix4().makeRotationAxis(V(Math.cos(dir), 0, -Math.sin(dir)), tilt)), ring = (q: number, y: number) => Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2 + k, w = q * (i % 2 ? 1 : 0.86); return V(Math.cos(a) * w, y, Math.sin(a) * w).applyMatrix4(m) })
    const a = ring(r * 0.8, -0.4), b = ring(r, h * 0.42), c = ring(r * 0.86, h * 0.74), top = V(r * 0.12, h, r * 0.08).applyMatrix4(m)
    for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; for (const [p, q] of [[a, b], [b, c]]) { tri(p[i], q[i], q[j], k); tri(p[i], q[j], p[j], k) } tri(c[i], top, c[j], k) }
  }
  pillar(0, 0, 0.98, 6.2, 0.03, 0.6, 0.2); pillar(0.95, 0.35, 0.6, 3.9, 0.24, 1.2, 1.3)
  for (let i = 0; i < 11; i++) { const a = i * 2.4 + 0.5, q = 1.15 + (i % 3) * 0.42; pillar(Math.sin(a) * q, Math.cos(a) * q, 0.5 - (i % 3) * 0.09, 3.3 - (i % 4) * 0.62, 0.3 + (i % 3) * 0.17, a, i * 0.7) }
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(P, 3)); g.setAttribute('normal', new Float32BufferAttribute(N, 3)); g.setAttribute('aK', new Float32BufferAttribute(K, 1))
  const m = new Mesh(g, raw({ vertexShader: 'attribute float aK; varying vec3 vW,vN,vP; varying float vK; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normal; vP=position; vK=aK; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: `varying vec3 vW,vN,vP; varying float vK; ${COMMON} void main(){
    vec3 v=normalize(cameraPosition-vW),n=normalize(vN); float nv=clamp(dot(n,v),0.,1.),h=clamp(vP.y/6.2,0.,1.),br=.5+.5*sin(uTime*.7+vK*2.);
    vec3 in_=vP-v*.55; float vein=smoothstep(.10,.0,abs(cloud(in_.xz*1.3+in_.y*.45+vK)-.5))*.55, core=exp(-dot(in_.xz,in_.xz)*.75);
    vec3 cool=mix(vec3(.30,.52,1.),vec3(.78,.62,1.),.5+.5*sin(vK*3.+h*4.)); vec3 c=cool*(.13+.24*nv)+vec3(.62,.82,1.)*(core*(.16+.12*br)*smoothstep(1.,.15,h)+vein*(.26+.2*br));
    c+=textureCube(uEnv,reflect(-v,n)).rgb*(.3+1.1*pow(1.-nv,3.)); c+=mix(vec3(1.,.62,.86),vec3(.45,.95,1.),step(0.,n.x))*pow(1.-nv,2.5)*.65; c*=mix(.8,1.25,h); gl_FragColor=vec4(fogged(c,vW),1.); }` }))
  m.layers.enable(1); return m
}
