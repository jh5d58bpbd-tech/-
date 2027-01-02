// Blender で組んだ、マヨイの体・服・髪と、エナの髪・花かんざし（作り方：vasuto-3d/tools/blender/{mayoi,ena}/）。ほかは元の体を残す
import { BufferAttribute, BufferGeometry, ClampToEdgeWrapping, DoubleSide, LinearMipmapLinearFilter, Matrix4, Mesh, ShaderMaterial, TextureLoader, Vector3, Vector4 } from 'three'
import { B } from '@hito/actors/rig'
import type { Rig } from '@hito/actors/rig'
import { USU } from '@hito/actors/people'
import { unpack } from '@hito/world/art'
import { HITO, L } from './look'
import EE from './ji/ena_kumi.webp?url'
import EI from './ji/ena_iro.webp?url'
import EK from './ji/ena_kao.bin?inline'
import ME from './ji/mayoi_kumi.webp?url'
import MK from './ji/mayoi_kao.bin?inline'

/** bin 形, e 絵, kao 元の体から残す面, ke 髪の色の掛け具合（xyz）と鮮やかさ（w） */
const HITOBITO: Record<string, { bin: () => Promise<{ default: unknown }>; e: string; kao: unknown; ke: [number, number, number, number] }> = {
  mayoi: { bin: () => import('./ji/mayoi_kumi.bin?inline'), e: ME, kao: MK, ke: [0.84, 0.85, 0.87, 0.5] },
  ena: { bin: () => import('./ji/ena_kumi.bin?inline'), e: EE, kao: EK, ke: [1, 1, 1, 1] },
}

// エナの顔の色を設定画に合わせた絵（iro_kao.py）。もとの people/ena.webp は格闘ゲームと共用なので変えず、ここでだけ差しかえる
USU.pics = { ...USU.pics, ena: EI }

const NL = 8, TMAX = 0.22
const VS = /* glsl */ `attribute vec4 aC,aK,aWt,aS; attribute float aG; uniform mat4 uBones[19]; uniform vec4 uLag[${NL}]; uniform vec3 uPos,uWind,uSl[2]; uniform vec2 uDir; uniform float uT; varying vec3 vN,vW; varying vec2 vT; varying vec4 vC; varying vec3 vK;
vec4 lag(float d){ float q=clamp(d/${TMAX.toFixed(2)},0.,1.)*${(NL - 1).toFixed(1)}; int i=int(min(q,${(NL - 2).toFixed(1)})); return mix(uLag[i],uLag[i+1],q-float(i)); }
float ss(float a,float b,float x){ return smoothstep(a,b,x); }
void main(){ vT=uv; vC=vec4(aC.rgb*2.2,aC.a); float kd=floor(aS.y*255.+.5),k=aS.x*1.2; vK=vec3(aG,aS.w,kd);
  mat4 M=uBones[int(aK.x+.5)]*aWt.x+uBones[int(aK.y+.5)]*aWt.y+uBones[int(aK.z+.5)]*aWt.z+uBones[int(aK.w+.5)]*aWt.w; M/=aWt.x+aWt.y+aWt.z+aWt.w; vec3 w=(M*vec4(position,1.)).xyz; vN=mat3(M)*normal;
  if(kd>.5&&kd<1.5){ // 髪。先ほど遅れて追い、体の前へは出さない
    vec4 l=lag(.20*pow(k,1.4)*(.85+.3*aS.z)); vec2 r=w.xz-uPos.xz; float e=clamp(l.z,-.5,.5)*k,c=cos(e),s=sin(e); vec2 d=l.xy*.5+vec2(c*r.x+s*r.y,-s*r.x+c*r.y)-r; float u=uT*1.5+aS.z*6.28-k*2.6,sw=(sin(u)*.016+sin(u*2.3+1.)*.006)*k; d+=uWind.xz*k*k*.9+sw*vec2(uDir.y,-uDir.x); float fw=dot(d,uDir); if(fw>0.) d-=uDir*fw; float m=length(d),li=.42*k; if(m>li) d*=li/max(m,1e-4); w.xz+=d; w.y+=length(d)*.35-uWind.y*k*.25; }
  else if(kd>1.5&&kd<2.5){ // すそ・ひも・房
    vec4 l=lag(.16*pow(k,1.3)); vec2 r=w.xz-uPos.xz; float e=clamp(l.z,-.45,.45)*k,c=cos(e),s=sin(e); r=vec2(c*r.x+s*r.y,-s*r.x+c*r.y); float u=uT*1.7+aS.z*6.28-k*2.4; r+=normalize(r+1e-4)*(sin(u)*.018+sin(u*1.9)*.007)*k*k+l.xy*.45*min(1.,k*1.3)+uWind.xz*k*k*.7; w.xz=uPos.xz+r; w.y+=length(l.xy)*.11*k-uWind.y*k*.2; }
  else if(kd>2.5){ // 長い袖。腕を上げると、重さで下へ垂れる
    bool L_=kd<3.5; float sd=L_?1.:-1.,y=1200.-position.y*${(1200 / 1.72).toFixed(4)},f=ss(385.,475.,y); mat4 A=uBones[L_?${B.armL}:${B.armR}],F=uBones[L_?${B.foreL}:${B.foreR}]; float cx=y<430.?102.+48.*(y-235.)/195.:150.+14.*(y-430.)/200.,cz=y<430.?-28.:-32.+40.*(y-430.)/200.; vec4 cp=vec4(cx*sd*${(1.72 / 1200).toFixed(8)},position.y,cz*${(1.72 / 1200).toFixed(8)},1.); vec3 C=mix((A*cp).xyz,(F*cp).xyz,f),X=w-C,D=normalize(mat3(F)*vec3(0.,-1.,0.)); float big=length(F[1].xyz),rr=length(X),h=sqrt(max(0.,1.-D.y*D.y))*f; vec3 g=D*D.y-vec3(0.,1.,0.); g/=max(length(g),1e-4); float t=h>.02?dot(X,g)/max(rr,1e-4):0.,gr=rr*t;
    float up=t<0.?-gr*(1.-min(1.,(.040*big)/max(-gr,1e-4)))*h:0.,dn=t>0.?gr*h*(.35+1.25*k):0.; vec3 lt=X-g*gr; float wq=k*k*(.5+.5*(1.-h)+.5*max(0.,t)); w=C+lt*(1.-.5*h)+g*(gr+up+dn)+uSl[L_?0:1]*wq*vec3(1.,.6,1.); w.y-=max(0.,t)*h*k*.05*big; float u=uT*1.6+aS.z*6.-k*2.; w.xz+=normalize(X.xz+1e-4)*sin(u)*.007*k*k; }
  vW=w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`
