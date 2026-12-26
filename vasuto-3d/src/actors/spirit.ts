import { AnimationClip, AnimationMixer, Bone, BufferAttribute, BufferGeometry, ClampToEdgeWrapping, LinearMipmapLinearFilter, LoopOnce, LoopRepeat, Matrix4, QuaternionKeyframeTrack, Skeleton, SkinnedMesh, Texture, Vector3, VectorKeyframeTrack } from 'three'
import type { AnimationAction, ShaderMaterial, TypedArray } from 'three'
import { COMMON, raw } from '../world/material'

/** 八体の怨霊。設定画から起こした GLB（tools/spirits）を読む。並びは物語の章と同じ */
export const SPIRITS = ['aseri', 'samishisa', 'koukai', 'iji', 'wakare', 'iezu', 'jibunzeme', 'wasure'] as const
export type Act = 'idle' | 'move' | 'attack' | 'unravel' | 'light'
const files = import.meta.glob<string>('../spirits/*.glb', { query: '?inline', import: 'default' })
type Acc = { bufferView: number; componentType: number; count: number; type: string; normalized?: boolean }
type Json = { nodes: { name: string; children?: number[]; translation?: [number, number, number]; scale?: [number, number, number] }[]; meshes: { primitives: { attributes: Record<string, number>; indices: number }[] }[]; skins: { joints: number[]; inverseBindMatrices: number }[]; accessors: Acc[]; bufferViews: { byteOffset: number; byteLength: number; byteStride?: number }[]; images: { bufferView: number; mimeType: string }[]; animations: { name: string; channels: { sampler: number; target: { node: number; path: string } }[]; samplers: { input: number; output: number }[] }[] }
type Data = { geo: BufferGeometry; tex: Texture; clips: AnimationClip[]; j: Json; inv: Matrix4[] }
const SIZE: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }, NUM = { 5120: Int8Array, 5121: Uint8Array, 5123: Uint16Array, 5126: Float32Array } as Record<number, new (b: ArrayBuffer, o: number, n: number) => TypedArray>
const parse = async (url: string): Promise<Data> => {
  const s = atob(url.slice(url.indexOf(',') + 1)), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); const v = new DataView(b.buffer), n = v.getUint32(12, true), j = JSON.parse(new TextDecoder().decode(b.subarray(20, 20 + n))) as Json, bin = b.slice(28 + n).buffer
  const read = (i: number) => { const a = j.accessors[i], w = j.bufferViews[a.bufferView], k = SIZE[a.type]; if (w.byteStride === 4 && k === 3) { const q = new Int8Array(bin, w.byteOffset, a.count * 4), o = new Int8Array(a.count * 3); for (let t = 0; t < a.count; t++) for (let e = 0; e < 3; e++) o[t * 3 + e] = q[t * 4 + e]; return new BufferAttribute(o, 3, true) } return new BufferAttribute(new NUM[a.componentType](bin, w.byteOffset, a.count * k), k, !!a.normalized) }
  const geo = new BufferGeometry(), p = j.meshes[0].primitives[0]; for (const [k, to] of [['POSITION', 'position'], ['NORMAL', 'normal'], ['TEXCOORD_0', 'uv'], ['JOINTS_0', 'skinIndex'], ['WEIGHTS_0', 'skinWeight'], ['_GLOW', 'aG']]) geo.setAttribute(to, read(p.attributes[k])); geo.setIndex(read(p.indices)); geo.computeBoundingSphere()
  const im = j.images[0], w = j.bufferViews[im.bufferView], tex = new Texture(await createImageBitmap(new Blob([new Uint8Array(bin, w.byteOffset, w.byteLength)], { type: im.mimeType }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })); tex.flipY = false; tex.wrapS = tex.wrapT = ClampToEdgeWrapping; tex.minFilter = LinearMipmapLinearFilter; tex.anisotropy = 4; tex.needsUpdate = true
  const m = read(j.skins[0].inverseBindMatrices).array, inv = j.skins[0].joints.map((_, i) => new Matrix4().fromArray(m, i * 16))
  const clips = j.animations.map((a) => new AnimationClip(a.name, -1, a.channels.map((c) => { const t = read(a.samplers[c.sampler].input).array as Float32Array, o = read(a.samplers[c.sampler].output).array as Float32Array, to = j.nodes[c.target.node].name; return c.target.path === 'rotation' ? new QuaternionKeyframeTrack(`${to}.quaternion`, t, o) : new VectorKeyframeTrack(`${to}.${c.target.path === 'scale' ? 'scale' : 'position'}`, t, o) })))
  return { geo, tex, clips, j, inv }
}
const got = new Map<number, Promise<Data>>()
/** 読みこむ。二度目からはすぐに返る */
export const loadSpirit = (i: number) => { let p = got.get(i); if (!p) { p = files[`../spirits/${SPIRITS[i]}.glb`]().then(parse); p.catch(() => got.delete(i)); got.set(i, p) } return p }

