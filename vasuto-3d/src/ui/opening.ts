import art from '../key/title.webp'
import sky from '../key/sky.webp'
import map from '../key/map.png'

/** オープニング。一枚の絵を、光と寄り引きだけで動かす。絵の形と色は変えず、終わりは元の絵にぴたりと戻る */
export const LONG = 13
const VS = '#version 300 es\nin vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }'
const FS = `#version 300 es
precision highp float; uniform sampler2D A,K,M; uniform vec2 R; uniform vec4 V; uniform float T,L,W,C,B; out vec4 o;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
void main(){ vec2 s=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y); vec2 u=(s-V.xy)/V.zw; vec2 e=max(-u,u-1.); float d=max(max(e.x,e.y*1.25),0.); vec2 q=clamp(u,.004,.996);
  vec4 m=texture(M,q); float k=C*step(d,0.); float wind=sin(T*1.7+q.y*13.-q.x*7.)*.6+sin(T*2.9+q.y*24.+q.x*11.)*.4;
  vec2 v=vec2(wind*.0046,sin(T*1.3+q.x*19.)*.0022)*m.r; float beast=max(m.g*2.-1.02,0.),turn=max(.98-m.g*2.,0.);
  v+=beast*vec2(sin(T*1.15+step(.36,q.x)*2.2)*.0042,sin(T*2.1+step(.36,q.x)*1.4)*.0019); v.x-=turn*(1.-B)*.013;
  float wet=smoothstep(.935,.975,q.y); v+=wet*vec2(sin(q.y*330.-T*2.6+q.x*14.)*.0024+(n(vec2(q.x*18.,q.y*90.-T*1.6))-.5)*.0042,0.);
  vec2 w=q+v*k; float lod=d>0.?1.+min(d*26.,4.6):0.; if(d>0.) w+=(vec2(n(s*.013),n(s*.011+9.))-.5)*min(d,.2)*.5; vec3 c=textureLod(A,w,lod).rgb; if(d<=0.) c=texture(A,w).rgb;
  vec2 z=(w-vec2(30./1206.,125./1508.))/vec2(580./1206.,160./1508.); if(z.x>0.&&z.y>0.&&z.x<1.&&z.y<1.){ vec3 b=texture(K,z).rgb; float x=z.x*.75+n(w*60.)*.1; c=mix(b+(c-b)*smoothstep(x,x+.22,W*1.15)*(1.+.5*smoothstep(.16,.0,abs(x+.1-W*1.15))),c,step(.999,W)); }
  // 灯る順に、夜の色から元の色へ
  float t=m.b-smoothstep(.35,.95,max(c.r,max(c.g,c.b)))*.07,l=smoothstep(t-.04,t+.2,L*1.22); float lum=dot(c,vec3(.3,.6,.1)); vec3 night=vec3(.05,.055,.13)*lum*3.4+vec3(.004,.004,.014); float glow=smoothstep(.5,.95,max(c.r,max(c.g,c.b))); float flick=l*(1.-smoothstep(t+.2,t+.34,L*1.22))*glow*step(.19,t); vec3 a=mix(night,c,l); a+=c*flick*(.35+.35*sin(T*31.+t*90.));
  a*=smoothstep(0.,.05,L+.0); a+=c*(1.-l)*exp(-length((w-vec2(.755,.215))*vec2(1.,1.25))*7.)*.55*smoothstep(0.,.16,L);
  a*=1.+glow*wet*.16*sin(T*1.9+q.x*30.)*k; if(d>0.) a*=exp(-max(e.y,0.)*4.2-max(e.x,0.)*11.)*.86; o=vec4(a,1.); }`
type View = [number, number, number]
const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10), clamp = (t: number) => Math.min(1, Math.max(0, t))
const load = (src: string) => new Promise<HTMLImageElement>((r, j) => { const i = new Image(); i.onload = () => void i.decode().then(() => r(i), () => r(i)); i.onerror = j; i.src = src })

