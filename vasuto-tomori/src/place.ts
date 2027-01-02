import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, Float32BufferAttribute, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, NoColorSpace, Points, ShaderMaterial, Vector3, Vector4 } from 'three'
import { Build, Leaves, V, rng } from './build'
import { Taba } from './kit'
import type { C3 } from './build'
import { HEAD, L, LightMap, WORLD, paint } from './look'

/** 葉・草・花・しだれの絵を、その場で描く */
const leafArt = () => {
  const S = 256, cv = document.createElement('canvas'); cv.width = S * 4; cv.height = S; const x = cv.getContext('2d')!, r = rng(4242)
  const leaf = (X: number, Y: number, l: number, w: number, a: number, v: number) => { x.save(); x.translate(X, Y); x.rotate(a); x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * 0.45, -w, l, 0); x.quadraticCurveTo(l * 0.45, w, 0, 0); x.fill(); x.restore() }
  for (let i = 0; i < 300; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * 96 * (0.75 + 0.25 * Math.sin(a * 5)), v = 120 + (i / 300) * 105 + r() * 30; leaf(128 + Math.cos(a) * q, 128 + Math.sin(a) * q, 20 + r() * 12, 6 + r() * 3, r() * 6.28, v) }
  for (let i = 0; i < 34; i++) { const X = 256 + 40 + r() * 176, a = -1.57 + (X - 384) * 0.006 + (r() - 0.5) * 0.5; leaf(X, 250, 90 + r() * 130, 6 + r() * 4, a, 110 + r() * 140) }
  for (let i = 0; i < 18; i++) { const X = 512 + 50 + r() * 156; leaf(X, 252, 60 + r() * 60, 6, -1.57 + (r() - 0.5) * 0.9, 80 + r() * 50) }
  for (let i = 0; i < 22; i++) { const X = 512 + 36 + r() * 184, Y = 60 + r() * 120, s = 9 + r() * 7; for (let j = 0; j < 5; j++) leaf(X, Y, s * 1.7, s * 0.72, (j / 5) * 6.28 + i, 225 + r() * 30); x.fillStyle = '#ffe9a8'; x.beginPath(); x.arc(X, Y, s * 0.32, 0, 7); x.fill() }
  for (let i = 0; i < 9; i++) { const X = 768 + 26 + i * 25 + r() * 8, H = 150 + r() * 96; x.strokeStyle = '#777'; x.lineWidth = 2; x.beginPath(); x.moveTo(X, 4); x.lineTo(X + 6, H); x.stroke(); for (let y = 6; y < H; y += 9) { leaf(X + (y / H) * 6, y, 19, 5, 1.2 + (r() - 0.5) * 0.5, 130 + r() * 110); leaf(X + (y / H) * 6, y + 4, 19, 5, 1.95 + (r() - 0.5) * 0.5, 130 + r() * 110) } }
  const t = new CanvasTexture(cv); t.colorSpace = NoColorSpace; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = 4; return t
}
let art: CanvasTexture | null = null
const mats = () => ({
  world: paint(WORLD, { kit: true }),
  leaf: paint(`b*=1.15; if(vG.z>.5&&vQ.x>.5&&vQ.x<.75) b=mix(vec3(.05,.10,.05),b,smoothstep(.25,.5,vQ.y)); em=b*.05;`, { map: (art ??= leafArt()), cut: 0.42, vert: 'float sw=vG.x*(vG.z>.5?uv.y:1.); transformed.x+=sin(uT*1.3+vG.y+transformed.x*.4)*sw; transformed.z+=cos(uT*1.05+vG.y*2.+transformed.z*.3)*sw*.6;' }),
})
/** 国ごとの色。石二つ、草二つ、土二つ、水二つ。霧と、空と月の光 */
export type Skin = { co: C3[]; mist: C3; far?: number; ink?: boolean; grid?: boolean; tile?: number; /** 空。地平、天頂、[まぜ具合, 銀河, 夕日, 月をかくす] */ sky?: [C3, C3, [number, number, number, number]]; hemi: [string, string, number]; sun: [string, number, [number, number]] }
export const SKIN: Skin = { co: [[0.085, 0.09, 0.135], [0.19, 0.155, 0.145], [0.035, 0.085, 0.045], [0.1, 0.165, 0.055], [0.085, 0.062, 0.07], [0.13, 0.095, 0.085], [0.012, 0.035, 0.085], [0.05, 0.1, 0.2]], mist: [0.022, 0.04, 0.15], sky: [[0.045, 0.072, 0.215], [0.010, 0.018, 0.085], [1, 0.35, 0, 0]], hemi: ['#7f92e8', '#3a2a55', 0.95], sun: ['#aebeff', 1.35, [26, -22]] }
let M: ReturnType<typeof mats> | null = null

