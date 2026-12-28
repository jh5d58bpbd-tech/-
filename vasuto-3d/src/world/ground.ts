import { DoubleSide, Vector4 } from 'three'
import { ART } from './art'
import { COMMON, raw } from './material'

/** 描いた石畳。ぬれた所には街の灯りが映る。段と縁石は、同じ絵を明るめに使う */
export const stone = (low = false) => raw({ side: DoubleSide, defines: low ? { MIR: 1 } : {}, uniforms: { tY: { value: ART.yuka }, uRef: { value: null }, uRefOn: { value: 0 }, uRes: { value: [1, 1] }, uArena: { value: 0 }, uWave: { value: [0, 0, 0, -1] }, uGuide: { value: new Vector4() } },
  vertexShader: `varying vec3 vW,vN; varying float vK; attribute float aK; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normal; vK=aK; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `varying vec3 vW,vN; varying float vK; uniform sampler2D uRef,tY; uniform float uRefOn,uArena; uniform vec2 uRes; uniform vec4 uWave,uGuide; ${COMMON}
  void main(){ if(uMir>.5&&vW.y<.05) discard; vec3 N=normalize(vN+vec3(0.,1e-5,0.)); vec3 v=normalize(cameraPosition-vW); if(dot(N,v)<0.) N=-N; float L=length(cameraPosition-vW); float top=smoothstep(.6,.9,N.y);
    vec2 p=top>.5?vW.xz:vec2(vW.x+vW.z,vW.y*1.6); vec2 uv0=(top>.5?p.yx:p)*vec2(.125,.17); vec3 t=texture2D(tY,uv0).rgb; float bigT=cloud(p*.055),mid=cloud(p*.21+3.);
    // 絵のむらを大きく動かして、くり返しを見せない
    vec3 al=ink(t)*(.26+.42*bigT)*mix(vec3(1.5,.86,.8),vec3(.95,1.,.82),smoothstep(.3,.65,mid)); al=mix(al,al*vec3(1.35,1.02,.98)+.006,step(.5,vK)); if(top<.5) al*=1.15;
    vec2 dome=vec2(0.); float sm_=0.;
    if(top>.5){ // 小さな石をしきつめた道。広場は、結晶をかこむ同心円にならべる
      vec2 o=vW.xz-vec2(0.,-34.); float rr=length(o),near_=smoothstep(.55,.12,length(fwidth(vW.xz))); vec2 g,e1,e2,sz; bool pl=rr<23.&&vW.y<.1;
      if(pl){ float k=floor(rr/.74),m=max(6.,floor(6.28318*(k+.5)*.74/1.02)); g=vec2((atan(o.y,o.x)/6.28318+h21(vec2(k,3.)))*m,rr/.74); e2=o/max(rr,.01); e1=vec2(-e2.y,e2.x); sz=vec2(6.28318*rr/m,.74); }
      else { vec2 q=p+vec2(tn(p*.5),tn(p*.5+9.))*.5; float k=floor(q.y/.64); g=vec2(q.x/.98+h21(vec2(k,1.))*7.,q.y/.64); e1=vec2(1.,0.); e2=vec2(0.,1.); sz=vec2(.98,.64); }
      vec2 id=floor(g),f=fract(g)-.5; float h=h21(id+.5); vec2 b=abs(f)*sz-(sz*.5-.15-.03*h); float d=length(max(b,0.))+min(max(b.x,b.y),0.)-.115; float in2=smoothstep(.02,-.035,d); float st=mix(.72,in2,near_);
      vec3 sc=mix(vec3(.070,.062,.135),vec3(.115,.088,.120),h)*(.62+.75*fract(h*7.3))*(.75+.5*tn(p*5.)); sc=mix(sc,vec3(.085,.075,.10),step(.93,h)*.6); float ms=smoothstep(.42,.72,cloud(p*.17+11.)); vec3 gap=mix(vec3(.012,.011,.03),vec3(.022,.055,.022),ms); al=mix(gap,sc*mix(vec3(1.),vec3(.72,1.08,.70),ms*.55),st)*1.15; al=mix(al,al*vec3(1.35,1.02,.98)+.006,step(.5,vK));
      dome=(e1*f.x+e2*f.y)*(.30+.25*h)*near_*in2; sm_=(1.-in2)*near_;
      vec2 pc=floor(p*2.6),pf=fract(p*2.6)-.5; float ph=h21(pc+31.); vec2 po=vec2(h21(pc+5.),h21(pc+8.))*.6-.3; float pet=smoothstep(.11,.06,length((pf-po)*vec2(1.,1.5)))*step(1.-.20*smoothstep(.45,.7,cloud(p*.12+4.)),ph)*near_; al=mix(al,mix(vec3(.62,.25,.42),vec3(.62,.22,.08),step(.86,h21(pc+17.))),pet); }
    float seam=top>.5?sm_:smoothstep(.34,.2,t.b); 
    #ifdef MIR
    gl_FragColor=vec4(fogged(al*1.1,vW),1.); return;
    #endif
    float bd=top>.5&&L<45.?bodies(vW):1.; float kd=1.; if(L<95.) kd=shade(vW+N*.05,.8);
    vec3 c=al*mix(.62,1.12,kd)*mix(.45,1.,bd);
    if(top>.5){ float wet=smoothstep(.36,.62,bigT*.7+mid*.42); wet=max(wet,smoothstep(23.,20.,length(vW.xz-vec2(0.,-34.)))*.6); float by=exp(-length(vW-uHero)*.24); wet=max(wet,by*.7); wet*=1.-seam*.6;
      float a=(tn(p*3.4)-.5)*.6+(tn(p*9.+7.)-.5)*.4,b=(tn(p*3.4+19.)-.5)*.6+(tn(p*9.+31.)-.5)*.4; vec3 n=normalize(vec3(a*.13+dome.x,1.,b*.13+dome.y)); float fr=mix(.02,1.,pow(clamp(1.-dot(n,v),1e-4,1.),4.)); vec3 env;
      if(uRefOn<.5||abs(vW.y)>.06) env=textureCube(uEnv,reflect(-v,n),1.5).rgb*.8; else { vec2 q=gl_FragCoord.xy/uRes; vec2 o=(vec2(a*.022,b*.09)+vec2(dome.x*.05,-dome.y*.11))*smoothstep(40.,3.,L); float far_=smoothstep(7.,46.,L),lod=mix(3.2,1.4,wet)+far_*2.; vec3 s=vec3(0.); for(int i=-1;i<2;i++) s+=textureLod(uRef,q+o+vec2(0.,float(i)*mix(.02,.012,wet)),lod).rgb; env=s/3.; }
      c+=env*mix(.05+fr*.3,.17+fr*.7,wet)*vec3(1.05,.94,.86)*mix(.55,1.,bd)*(1.+by*.3); c+=mix(uFogB,uG,.25)*by*by*.075*cloud(vW.xz*.16+vec2(uTime*.03,-uTime*.02)); }
    if(L<60.) c+=(al*2.4+.03)*waveLight(vW); c+=al*uKey*exp(-length(vW-uHero)*.3)*.6*mix(.5,1.,bd);
    // 広場のしるし。灯りの輪と、月の満ち欠け
    if(top>.5&&vW.y<.1){ vec2 q=vW.xz-vec2(0.,-34.); float r=length(q); if(r<23.){ float w=fwidth(r)+.03,g=smoothstep(w,0.,abs(r-21.6))+smoothstep(w,0.,abs(r-20.9))*.5+smoothstep(w,0.,abs(r-9.))*.7; float an=atan(q.y,q.x)/6.28318*48.; vec2 m=vec2((fract(an)-.5)*r*6.28318/48.,r-15.); g+=smoothstep(.2,.1,length(m))*.8; float pu=.5+.5*sin(r*.5-uTime*1.6); c+=mix(uG,uKey,.4)*g*(uArena*(.16+.3*pu)); } }
    // 導きの灯り。石の上を、行き先へ流れる
    if(uGuide.z>.01&&top>.5&&L<26.){ vec2 d=uGuide.xy-uHero.xz; float len=length(d); d/=max(len,.01); vec2 q=vW.xz-uHero.xz; float al_=dot(q,d),ac=dot(q,vec2(-d.y,d.x)); float k=al_*.95-uTime*1.2; vec2 f=vec2((fract(k)-.5)/.95,ac+sin(floor(k)*2.4)*.16); float dd=length(f); c+=(uG*exp(-dd*dd*9.)*.55+vec3(1.,.9,.7)*smoothstep(.13,.06,dd))*smoothstep(1.1,2.2,al_)*smoothstep(min(len+.5,9.),min(len,7.)-1.,al_)*uGuide.z*step(abs(vW.y-uHero.y+1.),1.3); }
    if(uWave.w>=0.){ float r=length(vW.xz-uWave.xy); float R=uWave.w*22.; c+=mix(uC,uG,uWave.w)*smoothstep(1.8,0.,abs(r-R))*(1.-uWave.w)*uWave.z; }
    // 足の影は、霧を重ねたあとに置く
    gl_FragColor=vec4(fogged(c,vW)*mix(.1,1.,touch_)*mix(.82,1.,bd),1.); }` })

/** 川の水面。夕空と灯りがゆれる */
export const water = () => raw({ transparent: true, depthWrite: false, vertexShader: `varying vec3 vW; varying vec2 vU; void main(){ vU=uv-.5; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `varying vec3 vW; varying vec2 vU; ${COMMON} void main(){ if(uMir>.5) discard; vec2 p=vW.xz; vec2 k=p*vec2(1.6,3.8); float a=tn(k+uTime*vec2(.5,.35))*.55+tn(k*2.3-uTime*vec2(.6,.4)+17.)*.45,b=tn(k*1.1+vec2(-uTime*.4,uTime*.5)+31.)*.55+tn(k*2.1+uTime*.4+7.)*.45; vec3 n=normalize(vec3((a-.5)*.2,1.,(b-.5)*.26)); vec3 v=normalize(cameraPosition-vW); float fr=pow(clamp(1.-dot(n,v),1e-4,1.),3.); vec3 e=textureCube(uEnv,reflect(-v,n)).rgb; float d=length(vU)*2.; float edge=d+.05*sin(atan(vU.y,vU.x)*9.)+.03*(a-.5); if(edge>1.) discard;
    vec3 c=vec3(.012,.03,.12)+e*(.26+fr*.75)+uKey*smoothstep(.72,.86,a*.5+b*.5)*.5; c+=vec3(.5,.62,.8)*smoothstep(.035,0.,1.-edge)*.4; gl_FragColor=vec4(fogged(c,vW),.9); }` })