export class Opening {
  t = 0; over = false; private raf = 0; private last = 0; private gl: WebGL2RenderingContext | null = null; private at: Record<string, WebGLUniformLocation | null> = {}; private live = false; private done!: () => void; end = new Promise<void>((r) => { this.done = r })
  constructor(private box: HTMLElement, private c: HTMLCanvasElement, private calm: boolean) {}
  /** 絵を読んで始める。立体の描けない端末では、うしろの絵をそのまま見せる */
  async play() {
    try {
      const pics = await Promise.all([load(art), load(sky), load(map)]), gl = this.c.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' }); if (!gl) throw new Error('webgl2')
      const P = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]] as [number, string][]) { const q = gl.createShader(k)!; gl.shaderSource(q, s); gl.compileShader(q); gl.attachShader(P, q) } gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(P) ?? 'link'); gl.useProgram(P)
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(P, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0)
      pics.forEach((p, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, p); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (i) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); else { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR) } })
      for (const n of ['A', 'K', 'M', 'R', 'V', 'T', 'L', 'W', 'C', 'B']) this.at[n] = gl.getUniformLocation(P, n); gl.uniform1i(this.at.A, 0); gl.uniform1i(this.at.K, 1); gl.uniform1i(this.at.M, 2); this.gl = gl; this.box.classList.add('film'); this.c.addEventListener('webglcontextlost', () => { this.gl = null; this.box.classList.remove('film'); this.skip() })
    } catch (e) { console.warn(e); this.finish(); return }
    if (this.over) this.t = LONG; if (this.calm) this.t = Math.max(this.t, LONG - 2.4); this.live = true; this.last = performance.now(); this.raf = requestAnimationFrame(this.loop)
  }
  skip() { if (this.t < LONG) this.t = LONG; this.finish() }
  private finish() { if (this.over) return; this.over = true; this.box.classList.remove('rolling'); this.done() }
  /** 題字の画面が隠れたら、描くのをやめる */
  stop() { this.live = false; cancelAnimationFrame(this.raf) }
  resume() { if (this.gl && !this.live) { this.live = true; this.last = 0; this.raf = requestAnimationFrame(this.loop) } }
  private loop = (now: number) => {
    if (!this.live) return; this.raf = requestAnimationFrame(this.loop); const ms = now - this.last; if (this.over && this.last && ms < 30) return; this.last = now; this.t += Math.min(0.05, Math.max(0, ms / 1000)); if (this.t >= LONG) this.finish(); this.draw(this.t)
  }
  /** 絵を置く場所。縦長は横いっぱい、横長は右に寄せて左へ題字をあける */
  static rect(w: number, h: number): [number, number, number, number] { const r = 1508 / 1206; if (w / h > 1.25) { const q = h / r; return [(w - q) * 0.86, 0, q, h] } const q = Math.min(w, h / r), a = q * r; return [(w - q) / 2, (h - a) * 0.3, q, a] }
  draw(t: number) {
    const gl = this.gl; if (!gl) return; const pr = Math.min(devicePixelRatio, 1.75), w = innerWidth, h = innerHeight, W = Math.round(w * pr), H = Math.round(h * pr); if (this.c.width !== W || this.c.height !== H) { this.c.width = W; this.c.height = H; gl.viewport(0, 0, W, H) }
    const [x, y, rw, rh] = Opening.rect(w, h), wide = w / h > 1.25, cover = Math.max(w, h * 0.8), full: View = [(w / 2 - x) / rw, (h / 2 - y) / rh, rw], shots: [number, View][] = [[0, [0.72, 0.22, cover * (wide ? 0.95 : 1.25)]], [2.6, [0.7, 0.24, cover * (wide ? 0.95 : 1.12)]], [5, [wide ? 0.5 : 0.3, wide ? 0.5 : 0.55, cover * 1.02]], [6.6, [wide ? 0.5 : 0.34, wide ? 0.62 : 0.6, cover * 1.04]], [10, [0.52, 0.41, cover * (wide ? 1.05 : 1.75)]], [12.4, full], [99, full]]
    let v = full; for (let i = 0; i < shots.length - 1; i++) if (t >= shots[i][0] && t < shots[i + 1][0]) { const k = ease(clamp((t - shots[i][0]) / (shots[i + 1][0] - shots[i][0]))), a = shots[i][1], b = shots[i + 1][1]; v = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] * Math.pow(b[2] / a[2], k)]; break }
    const s = v[2], sh = s * (1508 / 1206), U = this.at; gl.uniform2f(U.R, W, H); gl.uniform4f(U.V, (w / 2 - v[0] * s) * pr, (h / 2 - v[1] * sh) * pr, s * pr, sh * pr); gl.uniform1f(U.T, t); gl.uniform1f(U.L, t < 3 ? 0.17 * ease(clamp(t / 3)) : 0.17 + 0.83 * clamp((t - 3) / 6.6)); gl.uniform1f(U.W, wide ? 0 : clamp((t - 11.2) / 1.7)); gl.uniform1f(U.C, this.calm ? 0.15 : 1); gl.uniform1f(U.B, ease(clamp((t - 7.6) / 1.9))); gl.drawArrays(gl.TRIANGLES, 0, 3)
    this.box.classList.toggle('named', t > 11.2)
  }
}
