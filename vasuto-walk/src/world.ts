/** 絵の中を歩く街。決まった立ち位置から描いた絵を、奥行きの形に貼り、近い三枚を重ねて見せる */
import VIEWS from './art/views.json'
import type { RGB } from './gl'
const IMG = import.meta.glob('./art/v*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
const BIN = import.meta.glob('./art/v*.bin', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
export const W = 2048, H = 1280, F = 1150, UP = 800
const NEAR = 0.2, FAR = 600, A = (FAR + NEAR) / (FAR - NEAR), B = (-2 * FAR * NEAR) / (FAR - NEAR)
/** 奥行き z の点が、深さの値でいくつになるか */
export const deep = (z: number) => A + B / Math.max(z, 0.05)
export type Cam = { x: number; y: number; z: number; yaw: number; kx: number; ky: number; hor: number }
export type Light = { x: number; y: number; z: number; r: number }
const VS = `#version 300 es
precision highp float; layout(location=0) in vec2 q; layout(location=1) in vec2 b; layout(location=2) in float s; layout(location=3) in vec2 g; uniform vec3 E,C; uniform vec2 Y; uniform vec3 K; out vec3 P; flat out float f;
void main(){ vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1), p=q+mix(vec2(-.7),vec2(b.x+.7),k), d=p-q-b.x*.5; float z=1./max(s/32768.+dot(g,d)/4e6,2e-4); f=b.y/255.;
  P=vec3(E.x+(p.x-${W / 2}.)/${F}.*z,E.y+z,E.z+(${UP}.-p.y)/${F}.*z); vec3 r=P-C; float x=r.x*Y.x-r.y*Y.y, w=r.x*Y.y+r.y*Y.x; gl_Position=vec4(x*K.x,r.z*K.y+K.z*w,${A.toFixed(7)}*w+${B.toFixed(7)},w); }`
const FS = `#version 300 es
precision highp float; in vec3 P; flat in float f; uniform sampler2D T0,T1; uniform vec3 E; uniform vec4 L[4]; uniform vec4 G; uniform float T; out vec4 o;
void main(){ vec3 r=P-E; vec2 u=vec2(${W / 2}.+r.x/r.y*${F}.,${UP}.-r.z/r.y*${F}.)/vec2(${W}.,${H}.); float gr=1.-smoothstep(.125,.2,P.z); u.x+=(sin(P.y*9.+T*1.5+sin(P.x*2.))+.6*sin(P.y*17.-T*2.1))*gr*.0007;
  vec4 a=texture(T0,u); if(a.a<.5) discard; vec3 d=texture(T1,u).rgb; float l=0.,w=0.; for(int i=0;i<4;i++){ float q=distance(P,L[i].xyz); l=max(l,smoothstep(0.,1.6,L[i].w-q)); } if(G.w>0.){ float q=distance(P,G.xyz)-G.w; w=exp(-q*q*5.)*.7+.25*exp(-abs(q)*1.2)*step(q,0.); }
  vec3 c=mix(d*vec3(.80,.84,1.02),a.rgb,l); c+=c*c*.12*sin(P.x*3.+T*.7)*gr; c+=(c*1.5+.05)*vec3(1.,.72,.42)*w*smoothstep(30.,4.,G.w); o=vec4(c,.25+f*.75); }`
const VQ = `#version 300 es
out vec2 u; void main(){ vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.; u=p; gl_Position=vec4(p*2.-1.,0.,1.); }`
const FQ = `#version 300 es
precision highp float; in vec2 u; uniform sampler2D A0,A1,A2; uniform highp sampler2D Z0,Z1,Z2; uniform vec3 Q; out vec4 o; const float A=${A.toFixed(7)},B=${B.toFixed(7)};
float L(float d){ return d>=1.?1e5:B/(d*2.-1.-A); }
void main(){ vec4 a=texture(A0,u),b=texture(A1,u),c=texture(A2,u); vec3 z=vec3(L(texture(Z0,u).r),L(texture(Z1,u).r),L(texture(Z2,u).r)); vec3 k=step(vec3(.9),vec3(a.a,b.a,c.a)); vec3 h=mix(vec3(1e5),z,k); float m=min(h.x,min(h.y,h.z)); if(m>9e4) m=min(z.x,min(z.y,z.z)); if(m>9e4) discard;
  vec3 w=(Q+1e-5)*mix(vec3(.004),vec3(1.),k)*exp(-pow(max(vec3(0.),(z-m)/(m*.05+.05)),vec3(2.)))*step(z,vec3(9e4))*step(vec3(m*.9-.1),z); float s=w.x+w.y+w.z; o=vec4((a.rgb*w.x+b.rgb*w.y+c.rgb*w.z)/max(s,1e-9),1.); gl_FragDepth=(A+B/m)*.5+.5; }`
type Room = { a: WebGLTexture; b: WebGLTexture; v: WebGLVertexArrayObject; vb: WebGLBuffer; n: number; use: number }
type Raw = { a: ImageBitmap; b: ImageBitmap; q: ArrayBuffer }
type Buf = { f: WebGLFramebuffer; c: WebGLTexture; z: WebGLTexture }
export class World {
  private pg: WebGLProgram; private pq: WebGLProgram; private u: Record<string, WebGLUniformLocation | null> = {}; private uq: Record<string, WebGLUniformLocation | null> = {}; private room: (Room | null)[] = VIEWS.map(() => null); private busy = new Map<number, Promise<void>>(); private raw = new Map<number, Raw>(); private buf: Buf[] = []; private w = 0; private h = 0; private tick = 0; private empty: WebGLVertexArrayObject
  /** 同時に重ねる枚数 */ layers = 3; quads = 0
  constructor(private gl: WebGL2RenderingContext, private half: boolean) {
    const make = (v: string, f: string, u: Record<string, WebGLUniformLocation | null>, n: string[]) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) { const x = gl.createShader(t)!; gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x) ?? 'shader'); gl.attachShader(p, x) } gl.linkProgram(p); for (const k of n) u[k] = gl.getUniformLocation(p, k); return p }
    this.pg = make(VS, FS, this.u, ['E', 'C', 'Y', 'K', 'T0', 'T1', 'L', 'G', 'T']); this.pq = make(VQ, FQ, this.uq, ['A0', 'A1', 'A2', 'Z0', 'Z1', 'Z2', 'Q']); this.empty = gl.createVertexArray()
  }
  private async fetch(i: number) {
    const im = async (n: string, w: number) => { const b = await (await fetch(IMG[`./art/${n}.webp`])).blob(); return createImageBitmap(b, { premultiplyAlpha: 'none', ...(w ? { resizeWidth: w, resizeHeight: w * H / W, resizeQuality: 'high' as const } : {}) }) }
    const bin = async () => { const r = await fetch(BIN[`./art/v${i}.bin`]); return new Response(r.body!.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer() }
    const [a, b, q] = await Promise.all([im('v' + i, this.half ? 1408 : 0), im(`v${i}_n`, this.half ? 704 : 0), bin()]); this.raw.set(i, { a, b, q }); this.busy.delete(i)
  }
  private up(i: number) {
    const r = this.raw.get(i)!, gl = this.gl, tex = (m: ImageBitmap) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, m); gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); m.close(); return t }
    const v = gl.createVertexArray(), old = gl.getParameter(gl.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject; gl.bindVertexArray(v); const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, r.q, gl.STATIC_DRAW); for (const [k, n, t, o] of [[0, 2, gl.UNSIGNED_SHORT, 0], [1, 2, gl.UNSIGNED_BYTE, 4], [2, 1, gl.UNSIGNED_SHORT, 6], [3, 2, gl.SHORT, 8]] as const) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, n, t, false, 12, o); gl.vertexAttribDivisor(k, 1) } gl.bindVertexArray(old)
    this.room[i] = { a: tex(r.a), b: tex(r.b), v, vb, n: r.q.byteLength / 12, use: this.tick }; this.raw.delete(i)
  }
  private far(c: Cam) { return VIEWS.map(([x, y], i) => ({ i, d: Math.hypot(x - c.x, (y - c.y) * 0.9) + Math.max(0, y - c.y - 0.6) * 1.4 })).sort((a, b) => a.d - b.d) }
  /** はじめの場所に要る絵がそろうまで待つ */
  async ready(c: Cam) { await Promise.all(this.far(c).slice(0, 4).map(async ({ i }) => { if (!this.room[i]) { await (this.ask(i) ?? Promise.resolve()); if (this.raw.has(i)) this.up(i) } })) }
  private ask(i: number) { if (this.room[i] || this.raw.has(i)) return; if (!this.busy.has(i)) this.busy.set(i, this.fetch(i).catch(() => { setTimeout(() => this.busy.delete(i), 3000) })); return this.busy.get(i) }
  private size(w: number, h: number) {
    if (w === this.w && h === this.h) return; const gl = this.gl; for (const b of this.buf) { gl.deleteFramebuffer(b.f); gl.deleteTexture(b.c); gl.deleteTexture(b.z) } this.w = w; this.h = h; const tx = (i: number, f: number, t: number) => { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, i, w, h, 0, f, t, null); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); return x }
    this.buf = [0, 1, 2].map(() => { const c = tx(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE), z = tx(gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, c, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, z, 0); return { f, c, z } })
  }
  /** 三枚をそれぞれ描く。重ねる重みを返す */
  shoot(c: Cam, w: number, h: number, time: number, lights: Light[], wave: Light) {
    const gl = this.gl, old = gl.getParameter(gl.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject; this.size(w, h); this.tick++; const near = this.far(c); for (const { i } of near.slice(0, 5)) void this.ask(i); const next = near.slice(0, 5).find(({ i }) => this.raw.has(i)); if (next) this.up(next.i); const on = near.filter(({ i }) => this.room[i]), use = on.slice(0, this.layers), edge = 1 / (0.12 + (on[this.layers]?.d ?? 9)), q = [0, 0, 0]
    gl.useProgram(this.pg); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LESS); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.uniform3f(this.u.C, c.x, c.y, c.z); gl.uniform2f(this.u.Y, Math.cos(c.yaw), Math.sin(c.yaw)); gl.uniform3f(this.u.K, c.kx, c.ky, c.hor); gl.uniform1i(this.u.T0, 0); gl.uniform1i(this.u.T1, 1); gl.uniform1f(this.u.T, time % 3600); gl.uniform4fv(this.u.L, [0, 1, 2, 3].flatMap((i) => { const l = lights[i]; return l ? [l.x, l.y, l.z, l.r] : [0, 0, 0, -9] })); gl.uniform4f(this.u.G, wave.x, wave.y, wave.z, wave.r); this.quads = 0
    for (let k = 0; k < 3; k++) { gl.bindFramebuffer(gl.FRAMEBUFFER, this.buf[k].f); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); const s = use[k]; if (!s) continue; const r = this.room[s.i]!; r.use = this.tick; q[k] = Math.max(0, 1 / (0.12 + s.d) - edge) ** 3; const [x, y, z] = VIEWS[s.i]; gl.uniform3f(this.u.E, x, y, z); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, r.a); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, r.b); gl.bindVertexArray(r.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, r.n); this.quads += r.n }
    gl.bindVertexArray(old); const sum = q[0] + q[1] + q[2] || 1; this.mix = q.map((v) => v / sum); const live = this.room.map((r, i) => ({ r, i })).filter((v) => v.r).sort((a, b) => a.r!.use - b.r!.use); if (live.length > (this.half ? 6 : 8) && this.tick - live[0].r!.use > 60) { const { r, i } = live[0]; gl.deleteTexture(r!.a); gl.deleteTexture(r!.b); gl.deleteBuffer(r!.vb); gl.deleteVertexArray(r!.v); this.room[i] = null }
  }
  private mix = [1, 0, 0]
  /** 三枚を、手前にあるもの優先で一枚にする。奥行きも書く */
  lay(to: WebGLFramebuffer) {
    const gl = this.gl, old = gl.getParameter(gl.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject; gl.bindFramebuffer(gl.FRAMEBUFFER, to); gl.viewport(0, 0, this.w, this.h); gl.useProgram(this.pq); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.ALWAYS); this.buf.forEach((b, i) => { gl.activeTexture(gl.TEXTURE0 + i * 2); gl.bindTexture(gl.TEXTURE_2D, b.c); gl.uniform1i(this.uq['A' + i], i * 2); gl.activeTexture(gl.TEXTURE1 + i * 2); gl.bindTexture(gl.TEXTURE_2D, b.z); gl.uniform1i(this.uq['Z' + i], i * 2 + 1) })
    gl.uniform3f(this.uq.Q, this.mix[0], this.mix[1], this.mix[2]); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(old); for (let i = 0; i < 6; i++) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, null) } gl.depthFunc(gl.LEQUAL); gl.depthMask(false); gl.enable(gl.BLEND)
  }
}
export const WARM: RGB = [1, 0.7, 0.4]
