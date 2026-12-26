/** 絵を重ねるための、小さな描画係。WebGL2 だけで動く */
export type Tex = { t: WebGLTexture; w: number; h: number }
export type RGB = readonly [number, number, number]
const VS = `#version 300 es
layout(location=0) in vec2 p; layout(location=1) in vec2 q; layout(location=2) in vec4 c; uniform vec4 V; uniform vec2 D; out vec2 u; out vec4 k; out vec2 w;
void main(){ u=q; k=c; w=p; vec2 n=(p-V.xy)*V.zw; gl_Position=vec4(n,D.x+D.y*n.y,1.); }`
const HEAD = `#version 300 es
precision highp float; in vec2 u; in vec4 k; in vec2 w; out vec4 o; uniform float T;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
`
const FS = {
  /** 一枚絵 */
  pic: `uniform sampler2D A; uniform vec4 M; void main(){ vec4 t=texture(A,u); o=vec4(mix(t.rgb*k.rgb,M.rgb,M.a),t.a*k.a); o.rgb*=o.a; }`,
  /** 街の絵。店ごとの明かりと、濡れた石のゆらぎ */
  town: `uniform sampler2D A,B; uniform vec3 Z[4]; uniform vec4 M; uniform float R; void main(){ float d=max(0.,-w.y); vec2 q=u; float a=smoothstep(0.,420.,d); q.x+=(sin(w.y*.11+T*1.5+sin(w.x*.013)*2.)+.6*sin(w.y*.23-T*2.1))*R*.00042*(.3+a*1.9)*step(1.,d);
    vec4 t=texture(A,q); float l=1.; for(int i=0;i<4;i++){ float e=smoothstep(Z[i].x-90.,Z[i].x+60.,w.x)*smoothstep(Z[i].y+90.,Z[i].y-60.,w.x); l=min(l,mix(1.,Z[i].z,e)); }
    float f=1.-.045*step(.93,n2(vec2(floor(w.x/330.)*7.3,T*5.)));
    vec3 b=texture(B,q).rgb; vec3 c=mix(b,t.rgb,l*f); c+=c*c*.10*sin(w.x*.02+T*.7)*step(1.,d);
    o=vec4(mix(c,M.rgb,M.a*(1.-.5*a)),t.a)*k.a; o.rgb*=t.a; }`,
  /** 切り抜き人形。B は揺れの地図（赤＝髪、緑＝すそ） */
  doll: `uniform sampler2D A,B; uniform vec4 G; uniform vec4 L; uniform vec3 E; uniform vec4 N; void main(){ vec2 f=texture(B,u).rg*k.a; float s=sin(T*2.1-u.y*9.)+.5*sin(T*3.3+u.x*13.);
    vec2 q=u; q.x-=f.r*(G.x*.060+s*G.y*.016); q.y-=f.r*(G.x*-.030+cos(T*1.7+u.x*11.)*G.y*.012); q.x-=f.g*(G.z*.045*sin(u.y*5.+G.w)+G.x*-.010); if(N.w>0.) q.x+=sin(w.y*.13+T*2.2)*.0022*N.w;
    vec4 t=texture(A,q); vec3 c=t.rgb*k.rgb; float r=clamp(t.a-texture(A,q+vec2(L.w,.0025)).a,0.,1.); c=c*E+L.rgb*r*.55*t.a; float z=N.w>0.?clamp(1.-(N.x-w.y)/N.y,0.,1.)*N.z:1.; o=vec4(c,1.)*t.a*z; }`,
  /** 色だけの帯と粒 */
  flat: `void main(){ float e=min(u.y,1.-u.y)/max(fwidth(u.y),1e-4); o=vec4(k.rgb,1.)*k.a*clamp(e+.15,0.,1.); }`,
  /** 丸い光。k.a が正なら足し算の光、負なら霧 */
  glow: `void main(){ vec2 d=u*2.-1.; float r=dot(d,d); float g=max(0.,1.-r); g=g*g; if(k.a>=0.) o=vec4(k.rgb*g*k.a,0.); else { g*=.75+.5*n2(w*.006+T*.12); float a=min(1.,g*-k.a); o=vec4(k.rgb*a,a); } }`,
  /** 花びら。u で形をつくる */
  leaf: `void main(){ vec2 d=u*2.-1.; float r=length(vec2(d.x,d.y*(1.5+d.x*.55))); float a=smoothstep(1.,.82,r); o=vec4(k.rgb*(.8+.3*d.x),1.)*a*k.a; }`,
  down: `uniform sampler2D A; uniform vec2 S; void main(){ vec3 c=vec3(0); for(int i=0;i<4;i++){ vec2 d=vec2(i&1,i>>1)*2.-1.; c+=texture(A,u+d*S).rgb; } c*=.25; float m=max(c.r,max(c.g,c.b)); o=vec4(c*smoothstep(.62,1.05,m),1.); }`,
  blur: `uniform sampler2D A; uniform vec2 S; void main(){ vec3 c=texture(A,u).rgb*.2; for(int i=1;i<5;i++){ float g=.2*exp(-float(i*i)*.09); c+=(texture(A,u+S*float(i)*1.6).rgb+texture(A,u-S*float(i)*1.6).rgb)*g; } o=vec4(c*.62,1.); }`,
  last: `uniform sampler2D A,B; uniform vec4 G; uniform vec4 M; uniform vec2 S; float Y(vec3 c){ return dot(c,vec3(.3,.59,.11)); }
    vec3 aa(){ vec3 m=texture(A,u).rgb; float a=Y(texture(A,u+S*vec2(-1,-1)).rgb),b=Y(texture(A,u+S*vec2(1,-1)).rgb),c=Y(texture(A,u+S*vec2(-1,1)).rgb),d=Y(texture(A,u+S).rgb),e=Y(m),lo=min(e,min(min(a,b),min(c,d))),hi=max(e,max(max(a,b),max(c,d))); if(hi-lo<max(.05,hi*.14)) return m; vec2 D=vec2(-((a+b)-(c+d)),(a+c)-(b+d)); float q=max((a+b+c+d)*.03,.008); D=clamp(D/(min(abs(D.x),abs(D.y))+q),-6.,6.)*S; vec3 x=.5*(texture(A,u-D/6.).rgb+texture(A,u+D/6.).rgb),y=x*.5+.25*(texture(A,u-D*.5).rgb+texture(A,u+D*.5).rgb); float l=Y(y); return l<lo||l>hi?x:y; }
    void main(){ vec3 c=aa(); c+=texture(B,u).rgb*G.x; vec2 d=(u-.5)*vec2(1.,.92); float v=dot(d,d); c*=1.-v*G.y; c=mix(c,vec3(dot(c,vec3(.3,.5,.2)))*vec3(.62,.66,1.),G.z); c+=(h(u*813.+fract(T))-.5)*.022*G.w; c=mix(c,M.rgb,M.a); o=vec4(c,1.); }`,
}
type Prog = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }
type Target = { f: WebGLFramebuffer; t: Tex }
const MAX = 9000
export class Painter {
  gl: WebGL2RenderingContext; private pr = {} as Record<keyof typeof FS, Prog>; private buf = new Float32Array(MAX * 8); private n = 0; private vb: WebGLBuffer; private cur: keyof typeof FS | '' = ''; private view = [0, 0, 1, 1]; private dep = [0, 0]; private set: (() => void) | null = null
  private rb: WebGLRenderbuffer | null = null; private a!: Target; private b!: Target; private c!: Target; w = 1; h = 1; time = 0; calls = 0; bloom = true; white: Tex; private dark: Tex
  constructor(public cv: HTMLCanvasElement) {
    const gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }); if (!gl) throw new Error('この端末では絵を描く機能（WebGL2）が使えません。'); this.gl = gl
    for (const k of Object.keys(FS) as (keyof typeof FS)[]) this.pr[k] = this.make(FS[k])
    this.vb = gl.createBuffer(); gl.bindVertexArray(gl.createVertexArray()); gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); gl.bufferData(gl.ARRAY_BUFFER, this.buf.byteLength, gl.DYNAMIC_DRAW); for (const [i, s, o] of [[0, 2, 0], [1, 2, 8], [2, 4, 16]] as const) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, 32, o) }
    const ib = new Uint16Array(MAX / 4 * 6); for (let i = 0, v = 0; i < ib.length; i += 6, v += 4) ib.set([v, v + 1, v + 2, v, v + 2, v + 3], i); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ib, gl.STATIC_DRAW); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    this.white = this.data(new Uint8Array([255, 255, 255, 255]), 1, 1); this.dark = this.data(new Uint8Array([0, 0, 0, 255]), 1, 1)
  }
  private make(fs: string): Prog {
    const gl = this.gl, p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, HEAD + fs]] as const) { const x = gl.createShader(t)!; gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x) ?? 'shader'); gl.attachShader(p, x) } gl.linkProgram(p)
    const u: Prog['u'] = {}; for (const k of ['V', 'T', 'A', 'B', 'M', 'Z', 'R', 'G', 'L', 'E', 'N', 'S', 'D']) u[k] = gl.getUniformLocation(p, k); return { p, u }
  }
  private data(d: Uint8Array, w: number, h: number): Tex { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); return { t, w, h } }
  tex(im: ImageBitmap | HTMLImageElement, wrap = false, mip = false): Tex {
    const gl = this.gl, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); if (mip) gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return { t, w: im.width, h: im.height }
  }
  drop(t: Tex | null | undefined) { if (t) this.gl.deleteTexture(t.t) }
  private target(w: number, h: number, deep = false): Target { const gl = this.gl, t = this.data(null as unknown as Uint8Array, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.t, 0); if (deep) { this.rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, this.rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.rb) } return { f, t } }
  size(w: number, h: number) { if (w === this.w && h === this.h && this.a) return; for (const x of [this.a, this.b, this.c]) if (x) { this.gl.deleteFramebuffer(x.f); this.gl.deleteTexture(x.t.t) } this.w = this.cv.width = w; this.h = this.cv.height = h; this.gl.deleteRenderbuffer(this.rb); this.a = this.target(w, h, true); const q = (v: number) => Math.max(8, v >> 2); this.b = this.target(q(w), q(h)); this.c = this.target(q(w), q(h)) }
  /** x0,y0＝画面中央の世界座標、vw,vh＝見える広さ */
  begin(t: number) { this.time = t % 3600; this.calls = 0; const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, this.a.f); gl.viewport(0, 0, this.w, this.h); gl.clearColor(0.03, 0.03, 0.12, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); this.cur = '' }
  private use(k: keyof typeof FS, set: (u: Prog['u'], gl: WebGL2RenderingContext) => void) { this.flush(); const p = this.pr[k]; this.cur = k; this.set = () => { const gl = this.gl; gl.useProgram(p.p); gl.uniform4f(p.u.V, this.view[0], this.view[1], this.view[2], this.view[3]); gl.uniform1f(p.u.T, this.time); gl.uniform2f(p.u.D, this.dep[0], this.dep[1]); set(p.u, gl) } }
  /** 見る位置と、描くものの奥行き */
  cam(v: number[], d: number, slope = 0) { this.flush(); this.view = v; this.dep = [d, slope] }
  get frame() { return this.a.f }
  private bind(u: Prog['u'], a: Tex, b?: Tex) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a.t); gl.uniform1i(u.A, 0); if (b) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, b.t); gl.uniform1i(u.B, 1) } }
  flush() { if (!this.n || !this.set) { this.n = 0; return } this.set(); const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.buf, 0, this.n * 8); gl.drawElements(gl.TRIANGLES, this.n / 4 * 6, gl.UNSIGNED_SHORT, 0); this.calls++; this.n = 0 }
  v(x: number, y: number, u: number, v: number, r: number, g: number, b: number, a: number) { const i = this.n * 8, f = this.buf; f[i] = x; f[i + 1] = y; f[i + 2] = u; f[i + 3] = v; f[i + 4] = r; f[i + 5] = g; f[i + 6] = b; f[i + 7] = a; this.n++ }
  /** 四角を一枚。y は下端 */
  quad(x: number, y: number, w: number, h: number, c: RGB = [1, 1, 1], a = 1, uv = [0, 0, 1, 1]) { this.room(); this.v(x, y, uv[0], uv[3], ...c, a); this.v(x + w, y, uv[2], uv[3], ...c, a); this.v(x + w, y + h, uv[2], uv[1], ...c, a); this.v(x, y + h, uv[0], uv[1], ...c, a) }
  room() { if (this.n > MAX - 8) this.flush() }
  pic(t: Tex, fog: RGB = [0, 0, 0], f = 0) { this.use('pic', (u, gl) => { this.bind(u, t); gl.uniform4f(u.M, ...fog, f) }) }
  town(a: Tex, b: Tex, z: number[], ripple: number, fog: RGB, f: number) { this.use('town', (u, gl) => { this.bind(u, a, b); gl.uniform3fv(u.Z, z); gl.uniform1f(u.R, ripple); gl.uniform4f(u.M, ...fog, f) }) }
  doll(a: Tex, b: Tex, sway: number[], rim: number[], amb: RGB, refl: number[]) { this.use('doll', (u, gl) => { this.bind(u, a, b); gl.uniform4fv(u.G, sway); gl.uniform4fv(u.L, rim); gl.uniform3f(u.E, ...amb); gl.uniform4fv(u.N, refl) }) }
  flat() { if (this.cur !== 'flat') this.use('flat', () => {}) }
  /** 下から上へ色が変わる帯 */
  shade(x: number, y: number, w: number, h: number, a: RGB, b: RGB) { this.use('pic', (u, gl) => { this.bind(u, this.white); gl.uniform4f(u.M, 0, 0, 0, 0) }); this.v(x, y, 0, 0, ...a, 1); this.v(x + w, y, 1, 0, ...a, 1); this.v(x + w, y + h, 1, 1, ...b, 1); this.v(x, y + h, 0, 1, ...b, 1); this.flush() }
  glows() { if (this.cur !== 'glow') this.use('glow', () => {}) }
  leaves() { if (this.cur !== 'leaf') this.use('leaf', () => {}) }
  glow(x: number, y: number, r: number, c: RGB, a: number, ry = r) { this.quad(x - r, y - ry, r * 2, ry * 2, c, a) }
  /** 二点を結ぶ帯 */
  seg(x0: number, y0: number, x1: number, y1: number, w0: number, w1: number, c: RGB, a: number, a1 = a) { this.room(); const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l; this.v(x0 + nx * w0, y0 + ny * w0, 0, 0, ...c, a); this.v(x1 + nx * w1, y1 + ny * w1, 1, 0, ...c, a1); this.v(x1 - nx * w1, y1 - ny * w1, 1, 1, ...c, a1); this.v(x0 - nx * w0, y0 - ny * w0, 0, 1, ...c, a) }
  spin(x: number, y: number, w: number, h: number, r: number, c: RGB, a: number) { this.room(); const k = Math.cos(r), s = Math.sin(r); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) this.v(x + i * w * k - j * h * s, y + i * w * s + j * h * k, i * 0.5 + 0.5, j * 0.5 + 0.5, ...c, a) }
  /** 仕上げ。にじみ、周辺の暗さ、紙のざらつき */
  end(o: { bloom: number; edge: number; grey: number; grain: number; fade: RGB; f: number }) {
    this.flush(); const gl = this.gl, full = (to: WebGLFramebuffer | null, w: number, h: number) => { gl.bindFramebuffer(gl.FRAMEBUFFER, to); gl.viewport(0, 0, w, h) }; const keep = this.view; this.view = [0.5, 0.5, 2, 2]; this.dep = [0, 0]; gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); const q = [0, 1, 1, 0], b = this.b.t, sq = () => { this.quad(0, 0, 1, 1, [1, 1, 1], 1, q); this.flush() }
    if (this.bloom) { this.use('down', (u, g) => { this.bind(u, this.a.t); g.uniform2f(u.S, 1 / this.w, 1 / this.h) }); full(this.b.f, b.w, b.h); sq(); this.use('blur', (u, g) => { this.bind(u, this.b.t); g.uniform2f(u.S, 1 / b.w, 0) }); full(this.c.f, b.w, b.h); sq(); this.use('blur', (u, g) => { this.bind(u, this.c.t); g.uniform2f(u.S, 0, 1 / b.h) }); full(this.b.f, b.w, b.h); sq() }
    this.use('last', (u, g) => { this.bind(u, this.a.t, this.bloom ? this.b.t : this.dark); g.uniform4f(u.G, this.bloom ? o.bloom : 0, o.edge, o.grey, o.grain); g.uniform4f(u.M, ...o.fade, o.f); g.uniform2f(u.S, 1 / this.w, 1 / this.h) }); full(null, this.w, this.h); sq(); gl.enable(gl.BLEND); this.view = keep; this.cur = ''
  }
}
