import { BufferGeometry, CanvasTexture, Color, DataArrayTexture, DataTexture, DoubleSide, LinearFilter, Matrix4, MeshLambertMaterial, NoColorSpace, RepeatWrapping, TextureLoader, Vector3, Vector4 } from 'three'
import type { IUniform, Texture } from 'three'
import JI from './ji/jissha.webp?url'
import KI from './ji/ki.webp?url'

/** 世界じゅうで共有する値。灯りの地図、人物の場所、家ごとの明かり */
/** 読み終わるまでは灰色一色（何も変わらない） */
const ji = (url: string, k: string) => { const t: Texture = new DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); t.needsUpdate = true; new TextureLoader().load(url, (q) => { q.wrapS = q.wrapT = RepeatWrapping; q.colorSpace = NoColorSpace; q.anisotropy = 4; L[k].value = q }, undefined, () => {}); return t }
const haiiro = (v: number, a: number) => { const t = new DataArrayTexture(new Uint8Array([v, v, 255, a]), 1, 1, 1); t.needsUpdate = true; return t }
export const L: Record<string, IUniform> = {
  uT: { value: 0 }, uLm: { value: null }, uAo: { value: null }, uPm: { value: null }, uLs: { value: 80 }, uLc: { value: new Vector3() }, uNz: { value: null }, /** 実写スキャンの細かな明暗。赤＝石、緑＝森の地面、青＝砂と土。灰色（.5）は変化なし */ uJi: { value: ji(JI, 'uJi') }, /** 木目 */ uKi: { value: ji(KI, 'uKi') }, /** 細かさを出す遠さ。0 で出さない（重い端末） */ uJk: { value: 1 }, uOn: { value: new Float32Array(16).fill(1) },
  uMan: { value: new Vector3() }, uHand: { value: new Vector4(0, 0, 0, 0) }, uMist: { value: new Color('#2c3a72') }, uLow: { value: -2.5 }, uEye: { value: new Vector3(0, 12, 12) }, uRing: { value: 0 }, uInk: { value: 0 }, uFar: { value: 0.0105 }, uDusk: { value: new Vector4(0, 0, 0, 0) }, /** 場面の空。地平、天頂、まぜ具合と銀河 */ uSkA: { value: new Vector3() }, uSkB: { value: new Vector3() }, uSkK: { value: new Vector4(0, 0, 0, 0) },
  // 地面の色：石二つ、草二つ、土二つ。水二つ
  uCo: { value: Array.from({ length: 8 }, () => new Color()) }, uGrid: { value: 0 }, /** ムービーの、石のぬれと、灯りのちらつき */ uNure: { value: 0 }, uYure: { value: 0 }, /** 道の敷き方。0 石畳、1 乱張り、2 板、3 網代、4 亀甲、5 市松、6 鉄板、7 四半敷き、8 青海波 */ uTile: { value: 0 },
  /** 部品の質感の層（kit.ts）。まだ無い時は灰色。uKt は使うかどうか */ uKa: { value: haiiro(137, 200) }, uKn: { value: haiiro(128, 0) }, uKt: { value: 0 }, /** 太陽か月の向き */ uSun: { value: new Vector3(0.45, 0.75, -0.4) },
  // 波動が放つ、動く光。三つまで
  uFx: { value: [0, 1, 2].map(() => new Vector4(0, 0, 0, 0)) }, uFc: { value: [0, 1, 2].map(() => new Vector3(1, 1, 1)) },
}
export const HEAD = /* glsl */ `
uniform float uT,uLs,uLow,uRing,uInk,uFar,uGrid,uTile,uNure,uYure; uniform vec3 uCo[8]; uniform sampler2D uLm,uPm,uNz,uAo,uJi,uKi; uniform float uJk; uniform vec3 uLc,uMan,uMist,uEye; uniform vec4 uHand,uDusk,uFx[3]; uniform vec3 uFc[3]; uniform float uOn[16];
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float tn(vec2 p){ return texture2D(uNz,p/64.).r; } float cl(vec2 p){ return texture2D(uNz,p/8.).g; }
// 実写の細かさ。大きさと向きの違う二枚を重ねて、くり返しを見せない。光の側をずらして引き、でこぼこに見せる
vec3 jis(vec2 p){ return texture2D(uJi,p/2.3).rgb*.62+texture2D(uJi,vec2(p.x*.83-p.y*.56,p.x*.56+p.y*.83)/3.7+.37).rgb*.38-.5; }
float jn(vec3 w){ return uJk*smoothstep(44.,27.,length(w-uEye)); } // 近くだけ細かく。遠くは形と色だけ
vec3 jit(vec2 p){ vec3 a=jis(p); return a*1.5+(a-jis(p+vec2(.016,-.020)))*1.5; }
float jiw(vec3 w,vec3 n){ float k=jn(w); if(k<.01) return 0.; vec3 a=abs(n); vec2 q=a.y>.6?w.xz:a.x>a.z?w.zy:w.xy; return jit(q).r*k; }
float kime(vec2 q,vec3 w){ float k=jn(w); return k<.01?0.:(texture2D(uKi,q).r*.6+texture2D(uKi,q*.63+.31).r*.4-.5)*k; }
vec3 lm(vec2 p){ vec3 a=texture2D(uLm,(p-uLc.xz)/uLs+.5).rgb; return a*a*vec3(4.9,4.2,3.6); }
float ao(vec2 p){ return 1.-texture2D(uAo,(p-uLc.xz)/uLs+.5).r*.78; }
// 灯りの地図から、その場所に届く光を読む。壁は、向いている側の光を受ける
float yure(vec2 p){ vec2 c=floor(p/5.+.5); float t=uT*5.+h21(c)*60.; return 1.-uYure*.34*smoothstep(.42,.9,.5+.28*sin(t)+.22*sin(t*2.37)+.2*sin(t*.31+c.x)); }
vec3 lamps(vec3 w,vec3 n){ vec3 a=lm(w.xz+n.xz*1.1); if(uYure>.01){ vec2 q=w.xz/5.,f=smoothstep(0.,1.,fract(q)); vec2 o=floor(q)*5.; a*=mix(mix(yure(o),yure(o+vec2(5.,0.)),f.x),mix(yure(o+vec2(0.,5.)),yure(o+5.),f.x),f.y); } a*=exp(-max(w.y-uLc.y-1.8,0.)*.34)*(.62+.38*abs(n.y)); vec3 d=uHand.xyz+vec3(0.,1.1,0.)-w; float q=dot(d,d); a+=vec3(1.,.6,.24)*uHand.w*(.35+.65*max(dot(n,normalize(d)),0.))*2.2/(1.+q*.32); for(int i=0;i<3;i++) if(uFx[i].w>.01){ vec3 e=uFx[i].xyz-w; float g=dot(e,e); a+=uFc[i]*uFx[i].w*(.3+.7*max(dot(n,normalize(e)),0.))/(1.+g*.16); } return a; }
// 人物をかくす物は、細かな点で透かす
// 流れる雲の影
float kumo(vec2 p){ return mix(.66,1.12,smoothstep(.34,.62,texture2D(uNz,(p+uT*vec2(.35,.2))/210.).g)); }
bool veil(vec3 w){ vec3 b=uMan-uEye,p=w-uEye; float L=length(b),h=dot(p,b)/L; float dz=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))); if(w.y>uEye.y-2.6&&1.-smoothstep(.22*min(L,18.),.42*min(L,18.),length(p))>dz) return true; if(h>L-1.1||w.y<uMan.y-.2) return false; float e=length(p-b*(h/L)); return (1.-smoothstep(1.1,2.4,e))*.86>dz; }
vec3 mist(vec3 c,vec3 w){ float f=smoothstep(uLow,uLow-9.,w.y+cl(w.xz*.05+uT*.01)*3.-1.5); float d=length(w-uEye); f=max(f,1.-exp(-pow(max(d-26.,0.)*uFar,1.3)));
  // 月と松の国は、景色だけを墨に。灯りの色は残す
  vec3 c0=c,sumi=vec3(0.); if(uInk>.01){ float l=dot(c,vec3(.3,.55,.15)),sa=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)); float i=pow(clamp(l*1.75,0.,1.),.8); i=smoothstep(.10,.86,i+(cl(w.xz*.7+w.y*.4)-.5)*.22); vec3 pa=uMist*vec3(1.143,1.154,1.156)*(.93+.14*tn(gl_FragCoord.xy*.12)); vec3 m=mix(vec3(.022,.024,.032),pa,i*.92); c=mix(m,m*.35+c*1.15,smoothstep(.12,.45,c.r-c.b)*.9); sumi=mix(c,pa*(.86+.2*cl(w.xz*.03-uT*.006)),f); c=c0; if(uInk>.99) return sumi; }
  c=mix(c,uMist*(.75+.5*cl(w.xz*.03-uT*.006)),f); return uInk>.01?mix(c,sumi,uInk):c; }`
