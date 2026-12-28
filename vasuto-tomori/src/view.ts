import { BloomEffect, BlendFunction, Effect, EffectComposer, EffectPass, RenderPass } from 'postprocessing'
import { BackSide, Color, DirectionalLight, HalfFloatType, HemisphereLight, Mesh, PCFShadowMap, PerspectiveCamera, Scene, ShaderMaterial, SphereGeometry, Uniform, Vector2, Vector3, WebGLRenderer } from 'three'
import { HEAD, L } from './look'
import { PX } from './place'
import type { Skin } from './place'

class Finish extends Effect { constructor() { super('Finish', `uniform float fade,wide,tm; float hh(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  void mainImage(const in vec4 i,const in vec2 uv,out vec4 o){ vec2 p=uv-.5; vec3 c=i.rgb*1.18; float pk=max(c.r,max(c.g,c.b)),k=pk<.62?pk:.62+(1.-exp(-(pk-.62)*1.5))*.38; c*=k/max(pk,1e-4); c=mix(c,vec3(k),smoothstep(1.6,5.,pk)*.55);
    float l=dot(c,vec3(.25,.6,.15)); c=mix(vec3(l),c,1.12); c+=vec3(.006,.008,.026)*(1.-l); c*=mix(.62,1.,smoothstep(.95,.28,length(p*vec2(.95,1.05)))); 
    float pa=(hh(floor(uv*resolution/1.5))-.5)*.010; c+=pa*sqrt(l+.002); o=vec4(mix(c,vec3(.012,.014,.04),fade),1.); }`, { blendFunction: BlendFunction.NORMAL, uniforms: new Map([['fade', new Uniform(0)], ['wide', new Uniform(1)], ['tm', new Uniform(0)]]) }) } }

