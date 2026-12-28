import { BufferAttribute, BufferGeometry, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, InterleavedBuffer, InterleavedBufferAttribute, Mesh, PlaneGeometry } from 'three'
import type { ShaderMaterial, Texture } from 'three'
import { ART, picture, unpack } from './art'
import { COMMON, light, raw } from './material'
import UV from '../town/props.json'

/** 絵の起伏から作った店と壁。w と h はメートル */
export type Kind = 'eki' | 'hana' | 'kissa' | 'akari' | 'oto' | 'hon' | 'kabeA' | 'kabeB' | 'onshitsu' | 'kanban'
export const SIZE: Record<Kind, [number, number]> = { eki: [8.48, 9.73], hana: [7.58, 10.28], kissa: [4.9, 10.18], akari: [4.3, 8.58], oto: [4.92, 10.18], hon: [5.83, 8.88], kabeA: [6, 9.58], kabeB: [6, 9.58], onshitsu: [3.5, 3.03], kanban: [3.25, 4.88] }
const bins = import.meta.glob<string>('../town/*.bin', { query: '?inline', import: 'default' }), pics = import.meta.glob<string>('../town/*.webp', { query: '?url', import: 'default', eager: true })

/** 絵の色をそのまま出す。灯りだけ、すこし強める */
const paint = (map: Texture) => raw({ side: DoubleSide, uniforms: { tC: { value: map } }, vertexShader: `attribute float aS; attribute vec4 aI; varying vec3 vW; varying vec2 vU; varying float vS; varying vec4 vI; void main(){ vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vW=w.xyz; vU=uv; vS=aS; vI=aI; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `varying vec3 vW; varying vec2 vU; varying float vS; varying vec4 vI; uniform sampler2D tC; ${COMMON} void main(){ if(uMir>.5&&vW.y<0.) discard; if(veil(vW)) discard; vec3 t=texture2D(tC,vU).rgb; vec3 c=ink(t); float pk=max(t.r,max(t.g,t.b)),cool=t.b-t.r; float lamp=smoothstep(.62,.95,pk)*smoothstep(.5,.0,cool-.25*pk)+smoothstep(.35,.7,t.r-t.b);
    c*=mix(vec3(1.),mix(vec3(1.12,.95,.94),vec3(.9,1.02,1.06),vI.x),1.-min(lamp,1.)); c*=vS; c*=mix(1.,.62+.5*uLit,min(lamp,1.)); c+=c*smoothstep(.75,1.,pk)*.55*uLit; c+=c*(waveLight(vW)*.9+uKey*exp(-length(vW-uHero)*.3)*.45); gl_FragColor=vec4(fogged(c,vW),1.); }` })

type Head = { w: number; h: number; n: [number, number, number, number] }
export type Shop = { hi: BufferGeometry; lo: BufferGeometry; mat: ShaderMaterial }
/** 形と絵を一組読む。近くで見る細かい面と、遠くで見る粗い面が入っている */
export const loadShop = async (k: Kind): Promise<Shop> => {
  const [{ head, body }, t] = await Promise.all([bins[`../town/${k}.bin`]().then((u) => unpack<Head>(u)), picture(pics[`../town/${k}.webp`], false, true)]); let at = 0
  const part = (v: number, i: number) => {
    const g = new BufferGeometry(), src = new DataView(body, at, v * 12), pos = new Float32Array(v * 3), rest = new Uint16Array(v * 4); for (let q = 0; q < v; q++) { const o = q * 12; pos[q * 3] = src.getInt16(o, true) / 1000; pos[q * 3 + 1] = src.getInt16(o + 2, true) / 1000; pos[q * 3 + 2] = src.getInt16(o + 4, true) / 1000; rest[q * 4] = src.getUint16(o + 6, true); rest[q * 4 + 1] = src.getUint16(o + 8, true); rest[q * 4 + 2] = src.getUint16(o + 10, true) } at += v * 12
    const ib = new InterleavedBuffer(rest, 4); g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('aS', new InterleavedBufferAttribute(ib, 1, 0, true)); g.setAttribute('uv', new InterleavedBufferAttribute(ib, 2, 1, true)); g.setIndex(new BufferAttribute(new Uint32Array(body.slice(at, at + i * 4)), 1)); at += i * 4; return g
  }
  const [a, b, c, d] = head.n, hi = part(a, b), lo = part(c, d); return { hi, lo, mat: paint(t) }
}

export type Prop = keyof typeof UV
/** 花、鉢、街灯、提灯、人影。一枚の絵をまとめて置く。ry が null なら、いつもこちらを向く */
export class Cards {
  private p: number[] = []; private u: number[] = []; private k: number[] = []; mesh!: Mesh
  /** x,y,z は下の中央。h は高さ、sway は風のゆれ、far は近づくと消える人影 */
  add(n: Prop, x: number, y: number, z: number, h: number, o: { ry?: number; sway?: number; flip?: boolean; ghost?: boolean; tone?: number; hue?: number; puff?: boolean } = {}) { const q = UV[n], w = (h * q[2] * 1024) / (q[3] * 1220); this.p.push(x, y, z, h); this.u.push(o.flip ? q[0] + q[2] : q[0], q[1], o.flip ? -q[2] : q[2], q[3]); this.k.push(w, o.puff ? -199 : o.ry ?? -99, o.sway ?? 0, (o.ghost ? 10 : 0) + (o.hue ? o.hue * 20 : 0) + (o.tone ?? 1)) }
  build() {
    const g = new InstancedBufferGeometry(), b = new PlaneGeometry(1, 1); g.index = b.index; g.setAttribute('position', b.getAttribute('position')); g.setAttribute('uv', b.getAttribute('uv')); for (const [n, a] of [['iP', this.p], ['iU', this.u], ['iK', this.k]] as [string, number[]][]) g.setAttribute(n, new InstancedBufferAttribute(new Float32Array(a), 4)); g.instanceCount = this.p.length / 4
    this.mesh = new Mesh(g, raw({ side: DoubleSide, uniforms: { tC: { value: ART.props } }, vertexShader: `attribute vec4 iP,iU,iK; varying vec2 vU; varying vec3 vW; varying vec2 vK; uniform float uTime; void main(){ float t=uv.y; vec3 r; if(iK.y<-50.){ vec2 e=normalize(cameraPosition.xz-iP.xz+1e-3); r=vec3(e.y,0.,-e.x); } else r=vec3(cos(iK.y),0.,-sin(iK.y)); float s=sin(uTime*.9+iP.x*1.7+iP.z*2.3)*iK.z; float hang=iK.z<0.?1.-t:t; vec3 upv=vec3(0.,1.,0.),lift=vec3(0.); if(iK.y<-150.){ vec3 e3=normalize(cameraPosition-iP.xyz); upv=normalize(vec3(0.,1.,0.)-e3*e3.y*.92); r=normalize(cross(upv,e3)); lift=(vec3(0.,1.,0.)-upv)*iP.w*.5; } vec3 p=iP.xyz+lift+r*(position.x*iK.x+s*hang*iP.w)+upv*(t*iP.w); vU=vec2(iU.x+uv.x*iU.z,iU.y+(1.-t)*iU.w); vW=p; vK=vec2(iK.w,iP.w); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: `varying vec2 vU; varying vec3 vW; varying vec2 vK; uniform sampler2D tC; ${COMMON} void main(){ if(uMir>.5&&vW.y<0.) discard; if(veil(vW)) discard; vec4 t=texture2D(tC,vU); vec2 q=fwidth(vU*vec2(1024.,1220.)); float lod=max(0.,log2(max(q.x,q.y))); if(t.a*(1.+lod*.28)<.5) discard; float L=length(vW-cameraPosition); if(L<1.6&&h21(gl_FragCoord.xy)>smoothstep(.5,1.6,L)) discard; if(uMir<.5&&vW.y>uHero.y+3.8&&L<8.5&&h21(floor(gl_FragCoord.xy))>smoothstep(5.5,8.5,L)) discard; float hue=floor(vK.x/20.+.01),k0=vK.x-hue*20.,ghost=step(9.,k0),tone=k0-10.*ghost; if(ghost>.5){ float n=max(smoothstep(4.5,2.2,length(vW.xz-uHero.xz)),smoothstep(4.,2.5,L)); if(h21(floor(gl_FragCoord.xy))<n*1.02) discard; }
        vec3 c=ink(t.rgb)*smoothstep(.2,.85,t.a)*tone; if(hue>.5){ float y=dot(c,vec3(.3,.5,.2)); c=hue<1.5?mix(vec3(.55,.07,.03),vec3(1.25,.42,.09),smoothstep(.05,.5,y))*(y*1.5+.03):mix(vec3(.10,.26,.07),vec3(.62,.85,.28),smoothstep(.05,.5,y))*(y*1.25+.02); } float pk=max(t.r,max(t.g,t.b)); c+=c*smoothstep(.82,1.,pk)*smoothstep(.75,1.,t.g)*uLit*.9; c+=c*(waveLight(vW)*.8+uKey*exp(-length(vW-uHero)*.3)*.35); gl_FragColor=vec4(fogged(c,vW),1.); }` })); this.mesh.frustumCulled = false; this.mesh.layers.enable(1); this.mesh.renderOrder = 4; return this.mesh
  }
}
/** 灯りのにじみ。空中の丸い光と、床に落ちる光だまり */
export class Glows {
  private p: number[] = []; private c: number[] = []
  add(x: number, y: number, z: number, r: number, c: [number, number, number], floor = false) { this.p.push(x, y, z, r); this.c.push(...c, floor ? 1 : 0) }
  build() {
    const g = new InstancedBufferGeometry(), b = new PlaneGeometry(2, 2); g.index = b.index; g.setAttribute('position', b.getAttribute('position')); g.setAttribute('iP', new InstancedBufferAttribute(new Float32Array(this.p), 4)); g.setAttribute('iC', new InstancedBufferAttribute(new Float32Array(this.c), 4)); g.instanceCount = this.p.length / 4
    const m = new Mesh(g, light({ side: DoubleSide, vertexShader: `attribute vec4 iP,iC; varying vec2 vU; varying vec4 vC; varying float vL; void main(){ vU=position.xy; vC=iC; vec4 v=viewMatrix*vec4(iP.xyz,1.); if(iC.w>.5) v=viewMatrix*vec4(iP.xyz+vec3(position.x,0.,-position.y)*iP.w,1.); else v.xy+=position.xy*iP.w; vL=-v.z; gl_Position=projectionMatrix*v; }`, fragmentShader: `varying vec2 vU; varying vec4 vC; varying float vL; uniform float uMir,uLit; void main(){ if(uMir>.5&&vC.w>.5) discard; float d=length(vU); float a=max(0.,1.-d); a=a*a*(vC.w>.5?1.:.45+.9*a*a); gl_FragColor=vec4(vC.rgb*a*uLit*exp(-vL*.012)*smoothstep(.4,2.,vL),1.); }` })); m.frustumCulled = false; m.renderOrder = 9; m.layers.enable(1); return m
  }
}
