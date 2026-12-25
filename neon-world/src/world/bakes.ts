import { CanvasTexture, DataTexture, LinearFilter, LinearMipmapLinearFilter, Mesh, OrthographicCamera, PlaneGeometry, RGBAFormat, RepeatWrapping, Scene, ShaderMaterial, WebGLRenderTarget } from 'three'
import type { Texture, WebGLRenderer } from 'three'

/** 毎回計算していた「むら」を、最初に一枚の絵へ焼く。R:なめらかなむら G:雲 B:別のむら A:細かい雲。端はつながる */
export const noiseTexture = () => {
  const S = 256, C = 64, d = new Uint8Array(S * S * 4); let q = 90210; const R = () => (q = (q * 16807) % 2147483647) / 2147483647
  const lat = [0, 1, 2, 3].map(() => Float32Array.from({ length: C * C }, R)), at = (g: number, x: number, y: number, n: number) => { const X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), h = (i: number, j: number) => lat[g][(((Y + j) % n + n) % n) * C + (((X + i) % n + n) % n)]; return (h(0, 0) * (1 - u) + h(1, 0) * u) * (1 - v) + (h(0, 1) * (1 - u) + h(1, 1) * u) * v }
  const cloud = (g: number, x: number, y: number, o: number) => { let s = 0, a = 0.5, n = 4; for (let i = 0; i < o; i++) { s += a * at((g + i) % 4, (x / S) * n, (y / S) * n, n); a *= 0.5; n *= 2 } return s }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) d.set([at(0, x / 4, y / 4, C), Math.min(1, cloud(1, x, y, 5) * 1.03), at(2, x / 4, y / 4, C), Math.min(1, cloud(3, x, y, 5) * 1.03)].map((v) => v * 255), (y * S + x) * 4)
  const t = new DataTexture(d, S, S, RGBAFormat); t.wrapS = t.wrapT = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t
}
/** 曼荼羅の線刻も一枚の絵にする。遠くでは自然にぼける */
export const filigreeTexture = (r: WebGLRenderer): Texture => {
  const rt = new WebGLRenderTarget(512, 512, { generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping, wrapT: RepeatWrapping, depthBuffer: false, anisotropy: 4 }), s = new Scene()
  s.add(new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ vertexShader: 'varying vec2 v; void main(){ v=uv*2.; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `varying vec2 v; mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
    void main(){ vec2 p=v; float s=1.,g=0.; for(int i=0;i<4;i++){ p=abs(fract(p*.5+.5)*2.-1.); p-=vec2(.52,.31); p*=rot(.785+.03*float(i)); p*=1.62; s*=1.62; float d=abs(length(p)-.72)/s; g+=smoothstep(.028/s*2.4,0.,d); } gl_FragColor=vec4(vec3(min(g,1.4)/1.4),1.); }` })))
  const o = r.getRenderTarget(); r.setRenderTarget(rt); r.render(s, new OrthographicCamera(-1, 1, 1, -1, 0, 1)); r.setRenderTarget(o); return rt.texture
}
/** 人物の顔。目と紅を描き、面にのせる */
export const faceTexture = (who: 'miko' | 'yuki') => {
  const Y_ = who === 'yuki'
  const c = document.createElement('canvas'), S = 512; c.width = c.height = S; const g = c.getContext('2d')!; g.clearRect(0, 0, S, S); g.lineCap = 'round'
  const X = (u: number) => S / 2 + u * S * 0.5, Y = (v: number) => (1 - v) * S
  for (const s of [-1, 1]) {
    const x = X(s * 0.37), y = Y(0.47)
    const ch = g.createRadialGradient(X(s * 0.5), Y(0.31), 2, X(s * 0.5), Y(0.31), 46); ch.addColorStop(0, 'rgba(255,96,120,.5)'); ch.addColorStop(1, 'rgba(255,96,120,0)'); g.fillStyle = ch; g.fillRect(0, 0, S, S)
    g.save(); g.beginPath(); g.moveTo(x - s * 40, y + 4); g.quadraticCurveTo(x - s * 14, y - 44, x + s * 44, y - 20); g.quadraticCurveTo(x + s * 34, y + 30, x - s * 6, y + 32); g.quadraticCurveTo(x - s * 32, y + 26, x - s * 40, y + 4); g.closePath(); g.fillStyle = '#efe9ff'; g.fill(); g.clip()
    const ir = g.createLinearGradient(0, y - 34, 0, y + 34); ir.addColorStop(0, Y_ ? '#17244f' : '#1b1450'); ir.addColorStop(0.5, Y_ ? '#2f7fae' : '#6a4bd8'); ir.addColorStop(1, Y_ ? '#a8fff0' : '#7fe6ff'); g.fillStyle = ir; g.beginPath(); g.ellipse(x + s * 2, y - 2, 22, 32, 0, 0, 7); g.fill()
    g.fillStyle = '#0c0828'; g.beginPath(); g.ellipse(x + s * 2, y - 4, 9, 15, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x - 7, y - 17, 7, 9, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + 9, y + 12, 4, 5, 0, 0, 7); g.fill(); g.restore()
    g.strokeStyle = '#150a30'; g.lineWidth = 10; g.beginPath(); g.moveTo(x - s * 42, y + 2); g.quadraticCurveTo(x - s * 14, y - 48, x + s * 48, y - 24); g.stroke(); g.lineWidth = 5; g.beginPath(); g.moveTo(x + s * 40, y - 24); g.lineTo(x + s * 62, y - 38); g.stroke()
    if (!Y_) { g.strokeStyle = '#ff4d4d'; g.lineWidth = 6; g.beginPath(); g.moveTo(x + s * 46, y - 12); g.lineTo(x + s * 62, y - 20); g.stroke() }
    g.strokeStyle = Y_ ? '#8a86ac' : '#2a1a4c'; g.lineWidth = 6; g.beginPath(); g.moveTo(x - s * 30, y - 74); g.quadraticCurveTo(x + s * 6, y - 90, x + s * 46, y - 74); g.stroke()
  }
  g.fillStyle = Y_ ? '#d8676e' : '#e2384e'; g.beginPath(); g.moveTo(X(-0.1), Y(0.185)); g.quadraticCurveTo(X(-0.03), Y(0.21), X(0), Y(0.195)); g.quadraticCurveTo(X(0.03), Y(0.21), X(0.1), Y(0.185)); g.quadraticCurveTo(X(0), Y(0.145), X(-0.1), Y(0.185)); g.fill()
  g.fillStyle = 'rgba(190,90,100,.55)'; g.beginPath(); g.ellipse(X(0.012), Y(0.3), 4, 3, 0, 0, 7); g.fill(); if (!Y_) { g.fillStyle = '#ff4d4d'; g.beginPath(); g.ellipse(X(0), Y(0.72), 7, 12, 0, 0, 7); g.fill() }
  const t = new CanvasTexture(c); t.anisotropy = 4; return t
}
