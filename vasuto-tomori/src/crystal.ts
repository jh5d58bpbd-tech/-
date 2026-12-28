import { AdditiveBlending, BufferGeometry, Float32BufferAttribute, Matrix4, Mesh, ShaderMaterial, Vector3 } from 'three'
import { HEAD, L } from './look'
/** 街の中心の結晶。灯りを渡すほど、内がわが明るくなる */
export const CR = { uPow: { value: 0.35 } }
export const crystal = () => {
  const P: number[] = [], N: number[] = [], K: number[] = [], v = (x: number, y: number, z: number) => new Vector3(x, y, z), tri = (a: Vector3, b: Vector3, c: Vector3, k: number, u: number[]) => { const n = v(0, 0, 0).crossVectors(b.clone().sub(a), c.clone().sub(a)).normalize(); [a, b, c].forEach((q, i) => { P.push(q.x, q.y, q.z); N.push(n.x, n.y, n.z); K.push(k, u[i], i === 0 ? 1 : 0, i === 1 ? 1 : 0) }) }
  const pillar = (x: number, z: number, r: number, h: number, tilt: number, dir: number, k: number) => { const m = new Matrix4().makeTranslation(x, 0, z).multiply(new Matrix4().makeRotationAxis(v(Math.cos(dir), 0, -Math.sin(dir)), tilt)), ring = (q: number, y: number) => Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * 6.2832 + k, w = q * (i % 2 ? 1 : 0.84); return v(Math.cos(a) * w, y, Math.sin(a) * w).applyMatrix4(m) }), a = ring(r * 0.72, -0.3), b = ring(r, h * 0.5), c = ring(r * 0.9, h * 0.72), t = v(r * 0.15, h, r * 0.1).applyMatrix4(m); for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; for (const [p, q, y0, y1] of [[a, b, 0, 0.5], [b, c, 0.5, 0.72]] as [Vector3[], Vector3[], number, number][]) { tri(p[j], q[j], p[i], k, [y0, y1, y0]); tri(q[j], q[i], p[i], k, [y1, y1, y0]) } tri(c[j], t, c[i], k, [0.72, 1, 0.72]) } }
  pillar(0, 0, 0.72, 5.6, 0.02, 0.6, 0.2); pillar(0.75, 0.35, 0.5, 3.9, 0.2, 1.1, 1.3); pillar(-0.72, 0.25, 0.46, 3.5, 0.24, -1.2, 2.1)
  for (let i = 0; i < 15; i++) { const a = i * 2.39996, q = 0.85 + (i % 4) * 0.27; pillar(Math.sin(a) * q, Math.cos(a) * q, 0.36 - (i % 3) * 0.06, 2.7 - (i % 5) * 0.38, 0.38 + (i % 3) * 0.16, a, i * 0.7) }
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(P, 3)); g.setAttribute('normal', new Float32BufferAttribute(N, 3)); g.setAttribute('aK', new Float32BufferAttribute(K, 4)); void AdditiveBlending
  return new Mesh(g, new ShaderMaterial({ side: 2, uniforms: { ...L, ...CR }, vertexShader: 'attribute vec4 aK; varying vec4 vK; varying vec3 vW,vN,vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normal; vP=position; vK=aK; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: `varying vec4 vK; varying vec3 vW,vN,vP; uniform float uPow; ${HEAD} void main(){
    if(veil(vW)) discard; vec3 v=normalize(uEye-vW),n=normalize(vN); if(dot(n,v)<0.) n=-n; float nv=dot(n,v),h=vK.y,pu=.5+.5*sin(uT*.8+vK.x*2.);
    vec3 r=refract(-v,n,.72); vec3 q=vP+r*.6; float ve=pow(1.-abs(cl(q.xz*1.4+q.y*.55+vK.x)*2.-1.),7.),fr=pow(1.-nv,2.6);
    vec3 cool=mix(vec3(.16,.42,1.),vec3(.62,.38,1.),smoothstep(-.4,.8,sin(vK.x*3.+h*3.4+n.x*1.5))); vec3 c=cool*(.10+.30*nv*nv);
    c+=mix(vec3(.35,.75,1.),vec3(.9,.72,1.),h)*(1.-h*.75)*(.28+.75*uPow)*(.6+.4*pu)*smoothstep(0.,.9,nv); c+=vec3(.75,.9,1.)*ve*(.25+.5*uPow);
    c+=mix(vec3(1.,.55,.85),vec3(.45,1.,1.),step(0.,n.x))*fr*.75; c+=vec3(1.)*pow(max(dot(n,normalize(v+vec3(-.3,.9,-.4))),0.),40.)*.9;
    gl_FragColor=vec4(c,1.); }` }))
}