/** 人の布・髪・小物・刀のための頭。墨絵の国でも、人の色は変えない */
export const HITO = HEAD.replace('if(uInk>.01){', 'if(false){').replace('return uInk>.01?mix(c,sumi,uInk):c;', 'return c;')

/** 部品の質感を読む。層 l、場所 q。色のむらを返し、面の向き N と、照りの元（粗さ・金属）を直す。接線は画面の差分から作る */
const KIT = /* glsl */ `
uniform sampler2DArray uKa,uKn; uniform float uKt; uniform vec3 uSun; float kR=.9,kM=0.,kA=1.,kO=0.;
vec3 kiji(float l,vec2 q,inout vec3 N,float s){ vec4 a=texture(uKa,vec3(q,l)),n=texture(uKn,vec3(q,l)); kO=1.; kR=clamp(a.a,.08,1.); kM=n.a; kA=mix(1.,n.b,.85);
  vec3 x=dFdx(vWp),y=dFdy(vWp),u=cross(y,N),v=cross(N,x); vec2 e=dFdx(q),f=dFdy(q); vec3 T=u*e.x+v*f.x,B=u*e.y+v*f.y; float m=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12)); vec2 d=(n.xy*2.-1.)*s; N=normalize(T*m*d.x+B*m*d.y+N*sqrt(max(1.-dot(d,d),.05))); return pow(a.rgb,vec3(2.2))*4.*kA; }
`/** 照り。太陽（影ごと）・空・灯り。金属は下の色を落として、映りで見せる */
const KITL = /* glsl */ `if(kO>.5&&uKt>.5){ vec3 H=normalize(V+uSun),F0=mix(vec3(.04),diffuseColor.rgb*1.8,kM); float a=kR*kR,nh=max(dot(N,H),0.),lh=max(dot(uSun,H),.1),D=a*a/(3.1416*pow(nh*nh*(a*a-1.)+1.,2.)),S=D/(4.*max(lh*lh,.1)*(kR+.5)); vec3 E=reflectedLight.directDiffuse/max(diffuseColor.rgb,vec3(.004)); float fr=pow(1.-max(dot(N,V),0.),5.);
  outgoingLight*=1.-.45*kM; outgoingLight+=E*3.1416*F0*min(S,6.); vec3 R_=reflect(-V,N); float g=smoothstep(.9,.25,kR); outgoingLight+=(F0+g*fr*.28)*kA*(uMist*(.5+.8*max(R_.y,0.))+lamps(vWp+vec3(R_.x,0.,R_.z)*1.6,N)*1.1)*(.06+g*1.3); }
`
/** 色を決める：暗がりは藍と深紫へ、灯りの当たる所だけ暖かく。人物は別の塗りなので変わらない。
 *  三次元の光と影は three の仕組みを使い、塗りと灯りだけを差しこむ */
