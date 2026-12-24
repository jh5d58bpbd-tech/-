// 光のにじみ：明るい所だけを小さく写し取り、ぼかして重ねる。重い端末（段階2と3）では使わない
{
const V = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const mk = (f, o = {}) => new THREE.ShaderMaterial({vertexShader: V, fragmentShader: 'precision highp float; varying vec2 u; uniform sampler2D t; uniform vec2 s;' + f, uniforms: {t: {value: null}, s: {value: new THREE.Vector2()}}, depthTest: false, depthWrite: false, ...o});
let R = null; const size = new THREE.Vector2(), zero = new THREE.Vector2();
self.BLOOM = (r, lv) => { if (lv > 1) return; r.getDrawingBufferSize(size); const w = size.x, h = size.y;
  R ||= {cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), q: new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), sc: new THREE.Scene(), a: new THREE.WebGLRenderTarget(4, 4, {depthBuffer: false}), b: new THREE.WebGLRenderTarget(4, 4, {depthBuffer: false}),
    hi: mk('void main(){ vec3 c = vec3(0.); for (int i = 0; i < 4; i++) c += texture2D(t, u + s * vec2(i < 2 ? -1. : 1., i == 0 || i == 2 ? -1. : 1.)).rgb; c *= .25; float m = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * c * smoothstep(.62, 1., m), 1.); }'),
    bl: mk('void main(){ vec3 c = texture2D(t, u).rgb * .204; c += (texture2D(t, u + s * 1.41).rgb + texture2D(t, u - s * 1.41).rgb) * .304 + (texture2D(t, u + s * 3.3).rgb + texture2D(t, u - s * 3.3).rgb) * .094; gl_FragColor = vec4(c, 1.); }'),
    out: mk('void main(){ gl_FragColor = vec4(texture2D(t, u).rgb * .62, 1.); }', {transparent: true, blending: THREE.AdditiveBlending})};
  if (!R.f || R.w !== w || R.h !== h) { R.f?.dispose(); R.f = new THREE.FramebufferTexture(w, h, THREE.RGBAFormat); R.f.minFilter = R.f.magFilter = THREE.LinearFilter; R.w = w; R.h = h; const k = lv ? 6 : 5; R.a.setSize(Math.ceil(w / k), Math.ceil(h / k)); R.b.setSize(R.a.width, R.a.height); R.q.frustumCulled = false; R.sc.add(R.q); }
  const ac = r.autoClear; r.autoClear = false; r.copyFramebufferToTexture(zero, R.f); const go = (m, t, sx, sy, to) => { m.uniforms.t.value = t; m.uniforms.s.value.set(sx, sy); R.q.material = m; r.setRenderTarget(to); r.render(R.sc, R.cam); }, x = 1 / R.a.width, y = 1 / R.a.height;
  go(R.hi, R.f, x * .25, y * .25, R.a); for (const k of lv ? [1.4] : [1, 2.4]) { go(R.bl, R.a.texture, x * k, 0, R.b); go(R.bl, R.b.texture, 0, y * k, R.a); } go(R.out, R.a.texture, 0, 0, null); r.autoClear = ac; };
}