const VERT = `attribute vec4 aG; varying vec3 vN,vW,vP; varying vec2 vU; varying float vG; uniform float uTime,uLoose;
#include <common>
#include <skinning_pars_vertex>
void main(){
  #include <skinbase_vertex>
  vec3 objectNormal=normal; mat4 sk=skinWeight.x*boneMatX+skinWeight.y*boneMatY+skinWeight.z*boneMatZ+skinWeight.w*boneMatW; objectNormal=(bindMatrixInverse*sk*bindMatrix*vec4(objectNormal,0.)).xyz;
  vec3 transformed=position; float g=aG.r*4.,free=smoothstep(1.3,.0,position.y)*step(g,.01); // すそほど、霧のようにゆれる
  transformed+=vec3(sin(uTime*1.3+position.y*4.+position.x*2.),0.,cos(uTime*1.1+position.y*3.7))*free*(.035+.06*uLoose);
  #include <skinning_vertex>
  vec4 w=modelMatrix*vec4(transformed,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*objectNormal); vU=uv; vG=g; vP=position; gl_Position=projectionMatrix*viewMatrix*w; }`
const FRAG = `varying vec3 vN,vW,vP; varying vec2 vU; varying float vG; uniform sampler2D uTexC; uniform float uDis,uLoose,uHit,uGain,uStone,uPre; ${COMMON}
void main(){
  keep_=1.; if(uMir>.5&&vW.y<0.) discard; vec4 t=texture2D(uTexC,vU); float dith=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
  float L=length(cameraPosition-vW); bool far=L>19.; if(far&&(t.a<.45||uDis>dith)) discard; // 遠くは形と色だけ
  if(far){ gl_FragColor=vec4(fogged(ink(t.rgb)*(uGain+vG*.32),vW),1.); } else {
  float fl=tn(vec2(vP.x+vP.z,vP.y)*3.+vec2(uTime*.1,-uTime*.28)),fl2=tn(vec2(vP.x-vP.z,vP.y)*9.+vec2(0.,-uTime*.5)); float mote=step(2.9,vG);
  float a=smoothstep(.16,.56,t.a); a*=1.-uLoose*.55*smoothstep(.62,.3,fl)*step(vG,.01)*(1.-uStone*.6); float ds=fl*.55+fl2*.45,edge=smoothstep(uDis*1.15-.2,uDis*1.15+.02,ds); if(uDis>.001&&mote<.5) a*=edge; if(a<=dith*.98+.01) discard;
  vec3 v=normalize(cameraPosition-vW),n=normalize(vN); float nv=clamp(dot(n,v),0.,1.),form=n.y*.5+.5; vec3 b=ink(t.rgb); float lum=max(b.r,max(b.g,b.b)); vec3 rt=normalize(cross(vec3(0.,1.,0.),v)); float side=dot(n,rt);
  vec3 c=b*uGain*(.62+.5*form)*(.72+.42*nv);
  float rim=pow(1.-nv,2.6); c+=(b*1.6+vec3(.012,.016,.04))*(uRimL*max(-side,0.)+uRimR*max(side,0.)+uRimT*max(n.y,0.)*.7)*rim*1.1; c+=uKey*pow(max(dot(n,uMoonD),0.),3.)*b*.7;
  // 灯りの部分だけが、内がわから息をするように明るむ
  float br=.86+.14*sin(uTime*1.7+vP.y*3.)+.08*sin(uTime*11.+vP.x*20.)*step(2.5,vG); c+=b*vG*smoothstep(.03,.4,lum)*br*.3; c+=b*smoothstep(.45,.85,lum)*.12; c+=mix(uC,uA,.5+.5*sin(vP.y*3.-uTime))*pow(fl,3.)*b*.9*(1.-uStone);
  // 核と目は、いつも少し強く。襲う前には、内がわから灯りが満ちて、ふちまで届く
  c+=b*smoothstep(1.,2.6,vG)*(.35+1.5*uPre)*smoothstep(.03,.4,lum); c+=mix(vec3(1.,.42,.3),uRimR,.25)*uPre*uPre*(rim*.9+.05)*(.8+.2*sin(uTime*26.));
  if(mote>.5) c=mix(vec3(1.,.8,.55),vec3(.65,.8,1.),step(.5,fract(vP.x*7.)))*1.05;
  if(uDis>.001) c+=mix(vec3(1.,.78,.5),vec3(.6,.75,1.),fl2)*(1.-edge)*.7*step(mote,.5);
  c=mix(c,vec3(.8,.86,1.)*1.3,uHit*(.25+.6*rim)); gl_FragColor=vec4(fogged(c,vW),1.); }
#include <colorspace_fragment>
}`

