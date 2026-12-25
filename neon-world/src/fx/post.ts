import { BlendFunction, BloomEffect, Effect, EffectAttribute, EffectComposer, EffectPass, RenderPass } from 'postprocessing'
import { HalfFloatType, Uniform, Vector2 } from 'three'
import type { Camera, Scene, WebGLRenderer } from 'three'

/** 仕上げ。色ずれ・グリッチ・万華鏡・色の調整・周辺減光を一度にかける */
class Finish extends Effect {
  constructor() {
    super('Finish', /* glsl */ `uniform float hit,rush,kal,low,calm,fade,tm,rays; uniform vec2 moon;
      float hh(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      vec3 tone(vec3 c){ float pk=max(c.r,max(c.g,c.b)); float k=pk<.6?pk:.6+(1.-exp(-(pk-.6)*1.15))*.4; c*=k/max(pk,1e-4); return mix(c,vec3(k),smoothstep(1.4,4.5,pk)*.6); }
      void mainImage(const in vec4 inputColor,const in vec2 uv,out vec4 outputColor){ vec2 p=uv-.5; vec2 q=uv; float asp=resolution.x/resolution.y;
        if(kal>.001){ vec2 a=p*vec2(asp,1.); float r=length(a),t=atan(a.y,a.x)+tm*.12; float s=3.14159/6.; t=abs(mod(t,2.*s)-s); vec2 k=vec2(cos(t),sin(t))*r/vec2(asp,1.); q=mix(uv,abs(fract((k+.5)*.5)*2.-1.),0.); q=mix(uv,clamp(k+.5,0.,1.),smoothstep(.16,.62,r)*kal); }
        float g=hit*(1.-calm); if(g>.01){ float row=floor(uv.y*34.); float n=hh(vec2(row,floor(tm*24.))); q.x+=(n-.5)*step(.72,n)*g*.09; }
        float ab=(.0012+.011*hit+.006*rush)*(1.-.6*calm); vec2 d=p*ab*2.4*dot(p,p)*4.+p*hit*.004; vec3 c=inputColor.rgb; if(g>.01||kal>.001||rush>.02||dot(p,p)>.09){ vec3 o=texture2D(inputBuffer,uv).rgb; c=max(vec3(0.),c+vec3(texture2D(inputBuffer,q+d).r,texture2D(inputBuffer,q).g,texture2D(inputBuffer,q-d).b)-o); }
        if(rush>.02){ vec3 s=c; for(int i=1;i<4;i++) s+=texture2D(inputBuffer,q-p*float(i)*.024*rush*smoothstep(.1,.6,length(p))).rgb; c=s/4.; }
        // 月からの光の筋。鳥居や人の後ろから、手前へ伸びる
        if(rays>.01){ vec2 st=(moon-uv)*.115; vec2 u=uv+st*hh(uv*resolution+fract(tm)*37.); vec3 g=vec3(0.); float w=1.; for(int i=0;i<7;i++){ vec3 s=texture2D(inputBuffer,u).rgb; g+=s*smoothstep(.55,1.5,max(s.r,max(s.g,s.b)))*w; w*=.86; u+=st; } vec2 mq=(uv-moon)*vec2(asp,1.); c+=min(g,vec3(6.))*vec3(1.,.82,.9)*.042*rays*smoothstep(1.5,.1,length(mq)); }
        c=tone(c*1.12); c=pow(c,vec3(1.14))*1.07; float l=dot(c,vec3(.25,.6,.15)); c=mix(vec3(l),c,1.12-low*.75); c+=vec3(.0015,.0,.006)*(1.-l); float v=smoothstep(1.05,.25,length(p*vec2(1.,.92))); c*=mix(.5,1.,v); c=mix(c,vec3(.55,.0,.22)*(.4+l),smoothstep(.35,.85,length(p))*low*.8);
        c+=(hh(uv*resolution+fract(tm)*91.)-.5)*.018*sqrt(max(l,.0)+.0004); outputColor=vec4(c*(1.-fade),1.); }`,
      { blendFunction: BlendFunction.NORMAL, attributes: EffectAttribute.CONVOLUTION, uniforms: new Map<string, Uniform>(['hit', 'rush', 'kal', 'low', 'calm', 'fade', 'tm', 'rays'].map((k) => [k, new Uniform(0)] as [string, Uniform]).concat([['moon', new Uniform(new Vector2())]])) })
  }
}
export class Post {
  composer: EffectComposer; finish = new Finish(); bloom: BloomEffect
  constructor(r: WebGLRenderer, scene: Scene, cam: Camera) {
    this.composer = new EffectComposer(r, { frameBufferType: HalfFloatType, multisampling: 0 }); this.composer.addPass(new RenderPass(scene, cam))
    this.bloom = new BloomEffect({ blendFunction: BlendFunction.ADD, mipmapBlur: true, luminanceThreshold: 0.72, luminanceSmoothing: 0.5, intensity: 0.85, radius: 0.72, levels: 5 }); this.bloom.luminancePass.resolution.scale = 0.5
    // 光のにじみと仕上げを一度の描画にまとめる
    this.composer.addPass(new EffectPass(cam, this.bloom, this.finish))
  }
  set(k: 'hit' | 'rush' | 'kal' | 'low' | 'calm' | 'fade' | 'tm' | 'rays', v: number) { this.finish.uniforms.get(k)!.value = v }
}
