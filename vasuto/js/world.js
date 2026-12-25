/* world.js — 宵待三番街。大通り、裏路地、駅、公園、見晴らし台 */
{
  const { box, at, frame, mix, hex, tube, blob, join } = V;
  const rnd = V.rng(2026), R = (a, b) => a + rnd() * (b - a), pick = (a) => a[Math.floor(rnd() * a.length)];
  const PAINT = [0x7d7fd6, 0x9a78d0, 0x5f93cf, 0xa878b8, 0x6fa3c8, 0x8a86dc, 0xb08ac4, 0x6c7cc8].map(hex);
  const NC = [[1, .42, .68], [1, .6, .34], [.36, .92, .88], [1, .78, .4], [.74, .55, 1], [.38, .74, 1], [1, .42, .5]];

  /* 歩ける場所（四角の集まり）と、ぶつかる物（円） */
  V.AREA = [[-7.2, 7.2, -61, 80], [-60.5, 72, 5.8, 16.2], [-36.6, -32.4, -39.2, 8], [-36.6, -6, -39.2, -34.8], [-60.5, -45, -5, 27], [45, 72, -9, 30], [-5.6, 5.6, -78, -58], [-15, 15, -95.2, -76.3]];
  V.WALL = [];
  V.walk = (x, z, m = 0) => V.AREA.some((a) => x > a[0] - m && x < a[1] + m && z > a[2] - m && z < a[3] + m);
  V.ground = (x, z) => z > -60 ? 0 : V.clamp((-60 - z) / 16, 0, 1) * 6;
  V.solid = (x, z, r) => V.WALL.push({ x, z, r });

  /* 道しるべ。犬の案内と通行人がたどる */
  const N = V.NODE = { S: [0, 68], M: [0, 38], A: [0, 11], W: [-34.5, 11], ST: [-52, 11], E: [28, 11], PK: [56, 11], O: [0, -14], B: [0, -37], L: [-34.5, -37], K: [-34.5, -14], F: [0, -57], T: [0, -79], TT: [0, -88] };
  const EDGE = ['S-M', 'M-A', 'A-W', 'W-ST', 'A-E', 'E-PK', 'A-O', 'O-B', 'B-L', 'L-K', 'K-W', 'B-F', 'F-T', 'T-TT'].map((e) => e.split('-'));
  V.LINK = {}; for (const [a, b] of EDGE) { (V.LINK[a] ||= []).push(b); (V.LINK[b] ||= []).push(a); }
  V.see = (a, b) => { const n = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / .8) || 1; for (let i = 1; i < n; i++) if (!V.walk(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, .1)) return false; return true; };
  V.route = (a, b) => {
    if (V.see(a, b)) return [b];
    const D = {}, prev = {}, q = Object.keys(N); for (const k of q) D[k] = V.see(a, N[k]) ? Math.hypot(a[0] - N[k][0], a[1] - N[k][1]) : 1e9;
    const left = new Set(q); let best = null, bd = 1e9;
    while (left.size) { let k = null; for (const j of left) if (k === null || D[j] < D[k]) k = j; left.delete(k); if (D[k] > 1e8) break;
      if (V.see(N[k], b)) { const d = D[k] + Math.hypot(b[0] - N[k][0], b[1] - N[k][1]); if (d < bd) { bd = d; best = k; } }
      for (const j of V.LINK[k]) { const d = D[k] + Math.hypot(N[j][0] - N[k][0], N[j][1] - N[k][1]); if (d < D[j]) { D[j] = d; prev[j] = k; } } }
    const p = [b]; while (best) { p.unshift(N[best]); best = prev[best]; } return p;
  };

  const lights = [], foot = [], spill = [], halos = [];
  const glow = (x, z, r, c, k = 1) => lights.push([x, z, r, c, k]);

  const lathe = (pts, col, seg = 12) => tube(pts.map(([r, y]) => ({ c: [0, y, 0], rx: r, rz: r, col })), seg);
  const beam = (a, b, r, col, seg = 5) => tube([{ c: a, rx: r, col }, { c: b, rx: r, col }], seg, { auto: 1, ref: Math.abs(b[1] - a[1]) > Math.abs(a[0] - b[0]) + Math.abs(a[2] - b[2]) ? [1, 0, 0] : [0, 1, 0] });

  const lantern = (M, x, y, z, s = 1, col = [1, .62, .34]) => { M.add(lathe([[.05, .34], [.17, .3], [.25, .1], [.25, -.1], [.17, -.3], [.05, -.34]], col, 10), x, y, z, 0, s, 1.15); M.add(lathe([[.1, .4], [.12, .32]], [.2, .16, .36], 8), x, y, z, 0, s); halos.push([x, y, z, 1.5 * s, col]); };
  const lamp = (M, x, z, dx = 1) => {
    M.add(join([tube([{ c: [0, 0, 0], rx: .14, col: [.26, .24, .5] }, { c: [0, .5, 0], rx: .08, col: [.3, .28, .56] }, { c: [0, 4.2, 0], rx: .05, col: [.34, .36, .66] }], 7), beam([0, 4.15, 0], [dx * .95, 4.5, 0], .04, [.34, .36, .66])]), x, 0, z);
    M.add(blob([dx * .95, 4.32, 0], [.24, .15, .24], [1, .86, .62], null, { seg: 9 }), x, 0, z, 0, 1, 1.5); glow(x + dx * .9, z, 6, [1, .72, .5], .8); halos.push([x + dx * .95, 4.25, z, 2.6, [1, .8, .58]]); V.solid(x, z, .25);
  };
  const plant = (M, x, z, s = 1, y = 0) => { const p = [lathe([[.2, 0], [.3, .42], [.24, .42]], [.42, .36, .62], 9)]; for (let i = 0; i < 9; i++) p.push(blob([R(-.24, .24), .55 + R(0, .5), R(-.24, .24)], R(.13, .24), (t) => mix([.12, .3, .42], [.38, .78, .68], t * .5 + .5), null, { n: 3, seg: 6 })); M.add(join(p), x, y, z, 0, s); };
  const tree = (M, x, z, s = 1, y = 0, pink = false) => {
    const k = [tube([{ c: [0, 0, 0], rx: .3, col: [.3, .2, .42] }, { c: [.06, 1.4, 0], rx: .17, col: [.4, .27, .5] }, { c: [-.05, 3, .1], rx: .12, col: [.44, .3, .52] }], 8)];
    const a = pink ? [.62, .24, .56] : [.1, .28, .46], b = pink ? [1, .72, .82] : [.36, .82, .74];
    for (let i = 0; i < 46; i++) { const t = R(0, 6.28), q = Math.acos(R(-.75, 1)), d = R(.7, 1), c = [Math.sin(q) * Math.cos(t) * 1.9 * d, 3.9 + Math.cos(q) * 1.35 * d, Math.sin(q) * Math.sin(t) * 1.9 * d]; const v = (c[1] - 2.7) / 2.6; k.push(blob(c, R(.42, .72), (h) => mix(a, b, V.clamp(v * .7 + h * .3 + R(-.06, .06), 0, 1)), null, { n: 4, seg: 7 })); }
    M.add(join(k), x, y, z, R(0, 6), s); V.solid(x, z, .5 * s);
  };
  const vending = (M, f, a) => { box(M, f, a, a + .95, 0, 1.9, 0, .7, { col: [.42, .62, .82] }); for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) box(M, f, a + .1 + i * .16, a + .2 + i * .16, 1.62 - j * .32, 1.8 - j * .32, .7, .72, { col: pick(NC), emit: .9 }); box(M, f, a + .07, a + .88, .86, 1.82, .69, .7, { col: [.8, .95, 1], emit: .5 }); const p = at(f, a + .5, 0, 1.2); glow(p[0], p[2], 3, [.6, .9, 1], .8); };

  // まるい未来の車。前は +z
  const carShape = (col) => {
    const X = [1, 0, 0], Y = [0, 1, 0], dk = mix(col, [.12, .08, .3], .55), hi = mix(col, [1, .95, .9], .35), sh = (c, s) => mix(dk, s > .3 ? hi : col, V.clamp(s * .8 + .6, 0, 1));
    const ring = (z, y, rx, ry) => ({ c: [0, y, z], rx, rz: ry, ax: X, az: Y, p: 3.4, col: sh });
    const body = tube([ring(-2.15, .62, .62, .2), ring(-2, .62, .84, .32), ring(-1.2, .63, .94, .37), ring(.3, .6, .95, .35), ring(1.5, .56, .9, .29), ring(2.05, .52, .74, .22), ring(2.18, .5, .5, .13)], 18);
    const g = (c, s) => s > .75 ? mix(col, hi, .5) : mix([.16, .16, .4], [.5, .78, .92], V.clamp(s * .5 + .4 + c * .1, 0, 1));
    const cr = (z, y, rx, ry) => ({ c: [0, y, z], rx, rz: ry, ax: X, az: Y, p: 2.9, col: g });
    const cab = tube([cr(-1.72, .92, .62, .1), cr(-1.2, 1.06, .74, .3), cr(-.3, 1.1, .76, .36), cr(.45, 1.02, .72, .24), cr(1.0, .88, .6, .06)], 16);
    const w = []; for (const s of [-1, 1]) for (const z of [-1.35, 1.32]) w.push(tube([{ c: [s * .72, .34, z], rx: .33, ax: [0, 0, 1], az: Y, col: [.1, .08, .22] }, { c: [s * .95, .34, z], rx: .34, ax: [0, 0, 1], az: Y, col: [.14, .11, .28] }, { c: [s * .97, .34, z], rx: .2, ax: [0, 0, 1], az: Y, col: [.62, .66, .86] }], 12));
    const lt = join([-.58, .58].flatMap((x) => [blob([x, .6, 2.05], [.17, .06, .08], [1, .95, .8], null, { seg: 8 })])), tl = join([tube([{ c: [-.7, .7, -2.1], rx: .035, col: [1, .3, .42] }, { c: [.7, .7, -2.1], rx: .035, col: [1, .3, .42] }], 6, { auto: 1, ref: Y })]);
    return { solid: join([body, cab, w]), front: lt, tail: tl };
  };
  const car = (M, x, z, yaw, col) => { const c = carShape(col); M.add(c.solid, x, 0, z, yaw); M.add(c.front, x, 0, z, yaw, 1, 1.5); M.add(c.tail, x, 0, z, yaw, 1, 1.1); const s = Math.sin(yaw), k = Math.cos(yaw); glow(x + s * 3.4, z + k * 3.4, 3.6, [1, .85, .65], .8); glow(x - s * 2.9, z - k * 2.9, 2, [1, .25, .4], .6); for (const d of [-1.3, 0, 1.3]) V.solid(x + s * d, z + k * d, 1.05); shade.push([x, z, 1.5]); };
  const shade = [];

  let vi = 0, bi = 0, hi = 0;
  /* 建物ひとつ。o.shop=店先番号 / o.low=高さの上限 */
  const building = (M, f, a0, w, o = {}) => {
    const col = pick(PAINT), dk = mix(col, [.14, .1, .34], .55), a1 = a0 + w, H = o.h || R(17, 44), depth = o.depth || 11, tint = (k) => mix(col, [1, .9, 1], k);
    const L = pick([1, 1, 2, 3, 4]), P = at(f, a0 + w / 2, 0, -depth / 2);
    foot.push([f, a0, a1, -depth, 0, H]);
    // 一階：店
    const sh = 4.3, n = Math.max(1, Math.round(w / 5.6)), sw = (w - .7) / n;
    box(M, f, a0, a1, 0, sh + .1, -depth, -.35, { col: dk, layer: 4 });
    for (let i = 0; i < n; i++) {
      const x0 = a0 + .35 + i * sw, k = o.shop != null && i === 0 ? o.shop : Math.floor(R(0, 8)), on = o.closed ? false : rnd() < .86 || o.shop != null, c = NC[(k * 3 + 1) % 7];
      if (on) { M.quad([at(f, x0 + .2, sh - .1, -.3), at(f, x0 + sw - .2, sh - .1, -.3), at(f, x0 + sw - .2, 0, -.3), at(f, x0 + .2, 0, -.3)], [f.nx, 0, f.nz], V.UV['shop' + k], [1, 1, 1], -1); const p = at(f, x0 + sw / 2, 0, 1.6); glow(p[0], p[2], 6, [1, .6, .38], .8); spill.push([at(f, x0 + .5, 0, .1), at(f, x0 + sw - .5, 0, .1), at(f, x0 + sw + .7, 0, 5.4), at(f, x0 - .7, 0, 5.4)]); }
      else { box(M, f, x0 + .2, x0 + sw - .2, 0, sh - .1, -.35, -.25, { col: [.52, .5, .8] }); for (let y = .25; y < sh - .2; y += .28) box(M, f, x0 + .2, x0 + sw - .2, y, y + .05, -.25, -.2, { col: [.34, .3, .6] }); }
      box(M, f, x0 - .18, x0 + .2, 0, sh, -.35, .12, { col: dk }); 
      // 庇
      const ac = pick([[.9, .42, .5], [.32, .62, .78], [.86, .6, .4], [.56, .4, .78], [.3, .5, .72]]), y = 3.15, ln = R(.9, 1.5);
      if (rnd() < .7) { const m = 8; for (let q = 0; q < m; q++) { const x = x0 + .1 + (sw - .2) * q / m, e = x + (sw - .2) / m, cc = q % 2 ? ac : mix(ac, [1, .94, .86], .72); M.quad([at(f, x, y + .55, -.1), at(f, e, y + .55, -.1), at(f, e, y, ln), at(f, x, y, ln)], [f.nx * .5, .86, f.nz * .5], [0, 0, .1, .1], cc, 0, .06); M.quad([at(f, e, y + .5, -.1), at(f, x, y + .5, -.1), at(f, x, y - .02, ln), at(f, e, y - .02, ln)], [0, -1, 0], [0, 0, .1, .1], mix(cc, [1, .5, .5], .4), 0, .32); M.quad([at(f, x, y, ln), at(f, e, y, ln), at(f, e, y - .22, ln), at(f, x, y - .22, ln)], [f.nx, 0, f.nz], [0, 0, .1, .02], cc, 0, .12); } }
      else box(M, f, x0, x0 + sw, 3.05, 3.2, -.3, 1, { col: mix(dk, [1, .6, .7], .25) });
      const id = o.shop != null && i === 0 ? o.shop : on ? k : 8 + (hi++ % 8), hh = Math.min(sw * .16, 1); 
      box(M, f, x0 + .15, x0 + sw - .15, sh - .25, sh - .25 + hh, 0, .42, { col: [.22, .18, .46], front: { uv: V.UV['h' + id], layer: -1, col: [1, 1, 1] } });
      if (rnd() < .4) lantern(M, ...at(f, x0 + sw - .5, 2.5, .75), .8, pick([[1, .55, .34], [1, .74, .4], [1, .5, .6]]));
    }
    // 上：段々に引っこむ
    const h1 = o.flat ? H : H * R(.45, .75), j = R(0, .6);
    box(M, f, a0, a1, sh, h1, -depth, j, { col, layer: L, ou: rnd(), side: { layer: L } });
    box(M, f, a0 - .1, a1 + .1, h1, h1 + .35, -depth, j + .2, { col: tint(.35) });
    if (!o.flat) { const i0 = R(.4, w * .25), i1 = R(.4, w * .25); box(M, f, a0 + i0, a1 - i1, h1, H, -depth, -R(.6, 2), { col: mix(col, pick(PAINT), .5), layer: pick([2, 3, 5]), ou: rnd() }); box(M, f, a0 + i0 + 1, a0 + i0 + 1.2, H, H + R(3, 8), -5, -4.8, { col: dk }); box(M, f, a0 + i0 + .95, a0 + i0 + 1.25, H + 3, H + 3.2, -5.05, -4.75, { col: [1, .4, .5], emit: 1.6 }); }
    // 出っぱりの箱と、映像看板
    const mods = Math.floor(R(2, 5)); let y = R(5.6, 6.6);
    for (let i = 0; i < mods && y < h1 - 4; i++) { const ww = R(2.2, Math.min(4.6, w * .6)), hh = ww * R(.65, .8), x = R(a0 + .2, a1 - ww - .2), d = j + R(.6, 1.9), scr = rnd() < .72, k = bi++ % 4;
      box(M, f, x, x + ww, y, y + hh, j, d, { col: mix(col, [.9, .85, 1], .2), layer: 4, front: scr ? { uv: V.UV['b' + k], layer: -1, col: [1, 1, 1] } : {} });
      box(M, f, x - .08, x + ww + .08, y - .14, y, j, d + .1, { col: scr ? NC[k] : dk, emit: scr ? .9 : 0 });
      if (scr) { const p = at(f, x + ww / 2, 0, 3); glow(p[0], p[2], 7, [[1, .5, .55], [.4, .85, .95], [.85, .5, 1], [1, .6, .4]][k], .55); } y += hh + R(1.2, 4); }
    // たて看板（通りへ突き出す）
    const vs = o.signs ?? (rnd() < .9 ? rnd() < .55 ? 2 : 1 : 0);
    for (let i = 0; i < vs; i++) { const k = o.sign != null && i === 0 ? o.sign : vi++ % 16, s = R(1.15, 1.75), y0 = R(4.7, 7) + i * 5.5, x = i ? a1 - .5 : a0 + .35, d = j + .3; if (y0 + s * 4 > h1 + 2) continue;
      box(M, f, x - .13, x + .13, y0, y0 + s * 4, d, d + s, { col: [.24, .2, .5], side: { uv: V.UV['v' + k], layer: -1, col: [1, 1, 1] } });
      box(M, f, x - .16, x + .16, y0 - .08, y0 + s * 4 + .08, d + s, d + s + .07, { col: NC[k % 7], emit: 1.5 }); box(M, f, x - .04, x + .04, y0 + .5, y0 + .6, j, d, { col: dk }); box(M, f, x - .04, x + .04, y0 + s * 4 - .6, y0 + s * 4 - .5, j, d, { col: dk });
      const p = at(f, x, 0, d + s); glow(p[0], p[2], 5.5, NC[k % 7], .95); halos.push([p[0], y0 + s * 2, p[2], 4.6, NC[k % 7]]); }
    // 室外機と配管
    for (let i = 0; i < 3; i++) if (rnd() < .6) { const x = R(a0 + .5, a1 - 1.4), yy = R(5, h1 - 1); box(M, f, x, x + .9, yy, yy + .6, j, j + .45, { col: [.7, .7, .86] }); }
    if (rnd() < .7) { const x = R(a0 + .3, a1 - .5); box(M, f, x, x + .14, sh, h1, j, j + .16, { col: tint(.2) }); }
    if (rnd() < .5) box(M, f, a0, a1, h1 - .5, h1 - .38, j, j + .1, { col: pick(NC), emit: 1.3 });
  };
  const row = (M, x, z, nx, nz, len, o = {}) => { const f = frame(x, z, nx, nz); let a = 0, i = 0; while (a < len - 3) { let w = R(7, 11.5); if (len - a - w < 5) w = len - a; building(M, f, a, w, { ...o, ...(o.list?.[i] || {}) }); a += w; i++; } };

  V.buildWorld = (scene) => {
    const M = new V.Mesh(55);
    /* 大通り。x=±8 が建物の線 */

    row(M, -8, 105, 1, 0, 87.5, { list: [{}, {}, {}, { shop: 7 }, {}, { shop: 1, sign: 6 }] }); // 西側・南
    row(M, 8, 17.5, -1, 0, 87.5, { list: [{ shop: 5, sign: 5 }, {}, { shop: 3, sign: 3 }] });
    row(M, -8, 4.5, 1, 0, 38, { list: [{ shop: 6, sign: 1 }, {}, { shop: 2, sign: 0 }] });
    row(M, -8, -40.5, 1, 0, 35, { h: 16 });
    row(M, 8, -75.5, -1, 0, 80, { list: [{ h: 15 }, { h: 18 }, {}, { shop: 3 }, {}, { shop: 4, sign: 4 }] });
    /* 横の通り z=5〜17 */
    row(M, -20, 4.5, 0, 1, 11, {}); row(M, -31.5, 4.5, 0, 1, 11, {}); row(M, -45, 4.5, 0, 1, 7.5, { depth: 7 });
    row(M, 44, 17.5, 0, -1, 35, {}); row(M, -9, 17.5, 0, -1, 35, {}); row(M, 9, 4.5, 0, 1, 35, {});
    /* 裏路地。低く、木の色 */
    { const alley = (x, nx, z0, len) => { const f = frame(x, z0, nx, 0); let a = 0, i = 0; while (a < len - 2) { let w = Math.min(R(5, 7), len - a); if (len - a - w < 3) w = len - a; const H = R(6.5, 11), c = pick([[.86, .66, .72], [.72, .6, .84], [.9, .7, .62]]); foot.push([f, a, a + w, -6, 0, H]);
        box(M, f, a, a + w, 0, H, -6, 0, { col: c, layer: rnd() < .6 ? 6 : 1 }); const k = nx < 0 && i === 3 ? 0 : pick([1, 5, 6, 7, 2]), lit = i % 2 === 1;
        if (lit) { M.quad([at(f, a + .3, 3, .05), at(f, a + w - .3, 3, .05), at(f, a + w - .3, 0, .05), at(f, a + .3, 0, .05)], [nx, 0, 0], V.UV['shop' + k], [1, 1, 1], -1); const p = at(f, a + w / 2, 0, 1); glow(p[0], p[2], 5, [1, .62, .38], 1); box(M, f, a + .4, a + w - .4, 3.1, 3.85, .05, .3, { col: [.3, .2, .42], front: { uv: V.UV['h' + k], layer: -1, col: [1, 1, 1] } }); lantern(M, ...at(f, a + .5, 2.4, .5), 1); lantern(M, ...at(f, a + w - .5, 2.4, .5), 1);
          if (k === 0 && nx < 0) V.RAMUNE = at(f, a + w / 2, 0, .9); }
        else { box(M, f, a + 1, a + 2.1, 0, 2.2, 0, .06, { col: [.42, .3, .5] }); box(M, f, a + 3, a + 4.2, 1.2, 2.3, 0, .06, { col: [1, .8, .56], emit: .7 }); plant(M, ...((p) => [p[0], p[2]])(at(f, a + 2.8, 0, .4)), .8); }
        box(M, f, a, a + w, 3.95, 4.1, 0, .9, { col: [.4, .32, .6], layer: 7 }); box(M, f, a + 1, a + w - 1, 5.2, 6.4, 0, .5, { col: [.52, .42, .66], layer: 6 }); box(M, f, a + 1.2, a + 2.4, 5.4, 6.2, .5, .53, { col: pick([[1, .82, .55], [.6, .9, .95]]), emit: .8 }); a += w; i++; } };
      alley(-37.2, 1, 4.5, 38.5); alley(-31.8, -1, -33.8, 38.3);
      const ff = frame(-37.2, -39.8, 0, 1); let q = frame(-37.2, -39.8, 0, 1); box(M, ff, 0, 29.2, 0, 12, -6, 0, { col: [.6, .52, .84], layer: 1 }); box(M, ff, 0, 29.2, 3.4, 3.6, 0, .8, { col: [.4, .32, .6], layer: 7 }); foot.push([ff, 0, 29.2, -6, 0, 12]);
      const gg = frame(-8, -34.2, 0, -1); box(M, gg, 0, 23.8, 0, 13, -6, 0, { col: [.66, .5, .8], layer: 1 }); foot.push([gg, 0, 23.8, -6, 0, 13]); for (let i = 0; i < 4; i++) { box(M, gg, 2 + i * 5.6, 3.3 + i * 5.6, 1.1, 2.3, 0, .06, { col: [1, .8, .56], emit: .7 }); lantern(M, ...at(ff, 4 + i * 6, 2.6, .5)); const p = at(ff, 4 + i * 6, 0, 1.5); glow(p[0], p[2], 4.5, [1, .55, .35], .9); }
      for (let i = 0; i < 6; i++) { const z = 1 - i * 6.6; M.add(join([0, 1, 2, 3, 4, 5].map((k) => { const t = k / 6, s = (k + 1) / 6, y = (v) => 4.9 - Math.sin(v * Math.PI) * .7; return beam([-37 + t * 5, y(t), 0], [-37 + s * 5, y(s), 0], .018, [.2, .15, .35], 4); })), 0, 0, z); for (const t of [.25, .5, .75]) lantern(M, -37 + t * 5, 4.55 - Math.sin(t * Math.PI) * .7, z, .62, pick([[1, .55, .36], [1, .72, .4], [1, .48, .6]])); glow(-34.5, z, 4, [1, .5, .42], .45); }
      // ラムネ屋の台
      const [rx, , rz] = V.RAMUNE; const rf = frame(-31.8, rz - 1.8, -1, 0); box(M, rf, .2, 2.4, 0, .8, .1, .8, { col: [.6, .42, .52], layer: 6 }); for (let i = 0; i < 9; i++) M.add(lathe([[.05, 0], [.055, .14], [.03, .2], [.035, .27]], [.5, .92, .95], 7), -31.8 - .25 - (i % 3) * .2, .8, rz - 1.4 + Math.floor(i / 3) * .3, 0, 1, .5); V.solid(-31.9, rz - .5, .9);
    }
    /* 駅前（西） */
    { const f = frame(-62, 28, 1, 0); // ホーム側から東を向く駅舎
      box(M, f, 4, 13, 0, 4.4, -2.6, 0, { col: [1, .84, .8], layer: 6 }); foot.push([f, 4, 13, -2.6, 0, 6]);
      M.quad([at(f, 4.4, 3, .04), at(f, 8.2, 3, .04), at(f, 8.2, 0, .04), at(f, 4.4, 0, .04)], [1, 0, 0], V.UV.shop1, [1, 1, 1], -1); box(M, f, 9, 12.2, .9, 2.9, 0, .06, { col: [1, .82, .56], emit: .85 }); for (let i = 1; i < 4; i++) box(M, f, 9 + i * .8 - .04, 9 + i * .8 + .04, .9, 2.9, .06, .1, { col: [.4, .24, .4] });
      for (const s of [-1, 1]) { const e = s < 0 ? -3.6 : 1.7; M.quad(s > 0 ? [at(f, 3.3, 6.5, -1.2), at(f, 13.7, 6.5, -1.2), at(f, 13.7, 4.1, e), at(f, 3.3, 4.1, e)] : [at(f, 13.7, 6.5, -1.2), at(f, 3.3, 6.5, -1.2), at(f, 3.3, 4.1, e), at(f, 13.7, 4.1, e)], [s * .6, .8, 0], [0, 0, 1, .3], [.5, .42, .78], 7); } M.quad([at(f, 13.7, 4.08, 1.7), at(f, 3.3, 4.08, 1.7), at(f, 3.3, 4.2, 0), at(f, 13.7, 4.2, 0)], [0, -1, 0], [0, 0, 1, .2], [.8, .5, .5], 6, .1);
      // 時計
      const ck = at(f, 8.6, 5.1, .7); M.add(tube([{ c: [0, 0, 0], rx: .8, ax: [0, 0, 1], az: [0, 1, 0], col: [.3, .24, .5] }, { c: [.3, 0, 0], rx: .8, ax: [0, 0, 1], az: [0, 1, 0], col: [.34, .28, .56] }], 22), ...ck); M.add(tube([{ c: [.31, 0, 0], rx: .66, ax: [0, 0, 1], az: [0, 1, 0], col: [1, .95, .8] }, { c: [.33, 0, 0], rx: .66, ax: [0, 0, 1], az: [0, 1, 0], col: [1, .95, .8] }], 22), ...ck, 0, 1, .55); M.add(join([beam([.36, 0, 0], [.36, .46, .12], .03, [.25, .15, .35]), beam([.36, 0, 0], [.36, -.1, -.34], .04, [.25, .15, .35])]), ...ck); V.CLOCK = ck;
      glow(-59, 19.5, 8, [1, .7, .44], 1.2); glow(-58, 8, 6, [1, .65, .5], .7); lantern(M, ...at(f, 4.2, 3.2, .6)); lantern(M, ...at(f, 12.8, 3.2, .6));
      // 線路、ホーム、柵
      box(M, frame(-62, 60, 1, 0), 0, 32, .0, .5, -1.6, .1, { col: [.7, .6, .8], layer: 7 }); box(M, frame(-62, 15, 1, 0), 0, 50, 0, .5, -1.6, .1, { col: [.7, .6, .8], layer: 7 }); for (const x of [-65.3, -66.7]) box(M, frame(x, 110, 1, 0), 0, 200, 0, .14, -.06, .06, { col: [.7, .8, .95] }); for (let z = -88; z < 110; z += 1.1) box(M, frame(-66, z, 0, 1), -1.1, 1.1, 0, .05, 0, .35, { col: [.4, .3, .46] });
      for (let z = -4; z < 14.6; z += 1.6) { box(M, frame(-61.3, z + 1.6, 1, 0), 0, 1.6, .9, 1, -.04, .04, { col: [.9, .8, .9] }); box(M, frame(-61.3, z + .06, 1, 0), 0, .1, 0, 1, -.05, .05, { col: [.8, .7, .86] }); }
      // 忘れ物の棚とベンチ
      box(M, frame(-61.9, 17.4, 1, 0), 0, 1.7, 0, 1.5, 0, .45, { col: [.62, .42, .5], layer: 6 }); V.SHELF = [-61, 16.6];
      for (const z of [22.6]) box(M, frame(-61.9, z + 2.5, 1, 0), 0, 2.2, .38, .48, .2, .75, { col: [.8, .5, .5], layer: 6 });
      row(M, -72, 60, 1, 0, 130, { h: 0 }); row(M, -45.2, 27.6, 0, -1, 18, { depth: 6 }); row(M, -63, -5.6, 0, 1, 18, { depth: 6 });
      lamp(M, -46.5, 20, -1); lamp(M, -46.5, 1, -1); plant(M, -48, 26, 1.3); plant(M, -59, 26, 1.2); tree(M, -47.4, -2.6, .85);
      box(M, frame(-44.4, 17.5, -1, 0), 0, 10.4, 0, 14, -5, 0, { col: [.62, .56, .86], layer: 1 }); foot.push([frame(-44.4, 17.5, -1, 0), 0, 10.4, -5, 0, 14]); }
    /* 公園（東） */
    { row(M, 73, -10, -1, 0, 41, { h: 24 }); row(M, 44.4, -9.6, 0, 1, 29, { h: 20 }); row(M, 73, 30.6, 0, -1, 29, { h: 20 }); box(M, frame(44.4, 4.6, 1, 0), 0, 14, 0, 12, -5, 0, { col: [.66, .56, .86], layer: 1 }); box(M, frame(44.4, 30.6, 1, 0), 0, 13, 0, 12, -5, 0, { col: [.56, .6, .86], layer: 1 }); foot.push([frame(44.4, 4.6, 1, 0), 0, 14, -5, 0, 12], [frame(44.4, 30.6, 1, 0), 0, 13, -5, 0, 12]);
      tree(M, 67, -4.5, 1.5, 0, true); tree(M, 50, -6, 1.15); tree(M, 69, 25, 1.35); tree(M, 49, 26.5, 1.2, 0, true); tree(M, 69.5, 6, 1);
      // ぶらんこ
      const s = [.86, .5, .56]; const sw = [beam([-2.2, 0, -.8], [-2.2, 2.6, 0], .06, s), beam([-2.2, 0, .8], [-2.2, 2.6, 0], .06, s), beam([2.2, 0, -.8], [2.2, 2.6, 0], .06, s), beam([2.2, 0, .8], [2.2, 2.6, 0], .06, s), beam([-2.3, 2.6, 0], [2.3, 2.6, 0], .06, s)]; for (const x of [-1, 1]) sw.push(beam([x - .25, .55, 0], [x - .25, 2.6, 0], .015, [.8, .8, .95], 4), beam([x + .25, .55, 0], [x + .25, 2.6, 0], .015, [.8, .8, .95], 4)); M.add(join(sw), 60, 0, -4.5); for (const x of [59, 61]) box(M, frame(x, -4.5, 0, 1), -.32, .32, .48, .55, -.14, .14, { col: [.5, .7, .85] }); V.solid(57.8, -4.5, .5); V.solid(62.2, -4.5, .5); V.SWING = [60, 0, -4.5];
      // 公衆電話
      const pf = frame(66, 17.5, -1, 0); V.PHONE = [66, 17.5]; for (const [a, d] of [[-.55, -.55], [.45, -.55], [-.55, .45], [.45, .45]]) box(M, pf, a, a + .1, 0, 2.4, d, d + .1, { col: [.32, .74, .74] }); box(M, pf, -.6, .6, 2.4, 2.7, -.6, .6, { col: [.36, .8, .78], emit: .2 }); box(M, pf, -.5, .5, 2.34, 2.4, -.5, .5, { col: [.85, 1, .95], emit: 1.6 }); box(M, pf, -.5, .5, .05, 2.36, -.52, -.48, { col: [.6, .92, .94], emit: .42 }); box(M, pf, -.3, .3, .9, 1.7, -.48, -.2, { col: [.3, .75, .6], emit: .25 }); box(M, pf, -.24, -.14, 1.1, 1.62, -.2, -.1, { col: [.14, .3, .32] }); V.solid(66, 17.5, .75); glow(64.6, 17.5, 5.5, [.45, 1, .9], 1.3);
      for (const [x, z, y] of [[52, 1.5, 0], [56, 26, 0]]) { box(M, frame(x, z, 0, 1), -1, 1, .4, .5, -.25, .25, { col: [.86, .6, .56], layer: 6 }); box(M, frame(x, z, 0, 1), -1, 1, .62, .95, -.3, -.24, { col: [.86, .6, .56], layer: 6 }); for (const a of [-.8, .7]) box(M, frame(x, z, 0, 1), a, a + .1, 0, .42, -.2, .2, { col: [.3, .3, .55] }); V.solid(x, z, .7); }
      lamp(M, 47.5, 3.5); lamp(M, 58, 28.5, 1); lamp(M, 70, 13, -1); }
    /* 階段と見晴らし台 */
    { const f = frame(-6, -60, 0, 1); for (let i = 0; i < 32; i++) { const d = -i * .5; box(M, f, 0, 12, i * .1875 - .3, (i + 1) * .1875 - .09, d - .5, d, { col: i % 2 ? [.86, .8, 1] : [.78, .72, .95], layer: 7 }); }
      for (const s of [-1, 1]) { const g = frame(s * 6 - .35, -60, 0, 1); for (let i = 0; i < 8; i++) { box(M, g, 0, .7, 0, (i + 1) * .75 + .75, -(i + 1) * 2, -i * 2, { col: [.62, .56, .86], layer: 7 }); if (i % 2) { const y = (i + 1) * .75 + .75; lantern(M, s * 6, y + .42, -61 - i * 2, 1.1, [1, .74, .46]); glow(s * 5, -61 - i * 2, 4.5, [1, .66, .46], .9); } else plant(M, s * 6, -61 - i * 2, .75, (i + 1) * .75 + .75); } }
      const t = frame(-17, -76, 0, 1); box(M, t, 0, 34, -18, 5.94, -20.5, 0, { col: [.66, .6, .88], layer: 7 });
      for (const [x, z, n, l] of [[-16, -96, [0, 1], 32], [-15.8, -76.4, [1, 0], 19.6], [15.8, -96, [-1, 0], 19.6]]) { const g = frame(x, z, n[0], n[1], 6); box(M, g, 0, l, .98, 1.08, -.05, .05, { col: [.86, .84, 1] }); box(M, g, 0, l, .5, .54, -.02, .02, { col: [.6, .6, .85] }); for (let a = 0; a <= l; a += 1.63) { box(M, g, a - .04, a + .04, 0, 1, -.04, .04, { col: [.62, .6, .86] }); } }
      box(M, frame(-16, -76.4, 0, 1, 6), 0, 9.6, 0, 1.1, -.25, .1, { col: [.7, .62, .9], layer: 7 }); box(M, frame(6.4, -76.4, 0, 1, 6), 0, 9.6, 0, 1.1, -.25, .1, { col: [.7, .62, .9], layer: 7 });
      // 約束のベンチ
      const bf = frame(0, -91.8, 0, -1, 6); V.BENCH = [0, -91.8]; box(M, bf, -1.35, 1.35, .4, .5, -.25, .28, { col: [.95, .66, .58], layer: 6 }); box(M, bf, -1.35, 1.35, .68, 1, -.34, -.27, { col: [.95, .66, .58], layer: 6 }); for (const a of [-1.2, 1.1]) { box(M, bf, a, a + .1, 0, 1, -.36, -.26, { col: [.34, .32, .6] }); box(M, bf, a, a + .1, 0, .42, .12, .22, { col: [.34, .32, .6] }); } V.solid(-.8, -91.8, .5); V.solid(.0, -91.8, .5); V.solid(.8, -91.8, .5);
      tree(M, -11, -90, 1.5, 6, true); tree(M, 12, -80.5, 1.1, 6); lamp2(M, 5, -92.5); lamp2(M, -5, -81); 
      M.add(join([beam([0, 0, 0], [0, 1.15, 0], .06, [.4, .5, .75]), tube([{ c: [0, 1.2, .3], rx: .1, col: [.4, .8, .85] }, { c: [0, 1.35, -.45], rx: .15, col: [.5, .9, .9] }], 9, { auto: 1, ref: [1, 0, 0] })]), 9, 6, -94); V.solid(9, -94, .4); V.SCOPE = [9, -94]; }
    function lamp2(M, x, z) { M.add(join([tube([{ c: [0, 0, 0], rx: .12, col: [.3, .28, .56] }, { c: [0, 2.6, 0], rx: .05, col: [.36, .36, .66] }], 7)]), x, 6, z); lantern(M, x, 8.75, z, 1.2, [1, .82, .56]); glow(x, z, 6.5, [1, .74, .5], 1.1); V.solid(x, z, .25); }
    /* 通りの家具 */
    for (const z of [62, 40, 24, -8, -28, -50]) { lamp(M, -5.6, z, 1); lamp(M, 5.6, z - 7, -1); }
    for (const [x, z, y, c] of [[-4.3, 52, 0, [.86, .3, .42]], [4.4, 47, Math.PI, [.96, .62, .28]], [4.4, 29, Math.PI, [.42, .5, .82]], [-4.4, -19, 0, [.94, .58, .32]], [4.4, -30, Math.PI, [.68, .34, .7]], [-4.3, -47, 0, [.36, .66, .74]], [24, 14.6, -1.57, [.96, .66, .32]], [-20, 7.4, 1.57, [.8, .34, .5]], [36, 7.4, 1.57, [.4, .56, .84]]]) car(M, x, z, y, c);
    for (const [x, z, nx, nz] of [[-7.9, 34, 1, 0], [7.9, 58, -1, 0], [-7.9, -10, 1, 0], [-14, 17.3, 0, -1], [7.9, -48, -1, 0]]) vending(M, frame(x, z, nx, nz), 0);
    for (let i = 0; i < 26; i++) { const s = rnd() < .5 ? -1 : 1, z = R(-56, 76); if (z > 3 && z < 19 || s < 0 && z < -32 && z > -42) continue; plant(M, s * R(7, 7.4), z, R(.7, 1.1)); }
    for (const x of [-26, -14, 14, 26, 38]) { lamp(M, x, 16.4, x > 0 ? -.01 : .01); }
    // 縁石と、通りのレール
    for (const s of [-1, 1]) for (const [a, b] of [[-59, 5], [17, 100]]) box(M, frame(s * 5.1, b, 1, 0), 0, b - a, 0, .09, -.12, .12, { col: [.86, .8, .98] });
    for (const x of [-1.4, -.7, .7, 1.4]) box(M, frame(x, 110, 1, 0), 0, 170, 0, .022, -.035, .035, { col: [.62, .8, .95], emit: .12 });
    // 空の軌道
    box(M, frame(-72, 11.6, 0, 1), 0, 146, 17, 17.7, -1.2, 0, { col: [.6, .62, .9], layer: 4 }); box(M, frame(-72, 11.6, 0, 1), 0, 146, 17.2, 17.3, 0, .05, { col: [.4, .95, .95], emit: 1.2 }); for (const x of [-40, -10.5, 10.5, 40]) { box(M, frame(x, 11.5, 0, 1), -.45, .45, 0, 17, -.9, 0, { col: [.56, .56, .86], layer: 4 }); V.solid(x, 11, .85); }
    // 電線と提灯
    for (let i = 0; i < 9; i++) { const z = 70 - i * 13.5; if (z > 2 && z < 20) continue; const h = R(7, 10), g = []; for (let k = 0; k < 10; k++) { const p = (t) => [-8 + t * 16, h - Math.sin(t * Math.PI) * 1.2, t * 1.5]; g.push(beam(p(k / 10), p((k + 1) / 10), .025, [.16, .12, .34], 4)); } M.add(join(g), 0, 0, z); if (i % 2) for (const t of [.2, .35, .5, .65, .8]) lantern(M, -8 + t * 16, h - Math.sin(t * Math.PI) * 1.2 - .36, z + t * 1.5, .7, pick(NC)); }
    scene.add(M.build(V.worldMat));

    /* 遠くの街。霧にとける影 */
    const Fm = new V.Mesh(0), tower = (x, z, w, h, y = 0) => { const f = frame(x - w / 2, z, 0, 1, y), c = mix(pick(PAINT), [.55, .7, .95], .35); box(Fm, f, 0, w, 0, h, -w, 0, { col: c, layer: 5, tile: 16, ou: rnd(), back: 1 }); if (rnd() < .5) box(Fm, f, w * .2, w * .8, h, h * 1.25, -w * .8, -w * .2, { col: c, layer: 5, tile: 16, back: 1 }); if (rnd() < .3) box(Fm, f, w * .47, w * .53, h * .95, h * 1.55, -w * .53, -w * .47, { col: c, back: 1 }); if (rnd() < .35) box(Fm, f, w * .1, w * .9, h * .6, h * .6 + .5, 0, .3, { col: pick(NC), emit: 1.4 }); };
    for (let x = -30; x > -190; x -= R(12, 19)) for (let z = -40; z < 130; z += R(16, 24)) if (x < -84 || (z < -48 && x < -24) || (z > 36 && x > -58 && x < -24)) tower(x, z, R(8, 13), R(26, 74));
    for (let x = 26; x < 190; x += R(12, 19)) for (let z = -55; z < 130; z += R(16, 24)) if (x > 88 || z > 46 || z < -26) tower(x, z, R(8, 13), R(26, 74));
    for (let x = -60; x < 70; x += 13) tower(x, 132 + R(0, 20), R(9, 14), R(30, 90)); 
    for (let z = -112; z > -420; z -= 15) for (let x = -230; x < 230; x += R(13, 20)) { const e = Math.abs(x) / 70, far = (-z - 112) / 300; const h = R(8, 17) + (Math.abs(x) > 34 + far * 26 ? R(0, 1) ** 2 * 62 * Math.min(1.4, e) : 0); tower(x + R(-3, 3), z, R(8, 13), h + 5 + (-z - 112) * .02, -12); }
    tower(-46, -330, 20, 150, -18); tower(58, -370, 22, 175, -18); tower(-92, -260, 16, 120, -18);
    scene.add(Fm.build(V.worldMat));

    // 地面
    const gnd = (x0, x1, z0, z1, y) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, V.groundMat); m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); scene.add(m); V.eng.noMirror.push(m); };
    gnd(-200, 200, -60.2, 160, 0); gnd(-17, 17, -96.5, -76, 6); gnd(-260, 260, -440, -97, -12);
    const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), V.skyMat); sky.frustumCulled = false; sky.renderOrder = 9; scene.add(sky);

    bake(); air(scene);
    V.movers(scene);
  };

  // 灯りのまわりの空気。にじむ光の玉を一度に描く
  const air = (scene) => { const G = new THREE.BufferGeometry(), p = [], c = []; for (const [x, y, z, r, col] of halos) { p.push(x, y, z); c.push(...col, r); } G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('aC', new THREE.Float32BufferAttribute(c, 4)); V.haloPx = { value: 1000 };
    const m = new THREE.Points(G, V.mat(`attribute vec4 aC; uniform float uH,uNeon,uSpirit,uWet; varying vec4 vC; void main(){ vec4 q=viewMatrix*vec4(position,1.); q.xyz*=1.-.5/max(-q.z,1.); gl_Position=projectionMatrix*q; float L=-q.z; gl_PointSize=min(uH*aC.a/L,uH*.5); vC=vec4(aC.rgb,(.1+.08*uWet)*uNeon*(1.-uSpirit*.85)*smoothstep(1.,6.,L)*smoothstep(130.,20.,L)); }`, `varying vec4 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=max(0.,1.-d); gl_FragColor=vec4(vC.rgb*a*a*(1.+a*1.4)*vC.a,1.); }`, { uniforms: { uH: V.haloPx }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.frustumCulled = false; m.renderOrder = 15; scene.add(m); V.eng.noMirror.push(m); };

  // 灯りの色を床に焼きこむ・建物の影を焼きこむ
  const bake = () => {
    const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.globalCompositeOperation = 'lighter'; const k = n / 200;
    for (const P of spill) { const p = P.map(([x, , z]) => [(x + 100) * k, (z + 110) * k]), m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], a = m(p[0], p[1]), b = m(p[2], p[3]), h = g.createLinearGradient(...a, ...b); h.addColorStop(0, 'rgba(255,176,100,.62)'); h.addColorStop(.45, 'rgba(255,130,90,.26)'); h.addColorStop(1, 'rgba(255,90,110,0)'); g.fillStyle = h; g.beginPath(); p.forEach((q) => g.lineTo(...q)); g.fill(); }
    for (const [x, z, r, col, i] of lights) { const X = (x + 100) * k, Y = (z + 110) * k, q = r * k, a = g.createRadialGradient(X, Y, 0, X, Y, q), s = (v) => `rgba(${col.map((e) => Math.round(e * 255)).join()},${v * i * .62})`; a.addColorStop(0, s(1)); a.addColorStop(.35, s(.5)); a.addColorStop(.7, s(.14)); a.addColorStop(1, s(0)); g.fillStyle = a; g.fillRect(X - q, Y - q, q * 2, q * 2); }
    const px = g.getImageData(0, 0, n, n).data; V.lightAt = (x, z) => { const i = (V.clamp((z + 110) * k, 0, n - 1) | 0) * n + (V.clamp((x + 100) * k, 0, n - 1) | 0); return [px[i * 4] / 255, px[i * 4 + 1] / 255, px[i * 4 + 2] / 255]; };
    const t = V.U.uLight.value = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
    const m = 1024, s = document.createElement('canvas'); s.width = s.height = m; const e = s.getContext('2d'), q = m / 200, hull = (P) => { P.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), h = (L) => { const r = []; for (const p of L) { while (r.length > 1 && cr(r[r.length - 2], r[r.length - 1], p) <= 0) r.pop(); r.push(p); } r.pop(); return r; }; return [...h(P), ...h([...P].reverse())]; };
    e.fillStyle = '#000'; e.fillRect(0, 0, m, m); e.globalCompositeOperation = 'lighten';
    for (const [pal, col] of [['day', '#f00'], ['dusk', '#0f0']]) { const d = V.PAL[pal].sunDir; e.fillStyle = col; for (const [f, a0, a1, d0, d1, H] of foot) { const P = []; for (const a of [a0, a1]) for (const w of [d0, d1]) { const p = at(f, a, 0, w); P.push([p[0], p[2]], [p[0] - d.x / d.y * H, p[2] - d.z / d.y * H]); } e.beginPath(); for (const p of hull(P)) e.lineTo((p[0] + 100) * q, (p[1] + 110) * q); e.fill(); } }
    for (const [f, a0, a1] of foot) { const p = at(f, a0, 0, 0), r = at(f, a1, 0, 0); for (let i = 5; i > 0; i--) { e.strokeStyle = `rgb(0,0,${50 * (6 - i)})`; e.lineWidth = i * .7 * q; e.beginPath(); e.moveTo((p[0] + 100) * q, (p[2] + 110) * q); e.lineTo((r[0] + 100) * q, (r[2] + 110) * q); e.stroke(); } }
    for (const [x, z, r] of shade) for (let i = 4; i > 0; i--) { e.fillStyle = `rgb(0,0,${60 * (5 - i)})`; e.beginPath(); e.arc((x + 100) * q, (z + 110) * q, r * q * (.6 + i * .16), 0, 7); e.fill(); }
    const t2 = V.U.uShade.value = new THREE.CanvasTexture(s); t2.flipY = false; t2.colorSpace = THREE.NoColorSpace;
  };

  // 動くもの：古い電車と、空の列車
  V.movers = (scene) => {
    const mk = (fn) => { const M = new V.Mesh(0); fn(M); const g = M.build(V.worldMat); scene.add(g); return g; };
    const tr = mk((M) => { const f = frame(1.35, 8, 1, 0); box(M, f, 0, 16, .5, 1.6, -2.7, 0, { col: [.36, .62, .66], back: 1 }); box(M, f, 0, 16, 1.6, 3.2, -2.7, 0, { col: [1, .9, .76], back: 1 }); box(M, f, -.1, 16.1, 3.2, 3.5, -2.8, .1, { col: [.55, .5, .76] }); for (let i = 0; i < 7; i++) { box(M, f, .9 + i * 2.1, 2.5 + i * 2.1, 1.75, 2.85, 0, .04, { col: [1, .84, .56], emit: 1 }); } for (const z of [8.02, -8.02]) { const g = frame(-1.35 * Math.sign(z), z, 0, Math.sign(z)); box(M, g, .3, 2.4, 1.8, 2.9, 0, .04, { col: [.7, .92, .96], emit: .6 }); box(M, g, .3, .7, .9, 1.2, 0, .06, { col: [1, .95, .75], emit: 1.8 }); box(M, g, 2, 2.4, .9, 1.2, 0, .06, { col: [1, .95, .75], emit: 1.8 }); } });
    const sk = mk((M) => { const X = [0, 1, 0], Z = [0, 0, 1], r = (x, s) => ({ c: [x, 0, 0], rx: 1.3 * s, rz: 1.15 * s, ax: X, az: Z, p: 3, col: (a) => a > .5 ? [.86, .84, 1] : a < -.6 ? [.34, .3, .62] : [.62, .62, .92] }); M.add(tube([r(-13, .3), r(-12, .8), r(-10, 1), r(10, 1), r(12, .8), r(13, .3)], 16), 0, 0, 0); for (const s of [-1, 1]) box(M, frame(s < 0 ? 9.6 : -9.6, s * 1.12, 0, s), 0, 19.2, .1, .75, -.05, .05, { col: [1, .86, .6], emit: 1.1 }); });
    tr.position.set(-66, 0, 200); sk.position.set(-300, 19.2, 11);
    let t = 20; V.trainNow = () => { t = 0; };
    V.stepMovers = (dt) => { t += dt; const c = t % 64; let z = c < 14 ? 190 - 176 * V.smooth(0, 1, 1 - (1 - c / 14) ** 2) : c < 26 ? 14 : 14 - ((c - 26) ** 2) * .9; tr.position.z = z; tr.visible = z > -190; const s = (t * 14) % 700; sk.position.x = s - 350; sk.visible = Math.abs(sk.position.x) < 130; };
  };
}