const FS = /* glsl */ `varying vec3 vN,vW; varying vec2 vT; varying vec4 vC; varying vec3 vK; uniform sampler2D uE; uniform vec4 uKe; uniform float uHit,uYy,uYx,uFade; ${HITO}
void main(){ if(uFade>.01&&uFade>fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))) discard; vec3 V=normalize(uEye-vW),N=normalize(vN); float bk=dot(N,V)<0.?1.:0.; if(bk>.5) N=-N; float nv=dot(N,V),hr=step(.5,vK.z)*step(vK.z,1.5),g=vK.x; vec3 t=texture2D(uE,vT).rgb*vC.rgb; t=mix(vec3(dot(t,vec3(.33))),t,mix(.86,uKe.w,hr))*mix(vec3(1.),uKe.xyz,hr); t=mix(mix(t,t*t*1.04,.42*(1.-hr)),t,g);
  vec3 rt=normalize(cross(vec3(0.,1.,0.),V)),Lk=normalize(V*.55+vec3(0.,.85,0.)-rt*.42); float d=dot(N,Lk),l=mix(smoothstep(-.35,.80,d),smoothstep(.12,.34,d),.38);
  vec3 la=lamps(vW,N); float m=max(la.r,max(la.g,la.b)); la=la/max(m,.001)*min(m,1.)*.14;
  vec3 dk=mix(vec3(.70,.70,.82),vec3(.74,.76,.86),hr); vec3 c=t*(mix(dk,vec3(1.03,1.02,1.01),l)+la); c*=mix(vec3(.50,.50,.64),vec3(1.),smoothstep(.34,.92,vC.a)); c*=1.-.26*bk;
  c*=mix(1.,smoothstep(.0,.30,vK.y)*.46+.54,1.-hr); // 布の縁の、墨の線
  float sp=max(dot(N,normalize(Lk+V)),0.); c+=(t*.9+.14)*(pow(sp,26.)*smoothstep(.5,.95,g)*1.1+pow(sp,14.)*smoothstep(.12,.4,g)*(1.-smoothstep(.5,.7,g))*.34*(1.-hr)); c*=mix(1.,.66+.5*smoothstep(-.2,.75,N.y*.6+d*.6),smoothstep(.5,.95,g));
  c=mix(c,c*vec3(.93,.95,1.0),hr); c+=hr*vec3(.10,.115,.14)*smoothstep(.55,.95,sp)*l; c*=1.-.30*pow(1.-nv,3.)*(1.-g*.5); c+=vec3(.26,.32,.58)*pow(1.-nv,4.)*.14;
  c=mix(c,vec3(1.18,1.02,.92),uHit*(.3+.4*pow(1.-nv,3.))); vec3 o=mist(pow(max(c,vec3(0.)),vec3(2.2)),vW); if(uYy>.001){ float y=dot(o,vec3(.3,.55,.15)); o=mix(o,mix(vec3(1.25,.86,.36),vec3(.62,.5,1.3),smoothstep(-6.,6.,gl_FragCoord.x-uYx))*(.22+y*2.1),uYy); } gl_FragColor=vec4(o,1.);
#include <colorspace_fragment>
}`
const GEO = new Map<string, Promise<BufferGeometry>>()
const load = (id: string) => { const old = GEO.get(id); if (old) return old; const now = HITOBITO[id].bin().then((m) => unpack<{ v: number; i: number; c: number; h: number }>(m.default as string)).then(({ head: h, body }) => {
  const n = h.v, S = 32, d = new DataView(body), b = new Uint8Array(body), g = new BufferGeometry(), p = new Float32Array(n * 3), no = new Int8Array(n * 4), gl = new Float32Array(n), uv = new Uint16Array(n * 2), A = ['aC', 'aK', 'aWt', 'aS'].map(() => new Uint8Array(n * 4))
  for (let i = 0; i < n; i++) { const o = i * S; for (let c = 0; c < 3; c++) { p[i * 3 + c] = (d.getInt16(o + c * 2, true) / 32767) * 2; no[i * 4 + c] = d.getInt8(o + 8 + c) } gl[i] = d.getInt8(o + 11) / 127; uv[i * 2] = d.getUint16(o + 12, true); uv[i * 2 + 1] = d.getUint16(o + 14, true); A.forEach((a, k) => { for (let c = 0; c < 4; c++) a[i * 4 + c] = b[o + 16 + k * 4 + c] }) }
  g.setAttribute('position', new BufferAttribute(p, 3)); g.setAttribute('normal', new BufferAttribute(no, 4, true)); g.setAttribute('uv', new BufferAttribute(uv, 2, true)); g.setAttribute('aG', new BufferAttribute(gl, 1)); for (const [k, q] of (['aC', 'aK', 'aWt', 'aS'] as const).entries()) g.setAttribute(q, new BufferAttribute(A[k], 4, q !== 'aK'))
  const ix = body.slice(n * S); g.userData.c = h.c; g.userData.h = h.h; g.setIndex(new BufferAttribute(n > 65535 ? new Uint32Array(ix) : new Uint16Array(ix), 1)); return g
}); GEO.set(id, now); return now }
/** もとの体から、残す面だけにする（マヨイは顔と首、エナは古い髪のほか全部。選ぶのは kao.py） */
const KAO = new WeakSet<object>()
export const kaoDake = (g: BufferGeometry, id: string) => { if (KAO.has(g)) return; KAO.add(g); const m = Uint8Array.from(atob((HITOBITO[id].kao as string).split(',')[1]), (c) => c.charCodeAt(0)), x = g.getIndex()!, o: number[] = []; for (let f = 0; f * 3 < x.count; f++) if ((m[f >> 3] >> (f & 7)) & 1) o.push(x.getX(f * 3), x.getX(f * 3 + 1), x.getX(f * 3 + 2)); g.setIndex(o) }
const W = new Vector3(), D = new Vector3()
export class Kumi {
  mesh: Mesh<BufferGeometry, ShaderMaterial>; ready: Promise<void>; private past: { t: number; x: number; z: number; y: number }[] = []; private t = 0; private wr = [new Vector3(NaN), new Vector3(NaN)]; private sv = [new Vector3(), new Vector3()]
  static has(id: string) { return id in HITOBITO }
  constructor(id: string) {
    let e = () => {}; const kita = new Promise<void>((r) => { e = r }), t = new TextureLoader().load(HITOBITO[id].e, e, undefined, e); /* 絵が届くまで待つ。待たないと、黒く見える */ t.wrapS = t.wrapT = ClampToEdgeWrapping; t.flipY = false; t.anisotropy = 4; t.minFilter = LinearMipmapLinearFilter
    this.mesh = new Mesh(new BufferGeometry(), new ShaderMaterial({ side: DoubleSide, vertexShader: VS, fragmentShader: FS, uniforms: { ...L, uE: { value: t }, uKe: { value: new Vector4(...HITOBITO[id].ke) }, uBones: { value: Array.from({ length: 19 }, () => new Matrix4()) }, uLag: { value: Array.from({ length: NL }, () => new Vector4()) }, uPos: { value: new Vector3() }, uDir: { value: [0, 1] }, uWind: { value: new Vector3() }, uSl: { value: [new Vector3(), new Vector3()] }, uHit: { value: 0 }, uYy: { value: 0 }, uYx: { value: 0 }, uFade: { value: 0 } } })); this.mesh.frustumCulled = false; this.mesh.visible = false
    this.ready = Promise.all([load(id), kita]).then(([g]) => { this.mesh.geometry = g })
  }
  step(rig: Rig, dt: number, pos: Vector3, yaw: number, wind: Vector3) {
    const u = this.mesh.material.uniforms, r = rig.mesh.material.uniforms, H = this.past; u.uBones = r.uBones; this.mesh.visible = !!this.mesh.geometry.index; // 一度動くまでは、骨が無いので描かない
    u.uHit.value = r.uHit.value; u.uFade.value = r.uFade.value; u.uYy.value = r.uYy?.value ?? 0; u.uYx.value = r.uYx?.value ?? 0; u.uPos.value.copy(pos); u.uDir.value = [Math.sin(yaw), Math.cos(yaw)]; u.uWind.value.copy(wind); this.t += dt; const g0 = this.mesh.geometry, core = L.uJk.value < 0.5 || pos.distanceTo(L.uEye.value as Vector3) > 11; if (g0.index) g0.setDrawRange(core ? 0 : g0.userData.h, core ? g0.userData.c : g0.index.count - g0.userData.h) // 遠くと重い端末では、ほつれ毛と細かな小物を省き、髪の節を半分にする
    if (H[0] && Math.hypot(H[0].x - pos.x, H[0].z - pos.z) > 1.5) H.length = 0; H.unshift({ t: this.t, x: pos.x, z: pos.z, y: yaw }); while (H.length > 2 && H[H.length - 1].t < this.t - 0.4) H.pop()
    const T = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)); for (let i = 0; i < NL; i++) { const at = this.t - (i / (NL - 1)) * TMAX; let h = H[0], g = H[H.length - 1]; for (let m = 0; m < H.length - 1; m++) if (H[m + 1].t <= at) { h = H[m]; g = H[m + 1]; break } const f = h.t > g.t ? Math.min(1, Math.max(0, (h.t - at) / (h.t - g.t))) : 0; (u.uLag.value[i] as Vector4).set(h.x + (g.x - h.x) * f - pos.x, h.z + (g.z - h.z) * f - pos.z, T(h.y + T(g.y - h.y) * f - yaw), 0) }
    // 袖は、手首の動きに布の重さだけ遅れる
    const q = Math.min(Math.max(dt, 1e-3), 0.05); for (const i of [0, 1]) { W.setFromMatrixPosition(rig.bones[i ? B.handR : B.handL].matrixWorld); const o = this.wr[i], Q = this.sv[i], l = u.uSl.value[i] as Vector3; D.copy(W).sub(o).divideScalar(q); if (!(D.length() < 12)) D.set(0, 0, 0); o.copy(W); for (let m = 0; m < 2; m++) { const h = q / 2; Q.x += ((-D.x * 0.035 - l.x) * 120 - Q.x * 11) * h; Q.y += ((-D.y * 0.03 - l.y) * 120 - Q.y * 11) * h; Q.z += ((-D.z * 0.035 - l.z) * 120 - Q.z * 11) * h; l.addScaledVector(Q, h) } if (l.length() > 0.16) l.setLength(0.16) }
  }
}
