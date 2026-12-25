/* engine.js — 光、霧、ぬれた地面の映り込み、筆のタッチ。画面の「絵」をつくる */
{
  const C = (h) => new THREE.Vector3(...V.hex(h)), W = (x, y, z) => new THREE.Vector3(x, y, z).normalize();
  // 時間ごとの色。ここを変えると街の気持ちが変わる
  V.PAL = {
    day: { top: C(0x3f97dc), mid: C(0x86d6ec), low: C(0xd8f2ee), glow: C(0xfff0d8), hi: C(0xd0e8ff), lo: C(0xe6cdf0), sun: C(0xffe9bd).multiplyScalar(.62), sunDir: W(.55, .75, .3), neon: .42, fog: .0062, wet: .1, star: 0, moon: .35, cloud: .8, sh: 1 },
    dusk: { top: C(0x2b4f9c), mid: C(0x8a86cc), low: C(0xf58f94), glow: C(0xffc27a), hi: C(0x9a94d8), lo: C(0xd87f9e), sun: C(0xff9a58).multiplyScalar(.72), sunDir: W(-.82, .36, .25), neon: .9, fog: .0085, wet: .38, star: .25, moon: .75, cloud: 1, sh: 2 },
    night: { top: C(0x0a1546), mid: C(0x1a78a0), low: C(0x6a62c4), glow: C(0xff9cc0), hi: C(0x3f74b8), lo: C(0x7c4cac), sun: C(0x66d2e8).multiplyScalar(.42), sunDir: W(-.3, .5, -.75), neon: 1.15, fog: .0078, wet: .62, star: 1, moon: 1, cloud: .35, sh: 0 },
    rain: { top: C(0x15346a), mid: C(0x3c9cae), low: C(0x8fb0d4), glow: C(0xffb9a4), hi: C(0x568fbc), lo: C(0x8a62b2), sun: C(0x9fe4e6).multiplyScalar(.4), sunDir: W(-.5, .45, -.6), neon: 1.05, fog: .013, wet: 1, star: .15, moon: .8, cloud: 1.2, sh: 0 },
  };
  V.TIME = { day: '昼', dusk: '夕方', night: '夜', rain: '雨上がり' };
  const u = (v) => ({ value: v });
  const U = V.U = {
    uTime: u(0), uTop: u(C(0)), uMid: u(C(0)), uLow: u(C(0)), uGlow: u(C(0)), uHi: u(C(0)), uLo: u(C(0)), uSun: u(C(0)), uSunDir: u(W(0, 1, 0)),
    uNeon: u(1), uFog: u(.01), uWet: u(1), uStar: u(1), uMoon: u(1), uCloud: u(1), uMoonDir: u(W(0, .3, -1)), uMoonR: u(.085), uShD: u(0), uShE: u(0),
    uSpirit: u(0), uTone: u(C(0xb05cff)), uMirror: u(0), uClip: u(-999), uLight: u(null), uShade: u(null), uBrush: u(null), uArr: u(null), uAtlas: u(null), uPave: u(null),
    uRef: u(null), uRefM: u(new THREE.Matrix4()), uRefOn: u(0), uRefY: u(0), uActSh: u(null), uActM: u(new THREE.Matrix4()), uActOn: u(0),
  };

  const LIB = V.LIB = `
  uniform float uTime,uNeon,uFog,uWet,uStar,uMoon,uCloud,uMoonR,uSpirit,uMirror,uClip;
  uniform vec3 uTop,uMid,uLow,uGlow,uHi,uLo,uSun,uSunDir,uMoonDir,uTone; uniform sampler2D uLight,uBrush;
  vec3 skyBase(vec3 d){ float h=max(d.y,0.);
    vec3 c=mix(uLow,uMid,smoothstep(.03,.3,h)); c=mix(c,uTop,smoothstep(.22,.85,h));
    return mix(c,uGlow,exp(-h*8.5)*(.66+.3*max(0.,-d.z))); }
  vec3 spirit(vec3 c){ if(uSpirit<.01||uMirror>.5) return c; float l=dot(c,vec3(.35,.45,.2));
    vec3 k=mix(vec3(.05,.03,.13),uTone*.62,smoothstep(.05,.75,l)); k=mix(k,vec3(.86,.95,.98),smoothstep(.72,1.4,l)); return mix(c,k,uSpirit*.86); }
  vec3 fogged(vec3 c,vec3 w,vec3 cam){ vec3 d=w-cam; float L=length(d); d/=L; float f=1.-exp(-pow(L*uFog*(1.+1.1*exp(-max(w.y,0.)*.06)),1.25));
    d.y=max(d.y,.0)*.8+.012; return mix(c,skyBase(normalize(d)),min(f,.95)); }
  vec2 luv(vec2 p){ return (p-vec2(-100.,-110.))/200.; }
  vec3 pool(vec2 p){ return texture2D(uLight,luv(p)).rgb*uNeon; }`;

  const worldV = `attribute vec3 color; attribute vec2 aData; varying vec3 vC,vN,vW; varying vec2 vU; varying vec2 vD;
  void main(){ vC=color; vU=uv; vD=aData; vN=mat3(modelMatrix)*normal; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
  const worldF = LIB + `uniform sampler2DArray uArr; uniform sampler2D uAtlas; varying vec3 vC,vN,vW; varying vec2 vU,vD;
  void main(){ if(vW.y<uClip) discard;
    vec4 a=texture(uArr,vec3(vU,max(0.,floor(vD.x+.5)))), b=texture2D(uAtlas,vU); vec4 t=vD.x<-.5?b:a;
    vec3 n=normalize(vN); vec2 s=abs(n.y)>.6?vW.xz:vec2(vW.x+vW.z,vW.y);
    vec4 br=texture2D(uBrush,s*.045); float st=br.r*.6+texture2D(uBrush,s*vec2(.21,.13)).g*.4-.5;
    vec3 base=t.rgb*(vD.x<-.5?vec3(1.):vC); base*=1.+st*.42; base=mix(base,base*vec3(1.12,.92,1.1),br.b*.6);
    float hg=smoothstep(-2.,34.,vW.y+st*9.);
    vec3 L=mix(uLo,uHi,hg)*(.62+.2*n.y+.16*dot(n,vec3(-.4,.2,.6)));
    float sd=dot(n,uSunDir)+st*.35; L+=uSun*smoothstep(.0,.42,sd)*(.45+.55*smoothstep(3.,22.,vW.y));
    L+=pool(vW.xz+n.xz*1.2)*exp(-max(vW.y-.5,0.)*.2)*.95;
    vec3 c=base*L; c*=mix(.72,1.,smoothstep(0.,1.6,vW.y+4.*step(5.9,vW.y)));
    float fl=step(.985,fract(vC.g*91.7+floor(vU.x*3.)*.37))*step(.5,fract(uTime*7.))*.4;
    float dim=1.-uSpirit*(1.-uMirror)*.72;
    vec3 e1=t.rgb*(.42+uNeon*.74)*(1.-fl), e2=vC*(.5+uNeon*.6)*(.6+.4*vD.y); float k2=clamp(vD.y,0.,1.)*step(-.5,vD.x);
    float fr=vD.y>.8?.82+.3*max(dot(n,normalize(cameraPosition-vW)),0.):1.;
    c=mix(c,e1*dim,t.a*.92); c=mix(c,e2*fr*mix(dim,1.,.25),k2);
    vec3 far=(e1*t.a+e2*k2)*exp(-distance(vW,cameraPosition)*.0026)*.85*uNeon*dim;
    vec3 g=fogged(c,vW,cameraPosition); c=max(g,mix(g,far,smoothstep(20.,90.,distance(vW,cameraPosition))*max(t.a,k2)*.8)); gl_FragColor=vec4(spirit(c),1.); }`;

  const groundV = `varying vec3 vW; varying vec4 vR,vA; uniform mat4 uRefM,uActM; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vR=uRefM*w; vA=uActM*w; gl_Position=projectionMatrix*viewMatrix*w; }`;
  const groundF = LIB + `uniform sampler2D uPave,uShade,uRef,uActSh; uniform float uRefOn,uRefY,uShD,uShE,uActOn; varying vec3 vW; varying vec4 vR,vA;
  void main(){ vec2 p=vW.xz; vec4 t=texture2D(uPave,p.yx/5.4); vec4 br=texture2D(uBrush,p*.021), b2=texture2D(uBrush,p*.11);
    vec3 v=cameraPosition-vW; float L=length(v); v/=L; float st=br.r-.5;
    vec3 base=t.rgb*vec3(.86,.78,1.)*(1.+st*.5+(b2.g-.5)*.3); base=mix(base,base*vec3(1.2,.85,1.05),br.b*.7);
    vec3 sh=texture2D(uShade,luv(p)).rgb; float s=1.-max(sh.r*uShD,sh.g*uShE); 
    vec3 lt=mix(uLo,uHi,.35)*.62; lt+=uSun*s*.95*max(uShD,uShE)+uSun*.3*(1.-max(uShD,uShE)); lt*=1.-sh.b*.4;
    vec3 po=pool(p); lt+=po*1.15;
    if(uActOn>.5){ vec2 q=vA.xy/vA.w; if(q.x>.0&&q.x<1.&&q.y>.0&&q.y<1.){ float k=0.; for(int i=0;i<5;i++){ float f=float(i)*1.256; k+=texture2D(uActSh,q+vec2(cos(f),sin(f))*.0035).r; } lt*=mix(vec3(1.),vec3(.42,.34,.62),k*.2*.8); } }
    vec3 c=base*lt;
    float pud=smoothstep(.62-.2*uWet,.7-.18*uWet,br.a*.75+br.r*.25)*smoothstep(.2,.8,uWet);
    float f=.24+.76*pow(1.-max(v.y,0.),3.); float wet=uWet*mix(.55*t.a+.1,1.,pud)*f;
    vec3 rd=vec3(-v.x,v.y,-v.z); vec3 r=mix(skyBase(rd),po*1.1+skyBase(rd)*.35,.55);
    if(uRefOn>.5&&abs(vW.y-uRefY)<.2){ vec2 q=vR.xy/vR.w; float am=mix(.02+.01*t.a,.0045,pud); q.x+=(t.r-.55)*am+(b2.r-.5)*am*1.6; vec3 a=vec3(0.); float w=0.;
      for(int i=0;i<6;i++){ float k=(float(i)-2.2)*mix(.021,.005,pud)+(b2.b-.5)*.02*(1.-pud); float g=1.-abs(float(i)-2.2)*.18; a+=min(texture2D(uRef,clamp(q+vec2(0.,k),.002,.998)).rgb,vec3(2.))*g; w+=g; } r=a/w; }
    float nr=mix(1.,.62,smoothstep(8.,40.,L)); c=mix(c,r*mix(vec3(1.02,.86,1.06),vec3(1.05),pud),clamp(wet*1.05*nr,0.,.88));
    c+=t.a*smoothstep(.5,1.,1.-abs(v.y*3.-.4))*po*.12;
    c=fogged(c,vW,cameraPosition);
    gl_FragColor=vec4(uSpirit>.01?mix(spirit(c),c+uTone*.03,.45):c,1.); }`;

  const skyV = `varying vec3 vP; void main(){ vP=position; vec4 q=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=q.xyww; }`;
  const skyF = LIB + `varying vec3 vP;
  float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  void main(){ vec3 d=normalize(vP); vec3 c=skyBase(d); vec2 cu=d.xz/(max(d.y,0.)+.16);
    c*=1.+(texture2D(uBrush,cu*.13).r-.5)*.2;
    vec2 g=vec2(atan(d.x,-d.z)*46.,d.y*52.); vec2 id=floor(g); float r=h21(id); vec2 o=fract(g)-.5-vec2(h21(id+3.)-.5,h21(id+7.)-.5)*.7;
    float tw=.6+.4*sin(uTime*(1.+r*3.)+r*40.); c+=vec3(.85,.97,1.)*step(.8,r)*smoothstep(.1*(r-.72)*3.6+.02,.0,length(o))*uStar*tw*smoothstep(.02,.3,d.y);
    vec3 m=normalize(uMoonDir),x=normalize(cross(vec3(0.,1.,0.),m)),y=cross(m,x); vec2 q=vec2(dot(d,x),dot(d,y))/uMoonR; float l=length(q), f=step(0.,dot(d,m));
    vec3 mc=mix(vec3(.62,.96,.93),vec3(.98,1.,.94),texture2D(uBrush,q*.16+.3).r*1.1); mc*=.82+.3*smoothstep(.35,.7,texture2D(uBrush,q*.31+.6).b); mc*=.78+.3*smoothstep(1.2,-.6,q.x*.6-q.y*.6);
    float disk=smoothstep(1.,.975,l)*f; float ecl=uSpirit*(1.-uMirror);
    mc=mix(mc,mix(vec3(.05,.03,.12),uTone*1.7,smoothstep(.8,1.,l)),ecl);
    c+=mix(vec3(.35,.8,.85),uTone,ecl)*exp(-max(l-1.,0.)*1.5)*.34*uMoon*f*(1.-disk);
    float cl=texture2D(uBrush,cu*vec2(.09,.17)+vec2(uTime*.0009,0.)).r*.65+texture2D(uBrush,cu*vec2(.27,.42)+uTime*.0013).g*.35;
    float k=smoothstep(.56,.68,cl)*uCloud*smoothstep(.03,.16,d.y)*smoothstep(.95,.3,d.y);
    vec3 cc=mix(mix(uLow,uGlow,.35),uMid*1.05,smoothstep(.56,.8,cl)); c=mix(c,mc*mix(1.,1.22,uMoon),disk*mix(uMoon,1.,ecl)); c=mix(c,cc,clamp(k,0.,1.)*.72);
    c=spirit(c)+uTone*uSpirit*(1.-uMirror)*.16*smoothstep(.45,.75,texture2D(uBrush,cu*.06+vec2(uTime*.01,uTime*.006)).r);
    gl_FragColor=vec4(c,1.); }`;

  V.mat = (vs, fs, o = {}) => { const { uniforms = {}, ...r } = o; return new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: { ...U, ...uniforms }, ...r }); };
  V.makeMats = () => { V.worldMat = V.mat(worldV, worldF, { side: THREE.DoubleSide }); V.groundMat = V.mat(groundV, groundF); V.skyMat = V.mat(skyV, skyF, { side: THREE.BackSide, depthWrite: false }); };

  /* ---- 仕上げ：にじみ、線、筆のタッチ ---- */
  const fsV = `varying vec2 vU; void main(){ vU=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const pass = (f, uni) => { const m = new THREE.ShaderMaterial({ vertexShader: fsV, fragmentShader: `varying vec2 vU;` + f, uniforms: uni, depthTest: false, depthWrite: false }); const q = new THREE.Mesh(tri, m); q.frustumCulled = false; const s = new THREE.Scene(); s.add(q); return { m, s, u: uni }; };
  const cam0 = new THREE.Camera();
  const P = {
    down: pass(`uniform sampler2D t; uniform vec2 px; uniform float th; void main(){ vec3 c=texture2D(t,vU).rgb*4.; c+=texture2D(t,vU+px).rgb+texture2D(t,vU-px).rgb+texture2D(t,vU+vec2(px.x,-px.y)).rgb+texture2D(t,vU+vec2(-px.x,px.y)).rgb; c/=8.; if(th>0.){ float l=max(c.r,max(c.g,c.b)); c=min(c,vec3(2.5))*smoothstep(th,th+.55,l); } gl_FragColor=vec4(c,1.); }`, { t: u(null), px: u(new THREE.Vector2()), th: u(0) }),
    up: pass(`uniform sampler2D t,b; uniform vec2 px; uniform float k; void main(){ vec3 c=vec3(0.); c+=texture2D(t,vU+vec2(px.x,px.y)).rgb*2.; c+=texture2D(t,vU+vec2(-px.x,px.y)).rgb*2.; c+=texture2D(t,vU+vec2(px.x,-px.y)).rgb*2.; c+=texture2D(t,vU-px).rgb*2.; c+=texture2D(t,vU+vec2(px.x*2.,0.)).rgb+texture2D(t,vU-vec2(px.x*2.,0.)).rgb+texture2D(t,vU+vec2(0.,px.y*2.)).rgb+texture2D(t,vU-vec2(0.,px.y*2.)).rgb; gl_FragColor=vec4(c/12.*k+texture2D(b,vU).rgb,1.); }`, { t: u(null), b: u(null), px: u(new THREE.Vector2()), k: u(1) }),
    fin: pass(`uniform sampler2D t,b,d,n; uniform vec2 px; uniform float time,ink,paint,sat,spirit,fade,asp,sepia,near,far;
      float lin(vec2 q){ float z=texture2D(d,q).r; return near*far/(far-z*(far-near)); }
      void main(){ vec2 g=vU*vec2(asp,1.); vec4 br=texture2D(n,g*1.7); vec2 q=vU+(br.rb-.5)*.0032*paint; if(spirit>.01) q+=vec2(sin(vU.y*14.+time*1.1),cos(vU.x*11.+time*.9))*.0026*spirit;
        vec3 c; if(paint>.5){ float R=1.35; vec3 m[4]; float best=9.; c=vec3(0.);
          for(int k=0;k<4;k++){ vec2 s=vec2(k==0||k==2?1.:-1.,k<2?1.:-1.); vec3 a=vec3(0.),a2=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(i==1||i==3?2.:.4,i>1?2.:.4)*s*R; vec3 e=min(texture2D(t,q+o*px).rgb,vec3(3.)); a+=e; a2+=e*e; } a*=.25; vec3 vv=abs(a2*.25-a*a); float w=vv.r+vv.g+vv.b; if(w<best){ best=w; c=a; } } c=mix(c,texture2D(t,q).rgb,.3); }
        else c=texture2D(t,q).rgb;
        if(ink>.5){ float z=lin(q); vec2 o=px*1.3; float e=abs(lin(q+vec2(o.x,0.))+lin(q-vec2(o.x,0.))-2.*z)+abs(lin(q+vec2(0.,o.y))+lin(q-vec2(0.,o.y))-2.*z); e=smoothstep(.03,.16,e/z)*smoothstep(70.,12.,z); c=mix(c,c*vec3(.34,.26,.52),e*.75); }
        c+=texture2D(b,vU).rgb*.52;
        float pk=max(c.r,max(c.g,c.b)); float ck=pk<.7?pk:.7+(1.-exp(-(pk-.7)*2.4))*.36; c=c*(ck/max(pk,.001)); c=mix(c,vec3(ck),smoothstep(1.1,3.2,pk)*.55); float l=dot(c,vec3(.3,.55,.15)); c=mix(vec3(l),c,sat); c=mix(c,c*c*(3.-2.*c),.42);
        vec2 v=vU-.5; c*=1.-dot(v,v)*.62; c+=(br.g-.5)*.035;
        if(sepia>0.){ l=dot(c,vec3(.35,.5,.15)); c=mix(c,mix(vec3(.24,.14,.16),vec3(1.,.9,.74),smoothstep(.0,.85,l)),sepia); }
        gl_FragColor=vec4(c*fade,1.); }`, { t: u(null), b: u(null), d: u(null), n: u(null), px: u(new THREE.Vector2()), time: U.uTime, ink: u(1), paint: u(1), sat: u(1.14), spirit: U.uSpirit, fade: u(1), asp: u(1), sepia: u(0), near: u(.1), far: u(900) }),
  };
  V.fin = P.fin.u;

  // 端末に合わせた4段階。重いと自動で下がる
  V.TIER = [
    { name: 'きれい', px: 1.5e6, dpr: 2, ref: .5, refN: 1, ink: 1, paint: 1, msaa: 4, people: 14, dust: 260, shadow: 1, bloom: 4 },
    { name: 'ふつう', px: 9e5, dpr: 1.7, ref: .36, refN: 2, ink: 1, paint: 1, msaa: 2, people: 9, dust: 150, shadow: 1, bloom: 4 },
    { name: 'かるい', px: 5.5e5, dpr: 1.3, ref: .28, refN: 3, ink: 0, paint: 0, msaa: 2, people: 5, dust: 70, shadow: 0, bloom: 3 },
    { name: '最小', px: 3.4e5, dpr: 1, ref: 0, refN: 1, ink: 0, paint: 0, msaa: 0, people: 2, dust: 24, shadow: 0, bloom: 3 },
  ];

  V.Engine = class {
    constructor(canvas) {
      const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false });
      r.autoClear = true; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.info.autoReset = false; r.setClearColor(0x101030, 1);
      this.type = r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float') ? THREE.HalfFloatType : THREE.UnsignedByteType;
      this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(60, 1, .1, 900); this.mcam = new THREE.PerspectiveCamera(60, 1, .1, 900);
      this.scam = new THREE.OrthographicCamera(-7, 7, 7, -7, .1, 60); this.frame = 0; this.tier = 1; this.noMirror = [];
      this.act = this.rt(320, 320, { type: THREE.UnsignedByteType }); this.shMat = new THREE.MeshBasicMaterial({ color: 0xffffff }); this.casters = new THREE.Scene();
      U.uActSh.value = this.act.texture;
      canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); V.onLost && V.onLost(); });
    }
    rt(w, h, o = {}) { return new THREE.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), { type: this.type, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true, ...o }); }
    size(w, h, tier = this.tier) {
      this.tier = tier; const T = V.TIER[tier], d = Math.min(T.dpr, window.devicePixelRatio || 1, Math.sqrt(T.px / (w * h)) );
      this.w = w; this.h = h; this.r.setPixelRatio(d); this.r.setSize(w, h, false);
      [...(this.set || []), ...(this.set?.up || [])].forEach((x) => { x.depthTexture?.dispose(); x.dispose(); }); this.ref?.dispose();
      this.set = this.targets(w * d, h * d, T); this.ref = T.ref ? this.rt(w * d * T.ref, h * d * T.ref) : null;
      U.uRef.value = this.ref?.texture || null; U.uRefOn.value = 0;
    }
    targets(w, h, T) {
      const m = this.rt(w, h, { samples: T.msaa }); if (T.ink) m.depthTexture = new THREE.DepthTexture(w | 0, h | 0, THREE.UnsignedIntType);
      const s = [m]; for (let i = 1; i <= T.bloom; i++) s.push(this.rt(w / 2 ** i, h / 2 ** i, { depthBuffer: false })); return s;
    }
    blit(p, to) { this.r.setRenderTarget(to); this.r.render(p.s, cam0); }
    fov(asp) { return asp < .8 ? 64 : asp < 1.2 ? 56 : 48; }
    shadow(at) {
      const T = V.TIER[this.tier]; U.uActOn.value = T.shadow; if (!T.shadow) return;
      const s = this.scam, d = U.uSunDir.value; s.position.copy(at).addScaledVector(d, 25); s.up.set(0, 1, 0); s.lookAt(at); s.updateMatrixWorld();
      const o = this.scene.overrideMaterial; this.r.setClearColor(0, 1); this.r.setRenderTarget(this.act);
      this.scene.children.forEach((c) => { c.userData.v0 = c.visible; if (!c.userData.cast || c.userData.d > 9) c.visible = false; });
      this.scene.traverse((c) => { if (c.userData.noShadow) { c.userData.v1 = c.visible; c.visible = false; } });
      this.scene.overrideMaterial = this.shMat; this.r.render(this.scene, s); this.scene.overrideMaterial = o; this.r.setClearColor(0x101030, 1);
      this.scene.traverse((c) => { if (c.userData.noShadow) c.visible = c.userData.v1; }); this.scene.children.forEach((c) => { c.visible = c.userData.v0; });
      U.uActM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(s.projectionMatrix).multiply(s.matrixWorldInverse);
    }
    mirror(cam, ref, y) {
      const m = this.mcam; m.fov = cam.fov; m.aspect = cam.aspect; m.updateProjectionMatrix();
      const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
      m.position.set(cam.position.x, 2 * y - cam.position.y, cam.position.z); m.up.set(up.x, -up.y, up.z);
      m.lookAt(m.position.x + dir.x, m.position.y - dir.y, m.position.z + dir.z); m.updateMatrixWorld();
      U.uRefM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
      U.uMirror.value = 1; U.uClip.value = y - .02; U.uRef.value = null; this.noMirror.forEach((o) => { o.userData.mv = o.visible; o.visible = false; });
      const far = this.scene.children.filter((o) => o.visible && o.userData.d > 20); far.forEach((o) => { o.visible = false; }); this.r.setRenderTarget(ref); this.r.render(this.scene, m); far.forEach((o) => { o.visible = true; });
      this.noMirror.forEach((o) => { o.visible = o.userData.mv; }); U.uRef.value = ref.texture; U.uMirror.value = 0; U.uClip.value = -999; U.uRefOn.value = 1; U.uRefY.value = y;
    }
    post(set, T, out) {
      const [m, ...b] = set, D = P.down.u, X = P.up.u, F = P.fin.u; let src = m;
      b.forEach((t, i) => { D.t.value = src.texture; D.px.value.set(1 / src.width, 1 / src.height); D.th.value = i === 0 ? .8 : 0; this.blit(P.down, t); src = t; });
      // 小さい絵から順に戻して、やわらかいにじみにする
      const n = b.length; if (!set.up) set.up = b.slice(0, n - 1).map((t) => this.rt(t.width, t.height, { depthBuffer: false }));
      let low = b[n - 1]; for (let i = n - 2; i >= 0; i--) { X.t.value = low.texture; X.b.value = b[i].texture; X.k.value = .85; X.px.value.set(.5 / low.width, .5 / low.height); this.blit(P.up, set.up[i]); low = set.up[i]; }
      F.t.value = m.texture; F.b.value = low.texture; F.d.value = m.depthTexture || null; F.n.value = U.uBrush.value; F.px.value.set(1 / m.width, 1 / m.height); F.asp.value = m.width / m.height; F.ink.value = T.ink; F.paint.value = T.paint;
      this.blit(P.fin, out);
    }
    draw(at, plane) {
      const T = V.TIER[this.tier]; this.r.info.reset(); this.cam.aspect = this.w / this.h; this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld();
      if (this.ref && U.uWet.value > .05 && (this.frame % T.refN === 0 || U.uRefY.value !== plane || !U.uRefOn.value)) this.mirror(this.cam, this.ref, plane);
      if (this.frame++ % 2 === 0) this.shadow(at);
      this.r.setRenderTarget(this.set[0]); this.r.render(this.scene, this.cam); this.post(this.set, T, null);
    }
    // 絵札や写真用に、好きな場所から一枚描く
    snap(pos, look, w, h, o = {}) {
      const T = { ...V.TIER[Math.min(1, this.tier)], bloom: 4, msaa: 0 }, c = new THREE.PerspectiveCamera(o.fov || 50, w / h, .1, 900); c.position.set(...pos); c.lookAt(...look); c.updateMatrixWorld();
      const set = this.targets(w, h, T), ref = this.rt(w / 2, h / 2), out = this.rt(w, h, { type: THREE.UnsignedByteType, depthBuffer: false }), was = U.uRefOn.value, ry = U.uRefY.value;
      this.mirror(c, ref, o.plane || 0); this.r.setRenderTarget(set[0]); this.r.render(this.scene, c); const f = V.fin.fade.value; V.fin.fade.value = 1; V.fin.sepia.value = o.sepia || 0; this.post(set, T, out); V.fin.sepia.value = 0; V.fin.fade.value = f;
      const buf = new Uint8Array(w * h * 4); this.r.readRenderTargetPixels(out, 0, 0, w, h, buf); this.r.setRenderTarget(null);
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'), im = g.createImageData(w, h);
      for (let y = 0; y < h; y++) im.data.set(buf.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; g.putImageData(im, 0, 0);
      [...set, ...(set.up || []), ref, out].forEach((x) => { x.depthTexture?.dispose(); x.dispose(); }); U.uRef.value = this.ref?.texture || null; U.uRefOn.value = this.ref ? was : 0; U.uRefY.value = ry; return cv;
    }
  };

  // 時間の移りかわり
  const cur = {}; const keys = ['top', 'mid', 'low', 'glow', 'hi', 'lo', 'sun', 'sunDir', 'neon', 'fog', 'wet', 'star', 'moon', 'cloud'], un = { top: 'uTop', mid: 'uMid', low: 'uLow', glow: 'uGlow', hi: 'uHi', lo: 'uLo', sun: 'uSun', sunDir: 'uSunDir', neon: 'uNeon', fog: 'uFog', wet: 'uWet', star: 'uStar', moon: 'uMoon', cloud: 'uCloud' };
  V.setTime = (k, now) => { V.time = k; const p = V.PAL[k]; for (const q of keys) { const v = p[q]; cur[q] = v; if (now) v.isVector3 ? U[un[q]].value.copy(v) : U[un[q]].value = v; } if (now) { U.uShD.value = p.sh === 1 ? 1 : 0; U.uShE.value = p.sh === 2 ? 1 : 0; } };
  V.stepTime = (dt) => { const t = 1 - Math.exp(-dt * 1.3); for (const q of keys) { const v = cur[q], x = U[un[q]]; v.isVector3 ? x.value.lerp(v, t) : x.value += (v - x.value) * t; } U.uSunDir.value.normalize(); const s = V.PAL[V.time].sh; U.uShD.value += ((s === 1) - U.uShD.value) * t; U.uShE.value += ((s === 2) - U.uShE.value) * t; };
}
