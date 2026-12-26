import { BufferGeometry, Float32BufferAttribute, Mesh } from 'three'
import { COMMON, raw } from './material'

const g = (x: number, s: number) => Math.exp(-(x * x) / (s * s)), mix = (a: number, b: number, t: number) => a + (b - a) * Math.min(1, Math.max(0, t)), step = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
/** 目を閉じた、大きな石の人。高さ方向の輪切りを重ね、額、鼻、まぶた、口、あごを彫る。正面は +z。頭のてっぺんが 1 */
const shape = () => {
  const U = 112, V = 120, P: number[] = [], A: number[] = [], I: number[] = [] // 高さ、半径（横、奥行き）、前へのずれ
  const prof: [number, number, number, number][] = [[-0.62, 1.05, 0.62, -0.05], [-0.42, 0.98, 0.56, -0.05], [-0.28, 0.62, 0.42, -0.05], [-0.18, 0.31, 0.3, -0.06], [-0.05, 0.255, 0.27, -0.05], [0.06, 0.265, 0.29, -0.02], [0.13, 0.275, 0.35, 0.02], [0.24, 0.335, 0.41, 0.01], [0.42, 0.405, 0.455, 0], [0.62, 0.42, 0.475, -0.01], [0.8, 0.395, 0.45, -0.02], [0.92, 0.32, 0.37, -0.03], [1, 0.22, 0.26, -0.03]]
  const at = (y: number) => { let i = 0; while (i < prof.length - 2 && y > prof[i + 1][0]) i++; const a = prof[i], b = prof[i + 1], t = step(a[0], b[0], y) * 0.5 + 0.5 * Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0]))); return [1, 2, 3].map((k) => mix(a[k], b[k], t)) }
  for (let j = 0; j <= V; j++) { const y = -0.62 + (1.62 * j) / V, [rx, rz, oz] = at(y); for (let i = 0; i <= U; i++) {
    const u = (i / U) * 2 - 1, a = Math.PI * (u * 0.62 + 0.38 * u * u * u), s = Math.sin(a), c = Math.cos(a), f = Math.max(0, c); let x = s * rx, z = c * rz + oz, dep = 0; const ax = Math.abs(x)
    if (y > -0.02 && f > 0) { const F = step(0.15, 0.55, f)
      const brow = 0.03 * g(y - 0.595, 0.035) * g(ax - 0.15, 0.13), socket = -0.05 * g(y - 0.53, 0.055) * g(ax - 0.155, 0.085), lid = 0.043 * g(y - 0.515, 0.036) * g(ax - 0.155, 0.068), lash = -0.02 * g(y - (0.492 + 1.5 * (ax - 0.155) ** 2), 0.0075) * g(ax - 0.155, 0.075)
      const bridge = step(0.62, 0.36, y) * step(0.3, 0.35, y), nose = (0.035 + 0.105 * bridge) * g(x, 0.03 + 0.022 * bridge) * step(0.31, 0.35, y) * step(0.66, 0.56, y), wing = 0.045 * g(y - 0.352, 0.026) * g(ax - 0.052, 0.026), cheek = 0.028 * g(y - 0.4, 0.09) * g(ax - 0.2, 0.08)
      const curve = 0.246 + 1.1 * ax * ax, upper = 0.036 * g(y - curve - 0.021, 0.017) * g(x, 0.08), lower = 0.042 * g(y - curve + 0.025, 0.02) * g(x, 0.066), part = -0.026 * g(y - curve, 0.0065) * g(x, 0.098), philtrum = -0.008 * g(x, 0.012) * g(y - 0.298, 0.016), chin = 0.036 * g(y - 0.13, 0.05) * g(x, 0.09)
      z += (brow + socket + lid + lash + nose + wing + cheek + upper + lower + part + philtrum + chin) * F; dep = Math.max(0, -(socket * 0.6 + lash * 2.4 + part * 2)) * F * 12 }
    // 耳。うしろへ少し倒す
    const ear = g(y - 0.47, 0.085) * g(a - Math.sign(a) * 1.72, 0.17); x += Math.sign(x) * 0.075 * ear * (1 - 0.65 * g(y - 0.47, 0.045) * g(a - Math.sign(a) * 1.66, 0.08)); P.push(x, y, z); A.push(dep) } }
  for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const k = j * (U + 1) + i; I.push(k, k + 1, k + U + 2, k, k + U + 2, k + U + 1) }
  const top = P.length / 3; P.push(0, 1.012, -0.03); A.push(0); for (let i = 0; i < U; i++) { const k = V * (U + 1) + i; I.push(k, k + 1, top) }
  const m = new BufferGeometry(); m.setAttribute('position', new Float32BufferAttribute(P, 3)); m.setAttribute('aD', new Float32BufferAttribute(A, 1)); m.setIndex(I); m.computeVertexNormals(); return m
}
/** 石に、青銅の流れ、割れ目の金、上を向いた所の苔、小さな灯り */
export const statue = (h: number) => {
  const m = new Mesh(shape(), raw({ vertexShader: 'attribute float aD; varying vec3 vW,vN,vP; varying float vD; void main(){ vP=position; vN=normalize(mat3(modelMatrix)*normal); vD=aD; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: `varying vec3 vW,vN,vP; varying float vD; ${COMMON}
    float st(vec2 p){ return cloud(p*.9)*.6+tn(p*9.)*.25+tn(p*31.)*.15; }
    void main(){ if(uMir>.5) discard; vec3 N=normalize(vN); vec2 q=vec2(atan(vP.x,vP.z)*1.3,vP.y*2.); float s=st(q*2.2),b=tn(q*26.);
      vec3 n=normalize(N+vec3(tn(q*30.)-.5,tn(q*30.+7.)-.5,tn(q*30.+19.)-.5)*.3); vec3 L=normalize(vec3(-.55,.42,.72)); float d=max(dot(n,L),0.),back=pow(max(dot(n,normalize(vec3(.65,.25,-.5))),0.),1.4);
      float face=smoothstep(.1,.24,vP.z)*smoothstep(.36,.26,abs(vP.x))*smoothstep(.8,.66,vP.y)*smoothstep(.02,.1,vP.y); vec3 stone=mix(vec3(.15,.145,.16),vec3(.4,.37,.33),s); float run=tn(vec2(q.x*13.+tn(q*5.)*2.4,q.y*2.6+3.)); float br=smoothstep(.44,.66,run*.38+cloud(q*1.5+5.)*.72); vec3 bronze=mix(vec3(.05,.2,.23),vec3(.2,.47,.43),b*.6+s*.4); vec3 c=mix(stone,bronze,br*.85*(1.-face*.45));
      float moss=smoothstep(.1,.5,N.y+(cloud(q*2.6+9.)-.5)*1.5)*smoothstep(.42,.62,cloud(q*3.+2.)); moss*=1.-face; moss=max(moss,smoothstep(.93,.99,vP.y)); c=mix(c,mix(vec3(.05,.13,.05),vec3(.2,.33,.09),b),moss*.88);
      c*=1.-clamp(vD,0.,1.)*.45; float ax=abs(vP.x),front=step(.1,vP.z); float ly=.487+1.5*pow(ax-.155,2.); float lash=smoothstep(.011,.003,abs(vP.y-ly))*smoothstep(.085,.06,abs(ax-.155)); float lip=smoothstep(.0085,.002,abs(vP.y-.246-1.1*ax*ax))*smoothstep(.115,.07,ax); float brow=smoothstep(.02,.006,abs(vP.y-.6+1.2*pow(ax-.13,2.)))*smoothstep(.12,.07,abs(ax-.155)); c*=1.-front*max(max(lash*.82,lip*.8),brow*.32); vec3 k=vec3(.2,.17,.32)+vec3(1.2,.8,.56)*d*1.15+vec3(1.1,.5,.42)*back*.7; c*=k; c+=pow(max(dot(reflect(-L,n),normalize(cameraPosition-vW)),0.),18.)*(.05+br*.24)*vec3(1.,.8,.6);
      vec2 z=q*5.+vec2(tn(q*8.),tn(q*8.+4.))*1.1; float cr=smoothstep(.035,.0,abs(cloud(z*.33)-.5))*smoothstep(.5,.62,cloud(q*1.1+12.)); c=mix(c,uG*(.35+.75*uLit),cr*.75*(1.-moss));
      vec2 e=q*13.; vec2 i=floor(e); float r=h21(i); vec2 o=fract(e)-.5-(vec2(h21(i+3.),h21(i+8.))-.5)*.6; float lamp=step(.86,r)*smoothstep(.14,.03,length(o))*smoothstep(.15,-.1,vP.y-.05)+step(.8,r)*smoothstep(.12,.03,length(o))*smoothstep(.8,.92,vP.y); c+=uG*lamp*(.8+.3*sin(uTime*1.4+r*60.))*(.4+uLit);
      gl_FragColor=vec4(mix(c,fogged(c,vW),.42),1.); }` })); m.scale.setScalar(h); m.frustumCulled = false; m.renderOrder = 1; return m
}
