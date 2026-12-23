// 街を組み立てる：city.json（建物・道の実データ）→ three.js の形・地面の絵・夜の明かり・歩ける範囲
// 座標 m: x=東, y=上, z=南
const GROUND = {x: -320, z: -335, s: 630};          // 地面の絵の範囲（正方形）
const WIDTH = {secondary: 9.5, tertiary: 8, unclassified: 6, link: 5, residential: 5.6, service: 4, parking_aisle: 4, tram: 6.4};
const SUN = new THREE.Vector3(0.42, 0.78, 0.46).normalize();
const hash = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

const GLSL = `
precision highp float;
uniform float night; uniform vec3 eye; uniform sampler2D glow; uniform vec4 gr;
const vec3 SUN = vec3(${SUN.x.toFixed(4)}, ${SUN.y.toFixed(4)}, ${SUN.z.toFixed(4)});
float h1(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h1(i), h1(i+vec2(1,0)), f.x), mix(h1(i+vec2(0,1)), h1(i+vec2(1,1)), f.x), f.y); }
vec3 skyc(vec3 d){ float u = clamp(d.y, 0., 1.);
  vec3 day = mix(vec3(.80,.86,.90), vec3(.24,.46,.78), pow(u, .55));
  vec3 ngt = mix(vec3(.125,.075,.115), vec3(.010,.016,.045), pow(u, .45));
  return mix(day, ngt, night); }
vec3 fin(vec3 c, vec3 p){ float d = distance(p, eye); float f = 1. - exp(-pow(d * mix(.0027, .0040, night), 1.5));
  c = mix(c, mix(skyc(vec3(0.,.04,0.)), vec3(.70,.79,.87), .5 * (1. - night)), f);
  c = (c*(2.51*c+.03)) / (c*(2.43*c+.59)+.14);
  return pow(clamp(c, 0., 1.), vec3(1./2.2)); }
vec3 mt(sampler2D m, vec2 q, float d, float far){ return mix(texture2D(m, q).rgb, vec3(.5), smoothstep(far * .3, far, d)); } // 質感。遠くは省く
vec3 spill(vec2 q){ vec3 g = texture2D(glow, (q - gr.xy) / gr.z).rgb; return g * g * 1.9; }
`;
const VERT = `attribute vec3 normal2; varying vec3 P, N; varying vec2 U;
void main(){ P = position; N = normal; U = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`.replace('attribute vec3 normal2; ', '');

const WALL_V = `attribute vec4 info, tint; varying vec4 T; varying vec3 P, N; varying vec2 U; varying vec4 I;
void main(){ P = position; N = normal; U = uv; I = info; T = tint; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
// info = (建物ごとの乱数, 高さ, 面の種類 0=隣と接する 1=開いている 2=道に面する 3=屋上 4=アーケード屋根, にぎわい)
const WALL_F = GLSL + `
varying vec3 P, N; varying vec2 U; varying vec4 I, T; uniform sampler2D tall, mat;
float sunlit(vec3 p){ float s = 1.; for (int i = 1; i < 15; i++){ float t = float(i) * float(i) * .32 + 1.; vec3 q = p + SUN * t;
  float h = texture2D(tall, (q.xz - gr.xy) / gr.z).r * 85.; s = min(s, 1. - smoothstep(0., 1.6, h - q.y)); } return s; }
float edge(float x, float a, float b, float w){ return smoothstep(a-w, a+w, x) * (1. - smoothstep(b-w, b+w, x)); }
void main(){
  float r = floor(I.x * 100. + .5) * .01 + .0037, H = I.y, k = floor(I.z + .5), busy = I.w, st = fract(r * 7.31), y = P.y;
  float aa = clamp(fwidth(U.x) + fwidth(U.y), .004, .6);
  vec3 a = st < .42 ? vec3(.58,.55,.50) : st < .58 ? vec3(.27,.225,.20) : st < .74 ? vec3(.38,.39,.40) : st < .88 ? vec3(.66,.64,.59) : vec3(.12,.12,.135); // 外壁は4つの落ち着いた色だけ
  float D0 = distance(P, eye), cap = 0.;
  if (T.r > 0.) { a = T.rgb; st = T.a; } else a *= .86 + .22 * fract(r * 31.7); // T: 上空写真・動画から測った色
  vec3 em = vec3(0.); float glass = 0.;
  if (k > 3.5){ // アーケードの屋根
    float rib = edge(fract(P.x * .33 + P.z * .1), .0, .12, .02);
    a = mix(vec3(.82,.84,.84), vec3(.45), rib); em = a * vec3(1.0,.90,.74) * (N.y < -.5 ? mix(.30, .11, night) : .06);
  } else if (k > 2.5){ a = vec3(.36,.37,.37) * (.8 + .35 * ns(P.xz * .6)); a *= .7 + .6 * mt(mat, P.xz * .3, D0, 60.).g; }
  else {
    float tile = max(1. - smoothstep(.0, .05, abs(fract(U.y * 5.) - .5) - .42), 0.);
    a *= mix(1., .93 + .07 * tile, 1. - smoothstep(.02, .12, aa));
    vec3 m1 = mt(mat, vec2(U.x, y) / 2.6 + r * 7., D0, 34.);
    a *= .72 + .56 * m1.g; a *= .80 + .40 * texture2D(mat, vec2(U.x * .09, y * .035) + r * 3.).g; // 近くの粗さと、遠目の雨だれ
    a *= .74 + .26 * smoothstep(0., 1.4, y);
    float g = 3.9;
    if (y > g && y < H - .9){
      float fh = 3.5, bay = st < .4 ? 2.4 : st < .7 ? 3.4 : 1.9;
      vec2 id = floor(vec2(U.x / bay, (y - g) / fh)); vec2 f = vec2(fract(U.x / bay) * bay, fract((y - g) / fh) * fh);
      float w = 0.;
      if (k > .5) w = st > .88 ? edge(f.x, .05, bay-.05, aa) * edge(f.y, .25, 3.35, aa)
        : st > .58 && st < .74 ? edge(f.y, .95, 2.65, aa) * (1. - edge(f.x, 0., .07, aa))
        : edge(f.x, .5, bay-.5, aa) * edge(f.y, .95, 2.6, aa) * (1. - edge(f.x, bay*.5-.03, bay*.5+.03, aa*.5));
      else w = h1(id + r * 91.) > .8 ? edge(f.x, .8, 1.5, aa) * edge(f.y, 1.3, 2.3, aa) : 0.;
      float lit = step(1. - (.16 + .30 * busy), h1(id + r * 173.));
      cap = w * step(.55, h1(id * 1.7 + r * 57.)) * smoothstep(.15, .75, h1(id * 2.3 + r)); float hd = w * (1. - smoothstep(.0, .5, fh - .85 - f.y)); // カーテン、窓の上の影
      vec3 tone = h1(id + 5. + r) > .55 ? vec3(1.,.66,.34) : h1(id + 9. + r) > .3 ? vec3(.95,.86,.68) : h1(id + 2.) > .5 ? vec3(.95,.30,.42) : vec3(.35,.62,.95);
      em = tone * lit * w * (.30 + .5 * h1(id * 3.1 + r)) * (.6 + .4 * f.y / fh);
      a = mix(a, mix(vec3(.045,.06,.075), vec3(.42,.40,.36), cap * .75) * (1. - .55 * hd), w); em *= .75 + .5 * h1(id * 5.3 + r); glass = w * (1. - .6 * cap);
      if (k > 1.5) a *= 1. - .35 * edge(f.y, .0, .10, aa);
    } else if (y <= g && k > 1.5){ // 1階の店先
      float un = 4.6, i = floor(U.x / un), x = fract(U.x / un) * un, t = h1(vec2(i, r * 211.));
      float open = edge(x, .25, un - .25, aa) * edge(y, .08, 2.75, aa), on = step(1. - (night > .5 ? .35 + .55 * busy : .62 - .24 * busy), h1(vec2(i + 7., r * 97.))); // 昼の飲み屋街はシャッターが多い
      a = mix(a, vec3(.10,.09,.09), .55);
      vec3 warm = mix(vec3(1.,.58,.24), vec3(1.,.86,.66), h1(vec2(i, r)));
      if (on < .5){ // シャッター
        vec3 sc = h1(vec2(i, r * 31.)) > .7 ? vec3(.40,.35,.29) : h1(vec2(i, r * 13.)) > .8 ? vec3(.16,.17,.19) : vec3(.44,.45,.45); a = mix(a, sc * (.75 + .25 * step(.5, fract(y * 9.)) * (1. - smoothstep(.02,.1,aa)) ), open);
      } else if (t < .42){ // 木の格子とのれん
        float lat = step(.45, fract(x * 6.)); lat = mix(lat, .55, smoothstep(.04, .15, aa));
        float nor = edge(x, 1.5, 3.1, aa) * edge(y, 1.75, 2.5, aa) * (1. - edge(fract((x-1.5) / .4), .0, .05, .02));
        vec3 nc = h1(vec2(i, 3.)) > .5 ? vec3(.018,.03,.10) : vec3(.24,.022,.018);
        a = mix(a, vec3(.19,.115,.07) * (.5 + .5 * lat), open); em = warm * open * (1. - lat) * .50;
        a = mix(a, nc, nor); em = mix(em, nc * .9, nor);
      } else if (t < .78){ // ガラスの店先
        float fr = edge(fract(x / 1.37), .0, .045, aa * .5); float sh = .55 + .45 * ns(vec2(x * 2.3, y * 3.) + i * 9.);
        a = mix(a, vec3(.06,.06,.07), open); em = warm * open * (1. - fr) * sh * sh * (.20 + .62 * smoothstep(.2, 2.6, y)) * (1. - .75 * edge(y, .1, .5 + .9 * h1(floor(vec2(x * 1.6, i))), .03)); glass = open * .7;
      } else { // バーの扉
        float d = edge(x, 1.7, 2.7, aa) * edge(y, .05, 2.2, aa), ln = edge(length(vec2(x - 3.2, y - 1.95)), -1., .13, aa);
        a = mix(a, vec3(.075,.068,.066), open); a = mix(a, h1(vec2(i, 5.)) > .5 ? vec3(.16,.05,.04) : vec3(.10,.065,.04), d);
        em = vec3(1.,.72,.42) * (ln * 2.2 + open * .30 * exp(-3. * length(vec2(x - 3.2, y - 1.95))));
      }
    } else if (y > H - .5) a *= .7;
  }
  vec3 V = normalize(P - eye), c;
  if (night < .5){
    float s = max(dot(N, SUN), 0.); if (s > 0. && k < 2.5) s *= sunlit(P + N * .4);
    float ao = texture2D(tall, (P.xz + N.xz * 2.5 - gr.xy) / gr.z).g * exp(-y / 11.);
    vec3 amb = (1. - .42 * ao) * mix(vec3(.42,.44,.47), vec3(.46,.52,.62), clamp(y / 20., 0., 1.)) * (.75 + .25 * N.y);
    if (k > 3.5) amb = vec3(.52,.55,.60); c = a * (amb + vec3(1.55,1.42,1.22) * s) + em * .22;
    vec3 R = reflect(V, N); vec3 sk = mix(vec3(.30,.29,.27) * (.5 + .7 * ns(R.xz * 7. + y * .3)), skyc(vec3(R.x, abs(R.y), R.z)), smoothstep(.02, .38, R.y + y * .012)); // 向かいの建物と空の映り込み
    c += glass * sk * (.18 + .6 * pow(1. - abs(dot(V, N)), 3.));
  } else {
    vec3 L = spill(P.xz + N.xz * 2.2) * exp(-max(y - 2.5, 0.) / 5.0) * .72;
    c = a * (vec3(.050,.052,.080) + L) + em * 1.35;
    c += glass * (1. - step(.02, em.r)) * vec3(.012,.013,.03);
  }
  gl_FragColor = vec4(fin(c, P), 1.);
}`;
const GROUND_F = GLSL + `
varying vec3 P, N; varying vec2 U; uniform sampler2D splat, shade, mirror, mat, tall; uniform vec2 res;
float grid(vec2 p, vec2 s, float w){ vec2 q = abs(fract(p / s) - .5) * s; vec2 f = fwidth(p); vec2 g = smoothstep(s*.5 - w - f, s*.5 - w + f, q);
  return max(g.x, g.y) * (1. - smoothstep(.12, .5, max(f.x, f.y))); }
