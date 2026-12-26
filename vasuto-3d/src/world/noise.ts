import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RGBAFormat, RepeatWrapping } from 'three'
/** 毎回計算していた「むら」を、最初に一枚の絵へ焼く。R:なめらかなむら G:雲 B:別のむら A:細かい雲。端はつながる */
export const noiseTexture = () => {
  const S = 256, C = 64, d = new Uint8Array(S * S * 4); let q = 90210; const R = () => (q = (q * 16807) % 2147483647) / 2147483647
  const lat = [0, 1, 2, 3].map(() => Float32Array.from({ length: C * C }, R)), at = (g: number, x: number, y: number, n: number) => { const X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), h = (i: number, j: number) => lat[g][(((Y + j) % n + n) % n) * C + (((X + i) % n + n) % n)]; return (h(0, 0) * (1 - u) + h(1, 0) * u) * (1 - v) + (h(0, 1) * (1 - u) + h(1, 1) * u) * v }
  const cloud = (g: number, x: number, y: number, o: number) => { let s = 0, a = 0.5, n = 4; for (let i = 0; i < o; i++) { s += a * at((g + i) % 4, (x / S) * n, (y / S) * n, n); a *= 0.5; n *= 2 } return s }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) d.set([at(0, x / 4, y / 4, C), Math.min(1, cloud(1, x, y, 5) * 1.03), at(2, x / 4, y / 4, C), Math.min(1, cloud(3, x, y, 5) * 1.03)].map((v) => v * 255), (y * S + x) * 4)
  const t = new DataTexture(d, S, S, RGBAFormat); t.wrapS = t.wrapT = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t
}
