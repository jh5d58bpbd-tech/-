import { BackSide, CubeCamera, CustomBlending, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Mesh, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, Scene, SphereGeometry, CylinderGeometry, Vector3, WebGLCubeRenderTarget } from 'three'
import type { Texture, WebGLRenderer } from 'three'
import { COMMON, U, raw } from './material'
import { ART } from './art'

const DIR = `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`
/** 夕暮れの空の絵を、頭上までまわす。真上は星の多い藍へなじませる */
const DUSK = `vec3 dusk(vec3 d){ float e=asin(clamp(d.y,-1.,1.))/1.5708; float a=atan(d.x,-d.z)/6.28318; float v=clamp(.03+pow(max(e,0.),.8)*1.12,.0,.985); vec3 t=texture2D(tSky,vec2(a*4.+.37,v)).rgb; vec3 u=texture2D(tSky,vec2(a*2.+.81,v)).rgb; t=mix(t,u,smoothstep(.3,.6,e)); t=mix(t,vec3(.085,.075,.24),smoothstep(.62,.92,e)); t*=mix(vec3(.86,.8,.95),vec3(1.),smoothstep(-1.,.6,-d.z)); return pow(t,vec3(2.2)); }`
export const buildSky = (r: WebGLRenderer, scene: Scene) => {
  const rt = new WebGLCubeRenderTarget(256, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter }), bake = new Scene(), ball = new SphereGeometry(10, 32, 24), uniforms = { tSky: { value: ART.sky } }
  // 映りこみに使う空。下半分は街の灯りの帯
  bake.add(new Mesh(ball, raw({ side: BackSide, depthWrite: false, uniforms, vertexShader: DIR, fragmentShader: `varying vec3 vD; uniform sampler2D tSky; float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } ${DUSK} void main(){ vec3 d=normalize(vD); vec3 c=dusk(d); vec2 q=vec2(atan(d.x,d.z)*14.,d.y*26.); float w=step(.55,h(floor(q)))*step(-.05,d.y)*step(d.y,.34)*smoothstep(.5,.3,abs(fract(q.x)-.5))*smoothstep(.5,.3,abs(fract(q.y)-.5)); vec3 wall=vec3(.05,.035,.2)+w*mix(vec3(1.4,.7,.25),vec3(.25,.8,1.),step(.82,h(floor(q)+3.))); c=mix(c,wall,smoothstep(.36,.3,d.y+.12*h(vec2(floor(q.x*.3),1.)))*.85); c=mix(c,vec3(.03,.022,.13),smoothstep(0.,-.2,d.y)); gl_FragColor=vec4(c,1.); }` })))
  new CubeCamera(0.1, 50, rt).update(r, bake); U.uEnv.value = rt.texture
  const sky = new Mesh(ball, raw({ side: BackSide, depthWrite: false, uniforms, vertexShader: DIR, fragmentShader: `varying vec3 vD; uniform sampler2D tSky; ${COMMON} ${DUSK} void main(){ vec3 d=normalize(vD); vec3 c=dusk(d); c=mix(c,fogColor(d),smoothstep(.02,-.12,d.y)); c=mix(c,sumi(c),uSumi*.55); gl_FragColor=vec4(c,1.); }` })); sky.frustumCulled = false; sky.renderOrder = 5; sky.layers.enable(1); scene.add(sky)
  // 遠い街と、灯りのともる丘。二枚の筒を重ねて、歩くと奥行きがずれる
  const ring = (t: Texture, t2: Texture, rad: number, tall: number, y: number, n: number, haze: number, order: number) => { const m = new Mesh(new CylinderGeometry(rad, rad, tall, 64, 1, true), raw({ side: BackSide, transparent: true, depthWrite: false, uniforms: { tA: { value: t }, tB: { value: t2 } }, vertexShader: 'varying vec2 vU; varying vec3 vW; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: `varying vec2 vU; varying vec3 vW; uniform sampler2D tA,tB; ${COMMON} void main(){ if(uMir>.5&&vW.y<0.) discard; float u=vU.x*${n.toFixed(1)}+.3; vec2 p=vec2(u,vU.y); vec4 t=mod(floor(u*.5+.5),2.)<.5?texture2D(tA,p):texture2D(tB,p); vec3 c=ink(t.rgb); float hi=smoothstep(.55,.95,max(t.r,max(t.g,t.b))); c+=c*hi*.8*uLit; vec3 d=normalize(vW-cameraPosition); c=mix(c,fogColor(d),${haze.toFixed(2)}*smoothstep(.55,.0,vU.y)); c=mix(c,sumi(c),uSumi*.7); gl_FragColor=vec4(c,t.a); }` })); m.position.set(0, y + tall / 2, -14); m.renderOrder = order; m.layers.enable(1); m.frustumCulled = false; scene.add(m) }
  ring(ART.far, ART.far2, 250, 112, -16, 4, 0.7, 7); ring(ART.hill, ART.hill, 128, 34, -5.5, 4, 0.35, 8)
}

/** 駅舎の上に浮かぶ大きな月。思いを見送るたびに、すこしずつ明るくなる */
export class Moon {
  open = 0.15; at = new Vector3(0, 128, -400); size = 290; mesh: Mesh
  constructor(scene: Scene) {
    this.mesh = new Mesh(new PlaneGeometry(1, 1), raw({ transparent: true, depthWrite: false, uniforms: { t: { value: ART.moon }, uSize: { value: 1 }, uPos: { value: this.at }, uOpen: { value: 0 } }, vertexShader: 'varying vec2 vU; uniform float uSize; uniform vec3 uPos; void main(){ vU=uv; vec4 v=viewMatrix*vec4(uPos,1.); v.xy+=position.xy*uSize*1.7; gl_Position=projectionMatrix*v; }', fragmentShader: `varying vec2 vU; uniform sampler2D t; uniform float uOpen; uniform vec3 uKey,uB; void main(){ vec2 p=(vU-.5)*1.7; vec4 c=abs(p.x)<.5&&abs(p.y)<.5?texture2D(t,p+.5):vec4(0.); vec3 m=pow(c.rgb,vec3(2.2))*vec3(1.,.95,.86)*(.86+.3*uOpen); float r=length(p); float h=exp(-max(r-.4,0.)*8.)*(1.-smoothstep(.55,.85,r)); gl_FragColor=vec4(m*c.a+mix(uKey,uB,.3)*h*(1.-c.a)*(.16+.2*uOpen),c.a*.98); }` }))
    const m = this.mesh.material as ReturnType<typeof raw>; m.blending = CustomBlending; m.blendSrc = OneFactor; m.blendDst = OneMinusSrcAlphaFactor; this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; this.mesh.layers.enable(1); scene.add(this.mesh)
  }
  update() { const u = (this.mesh.material as ReturnType<typeof raw>).uniforms; u.uSize.value = this.size; u.uOpen.value = this.open }
}