/** 一体の怨霊。体は一つ、絵は一枚。描く回数は一回で済む */
export class Spirit {
  mesh: SkinnedMesh<BufferGeometry, ShaderMaterial>; u; private mix: AnimationMixer; private acts = {} as Record<Act, AnimationAction>; now: Act | '' = ''
  constructor(d: Data, public id: number) {
    const mat = raw({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uTexC: { value: d.tex }, uDis: { value: 0 }, uLoose: { value: 0 }, uHit: { value: 0 }, uGain: { value: 1.2 }, uPre: { value: 0 }, uStone: { value: id === 3 ? 1 : 0 } } }); this.u = mat.uniforms
    const J = d.j.skins[0].joints, bones = J.map((k) => { const o = d.j.nodes[k], b = new Bone(); b.name = o.name; b.position.fromArray(o.translation ?? [0, 0, 0]); if (o.scale) b.scale.fromArray(o.scale); return b }), kids = new Set<number>(); J.forEach((k, i) => d.j.nodes[k].children?.forEach((c) => { kids.add(c); bones[i].add(bones[J.indexOf(c)]) }))
    this.mesh = new SkinnedMesh(d.geo, mat); J.forEach((k, i) => { if (!kids.has(k)) this.mesh.add(bones[i]) }); this.mesh.bind(new Skeleton(bones, d.inv), new Matrix4()); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3
    this.mix = new AnimationMixer(this.mesh); for (const c of d.clips) { const a = this.mix.clipAction(c); if (c.name !== 'idle' && c.name !== 'move') { a.setLoop(LoopOnce, 1); a.clampWhenFinished = true } else a.setLoop(LoopRepeat, Infinity); this.acts[c.name as Act] = a } this.play('idle', 0)
  }
  /** 動きを替える。speed は速さ */
  play(k: Act, fade = 0.25, speed = 1, again = false) { const a = this.acts[k]; if (this.now === k && !again) { a.timeScale = speed; return } const o = this.now && this.acts[this.now as Act]; a.reset(); a.timeScale = speed; a.enabled = true; a.setEffectiveWeight(1); if (o && o !== a && fade) { a.crossFadeFrom(o, fade, false) } else if (o && o !== a) o.stop(); a.play(); this.now = k }
  len(k: Act) { return this.acts[k].getClip().duration }
  update(dt: number) { this.mix.update(dt) }
  /** 使い終えた体を捨てる。絵と形は、次に会う時のために残す */
  dispose() { this.mix.stopAllAction(); this.mesh.removeFromParent(); this.mesh.skeleton.dispose(); this.mesh.material.dispose() }
  /** 動きの途中から始める */
  seek(k: Act, t: number) { this.acts[k].time = t }
  /** 骨の場所（世界） */
  at(bone: string, to: Vector3) { return this.mesh.getObjectByName(bone)!.getWorldPosition(to) }
}