export const paint = (paintCode: string, o: { vert?: string; pars?: string; map?: Texture; cut?: number; u?: Record<string, IUniform>; veil?: boolean; key?: string; kit?: boolean } = {}) => {
  const m = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide, ...(o.map ? { map: o.map, alphaTest: o.cut ?? 0.5 } : {}) })
  m.customProgramCacheKey = () => paintCode + (o.vert ?? '') + (o.kit ? 'kit' : '') + (o.veil === false ? 'v' : '')
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, L, o.u)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aG; varying vec4 vG; varying vec2 vQ; varying vec3 vWp,vWn; uniform float uT;')
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\nvec3 oN=objectNormal;
#ifdef USE_BATCHING
{ mat3 bm=mat3(getBatchingMatrix(getIndirectIndex(gl_DrawID))); oN/=vec3(dot(bm[0],bm[0]),dot(bm[1],bm[1]),dot(bm[2],bm[2])); oN=bm*oN; }
#endif
vWn=normalize(mat3(modelMatrix)*oN); vG=aG; vQ=uv;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${o.vert ?? ''} vec4 oP=vec4(transformed,1.);
#ifdef USE_BATCHING
oP=getBatchingMatrix(getIndirectIndex(gl_DrawID))*oP;
#endif
vWp=(modelMatrix*oP).xyz;`)
    s.fragmentShader = (o.kit ? '#define KIT\n' : '') + s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vG; varying vec2 vQ; varying vec3 vWp,vWn;${HEAD}\n${o.kit ? KIT : ''}${o.pars ?? ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${o.veil === false ? '' : 'if(veil(vWp)) discard;'}
        vec3 N=normalize(vWn),V=normalize(uEye-vWp); if(dot(N,V)<0.&&${o.map ? 'false' : 'true'}) N=-N; vec3 em=vec3(0.),b=diffuseColor.rgb; float spec=0.; ${paintCode} b*=mix(kumo(vWp.xz),1.,.3); b*=mix(.62,1.,smoothstep(0.,1.3,vWp.y-uLc.y+2.*step(vWp.y,uLc.y-.6))*.6+.4); diffuseColor.rgb=b;`)
      .replace('#include <normal_fragment_maps>', o.kit ? '#include <normal_fragment_maps>\nif(kO>.5) normal=normalize(mat3(viewMatrix)*N);' : '#include <normal_fragment_maps>')
      .replace('#include <emissivemap_fragment>', `vec3 la=lamps(vWp,N); totalEmissiveRadiance+=em+diffuseColor.rgb*la+la*spec;`)
      .replace('#include <opaque_fragment>', (o.kit ? KITL : '') + '{ float q=length(vWp.xz-uDusk.xy); outgoingLight*=1.-.72*uDusk.w*smoothstep(uDusk.z,uDusk.z-2.6,q); outgoingLight+=vec3(.30,.24,.85)*uDusk.w*exp(-pow((q-uDusk.z)*1.2,2.))*.1; } {float gl=dot(outgoingLight,vec3(.3,.55,.15)); outgoingLight*=mix(vec3(1.),vec3(.80,.84,1.24),smoothstep(.30,.02,gl)*.6*(1.-uInk)); float wm=clamp((outgoingLight.r-outgoingLight.b)*1.5,0.,1.)*smoothstep(.16,.7,gl); outgoingLight*=mix(vec3(1.),vec3(1.15,1.02,.86),wm*(1.-uInk)); } outgoingLight=mist(outgoingLight,vWp);\n#include <opaque_fragment>')
  }
  return m
}

