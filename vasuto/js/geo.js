/* geo.js — 形をつくる道具。街も人も犬も、すべてここから組み立てる */
window.V = window.V || {};
{
  // 毎回おなじ街になる乱数
  V.rng = (seed) => () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  V.hex = (h) => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
  V.mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  V.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  V.smooth = (a, b, v) => { const t = V.clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

  /* 輪を重ねて立体にする。
     ring = {c:[x,y,z], rx, rz, col, b:[骨A,骨B,重み], sw:揺れ, p:角ばり, ax, az} */
  V.tube = (rings, seg = 10, o = {}) => {
    const pos = [], col = [], bone = [], sway = [], idx = [];
    const n = rings.length;
    rings.forEach((r, i) => {
      let ax = r.ax || [1, 0, 0], az = r.az || [0, 0, 1];
      if (o.auto) {
        const T = norm(sub(rings[Math.min(n - 1, i + 1)].c, rings[Math.max(0, i - 1)].c));
        const ref = o.ref || [0, 0, 1];
        ax = norm(cross(ref, T)); az = norm(cross(T, ax));
      }
      for (let k = 0; k < seg; k++) {
        const t = k / seg * Math.PI * 2 + (o.twist || 0);
        const q = 2 / (r.p || 2), cs = Math.cos(t), sn = Math.sin(t);
        const x = Math.sign(cs) * Math.abs(cs) ** q * r.rx, z = Math.sign(sn) * Math.abs(sn) ** q * (r.rz ?? r.rx);
        pos.push(r.c[0] + ax[0] * x + az[0] * z, r.c[1] + ax[1] * x + az[1] * z, r.c[2] + ax[2] * x + az[2] * z);
        const c = typeof r.col === 'function' ? r.col(cs, sn) : r.col;
        col.push(...c); bone.push(...(r.b || [0, 0, 0])); sway.push(r.sw || 0, o.ph || 0);
      }
    });
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < seg; k++) {
      const a = i * seg + k, b = i * seg + (k + 1) % seg, c = a + seg, d = b + seg;
      idx.push(a, b, d, a, d, c);
    }
    for (const e of [0, n - 1]) {
      const r = rings[e], v = pos.length / 3;
      pos.push(...r.c); const c = typeof r.col === 'function' ? r.col(0, 0) : r.col;
      col.push(...c); bone.push(...(r.b || [0, 0, 0])); sway.push(r.sw || 0, o.ph || 0);
      for (let k = 0; k < seg; k++) {
        const a = e * seg + k, b = e * seg + (k + 1) % seg;
        e ? idx.push(a, b, v) : idx.push(b, a, v);
      }
    }
    // 法線。外向きになるまで直す
    const mk = () => {
      const N = new Float32Array(pos.length);
      for (let i = 0; i < idx.length; i += 3) {
        const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3];
        const u = [pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2]];
        const w = [pos[c] - pos[a], pos[c + 1] - pos[a + 1], pos[c + 2] - pos[a + 2]];
        const f = cross(u, w);
        for (const v of [a, b, c]) for (let j = 0; j < 3; j++) N[v + j] += f[j];
      }
      return N;
    };
    let N = mk(), s = 0;
    for (let i = 0; i < n * seg; i++) {
      const c = rings[Math.floor(i / seg)].c;
      for (let j = 0; j < 3; j++) s += N[i * 3 + j] * (pos[i * 3 + j] - c[j]);
    }
    if (s < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; N = N.map((v) => -v); }
    const nor = [];
    for (let i = 0; i < N.length; i += 3) nor.push(...norm([N[i], N[i + 1], N[i + 2]]));
    return { pos, nor, col, bone, sway, idx };
  };

  // まるい塊（犬の巻き毛、木の葉）
  V.blob = (c, r, col, b, o = {}) => {
    const rg = [], n = o.n || 5, [rx, ry, rz] = Array.isArray(r) ? r : [r, r, r];
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * Math.PI * .94 + .09, s = Math.sin(t);
      rg.push({ c: [c[0], c[1] + Math.cos(t) * ry, c[2]], rx: rx * s, rz: rz * s, col: typeof col === 'function' ? col(Math.cos(t)) : col, b, sw: o.sw });
    }
    return V.tube(rg, o.seg || 7, { twist: o.tw || 0, ph: o.ph || 0 });
  };

  V.join = (parts) => {
    const g = { pos: [], nor: [], col: [], bone: [], sway: [], idx: [] };
    for (const p of parts.flat(9)) {
      const base = g.pos.length / 3;
      for (const k of ['pos', 'nor', 'col', 'bone', 'sway']) for (const v of p[k]) g[k].push(v);
      for (const i of p.idx) g.idx.push(i + base);
    }
    return g;
  };

  /* 街の大きな一枚岩。場所ごとに分けてまとめ、描く回数を減らす */
  V.Mesh = class {
    constructor(cell = 60) { this.cell = cell; this.map = new Map(); }
    bin(x, z) {
      const k = this.cell ? Math.floor(x / this.cell) + ',' + Math.floor(z / this.cell) : '0';
      let b = this.map.get(k);
      if (!b) this.map.set(k, b = { p: [], n: [], u: [], c: [], d: [], i: [] });
      return b;
    }
    quad(P, n, uv, col, layer = 0, emit = 0) { // P = 左上, 右上, 右下, 左下
      const b = this.bin(P[0][0], P[0][2]), v = b.p.length / 3, [u0, v0, u1, v1] = uv;
      const c = Array.isArray(col[0]) ? col : [col, col, col, col];
      [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].forEach((t, k) => { b.p.push(...P[k]); b.n.push(...n); b.u.push(...t); b.c.push(...c[k]); b.d.push(layer, emit); });
      b.i.push(v + 3, v + 2, v + 1, v + 3, v + 1, v);
    }
    add(g, x = 0, y = 0, z = 0, yaw = 0, s = 1, emit = 0) {
      const b = this.bin(x, z), v = b.p.length / 3, c = Math.cos(yaw), k = Math.sin(yaw);
      for (let i = 0; i < g.pos.length; i += 3) {
        const [a, h, d] = [g.pos[i] * s, g.pos[i + 1] * s, g.pos[i + 2] * s], [e, f, q] = [g.nor[i], g.nor[i + 1], g.nor[i + 2]];
        b.p.push(x + a * c + d * k, y + h, z - a * k + d * c); b.n.push(e * c + q * k, f, -e * k + q * c);
        b.u.push(a * .12 + d * .1, h * .12); b.c.push(g.col[i], g.col[i + 1], g.col[i + 2]); b.d.push(0, emit);
      }
      for (const i of g.idx) b.i.push(i + v);
    }
    build(mat) {
      const G = new THREE.Group();
      for (const b of this.map.values()) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2));
        g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3));
        g.setAttribute('aData', new THREE.Float32BufferAttribute(b.d, 2));
        g.setIndex(b.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(b.i, 1) : new THREE.Uint16BufferAttribute(b.i, 1));
        g.computeBoundingSphere(); G.add(new THREE.Mesh(g, mat));
      }
      this.map.clear(); return G;
    }
  };

  /* 壁を基準にした座標。a=横, y=高さ, d=手前への出っぱり */
  V.frame = (x, z, nx, nz, y = 0) => ({ x, z, y, nx, nz, ux: nz, uz: -nx });
  V.at = (f, a, y, d) => [f.x + f.ux * a + f.nx * d, f.y + y, f.z + f.uz * a + f.nz * d];
  V.box = (M, f, a0, a1, y0, y1, d0, d1, o = {}) => {
    const col = o.col || [1, 1, 1], L = o.layer || 0, e = o.emit || 0, T = o.tile || 12, P = (a, y, d) => V.at(f, a, y, d);
    const ou = o.ou || 0, w = (a1 - a0) / T, h = (y1 - y0) / T, dp = (d1 - d0) / T;
    const N = [f.nx, 0, f.nz], U = [f.ux, 0, f.uz], neg = (v) => v.map((q) => -q);
    const fr = o.front || {};
    M.quad([P(a0, y1, d1), P(a1, y1, d1), P(a1, y0, d1), P(a0, y0, d1)], N, fr.uv || [ou, 0, ou + w, h], fr.col || col, fr.layer ?? L, fr.emit ?? e);
    const sd = o.side || {};
    M.quad([P(a1, y1, d1), P(a1, y1, d0), P(a1, y0, d0), P(a1, y0, d1)], U, sd.uv || [ou, 0, ou + dp, h], sd.col || col, sd.layer ?? L, sd.emit ?? e);
    M.quad([P(a0, y1, d0), P(a0, y1, d1), P(a0, y0, d1), P(a0, y0, d0)], neg(U), sd.uv || [ou, 0, ou + dp, h], sd.col || col, sd.layer ?? L, sd.emit ?? e);
    const tc = o.top || V.mix(col, [.75, .8, 1], .15);
    M.quad([P(a0, y1, d0), P(a1, y1, d0), P(a1, y1, d1), P(a0, y1, d1)], [0, 1, 0], [0, 0, w, dp], tc, 0, o.topEmit ?? (L ? 0 : e));
    if (y0 > .05) M.quad([P(a0, y0, d1), P(a1, y0, d1), P(a1, y0, d0), P(a0, y0, d0)], [0, -1, 0], [0, 0, w, dp], V.mix(col, [.3, .2, .5], .4), 0, L ? 0 : e);
    if (o.back) M.quad([P(a1, y1, d0), P(a0, y1, d0), P(a0, y0, d0), P(a1, y0, d0)], neg(N), fr.uv && o.back === 2 ? fr.uv : [0, 0, w, h], o.back === 2 ? fr.col || col : col, o.back === 2 ? fr.layer ?? L : L, o.back === 2 ? fr.emit ?? e : e);
  };
}
