// 拾える心。ほどいた怨霊が落とす。へっている時ほど、よく出る
import { ExtrudeGeometry, Mesh, ShaderMaterial, Shape, Vector3 } from 'three'
import type { Scene } from 'three'
import { L } from './look'

const shape = () => { const s = new Shape(); s.moveTo(0, -0.5); s.bezierCurveTo(-0.16, -0.32, -0.56, -0.1, -0.56, 0.2); s.bezierCurveTo(-0.56, 0.5, -0.16, 0.56, 0, 0.26); s.bezierCurveTo(0.16, 0.56, 0.56, 0.5, 0.56, 0.2); s.bezierCurveTo(0.56, -0.1, 0.16, -0.32, 0, -0.5); return s }
let geo: ExtrudeGeometry | null = null, mat: ShaderMaterial | null = null
const make = () => new Mesh((geo ??= (() => { const g = new ExtrudeGeometry(shape(), { depth: 0.12, bevelEnabled: true, bevelThickness: 0.13, bevelSize: 0.1, bevelSegments: 4, curveSegments: 10 }); g.translate(0, 0, -0.06); return g })()), (mat ??= new ShaderMaterial({ uniforms: { uT: L.uT }, vertexShader: 'varying vec3 n,v,p; void main(){ p=position; vec4 q=modelViewMatrix*vec4(position,1.); n=normalMatrix*normal; v=-q.xyz; gl_Position=projectionMatrix*q; }', fragmentShader: 'varying vec3 n,v,p; uniform float uT; void main(){ vec3 N=normalize(n),V=normalize(v); float f=pow(1.-abs(dot(N,V)),2.2),s=pow(max(dot(N,normalize(V+vec3(-.5,.8,.4))),0.),28.); vec3 c=mix(vec3(.92,.16,.30),vec3(1.,.50,.52),smoothstep(-.5,.5,p.y)); c+=vec3(1.,.72,.55)*f*.8+vec3(1.)*s*.9; c*=1.+.12*sin(uT*5.); gl_FragColor=vec4(c,1.); }' })))
type Bit = { m: Mesh; p: Vector3; v: Vector3; t: number; stay: boolean }
export class Kokoro {
  list: Bit[] = []
  constructor(private scene: Scene) {}
  put(p: Vector3, floor: number, stay = false) { if (this.list.length > 5) return; const m = make(), a = Math.random() * 6.283, q = { m, p: p.clone().setY(stay ? floor : p.y + 0.6), v: new Vector3(Math.sin(a) * (stay ? 0 : 2.4), stay ? 0 : 6, Math.cos(a) * (stay ? 0 : 2.4)), t: 0, stay }; m.position.copy(q.p); m.scale.setScalar(0.01); this.scene.add(m); this.list.push(q) }
  /** 近づくと、すっと寄ってくる。拾われた所を返す */
  step(dt: number, who: Vector3[], want: boolean, fit: (v: Vector3) => void, spark: (p: Vector3) => void): Vector3[] {
    const got: Vector3[] = []
    this.list = this.list.filter((q) => {
      q.t += dt; q.v.y -= 16 * dt; q.p.addScaledVector(q.v, dt); const y = q.p.y, f = q.p.clone(); fit(f); if (Math.abs(q.v.x) + Math.abs(q.v.z) > 0.05) { q.p.x = f.x; q.p.z = f.z } if (y <= f.y) { q.p.y = f.y; q.v.y = q.v.y < -3 ? -q.v.y * 0.35 : 0; q.v.x *= 0.5; q.v.z *= 0.5 } else q.p.y = y
      if (want && q.t > 0.45) for (const w of who) { const d = Math.hypot(w.x - q.p.x, w.z - q.p.z); if (d < 0.95) { got.push(q.p.clone()); q.m.removeFromParent(); return false } if (d < 3.2) { const k = Math.min(1, (9 * dt * (1.4 - d / 3.2)) / d); q.p.x += (w.x - q.p.x) * k; q.p.z += (w.z - q.p.z) * k; break } }
      const left = 18 - q.t; if (!q.stay && left <= 0) { q.m.removeFromParent(); return false } const s = Math.min(1, q.t * 5) * (1 + 0.09 * Math.max(0, Math.sin(q.t * 5.2)) ** 3); q.m.scale.setScalar(s * 0.72); q.m.position.set(q.p.x, q.p.y + 0.95 + Math.sin(q.t * 2.4) * 0.1, q.p.z); q.m.rotation.y = Math.sin(q.t * 1.7) * 0.6; q.m.rotation.x = -0.35; q.m.visible = q.stay || left > 4 || Math.floor(left * 7) % 2 === 0; if (Math.random() < dt * 5) spark(q.m.position); return true
    }); return got
  }
  see(on: boolean) { if (!on) for (const q of this.list) q.m.position.y = -99 }
  clear() { for (const q of this.list) q.m.removeFromParent(); this.list = [] }
}