/** 建物と道具の塗り。種類（9 光の格子）：1 瓦 2 板 3 石積み 4 灯りの窓 5 漆喰 6 さびた機械 7 布 10 かや */
export const WORLD = /* glsl */ `
  float k=floor(vG.w+.5),grp=floor(k/16.),lit=uOn[int(grp)]; k=k-grp*16.; float wv=.82+.36*cl(vec2(vWp.x+vWp.z,vWp.y*1.3+vWp.z*.4)*.35); b*=wv;
  float moss=smoothstep(.50,.72,cl(vWp.xz*.24+vWp.y*.15))*smoothstep(.1,.7,N.y),fw=length(fwidth(vQ));
  #ifdef KIT
  if(uKt>.5&&k>.5&&(k<3.5||k>4.5)&&(k<6.5||k>9.5)){ float l=k<1.5?0.:k<2.5?1.:k<3.5?2.:k<5.5?3.:k<6.5?4.:k<10.5?5.:k<11.5?9.:k<12.5?vG.x:k<13.5?7.:k<14.5?vG.x:8.; vec2 q=k<1.5?vQ*.25:k<2.5?vQ*vec2(.25,.5):k<3.5?vQ*vec2(.3333,.25):k<5.5?vQ*.5:k<6.5?vQ*.5:k<10.5?vQ*.5:k<11.5?(abs(N.y)>.6?vWp.xz:abs(N.x)>abs(N.z)?vWp.zy:vWp.xy)*.28:k<14.5?vQ:vQ*vec2(.25,.5); b*=mix(vec3(1.),kiji(l,q,N,1.),1.); float mo=smoothstep(.50,.72,cl(vWp.xz*.24+vWp.y*.15)+(1.-kA)*.25)*smoothstep(.15,.7,N.y);
    if(k>10.5&&k<12.5||k>2.5&&k<3.5) b*=1.+1.2*jiw(vWp,N); if(k<1.5) b=mix(b,vec3(.05,.105,.055)*kA,mo*.7); else if(k>10.5&&k<12.5){ bool is=k<11.5||l>9.5&&l<13.5||l>16.5&&l<17.5; b=mix(b,uCo[3]*(.55+.6*tn(vWp.xz*6.))*kA,smoothstep(.42,.74,N.y+(cl(vWp.xz*.5)-.5)*.7)*(is?.85:.35)); kR=mix(kR,1.,mo); } else b=mix(b,vec3(.05,.10,.05)*kA,mo*.75);
    if(k>5.5&&k<6.5){ float d=cl(vec2(vWp.x+vWp.z,vWp.y+vWp.z*.5)*.28),ru=smoothstep(.36,.60,d+(1.-kM)*.2); b=mix(b*.9,vec3(.32,.125,.058)*(.55+.9*tn(vWp.xz*4.+vWp.y*3.))*kA,ru*.9); b=mix(b,vec3(.05,.11,.055)*kA,mo*.8); kM*=1.-ru; kM*=.7; kR=mix(max(kR,.45),.92,ru); em=vG.rgb*lit; } }
  else
  #endif
  if(k<.5) em=vG.rgb*lit;
  else if(k<1.5){ vec2 f=fract(vQ),q=floor(vQ); float rib=1.-pow(abs(f.x-.5)*2.,2.),id=h21(q),fa=smoothstep(.9,.25,fw); b*=mix(.9,(.42+.85*rib)*(.62+.5*f.y)*(.72+.5*id),fa); b=mix(b,vec3(.05,.105,.055)*(.6+.8*id),moss*.8); b=mix(b,vec3(.42,.15,.05),step(.972,h21(q+3.))*fa*.8); spec=.10*rib; }
  else if(k<2.5){ float x=vQ.x,q=floor(x),f=fract(x),fa=smoothstep(.7,.2,fwidth(x)); b*=mix(1.,(.66+.62*h21(vec2(q,2.)))*(1.-.6*smoothstep(.40,.5,abs(f-.5))),fa)*(.8+.4*tn(vec2(x*9.,vQ.y*2.5))); b*=1.+1.5*kime(vec2(x*.31+h21(vec2(q,5.)),vQ.y*.5),vWp); }
  else if(k<3.5){ vec2 p=vQ; float r=floor(p.y); p.x+=h21(vec2(r,4.))*3.; vec2 q=floor(p),f=abs(fract(p)-.5); float d=max(f.x,f.y),id=h21(q+r); b*=mix(1.,(.62+.75*id)*(1.-.68*smoothstep(.38,.47,d)),smoothstep(.7,.2,fw)); b=mix(b,vec3(.05,.10,.05),max(moss*.8,smoothstep(.6,.8,cl(vWp.xz*.3+vWp.y*.5))*.5)); b*=1.+1.3*jiw(vWp,N); spec=.10*max(N.y,0.); }
  else if(k<4.5){ vec2 f=fract(vQ*vec2(3.,2.)); float bar=max(smoothstep(.42,.47,abs(f.x-.5)),smoothstep(.42,.47,abs(f.y-.5))); vec2 e=abs(fract(vQ)-.5); float g=exp(-dot(e,e)*3.); float flick=.93+.07*sin(uT*2.3+grp*9.); bar*=step(vQ.x,1.5); vec3 on=vG.rgb*(1.-bar*.85)*(.65+.9*g)*flick; em=mix(vec3(.012,.020,.05)*(1.-bar*.6),on,lit); b*=.12; spec=.12; }
  else if(k<5.5){ float d=cl(vec2(vWp.x+vWp.z,vWp.y)*.16+3.); b=mix(b,b*vec3(.62,.55,.55),smoothstep(.45,.7,d)); b*=.8+.35*smoothstep(0.,1.2,vQ.y); }
  else if(k<6.5){ float d=cl(vec2(vWp.x+vWp.z,vWp.y+vWp.z*.5)*.28); b=mix(b,vec3(.34,.125,.055)*(.6+.8*tn(vWp.xz*4.+vWp.y*3.)),smoothstep(.40,.62,d)); b=mix(b,vec3(.05,.11,.055),moss*.85); vec2 f=abs(fract(vQ)-.5); b*=1.-.5*smoothstep(.46,.49,max(f.x,f.y))*smoothstep(.6,.15,fw); spec=.16; em=vG.rgb*lit; }
  else if(k<7.5){ b*=.75+.5*abs(sin(vQ.x*9.)); em=vG.rgb*lit; }
  else if(k<9.5){ vec2 f=abs(fract(vQ)-.5); float g=smoothstep(.5-max(.03,fw*1.2),.5,max(f.x,f.y)); em=vG.rgb*g*(.7+.3*sin(uT*.8+vWp.y))*smoothstep(1.4,.3,fw); }
  else if(k>10.5){ float y=vWp.y+cl(vWp.xz*.2)*2.2,s1=cl(vec2((vWp.x+vWp.z)*.32,y*.10)),s2=cl(vec2((vWp.x-vWp.z)*.9,y*.22)+4.); b*=.35+1.25*s1*(.55+.8*s2); b*=1.-.55*smoothstep(.53,.60,s2); b=mix(b,uCo[3],smoothstep(.45,.75,N.y)*.75); b*=1.+1.3*jiw(vWp,N); }
  else { b*=.55+.8*tn(vec2(vQ.x*26.,vQ.y*3.)); b=mix(b,vec3(.05,.105,.05),moss*.7); }`