/** その場所の空に戻す。場面の空が終わった時にも使う */
export const baseSky = (k?: Skin) => { if (k) SKY = k.sky ?? null; (L.uSkK.value as Vector4).set(...(SKY?.[2] ?? [0, 0, 0, 0] as [number, number, number, number])); if (SKY) { (L.uSkA.value as Vector3).set(...SKY[0]); (L.uSkB.value as Vector3).set(...SKY[1]) } }
let SKY: NonNullable<Skin['sky']> | null = null
export type Hit = { x: number; z: number; r: number } | { x: number; z: number; w: number; d: number; ry: number; on?: () => boolean }
export type Glow = { x: number; y: number; z: number; s: number; c: C3; g: number }
/** ひとつの場所。形、草木、当たり、灯り、地面の塗りをまとめる */
export class Place {
  b = new Build(); f = new Leaves(); kit = new Taba(); root = new Group(); hits: Hit[] = []; glows: Glow[] = []; lm: LightMap; r: () => number
  pm = document.createElement('canvas'); px: CanvasRenderingContext2D; pt: CanvasTexture; ao!: CanvasTexture; glow!: Points
  constructor(public size: number, public cx: number, public cz: number, seed: number, public h: (x: number, z: number) => number, public low: number, public ring = 0, private seg = 170) {
    this.lm = new LightMap(size, cx, cz); this.r = rng(seed); this.pm.width = this.pm.height = 1024; this.px = this.pm.getContext('2d')!; this.px.fillStyle = '#000'; this.px.fillRect(0, 0, 1024, 1024); this.pt = new CanvasTexture(this.pm); this.pt.flipY = false; this.pt.colorSpace = NoColorSpace; this.pt.minFilter = LinearFilter; this.pt.generateMipmaps = false
  }
  rr(a: number, b: number) { return a + this.r() * (b - a) }
  /** 地面の絵の具。赤＝石の道、緑＝苔と草、青＝水ぎわ */
  dab(x: number, z: number, r: number, c: string, soft = 0.6) { const k = 1024 / this.size, X = (x - this.cx) * k + 512, Y = (z - this.cz) * k + 512, R = r * k, g = this.px.createRadialGradient(X, Y, R * soft, X, Y, R); g.addColorStop(0, c); g.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); this.px.fillStyle = g; this.px.fillRect(X - R, Y - R, R * 2, R * 2) }
  line(ps: [number, number][], w: number, c: string, soft = 0.6) { for (let i = 0; i < ps.length - 1; i++) { const [a, b] = [ps[i], ps[i + 1]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (w * 0.35)); for (let j = 0; j <= n; j++) this.dab(a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n, w, c, soft) } }
  light(x: number, y: number, z: number, r: number, c: C3, g = 0, s = 1) { this.lm.add(x, z, r, c, g); if (s) this.glows.push({ x, y, z, s, c, g }) }
  /** 近すぎる物をさけて置けるか */
  free(x: number, z: number, r: number) { return !this.hits.some((h) => Math.hypot(h.x - x, h.z - z) < r + ('r' in h ? h.r : Math.max(h.w, h.d) * 0.62)) }
  /** 円と箱で押しもどす */
  push(p: Vector3, r: number) {
    for (const h of this.hits) {
      if ('r' in h) { const dx = p.x - h.x, dz = p.z - h.z, d = Math.hypot(dx, dz), m = r + h.r; if (d < m && d > 1e-4) { p.x = h.x + (dx / d) * m; p.z = h.z + (dz / d) * m } continue }
      if (h.on && !h.on()) continue; const c = Math.cos(h.ry), s = Math.sin(h.ry), dx = p.x - h.x, dz = p.z - h.z, u = dx * c - dz * s, v = dx * s + dz * c, a = h.w / 2 + r, b = h.d / 2 + r; if (Math.abs(u) >= a || Math.abs(v) >= b) continue
      let U = u, W = v; if (a - Math.abs(u) < b - Math.abs(v)) U = Math.sign(u || 1) * a; else W = Math.sign(v || 1) * b; p.x = h.x + U * c + W * s; p.z = h.z - U * s + W * c
    }
  }
  private ground() {
    const n = this.seg, s = this.size, P: number[] = [], N: number[] = [], C: number[] = [], G: number[] = [], U: number[] = [], I: number[] = [], e = 0.25
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = this.cx + (i / n - 0.5) * s, z = this.cz + (j / n - 0.5) * s, y = this.h(x, z), v = V(this.h(x - e, z) - this.h(x + e, z), 2 * e, this.h(x, z - e) - this.h(x, z + e)).normalize(); P.push(x, y, z); N.push(v.x, v.y, v.z); C.push(1, 1, 1); G.push(0, 0, 0, 0); U.push(i / n, j / n); if (i < n && j < n) { const a = j * (n + 1) + i; I.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2) } }
    const g = new BufferGeometry(), f = (k: string, a: number[], c: number) => g.setAttribute(k, new Float32BufferAttribute(a, c)); f('position', P, 3); f('normal', N, 3); f('color', C, 3); f('aG', G, 4); f('uv', U, 2); g.setIndex(I)
    const m = paint(`
      vec3 pm=texture2D(uPm,(vWp.xz-uLc.xz)/uLs+.5).rgb; vec2 p=vWp.xz; float nr=smoothstep(.34,.05,length(fwidth(p))),st=smoothstep(.30,.62,pm.r+(tn(p*2.2)-.5)*.34),gm=clamp(pm.g,0.,1.),rr=length(p),wet=smoothstep(.34-.26*uNure,.62-.22*uNure,cl(p*.10+2.))*(1.+.45*uNure);
      float far1=-1.; vec2 bd=vec2(0.); vec2 g=vec2(0.),e1=vec2(1.,0.),e2=vec2(0.,1.),sz=vec2(1.); if(st<=0.){} else if(rr<uRing){ float k=floor(rr/.46),m=max(6.,floor(6.28318*(k+.5)*.46/.66)); g=vec2((atan(p.y,p.x)/6.28318+h21(vec2(k,3.)))*m,rr/.46); e2=p/max(rr,.01); e1=vec2(-e2.y,e2.x); sz=vec2(6.28318*rr/m,.46); }
      else if(uTile>.5){ vec2 q=p+vec2(tn(p*.6),tn(p*.6+9.))*.22;
        if(uTile<1.5){ q=p/1.15+vec2(tn(p*.8),tn(p*.8+9.))*.25; vec2 c=floor(q),w=vec2(0.); float a=9.,z=9.; for(int j=-1;j<2;j++) for(int i=-1;i<2;i++){ vec2 n=c+vec2(float(i),float(j)),o=n+.5+(vec2(h21(n+3.),h21(n+7.))-.5)*.8-q; float l=length(o); if(l<a){ z=a; a=l; g=n; w=o; } else z=min(z,l); } far1=z-a; bd=-w/max(a,.01); }
        else if(uTile<2.5){ float k=floor(q.y/.42); g=vec2(p.x/2.6+h21(vec2(k,1.))*7.,q.y/.42); sz=vec2(2.6,.42); }
        else if(uTile<3.5){ vec2 u=vec2(p.x+p.y,p.y-p.x)*.7071/.36,c=floor(u),r=fract(u); float m=mod(c.x-c.y,4.); e1=vec2(.7071,.7071); e2=vec2(-.7071,.7071); if(m<1.5){ g=vec2(c.x-m,c.y)+vec2((r.x+m)*.5,r.y); sz=vec2(.72,.36); } else { float o=m<2.5?1.:0.; g=vec2(c.x,c.y-o)+vec2(r.x,(r.y+o)*.5); sz=vec2(.36,.72); } }
        else if(uTile<4.5){ vec2 s=vec2(1.,1.732),u=p/1.05,a=mod(u,s)-s*.5,b2=mod(u-s*.5,s)-s*.5,w=dot(a,a)<dot(b2,b2)?a:b2; g=floor((u-w)*2.+.5); vec2 v=abs(w); far1=(.5-max(v.x,dot(v,vec2(.5,.866))))*1.6; bd=w*1.6; }
        else if(uTile<5.5){ g=p/1.25; sz=vec2(1.25); }
        else if(uTile<6.5){ g=p/2.2; sz=vec2(2.2); }
        else if(uTile<7.5){ g=vec2(q.x+q.y,q.y-q.x)*.7071/.82; e1=vec2(.7071,.7071); e2=vec2(-.7071,.7071); sz=vec2(.82); }
        else { vec2 u=p/1.5; float rw=floor(u.y*2.); far1=0.; for(int i=1;i>=-1;i--){ float R=rw+float(i),X=u.x+.5*mod(R,2.),cx=floor(X)+.5; vec2 w=vec2(X-cx,u.y-R*.5); float l=length(w); if(l<.5&&w.y>-.001){ g=vec2(cx-.5,R); far1=(.5-l); bd=w*1.4; } } }
      }
      else { vec2 q=p+vec2(tn(p*.8),tn(p*.8+9.))*.42; float k=floor(q.y/.45); g=vec2(q.x/.68+h21(vec2(k,1.))*7.,q.y/.45); sz=vec2(.68,.45); }
      vec2 id=floor(g),f=fract(g)-.5; float h=h21(id+.5); vec2 bb=abs(f)*sz-(sz*.5-.105-.03*h); float d=length(max(bb,0.))+min(max(bb.x,bb.y),0.)-.085,ins=smoothstep(.02,-.035,d); if(far1>-.5){ ins=smoothstep(.035,.10,far1); bb=vec2(-1.); if(uTile>7.5){ float w=abs(fract(far1*8.+.5)-.5); ins=smoothstep(.10,.20,w); } } if(uTile>6.5&&uTile<7.5) ins*=step(.16,h); if(uRing>0.&&abs(rr-uRing-.1)<.2){ ins=smoothstep(.2,.15,abs(rr-uRing-.1))*smoothstep(.0,.03,abs(fract(atan(p.y,p.x)*9.)-.5)); h=.8; }
      vec3 stone=vec3(0.); if(st>0.){ vec3 sc=mix(uCo[0],uCo[1],h)*(.5+.85*fract(h*7.3))*(.7+.6*tn(p*5.)); sc=mix(sc,vec3(.085,.13,.075),smoothstep(.45,.72,cl(p*.16+11.))*.55);
      if(uTile>.5){ float q=uTile; if(q>1.5&&q<2.5){ float gr=tn(vec2(p.x*1.1+h*30.,p.y*11.)); sc=mix(vec3(.15,.085,.045),vec3(.36,.235,.12),h)*(.6+.75*gr)*(.8+.4*fract(h*7.3)); sc=mix(sc,vec3(.09,.16,.05),smoothstep(.5,.7,cl(p*.3+11.))*.6); } else if(q>2.5&&q<3.5) sc=mix(vec3(.30,.105,.06),vec3(.62,.30,.17),h)*(.7+.5*tn(p*5.)); else if(q>4.5&&q<5.5) sc=mix(uCo[0]*.85,uCo[1]*1.25,mod(id.x+id.y,2.))*(.82+.3*tn(p*4.)); else if(q>5.5&&q<6.5){ sc=mix(vec3(.075,.085,.11),vec3(.14,.15,.18),h)*(.75+.5*tn(p*2.)); sc=mix(sc,vec3(.30,.115,.045),smoothstep(.50,.72,cl(p*.35+h))*.85); vec2 rv=abs(f)*sz-(sz*.5-.24); sc*=1.-.5*smoothstep(.13,.09,length(rv)); sc+=vec3(.26,.22,.20)*smoothstep(.09,.06,length(rv)); sc*=.86+.28*step(.5,fract((p.x+p.y*(h>.5?1.:-1.))*2.2))*step(.35,h); } else if(q>7.5) sc=mix(uCo[0],uCo[1],h)*(.75+.5*tn(p*4.)); }
      vec3 gap=mix(uCo[0]*mix(.40,.16,uInk)+vec3(.022,.014,.034)*(1.-uInk),vec3(.035,.075,.03),smoothstep(.35,.6,cl(p*.2+5.))); stone=mix(mix(gap,sc,.72),mix(gap,sc,ins),nr); }
      vec3 land=vec3(0.); if(st<1.){ vec3 soil=mix(uCo[4],uCo[5],cl(p*.9))*(.6+.8*cl(p*.3)); { vec2 k=p*2.6+vec2(tn(p*1.7),tn(p*1.7+4.))*.8,c=floor(k),q=fract(k)-.5; float s=h21(c+41.),r=.10+.24*h21(c+43.); vec2 o=(vec2(h21(c+45.),h21(c+47.))-.5)*.45; float d=length((q-o)*vec2(1.,1.3)); float pb=smoothstep(r,r-.09,d)*step(.52,s); soil*=1.-.45*smoothstep(r+.13,r-.02,d)*step(.52,s); soil=mix(soil,mix(uCo[0],uCo[1],s)*(.75+.7*clamp((o.y-q.y)*3.+.4,0.,1.)),pb*nr); soil*=.72+.56*tn(p*6.); soil*=mix(.62,1.,smoothstep(.28,.5,cl(p*.55+7.))); } if(uTile>.5&&uTile<1.5){ float w=sin((p.y+sin(p.x*.5)*.5+cl(p*.12)*2.4)*17.); soil=mix(uCo[4],uCo[5],.75)*(.86+.24*w*nr+.12*tn(p*7.)); } vec3 mo=mix(uCo[2],uCo[3],cl(p*.22+3.))*(.55+.9*cl(p*1.3)); land=mix(soil,mo,smoothstep(.25,.6,gm+(cl(p*.4)-.5)*.7)); } b=mix(land,stone,st);
      float jk=jn(vWp); vec3 jt=jk<.01?vec3(0.):jit(p)*jk; if(uTile>1.5&&uTile<2.5) jt.r=mix(jt.r,kime(vec2(p.y*.9+h*3.,p.x*.33),vWp)*3.2,.85); b*=1.+mix(mix(jt.b*1.3,jt.g*1.55,smoothstep(.25,.6,gm)),jt.r*(uTile>1.5&&uTile<2.5?.5:.85),st); float cliff=smoothstep(.80,.58,vWn.y); float ly=tn(vec2(p.x+p.y,vWp.y*2.6)*1.1); b=mix(b,mix(uCo[0]*.6,uCo[1]*.85,ly)*(.7+.6*cl(vec2(p.x-p.y,vWp.y)*.3)),cliff); b=mix(b,vec3(.05,.10,.05),cliff*smoothstep(.55,.75,cl(p*.25+vWp.y*.2))*.8); if(cliff>.01) b*=1.+1.2*cliff*jiw(vWp,vWn);
      vec2 pc=floor(p*2.4),pf=fract(p*2.4)-.5; float ph=h21(pc+31.); vec2 po=vec2(h21(pc+5.),h21(pc+8.))*.6-.3; float pet=smoothstep(.12,.06,length((pf-po)*vec2(1.,1.5)))*step(1.-.26*pm.b,ph)*(1.-cliff); b=mix(b,mix(vec3(.80,.36,.52),vec3(.78,.27,.10),step(.8,h21(pc+17.))),pet);
      vec2 bv=smoothstep(-.115,-.005,bb)*sign(f)*ins; vec2 dn=((e1*f.x+e2*f.y)*(.26+.4*h)+(far1>-.5?bd*smoothstep(.22,.04,far1)*ins:e1*bv.x+e2*bv.y)*.62+(vec2(tn(p*7.),tn(p*7.+3.))-.5)*.34+(vec2(h21(id+2.),h21(id+6.))-.5)*.30)*nr*st; float A=ao(p); b*=A; N=normalize(N+vec3(dn.x,0.,dn.y)*1.05); { vec3 hv=normalize(V+normalize(vec3(.45,.62,-.55))); float sp=pow(max(dot(N,hv),0.),26.)*(.25+.75*wet)*st*ins*A; em+=mix(vec3(.30,.36,.55),uMist,.35)*sp*.75; }
      if(uTile>3.5&&uTile<4.5){ vec2 c=floor(p*1.3),q=fract(p*1.3)-.5; float s=h21(c+61.); q-=(vec2(h21(c+63.),h21(c+65.))-.5)*.6; float l=length(q),tw=.55+.45*sin(uT*1.6+s*40.); em+=mix(vec3(.45,.75,1.6),vec3(1.5,1.1,.7),step(.93,s))*step(.72,s)*tw*(smoothstep(.055,.02,l)*1.3+exp(-l*9.)*.22)*(1.-cliff)*(1.-gm*.7); em+=vec3(.10,.32,.62)*smoothstep(.045,.0,far1)*step(.0,far1)*st*step(.55,h)*nr*(.5+.5*sin(uT*.8+h*30.)); }
      // ぬれた石に、奥の灯りが縦にのびて映る
      { vec2 dir=normalize(vWp.xz-uEye.xz),j=dn*2.6+(vec2(tn(p*3.),tn(p*3.+7.))-.5)*.5; vec3 s=vec3(0.); for(int i=0;i<5;i++){ float t=.6+float(i)*.85; vec3 q=lm(p+dir*t+j*(.4+t*.35)); s+=q*q/(q+.8)*(1.-float(i)*.13); } em+=s*A*(.05+.27*wet)*(.35+.65*st)*mix(.55,ins,nr*st)*(1.-cliff)*(1.-gm*.6); em+=vec3(.03,.045,.12)*wet*st*mix(.5,ins,nr)*.5; }`, { veil: false })
    const o = new Mesh(g, m); o.receiveShadow = true; /* 塗りがいちばん重いので、木や人のあとに。隠れる所を塗らずにすむ */ o.renderOrder = 8; return o
  }
  /** 物の足もとに、やわらかな暗がりを置く。地面に立って見えるように */
  private shadeFeet() { const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d')!, k = 1024 / this.size; x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 1024); for (const h of this.hits) { x.save(); x.translate((h.x - this.cx) * k + 512, (h.z - this.cz) * k + 512); if ('r' in h) { const R = (h.r * 1.5 + 0.55) * k, g = x.createRadialGradient(0, 0, h.r * k * 0.55, 0, 0, R); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-R, -R, R * 2, R * 2) } else if (!h.on) { x.rotate(-h.ry); x.filter = `blur(${0.55 * k}px)`; x.fillStyle = 'rgba(255,255,255,.95)'; x.fillRect((-h.w / 2 - 0.35) * k, (-h.d / 2 - 0.35) * k, (h.w + 0.7) * k, (h.d + 0.7) * k) } x.restore() } this.ao = new CanvasTexture(c); this.ao.flipY = false; this.ao.colorSpace = NoColorSpace; this.ao.minFilter = LinearFilter; this.ao.generateMipmaps = false }
  done() {
    M ??= mats(); this.root.add(this.ground()); const w = new Mesh(this.b.geo, M.world); w.castShadow = w.receiveShadow = true; const q = this.f.b.geo, l = new Mesh(q, M.leaf); l.castShadow = true; l.receiveShadow = true; this.root.add(w, l); const q2 = this.kit.done(); if (q2) this.root.add(q2)
    // 灯りのにじみ
    const g = new BufferGeometry(), n = this.glows.length; g.setAttribute('position', new Float32BufferAttribute(this.glows.flatMap((o) => [o.x, o.y, o.z]), 3)); g.setAttribute('aC', new Float32BufferAttribute(this.glows.flatMap((o) => o.c), 3)); g.setAttribute('aS', new BufferAttribute(new Float32Array(this.glows.flatMap((o) => [o.s, o.g])), 2)); void n
    this.glow = new Points(g, haze()); this.glow.frustumCulled = false; this.root.add(this.glow); this.pt.needsUpdate = true; this.shadeFeet(); this.root.updateMatrixWorld(true); this.root.traverse((o) => { o.matrixAutoUpdate = false })
  }
  skin: Skin = SKIN
  show(on: boolean) { this.root.visible = on; if (!on) return; Taba.now = this.kit; const k = this.skin; (L.uCo.value as Color[]).forEach((c, i) => c.setRGB(...k.co[i])); (L.uMist.value as Color).setRGB(...k.mist); L.uInk.value = k.ink ? 1 : 0; L.uGrid.value = k.grid ? 1 : 0; L.uTile.value = k.tile ?? 0; baseSky(k); L.uFar.value = k.far ?? 0.0105; L.uLm.value = this.lm.tex; L.uPm.value = this.pt; L.uAo.value = this.ao; L.uLs.value = this.size; (L.uLc.value as Vector3).set(this.cx, 0, this.cz); L.uLow.value = this.low; L.uRing.value = this.ring; this.lm.bake(L.uOn.value as Float32Array) }
}
/** 丸い光のにじみ。aS は大きさ（m）と家の番号 */
export const haze = () => new ShaderMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { ...L, uPx: PX }, vertexShader: `attribute vec3 aC; attribute vec2 aS; varying vec3 vC; uniform float uPx,uT; uniform float uOn[16]; void main(){ vec4 q=viewMatrix*modelMatrix*vec4(position,1.); q.z+=.55; gl_Position=projectionMatrix*q; gl_PointSize=min(380.,aS.x*uPx*projectionMatrix[1][1]/gl_Position.w); vC=aC*uOn[int(aS.y+.5)]*(.92+.08*sin(uT*2.1+position.x*3.)); }`, fragmentShader: 'varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=pow(max(1.-d,0.),2.6)*.5+smoothstep(.16,.0,d)*.55; gl_FragColor=vec4(vC*a,1.); }' })
export const PX = { value: 400 }

