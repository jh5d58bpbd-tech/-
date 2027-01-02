import { BatchedMesh, BufferAttribute, BufferGeometry, Color, DataArrayTexture, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, MeshDepthMaterial, NoColorSpace, RGBADepthPacking, RGBAFormat, RepeatWrapping, UnsignedByteType, Vector3 } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import type { C3 } from './build'
import { L, WORLD, paint } from './look'
import GLB from './kit/kit.glb?url'
import IRO from './kit/kit_iro.webp?url'
import HOU from './kit/kit_hou.webp?url'
import ARA from './kit/kit_ara.webp?url'
import DATA from './kit/kit.json'

/** 環境の部品。形と質感は Blender で作る（vasuto-3d/tools/blender/kankyo。数字は atai.json）。
 *  ここでは、形を一つの大きな束（BatchedMesh）に入れて一度に描き、遠い物は粗い形に替え、見えない物は描かない */
export type Shina = 'iwa0' | 'iwa1' | 'iwa2' | 'iwa3' | 'ki_hiro' | 'ki_sugata' | 'ki_shidare' | 'giboshi' | 'susuki' | 'noki' | 'mune' | 'taruki' | 'mado' | 'oni'
const SO = DATA.so as string[], GEO: Record<string, BufferGeometry> = {}
export const HA = DATA.ha as unknown as Record<string, number[][]>
/** 使えるか。読めなかった時は、前の形のまま遊べる */
export const kit = { on: false }

const pic = async (u: string) => { const r = await fetch(u); return createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }) }
const tex = (d: Uint8Array<ArrayBuffer>, n: number, k: number) => { const t = new DataArrayTexture(d, n, n, k); t.format = RGBAFormat; t.type = UnsignedByteType; t.colorSpace = NoColorSpace; t.wrapS = t.wrapT = RepeatWrapping; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t }
export const loadKit = async () => {
  try {
    const [g, a, b, c] = await Promise.all([new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(GLB), pic(IRO), pic(HOU), pic(ARA)])
    g.scene.updateMatrixWorld(true); g.scene.traverse((o) => { const m = o as Mesh; if (!m.isMesh) return; let q = m.name, p = m.parent; while (!q && p) { q = p.name; p = p.parent } const s = m.geometry, n = s.attributes.position.count, r = new BufferGeometry(), f = (k: string, w: number) => { const v = s.attributes[k], d = new Float32Array(n * w); for (let i = 0; i < n; i++) for (let j = 0; j < w; j++) d[i * w + j] = v.getComponent(i, j); r.setAttribute(k, new BufferAttribute(d, w)) }
      f('position', 3); f('normal', 3); f('uv', 2); for (let i = 1, u = r.attributes.uv.array; i < n * 2; i += 2) u[i] = 1 - u[i] /* glTF は上下が逆 */; r.setIndex(new BufferAttribute(new Uint16Array(s.index!.array), 1)); r.applyMatrix4(m.matrixWorld); if (q.replace('_far', '') in DATA.men) r.rotateY(Math.PI); const nm = q.replace('_far', ''), z = Math.max(0, q !== nm ? ((DATA as { far: Record<string, number> }).far[nm] ?? 0) : SO.indexOf(nm)), me = (DATA.men as Record<string, number>)[nm], e = new Float32Array(n * 4); for (let i = 0; i < n; i++) { e[i * 4] = me ?? (z || SO.indexOf('ha')); e[i * 4 + 3] = me !== undefined ? 14 : z ? 12 : 13 } r.setAttribute('aG', new BufferAttribute(e, 4)); r.setAttribute('color', new BufferAttribute(new Float32Array(n * 3).fill(1), 3)); GEO[q] = r })
    // 絵を層にほどく。一枚目＝むら＋粗さ、二枚目＝向き XY・くぼみ・金属
    const N = a.width, K = SO.length, cv = document.createElement('canvas'); cv.width = N; cv.height = N * K; const x = cv.getContext('2d', { willReadFrequently: true })!, read = (i: ImageBitmap) => { x.imageSmoothingEnabled = true; x.drawImage(i, 0, 0, N, N * K); i.close(); return x.getImageData(0, 0, N, N * K).data }
    const A = new Uint8Array(read(a).buffer as ArrayBuffer), B = new Uint8Array(read(b).buffer as ArrayBuffer), R = read(c); for (let i = 0; i < A.length; i += 4) { A[i + 3] = R[i]; B[i + 3] = R[i + 1] }
    L.uKa.value = tex(A, N, K); L.uKn.value = tex(B, N, K); L.uKt.value = 1; kit.on = true
  } catch (e) { console.warn('部品を読めませんでした', e) }
}

type Oki = { k: Shina; m: Matrix4; c: C3 }
/** 影の形は、少し内側へ縮める。影は場所ごとに一度だけ焼くので、後で粗い形に替わっても、自分の影がまだらに出ないように */
let KAGE: MeshDepthMaterial | null = null
const kage = () => { const m = new MeshDepthMaterial({ depthPacking: RGBADepthPacking }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aG;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed-=normalize(normal)*(aG.w>13.5?0.:aG.x<13.5||abs(aG.x-17.)<.5?.10:.02);') }; return m }
let MAT: ReturnType<typeof paint> | null = null
/** 近い形にする距離。大きい物ほど遠くまで */ const TOO = (s: number) => 8 + 22 * Math.max(0.3, s), P = new Vector3(), Q = new Vector3()
/** 一つの場所に置いた部品の束 */
export class Taba {
  /** いま見えている場所の束 */ static now: Taba | null = null
  private a: Oki[] = []; mesh: BatchedMesh | null = null; private id: [number, number][] = []; private far: boolean[] = []; private too: number[] = []; private at = new Vector3(1e9, 0, 0)
  add(k: Shina, m: Matrix4, c: C3) { this.a.push({ k, m, c }) }
  done() {
    if (!this.a.length) return null; const use = [...new Set(this.a.map((o) => o.k))], gs = use.flatMap((k) => [GEO[k], GEO[k + '_far']]), V = gs.reduce((n, g) => n + g.attributes.position.count, 0), I = gs.reduce((n, g) => n + g.index!.count, 0), m = (this.mesh = new BatchedMesh(this.a.length, V, I, (MAT ??= paint(WORLD, { kit: true }))))
    const no = new Map(use.map((k) => [k, [m.addGeometry(GEO[k]), m.addGeometry(GEO[k + '_far'])] as [number, number]])), c = new Color(); m.sortObjects = false; for (const o of this.a) { const n = no.get(o.k)!, i = m.addInstance(n[0]); m.setMatrixAt(i, o.m); m.setColorAt(i, c.setRGB(...o.c)); this.id.push(n); this.far.push(false); this.too.push(TOO(Math.cbrt(Math.abs(o.m.determinant())))) }
    m.customDepthMaterial = KAGE ??= kage(); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m
  }
  /** カメラが動いたら、近い物と遠い物を入れ替える。行き来でちらつかないよう、境目に幅を持たせる */
  lod(eye: Vector3) { const m = this.mesh; if (!m || this.at.distanceToSquared(eye) < 1) return; this.at.copy(eye); for (let i = 0; i < this.a.length; i++) { const d = Q.copy(eye).sub(P.setFromMatrixPosition(this.a[i].m)).length(), f = this.far[i] ? d > this.too[i] - 1.5 : d > this.too[i] + 1.5; if (f !== this.far[i]) { this.far[i] = f; m.setGeometryIdAt(i, this.id[i][f ? 1 : 0]) } } }
}