/** 上から見た灯りの地図。灯りの場所に、やわらかな円を重ねて描く */
export type Lamp = { x: number; z: number; r: number; c: [number, number, number]; g: number }
export class LightMap {
  cv = document.createElement('canvas'); tex: CanvasTexture; lamps: Lamp[] = []; private x: CanvasRenderingContext2D
  constructor(public size: number, public cx = 0, public cz = 0) { this.cv.width = this.cv.height = 512; this.x = this.cv.getContext('2d')!; this.tex = new CanvasTexture(this.cv); this.tex.flipY = false; this.tex.colorSpace = NoColorSpace; this.tex.minFilter = LinearFilter; this.tex.generateMipmaps = false }
  add(x: number, z: number, r: number, c: [number, number, number], g = 0) { this.lamps.push({ x, z, r, c, g }) }
  bake(on: Float32Array) {
    const x = this.x, k = 512 / this.size; x.globalCompositeOperation = 'source-over'; x.fillStyle = '#000'; x.fillRect(0, 0, 512, 512); x.globalCompositeOperation = 'lighter'
    for (const l of this.lamps) { const v = on[l.g]; if (v <= 0) continue; const X = (l.x - this.cx) * k + 256, Y = (l.z - this.cz) * k + 256, R = l.r * k, g = x.createRadialGradient(X, Y, 0, X, Y, R), s = (a: number) => `rgb(${l.c.map((q) => Math.round(Math.min(1, q * a * v) * 255)).join(',')})`; for (let i = 0; i <= 6; i++) { const t = i / 6; g.addColorStop(t, s(Math.pow(1 - t, 1.7))) } x.fillStyle = g; x.fillRect(X - R, Y - R, R * 2, R * 2) }
    this.tex.needsUpdate = true
  }
}
export const quadGeo = () => new BufferGeometry()
export const I4 = new Matrix4()