/** 見る側。真上に近い角度から、模型の街をのぞくように見下ろす。向きは変えない */
export class View {
  r: WebGLRenderer; scene = new Scene(); cam = new PerspectiveCamera(34, 1, 0.5, 400); comp: EffectComposer; fin = new Finish(); sun: DirectionalLight; hemi: HemisphereLight; sky: Mesh; pr: number; port = false
  at = new Vector3(); far = 1; pitch = 0.8; private slow = 0; private n = 0; private sum = 0; auto = true
  constructor(cv: HTMLCanvasElement) {
    this.r = new WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' }); this.r.shadowMap.enabled = true; this.r.shadowMap.type = PCFShadowMap; this.r.shadowMap.autoUpdate = false; this.pr = Math.min(devicePixelRatio, 2)
    this.scene.add((this.hemi = new HemisphereLight())); const s = (this.sun = new DirectionalLight(new Color('#aebeff'), 1.35)); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -0.0008; s.shadow.normalBias = 0.12; s.shadow.radius = 3; this.scene.add(s, s.target)
    this.sky = new Mesh(new SphereGeometry(300, 32, 20), new ShaderMaterial({ side: BackSide, depthWrite: false, uniforms: L, vertexShader: 'varying vec3 d; void main(){ d=normalize(position); vec4 q=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=q.xyww; }', fragmentShader: `varying vec3 d; ${HEAD} void main(){ vec3 v=normalize(d); float h=v.y; vec3 c=mix(vec3(.52,.24,.38),vec3(.12,.13,.36),smoothstep(-.02,.22,h)); c=mix(c,vec3(.022,.03,.13),smoothstep(.15,.7,h)); c=mix(uMist*.9,c,smoothstep(-.14,.05,h)); vec2 q=vec2(atan(v.x,-v.z)*2.2,h*7.); float cc=cl(q*vec2(.35,.8)+vec2(uT*.004,0.)); c+=mix(vec3(.45,.17,.28),vec3(.18,.15,.4),smoothstep(.0,.35,h))*smoothstep(.45,.8,cc)*.8*smoothstep(.55,.05,abs(h-.1));
      vec3 m=normalize(vec3(.10,.19,-.97)); float a=acos(clamp(dot(v,m),-1.,1.)); float di=smoothstep(.108,.104,a); vec2 mp=(v-m).xy*9.; c=mix(c,vec3(.72,.80,.88)*(.62+.55*cl(mp*.7+3.)),di*.95); c+=vec3(.34,.40,.62)*exp(-a*6.)*.65; vec2 g=floor(v.xy*170.); c+=step(.9965,h21(g))*smoothstep(.12,.5,h)*(1.-di)*(.4+.6*sin(uT*2.+h21(g+3.)*40.))*vec3(.7,.8,1.); gl_FragColor=vec4(c,1.); }` })); this.sky.frustumCulled = false; this.sky.renderOrder = -10; this.scene.add(this.sky)
    this.comp = new EffectComposer(this.r, { frameBufferType: HalfFloatType, multisampling: 4 }); this.comp.addPass(new RenderPass(this.scene, this.cam)); this.comp.addPass(new EffectPass(this.cam, new BloomEffect({ mipmapBlur: true, luminanceThreshold: 0.55, luminanceSmoothing: 0.4, intensity: 0.85, radius: 0.74, levels: 6 }), this.fin)); this.size(); addEventListener('resize', () => this.size())
  }
  size() { const w = innerWidth, h = innerHeight; this.port = h > w; this.r.setPixelRatio(this.pr); this.r.setSize(w, h, false); this.comp.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = this.port ? 40 : 34; this.cam.updateProjectionMatrix(); PX.value = (h * this.pr) / 2 }
  /** 影は場所を移った時に一度だけ焼く */
  shade(x: number, z: number, s: number, k: Skin) { this.hemi.color.set(k.hemi[0]); this.hemi.groundColor.set(k.hemi[1]); this.hemi.intensity = k.hemi[2]; this.sun.color.set(k.sun[0]); this.sun.intensity = k.sun[1]; const c = this.sun.shadow.camera; c.left = c.bottom = -s; c.right = c.top = s; c.near = 1; c.far = 160; c.updateProjectionMatrix(); this.sun.target.position.set(x, 0, z); this.sun.position.set(x + k.sun[2][0], 48, z + k.sun[2][1]); this.sun.target.updateMatrixWorld(); this.r.shadowMap.needsUpdate = true }
  look(p: Vector3, dt: number, ahead: [number, number] = [0, 0]) { const k = dt < 0 ? 1 : 1 - Math.exp(-3.2 * dt); this.at.x += (p.x + ahead[0] - this.at.x) * k; this.at.y += (p.y - this.at.y) * k; this.at.z += (p.z + ahead[1] - this.at.z) * k; const d = (this.port ? 23 : 22) * this.far, c = this.cam; c.position.set(this.at.x, this.at.y + 0.9 + Math.sin(this.pitch) * d, this.at.z + Math.cos(this.pitch) * d); c.lookAt(this.at.x, this.at.y + 0.9, this.at.z) }
  /** ゆれと、寄り */
  jolt(s: number, z: number, t: number) { const c = this.cam, k = Math.min(1, s) ** 2 * 0.42; c.position.x += Math.sin(t * 61) * k; c.position.y += Math.sin(t * 73 + 1) * k; c.position.z += Math.sin(t * 53 + 2) * k * 0.6; const f = (this.port ? 40 : 34) * (1 - z * 0.05); if (Math.abs(c.fov - f) > 0.01) { c.fov = f; c.updateProjectionMatrix() } }
  set fade(v: number) { this.fin.uniforms.get('fade')!.value = v }
  draw(dt: number) { (L.uEye.value as Vector3).copy(this.cam.position); this.cam.updateMatrixWorld(); this.comp.render(dt); void Vector2
    // 重い端末では、細かさを少しずつ下げる
    if (this.auto && dt > 0) { this.sum += dt; if (++this.n === 50) { const a = this.sum / 50; this.n = this.sum = 0; this.slow = a > 0.026 ? this.slow + 1 : 0; if (this.slow > 1 && this.pr > 0.9) { this.slow = 0; this.pr = Math.max(0.85, this.pr * 0.82); this.size() } } } }
}