/** 水。灯りが映り、岸に白く寄せる */
export const water = (geo: BufferGeometry, fall = false) => new Mesh(geo, new ShaderMaterial({ uniforms: L, transparent: true, vertexShader: 'varying vec3 vWp; varying vec2 vQ; void main(){ vec4 w=modelMatrix*vec4(position,1.); vWp=w.xyz; vQ=uv; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: `varying vec3 vWp; varying vec2 vQ; ${HEAD} void main(){ vec2 p=vWp.xz; float e=abs(vQ.x-.5)*2.; vec3 c;
  ${fall ? 'float s=tn(vec2(vQ.x*22.,vQ.y*5.+uT*2.6)),s2=tn(vec2(vQ.x*50.,vQ.y*9.+uT*4.)); c=mix(vec3(.05,.09,.22),vec3(.50,.66,.95),smoothstep(.4,.85,s*.7+s2*.4)); c+=lamps(vWp,vec3(0.,0.,1.))*.15; gl_FragColor=vec4(mist(c,vWp),.92*smoothstep(1.,.8,e));' : `vec2 fl=vec2(vQ.x*3.,vQ.y-uT*.55); float a=tn(fl*vec2(1.6,.9)*2.),b_=tn(fl*vec2(3.,2.1)*2.+5.); vec2 n=vec2(a-.5,b_-.5); vec2 dir=normalize(vWp.xz-uEye.xz); vec3 s=vec3(0.); for(int i=0;i<5;i++){ float t=.5+float(i)*.9; vec3 q=lm(p+dir*t+n*vec2(2.4,1.1)); s+=q*q/(q+.4); } s=s/(1.+s*.55); c=mix(uCo[6],uCo[7],a)+s*.30+vec3(.10,.15,.34)*smoothstep(.68,.86,a*.6+b_*.5); float fo=smoothstep(.72,1.,e+(a-.5)*.5); c+=vec3(.28,.36,.50)*fo*smoothstep(.45,.75,b_)*.8; gl_FragColor=vec4(mist(c,vWp),1.);`} }` }))
export const ribbon = (ps: [number, number][], w: number, y: number | ((i: number) => number)) => { const P: number[] = [], U: number[] = [], I: number[] = []; let l = 0; ps.forEach(([x, z], i) => { const a = ps[Math.max(0, i - 1)], b = ps[Math.min(ps.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / d, nz = (b[0] - a[0]) / d, Y = typeof y === 'number' ? y : y(i); if (i) l += Math.hypot(x - ps[i - 1][0], z - ps[i - 1][1]); P.push(x + nx * w, Y, z + nz * w, x - nx * w, Y, z - nz * w); U.push(0, l, 1, l); if (i) I.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1) }); const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(P, 3)); g.setAttribute('uv', new Float32BufferAttribute(U, 2)); g.setIndex(I); return g }
/** 折れ線をなめらかにする */
export const curve = (ps: [number, number][], n = 8): [number, number][] => { const o: [number, number][] = [], c = (a: number, b: number, d: number, e: number, t: number) => 0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t); for (let i = 0; i < ps.length - 1; i++) { const a = ps[Math.max(0, i - 1)], b = ps[i], d = ps[i + 1], e = ps[Math.min(ps.length - 1, i + 2)]; for (let j = 0; j < n; j++) o.push([c(a[0], b[0], d[0], e[0], j / n), c(a[1], b[1], d[1], e[1], j / n)]) } o.push(ps[ps.length - 1]); return o }
export const near = (ps: [number, number][], x: number, z: number) => { let m = 1e9, at = 0; for (let i = 0; i < ps.length - 1; i++) { const [ax, az] = ps[i], dx = ps[i + 1][0] - ax, dz = ps[i + 1][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < m) { m = d; at = i + t } } return { d: m, at } }

/** ひろい水面。海の国では、光の格子がゆっくり走る */
export const lake = (size: number, cx: number, cz: number, y: number) => { const g = new BufferGeometry(), h = size / 2; g.setAttribute('position', new Float32BufferAttribute([cx - h, y, cz - h, cx - h, y, cz + h, cx + h, y, cz + h, cx + h, y, cz - h], 3)); g.setIndex([0, 1, 2, 0, 2, 3])
  return new Mesh(g, new ShaderMaterial({ uniforms: L, vertexShader: 'varying vec3 vWp; void main(){ vWp=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 vWp; ${HEAD} void main(){ vec2 p=vWp.xz; float a=tn(p*vec2(1.1,1.9)+uT*vec2(.25,.4)),b=tn(p*vec2(2.3,3.1)-uT*vec2(.5,.2)); vec2 n=vec2(a-.5,b-.5),dir=normalize(vWp.xz-uEye.xz); vec3 s=vec3(0.); for(int i=0;i<5;i++){ float t=.5+float(i)*.9; vec3 q=lm(p+dir*t+n*vec2(2.2,1.)); s+=q*q/(q+.4); } s=s/(1.+s*.55);
    vec4 k=texture2D(uPm,(p+n*.8-uLc.xz)/uLs+.5); float sh=smoothstep(.05,.6,k.g); vec3 c=mix(uCo[6],uCo[7],clamp(a*.5+sh*.85,0.,1.))*(.8+.5*cl(p*.12)); c+=s*.34+mix(vec3(.10,.15,.30),uCo[7],.5)*smoothstep(.66,.84,a*.6+b*.5)*.8; float fo=smoothstep(.62,.70,k.g+(a-.5)*.18)*smoothstep(.86,.72,k.g+(a-.5)*.18); c+=vec3(.55,.62,.66)*fo*.55;
    if(uGrid>.5){ vec2 f=abs(fract(p/4.+n*.03)-.5),w=fwidth(p/4.)*1.2; float g=max(smoothstep(.5-w.x-.008,.5,f.x),smoothstep(.5-w.y-.008,.5,f.y)); c+=vec3(.16,.75,.85)*g*(.35+.65*smoothstep(.3,.8,cl(p*.05+uT*.02)))*(1.-sh)*.8; float lane=exp(-pow((p.x-14.-(p.y*.1))*.055,2.)); c+=vec3(1.,.45,.22)*lane*smoothstep(.52,.75,b*.5+a*.5)*1.1; }
    gl_FragColor=vec4(mist(c,vWp),1.); }` })) }