void main(){
  vec2 q = P.xz, t = (q - gr.xy) / gr.z; vec4 s = texture2D(splat, t); bool inside = t.x > 0. && t.x < 1. && t.y > 0. && t.y < 1.;
  if (!inside) s = vec4(.4, 0., 0., 1.);
  float ca = .9636, sa = .2674; vec2 b = vec2(ca * q.x + sa * q.y, -sa * q.x + ca * q.y); // 街区の向き（約15.5度）に合わせる
  float n = ns(q * 1.3) * .5 + ns(q * 7.) * .3 + ns(q * 38.) * .2;
  float D0 = distance(P, eye); vec3 m1 = mt(mat, b / 1.7, D0, 26.), m2 = mt(mat, b.yx / 2.3 + .37, D0, 40.);
  vec3 asph = vec3(.150,.150,.148) * (.72 + .46 * n) * (.45 + 1.1 * m1.r) * (.8 + .4 * ns(b * vec2(.09, .5)));
  vec3 slab = vec3(.44,.41,.345) * (.80 + .36 * n) * (.62 + .76 * m2.b) * (1. - .28 * grid(b, vec2(.6), .008));
  vec2 c2 = floor(b / vec2(.9, .45)); vec3 pave = mix(vec3(.46,.40,.34), vec3(.30,.23,.20), step(.62, h1(c2))) * (.82 + .32 * n) * (.68 + .64 * m2.b) * (1. - .35 * grid(b, vec2(.9, .45), .006));
  vec3 a = mix(slab, asph, s.r); a = mix(a, pave, s.g); a = mix(a, vec3(.74,.74,.70) * (.75 + .4 * n), s.b * .88);
  a = mix(vec3(.10,.15,.055) * (.6 + .9 * n), a, inside ? s.a : 1.);
  vec3 V = normalize(P - eye), c; float d = distance(P, eye);
  if (night < .5){
    float sh = 1.; if (inside) { sh = 0.; for (int i = 0; i < 5; i++) { vec2 o = i == 0 ? vec2(0.) : i == 1 ? vec2(1.,.4) : i == 2 ? vec2(-.4,1.) : i == 3 ? vec2(-1.,-.4) : vec2(.4,-1.); sh += texture2D(shade, t + o * .55 / gr.z).r * .2; } } // 影の縁をやわらかく
    c = a * (vec3(.58,.62,.68) * (inside ? 1. - .4 * texture2D(tall, t).g : 1.) + vec3(1.35,1.24,1.06) * sh);
  } else {
    c = a * (vec3(.048,.050,.074) + (inside ? spill(q) : vec3(.03)) * 1.15);
    float wet = smoothstep(.30, .72, ns(q * .22 + 4.) * .65 + ns(q * .9) * .35); // 水たまりのむら
    vec2 uv = gl_FragCoord.xy / res; float rough = mix(.020, .004, wet);
    vec2 j = (vec2(ns(q * 24.), ns(q * 24. + 31.)) - .5 + (m1.rg - .5) * .8 * (1. - wet)) * rough;
    vec3 m = vec3(0.); for (int i = 0; i < 6; i++){ float o = (float(i) - 2.5) * rough * .9; vec3 e = texture2D(mirror, uv + j + vec2(0., o)).rgb; m += pow(e, vec3(2.2)); }
    float fr = .05 + .95 * pow(1. - abs(V.y), 4.);
    c += m / 6. * mix(.22, .80, wet) * fr;
  }
  gl_FragColor = vec4(fin(c, P), 1.);
}`;
const SIGN_F = GLSL + `varying vec3 P, N; varying vec2 U; uniform sampler2D atlas;
void main(){ vec4 t = texture2D(atlas, U); vec3 a = pow(t.rgb, vec3(2.2)), c;
  if (night < .5) c = a * (vec3(.62,.66,.72) + vec3(.75,.7,.6) * max(dot(N, SUN), 0.)); else c = a * 1.55 + a * a * .8;
  gl_FragColor = vec4(fin(c, P), 1.); }`;
const PROP_V = `attribute vec3 color; attribute float lum; varying vec3 P, N, C; varying float E;
void main(){ P = position; N = normal; C = color; E = lum; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const PROP_F = GLSL + `varying vec3 P, N, C; varying float E;
void main(){ vec3 a = C * (E < -.5 ? .65 + .7 * ns(P.xz * 5. + P.y * 6.) : 1.), c;
  if (night < .5) c = a * (vec3(.45,.5,.58) * (.8 + .2 * N.y) + vec3(1.2,1.1,.95) * max(dot(N, SUN), 0.)) + a * max(E, 0.) * .3;
  else c = a * (vec3(.03,.035,.06) + spill(P.xz) * exp(-max(P.y - 2.5, 0.) / 6.) * 1.2) + a * max(E, 0.) * 1.8;
  gl_FragColor = vec4(fin(c, P), 1.); }`;

function canvas(n, m = n) { const c = document.createElement('canvas'); c.width = n; c.height = m; return [c, c.getContext('2d', {willReadFrequently: false})]; }
function trace(g, a, close) { g.moveTo(a[0], a[1]); for (let i = 2; i < a.length; i += 2) g.lineTo(a[i], a[i + 1]); if (close) g.closePath(); }
function world(g, n) { g.setTransform(n / GROUND.s, 0, 0, n / GROUND.s, -GROUND.x * n / GROUND.s, -GROUND.z * n / GROUND.s); }
function tex(c, mip = true) {
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.generateMipmaps = mip;
  t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; return t;
}

// ---- 看板の絵（すべて一般名詞の架空の看板）
const INK = [['#f6efe0', '#1a1512'], ['#c2261c', '#fff3dc'], ['#12275a', '#f4ead2'], ['#111114', '#ffd9a0'], ['#e9b23a', '#231510'], ['#ece9e2', '#b3201a'], ['#b8202a', '#fff'], ['#1f6b4c', '#f2f7ec']];
// 壁の写真が無い東側の色。動画の流川・薬研堀通りから拾った割合（ベージュ・白灰・灰・茶・赤れんが・墨）
const STREETC = [[.40,.36,.29,.30], [.40,.36,.29,.62], [.52,.51,.48,.20], [.52,.51,.48,.30], [.25,.25,.245,.62], [.25,.25,.245,.20], [.20,.15,.115,.50], [.37,.16,.095,.50], [.055,.057,.063,.80], [.46,.37,.30,.24]];
const FACE = ['"Dela Gothic One"', '"Yuji Boku"', '"Zen Old Mincho"'];
const TALL = ['焼鳥', 'お好み焼', '小料理', '炉端焼', 'スナック', '立呑み', '鉄板焼', '海鮮', 'おでん', 'ワイン', '珈琲', '酒場', '牡蠣', '麺', '鮨', 'カラオケ'];
const WIDE = ['大衆酒場', 'BAR', '焼鳥', '小料理', 'スナック', '鮨', 'COCKTAIL', '炭火焼', 'おばんざい', 'WINE', '喫茶', '麺処', '居酒屋', 'MUSIC', '酒と肴', '串揚げ', 'DINING', '餃子', '個室', '日本酒', 'CLUB', '牡蠣', '鍋', 'COFFEE', '立呑み', 'DARTS', '鉄板焼', '寿司', 'LOUNGE', 'ビール', '焼肉', '定食'];
const LONG = ['大衆酒場', 'お好み焼', '焼鳥と日本酒', '喫茶室', '炭火焼肉', '海鮮市場', '酒と肴', 'CRAFT BEER', '麺処', '小料理', '串揚げ酒場', '鉄板焼', 'WINE & DINING', '餃子酒場', 'おでん', 'COFFEE STAND'];
const STREET = ['アリスガーデン', '流川通り', '薬研堀通り', 'えびす通り', '中央通り', '並木通り', '本通り', '新天地公園'];
function atlas() {
  const [c, g] = canvas(2048), at = {tall: [], panel: [], long: [], street: []};
  g.fillStyle = '#17171a'; g.fillRect(0, 0, 2048, 2048); g.textAlign = 'center'; g.textBaseline = 'middle';
  const put = (list, x, y, w, h, ink, txt, i, vert) => {
    g.fillStyle = ink[0]; g.fillRect(x + 2, y + 2, w - 4, h - 4);
    const gl = g.createRadialGradient(x + w / 2, y + h / 2, 0, x + w / 2, y + h / 2, Math.max(w, h) * .6); gl.addColorStop(0, 'rgba(255,255,255,.20)'); gl.addColorStop(1, 'rgba(0,0,0,.28)');
    g.fillStyle = gl; g.fillRect(x + 2, y + 2, w - 4, h - 4);
    if (i % 3 === 0) { g.strokeStyle = ink[1]; g.lineWidth = 3; g.strokeRect(x + 11, y + 11, w - 22, h - 22); }
    g.fillStyle = ink[1]; const f = FACE[i % 3];
    if (vert) { const s = Math.min(w * .74, h * .86 / txt.length); g.font = `${s}px ${f},serif`; [...txt].forEach((ch, k) => { const cy = y + h / 2 + (k - (txt.length - 1) / 2) * s * 1.06; if (ch === 'ー') { g.save(); g.translate(x + w / 2, cy); g.rotate(Math.PI / 2); g.scale(1, -1); g.fillText(ch, 0, 0); g.restore(); } else g.fillText(ch, x + w / 2, cy); }); }
    else { let s = h * .62; g.font = `${s}px ${f},serif`; s *= Math.min(1, (w - 34) / g.measureText(txt).width); g.font = `${s}px ${f},serif`; g.fillText(txt, x + w / 2, y + h / 2 + s * .04); }
    list.push({u: [x + 3, y + 3, x + w - 3, y + h - 3].map(v => v / 2048), c: ink[0], a: w / h});
  };
  TALL.forEach((t, i) => put(at.tall, i * 128, 0, 128, 640, INK[(i * 5) % 8], t, i, true));
  WIDE.forEach((t, i) => put(at.panel, i % 8 * 256, 640 + (i >> 3) * 128, 256, 128, INK[(i * 3 + (i >> 3)) % 8], t, i));
  LONG.forEach((t, i) => put(at.long, i % 4 * 512, 1152 + (i >> 2) * 128, 512, 128, INK[(i * 5 + (i >> 2)) % 8], t, i));
  STREET.forEach((t, i) => put(at.street, i % 4 * 512, 1664 + (i >> 2) * 128, 512, 128, ['#17428f', '#ffffff'], t, 2));
  at.dark = [10, 1950, 20, 1960].map(v => v / 2048); at.tex = tex(c); return at;
}

function buildCity(D, renderer, img) {
  const small = Math.min(screen.width, screen.height) < 700, N = small ? 3072 : 4096;
  const S = GROUND.s, W = D.walk, LANT = r => /流川|薬研/.test(r.n || ''); // 石畳の歩道と2灯の街灯がある通り
  const roads = D.roads.map(r => ({...r, w: r.n === '中央通り' ? 15 : LANT(r) ? 4.9 : WIDTH[r.c] || 0, ped: r.c === 'pedestrian' || !!r.cov}));
  // 道の最寄り検索
  const segs = []; for (const r of roads) for (let i = 0; i + 3 < r.l.length; i += 2) segs.push({r, x: r.l[i], z: r.l[i + 1], dx: r.l[i + 2] - r.l[i], dz: r.l[i + 3] - r.l[i + 1]});
  function near(x, z, ok, lim = 40) {
    let best = null, bd = lim;
    for (const s of segs) { if (!ok(s.r)) continue; const L = s.dx * s.dx + s.dz * s.dz || 1e-9, t = Math.max(0, Math.min(1, ((x - s.x) * s.dx + (z - s.z) * s.dz) / L)), px = s.x + s.dx * t, pz = s.z + s.dz * t, d = Math.hypot(x - px, z - pz); if (d < bd) { bd = d; best = {r: s.r, d, px, pz, ux: s.dx / Math.sqrt(L), uz: s.dz / Math.sqrt(L)}; } }
    return best;
  }
  const car = r => r.w > 0 && !r.ped && r.c !== 'tram', street = r => car(r) || r.ped;
  // にぎわい：流川・薬研堀・新天地の夜の街は濃く、西側は控えめ
  const busy = (x, z) => Math.max(0, Math.min(1, (x + 60) / 70)) * Math.max(.35, Math.min(1, (z + 250) / 90));

  // ---- 地面の絵 R=アスファルト G=石畳 B=白線 A=1-緑
  const [sc, sg] = canvas(N); sg.fillStyle = '#000'; sg.fillRect(0, 0, N, N); world(sg, N); sg.lineCap = sg.lineJoin = 'round';
  const line = (r, w, col) => { sg.strokeStyle = col; sg.lineWidth = w; sg.beginPath(); trace(sg, r.l); sg.stroke(); };
  for (const r of roads) if (r.c === 'footway' && !r.cov) line(r, 2.6, '#006000');
  for (const a of D.areas) { sg.fillStyle = a.c === 'park' ? '#303000' : '#00ff00'; if (a.c === 'grass') continue; sg.beginPath(); trace(sg, a.p, true); sg.fill(); }
  for (const r of roads) if (r.ped) line(r, 11, '#0f0');
  const big = r => ['secondary', 'tertiary'].includes(r.c);
  for (const r of roads) if (car(r) && big(r)) line(r, r.w + .5, '#000060');           // 縁石
  for (const r of roads) if (car(r) && !big(r)) if (!LANT(r)) line(r, r.w + 3, '#f00');
  for (const r of roads) if (car(r) && !big(r)) line(r, LANT(r) ? r.w + .3 : r.w - .6, LANT(r) ? '#000050' : '#f000d8');          // 路側の白線
  for (const r of roads) if (car(r)) line(r, big(r) || LANT(r) ? r.w : r.w - .9, '#f00');
  for (const r of roads) if (r.c === 'tram') line(r, r.w, '#f00');
  sg.lineCap = 'butt';
  for (const r of roads) if (r.c === 'tertiary') { sg.setLineDash([4, 4]); for (const o of r.w > 12 ? [-3.6, 0, 3.6] : [0]) { sg.save(); const a = r.l, n = a.length, L = Math.hypot(a[n - 2] - a[0], a[n - 1] - a[1]) || 1; sg.translate(-(a[n - 1] - a[1]) / L * o, (a[n - 2] - a[0]) / L * o); line(r, .16, '#ff00d0'); sg.restore(); } sg.setLineDash([]); }
  for (const r of roads) if (r.c === 'tram') for (const o of [-.72, .72]) { const a = r.l, n = a.length, L = Math.hypot(a[n - 2] - a[0], a[n - 1] - a[1]) || 1; sg.save(); sg.translate(-(a[n - 1] - a[1]) / L * o, (a[n - 2] - a[0]) / L * o); line(r, .14, '#a00090'); sg.restore(); }
  const cr = D.pts.crossing || [];
  for (let i = 0; i < cr.length; i += 2) { const q = near(cr[i], cr[i + 1], r => car(r) && big(r), 4); if (!q) continue;
    const w = q.r.w; sg.save(); sg.translate(q.px, q.pz); sg.rotate(Math.atan2(q.uz, q.ux)); sg.fillStyle = '#f00'; sg.fillRect(-2.6, -w / 2, 5.2, w); sg.fillStyle = '#ff00e8'; for (let v = -w / 2 + .45; v < w / 2 - .4; v += .9) sg.fillRect(-2, v, 4, .45); sg.restore(); }
  sg.globalCompositeOperation = 'destination-out'; sg.globalAlpha = .9; for (const a of D.areas) if (a.c === 'grass') { sg.beginPath(); trace(sg, a.p, true); sg.fill(); }

  // ---- 歩ける範囲（0.25m）と、建物の高さの絵（昼の影用）
  const M = Math.round(S * 4), [oc] = canvas(M), og = oc.getContext('2d', {willReadFrequently: true}); og.fillStyle = '#000'; og.fillRect(0, 0, M, M); world(og, M); og.lineJoin = 'round'; og.lineWidth = .56; og.fillStyle = og.strokeStyle = '#fff';
  const [hc, hg] = canvas(1024); hg.fillStyle = '#000'; hg.fillRect(0, 0, 1024, 1024); world(hg, 1024);
  const solid = b => !b.roof && !(b.m > 2.3);
  // 新天地公園の西の縁：赤茶のタイルの段と石碑（動画から。寸法は目測）
  const PK = {x: -5.2, z: 20.6, a: -Math.atan2(20, -6) + Math.PI, W: []}; { const dx = 6 / 20.9, dz = -20 / 20.9; PK.dx = dx; PK.dz = dz; PK.a = Math.atan2(-dz, dx); PK.W = [[-8, 1.2, .5, 1.0], [-3.2, 2.6, 1.3, 4.2], [-12.4, 7.2, .5, 1.0], [2.2, 7.8, .5, 1.0]]; } // [沿った位置, 長さ, 厚み, 高さ]
  const box4 = ([s, w, d]) => { const c = [PK.x + PK.dx * s, PK.z + PK.dz * s], p = []; for (const [i, k] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) p.push(c[0] + PK.dx * w / 2 * i - PK.dz * d / 2 * k, c[1] + PK.dz * w / 2 * i + PK.dx * d / 2 * k); return p; };
  const path = (g, b) => { g.beginPath(); trace(g, b.p, true); for (const i of b.i || []) trace(g, i, true); };
  for (const b of D.b) if (solid(b)) { path(og, b); og.fill('evenodd'); og.stroke(); }
  const parts = b => b.f ? b.f.map(f => { const p = []; let h = 0; for (let i = 0; i < f.length; i += 3) { p.push(f[i], f[i + 2]); h += f[i + 1] * 3 / f.length; } return {p, h}; }) : [b], PT = D.b.filter(b => !b.roof).flatMap(parts);
  for (const b of [...PT].sort((a, c) => a.h - c.h)) { const v = Math.min(255, Math.round(b.h / 85 * 255)); hg.fillStyle = `rgb(${v},${v},${v})`; path(hg, b); hg.fill('evenodd'); }
  for (const w of PK.W) { og.beginPath(); trace(og, box4(w), true); og.fill(); }
  const od = og.getImageData(0, 0, M, M).data, occ = new Uint8Array(M * M); for (let i = 0; i < occ.length; i++) occ[i] = od[i * 4] > 100 ? 1 : 0;
  oc.width = 1;
  { const im = hg.getImageData(0, 0, 1024, 1024), d = im.data, n = 1024, R_ = 9; let a = new Float32Array(n * n), b = new Float32Array(n * n); for (let i = 0; i < a.length; i++) a[i] = Math.min(1, d[i * 4] / 40); // まわりの建て込み具合（路地の暗がり用）
    for (let pass = 0; pass < 2; pass++) for (const [s, t] of [[1, n], [n, 1]]) { for (let r = 0; r < n; r++) { let v = 0; for (let i = -R_; i < n; i++) { if (i + R_ < n) v += a[r * t + (i + R_) * s]; if (i - R_ - 1 >= 0) v -= a[r * t + (i - R_ - 1) * s]; if (i >= 0) b[r * t + i * s] = v / (2 * R_ + 1); } } [a, b] = [b, a]; }
    for (let i = 0; i < a.length; i++) d[i * 4 + 1] = Math.min(255, a[i] * 255); hg.putImageData(im, 0, 0); }
  const blocked = (x, z) => { const i = Math.floor((x - GROUND.x) * 4), k = Math.floor((z - GROUND.z) * 4); return i < 0 || k < 0 || i >= M || k >= M || occ[k * M + i] === 1; };
  const canWalk = (x, z) => x > W[0] && x < W[2] && z > W[1] && z < W[3] && !blocked(x, z);

  // ---- 昼の影（太陽の向きへ形をずらして塗る）
  const [dc, dg] = canvas(2048); dg.fillStyle = '#fff'; dg.fillRect(0, 0, 2048, 2048); world(dg, 2048); dg.fillStyle = '#000';
  for (const b of PT) { const ox = -SUN.x / SUN.y * b.h, oz = -SUN.z / SUN.y * b.h, a = b.p;
    for (let i = 0; i < a.length; i += 2) { const j = (i + 2) % a.length; dg.beginPath(); dg.moveTo(a[i], a[i + 1]); dg.lineTo(a[j], a[j + 1]); dg.lineTo(a[j] + ox, a[j + 1] + oz); dg.lineTo(a[i] + ox, a[i + 1] + oz); dg.fill(); }
    dg.save(); dg.translate(ox, oz); dg.beginPath(); trace(dg, a, true); dg.fill(); dg.restore(); }

  // ---- 夜の明かりの絵
  const [lc, lg] = canvas(1024); lg.fillStyle = '#000'; lg.fillRect(0, 0, 1024, 1024); world(lg, 1024); lg.globalCompositeOperation = 'lighter';
  const halo = []; // 光のにじみ
  const pool = (x, z, r, col, a) => { const g = lg.createRadialGradient(x, z, 0, x, z, r); g.addColorStop(0, col); g.addColorStop(.35, col + '70'); g.addColorStop(1, col + '00'); lg.globalAlpha = a; lg.fillStyle = g; lg.fillRect(x - r, z - r, 2 * r, 2 * r); };

  // ---- 建物
  const V = {p: [], n: [], u: [], i: [], c: [], x: []}; let tint = [-1, 0, 0, 0]; const G = {p: [], n: [], u: [], x: []}, PR = {p: [], n: [], c: [], e: [], x: []};
  const at = atlas(), deco = []; // deco: 自転車・植栽・路地の赤ちょうちん
  const wallQuad = (x0, z0, x1, z1, y0, y1, nx, nz, info, u0 = 0) => { const o = V.p.length / 3, L = Math.hypot(x1 - x0, z1 - z0); V.p.push(x0, y0, z0, x1, y0, z1, x1, y1, z1, x0, y1, z0); for (let k = 0; k < 4; k++) { V.n.push(nx, 0, nz); V.i.push(...info); V.c.push(...tint); } V.u.push(u0, y0, u0 + L, y0, u0 + L, y1, u0, y1); V.x.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  const cap = (rings, y, up, info) => { const o = V.p.length / 3, sh = rings.map(a => { const r = []; for (let i = 0; i < a.length; i += 2) r.push(new THREE.Vector2(a[i], a[i + 1])); return r; }); for (const r of sh) for (const v of r) { V.p.push(v.x, y, v.y); V.n.push(0, up, 0); V.u.push(v.x, v.y); V.i.push(...info); V.c.push(...tint); } for (const f of THREE.ShapeUtils.triangulateShape(sh[0], sh.slice(1))) V.x.push(o + f[0], o + f[1], o + f[2]); };
  // LOD2の壁（上端が斜めのものもある）と屋根
  const wall8 = (w, o, nx, nz, info) => { const [x0, z0, x1, z1, a, b, c, d] = w.slice(o, o + 8), L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, u0 = x0 * ux + z0 * uz, k = V.p.length / 3; V.p.push(x0, a, z0, x1, b, z1, x1, d, z1, x0, c, z0); for (let i = 0; i < 4; i++) { V.n.push(nx, 0, nz); V.i.push(...info); V.c.push(...tint); } V.u.push(u0, a, u0 + L, b, u0 + L, d, u0, c); V.x.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  const roof3 = (f, info) => { const k = V.p.length / 3, r = []; for (let i = 0; i < f.length; i += 3) { r.push(new THREE.Vector2(f[i], f[i + 2])); V.p.push(f[i], f[i + 1], f[i + 2]); V.u.push(f[i], f[i + 2]); V.i.push(...info); V.c.push(...tint); } const a = new THREE.Vector3(f[0], f[1], f[2]), q = new THREE.Vector3(), n = new THREE.Vector3(); for (let i = 3; i + 5 < f.length; i += 3) n.add(q.set(f[i] - a.x, f[i + 1] - a.y, f[i + 2] - a.z).cross(new THREE.Vector3(f[i + 3] - a.x, f[i + 4] - a.y, f[i + 5] - a.z))); n.normalize(); if (n.y < 0) n.negate(); for (let i = 0; i < r.length; i++) V.n.push(n.x, n.y, n.z); for (const t of THREE.ShapeUtils.triangulateShape(r, [])) V.x.push(k + t[0], k + t[1], k + t[2]); };
  // 看板 1枚（表面だけ）: 中心・向き n・大きさ
  const face = (x, y, z, nx, nz, w, h, u) => { const o = G.p.length / 3, rx = nz * w / 2, rz = -nx * w / 2; G.p.push(x - rx, y - h / 2, z - rz, x + rx, y - h / 2, z + rz, x + rx, y + h / 2, z + rz, x - rx, y + h / 2, z - rz); for (let k = 0; k < 4; k++) G.n.push(nx, 0, nz); G.u.push(u[0], u[3], u[2], u[3], u[2], u[1], u[0], u[1]); G.x.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  const board = (x, y, z, nx, nz, w, h, t, u) => { face(x + nx * t / 2, y, z + nz * t / 2, nx, nz, w, h, u); face(x - nx * t / 2, y, z - nz * t / 2, -nx, -nz, w, h, u); const rx = nz, rz = -nx; face(x + rx * w / 2, y, z + rz * w / 2, rx, rz, t, h, at.dark); face(x - rx * w / 2, y, z - rz * w / 2, -rx, -rz, t, h, at.dark); };
  D.b.forEach((b, bi) => {
    const a = b.p, r = b.r, cx = a[0], cz = a[1], inW = cx > W[0] - 20 && cx < W[2] + 20 && cz > W[1] - 20 && cz < W[3] + 20;
    const y0 = b.m || 0, bz = busy(cx, cz), sty = b.s === 2 ? .66 : b.s === 1 ? .5 : [.2, .3, .5, .8][Math.floor(hash(bi * 4.1) * 3.4)];
    tint = b.roof ? [-1, 0, 0, 0] : b.c ? [...b.c, sty] : STREETC[Math.floor(hash(bi * 6.3 + 2) * STREETC.length)].map((v, i) => i < 3 ? v * (.85 + .3 * hash(bi * 2.2)) : v);
    if (b.roof) { const inf = [r, b.h, 4, 0]; cap([a, ...(b.i || [])], b.h, 1, inf); cap([a, ...(b.i || [])], y0, -1, inf); }
    else if (b.f) for (const f of b.f) roof3(f, [r, b.h, 3, bz]); else cap([a, ...(b.i || [])], b.h - .5, 1, [r, b.h, 3, bz]);
    if (b.w) for (let o = 0; o < b.w.length; o += 8) { const w = b.w, L = Math.hypot(w[o + 2] - w[o], w[o + 3] - w[o + 1]); if (L < .05) continue; const nx = (w[o + 3] - w[o + 1]) / L, nz = -(w[o + 2] - w[o]) / L, mx = (w[o] + w[o + 2]) / 2, mz = (w[o + 1] + w[o + 3]) / 2; let k = 1;
      if (inW) { if (blocked(mx + nx * 1.1, mz + nz * 1.1) || blocked(mx + nx * 2.4, mz + nz * 2.4)) k = w[o + 4] > 4 ? 1 : 0; else if (w[o + 4] < 1 && L > .8) { const q = near(mx + nx * 3, mz + nz * 3, r_ => street(r_) || r_.c === 'footway' || r_.c === 'sidewalk', 13); if (q) { const ox = q.px - mx, oz = q.pz - mz; if (ox * nx + oz * nz > .5 * Math.hypot(ox, oz)) k = 2; } } }
      wall8(w, o, nx, nz, [r, Math.max(w[o + 6], w[o + 7]), k, bz]); }
    let area = 0; for (let i = 0; i < a.length; i += 2) { const j = (i + 2) % a.length; area += a[i] * a[j + 1] - a[j] * a[i + 1]; } const sg_ = area > 0 ? 1 : -1; area = Math.abs(area) / 2;
    [a, ...(b.i || [])].forEach(ring => { let u0 = 0;
      for (let i = 0; i < ring.length; i += 2) { const j = (i + 2) % ring.length, x0 = ring[i], z0 = ring[i + 1], x1 = ring[j], z1 = ring[j + 1], L = Math.hypot(x1 - x0, z1 - z0); if (L < .05) continue;
        const dx = (x1 - x0) / L, dz = (z1 - z0) / L, nx = dz * sg_, nz = -dx * sg_, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
        let k = 1, q = null;
        if (b.roof) k = 4; else if (inW) { if (blocked(mx + nx * 1.1, mz + nz * 1.1) || blocked(mx + nx * 2.4, mz + nz * 2.4)) k = 0; else { q = near(mx + nx * 3, mz + nz * 3, r_ => street(r_) || r_.c === 'footway' || r_.c === 'sidewalk', 13); if (q && L > 1.6) { const ox = q.px - mx, oz = q.pz - mz; if (ox * nx + oz * nz > .5 * Math.hypot(ox, oz)) k = 2; } } }
        if (!b.w) wallQuad(x0, z0, x1, z1, y0, b.h, nx, nz, [r, b.h, k, bz], u0); u0 += L + 1.3;
        if (k !== 2 || y0 > 2.3) continue;
        const s = hash(bi * 7.7 + i), bb = Math.max(bz, q.r.ped ? .7 : 0);
        for (let t = 2.3; t < L; t += 4.6) if (hash(bi + i * 3.1 + t) < .3 + .65 * bb) pool(x0 + dx * t + nx * 1.4, z0 + dz * t + nz * 1.4, 6.5, hash(t + bi) > .3 ? '#ffb068' : '#ffe2b8', .20 + .22 * bb);
        for (let t = 1.2, g = 0; t < L - 1 && !q.r.ped; t += 3.1, g++) { const v = hash(bi * 9.1 + i * 2.3 + g); if (v < .10) deco.push([v < .055 ? 0 : 1, x0 + dx * t + nx * .75, z0 + dz * t + nz * .75, Math.atan2(nx, nz), v * 100]); else if (v > .10 && v < .15) deco.push([3, x0 + dx * t + nx * .5, z0 + dz * t + nz * .5, Math.atan2(nx, nz), v * 100]); else if (v > .15 && v < .15 + .10 * bb) deco.push([4, x0 + dx * t + nx * 1.05, z0 + dz * t + nz * 1.05, Math.atan2(nx, nz), v * 100]); else if (v > .3 && v < .3 + .11 * bb) deco.push([5, x0 + dx * t, z0 + dz * t, Math.atan2(nx, nz), v * 100]); else if (v > .5 && v < .512) deco.push([6, x0 + dx * t + nx * .5, z0 + dz * t + nz * .5, Math.atan2(nx, nz), v * 100]); else if (v > .93 && q.r.w < 6 && !q.r.n) deco.push([2, x0 + dx * t + nx * .5, z0 + dz * t + nz * .5, 0, v]); }
        if (L > 2.6 && L < 30 && hash(bi * 3.3 + i) < .3 + .6 * bb) { // 店先の横看板
          const nn = Math.max(1, Math.min(4, Math.round(L / 6))); for (let n = 0; n < nn; n++) { const S_ = at.long[Math.floor(hash(bi * 1.7 + i + n * 5) * 16)], w = Math.min(L / nn - .5, 3.6), t = L * (n + .5) / nn, px = x0 + dx * t, pz = z0 + dz * t; board(px + nx * .14, 3.3, pz + nz * .14, nx, nz, w, w / S_.a, .2, S_.u); pool(px + nx * 1.6, pz + nz * 1.6, 5, S_.c, .22); } }
        if (L > 3 && s < .22 + .72 * bb && b.h > 8) { // 袖看板（ビルの縦の看板）
          const e = hash(bi + 9) > .5 ? .45 : L - .45, px = x0 + dx * e, pz = z0 + dz * e, w = 1.05, out_ = .2 + w / 2, ax = px + nx * out_, az = pz + nz * out_;
          if (hash(bi * 2.9) < .36) { const S_ = at.tall[Math.floor(hash(bi * 5.1) * 16)], h = Math.min(b.h - 5, 5.2); if (h > 2.4) { board(ax, 4.3 + h / 2, az, dx, dz, Math.min(w, h / 5 * 1.0), h, .22, S_.u); pool(ax, az, 9, S_.c, .34); halo.push(ax, 4.3 + h / 2, az, S_.c, 5.5); } }
          else { const n = Math.min(9, Math.floor((b.h - 4.8) / .62)); let c0 = null; for (let m = 0; m < n; m++) { const S_ = at.panel[Math.floor(hash(bi * 3.7 + m * 1.9) * 32)]; board(ax, 4.5 + m * .60, az, dx, dz, w, .54, .2, S_.u); if (m % 3 === 1) { pool(ax, az, 8, S_.c, .2); c0 = S_.c; } } if (c0) halo.push(ax, 4.5 + n * .3, az, c0, 5); } }
      } });
    if (!b.roof && !b.f && area > 70 && b.h > 11) { const c = [0, 0]; for (let i = 0; i < a.length; i += 2) { c[0] += a[i] * 2 / a.length; c[1] += a[i + 1] * 2 / a.length; } // 塔屋
      const w = Math.min(3, Math.sqrt(area) * .22), an = Math.atan2(a[3] - a[1], a[2] - a[0]), C = Math.cos(an) * w, Z = Math.sin(an) * w, q4 = [c[0] - C + Z, c[1] - Z - C, c[0] + C + Z, c[1] + Z - C, c[0] + C - Z, c[1] + Z + C, c[0] - C - Z, c[1] - Z + C], T = b.h + 2.4 + r;
      cap([q4], T, 1, [r, 99, 3, 0]); for (let i = 0; i < 8; i += 2) { const j = (i + 2) % 8, L = Math.hypot(q4[j] - q4[i], q4[j + 1] - q4[i + 1]); wallQuad(q4[i], q4[i + 1], q4[j], q4[j + 1], b.h - .5, T, (q4[j + 1] - q4[i + 1]) / L, -(q4[j] - q4[i]) / L, [r, b.h - 5, 0, 0]); } }
  });

  // ---- 街の小物
  const add = (geo, m, col, e = 0) => { geo = geo.index ? geo.toNonIndexed() : geo; geo.applyMatrix4(m); const p = geo.attributes.position.array, n = geo.attributes.normal.array, c = new THREE.Color(col).convertSRGBToLinear(); for (let i = 0; i < p.length; i += 3) { PR.p.push(p[i], p[i + 1], p[i + 2]); PR.n.push(n[i], n[i + 1], n[i + 2]); PR.c.push(c.r, c.g, c.b); PR.e.push(e); } };
  const M4 = (x, y, z, ry = 0) => new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
  const bx = (x, y, z, w, h, d, ry, col, e, ox = 0, oz = 0) => { const c = Math.cos(ry), s = Math.sin(ry); add(new THREE.BoxGeometry(w, h, d), M4(x + ox * c + oz * s, y, z - ox * s + oz * c, ry), col, e); };
  const cy = (x, y, z, r0, r1, h, col, e) => add(new THREE.CylinderGeometry(r1, r0, h, 8), M4(x, y, z), col, e);
  const each = (k, f) => { const a = D.pts[k] || []; for (let i = 0; i < a.length; i += 2) f(a[i], a[i + 1], i); };
  const away = (x, z) => { let bestA = 0, bestD = -1; for (let t = 0; t < 16; t++) { const an = t / 16 * 2 * Math.PI; let d = 0; while (d < 6 && !blocked(x + Math.sin(an) * (d + 1), z + Math.cos(an) * (d + 1))) d += .5; if (d > bestD) { bestD = d; bestA = an; } } return bestA; };
  const vend = (x, z, an, i) => { const c = ['#c8281e', '#1f4fa8', '#e9e9e6'][i / 2 % 3]; bx(x, .92, z, 1, 1.84, .7, an, c, 0); bx(x, 1.27, z, .86, .78, .02, an, '#f3f8ff', .75, 0, .36); for (let n = 0; n < 12; n++) bx(x, 1.12 + (n > 5 ? .32 : 0), z, .07, .2, .03, an, ['#d33', '#2a7', '#fc3', '#26b', '#742', '#eee'][n % 6], .3, -.33 + n % 6 * .13, .375); pool(x + Math.sin(an) * 1.2, z + Math.cos(an) * 1.2, 5, '#cfe4ff', .5); };
  each('vending_machine', (x, z, i) => { const an = away(x, z); for (let d = 0; d < 3 && blocked(x, z); d += .3) { x += Math.sin(an) * .3; z += Math.cos(an) * .3; } vend(x, z, an, i); });
  each('post_box', (x, z) => { const an = away(x, z); bx(x, 1, z, .46, .7, .4, an, '#c4201a', 0); bx(x, .33, z, .2, .66, .2, an, '#8f1a16', 0); });
  each('bench', (x, z) => { const an = away(x, z); bx(x, .43, z, 1.7, .06, .45, an, '#7a5636', 0); for (const o of [-.65, .65]) bx(x, .2, z, .08, .4, .4, an, '#444', 0, o); });
  each('tree', (x, z, i) => { const s = .85 + hash(i) * .5; cy(x, 1.6 * s, z, .2 * s, .12 * s, 3.2 * s, '#54402f'); for (let n = 0; n < 7; n++) { const a = n * 2.4 + i, R = n ? 1.35 * s : 0; add(new THREE.IcosahedronGeometry((1.35 - n * .06) * s, 1), M4(x + Math.cos(a) * R, (4.4 + (n % 3) * .75) * s, z + Math.sin(a) * R, a), n % 2 ? '#3f6a2c' : '#587f36', -1); } });
  each('traffic_signals', (x, z, i) => { const q = near(x, z, r => car(r), 14); if (!q) return; let px, pz, sx = -q.uz, sz = q.ux, w = q.r.w / 2 + 1; px = q.px + sx * w + q.ux * 4; pz = q.pz + sz * w + q.uz * 4; if (blocked(px, pz)) { px = q.px - sx * w + q.ux * 4; pz = q.pz - sz * w + q.uz * 4; sx = -sx; sz = -sz; } if (blocked(px, pz)) return;
    const an = Math.atan2(q.ux, q.uz); cy(px, 2.7, pz, .1, .08, 5.4, '#8c8f90'); const hx = px - sx * 1.8, hz = pz - sz * 1.8; add(new THREE.BoxGeometry(.07, .07, 3.4), M4(px - sx * 1.6, 5.15, pz - sz * 1.6, Math.atan2(sx, sz)), '#8c8f90'); bx(hx, 5, hz, 1.25, .42, .22, an, '#5b5f60', 0); ['#1fd6a0', '#7a5a16', '#4a1412'].forEach((c, n) => { for (const f of [-.12, .12]) bx(hx, 5, hz, .27, .27, .02, an, c, n ? 0 : 1.6, (n - 1) * .39, f); }); });
  // 自転車・植栽・赤ちょうちん・電柱（どれも創作の配置）
  const tube = (a, b, r, col) => { const d = new THREE.Vector3().subVectors(b, a), m = new THREE.Matrix4().compose(a.clone().addScaledVector(d, .5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), new THREE.Vector3(1, 1, 1)); add(new THREE.CylinderGeometry(r, r, d.length(), 4, 1, true), m, col); };
  let nb = 0, np = 0, nl = 0; const pick = (l, v) => l[Math.floor(v * 97) % l.length], quad = (pts, col, e = 0) => { const [a, b, c, d] = pts, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); g.computeVertexNormals(); add(g, new THREE.Matrix4(), col, e); };
  for (const [k, x, z, a, v] of deco) {
    if (x < W[0] || x > W[2] || z < W[1] || z > W[3] || k !== 5 && blocked(x, z)) continue;
    if (k === 3) { const up = hash(x * 3) > .55, y = up ? 2.95 : .34; bx(x, y, z, .82, .6, .3, a, '#c9c7bf', 0); add(new THREE.CircleGeometry(.21, 10), M4(x + Math.cos(a) * -.12 + Math.sin(a) * .155, y, z + Math.sin(a) * .12 + Math.cos(a) * .155, a), '#3a3c3e'); if (up) bx(x, y - .34, z, .9, .05, .36, a, '#6d6f70', 0); } // 室外機
    if (k === 4) { const c = pick(['#c2261c', '#e9b23a', '#f2eee4', '#c2261c', '#d9622b'], v), s = x + z; cy(x, 1.1, z, .018, .018, 2.2, '#d8d8d6'); bx(x, .04, z, .36, .08, .36, a, '#4a4c50', 0); bx(x, 1.35, z, .5, 1.6, .02, a + .3 * Math.sin(s * 9), c, .12, .26); bx(x, 1.35, z, .10, 1.15, .026, a + .3 * Math.sin(s * 9), pick(['#fff3dc', '#231510', '#b3201a', '#fff3dc', '#fff'], v), .12, .26); } // のぼり（文字は入れない）
    if (k === 5) { const c = pick(['#9d2320', '#2f6b4a', '#d9692c', '#8b1f2b', '#3a3d42', '#c9b48a'], v), s = Math.sin(a), e = Math.cos(a), w = 1.35, P_ = (u, y, o) => [x + e * u + s * o, y, z - s * u + e * o]; quad([P_(-w, 2.45, 1.05), P_(w, 2.45, 1.05), P_(w, 2.95, .04), P_(-w, 2.95, .04)], c, .04); quad([P_(-w, 2.24, 1.05), P_(w, 2.24, 1.05), P_(w, 2.45, 1.05), P_(-w, 2.45, 1.05)], c, .04); for (const u of [-w, w]) quad([P_(u, 2.45, 1.05), P_(u, 2.95, .04), P_(u, 2.45, .04), P_(u, 2.45, .04)], c); } // 日よけ
    if (k === 6) vend(x, z, a, Math.floor(v * 1000) * 2);
    if (k === 0 && nb++ < 90) { const ca = Math.cos(a), sa = Math.sin(a), pt = (u, y) => new THREE.Vector3(x + ca * u, y, z - sa * u), col = ['#2b3f5c', '#7a2c2a', '#d8d4c8', '#33363a'][Math.floor(v * 7) % 4]; // 壁に沿わせて停める
      for (const u of [-.52, .52]) add(new THREE.TorusGeometry(.32, .022, 3, 10), M4(x + ca * u, .34, z - sa * u, a), '#1c1d20');
      tube(pt(-.52, .34), pt(-.12, .3), .018, col); tube(pt(-.12, .3), pt(-.22, .82), .02, col); tube(pt(-.12, .3), pt(.4, .78), .024, col); tube(pt(-.52, .34), pt(-.2, .72), .016, col); tube(pt(.52, .34), pt(.38, .96), .02, col); tube(pt(.38, .96), pt(.26, 1.0), .018, '#222'); bx(x, .86, z, .26, .06, .13, a, '#222', 0, -.23); bx(x, .84, z, .28, .2, .3, a, '#7d8083', 0, .62); }
    if (k === 1 && np++ < 130) { bx(x, .22, z, .8, .44, .36, a, '#5b5049', 0); const ca = Math.cos(a), sa = Math.sin(a); for (const u of [-.24, 0, .24]) add(new THREE.IcosahedronGeometry(.26 + (v * 7 + u) % .1, 0), M4(x + ca * u, .62 + Math.abs(u) * -.25, z - sa * u, u * 9), u ? '#3f6a2c' : '#587f36', -1); }
    if (k === 2 && nl++ < 90) { add(new THREE.SphereGeometry(.2, 10, 8), new THREE.Matrix4().makeScale(1, 1.25, 1).setPosition(x, 2.25, z), '#e8452c', .9); cy(x, 2.52, z, .09, .09, .05, '#151515'); cy(x, 1.98, z, .09, .09, .05, '#151515'); pool(x, z, 6, '#ff7a45', .6); halo.push(x, 2.25, z, '#ff6a3a', 1.8); }
  }
  const wire = (a, b, sag, r = .021) => { let p = a; for (let i = 1; i <= 4; i++) { const t = i / 4, q = a.clone().lerp(b, t); q.y -= sag * 4 * t * (1 - t); const d = q.clone().sub(p).normalize(), s = new THREE.Vector3(-d.z, 0, d.x).multiplyScalar(r), u = new THREE.Vector3(0, r, 0); quad([p.clone().add(s).toArray(), q.clone().add(s).toArray(), q.clone().sub(s).toArray(), p.clone().sub(s).toArray()], '#17181a'); quad([p.clone().add(u).toArray(), q.clone().add(u).toArray(), q.clone().sub(u).toArray(), p.clone().sub(u).toArray()], '#17181a'); p = q; } }; // たるんだ電線
  for (const r of roads) { const NG = LANT(r); if (!(r.c === 'residential' && !r.n || NG) || r.ped) continue; const off = NG ? r.w / 2 + 1.2 : 2.7; let acc = 6, prev = null; for (let i = 0; i + 3 < r.l.length; i += 2) { const x0 = r.l[i], z0 = r.l[i + 1], dx = r.l[i + 2] - x0, dz = r.l[i + 3] - z0, L = Math.hypot(dx, dz); while (acc < L) { const t = acc / L, x = x0 + dx * t - dz / L * off, z = z0 + dz * t + dx / L * off; acc += 30;
      if (x < W[0] || x > W[2] || z < W[1] || z > W[3] || blocked(x, z) || near(x, z, q => car(q) && q !== r, 40)?.d < 3.4) { prev = null; continue; }
      cy(x, 4.6, z, .15, .1, 9.2, '#8d8b86'); const an = Math.atan2(dx, dz); bx(x, 8.5, z, 1.5, .08, .08, an, '#6d6f70', 0); if (hash(x) > .4) cy(x + .3, 7.3, z, .22, .22, .7, '#8f9496'); for (let i = 0; i < 6; i++) cy(x, .55 + i * .16, z, .157, .155, .16, i % 2 ? '#1d1d1f' : '#e2b01c'); { const px = Math.cos(an), pz = -Math.sin(an); for (const sd of [-1, 1]) for (let g = 0; g < 2; g++) { const hx = x + px * sd * (6 + g * 2.6) + Math.sin(an) * (g * 7 - 4), hz = z + pz * sd * (6 + g * 2.6) + Math.cos(an) * (g * 7 - 4); if (blocked(hx, hz)) wire(new THREE.Vector3(x, 8.1 - g * .5, z), new THREE.Vector3(hx, 6.2 + g * .8, hz), .45); } }
      if (prev) for (const o of [-.6, 0, .6]) { const ox = Math.cos(an) * o, oz = -Math.sin(an) * o; wire(new THREE.Vector3(prev[0] + ox, 8.56, prev[1] + oz), new THREE.Vector3(x + ox, 8.56, z + oz), .5); } if (prev) for (const y of [7.1, 6.8]) wire(new THREE.Vector3(prev[0], y, prev[1]), new THREE.Vector3(x, y, z), .55, .034); prev = [x, z]; } acc -= L; prev = null; } }
  // 街灯（位置は仮定）：道沿い約28mおき
  for (const r of roads) { if (!(car(r) || r.ped) || r.c === 'service') continue; let acc = 9; for (let i = 0; i + 3 < r.l.length; i += 2) { const x0 = r.l[i], z0 = r.l[i + 1], dx = r.l[i + 2] - x0, dz = r.l[i + 3] - z0, L = Math.hypot(dx, dz); while (acc < L) { const t = acc / L, sd = hash(x0 + acc) > .5 ? 1 : -1, cx = x0 + dx * t, cz = z0 + dz * t; acc += r.c === 'residential' && !r.n ? 20 : 28; if (cx < W[0] - 30 || cx > W[2] + 30 || cz < W[1] - 30 || cz > W[3] + 30) continue;
      if (r.cov) { bx(cx, 7.6, cz, .5, .18, .5, 0, '#fff4e0', 1); pool(cx, cz, 15, '#ffeacb', .5); continue; }
      const o = big(r) ? r.w / 2 + .8 : r.w / 2 + .1, x = cx - dz / L * o * sd, z = cz + dx / L * o * sd; if (blocked(x, z) || near(x, z, q => car(q) && q !== r && q.w > 5, 40)?.d < 3) continue;
      if (LANT(r)) { const ax = dx / L, az = dz / L, br = '#2b2420'; cy(x, 2.7, z, .075, .055, 5.4, br); cy(x, .35, z, .13, .1, .7, br); tube(new THREE.Vector3(x - ax * .62, 5.1, z - az * .62), new THREE.Vector3(x + ax * .62, 5.1, z + az * .62), .03, br); for (const s of [-1, 1]) { const u = x + ax * .62 * s, w = z + az * .62 * s; cy(u, 4.98, w, .24, .05, .2, br); cy(u, 4.74, w, .13, .19, .3, '#fff0d4', 1.3); halo.push(u, 4.74, w, '#ffd9a0', 2.4); } pool(x, z, 11, '#ffdca6', .5); continue; }
      const H = big(r) ? 6.5 : 4.4; cy(x, H / 2, z, .08, .05, H, '#33363a'); cy(x, H + .16, z, .13, .2, .34, '#fff0d4', 1.3); pool(x, z, big(r) ? 13 : 9, '#ffe3b4', .42); halo.push(x, H + .16, z, '#ffd9a0', 2.6); } acc -= L; } }
  // 中央通りの庇を支える白い柱（位置は仮定）
  for (const b of D.b) if (b.roof && b.h < 8) { const a = b.p; let ar = 0; for (let i = 0; i < a.length; i += 2) { const j = (i + 2) % a.length; ar += a[i] * a[j + 1] - a[j] * a[i + 1]; } if (Math.abs(ar) < 160) continue; const s = ar > 0 ? 1 : -1; let acc = 4; for (let i = 0; i < a.length; i += 2) { const j = (i + 2) % a.length, dx = a[j] - a[i], dz = a[j + 1] - a[i + 1], L = Math.hypot(dx, dz); while (acc < L) { const x = a[i] + dx * acc / L - dz / L * s * .45, z = a[i + 1] + dz * acc / L + dx / L * s * .45, q = near(x, z, r => car(r), 20); acc += 9; if (acc % 18 < 9) pool(x, z, 9, '#ffe9cc', .34); if (blocked(x, z) || q && q.d < q.r.w / 2 + .3) continue; cy(x, b.h / 2, z, .15, .15, b.h - .2, '#dfe3e2'); cy(x, .2, z, .22, .2, .4, '#8f9496'); } acc -= L; } }
  // 新天地公園の西の縁
  for (const [s, w, d, h] of PK.W) { const x = PK.x + PK.dx * s, z = PK.z + PK.dz * s; bx(x, h / 2, z, w, h, d, PK.a, '#5a3a33', 0); bx(x, h + .03, z, w + .08, .06, d + .08, PK.a, '#8a7a70', 0); }
  // 広場・公園の灯り（位置は仮定）
  const lamp = (x, z) => { if (blocked(x, z)) return; cy(x, 1.9, z, .07, .05, 3.8, '#33363a'); add(new THREE.SphereGeometry(.24, 12, 8), M4(x, 3.95, z), '#fff0d4', 1.3); pool(x, z, 17, '#ffdca6', .95); halo.push(x, 3.95, z, '#ffd9a0', 3); };
  for (const q of [[-110, -42], [-133, -24], [-112, -17], [-128, -48], [-8, 24], [8, 44], [-10, 56], [10, 20]]) lamp(...q);
  // 通り名の標識
  const mark = (x, z, i, yaw) => { const S_ = at.street[i], n = [Math.sin(yaw), Math.cos(yaw)]; cy(x, 1.5, z, .05, .05, 3, '#777b7e'); board(x + n[0] * .08, 2.75, z + n[1] * .08, n[0], n[1], 1.7, 1.7 / S_.a, .05, S_.u); };

  // ---- three.js へ
  const uni = {night: {value: 1}, eye: {value: new THREE.Vector3()}, gr: {value: new THREE.Vector4(GROUND.x, GROUND.z, S, 0)}, glow: {value: tex(lc, false)}, tall: {value: tex(hc, false)}, splat: {value: tex(sc)}, shade: {value: tex(dc)}, atlas: {value: at.tex}, mirror: {value: null}, mat: {value: null}, res: {value: new THREE.Vector2(1, 1)}};
  const an = renderer.capabilities.getMaxAnisotropy(); uni.splat.value.anisotropy = uni.atlas.value.anisotropy = uni.shade.value.anisotropy = Math.min(8, an);
  { let m; if (img) { m = new THREE.Texture(img); m.needsUpdate = true; m.minFilter = THREE.LinearMipmapLinearFilter; m.anisotropy = Math.min(4, an); } else { m = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); m.needsUpdate = true; } m.wrapS = m.wrapT = THREE.RepeatWrapping; uni.mat.value = m; }
  // 80m角の区画に分け、見えない区画と遠い小物は描かない
  const far = [], tiles = (geo, ix, m, lim) => { const p = geo.attributes.position.array, T = new Map(); for (let i = 0; i < ix.length; i += 3) { const a = ix[i] * 3, k = Math.floor(p[a] / 80) + ',' + Math.floor(p[a + 2] / 80); let t = T.get(k); if (!t) T.set(k, t = {x: [], b: new THREE.Box3()}); for (let j = 0; j < 3; j++) { t.x.push(ix[i + j]); const o = ix[i + j] * 3; t.b.expandByPoint(tmp.set(p[o], p[o + 1], p[o + 2])); } }
    for (const t of T.values()) { const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(new THREE.BufferAttribute(new Uint32Array(t.x), 1)); g.boundingBox = t.b; g.boundingSphere = t.b.getBoundingSphere(new THREE.Sphere()); const o = new THREE.Mesh(g, m); o.matrixAutoUpdate = false; scene.add(o); far.push([o, t.b, lim]); } }, tmp = new THREE.Vector3();
  const cull = (x, z) => { for (const [o, b, lim] of far) o.visible = Math.hypot(Math.max(b.min.x - x, 0, x - b.max.x), Math.max(b.min.z - z, 0, z - b.max.z)) < lim; };
  const f32 = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n), scene = new THREE.Scene();
  const mk = (vs, fs) => new THREE.ShaderMaterial({vertexShader: vs, fragmentShader: fs, uniforms: uni, side: THREE.DoubleSide, extensions: {derivatives: true}});
  const mesh = (g, m) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.matrixAutoUpdate = false; scene.add(o); return o; };
  const PLACES = [
    {name: 'アリスガーデン', x: -121, z: -25, yaw: 20}, {name: '本通り', x: -214, z: -131, yaw: 106}, {name: '並木通り', x: -190, z: 12, yaw: 14}, {name: '中央通り', x: -46, z: -92, yaw: 15}, {name: 'えびす通り', x: 30, z: -156, yaw: 106},
    {name: '新天地公園', x: 0, z: 40, yaw: 15}, {name: '流川通り（北口）', x: 127, z: -215, yaw: 195}, {name: '流川通り（中ほど）', x: 62, z: 8, yaw: 15}, {name: '薬研堀通り', x: 208, z: -52, yaw: 195}];
  [[0, -1], [6, 1], [3, 4], [4, 3], [8, 2], [5, 7], [2, 5], [1, 6]].forEach(([p, i]) => { const q = PLACES[p], y = q.yaw * Math.PI / 180, s = i < 0 ? 0 : i; for (const sd of [2.6, -2.6, 4, -4, 1.8, -1.8]) { const x = q.x + Math.sin(y) * 8 + Math.cos(y) * sd, z = q.z - Math.cos(y) * 8 + Math.sin(y) * sd; if (!blocked(x, z)) { mark(x, z, s, -y); break; } } });

  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', f32(V.p, 3)); wg.setAttribute('normal', f32(V.n, 3)); wg.setAttribute('uv', f32(V.u, 2)); wg.setAttribute('info', f32(V.i, 4)); wg.setAttribute('tint', f32(V.c, 4)); tiles(wg, V.x, mk(WALL_V, WALL_F), 1e4);
  const sgeo = new THREE.BufferGeometry(); sgeo.setAttribute('position', f32(G.p, 3)); sgeo.setAttribute('normal', f32(G.n, 3)); sgeo.setAttribute('uv', f32(G.u, 2)); const signM = mk(VERT, SIGN_F); signM.side = THREE.FrontSide; tiles(sgeo, G.x, signM, 260);
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', f32(PR.p, 3)); pg.setAttribute('normal', f32(PR.n, 3)); pg.setAttribute('color', f32(PR.c, 3)); pg.setAttribute('lum', f32(PR.e, 1)); tiles(pg, Array.from({length: PR.e.length}, (_, i) => i), mk(PROP_V, PROP_F), 150);
  const gg = new THREE.PlaneGeometry(1600, 1600).rotateX(-Math.PI / 2), ground = mesh(gg, mk(VERT, GROUND_F));
  const sky = mesh(new THREE.SphereGeometry(900, 24, 16), new THREE.ShaderMaterial({side: THREE.DoubleSide, depthWrite: false, uniforms: uni, vertexShader: 'varying vec3 D; void main(){ D = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: GLSL + `varying vec3 D; void main(){ vec3 d = normalize(D), c = skyc(d); if (night < .5){ vec2 q = d.xz / (d.y + .18) * 1.6; float k = ns(q) * .5 + ns(q * 2.1) * .3 + ns(q * 4.3) * .2; c = mix(c, vec3(1.), smoothstep(.48, .8, k) * smoothstep(.02, .3, d.y) * .8); c += vec3(1.,.9,.7) * pow(max(dot(d, SUN), 0.), 300.) * 2.; }
      c = (c*(2.51*c+.03)) / (c*(2.43*c+.59)+.14); gl_FragColor = vec4(pow(clamp(c, 0., 1.), vec3(1./2.2)), 1.); }`})); sky.renderOrder = -1;
  // 光のにじみ
  const hp = [], hcArr = [], hs = []; for (let i = 0; i < halo.length; i += 5) { hp.push(halo[i], halo[i + 1], halo[i + 2]); const c = new THREE.Color(halo[i + 3]); hcArr.push(c.r, c.g, c.b); hs.push(halo[i + 4]); }
  const hgeo = new THREE.BufferGeometry(); hgeo.setAttribute('position', f32(hp, 3)); hgeo.setAttribute('color', f32(hcArr, 3)); hgeo.setAttribute('size', f32(hs, 1));
  const halos = new THREE.Points(hgeo, new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: uni, vertexShader: 'attribute vec3 color; attribute float size; uniform vec2 res; uniform vec3 eye; varying vec3 C; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * m; gl_PointSize = min(size * res.y * projectionMatrix[1][1] * .5 / -m.z, 500.); C = color * exp(-distance(position, eye) * .008); }',
    fragmentShader: 'precision highp float; varying vec3 C; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = pow(max(1. - d, 0.), 2.4); gl_FragColor = vec4(C * a * .26, 1.); }'})); halos.frustumCulled = false; scene.add(halos);

  const areaName = [...D.areas].map(a => ({p: a.p, n: a.n && a.n.includes('西新天地') ? 'アリスガーデン' : a.n && a.n.includes('公園') ? a.n : null})).filter(a => a.n);
  const inside = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
  const nameAt = (x, z) => { for (const a of areaName) if (inside(x, z, a.p)) return a.n; if (Math.hypot(x, z - 38) < 24) return '新天地公園'; const q = near(x, z, r => r.n && r.c !== 'tram', 60); if (!q) return '新天地・流川かいわい'; const n = q.r.n.replace('掘', '堀').replace('広島海田線', '電車通り'); return q.d < (q.r.c === 'secondary' ? 14 : q.r.n === '中央通り' ? 15 : 7) ? n : n + 'の近く'; };
  return {cull, scene, uni, ground, halos, canWalk, nameAt, PLACES, roads, near, inArea: (x, z) => D.areas.some(a => inside(x, z, a.p)) || Math.hypot(x, z - 38) < 24};
}
