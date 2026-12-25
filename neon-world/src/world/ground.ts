import { DoubleSide, Vector4 } from 'three'
import { COMMON, raw } from './material'

/** 石畳。目地に光が走り、ぬれた所には街が映る。段や縁石にも同じ石を使う */
export const stone = (low = false) => raw({ side: DoubleSide, defines: low ? { MIR: 1 } : {}, uniforms: { uRef: { value: null }, uRefOn: { value: 0 }, uRes: { value: [1, 1] }, uArena: { value: 0 }, uWave: { value: [0, 0, 0, -1] }, uGuide: { value: new Vector4() } },
  vertexShader: `varying vec3 vW,vN,vL; varying float vK; attribute float aK; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vL=position; vN=normal; vK=aK; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `varying vec3 vW,vN,vL; varying float vK; uniform sampler2D uRef; uniform float uRefOn,uArena; uniform vec2 uRes; uniform vec4 uWave,uGuide; ${COMMON}
  // 大小の石を組む。返り値：xy=目地までの距離、z=石ごとの乱数
  vec3 slabs(vec2 p){ vec2 c=floor(p/vec2(2.4,1.6)); float r=h21(c); vec2 f=fract(p/vec2(2.4,1.6)); float k=r; vec2 sz=vec2(2.4,1.6); if(r>.62){ f.x*=2.; k=h21(c+floor(f.x)*7.3); f.x=fract(f.x); sz.x*=.5; } else if(r<.2){ f.y*=2.; k=h21(c+floor(f.y)*3.1); f.y=fract(f.y); sz.y*=.5; } vec2 e=min(f,1.-f)*sz; return vec3(e,k); }
  float mandala(vec2 p,float w){ float r=length(p),a=atan(p.y,p.x),g=0.; for(int i=0;i<6;i++){ float R=3.+float(i)*3.8; g+=smoothstep(w+.05,0.,abs(r-R)); } float a1=a+uTime*.05, a2=a-uTime*.035;
    float p1=6.8+1.9*abs(cos(a1*6.)); g+=smoothstep(w+.06,0.,abs(r-p1)); float p2=14.4+2.*abs(sin(a2*8.)); g+=smoothstep(w+.06,0.,abs(r-p2)); float p3=10.6+1.6*cos(a2*12.); g+=smoothstep(w+.05,0.,abs(r-p3));
    float sp=abs(sin(a1*12.))*r; g+=smoothstep(w*2.+.07,0.,sp)*step(3.,r)*step(r,6.8)+smoothstep(w*2.+.07,0.,abs(sin(a2*16.))*r*.5)*step(18.2,r)*step(r,22.);
    vec2 q=abs(p*rot(uTime*.05)); float sq=max(q.x,q.y),dq=(q.x+q.y)*.7071; g+=(smoothstep(w+.05,0.,abs(sq-1.9))+smoothstep(w+.05,0.,abs(dq-1.9)))*step(r,3.1); return min(g,1.5); }
  void main(){ if(uMir>.5&&vW.y<.05) discard; vec3 N=normalize(vN); vec3 v=normalize(cameraPosition-vW); if(dot(N,v)<0.) N=-N; float L=length(cameraPosition-vW);
    float top=smoothstep(.6,.9,N.y); vec2 p=top>.5?vW.xz:vec2(vW.x+vW.z,vW.y*1.3); bool path=abs(vW.x)<5.3&&vW.z>-9.&&vW.y<.1;
    
    #ifdef MIR
    float sy_=vW.z<-57.?fract(vW.y/.3):fract(vW.y/.32); vec3 q_=vec3(.13,.1,.19)*(mix(uLow,uHigh,N.y*.5+.5)+uKey*max(dot(N,uMoonD),0.)*.8); if(top<.5) q_+=mix(uC,uG,.7)*smoothstep(.84,.97,sy_)*.45*step(vW.y,4.6); gl_FragColor=vec4(fogged(q_,vW),1.); return;
    #endif
    vec2 g=path?vec2(p.x+1.2,p.y):p.yx*1.12; vec3 s=slabs(g); float w=fwidth(g.x)+fwidth(g.y); float ed=min(s.x,s.y); float joint=smoothstep(.035+w*.7,.01,ed); joint*=smoothstep(1.3,.2,w);
    float gr=tn(p*3.1+s.z*37.), big=cloud(p*.17); float chip=tn(p*9.);
    vec3 n=N; if(top>.5){ vec2 t=(vec2(h21(vec2(s.z,1.3)),h21(vec2(s.z,7.7)))-.5)*.05; float bev=smoothstep(.1,.02,ed)*.35*smoothstep(.5,.1,w); vec2 dir=s.x<s.y?vec2(fract(g.x/2.4)<.5?-1.:1.,0.):vec2(0.,fract(g.y/1.6)<.5?-1.:1.); n=normalize(vec3(t.x+dir.x*bev+(gr-.5)*.1,1.,t.y+dir.y*bev+(chip-.5)*.08)); }
    float wet=smoothstep(.4,.62,big+.12*(1.-s.z))*top; wet=max(wet,top*smoothstep(23.,20.,length(vW.xz-vec2(0.,-34.)))*.72);
    vec3 al=mix(vec3(.07,.055,.12),vec3(.2,.15,.27),s.z)*(.65+.55*gr); al*=mix(1.,.38,joint)*mix(1.,.5,wet); if(vK>.5) al*=vec3(1.25,.8,1.25);
    float kd=max(dot(n,uMoonD),0.); if(L<13.){ float j=h21(gl_FragCoord.xy*.37)*6.28; vec2 o=vec2(cos(j),sin(j))*.085; vec3 w0=vW+N*.05; kd*=(shade(w0+vec3(o.x,0.,o.y),.8)+shade(w0+vec3(-o.y,0.,o.x),.8)+shade(w0-vec3(o.x,0.,o.y),.8))/3.; } else if(L<95.) kd*=shade(vW+N*.05,.8); float bd=top>.5&&L<45.?bodies(vW):1.;
    vec3 c=al*(mix(uLow,uHigh,n.y*.5+.5)*1.*mix(.5,1.,bd)+uKey*kd*2.9*bd);
    vec3 h=normalize(v+uMoonD); c+=uKey*pow(max(dot(n,h),0.),mix(30.,180.,wet))*kd*mix(.12,.8,wet)*bd;
    float fr=mix(.05,1.,pow(1.-max(dot(n,v),0.),4.)); vec3 env; if(uRefOn<.5||abs(vW.y)>.06) env=textureCube(uEnv,reflect(-v,n)).rgb; else { vec2 uv=gl_FragCoord.xy/uRes; vec2 o=(n.xz-N.xz)*vec2(.075,.16)*smoothstep(60.,4.,L); float far_=smoothstep(7.,46.,L); float lod=mix(2.7,.5,wet)+far_*2.6; float bl=mix(.014,.005,wet)+far_*.012; vec3 m=(textureLod(uRef,uv+o+vec2(0.,bl),lod).rgb+textureLod(uRef,uv+o-vec2(0.,bl),lod).rgb)*.5; env=m*mix(1.25,.6,far_); }
    if(L<60.){ vec3 wl=waveLight(vW); c+=(al*2.4+.05*wet)*wl; }
    // 灯籠の足もとに落ちる、橙のあかりだまり
    if(vW.y<.1&&vW.z>-1.&&vW.z<56.&&abs(vW.x)<14.){ float lz=mod(vW.z-52.+3.5,7.)-3.5; vec2 q=vec2(abs(vW.x)-8.4,lz); float gap=smoothstep(3.,6.,abs(vW.z-10.)); c+=(al*3.+.035*wet)*uG*gap*(.92+.08*sin(uTime*3.+floor((vW.z-48.5)/7.)*2.))/(1.+dot(q,q)*.5); }
    c+=env*mix(.05+fr*.3,.26+fr*.75,wet)*mix(1.,.4,joint);
    // 目地の光：中央へ向かって流れる
    float run=pow(.5+.5*sin(length(vW.xz-vec2(0.,-34.))*.32+uTime*1.5),8.); if(top>.5){ vec3 jc=mix(uC,uB,smoothstep(.3,.7,tn(p*.12+uTime*.04))); c+=jc*joint*(path?.03+.6*run:.2*run); }
    if(top<.5&&N.z>.5&&vW.y>.02){ float sy=vW.z<-57.?fract(vW.y/.3):fract(vW.y/.32); if(vW.y<4.6&&abs(vW.x)<11.&&vW.z<-57.) c+=mix(uC,uG,.75)*smoothstep(.86,.97,sy)*.75; } if(N.x<-.5&&vW.x>35.&&vW.x<41.2&&vW.z>6.&&vW.z<18.) c+=uC*smoothstep(.84,.97,fract(vW.y/.32))*.6;
    if(top>.5&&vW.y<.1){ if(vW.z>-9.){ float ax=abs(vW.x); float lw=fwidth(vW.x)+.035; c+=uC*smoothstep(lw,0.,abs(ax-5.3))*.9+uB*smoothstep(lw,0.,abs(ax-5.55))*.55; }
      vec2 q=vW.xz-vec2(0.,-34.); float r=length(q); if(r<23.){ float z=mandala(q,fwidth(q.x)+fwidth(q.y)); float pu=.5+.5*sin(r*.7-uTime*2.4); c+=mix(mix(uC,uB,smoothstep(3.,20.,r)),uG,smoothstep(.75,1.,sin(r*.42+1.)))*z*(.16+uArena*(.35+.7*pu*pu)); } }
    if(uGuide.z>.01&&top>.5&&L<26.){ vec2 d=uGuide.xy-uHero.xz; float len=length(d); d/=max(len,.01); vec2 q=vW.xz-uHero.xz; float al=dot(q,d),ac=abs(dot(q,vec2(-d.y,d.x))); float ch=smoothstep(.62,.8,fract(al*.62+ac*.75-uTime*1.3)); c+=mix(uG,vec3(1.,.9,.7),.35)*ch*smoothstep(.42,.3,ac)*smoothstep(1.1,2.2,al)*smoothstep(min(len+.5,9.),min(len,7.)-1.,al)*uGuide.z*1.15*step(abs(vW.y-uHero.y+1.),1.3); }
    if(uWave.w>=0.){ float r=length(vW.xz-uWave.xy); float R=uWave.w*22.; c+=iris(r*.09-uWave.w*2.)*smoothstep(1.8,0.,abs(r-R))*(1.-uWave.w)*uWave.z; }
    gl_FragColor=vec4(fogged(c,vW),1.); }` })

/** 蓮池の水面 */
export const water = () => raw({ transparent: true, depthWrite: false, vertexShader: `varying vec3 vW; varying vec2 vU; void main(){ vU=uv-.5; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `varying vec3 vW; varying vec2 vU; ${COMMON} void main(){ if(uMir>.5) discard; vec2 p=vW.xz; float a=mix(tn(p*.9+uTime*.35),tn(p*1.3-uTime*.28+17.),.5),b=mix(tn(p*.9+vec2(-uTime*.3,uTime*.2)+31.),tn(p*1.2+uTime*.25+7.),.5); vec3 n=normalize(vec3((a-.5)*.3,1.,(b-.5)*.3)); vec3 v=normalize(cameraPosition-vW); float fr=pow(1.-max(dot(n,v),0.),3.); vec3 e=textureCube(uEnv,reflect(-v,n)).rgb; float d=length(vU)*2.; float edge=d+.05*sin(atan(vU.y,vU.x)*9.)+.03*(a-.5); if(edge>1.) discard;
    vec3 c=vec3(.01,.02,.08)+e*(.35+fr)+uC*pow(max(0.,1.-abs(a-b)*9.),4.)*.22; float rp=abs(fract(length(p-vec2(-34.,12.))*.35-uTime*.12)-.5); c+=uB*smoothstep(.03,0.,rp)*.25*(1.-d); c+=uC*smoothstep(.05,0.,1.-edge)*.9; gl_FragColor=vec4(fogged(c,vW),.86); }` })
