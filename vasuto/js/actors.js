/* actors.js — ユキ、モク、街の人、面影、怨霊 */
{
  const { tube, blob, join, mix, hex, clamp } = V, U = V.U;
  const TAU = Math.PI * 2;

  /* ---- 塗りと線 ---- */
  const vs = `#include <common>
  #include <skinning_pars_vertex>
  attribute vec3 color; attribute vec2 aSway; uniform vec3 uHair; uniform float uTime,uLine; varying vec3 vC,vN,vW; varying float vY;
  void main(){ vC=color; vec3 objectNormal=normal; vec3 transformed=position;
    #ifdef USE_SKINNING
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <skinning_vertex>
    #endif
    float w=aSway.x; vec3 s=uHair*w*w; float e=.6+length(uHair)*1.6;
    s+=vec3(sin(uTime*1.9+aSway.y+w*4.),.35*cos(uTime*1.5+aSway.y*1.7+w*3.),.7*sin(uTime*1.6+aSway.y*2.3+w*4.))*w*w*.045*e; transformed+=s;
    vec4 wp=modelMatrix*vec4(transformed,1.); vN=normalize(mat3(modelMatrix)*objectNormal); vY=position.y;
    if(uLine>0.){ float L=length(cameraPosition-wp.xyz); wp.xyz+=vN*(uLine*(.55+L*.16)); }
    vW=wp.xyz; gl_Position=projectionMatrix*viewMatrix*wp; }`;
  const fs = V.LIB + `varying vec3 vC,vN,vW; varying float vY; uniform float uLine,uGhost,uSelf; uniform vec3 uGC;
  float bay(vec2 p){ return fract(52.98*fract(dot(floor(p),vec2(.0671,.00583)))); }
  void main(){ if(vW.y<uClip) discard; vec3 n=normalize(vN), v=normalize(cameraPosition-vW);
    if(uGhost>0.){ float f=pow(1.-abs(dot(n,v)),1.6); float a=uGhost*(.74+.3*f)*(.86+.14*sin(vW.y*22.-uTime*2.)); if(bay(gl_FragCoord.xy)>a) discard; gl_FragColor=vec4(uGC*(.82+f*.9)*(.35+.85*vC),1.); return; }
    if(uLine>0.){ gl_FragColor=vec4(fogged(vec3(.09,.06,.21)+vC*.09,vW,cameraPosition),1.); return; }
    vec4 br=texture2D(uBrush,vec2(vW.x+vW.z,vW.y)*.55); float st=br.r-.5;
    vec3 sd=normalize(cross(vec3(0.,1.,0.),v)); vec3 key=normalize(v*.62+vec3(0.,.62,0.)-sd*.5); float d=dot(n,key)*.5+.5+st*.16; float t=smoothstep(.44,.6,d); float t2=smoothstep(.74,.86,d);
    vec3 am=mix(uLo,uHi,.5+.45*n.y); vec3 po=pool(vW.xz+n.xz*.8);
    vec3 dark=vC*(am*.5+vec3(.14,.11,.25)), lite=vC*(am*.3+vec3(.42)+uSun*.32+po*.16);
    vec3 c=mix(dark,lite,t)+vC*t2*.09; 
    float rim=pow(1.-max(dot(n,v),0.),2.6); vec3 rc=mix(po*1.3+uGlow*.25,uMid*.95,smoothstep(-.3,.5,n.x*v.z-n.z*v.x)); c+=rc*rim*(.5+.2*uNeon); vec3 md=normalize(vec3(0.,.42,-1.)); float bk=smoothstep(.15,.95,dot(-v,normalize(vec3(md.x,0.,md.z)))); float e2=smoothstep(.52,.78,1.-max(dot(n,v),0.)); c+=mix(uGlow,uMid*1.15+.18,.35+.65*smoothstep(-.1,.7,n.y))*e2*bk*(.34+.3*uMoon); c+=uSun*rim*max(dot(n,uSunDir),0.)*1.1;
    c+=vC*uSelf*uSpirit;
    c=fogged(c,vW,cameraPosition); gl_FragColor=vec4(uSelf>0.?c:spirit(c),1.); }`;

  const toMesh = (g, bones, o = {}) => {
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(g.pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(g.nor, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(g.col, 3)); G.setAttribute('aSway', new THREE.Float32BufferAttribute(g.sway, 2));
    const si = [], sw = []; for (let i = 0; i < g.bone.length; i += 3) { si.push(g.bone[i], g.bone[i + 1], 0, 0); sw.push(1 - g.bone[i + 2], g.bone[i + 2], 0, 0); }
    G.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); G.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); G.setIndex(g.idx);
    const hair = { value: new THREE.Vector3() }, self = { value: o.self || 0 }, gh = { value: 0 }, gc = { value: new THREE.Color(1, .86, .62) };
    const mk = (line) => V.mat(vs, fs, { uniforms: { uHair: hair, uLine: { value: line }, uGhost: gh, uSelf: self, uGC: gc }, side: line ? THREE.BackSide : THREE.FrontSide });
    const B = bones.map(([p, x, y, z]) => { const b = new THREE.Bone(); b.userData.p = [x, y, z]; b.userData.par = p; return b; });
    B.forEach((b, i) => { const p = b.userData.par, q = p < 0 ? [0, 0, 0] : B[p].userData.p; b.position.set(b.userData.p[0] - q[0], b.userData.p[1] - q[1], b.userData.p[2] - q[2]); b.userData.r = b.position.clone(); if (p >= 0) B[p].add(b); });
    const grp = new THREE.Group(), m = new THREE.SkinnedMesh(G, mk(0)); m.add(B[0]); grp.add(m); grp.updateMatrixWorld(true); const sk = new THREE.Skeleton(B); m.bind(sk); m.frustumCulled = false; let ln = null;
    if (o.line) { ln = new THREE.SkinnedMesh(G, mk(o.line)); ln.bind(sk, m.bindMatrix); ln.frustumCulled = false; ln.userData.noShadow = true; m.add(ln); V.eng.noMirror.push(ln); }
    grp.userData.cast = true; return { g: grp, m, ln, B, hair: hair.value, ghost: gh, gc: gc.value };
  };

  /* ---- 人 ---- 0腰 1胸 2頭 3左上腕 4左前腕 5右上腕 6右前腕 7左もも 8左すね 9左足 10右もも 11右すね 12右足 */
  const HB = [[-1, 0, .87, 0], [0, 0, 1.0, 0], [1, 0, 1.335, 0], [1, .122, 1.25, 0], [3, .185, 1.04, 0], [1, -.122, 1.25, 0], [5, -.185, 1.04, 0], [0, .068, .83, 0], [7, .072, .46, 0], [8, .075, .08, 0], [0, -.068, .83, 0], [10, -.072, .46, 0], [11, -.075, .08, 0]];
  const SKIN = hex(0xffd2bd);
  const human = (o) => {
    const P = [], J = o.jacket, D = mix(J, [.12, .08, .3], .45), T = o.trim || mix(J, [1, 1, 1], .4), S = o.skin || SKIN, L = o.leg, bt = o.boot, sg = o.lod ? 8 : 14, r = (y, rx, rz, col, b, x = 0, z = 0, p) => ({ c: [x, y, z], rx, rz, col, b, p });
    // 脚
    for (const s of [1, -1]) { const a = s > 0 ? 7 : 10, X = s * .07, bare = o.bare ? S : L;
      P.push(tube([r(.86, .078, .085, bare, [a, 0, .4], X), r(.72, .076, .082, bare, [a, 0, 0], X), r(.56, .062, .066, bare, [a, 0, 0], X * 1.02), r(.5, .056, .06, L, [a, a + 1, .3], X * 1.03), r(.45, .054, .058, L, [a, a + 1, .6], X * 1.03), r(.4, .056, .062, L, [a, a + 1, .92], X * 1.04, -.004), r(.3, .055, .062, L, [a + 1, 0, 0], X * 1.05, -.01), r(.14, .04, .044, L, [a + 1, 0, 0], X * 1.07, -.004)], sg));
      if (o.stripe) for (const y of [.53, .495]) P.push(tube([r(y + .014, .064, .068, o.stripe, [a, a + 1, .15], X * 1.03), r(y - .006, .064, .068, o.stripe, [a, a + 1, .2], X * 1.03)], sg));
      const hi = mix(bt, [1, 1, 1], .4), top = o.boots ?? .3; P.push(tube([r(top + .012, .063, .069, hi, [a + 1, 0, 0], X * 1.05, -.008), r(top - .02, .066, .072, hi, [a + 1, 0, 0], X * 1.05, -.008), r(top - .035, .06, .066, bt, [a + 1, 0, 0], X * 1.05, -.008), r(Math.min(.16, top * .6), .049, .054, bt, [a + 1, 0, 0], X * 1.06, -.004), r(.095, .05, .058, bt, [a + 1, a + 2, .5], X * 1.07, .004)], sg));
      P.push(tube([{ c: [X * 1.08, .062, -.066], rx: .042, rz: .05, ax: [1, 0, 0], az: [0, 1, 0], col: bt, b: [a + 2, 0, 0], p: 2.6 }, { c: [X * 1.08, .062, .0], rx: .052, rz: .055, ax: [1, 0, 0], az: [0, 1, 0], col: bt, b: [a + 2, 0, 0], p: 2.6 }, { c: [X * 1.12, .05, .09], rx: .052, rz: .043, ax: [1, 0, 0], az: [0, 1, 0], col: hi, b: [a + 2, 0, 0], p: 2.6 }, { c: [X * 1.14, .042, .145], rx: .036, rz: .03, ax: [1, 0, 0], az: [0, 1, 0], col: hi, b: [a + 2, 0, 0], p: 2.4 }], sg));
      P.push(tube([{ c: [X * 1.08, .014, -.075], rx: .046, rz: .014, ax: [1, 0, 0], az: [0, 1, 0], col: o.sole || [.95, .92, 1], b: [a + 2, 0, 0], p: 4 }, { c: [X * 1.12, .014, .15], rx: .046, rz: .014, ax: [1, 0, 0], az: [0, 1, 0], col: o.sole || [.95, .92, 1], b: [a + 2, 0, 0], p: 4 }], 10)); }
    // 下半身
    const K = o.bottom, Kd = mix(K, [.1, .06, .28], .4);
    if (o.skirt) { const f = (y, x, z, w) => ({ ...r(y, x, z, (c, s) => (Math.floor((Math.atan2(s, c) + 9) * 4.2) % 2 ? K : Kd), [0, 0, 0]), sw: w }); P.push(tube([f(1.0, .115, .09, 0), f(.93, .145, .118, 0), f(.8, .185, .155, .1), f(o.skirt, .225, .19, .24)], 20, { ph: 2 })); }
    else { P.push(tube([r(1.0, .115, .09, K, [0, 0, 0]), r(.92, .142, .115, K, [0, 0, 0]), r(.82, .142, .115, Kd, [0, 0, 0])], sg)); for (const s of [1, -1]) { const a = s > 0 ? 7 : 10; if (o.shorts) P.push(tube([r(.9, .085, .1, K, [a, 0, .55], s * .07), r(.78, .096, .106, K, [a, 0, .1], s * .076), r(o.shorts, .102, .11, Kd, [a, 0, 0], s * .08), r(o.shorts + .012, .07, .08, Kd, [a, 0, 0], s * .08)], sg)); } }
    // 上着
    const hem = o.coat || .9, tb = [0, 1, .3]; const tor = [r(hem, o.coat ? .19 : .152, o.coat ? .165 : .12, D, o.coat ? [0, 0, 0] : tb), r(hem + .03, o.coat ? .186 : .158, o.coat ? .161 : .126, T, o.coat ? [0, 0, 0] : tb), r(hem + .036, o.coat ? .182 : .157, o.coat ? .157 : .125, J, o.coat ? [0, 0, 0] : tb)]; if (o.coat) tor.push(r(.95, .148, .116, J, [0, 1, .4])); tor.push(r(1.0, .142, .108, J, [0, 1, .7]), r(1.1, .136, .106, J, [1, 0, 0]), r(1.19, .134, .1, J, [1, 0, 0]), r(1.25, .112, .085, J, [1, 0, 0]), r(1.285, .07, .064, J, [1, 0, 0]), r(1.31, .052, .054, T, [1, 0, 0]), r(1.325, .05, .052, T, [1, 0, 0])); if (o.coat) tor.forEach((q, i) => { if (i < 3) q.sw = .16; }); P.push(tube(tor, sg + 2));
    if (o.hood) P.push(tube([{ c: [0, 1.29, -.02], rx: .1, rz: .075, col: T, b: [1, 0, 0] }, { c: [0, 1.31, -.05], rx: .125, rz: .095, col: D, b: [1, 0, 0] }, { c: [0, 1.25, -.09], rx: .118, rz: .075, col: J, b: [1, 0, 0] }, { c: [0, 1.17, -.105], rx: .05, rz: .035, col: D, b: [1, 0, 0] }], 12));
    P.push(tube([r(1.3, .036, .036, S, [1, 0, 0]), r(1.38, .034, .036, S, [2, 0, 0])], 8));
    // 腕
    for (const s of [1, -1]) { const a = s > 0 ? 3 : 5; P.push(tube([r(1.278, .026, .034, J, [1, a, .4], s * .09), r(1.255, .048, .05, J, [a, 1, .3], s * .12), r(1.18, .046, .048, J, [a, 0, 0], s * .143), r(1.07, .045, .048, J, [a, a + 1, .25], s * .17), r(1.02, .044, .047, J, [a, a + 1, .75], s * .187), r(.9, .043, .046, J, [a + 1, 0, 0], s * .196), r(.835, .046, .05, D, [a + 1, 0, 0], s * .2), r(.812, .036, .04, T, [a + 1, 0, 0], s * .2)], sg)); P.push(blob([s * .203, .762, .006], [.028, .054, .036], S, [a + 1, 0, 0], { n: 4, seg: 8 })); }
    // 頭
    const hd = (y, x, z, dz = 0) => r(y, x, z, S, [2, 0, 0], 0, dz); P.push(tube([hd(1.352, .026, .03, .036), hd(1.37, .055, .062, .026), hd(1.41, .083, .09, .012), hd(1.46, .1, .108, .002), hd(1.52, .105, .113, 0), hd(1.57, .096, .104, 0), hd(1.61, .06, .068, 0)], 16)); for (const s of [1, -1]) P.push(blob([s * .101, 1.45, -.004], [.014, .027, .02], S, [2, 0, 0], { n: 3, seg: 6 }));
    P.push(blob([0, 1.428, .1], [.005, .007, .007], S, [2, 0, 0], { n: 3, seg: 5 }));
    // 髪
    const H = o.hair, H2 = o.hair2 || mix(H, [.6, .4, .8], .4), cap = (k = 1) => { const f = (y, x, z, dz, c) => ({ c: [0, y, dz], rx: x * k, rz: z * k, col: (a, b) => { const q = .5 + .5 * Math.sin(Math.atan2(b, a) * 13); return mix(c, H2, q * .28); }, b: [2, 0, 0] }); return tube([f(1.41, .102, .062, -.052, H2), f(1.47, .118, .092, -.036, H), f(1.53, .122, .113, -.017, H), f(1.585, .112, .114, -.006, H), f(1.63, .083, .088, -.004, H), f(1.655, .042, .045, -.004, H)], 20); };
    if (!o.bald) P.push(cap());
    const st = (pts, w, th, ph, b = 2) => { const n = pts.length; return tube(pts.map((p, i) => { const t = i / (n - 1), k = Math.sin(Math.PI * Math.min(1, .28 + t * .72)) ** .7 + .04; return { c: p, rx: w * k, rz: th * k, col: (a, c) => mix(mix(H, H2, V.smooth(.35, 1, t) * .75), H2, c < -.2 ? .35 : a > .8 ? .22 : 0), b: [b, 1, V.smooth(.1, .5, t) * .55], sw: (o.sway ?? 1) * t }; }), 7, { auto: 1, ref: [pts[0][0] * .6, 0, pts[0][2] || -1], ph }); };
    const bang = (n, len) => { for (let i = 0; i < n; i++) { const t = (i / (n - 1) - .5) * 2, x = t * .098, l = len + Math.abs(t) * .045 + (i % 2) * .012; P.push(tube([{ c: [x * .5, 1.632, .045], rx: .02, rz: .012, col: H, b: [2, 0, 0] }, { c: [x * .85, 1.59, .098 - Math.abs(t) * .024], rx: .026, rz: .014, col: H, b: [2, 0, 0] }, { c: [x * 1.06, 1.545, .118 - t * t * .045], rx: .023, rz: .012, col: H, b: [2, 0, 0] }, { c: [x * 1.12, 1.6 - l, .118 - t * t * .045], rx: .005, rz: .004, col: H2, b: [2, 0, 0], sw: .1 }], 6, { auto: 1, ref: [0, 0, 1], ph: i })); } };
    if (o.style === 'long') {
      const R = V.rng(9), ln = o.len || .62; for (let l = 0; l < 3; l++) for (let i = 0; i < 11 - l; i++) { const a = Math.PI * (1.0 + (i + .5) / (11 - l)) , w = Math.abs(Math.cos(a)) > .82, cx = Math.cos(a), cz = Math.sin(a), y0 = 1.6 - l * .045, q = ln * (.78 + R() * .34) * (w ? .84 : 1), sp = .035 + l * .014, wv = (R() - .5) * .08; 
        P.push(st([[cx * .075, y0, cz * .07 - .01], [cx * .118, y0 - .09, cz * .108 - .01], [cx * (.124 + sp * .4), y0 - q * .34, cz * .125 - .018 - l * .008], [cx * (.128 + sp) + wv, y0 - q * .58, cz * .14 - .035 - l * .012], [cx * (.12 + sp) - wv * .6, y0 - q * .82, cz * .15 - .045], [cx * (.07 + sp) + wv * 1.4, y0 - q * 1.08, cz * .15 - .05]], .036 + R() * .014, .02, i * 1.7 + l * 5)); }
      for (const s of [1, -1]) for (let k = 0; k < 2; k++) P.push(st([[s * .07, 1.61, .05 - k * .03], [s * .108, 1.55, .068 - k * .04], [s * .12, 1.44, .062 - k * .04], [s * .127, 1.32, .06 - k * .035], [s * .13, 1.2, .062 - k * .03], [s * .115, 1.06, .07 - k * .03]], .021, .013, s * 3 + k)); bang(9, .078);
    } else if (o.style === 'bun') { P.push(blob([0, 1.63, -.09], .062, (t) => mix(H2, H, t * .5 + .5), [2, 0, 0], { n: 5, seg: 10 })); bang(5, .06); }
    else if (o.style === 'bob') { for (let i = 0; i < 12; i++) { const a = Math.PI * (.93 + i / 11 * 1.14); P.push(st([[Math.cos(a) * .08, 1.6, Math.sin(a) * .08], [Math.cos(a) * .12, 1.52, Math.sin(a) * .115], [Math.cos(a) * .13, 1.42, Math.sin(a) * .125], [Math.cos(a) * .105, 1.33, Math.sin(a) * .11]], .035, .02, i)); } bang(7, .075); }
    else if (o.style === 'short') { const R = V.rng(5); for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, c = Math.cos(a), s = Math.sin(a); if (s > .75) continue; P.push(tube([{ c: [c * .06, 1.62, s * .06], rx: .034, rz: .018, col: H, b: [2, 0, 0] }, { c: [c * .115, 1.55, s * .11 - .005], rx: .03, rz: .016, col: H, b: [2, 0, 0] }, { c: [c * .126, 1.46 + R() * .02, s * .118 - .01], rx: .006, rz: .005, col: H2, b: [2, 0, 0] }], 6, { auto: 1, ref: [c, 0, s] })); } bang(7, .07); }
    if (o.hat === 'cap') { const c = o.hatc; P.push(tube([r(1.57, .126, .128, c, [2, 0, 0], 0, -.004), r(1.6, .128, .13, T, [2, 0, 0], 0, -.004), r(1.65, .138, .14, c, [2, 0, 0], 0, -.004), r(1.685, .12, .12, c, [2, 0, 0], 0, -.004)], 18), tube([{ c: [0, 1.575, .08], rx: .1, rz: .012, ax: [1, 0, 0], az: [0, 1, 0], col: D, b: [2, 0, 0], p: 2.5 }, { c: [0, 1.56, .185], rx: .075, rz: .008, ax: [1, 0, 0], az: [0, 1, 0], col: D, b: [2, 0, 0], p: 2.5 }], 12)); }
    if (o.hat === 'knit') { const c = o.hatc; P.push(tube([r(1.545, .13, .13, mix(c, [1, 1, 1], .2), [2, 0, 0], 0, -.006), r(1.585, .134, .134, mix(c, [1, 1, 1], .2), [2, 0, 0], 0, -.006), r(1.59, .124, .124, c, [2, 0, 0], 0, -.006), r(1.66, .1, .1, c, [2, 0, 0], 0, -.006), r(1.7, .045, .045, c, [2, 0, 0], 0, -.006)], 16)); }
    if (o.pack) { const c = o.pack, d = mix(c, [.06, .05, .2], .45), h = mix(c, [.7, .95, 1], .45), q = (y, x, z, cc, dz = -.175) => ({ c: [0, y, dz], rx: x, rz: z, col: cc, b: [1, 0, 0], p: 4.5 });
      P.push(tube([q(.94, .1, .05, d), q(.955, .122, .066, c), q(1.1, .126, .072, c), q(1.215, .12, .066, c), q(1.245, .1, .05, h)], 20), tube([q(.965, .088, .022, d, -.25), q(.975, .096, .028, h, -.25), q(1.06, .096, .028, c, -.25), q(1.075, .088, .022, h, -.25)], 16));
      P.push(tube([{ c: [0, 1.155, -.24], rx: .031, ax: [1, 0, 0], az: [0, 1, 0], col: h, b: [1, 0, 0] }, { c: [0, 1.155, -.256], rx: .031, ax: [1, 0, 0], az: [0, 1, 0], col: [1.6, 2.6, 2.5], b: [1, 0, 0] }], 12));
      for (const s of [1, -1]) { P.push(tube([[s * .08, 1.22, -.12], [s * .092, 1.318, -.03], [s * .09, 1.285, .085], [s * .1, 1.15, .118], [s * .115, 1.02, .07], [s * .11, .99, -.1]].map((p) => ({ c: p, rx: .02, rz: .009, col: d, b: [1, 0, 0] })), 6, { auto: 1, ref: [1, 0, 0] })); P.push(tube([q(.97, .02, .04, d, -.175), q(1.09, .022, .043, h, -.175)].map((e) => ({ ...e, c: [s * .138, e.c[1], e.c[2]] })), 10)); } }
    if (o.scarf) P.push(tube([r(1.28, .1, .09, o.scarf, [1, 0, 0]), r(1.32, .112, .1, mix(o.scarf, [1, 1, 1], .2), [1, 0, 0]), r(1.36, .092, .086, o.scarf, [1, 0, 0])], 12));
    if (o.apron) P.push(tube([{ c: [0, .72, .165], rx: .13, rz: .012, col: o.apron, b: [0, 0, 0], p: 4, sw: .15 }, { c: [0, .98, .122], rx: .12, rz: .012, col: o.apron, b: [0, 0, 0], p: 4 }, { c: [0, 1.2, .118], rx: .08, rz: .01, col: o.apron, b: [1, 0, 0], p: 4 }], 12));
    if (o.camera) P.push(tube([{ c: [0, 1.06, .14], rx: .055, rz: .036, ax: [1, 0, 0], az: [0, 1, 0], col: [.2, .17, .32], b: [1, 0, 0], p: 5 }, { c: [0, 1.06, .175], rx: .055, rz: .036, ax: [1, 0, 0], az: [0, 1, 0], col: [.3, .27, .45], b: [1, 0, 0], p: 5 }], 12), tube([{ c: [0, 1.06, .17], rx: .027, ax: [1, 0, 0], az: [0, 1, 0], col: [.8, .8, .95], b: [1, 0, 0] }, { c: [0, 1.06, .22], rx: .025, ax: [1, 0, 0], az: [0, 1, 0], col: [.5, .9, .95], b: [1, 0, 0] }], 10));
    const a = toMesh(join(P), HB, { line: o.lod ? 0 : .0038, self: o.self });
    a.g.scale.setScalar(o.s || 1); a.o = o; a.ph = 0; a.sit = 0; a.sp = 0; a.kind = 'human'; a.look = 0;
    face(a, o);
    return a;
  };

  // 目と口は小さな絵を貼る。表情: 0ふつう 1まばたき/とじる 2かなしい 3ほほえむ
  const faces = {};
  const face = (a, o) => {
    const key = (o.eye || '') + (o.brow || ''); const t = faces[key] ||= drawFace(o); const n = 12, p = [], u = [], ix = [];
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const X = (i / n - .5) * 2, Y = j / n, y = 1.375 + Y * .165, prof = [[1.352, .036, .03, .026], [1.37, .026, .062, .055], [1.41, .012, .09, .083], [1.46, .002, .108, .1], [1.52, 0, .113, .105], [1.57, 0, .104, .096]]; let q = prof[0]; for (let k = 0; k < prof.length - 1; k++) if (y >= prof[k][0]) { const f = clamp((y - prof[k][0]) / (prof[k + 1][0] - prof[k][0]), 0, 1); q = prof[k].map((v, m) => v + (prof[k + 1][m] - v) * f); } const an = X * .86; p.push(Math.sin(an) * (q[3] + .0022), y - 1.335, q[1] + Math.cos(an) * (q[2] + .0022)); u.push((X * .5 + .5), Y); }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const e = j * (n + 1) + i; ix.push(e, e + 1, e + n + 2, e, e + n + 2, e + n + 1); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); G.setIndex(ix);
    const fr = { value: 0 }, sh = new THREE.Mesh(G, V.mat(`varying vec2 vU; varying vec3 vW; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`, V.LIB + `varying vec2 vU; varying vec3 vW; uniform sampler2D tF; uniform float fr,uGhost; void main(){ if(uGhost>0.) discard; vec4 c=texture2D(tF,vec2((vU.x+fr)*.25,vU.y)); if(c.a<.02) discard; gl_FragColor=vec4(fogged(c.rgb*(.6+.35*uHi),vW,cameraPosition),c.a); }`, { uniforms: { tF: { value: t }, fr, uGhost: a.ghost }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    sh.userData.noShadow = true; a.B[2].add(sh); V.eng.noMirror.push(sh); a.face = fr; a.mood = 0; a.blink = 2;
  };
  const drawFace = (o) => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d'), ey = o.eye || '#2fa6b4';
    for (let k = 0; k < 4; k++) { g.save(); g.translate(k * 256, 0); g.lineCap = 'round';
      for (const s of [-1, 1]) { const x = 128 + s * 46, y = 126; g.fillStyle = 'rgba(255,110,125,.3)'; g.beginPath(); g.ellipse(x + s * 14, y + 40, 20, 9, 0, 0, 7); g.fill();
        if (k === 1 || k === 3) { g.strokeStyle = '#33214f'; g.lineWidth = 6; g.beginPath(); k === 1 ? g.arc(x, y - 6, 20, .35, 2.8) : g.arc(x, y + 18, 20, 3.5, 5.95); g.stroke(); }
        else { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, y, 19, 24, 0, 0, 7); g.fill(); const q = g.createLinearGradient(0, y - 24, 0, y + 24); q.addColorStop(0, '#1c1a4a'); q.addColorStop(.55, ey); q.addColorStop(1, '#c8fff4'); g.fillStyle = q; g.beginPath(); g.ellipse(x + s * -1, y + 1, 14, 21, 0, 0, 7); g.fill(); g.fillStyle = '#151034'; g.beginPath(); g.ellipse(x, y, 6, 10, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 5, y - 9, 5, 0, 7); g.arc(x + 6, y + 9, 2.6, 0, 7); g.fill(); g.strokeStyle = '#33214f'; g.lineWidth = 7; g.beginPath(); g.ellipse(x, y, 21, 25, 0, 3.5, 5.95); g.stroke(); }
        g.strokeStyle = o.brow || 'rgba(120,96,150,.9)'; g.lineWidth = 4.5; g.beginPath(); const t = k === 2 ? -8 : 0; g.moveTo(x - s * 20, y - 40 + t); g.quadraticCurveTo(x, y - 47, x + s * 20, y - 38 - t * .7); g.stroke(); }
      g.strokeStyle = '#a3485c'; g.lineWidth = 5; g.beginPath(); k === 2 ? g.arc(128, 210, 10, 3.9, 5.5) : g.arc(128, 190, k === 3 ? 13 : 10, .5, 2.64); g.stroke(); g.restore(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return t;
  };

  /* ---- 犬 ---- 0胴 1首 2頭 3耳左 4耳右 5しっぽ 6..13 脚(上,下)x4 */
  const dog = () => {
    const P = [], R = V.rng(31), A = hex(0x3d2a80), Bc = hex(0x8a5fd0), Cc = hex(0xc9a4f2), curl = (c, r, n, s, b, up = 0) => { for (let i = 0; i < n; i++) { const y = 1 - (i + .5) / n * 2, q = Math.sqrt(1 - y * y), t = i * 2.39996, d = [Math.cos(t) * q, y, Math.sin(t) * q], k = clamp(y * .5 + .5 + (R() - .5) * .35 + up, 0, 1), col = (h) => k + h * .22 < .5 ? mix(A, Bc, clamp((k + h * .22) * 2, 0, 1)) : mix(Bc, Cc, clamp((k + h * .22) * 2 - 1, 0, 1)); P.push(blob([c[0] + d[0] * r[0], c[1] + d[1] * r[1], c[2] + d[2] * r[2]], s * (.8 + R() * .45), col, b, { n: 3, seg: 7, tw: R() * 6 })); const q2 = P[P.length - 1]; for (let e = 0; e < q2.nor.length; e += 3) { const m = [0, 1, 2].map((w) => q2.nor[e + w] * .62 + d[w] * .5), l = Math.hypot(...m) || 1; for (let w = 0; w < 3; w++) q2.nor[e + w] = m[w] / l; } } }, sk = hex(0x2c2458), sk2 = hex(0x4a3c86);
    const B = [[-1, 0, .43, 0], [0, 0, .5, .15], [1, 0, .66, .22], [2, .075, .71, .21], [2, -.075, .71, .21], [0, 0, .5, -.2], [0, .075, .42, .15], [6, .075, .21, .15], [0, -.075, .42, .15], [8, -.075, .21, .15], [0, .078, .42, -.14], [10, .078, .21, -.15], [0, -.078, .42, -.14], [12, -.078, .21, -.15]];
    curl([0, .46, .0], [.1, .095, .21], 74, .046, [0, 0, 0]); curl([0, .5, .13], [.095, .1, .1], 40, .046, [0, 1, .4]); curl([0, .6, .185], [.05, .07, .05], 20, .036, [1, 0, 0]);
    P.push(blob([0, .665, .235], [.068, .068, .08], sk2, [2, 0, 0], { n: 6, seg: 12 })); curl([0, .765, .2], [.075, .06, .078], 44, .036, [2, 0, 0], .16); curl([0, .69, .17], [.066, .055, .055], 24, .032, [2, 0, 0]);
    P.push(tube([{ c: [0, .652, .27], rx: .044, rz: .04, col: sk2 }, { c: [0, .643, .33], rx: .034, rz: .031, col: sk }, { c: [0, .641, .375], rx: .029, rz: .026, col: sk }, { c: [0, .643, .392], rx: .017, rz: .017, col: sk }].map((e) => ({ ...e, ax: [1, 0, 0], az: [0, 1, 0], b: [2, 0, 0] })), 12)); P.push(blob([0, .659, .392], [.017, .013, .013], [.06, .04, .13], [2, 0, 0], { seg: 9 }));
    for (const s of [1, -1]) { P.push(blob([s * .043, .686, .297], [.0135, .0165, .009], [.05, .03, .12], [2, 0, 0], { seg: 9 }), blob([s * .04, .692, .306], .0044, [2.2, 2.4, 2.5], [2, 0, 0], { n: 3, seg: 6 })); curl([s * .1, .65, .195], [.03, .072, .042], 22, .03, [s > 0 ? 3 : 4, 0, 0]); }
    for (let l = 0; l < 4; l++) { const x = l % 2 ? -.075 : .075, z = l < 2 ? .15 : -.145, b = 6 + l * 2; curl([x, .34, z], [.034, .075, .038], 15, .033, [b, 0, .0]); P.push(tube([{ c: [x, .3, z], rx: .032, col: sk2, b: [b, 0, 0] }, { c: [x, .2, z], rx: .025, col: sk, b: [b, b + 1, .6] }, { c: [x, .06, z], rx: .022, col: sk, b: [b + 1, 0, 0] }], 8)); curl([x, .1, z], [.024, .05, .026], 14, .03, [b + 1, 0, 0]); P.push(blob([x, .028, z + .014], [.034, .028, .043], sk2, [b + 1, 0, 0], { seg: 8 })); }
    P.push(tube([{ c: [0, .5, -.2], rx: .018, col: sk2, b: [5, 0, 0] }, { c: [0, .6, -.245], rx: .014, col: sk2, b: [5, 0, 0] }], 6)); curl([0, .64, -.26], [.03, .034, .03], 16, .032, [5, 0, 0], .15);
    // 首輪と鈴
    P.push(tube([{ c: [0, .565, .17], rx: .083, rz: .08, col: [1, .55, .3], b: [1, 0, 0] }, { c: [0, .59, .175], rx: .083, rz: .08, col: [1, .68, .36], b: [1, 0, 0] }], 16), blob([0, .555, .262], .021, [2, 1.6, .8], [1, 0, 0], { seg: 9 }));
    const a = toMesh(join(P), B, { line: .0034, self: .2 }); a.g.scale.setScalar(1.02); a.kind = 'dog'; a.ph = 0; a.sit = 0; a.sp = 0; a.alert = 0; a.joy = 0; return a;
  };

  /* ---- 動き ---- */
  V.pose = (a, dt, t) => {
    const B = a.B, s = a.sp, w = clamp(s / 1.4, 0, 1), run = clamp((s - 2.8) / 2, 0, 1); a.sitA = (a.sitA || 0) + ((a.sit ? 1 : 0) - (a.sitA || 0)) * (1 - Math.exp(-dt * 6)); const q = a.sitA, S = Math.sin, C = Math.cos;
    if (a.kind === 'human') {
      a.ph += dt * (s * (2.9 - run * .75)) / (a.o.s || 1); const p = a.ph, A = (.5 + run * .32) * w, k = 1 - q, br = S(t * 1.8 + a.g.id) * .012;
      B[0].position.y = B[0].userData.r.y + (Math.abs(C(p)) * .035 - .022) * w * k * (1 + run) - q * .4; B[0].rotation.set(run * .1, S(p) * .1 * w * k, S(p) * .03 * w * k);
      B[1].rotation.set((.03 + run * .1) * k + br + (a.bow || 0), -S(p) * .16 * w * k, 0); 
      for (const [i, o] of [[7, 0], [10, Math.PI]]) { const e = p + o; B[i].rotation.set((-S(e) * A - run * .12 * w) * k - q * 1.5, 0, (i === 7 ? .03 : -.03) * k); B[i + 1].rotation.x = (Math.max(0, S(e + 1.15 + Math.PI * .5) * .5 + .22 + run * .3) * (1 + run * .7) * w + .02) * k + q * 1.42; B[i + 2].rotation.x = (S(e + .6) * .26 * w) * k; }
      for (const [i, o, z] of [[3, Math.PI, .1], [5, 0, -.1]]) { const e = p + o, h = i === 5 && a.hold ? 1 : 0; B[i].rotation.set((-S(e) * A * .8) * (1 - h) * k - h * (a.hold === 2 ? 2.2 : .4) - q * .35 + br, 0, z + q * z * .4 + S(t * 1.3) * .01); B[i + 1].rotation.set(-(.18 + run * 1.1 + w * .22) * k - h * .7 - q * .75, 0, 0); }
      if (a.reach) { B[5].rotation.set(-1.35 * a.reach, 0, .1); B[6].rotation.x = -.25; } if (a.pray) { for (const i of [3, 5]) { B[i].rotation.set(-.75 * a.pray, 0, (i === 3 ? -.18 : .18) * a.pray); B[i + 1].rotation.set(-1.35 * a.pray, 0, 0); } }
      const lk = clamp(a.look || 0, -.9, .9); B[2].rotation.y += (lk - B[2].rotation.y) * (1 - Math.exp(-dt * 5)); B[2].rotation.x = -(run * .12) + br + (a.nod || 0);
      if (a.face) { a.blink -= dt; if (a.blink < -.12) a.blink = 2 + Math.random() * 3; a.face.value = a.mood === 0 || a.mood === 2 ? (a.blink < 0 ? 1 : a.mood) : a.mood; }
    } else {
      a.ph += dt * s * 5.2 + (s > .1 ? 0 : 0); const p = a.ph, A = (.55 + run * .3) * w; const al = a.alert, joy = Math.max(a.joy, 0); a.joy = Math.max(0, a.joy - dt);
      B[0].rotation.x = -q * .62 + S(p * 2) * .025 * w; B[0].position.y = B[0].userData.r.y - q * .1 + Math.abs(S(p)) * .022 * w + (joy > .1 ? Math.abs(S(t * 9)) * .05 : 0); B[0].rotation.z = S(p) * .035 * w;
      B[1].rotation.x = q * .42 + S(t * 1.7) * .02 - al * .25; const lk = clamp(a.look || 0, -.8, .8); B[2].rotation.y += (lk - B[2].rotation.y) * (1 - Math.exp(-dt * 5)); B[2].rotation.x = q * .1 - .05 + S(t * 1.1) * .03; B[2].rotation.z = (a.tilt || 0) * .35;
      for (const i of [3, 4]) B[i].rotation.z = (i === 3 ? 1 : -1) * (.1 + Math.abs(S(p)) * .22 * w + al * .3 + run * .3);
      B[5].rotation.z = S(t * (joy > 0 ? 17 : 7)) * (al ? .04 : .3 + w * .2 + (joy > 0 ? .4 : 0)); B[5].rotation.x = -.1 - al * .3;
      [0, Math.PI, Math.PI, 0].forEach((o, l) => { const e = p + o, i = 6 + l * 2, back = l > 1; B[i].rotation.x = -S(e) * A * (1 - q) + (back ? -q * .95 : q * .6); B[i + 1].rotation.x = Math.max(0, S(e + 2.2)) * .75 * w * (1 - q) + (back ? q * 1.45 : 0); });
    }
  };
  // 髪と服のゆれ：動きに遅れてついてくる
  V.hairStep = (a, dt, vx, vz, t) => { const y = a.g.rotation.y, c = Math.cos(y), s = Math.sin(y), wx = .22 + Math.sin(t * .7) * .1 + Math.sin(t * 1.9) * .05, lx = -vx * .1 + wx, lz = -vz * .1 - .02, sp = Math.hypot(vx, vz); const k = 1 - Math.exp(-dt * 4); const X = clamp(lx * c - lz * s, -.42, .42), Z = clamp(lx * s + lz * c, -.5, .1); a.hair.x += (X - a.hair.x) * k; a.hair.z += (Z - a.hair.z) * k; a.hair.y += (Math.min(.34, sp * .052 + .05) - a.hair.y) * k; };

  const H = hex;
  V.cast = {
    yuki: () => human({ s: .985, self: .2, jacket: H(0xff9a3c), trim: H(0xffd08a), hood: 1, bottom: H(0x4a3480), shorts: .66, bare: 0, leg: H(0xb9a2dc), stripe: H(0xff7f6e), boot: H(0x93aede), boots: .37, hair: H(0xf6f4ff), hair2: H(0xcf9fe2), style: 'long', len: .66, pack: H(0x2f5f92), eye: '#2ba9b6' }),
    kai: () => human({ s: .72, jacket: H(0x47b7c4), trim: H(0xfff0c8), hood: 1, bottom: H(0x2e3f7c), shorts: .66, bare: 1, leg: SKIN, boot: H(0xe0556c), boots: .14, hair: H(0x4a2f55), hair2: H(0x7a4a72), style: 'short', hat: 'knit', hatc: H(0xe2b13c), eye: '#7a4a2a' }),
    eki: () => human({ s: 1.06, jacket: H(0x34468e), trim: H(0xffcf6a), bottom: H(0x283468), leg: H(0x2f3c78), boot: H(0x2a2148), boots: .12, coat: .72, hair: H(0x9a93ae), style: 'short', hat: 'cap', hatc: H(0x34468e), eye: '#4a4a6a' }),
    toki: () => human({ s: .9, jacket: H(0xa85a86), trim: H(0xf2c6b0), bottom: H(0x6a3a72), skirt: .3, leg: H(0xe9d4d8), boot: H(0x7a3f5c), boots: .12, hair: H(0xd9d3e6), hair2: H(0x9c90b8), style: 'bun', apron: H(0xfff2dc), eye: '#5a4a6a' }),
    minato: () => human({ s: 1.05, jacket: H(0x3f7f88), trim: H(0xd8f0e0), bottom: H(0x5a4a80), leg: H(0x5a4a80), boot: H(0x8a5a48), boots: .14, hair: H(0x5a3548), hair2: H(0x9a5f60), style: 'short', scarf: H(0xe88a5c), camera: 1, eye: '#3a6a5a' }),
    girl: () => human({ s: .62, jacket: H(0xffd6a0), bottom: H(0xffb080), skirt: .56, bare: 1, leg: H(0xfff0e0), boot: H(0xffe0a0), boots: .3, hair: H(0xffe0b0), hair2: H(0xffb070), style: 'bob' }),
    man: () => human({ s: 1.08, jacket: H(0xffe0b0), trim: H(0xfff4e0), bottom: H(0xffc890), leg: H(0xffc890), boot: H(0xffd8a0), boots: .12, coat: .66, hair: H(0xffd6a0), hair2: H(0xffb070), style: 'short' }),
    walker: (i) => { const r = V.rng(100 + i * 7), p = (a) => H(a[Math.floor(r() * a.length)]), fem = r() < .5; return human({ lod: 1, s: .95 + r() * .15, jacket: p([0x3f5f9c, 0x8a4a8c, 0x3a8a94, 0xc25a6e, 0x4a4488, 0xd88a5a, 0x6a6ab0]), bottom: p([0x2f2f6a, 0x4a3a78, 0x2a4a78]), skirt: fem && r() < .7 ? .5 : 0, coat: !fem && r() < .6 ? .62 : 0, leg: p([0x3a3570, 0x55508c, 0x8a7ab8]), boot: p([0x2a2150, 0x8a6a9c, 0xd0d0f0]), boots: .14 + r() * .18, hair: p([0x3a2a5a, 0x7a4a6a, 0xd8d0f0, 0x2a4a6a, 0xc07a8a]), style: fem ? (r() < .5 ? 'long' : 'bob') : 'short', sway: .5, len: .45, hat: r() < .3 ? 'knit' : 0, hatc: p([0xe2a13c, 0x47b7c4, 0xd0508c]), scarf: r() < .4 ? p([0xe88a5c, 0x6ad0c4, 0xf0c0d8]) : 0, pack: r() < .3 ? H(0x4a4a90) : 0 }); },
    dog,
  };

  /* ---- 怨霊 ---- 思いが固まった影。結び目がほどけるほど、中の灯りが見える */
  V.wraith = (scene) => {
    const g = new THREE.Group(); g.visible = false; scene.add(g);
    const u = { uSoft: { value: 0 }, uHit: { value: 0 }, uShow: { value: 0 }, uForm: { value: 0 }, uWT: { value: new THREE.Color() } };
    const geo = new THREE.SphereGeometry(1, 56, 72);
    const vsW = `attribute vec3 color; uniform float uTime,uSoft,uHit,uForm; uniform sampler2D uBrush; varying vec3 vN,vW,vP,vO;
      vec3 shp(vec3 p){ float h=p.y*.5+.5; float t=uTime*.35; float a=atan(p.z,p.x);
        float w=mix(1.05,.5,smoothstep(.0,.62,h)); w=mix(w,.62,smoothstep(.55,.78,h)); w*=sqrt(max(0.,1.-pow(max(0.,h-.62)/.38,2.)))*.98+.02;
        float um=smoothstep(.6,.68,h)*sqrt(max(0.,1.-pow(max(0.,h-.66)/.34,2.)))*1.35; w=mix(w,max(w*.8,um),step(.5,uForm)*step(uForm,1.5));
        float n=texture2D(uBrush,vec2(a*.159*2.+sin(h*5.+t)*.08,h*.5-t*.42)).r-.5; float n2=texture2D(uBrush,vec2(a*.159*4.,h*1.1-t*.9)).g-.5;
        float k=mix(1.25,.45,uSoft); w*=1.+n*.95*k*(1.15-h)+n2*.35*k; w+=uHit*.16*sin(h*40.+uTime*30.);
        vec3 q=vec3(cos(a)*w,h*2.7,sin(a)*w); q.x+=sin(h*3.2+uTime*.8)*.16*h; q.z+=cos(h*2.6+uTime*.66)*.12*h; return q; }
      void main(){ vec3 p=position; vec3 a=shp(p); vec3 t1=normalize(cross(p,vec3(0.,1.,.001))),t2=normalize(cross(t1,p)); vec3 b=shp(normalize(p+t1*.04)),c=shp(normalize(p+t2*.04)); vN=normalize(mat3(modelMatrix)*cross(c-a,b-a)); vP=a; vO=(modelMatrix*vec4(0.,0.,0.,1.)).xyz; vec4 w=modelMatrix*vec4(a,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
    const fsW = V.LIB + `varying vec3 vN,vW,vP,vO; uniform float uSoft,uHit,uShow,uForm; uniform vec3 uWT; float bay(vec2 p){ return fract(52.98*fract(dot(floor(p),vec2(.0671,.00583)))); }
      void main(){ vec3 v=normalize(cameraPosition-vW),n=normalize(vN); if(!gl_FrontFacing) n=-n; float f=pow(1.-abs(dot(n,v)),1.7); float h=vP.y/2.7; float br=texture2D(uBrush,vec2(atan(vP.z,vP.x)*.3,h*.7-uTime*.07)).r;
        float a=uShow*smoothstep(-.02,.16,h+br*.12-.05)*mix(.97,.5,uSoft); if(bay(gl_FragCoord.xy)>a) discard;
        vec3 dk=mix(vec3(.05,.03,.13),uWT*.34,smoothstep(.35,.7,br)); vec3 c=dk+uWT*f*1.25+mix(uWT,vec3(1.),.5)*smoothstep(.6,.72,br)*.22; 
        vec2 e=vec2(dot(vW-vO,normalize(cross(v,vec3(0.,1.,0.)))),vP.y); vec2 s=vec2(abs(e.x+sin(h*3.2+uTime*.8)*.0)-.17,e.y-(uForm>.5&&uForm<1.5?1.62:2.02)); float eye=smoothstep(.075,.03,length(s*vec2(1.,mix(2.6,1.2,uSoft)))); c+=mix(uWT*1.6+.5,vec3(1.8,1.3,.8),uSoft)*eye*step(0.,dot(n,v))*1.3;
        float core=exp(-dot(vec2(e.x,(e.y-1.25)*.8),vec2(e.x,(e.y-1.25)*.8))*mix(9.,2.4,uSoft)); c+=vec3(1.5,.92,.5)*core*(.12+uSoft*1.25)*(.85+.15*sin(uTime*2.)); c+=uHit*vec3(1.,.9,.7)*.5; gl_FragColor=vec4(c,1.); }`;
    const body = new THREE.Mesh(geo, V.mat(vsW, fsW, { uniforms: u, side: THREE.DoubleSide })); body.frustumCulled = false; g.add(body); g.userData.cast = true;
    // 絡みつく帯と、光る札
    const tx = `varying vec2 vU; varying vec3 vW; uniform float uTime; uniform float uOn,uK; `;
    const bands = []; for (let i = 0; i < 4; i++) { const p = [], uu = [], ix = [], n = 90, on = { value: 1 }; for (let j = 0; j <= n; j++) { const t = j / n; for (const s of [0, 1]) { p.push(t, s, 0); uu.push(t * 7, s); } if (j < n) { const e = j * 2; ix.push(e, e + 1, e + 3, e, e + 3, e + 2); } } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uu, 2)); G.setIndex(ix);
      const m = new THREE.Mesh(G, V.mat(tx + `void main(){ vU=uv; float t=position.x*12.566; float k=uK; float h=.3+k*.36+position.x*.5+sin(t*1.5+uTime*.7+k*2.)*.12+(1.-uOn)*1.8; float r=mix(1.02,.72,smoothstep(.4,2.,h))*(1.+.08*sin(t*3.+uTime+k))+(1.-uOn)*1.7; float a=t*(mod(k,2.)<.5?1.:-1.)*.62+uTime*.24*(mod(k,2.)<.5?1.:-1.)+k*1.7; vec3 q=vec3(cos(a)*r,h+(position.y-.5)*.17,sin(a)*r); vec4 w=modelMatrix*vec4(q,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`, tx + `uniform vec3 uWT; uniform sampler2D uBrush; void main(){ if(uOn<.02) discard; float e=smoothstep(.0,.14,vU.y)*smoothstep(1.,.86,vU.y); float g=step(.52,texture2D(uBrush,vec2(floor(vU.x*3.)*.37,floor(vU.y*7.)*.13+floor(vU.x*18.)*.21)).r)*step(.18,vU.y)*step(vU.y,.82)*step(.2,fract(vU.x*3.)); vec3 c=mix(uWT*.42+vec3(.08,.05,.16),vec3(1.,.93,.8),.12); c+=(uWT*1.3+.35)*g; c+=uWT*(1.-e)*1.5; float a=uOn; if(fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00583))))>a) discard; gl_FragColor=vec4(c,1.); }`, { uniforms: { ...u, uOn: on, uK: { value: i } }, side: THREE.DoubleSide })); m.frustumCulled = false; g.add(m); bands.push(on); }
    const cards = []; for (let i = 0; i < 9; i++) { const c = new V.Mesh(0), k = 10 + i % 6; c.quad([[-.13, .5, 0], [.13, .5, 0], [.13, -.5, 0], [-.13, -.5, 0]], [0, 0, 1], V.UV['v' + k], [1, 1, 1], -1); const q = c.build(V.worldMat); g.add(q); cards.push(q); }
    const w = { g, u, bands, soft: 0, show: 0, target: 0, on: [1, 1, 1, 1], hit: 0, set(o) { u.uWT.value.setRGB(...hex(o.color)); u.uForm.value = o.form || 0; g.scale.setScalar(o.scale || 1); w.on = [1, 1, 1, 1].map((_, i) => (i < o.layers.length ? 1 : 0)); w.soft = w.target = 0; w.hit = 0; bands.forEach((b, i) => { b.value = w.on[i]; }); u.uSoft.value = 0; },
      step(dt, t) { const k = 1 - Math.exp(-dt * 2.2); u.uSoft.value += (w.target - u.uSoft.value) * k; w.hit = Math.max(0, w.hit - dt * 1.8); u.uHit.value = w.hit; u.uShow.value += (w.show - u.uShow.value) * (1 - Math.exp(-dt * 1.7)); g.visible = u.uShow.value > .01; bands.forEach((b, i) => { b.value += (Math.min(w.on[i], w.show) - b.value) * k; }); g.position.y = w.y + Math.sin(t * 1.1) * .07; cards.forEach((c, i) => { const a = i / 9 * TAU + t * .3, r = 1.7 + Math.sin(t * .6 + i) * .2; c.visible = w.show > .5 && i < 9 * (1 - w.target * .8); c.position.set(Math.cos(a) * r, 1.3 + Math.sin(t * .8 + i * 2.1) * .8, Math.sin(a) * r); c.rotation.set(Math.sin(t + i) * .3, -a + Math.PI / 2 + Math.sin(t * .7 + i) * .5, Math.sin(t * .9 + i) * .25); c.scale.setScalar(.85); }); }, y: 0 };
    w.setTo = (x, y, z) => { w.y = y; g.position.set(x, y, z); }; return w;
  };

  /* ---- 粒：ただよう光、しずく、ほどけた思い、花火 ---- */
  V.dust = (scene) => {
    const n = 260, s = new Float32Array(n * 3).map(() => Math.random()), G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(s, 3)); const own = { uC: { value: new THREE.Vector3() }, uRain: { value: 0 }, uPx: { value: 1 } };
    const m = new THREE.Points(G, V.mat(`uniform vec3 uC; uniform float uTime,uRain,uPx,uSpirit; varying float vA; varying vec3 vK; void main(){ vec3 p=position; float r=fract(p.x*17.3+p.y*5.1); vec3 v=vec3(sin(uTime*.3+r*20.)*.02+.01*uTime*r, mix(mix(.012,.05,uSpirit)*uTime*(.4+r),-uTime*.75*(.7+r*.5),uRain*step(.6,r)*(1.-uSpirit)), cos(uTime*.25+r*30.)*.02); p=fract(p+v-uC/vec3(22.,11.,22.))-.5; vec3 w=uC+p*vec3(22.,11.,22.); vec4 q=viewMatrix*vec4(w,1.); gl_Position=projectionMatrix*q; vA=smoothstep(.5,.3,abs(p.x))*smoothstep(.5,.3,abs(p.z))*(.35+.65*sin(uTime*(1.+r)+r*50.)*.5+.35)*smoothstep(.5,1.8,-q.z); vK=mix(vec3(1.,.8,.6),vec3(.6,.95,1.),step(.5,r)); gl_PointSize=uPx*(.018+.035*r*r)/-q.z; }`, `varying float vA; varying vec3 vK; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vK*1.2,smoothstep(.5,.05,d)*vA*.8); }`, { uniforms: own, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.frustumCulled = false; m.renderOrder = 20; scene.add(m); V.eng.noMirror.push(m);
    // はじける光（ほどく・見送る・花火で共用）
    const k = 900, P = new Float32Array(k * 3).fill(-999), D = new Float32Array(k * 3), CC = new Float32Array(k * 4), L = new Float32Array(k), g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.BufferAttribute(P, 3)); g2.setAttribute('aC', new THREE.BufferAttribute(CC, 4)); let h = 0; const inf = new Float32Array(k * 3);
    const m2 = new THREE.Points(g2, new THREE.ShaderMaterial({ uniforms: own, vertexShader: `attribute vec4 aC; uniform float uPx; varying vec4 vC; void main(){ vC=aC; vec4 q=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*q; gl_PointSize=max(1.5,uPx*.09*(.4+aC.a*.6)/-q.z*(1.+smoothstep(20.,90.,-q.z)*9.)); }`, fragmentShader: `varying vec4 vC; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vC.rgb*1.7,smoothstep(.5,.0,d)*vC.a); }`, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m2.frustumCulled = false; m2.renderOrder = 21; scene.add(m2);
    V.burst = (x, y, z, col, num = 40, sp = 2, o = {}) => { for (let i = 0; i < num; i++) { const j = h++ % k, a = Math.random() * TAU, b = Math.acos(Math.random() * 2 - 1), v = sp * (o.shell ? .94 + Math.random() * .1 : .3 + Math.random() * .8); P.set([x, y, z], j * 3); D.set([Math.sin(b) * Math.cos(a) * v, Math.cos(b) * v + (o.up || 0), Math.sin(b) * Math.sin(a) * v], j * 3); const c = Math.random() < .3 ? mix(col, [1, 1, 1], .5) : col; CC.set([...c, 1], j * 4); L[j] = (o.life || 1.6) * (.7 + Math.random() * .5); inf.set([L[j], o.g ?? .5, o.drag ?? 1.4], j * 3); } };
    V.stepDust = (dt, at, rain, px) => { own.uC.value.copy(at); own.uRain.value = rain; own.uPx.value = px; G.setDrawRange(0, V.TIER[V.eng.tier].dust); for (let j = 0; j < k; j++) { if (L[j] <= 0) continue; L[j] -= dt; const q = j * 3, e = Math.exp(-inf[q + 2] * dt); D[q] *= e; D[q + 1] = D[q + 1] * e - inf[q + 1] * dt; D[q + 2] *= e; P[q] += D[q] * dt; P[q + 1] += D[q + 1] * dt; P[q + 2] += D[q + 2] * dt; CC[j * 4 + 3] = Math.max(0, Math.min(1, L[j] / inf[q] * 1.6)); if (L[j] <= 0) P[q + 1] = -999; } g2.attributes.position.needsUpdate = g2.attributes.aC.needsUpdate = true; };
  };
}
