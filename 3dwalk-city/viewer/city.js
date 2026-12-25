// 街を組み立てる：city.json（建物・道の実データ）→ three.js の形・地面の絵・夜の明かり・歩ける範囲
// 座標 m: x=東, y=上, z=南
const GROUND = {x: -320, z: -335, s: 630};          // 地面の絵の範囲（正方形）
const WIDTH = {secondary: 9.5, tertiary: 8, unclassified: 6, link: 5, residential: 5.6, service: 4, parking_aisle: 4, tram: 6.4};
const SUN = new THREE.Vector3(0.42, 0.78, 0.46).normalize();
const hash = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

const GLSL = `
precision highp float;
uniform float night, cloud, wet, rain, warm, dim, tm, ura, mir, lite, wv, still; uniform vec3 eye; uniform sampler2D glow, shade; uniform vec4 gr;
const vec3 SUN = vec3(${SUN.x.toFixed(4)}, ${SUN.y.toFixed(4)}, ${SUN.z.toFixed(4)});
float h1(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h1(i), h1(i+vec2(1,0)), f.x), mix(h1(i+vec2(0,1)), h1(i+vec2(1,1)), f.x), f.y); }
float sunl(vec3 n){ return max(dot(n, SUN), 0.) * (1. - .92 * cloud); }
vec3 grade(){ return mix(mix(vec3(1.05,1.01,.96), vec3(1.), cloud), vec3(1.14,.76,.54), warm * .8) * (1. - .12 * cloud) * (1. - .6 * dim); } // 朝夕の色と、日の沈みぎわの暗さ
// ---- 妖の裏側（ura＝1）。形も道もそのままで、色と質感だけを変える。藍の夜、桃色と水色、提灯の琥珀
const vec3 PINK = vec3(1.,.13,.52), AQUA = vec3(.07,.62,1.), KOHA = vec3(1.,.50,.16);
float uAt(vec2 q){ return distance(q, eye.xz) < wv ? ura : 1. - ura; } // wv：色の輪の半径。入る時も出る時も、足もとから広がった所だけが変わる
#define UA uAt(P.xz)
vec3 spill(vec2 q);
vec3 neon(float h){ return h < .36 ? KOHA : h < .68 ? PINK : AQUA; }
vec3 skyc(vec3 d){ float u = clamp(d.y, 0., 1.);
  if ((wv < 70. ? 1. - ura : ura) > .5) return mix(vec3(.030,.075,.190), vec3(.004,.007,.036), pow(u, .45)) + vec3(.060,.008,.055) * exp(-u * 8.);
  vec3 day = mix(vec3(.74,.84,.93), vec3(.13,.33,.72), pow(u, .50));
  day = mix(day, mix(vec3(1.25,.50,.17), vec3(.17,.20,.44), pow(u, .42)), warm * .92);
  day = mix(day, mix(vec3(.66,.69,.72), vec3(.50,.54,.59), pow(u, .6)) * mix(vec3(1.), vec3(.95,.80,.74), warm), cloud * .92);
  vec3 ngt = mix(vec3(.050,.044,.074), vec3(.004,.006,.018), pow(u, .34)); ngt = mix(ngt, vec3(.030,.031,.045), cloud * .55);
  return mix(day, ngt, night); }
vec3 fin(vec3 c, vec3 p){ float d = distance(p, eye); float f = 1. - exp(-pow(d * mix(.0027, .0040, night) * (1. + .9 * rain), 1.5)); if (night < .5) c *= grade();
  c = mix(c, mix(skyc(vec3(0.,.04,0.)), mix(mix(vec3(.70,.79,.87), vec3(1.0,.58,.36), warm), vec3(.62,.65,.68), cloud) * (1. - .45 * dim), .5 * (1. - night)), f);
  if (night > .5 && lite < 2.5 && mir < .5 && p.y < 3.4 && d > 2.) { float u = uAt(p.xz); if (u > .5 || wet > .3 && lite < 1.5) { vec2 fw = p.xz * .22 + vec2(tm * .16, tm * .07); float m = exp(-max(p.y, 0.) * 1.35) * smoothstep(2., 17., d) * (.14 + .66 * ns(fw) * (lite < 1.5 ? .55 + .9 * ns(fw * 3.1 - tm * .05) : 1.)); vec3 gl = lite < 1.5 ? spill(p.xz) : vec3(0.); c = mix(c, u > .5 ? vec3(.070,.064,.165) + gl * .42 : vec3(.040,.038,.050) + gl * .34, clamp(m * (u > .5 ? .66 : .34) * min(1., wet + u), 0., 1.)); } } // 足もとを流れる霧。まわりの灯りの色を含む
  if (wv < 160.) { float r = d - wv; c += mix(vec3(1.,.62,.26), mix(PINK, AQUA, .5 + .5 * sin(p.x * .7 + p.y * 1.3 + p.z * .6)), smoothstep(2., 14., wv)) * (exp(-r * r * 1.6) * .62 + exp(-abs(r) * .8) * .10) * smoothstep(1., 9., wv) * smoothstep(150., 50., wv); } // 色の輪の縁
  c = (c*(2.51*c+.03)) / (c*(2.43*c+.59)+.14); c = pow(clamp(c, 0., 1.), vec3(1./2.2));
  if (night > .5) { c = mix(c, c * c * (3. - 2. * c), .42); float l = dot(c, vec3(.3,.59,.11)); c = max(vec3(0.), mix(vec3(l), c, 1.10)); c += vec3(-.004,.002,.012) * (1. - smoothstep(0., .35, l)); } // 夜は、影を深く、灯りの色を濃く
  return c; }
vec3 mt(sampler2D m, vec2 q, float d, float far){ return mix(texture2D(m, q).rgb, vec3(.5), smoothstep(far * .3, far, d)); } // 質感。遠くは省く
vec3 spill(vec2 q){ vec3 g = texture2D(glow, (q - gr.xy) / gr.z).rgb; g = g * g * (.55 + 2.3 * g); if (uAt(q) > .5) { float l = dot(g, vec3(.4,.4,.2)); g = mix(g, l * 2.1 * mix(PINK, AQUA, smoothstep(-.35, .35, sin(q.x * .19 + 1.) * sin(q.y * .17 + .6))), .66); } float m = max(g.r, max(g.g, g.b)); return m > .7 ? g * (.7 + .22 * (1. - exp((.7 - m) / .6))) / m : g; } // 灯りの下だけを明るく、離れると早く暗く
float gsh(vec3 p, vec3 n){ return mix(texture2D(shade, (p.xz + n.xz * .4 - gr.xy) / gr.z).r, 1., smoothstep(3., 14., p.y)); } // 小物や人にかかる建物の影
// 提灯の紙：芯の灯り、骨のかげ、上と下の暗がり。e 明るさ、nv 正面ほど1
vec3 paper(vec3 c, float e, float nv, vec3 p, float d){ if (d > 26.) return c * e; float rb = abs(fract(p.y * 17.) - .5) * 2., k = smoothstep(26., 9., d), fb = ns(vec2(p.x + p.z, p.y) * vec2(60., 190.)); float core = pow(nv, 1.7); c = c * mix(vec3(1.), vec3(1.05, .60, .42), k); c.g = mix(c.g, min(c.g, c.r * mix(.085, .25, core)), k); c.b = mix(c.b, min(c.b, c.r * .05), k); e = mix(e, min(e, 1.35 / max(c.r, .05)), k); return c * e * mix(1., .64 * (.40 + 1.05 * core) * (1. - .40 * smoothstep(.62, .98, rb)) * (.90 + .20 * fb), k) + c * vec3(1., .90, .80) * e * core * core * core * .30 * k; }
`;
const VERT = `attribute vec3 normal2; varying vec3 P, N; varying vec2 U;
void main(){ P = position; N = normal; U = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`.replace('attribute vec3 normal2; ', '');

const WALL_V = `attribute vec4 info, tint; varying vec4 T; varying vec3 P, N; varying vec2 U; varying vec4 I;
void main(){ P = position; N = normal; U = uv; I = info; T = tint; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
// info = (建物ごとの乱数, 高さ, 面の種類 0=隣と接する 1=開いている 2=道に面する 3=屋上 4=アーケード屋根, にぎわい)
const WALL_F = GLSL + `
varying vec3 P, N; varying vec2 U; varying vec4 I, T; uniform sampler2D tall, mat;
float sunlit(vec3 p){ float s = 1.; for (int i = 1; i < 9; i++){ float t = float(i) * float(i) * .95 + .6; vec3 q = p + SUN * t;
  float h = texture2D(tall, (q.xz - gr.xy) / gr.z).r * 85.; s = min(s, 1. - smoothstep(0., 1.6, h - q.y)); } return s; }
float edge(float x, float a, float b, float w){ return smoothstep(a-w, a+w, x) * (1. - smoothstep(b-w, b+w, x)); }
// 窓の奥の部屋：視線を箱の中へのばして、奥の壁・棚・カウンター・客・つり下げの灯りを描く（形は増やさない）
vec3 room(vec2 q, vec3 d, float un, float sd, float kd, float aa){
  float H = 2.75, D = 3.3, z = max(d.z, .05), tb = D / z, tx = (d.x > 0. ? un - q.x : -q.x) / (abs(d.x) < 1e-3 ? 1e-3 : d.x), ty = (d.y > 0. ? H - q.y : -q.y) / (abs(d.y) < 1e-3 ? 1e-3 : d.y), t = min(tb, min(tx, ty)); vec3 p = vec3(q, 0.) + vec3(d.xy, z) * t, a, e = vec3(0.);
  vec3 wood = vec3(.34,.155,.06), wall = kd < .5 ? vec3(.46,.27,.12) : kd < 1.5 ? vec3(.52,.42,.29) : vec3(.045,.12,.085);
  if (t == tb) { a = p.y < 1.05 ? wood * (.75 + .35 * step(.12, fract(p.x * 5.))) : wall;
    if (kd < .5) { float c = floor(p.x / .27), f = fract(p.x / .27); if (p.y > 1.72 && p.y < 2.28 && h1(vec2(c, sd)) > .25) a = mix(a, vec3(.78,.66,.44) * (.7 + .3 * step(.28, abs(f - .5))), step(abs(f - .5), .36)); if (p.y > 1.12 && p.y < 1.58) { float b = floor(p.x / .13); a = mix(vec3(.10,.05,.025), h1(vec2(b, sd + 3.)) > .5 ? vec3(.50,.23,.07) : h1(vec2(b, sd + 5.)) > .5 ? vec3(.10,.22,.12) : vec3(.62,.55,.42), step(abs(fract(p.x / .13) - .5), .33) * step(p.y, 1.24 + .28 * h1(vec2(b, sd + 9.)))); } }
    else if (kd < 1.5) { vec2 g = vec2(p.x / 1.12 + sd, (p.y - 1.25) / .98), i = floor(g), f = fract(g); if (i.y == 0.) { float m = step(abs(f.x - .5), .36) * step(abs(f.y - .5), .40), n = step(abs(f.x - .5), .30) * step(abs(f.y - .5), .33); vec3 pc = mix(mix(vec3(.10,.22,.36), vec3(.62,.30,.12), ns(f * 5. + i.x * 9.)), vec3(.80,.66,.36), smoothstep(.55, .8, ns(f * 9. + i.x * 5.))); a = mix(a, vec3(.09,.055,.03), m); a = mix(a, pc, n); } }
    else { float y = (p.y - 1.05) / .42, b = floor(p.x / .115), k = floor(y); a = wall; if (y > 0. && y < 3.6) { float bt = step(abs(fract(p.x / .115) - .5), .31) * step(fract(y), .50 + .34 * h1(vec2(b, k + sd))); e = vec3(1.,.62,.22) * (.95 - .55 * fract(y)); vec3 gc = h1(vec2(b * 1.3, k + sd)) > .6 ? vec3(.85,.42,.08) : h1(vec2(b, k * 3. + sd)) > .5 ? vec3(.12,.36,.18) : vec3(.60,.52,.40); e = mix(e, gc * .55, bt); e *= 1. - .85 * step(fract(y), .06); a *= 0.; } }
  } else if (t == tx) a = (p.y < 1.05 ? wood : wall) * .62; else a = d.y > 0. ? wood * (.30 + .25 * step(.18, fract(p.z * 1.6))) : wood * .30;
  float r2 = (p.y - 2.05) * (p.y - 2.05) + (p.z - 1.75) * (p.z - 1.75) * .7; vec3 lc = mix(vec3(1.,.55,.20), vec3(1.,.72,.42), kd * .5), c = a * lc * (.42 + 1.5 / (.55 + r2)) + e;
  float tl = 1.75 / z; if (tl < t) { vec2 l = q + d.xy * tl; float cl = un / 4.; vec2 o = vec2((fract(l.x / cl) - .5) * cl, l.y - 2.08); float dl = length(o * vec2(1., kd < .5 ? .72 : 1.)); c += lc * (.10 / (.02 + dl * dl * 9.)) * .22; c = mix(c, lc * vec3(3.2, 2.9, 2.6), smoothstep(.105 + aa, .085, dl)); if (l.y > 2.16) c = mix(c, vec3(.02), smoothstep(.014 + aa, .0, abs(o.x))); }
  float tc = 1.55 / z; if (tc < t) { vec2 l = q + d.xy * tc; if (l.y < 1.02) { c = wood * lc * (l.y > .95 ? 1.9 : .34 + .40 * step(.10, fract(l.x * 6.))) ; if (l.y < .95) c *= .45 + .5 * l.y; } }
  float tp = 1.05 / z; if (tp < t) { vec2 l = q + d.xy * tp; float k = floor(l.x / .82), v = h1(vec2(k + 3., sd * 7.)); if (v > .42) { vec2 o = vec2((fract(l.x / .82) - .5) * .82 + (v - .7) * .3, l.y); float hd = length((o - vec2(0., 1.33 + .06 * v)) * vec2(1.12, .92)) - .105, bd = max(abs(o.x) - .205 + .22 * max(0., o.y - 1.02) * max(0., o.y - 1.02) * 14., max(o.y - 1.21, .55 - o.y)), st = max(abs(o.x) - .16, max(o.y - .56, .50 - o.y)), lg = max(abs(o.x) - .022, o.y - .52); vec3 cc = v > .8 ? vec3(.10,.10,.13) : v > .62 ? vec3(.22,.19,.15) : vec3(.09,.12,.17);
      c = mix(c, vec3(.05,.03,.02), smoothstep(aa, -aa, min(st, lg))); c = mix(c, cc * lc * (.35 + .9 * smoothstep(.9, 1.25, o.y)), smoothstep(aa + .004, -aa, bd)); c = mix(c, (o.y > 1.36 + .06 * v ? vec3(.045,.03,.022) : vec3(.40,.22,.13)) * lc * 1.1, smoothstep(aa + .004, -aa, hd)); } }
  return c; }
void main(){
  float r = floor(I.x * 100. + .5) * .01 + .0037, H = I.y, k = floor(I.z + .5), ty = -1., busy = I.w, st = fract(r * 7.31), y = P.y;
  if (k > 9.5) { ty = k - 10.; k = 2.; }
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
    a *= .72 + .56 * m1.g; if (D0 < 120.) a *= .80 + .40 * texture2D(mat, vec2(U.x * .09, y * .035) + r * 3.).g; // 近くの粗さと、遠目の雨だれ
    a *= .74 + .26 * smoothstep(0., 1.4, y);
    float g = 3.9;
    if (ty < -.5 && y > g && y < H - .9){
      float fh = 3.5, bay = st < .4 ? 2.4 : st < .7 ? 3.4 : 1.9;
      vec2 id = floor(vec2(U.x / bay, (y - g) / fh)); vec2 f = vec2(fract(U.x / bay) * bay, fract((y - g) / fh) * fh);
      float w = 0.;
      if (k > .5) w = st > .95 ? step(.84, h1(id + r * 37.)) * edge(f.x, .5, bay-.5, aa) * edge(f.y, 1.2, 2.4, aa) : st > .88 ? edge(f.x, .05, bay-.05, aa) * edge(f.y, .25, 3.35, aa)
        : st > .58 && st < .74 ? edge(f.y, .95, 2.65, aa) * (1. - edge(f.x, 0., .07, aa))
        : edge(f.x, .5, bay-.5, aa) * edge(f.y, .95, 2.6, aa) * (1. - edge(f.x, bay*.5-.03, bay*.5+.03, aa*.5));
      else w = h1(id + r * 91.) > .8 ? edge(f.x, .8, 1.5, aa) * edge(f.y, 1.3, 2.3, aa) : 0.;
      float lit = step(1. - (.16 + .30 * busy), h1(id + r * 173.));
      cap = w * step(.55, h1(id * 1.7 + r * 57.)) * smoothstep(.15, .75, h1(id * 2.3 + r)); float hd = w * (1. - smoothstep(.0, .5, fh - .85 - f.y)); // カーテン、窓の上の影
      float room = .35 + .65 * f.y / fh, tube = edge(f.y, 2.28, 2.36, aa) * step(.4, h1(id + r * 11.)), fold = .82 + .18 * sin(f.x * 26. + r * 40.) * (1. - smoothstep(.02, .10, aa)), fur = step(f.y, 1.25 + .45 * h1(vec2(floor(f.x * 3.), id.y + r))); // 天井の蛍光灯、カーテンのひだ、家具の影
      vec3 tone = h1(id + 5. + r) > .55 ? vec3(1.,.66,.34) : h1(id + 9. + r) > .3 ? vec3(.95,.86,.68) : h1(id + 2.) > .5 ? vec3(.95,.30,.42) : vec3(.35,.62,.95);
      em = tone * lit * w * (.13 + .26 * h1(id * 3.1 + r)) * room * mix(1. + 1.6 * tube, fold * .8, step(.05, cap)) * (1. - .55 * fur * step(cap, .05));
      a = mix(a, mix(vec3(.045,.06,.075), vec3(.42,.40,.36) * fold, cap * .75) * (1. - .55 * hd), w); em *= .75 + .5 * h1(id * 5.3 + r); glass = w * (1. - .6 * cap);
      float rim = max(edge(f.x, .5, bay - .5, aa + .05) * edge(f.y, .95, 2.6, aa + .05) - w, 0.) * step(st, .58); a = mix(a, vec3(.40,.41,.42), rim * .7 * step(.5, k)); // サッシ
      a *= 1. - .30 * edge(f.y, .80, .94, aa) * edge(f.x, .45, bay - .45, aa) * step(st, .58) * step(.5, k); // 窓台の影
      if (k > 1.5) a *= 1. - .35 * edge(f.y, .0, .10, aa);
    } else if ((y <= g || ty > -.5) && k > 1.5){ // 1階の店先
      float un = 4.6, i = floor(U.x / un), x = fract(U.x / un) * un, t = h1(vec2(i, r * 211.));
      float open = edge(x, .25, un - .25, aa) * edge(y, .08, 2.75, aa), on = step(1. - (night > .5 ? .35 + .55 * busy : .62 - .24 * busy), h1(vec2(i + 7., r * 97.))); // 昼の飲み屋街はシャッターが多い
      if (ty > -.5) { on = ty < .5 ? 0. : 1.; t = ty < 1.5 ? .2 : ty < 2.5 ? .6 : .9; } vec3 a0 = a;
      a = mix(a, vec3(.10,.09,.09), ty > -.5 ? .12 : .55);
      float near_ = 1. - smoothstep(.02, .12, aa), joi = max(edge(fract(y * 7.), .0, .12, aa * 7.), edge(fract(U.x * 3.2 + .5 * floor(y * 7.)), .0, .06, aa * 3.2)); // 腰壁のれんが
      if (y < .8) { float bk = step(y, .78) * (1. - open) * step(.45, h1(vec2(r * 61., 2.))); vec3 bc = h1(vec2(r * 17., 4.)) > .5 ? vec3(.30,.13,.09) : vec3(.17,.16,.155); a = mix(a, bc * (.8 + .3 * h1(floor(vec2(U.x * 3.2 + .5 * floor(y * 7.), y * 7.)))) * (1. - .45 * joi * near_), bk); a0 = mix(a0, a, bk); }
      vec3 warm = mix(vec3(1.,.50,.17), vec3(1.,.70,.40), h1(vec2(i, r))), inn; float kd = t < .42 ? 0. : floor(h1(vec2(i + 2., r * 43.)) * 2.999);
      { vec3 Tn = normalize(vec3(N.z, 0., -N.x)); float sg = dot(Tn, dFdx(P)) * dFdx(U.x) + dot(Tn, dFdy(P)) * dFdy(U.x); Tn *= sg < 0. ? -1. : 1.; vec3 vd = normalize(P - eye); inn = mir > .5 || D0 > 60. || lite > 2.5 ? warm * (.16 + .34 * smoothstep(.3, 2.4, y)) : room(vec2(x, y), vec3(dot(vd, Tn), vd.y, abs(dot(vd, N))), un, i * 1.7 + r * 9., kd, min(aa, .05)); }
      if (ty > 5.5){ // 車庫・駐車場の開口
        float o = edge(y, .05, 2.5, aa) * (1. - edge(x, 0., .28, aa)); a = mix(a0, vec3(.035,.036,.04) * (1. + 2. * smoothstep(1.2, 0., y)), o); em = vec3(.85,.93,1.) * o * .10 * smoothstep(1.4, 2.5, y);
      } else if (ty > 4.5){ // コンビニ
        float o = edge(y, .12, 2.8, aa), fr = edge(fract(x / 1.53), .0, .03, aa * .5), sh = .6 + .4 * h1(floor(vec2(U.x * 5., y * 3.5)));
        a = mix(a, vec3(.10,.11,.12), o); em = vec3(.95,.98,1.) * o * (1. - fr) * mix(1., sh, 1. - step(1.7, y)) * .85; glass = o * .5;
      } else if (ty > 3.5){ // 壁と戸口
        float d = edge(x, 1.75, 2.75, aa) * edge(y, .05, 2.15, aa); a = mix(a0, vec3(.07,.065,.06), d); em = vec3(1.,.8,.55) * d * .16 * smoothstep(.4, 2., y);
      } else if (on < .5){ // シャッター
        vec3 sc = h1(vec2(i, r * 31.)) > .7 ? vec3(.40,.35,.29) : h1(vec2(i, r * 13.)) > .8 ? vec3(.16,.17,.19) : vec3(.44,.45,.45); a = mix(a, sc * (.75 + .25 * step(.5, fract(y * 9.)) * (1. - smoothstep(.02,.1,aa)) ), open); a *= 1. - .35 * edge(x, un * .5 - .03, un * .5 + .03, aa) * open; a = mix(a, vec3(.33,.34,.35) * (.7 + .5 * smoothstep(2.62, 2.9, y)), edge(x, .15, un - .15, aa) * edge(y, 2.62, 2.96, aa)); a *= 1. - .4 * edge(y, 2.5, 2.62, aa) * open; a = mix(a, vec3(.22), edge(y, .06, .16, aa) * open); // 巻き取りの箱と下の座板
      } else if (t < .42){ // 木の格子とのれん
        float lat = step(.45, fract(x * 6.)); lat = mix(lat, .55, smoothstep(.04, .15, aa));
        float nor = edge(x, 1.5, 3.1, aa) * edge(y, 1.75, 2.5, aa) * (1. - edge(fract((x-1.5) / .4), .0, .05, .02));
        vec3 nc = h1(vec2(i, 3.)) > .5 ? vec3(.018,.03,.10) : vec3(.24,.022,.018);
        float lf = clamp((fract(x * 6.) - .45) / .55, 0., 1.), bv = mix(1., .42 + .80 * sqrt(max(0., sin(3.1416 * lf))), near_); vec3 wd = mix(vec3(.150,.082,.046), vec3(.235,.135,.075), ns(vec2(floor(x * 6.) * 3.7 + x * 60., y * 1.6 + r * 20.)) * .7 + .3 * ns(vec2(x * 260., y * 7.))); a = mix(a, wd * (.5 + .5 * lat) * bv, open); em = inn * open * (1. - lat) * .85;
        float sl = edge(x, 3.18, 4.2, aa) * edge(y, .08, 1.72, aa), pn = edge(fract((x - 3.18) / .34), .1, .9, .06) * edge(fract(y / .58), .06, .94, .05); em = mix(em, warm * pn * .34 * (.6 + .4 * y / 1.7), sl); a = mix(a, vec3(.13,.075,.045), sl * (1. - pn)); // 引き戸の障子
        float pli = step(y, .34) * open; a = mix(a, vec3(.26,.255,.24) * (.7 + .5 * ns(vec2(U.x * 3., y * 5.))), pli); em *= 1. - pli; em *= 1. + .5 * edge(y, 2.3, 2.72, .1);
        a = mix(a, nc * (.8 + .35 * sin(x * 40.) * near_), nor); em = mix(em, nc * 1.3, nor); a *= 1. - .3 * edge(y, 2.66, 2.8, aa) * open;
      } else if (t < .78){ // ガラスの店先
        float fr = edge(fract(x / 1.37), .0, .045, aa * .5); float sh = .55 + .45 * ns(vec2(x * 2.3, y * 3.) + i * 9.);
        a = mix(a, vec3(.06,.06,.07), open); em = inn * open * (1. - fr); glass = open * .7;
        vec2 pc = vec2(floor(x / .62), floor((y - .7) / .8)), pf = vec2(fract(x / .62) * .62, fract((y - .7) / .8) * .8); float ph = h1(pc + i * 3. + r * 19.), po = step(.86, ph) * edge(pf.x, .1, .1 + .30 + .12 * h1(pc + 2.), aa) * edge(pf.y, .12, .62, aa) * edge(y, .72, 2.25, aa) * open; vec3 pk = ph > .96 ? vec3(.50,.06,.04) : vec3(.62,.54,.42); // ガラスの張り紙（文字は入れない）
        a = mix(a, pk * (1. - .4 * step(.5, fract(pf.y * 11.)) * near_ * edge(pf.y, .2, .5, aa)), po); em = mix(em, pk * warm * .22, po); glass *= 1. - po;
        float hd = edge(x, 2.36, 2.40, aa) * edge(y, .8, 1.4, aa); a = mix(a, vec3(.5,.5,.48), hd); float top_ = edge(y, 2.32, 2.38, aa) * open; a = mix(a, vec3(.05), top_); em *= 1. - top_ - hd * .8;
      } else { // バーの扉
        float d = edge(x, 1.7, 2.7, aa) * edge(y, .05, 2.2, aa), ln = edge(length(vec2(x - 3.2, y - 1.95)), -1., .13, aa);
        a = mix(a, ty > -.5 ? a0 * .8 : vec3(.075,.068,.066), open); a = mix(a, h1(vec2(i, 5.)) > .5 ? vec3(.16,.05,.04) : vec3(.10,.065,.04), d);
        float dw = edge(length(vec2(x - 2.2, (y - 1.6) * .8)), -1., .15, aa), kn = edge(x, 1.80, 1.85, aa) * edge(y, .85, 1.35, aa); a = mix(a, vec3(.55,.42,.20), kn); a *= 1. - .35 * d * max(edge(abs(x - 2.2), .36, .40, aa), 0.); a = mix(a, vec3(.24,.23,.22), step(y, .14) * edge(x, 1.5, 2.9, aa)); float np = edge(x, .7, 1.3, aa) * edge(y, 1.45, 1.8, aa); // 丸窓、取っ手、踏み石、表札
        em = h1(vec2(i, r * 5.)) > .5 ? vec3(.80,.16,.34) : vec3(.95,.55,.22); em *= dw * .55 + np * .75; em += vec3(1.,.72,.42) * (ln * 2.6 + open * .30 * exp(-3. * length(vec2(x - 3.2, y - 1.95))));
      }
    } else if (y > H - .5) a *= .7;
  }
  if (UA > .5) { // 裏側の壁：藍の塗りと木の柱、障子の灯り、庇の光る線。窓と柱の位置は、おもてのまま
    float l = dot(em, vec3(.35,.5,.15)), hi = step(3.9, y), hh = h1(vec2(floor(U.x / 2.4), floor((y - 3.9) / 3.5)) + r * 40.); a = mix(vec3(dot(a, vec3(.33))), a, .35) * vec3(.50,.58,.86);
    if (k < 2.5) { vec3 nc = (hi > .5 ? neon(hh) : neon(.75 * h1(vec2(floor(U.x / 4.6), r * 71.)))); float fd = 1. - smoothstep(.03, .16, aa), ko = max(edge(fract(U.x / .42), 0., .10, aa * 2.4), edge(fract(y / .58), 0., .08, aa * 1.8)) * fd; em = l * nc * mix(1.9, 1.15, hi) * (1. - .55 * ko * step(.03, l)); // 障子の桟
      a = mix(a, vec3(.050,.026,.030), edge(fract(U.x / 2.3), 0., .055, aa * .5) * (1. - step(.03, l)) * .8);
      if (k > 1.5) { float e1 = exp(-abs(y - 3.72) * 26.), e2 = exp(-abs(y - 3.72) * 3.2), til = .55 + .45 * abs(sin(U.x * 9.)) * fd; vec3 lc = r < .5 ? PINK : AQUA; a = mix(a, vec3(.022,.026,.050) * (.6 + til), edge(y, 3.05, 3.66, aa) * step(l, .25)); em += lc * (e1 * 1.5 + e2 * .10) * step(y, H); } }
    else em = l * KOHA; }
  vec3 V = normalize(P - eye), c;
  if (night < .5){
    float s = sunl(N); if (s > .01 && k < 2.5) s *= mir > .5 || cloud > .8 || lite > .5 ? gsh(P, N) : sunlit(P + N * .4); // 映り込みと、日の弱い曇りや雨は、軽い影で足りる
    float ao = texture2D(tall, (P.xz + N.xz * 2.5 - gr.xy) / gr.z).g * exp(-y / 11.);
    vec3 amb = (1. - .42 * ao) * mix(vec3(.29,.32,.38), vec3(.33,.40,.53), clamp(y / 20., 0., 1.)) * (.75 + .25 * N.y) * (1. + .95 * cloud);
    if (k > 1.5 && y < 3.4 && k < 2.5) amb *= .80 + .20 * smoothstep(3.3, 2.2, y); // 看板の下の影
    if (k > 3.5) amb = vec3(.52,.55,.60); c = a * (amb + vec3(1.95,1.74,1.42) * s) + em * (.22 + 2.2 * dim);
    vec3 R = reflect(V, N); vec3 sk = mix(vec3(.30,.29,.27) * (.5 + .7 * ns(R.xz * 7. + y * .3)), skyc(vec3(R.x, abs(R.y), R.z)), smoothstep(.02, .38, R.y + y * .012)); // 向かいの建物と空の映り込み
    c += glass * sk * (.13 + .6 * pow(1. - abs(dot(V, N)), 3.));
  } else {
    vec3 L = spill(P.xz + N.xz * 2.2) * exp(-max(y - 2.0, 0.) / 3.0) * .36;
    c = a * (vec3(.014,.017,.031) + L) + em * (y < 3.9 ? 1.25 : .80);
    c += glass * (1. - step(.02, em.r)) * vec3(.010,.013,.026); if (wet > .3 && k < 2.5) c += spill(P.xz + N.xz * 3.5) * pow(1. - abs(dot(V, N)), 3.) * .16 * wet * exp(-y / 4.); // ぬれた壁のつや
  }
  gl_FragColor = vec4(fin(c, P), 1.);
}`;
const GROUND_F = GLSL + `
uniform vec4 fsh;
varying vec3 P, N; varying vec2 U; uniform sampler2D splat, mirror, mat, tall; uniform vec2 res;
float grid(vec2 p, vec2 s, float w){ vec2 q = abs(fract(p / s) - .5) * s; vec2 f = fwidth(p); vec2 g = smoothstep(s*.5 - w - f, s*.5 - w + f, q);
  return max(g.x, g.y) * (1. - smoothstep(.12, .5, max(f.x, f.y))); }
void main(){
  vec2 q = P.xz, t = (q - gr.xy) / gr.z; vec4 s = texture2D(splat, t); bool inside = t.x > 0. && t.x < 1. && t.y > 0. && t.y < 1.;
  if (!inside) s = vec4(.4, 0., 0., 1.);
  float ca = .9636, sa = .2674; vec2 b = vec2(ca * q.x + sa * q.y, -sa * q.x + ca * q.y); // 街区の向き（約15.5度）に合わせる
  float D0 = distance(P, eye), n = ns(q * 1.3) * .5 + ns(q * 7.) * .3 + (D0 < 35. ? ns(q * 38.) : .5) * .2; vec3 m1 = mt(mat, b / 1.7, D0, 26.), m2 = mt(mat, b.yx / 2.3 + .37, D0, 40.);
  vec3 asph = vec3(.150,.150,.148) * (.72 + .46 * n) * (.45 + 1.1 * m1.r) * (.8 + .4 * ns(b * vec2(.09, .5)));
  vec3 slab = vec3(.44,.41,.345) * (.80 + .36 * n) * (.62 + .76 * m2.b) * (1. - .28 * grid(b, vec2(.6), .008));
  vec2 c2 = floor(b / vec2(.9, .45)); vec3 pave = mix(vec3(.46,.40,.34), vec3(.30,.23,.20), step(.62, h1(c2))) * (.82 + .32 * n) * (.68 + .64 * m2.b) * (1. - .35 * grid(b, vec2(.9, .45), .006));
  vec3 a = mix(slab, asph, s.r); a = mix(a, pave, s.g); a = mix(a, vec3(.74,.74,.70) * (.75 + .4 * n), s.b * .88);
  a = mix(vec3(.10,.15,.055) * (.6 + .9 * n), a, inside ? s.a : 1.);
  vec3 V = normalize(P - eye), c, nl = vec3(0.); float d = distance(P, eye);
  if (UA > .5) { // 裏側の道：石畳と、道の両側を流れる光の線。縁の位置は、おもての車道の縁と同じ
    vec2 g = b / vec2(.86, .46); g.x += .5 * mod(floor(g.y), 2.) + .16 * h1(vec2(floor(g.y), 3.)); vec2 id = floor(g), o = (abs(fract(g) - .5) - .5) * vec2(.86, .46); float w = max(fwidth(b.x), fwidth(b.y)), jt = smoothstep(-.030 - w, -.008, max(o.x, o.y)) * (1. - smoothstep(.06, .26, w)), v = h1(id);
    a = mix(vec3(.115,.125,.165), vec3(.215,.205,.235), v) * (.70 + .5 * n) * (.62 + .76 * m2.b) * (1. - .72 * jt); a = mix(a, vec3(.055,.085,.060), jt * .35);
    if (inside && d < 70.) { float e = .45 / gr.z, x1 = texture2D(splat, t + vec2(e, 0.)).r, x0 = texture2D(splat, t - vec2(e, 0.)).r, y1 = texture2D(splat, t + vec2(0., e)).r, y0 = texture2D(splat, t - vec2(0., e)).r, sx = x1 - x0, sy = y1 - y0, gl = length(vec2(sx, sy)), g2 = e * .42, sm = lite > 1.5 ? (x0 + x1 + y0 + y1 + s.r * 2.) / 6. : (x0 + x1 + y0 + y1 + s.r * 2. + 1.5 * (texture2D(splat, t + vec2(g2, g2)).r + texture2D(splat, t - vec2(g2, g2)).r + texture2D(splat, t + vec2(g2, -g2)).r + texture2D(splat, t + vec2(-g2, g2)).r)) / 12., ds = abs(sm - .5) / max(gl / .9, .03); float side = step(0., sx * .6 + sy * .8), run = .55 + .45 * sin((b.x + b.y) * .55 - tm * 2.6 * (side * 2. - 1.)); vec3 lc = mix(AQUA, PINK, side);
      float on = smoothstep(.34, .62, gl); nl = lc * on * (smoothstep(.030 + w, .008, ds) * 1.7 + exp(-ds * 4.2) * .10) * (.45 + .85 * run * run); } }
  if (night < .5){
    float sh = 1.; if (inside && lite > 1.5) sh = texture2D(shade, t).r; else if (inside) { sh = 0.; for (int i = 0; i < 5; i++) { vec2 o = i == 0 ? vec2(0.) : i == 1 ? vec2(1.,.4) : i == 2 ? vec2(-.4,1.) : i == 3 ? vec2(-1.,-.4) : vec2(.4,-1.); sh += texture2D(shade, t + o * .55 / gr.z).r * .2; } } // 影の縁をやわらかく
    a *= 1. - .45 * wet; c = a * (vec3(.33,.38,.47) * (1. + 1.15 * cloud) * (inside ? 1. - .4 * texture2D(tall, t).g : 1.) + vec3(1.18,1.05,.86) * sh * (1. - .92 * cloud));
  } else c = a * (vec3(.014,.017,.030) + (inside ? spill(q) : vec3(.02)) * mix(1.05, .40, wet)) * mix(1., .78, wet);
  if (wet > .01){
    float pud = smoothstep(.30, .72, ns(q * .22 + 4.) * .65 + ns(q * .9) * .35); // 水たまりのむら
    vec2 uv = gl_FragCoord.xy / res; float rough = mix(.030, .005, pud), nr = smoothstep(15., 3., d); // 近くは、骨材の一粒ずつが光を拾う
    vec2 j = (vec2(ns(q * 24.), ns(q * 24. + 31.)) - .5 + (m1.rg - .5) * .8 * (1. - pud)) * rough * vec2(.6, 1.); { vec2 gc = floor(q * 62.); j += (vec2(h1(gc), h1(gc + 7.7)) - .5) * vec2(.030, .085) * (1. - pud * .85) * nr; }
    if (rain > .02 && d < 22.) for (int i = 0; i < 2; i++){ vec2 g = q * (2.1 + float(i) * 1.3) + float(i) * 7.3, id = floor(g); float ph = tm * 1.5 + h1(id) * 9., t0 = fract(ph); vec2 o = fract(g) - .3 - .4 * vec2(h1(id + floor(ph)), h1(id + 5. + floor(ph))); float r = length(o); j += o / max(r, .02) * sin((r - t0 * .3) * 60.) * smoothstep(.07, 0., abs(r - t0 * .3)) * (1. - t0) * .02 * rain * (1. - d / 22.); } // 雨粒の輪
    vec3 m = vec3(0.); if (lite > 2.5) { vec2 g = q + normalize(V.xz) * (3. + 5. * ns(q * .7)) + j * 60.; m = spill(g) * 3.4; } // いちばん軽い時は、近くの灯りの色だけをにじませる
    else if (lite > 1.5) { for (int i = 0; i < 3; i++){ vec3 e = texture2D(mirror, uv + j + vec2(0., (float(i) - 1.) * rough * 1.8)).rgb; m += 2. * pow(e, vec3(2.2)); } }
    else { for (int i = 0; i < 6; i++){ float o = (float(i) - 2.5) * rough * .9; vec3 e = pow(texture2D(mirror, uv + j + vec2(0., o * 1.9)).rgb, vec3(2.2)); m += e * (1. + 1.6 * night * dot(e, vec3(.3,.5,.2))); }
      if (still > .01) { vec3 s2 = vec3(0.); vec2 gc = floor(q * 140.); for (int i = 0; i < 8; i++) { float a_ = float(i) * 2.4 + h1(gc) * 6.28, r_ = sqrt((float(i) + .5) / 8.); vec3 e = pow(texture2D(mirror, uv + j * .55 + vec2(cos(a_) * .35, sin(a_) * 2.6) * r_ * rough * 1.5).rgb, vec3(2.2)); s2 += e * (1. + 1.6 * night * dot(e, vec3(.3,.5,.2))); } m = mix(m, s2 * .75, still * .8); } // 止まっている時だけ、映り込みを細かく拾い直す
      if (night > .5 && pud > .55 && d < 16.) { vec3 e = pow(texture2D(mirror, uv + j * .16).rgb, vec3(2.2)); m = mix(m, e * 6. * (1. + dot(e, vec3(.3,.5,.2))), smoothstep(.55, .95, pud) * smoothstep(16., 5., d) * .6); } } // 近くの水たまりは、鏡のように
    float fr = mix(.05, .10, night) + mix(.95, .90, night) * pow(1. - abs(V.y), mix(4., 3., night));
    c += m / 6. * mix(mix(.22, .46, night), .92, pud) * fr * wet * mix(.85, 1.12, night);
  }
  c += nl;
  if (UA > .5 && lite < .5 && d < 26.) { vec2 w = q * .62; vec2 e = lite < .5 ? vec2(ns(w + tm * .10), ns(w.yx + 9. - tm * .08)) : .5 + .30 * vec2(sin(w.y * 1.9 + tm * .30), sin(w.x * 2.3 - tm * .26)); float k = 1. - abs(ns(w * 1.7 + e * 2.2) * 2. - 1.), k2 = lite < .5 ? 1. - abs(ns(w * 2.6 - e * 1.9 + 4.) * 2. - 1.) : k * .8; c += mix(AQUA, vec3(.5,.8,1.), .3) * pow(k * .62 + k2 * .38, 7.) * .15 * smoothstep(26., 9., d); // 川の底から見上げたような、水の光のゆれ
    if (fsh.w > 0.) { vec2 g = q - fsh.xy, t_ = vec2(cos(fsh.z), sin(fsh.z)); g = vec2(dot(g, t_), dot(g, vec2(-t_.y, t_.x))) / 4.2; g.y += .10 * sin(g.x * 4.2 + tm * 1.9) * smoothstep(.5, -1.4, g.x); float b_ = length(vec2((g.x - .05) * .98, g.y * (3.3 + 1.6 * smoothstep(.0, -1., g.x)))), tl = abs(g.y) - .05 - .42 * max(0., -g.x - .95), sh_ = max(smoothstep(1.10, .72, b_), smoothstep(.12, -.10, tl) * smoothstep(-.80, -1., g.x) * smoothstep(-1.75, -1.35, g.x)); c *= 1. - fsh.w * sh_; } } // 空の大鯉の影
  gl_FragColor = vec4(fin(c, P), 1.);
}`;
const SIGN_F = GLSL + `varying vec3 P, N; varying vec2 U; uniform sampler2D atlas;
void main(){ vec4 t = texture2D(atlas, U); vec3 a = pow(t.rgb, vec3(2.2)), c;
  if (night < .5) c = a * (vec3(.46,.51,.60) * (1. + .5 * cloud) + vec3(1.05,.95,.78) * sunl(N) * gsh(P, N)) + a * 2. * dim; else { float l = dot(a, vec3(.3,.59,.11)); c = a * mix(1.15, .42, smoothstep(.35, .8, l)) + a * a * mix(1.35, .16, smoothstep(.35, .75, l)); c *= mix(vec3(1.), vec3(1.06,.93,.76), smoothstep(.5, .85, l)); { float d = distance(P, eye); if (d < 22. && l > .4) c *= .80 + .32 * ns(P.xz * 1.1 + P.y * 1.6) ; } } // 夜は看板をいちばん明るく。白い板は、まぶしくなりすぎないようにする
  if (UA > .5) { float l = dot(a, vec3(.35,.5,.15)), wm = a.r - a.b, k = smoothstep(.10, .55, l), rb = .86 + .14 * abs(sin(P.y * 21.)); vec3 nc = wm > .22 ? (a.g > a.r * .55 ? KOHA : PINK) : wm > .03 ? KOHA : AQUA; c = mix(vec3(.010,.012,.040) + nc * .05, nc * rb + .22 * k, k) * mix(1.25, .58, smoothstep(.5, .9, l)); } // 裏側の看板：光る札と提灯。文字は、おもてと同じ架空の店名
  gl_FragColor = vec4(fin(c, P), 1.); }`;
const PROP_V = `attribute vec3 color; attribute float lum; varying vec3 P, N, C; varying float E;
void main(){ P = position; N = normal; C = color; E = lum; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const PROP_F = GLSL + `varying vec3 P, N, C; varying float E;
void main(){ vec3 a = C * (E < -.5 ? .65 + .7 * ns(P.xz * 5. + P.y * 6.) : 1.), c;
  if (night < .5) c = a * (vec3(.32,.37,.46) * (.8 + .2 * N.y) * (1. + .7 * cloud) + vec3(1.55,1.38,1.12) * sunl(N) * gsh(P, N)) + a * max(E, 0.) * (.3 + 3. * dim);
  else { vec3 V = normalize(P - eye); c = a * (E > .3 && E < 1.02 ? .12 : 1.) * (vec3(.013,.016,.030) + spill(P.xz + N.xz * 1.2) * exp(-max(P.y - 2.5, 0.) / 4.) * .85) + (E > .3 && E < 1.02 && C.r > C.b * 2.5 && C.g > C.r * .3 ? vec3(1., .46, .55) : vec3(1.)) * (E > .3 && E < 1.02 && C.r > C.b * 1.5 && abs(N.y) < .95 && lite < 1.5 ? paper(a, E * 2.4, abs(dot(V, N)), P, distance(P, eye)) : a * max(E, 0.) * 2.4) + wet * pow(1. - abs(dot(V, N)), 3.) * spill(P.xz) * .10; if (UA > .5 && E > .02) c = mix(c, dot(a, vec3(.4,.4,.2)) * E * 2.3 * (h1(floor(P.xz / 2.6)) < .36 ? vec3(.72,.135,.022) : neon(h1(floor(P.xz / 2.6)))), .82); }
  gl_FragColor = vec4(fin(c, P), 1.); }`;

function canvas(n, m = n) { const c = document.createElement('canvas'); c.width = n; c.height = m; return [c, c.getContext('2d', {willReadFrequently: false})]; }
function trace(g, a, close) { g.moveTo(a[0], a[1]); for (let i = 2; i < a.length; i += 2) g.lineTo(a[i], a[i + 1]); if (close) g.closePath(); }
function world(g, n) { g.setTransform(n / GROUND.s, 0, 0, n / GROUND.s, -GROUND.x * n / GROUND.s, -GROUND.z * n / GROUND.s); }
function tex(c, mip = true) {
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.generateMipmaps = mip;
  t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; return t;
}

// ---- 看板の絵（すべて一般名詞の架空の看板）
const INK = [['#f0d9ae', '#25100a'], ['#b3181c', '#fff0d8'], ['#0b1028', '#8fd4ff'], ['#111114', '#ffcf8a'], ['#170d1e', '#ff74c0'], ['#efe2cc', '#a3201a'], ['#1c0a10', '#ff5f58'], ['#0b1f1c', '#8ff0cf']];
const luma = h => { const n = parseInt(h.slice(1).length < 6 ? h.slice(1).replace(/./g, '$&$&') : h.slice(1), 16); return ((n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11) / 255; }, glowOf = (a, b) => luma(a) < .16 ? b : a; // 光って見える色（暗い板なら、字の色）
// 壁の写真が無い東側の色。動画の流川・薬研堀通りから拾った割合（ベージュ・白灰・灰・茶・赤れんが・墨）
const STREETC = [[.40,.36,.29,.30], [.40,.36,.29,.62], [.52,.51,.48,.20], [.52,.51,.48,.30], [.25,.25,.245,.62], [.25,.25,.245,.20], [.20,.15,.115,.50], [.37,.16,.095,.50], [.055,.057,.063,.80], [.46,.37,.30,.24]];
const FACE = ['"Dela Gothic One"', '"Yuji Boku"', '"Zen Old Mincho"'], face = (i, t) => FACE[i === 1 && /R/.test(t) ? 2 : i]; // 筆文字のRはAに見える
const TALL = ['焼鳥', 'お好み焼', '小料理', '炉端焼', 'スナック', '立呑み', '鉄板焼', '海鮮', 'おでん', 'ワイン', '珈琲', '酒場', '牡蠣', '麺', '鮨', 'カラオケ'];
const WIDE = ['大衆酒場', 'BAR', '焼鳥', '小料理', 'スナック', '鮨', 'COCKTAIL', '炭火焼', 'おばんざい', 'WINE', '喫茶', '麺処', '居酒屋', 'MUSIC', '酒と肴', '串揚げ', 'DINING', '餃子', '個室', '日本酒', 'CLUB', '牡蠣', '鍋', 'COFFEE', '立呑み', 'DARTS', '鉄板焼', '寿司', 'LOUNGE', 'ビール', '焼肉', '定食'];
const LONG = ['大衆酒場', 'お好み焼', '焼鳥と日本酒', '喫茶室', '炭火焼肉', '海鮮市場', '酒と肴', 'CRAFT BEER', '麺処', '小料理', '串揚げ酒場', '鉄板焼', 'WINE & DINING', '餃子酒場', 'おでん', 'COFFEE STAND'];
const STREET = ['アリスガーデン', '流川通り', '薬研堀通り', 'えびす通り', '中央通り', '並木通り', '本通り', '新天地公園'];
// 暗い板の字は、管が光っているように、にじみを重ねる
const glowText = (g, ink, r) => { if (luma(ink[0]) > .16) return; g.shadowColor = ink[1]; g.shadowBlur = r; const f0 = g.fillText; g.fillText = function (...a) { f0.apply(g, a); g.shadowBlur = r * .4; f0.apply(g, a); g.save(); g.globalAlpha = .45; g.fillStyle = '#fff'; g.shadowBlur = 0; f0.apply(g, a); g.restore(); g.shadowBlur = r; }; }, glowEnd = g => { delete g.fillText; g.shadowBlur = 0; g.shadowColor = 'transparent'; };
function atlas() {
  const [c, g] = canvas(2048), at = {tall: [], panel: [], long: [], street: []};
  g.fillStyle = '#17171a'; g.fillRect(0, 0, 2048, 2048); g.textAlign = 'center'; g.textBaseline = 'middle';
  const put = (list, x, y, w, h, ink, txt, i, vert) => {
    g.fillStyle = ink[0]; g.fillRect(x + 2, y + 2, w - 4, h - 4);
    const gl = g.createRadialGradient(x + w / 2, y + h / 2, 0, x + w / 2, y + h / 2, Math.max(w, h) * .6); gl.addColorStop(0, 'rgba(255,255,255,.20)'); gl.addColorStop(1, 'rgba(0,0,0,.28)');
    g.fillStyle = gl; g.fillRect(x + 2, y + 2, w - 4, h - 4);
    if (i % 3 === 0) { g.strokeStyle = ink[1]; g.lineWidth = 3; g.strokeRect(x + 11, y + 11, w - 22, h - 22); }
    g.fillStyle = ink[1]; const f = face(i % 3, txt + ''); glowText(g, ink, vert ? 26 : 16);
    if (vert) { const s = Math.min(w * .74, h * .86 / txt.length); g.font = `${s}px ${f},serif`; [...txt].forEach((ch, k) => { const cy = y + h / 2 + (k - (txt.length - 1) / 2) * s * 1.06; if (ch === 'ー') { g.save(); g.translate(x + w / 2, cy); g.rotate(Math.PI / 2); g.scale(1, -1); g.fillText(ch, 0, 0); g.restore(); } else g.fillText(ch, x + w / 2, cy); }); }
    else { let s = h * .62; g.font = `${s}px ${f},serif`; s *= Math.min(1, (w - 34) / g.measureText(txt).width); g.font = `${s}px ${f},serif`; g.fillText(txt, x + w / 2, y + h / 2 + s * .04); }
    glowEnd(g); list.push({u: [x + 3, y + 3, x + w - 3, y + h - 3].map(v => v / 2048), c: ink[0], g: glowOf(...ink), a: w / h});
  };
  TALL.forEach((t, i) => put(at.tall, i * 128, 0, 128, 640, INK[(i * 5) % 8], t, i, true));
  WIDE.forEach((t, i) => put(at.panel, i % 8 * 256, 640 + (i >> 3) * 128, 256, 128, INK[(i * 3 + (i >> 3)) % 8], t, i));
  LONG.forEach((t, i) => put(at.long, i % 4 * 512, 1152 + (i >> 2) * 128, 512, 128, INK[(i * 5 + (i >> 2)) % 8], t, i));
  STREET.forEach((t, i) => put(at.street, i % 4 * 512, 1664 + (i >> 2) * 128, 512, 128, ['#17428f', '#ffffff'], t, 2));
  at.dark = [10, 1950, 20, 1960].map(v => v / 2048); at.tex = tex(c); return at;
}

// 店の表（shops.json）にある屋号の看板。横長 290x72 を1段7枚、縦長 86x480 は下の段
// 明るい板の半分ほどは、同じ色の光る字に置きかえる（黒い板＋板だった色の字）
const SW = (t, bg, fg) => { const l = luma(bg), v = hash(t.length * 5.7 + t.charCodeAt(0) * .31 + t.charCodeAt(t.length - 1) * .17); if (l < .16) return [bg, fg]; if (v < (l > .75 ? .62 : l > .45 ? .55 : .34)) { const c = new THREE.Color(l > .8 ? pickN(v * 7) : bg), h = {}; c.getHSL(h); c.setHSL(h.h, Math.min(1, h.s * 1.15), Math.max(.66, h.l)); return ['#101116', '#' + c.getHexString()]; } if (l > .75) return ['#efe0c6', fg]; return [bg, fg]; }, pickN = v => ['#ffcf8a', '#ff74c0', '#8fd4ff', '#ff6a5a', '#ffe6c0'][Math.floor(v * 5) % 5];
function shopAtlas(list) {
  const [c, g] = canvas(2048), M = new Map(); let a = 0, b = 0;
  g.fillStyle = '#17171a'; g.fillRect(0, 0, 2048, 2048); g.textAlign = 'center'; g.textBaseline = 'middle';
  const get = (t, b0, f0, v) => { const [bg, fg] = SW(t, b0, f0); const key = [t, bg, fg, v].join('|'); if (M.has(key)) return M.get(key); const w = v ? 86 : 290, h = v ? 480 : 72, x = v ? 32 + b * 87 : a % 7 * 292, y = v ? 1567 : Math.floor(a / 7) * 73; if (v ? ++b > 23 : ++a > 147) { console.error('看板の置き場が足りない', t); return null; }
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = bg; g.fillRect(x, y, w, h); { const q = g.createLinearGradient(x, y, x, y + h); q.addColorStop(0, 'rgba(0,0,0,.22)'); q.addColorStop(.5, 'rgba(255,255,255,.10)'); q.addColorStop(1, 'rgba(0,0,0,.30)'); g.fillStyle = q; g.fillRect(x, y, w, h); } g.fillStyle = fg; const own = /^(針の音|七番線|ルミエの庭|緑青)$/.test(t); glowText(g, [bg, fg], own ? 6 : v ? 16 : 11); const f = own ? FACE[2] : face(Math.floor(hash(t.length * 3.3 + t.charCodeAt(0)) * 3), t), T_ = [...t];
    if (v) { const s = Math.min(w * .78, h * .88 / T_.length); T_.forEach((ch, k) => { const cy = y + h / 2 + (k - (T_.length - 1) / 2) * s * 1.05; g.font = `${s}px ${f},serif`; if (ch === 'ー') { g.save(); g.translate(x + w / 2, cy); g.rotate(Math.PI / 2); g.scale(1, -1); g.fillText(ch, 0, 0); g.restore(); } else g.fillText(ch, x + w / 2, cy, w * .92); }); }
    else { let s = h * .66; g.font = `${s}px ${f},serif`; s *= Math.min(1, (w - 26) / g.measureText(t).width); g.font = `${s}px ${f},serif`; g.fillText(t, x + w / 2, y + h / 2 + s * .04); }
    glowEnd(g); g.restore(); const r = {u: [x + 1, y + 1, x + w - 1, y + h - 1].map(q => q / 2048), c: bg, g: glowOf(bg, fg), a: w / h}; M.set(key, r); return r; };
  const SIGN = {FR188: '針の音', FR257: '七番線', FL336: 'ルミエの庭'}; // 中へ入れる店は、大きな看板も店の名前に
  for (const s of list) { if (s.f) s.F = get(SIGN[s.id] || s.n, ...s.f); if (s.t) s.T = get(...s.t, 1); if (s.bb) s.B = get(...s.bb); }
  return {tex: tex(c), arch: get('東胡通り', '#f4f1ea', '#c43a55'), gate: get('お好み横丁', '#20272a', '#ff5a3c')};
}

function buildCity(D, renderer, img, SH = {shops: [], paint: []}) {
  const doors = new Map((SH.cards || []).map(c => [c.id, c]));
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
  const PK = {x: -6.4, z: 20.9, a: -Math.atan2(20, -6) + Math.PI, W: []}; { const dx = 6 / 20.9, dz = -20 / 20.9; PK.dx = dx; PK.dz = dz; PK.a = Math.atan2(-dz, dx); PK.W = [[1.8, 2.6, 1.3, 4.2], [5.8, 5.2, .5, 1.0], [-3.2, 7.2, .5, 1.0]]; } // [沿った位置, 長さ, 厚み, 高さ]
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
  const halo = [], fronts = []; // 光のにじみ／道に面した店先（scene.js が小物を置く）
  const pool = (x, z, r, col, a) => { const g = lg.createRadialGradient(x, z, 0, x, z, r); g.addColorStop(0, col); g.addColorStop(.35, col + '70'); g.addColorStop(1, col + '00'); lg.globalAlpha = a; lg.fillStyle = g; lg.fillRect(x - r, z - r, 2 * r, 2 * r); };

  // ---- 建物
  const V = {p: [], n: [], u: [], i: [], c: [], x: []}; let tint = [-1, 0, 0, 0]; const G = {p: [], n: [], u: [], x: []}, PR = {p: [], n: [], c: [], e: [], x: []};
  const at = atlas(), G2 = {p: [], n: [], u: [], x: []}, at2 = shopAtlas(SH.shops), byInk = INK.map(k => at.panel.filter(p => p.c === k[0])), lin = h => { const c = new THREE.Color(h).convertSRGBToLinear(); return [c.r, c.g, c.b]; }, deco = []; // deco: 自転車・植栽・路地の赤ちょうちん
  const wallQuad = (x0, z0, x1, z1, y0, y1, nx, nz, info, u0 = 0) => { const o = V.p.length / 3, L = Math.hypot(x1 - x0, z1 - z0); V.p.push(x0, y0, z0, x1, y0, z1, x1, y1, z1, x0, y1, z0); for (let k = 0; k < 4; k++) { V.n.push(nx, 0, nz); V.i.push(...info); V.c.push(...tint); } V.u.push(u0, y0, u0 + L, y0, u0 + L, y1, u0, y1); V.x.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  const cap = (rings, y, up, info) => { const o = V.p.length / 3, sh = rings.map(a => { const r = []; for (let i = 0; i < a.length; i += 2) r.push(new THREE.Vector2(a[i], a[i + 1])); return r; }); for (const r of sh) for (const v of r) { V.p.push(v.x, y, v.y); V.n.push(0, up, 0); V.u.push(v.x, v.y); V.i.push(...info); V.c.push(...tint); } for (const f of THREE.ShapeUtils.triangulateShape(sh[0], sh.slice(1))) V.x.push(o + f[0], o + f[1], o + f[2]); };
  // LOD2の壁（上端が斜めのものもある）と屋根
  const wall8 = (w, o, nx, nz, info) => { const [x0, z0, x1, z1, a, b, c, d] = w.slice(o, o + 8), L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, u0 = x0 * ux + z0 * uz, k = V.p.length / 3; V.p.push(x0, a, z0, x1, b, z1, x1, d, z1, x0, c, z0); for (let i = 0; i < 4; i++) { V.n.push(nx, 0, nz); V.i.push(...info); V.c.push(...tint); } V.u.push(u0, a, u0 + L, b, u0 + L, d, u0, c); V.x.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  const roof3 = (f, info) => { const k = V.p.length / 3, r = []; for (let i = 0; i < f.length; i += 3) { r.push(new THREE.Vector2(f[i], f[i + 2])); V.p.push(f[i], f[i + 1], f[i + 2]); V.u.push(f[i], f[i + 2]); V.i.push(...info); V.c.push(...tint); } const a = new THREE.Vector3(f[0], f[1], f[2]), q = new THREE.Vector3(), n = new THREE.Vector3(); for (let i = 3; i + 5 < f.length; i += 3) n.add(q.set(f[i] - a.x, f[i + 1] - a.y, f[i + 2] - a.z).cross(new THREE.Vector3(f[i + 3] - a.x, f[i + 4] - a.y, f[i + 5] - a.z))); n.normalize(); if (n.y < 0) n.negate(); for (let i = 0; i < r.length; i++) V.n.push(n.x, n.y, n.z); for (const t of THREE.ShapeUtils.triangulateShape(r, [])) V.x.push(k + t[0], k + t[1], k + t[2]); };
  // 看板 1枚（表面だけ）: 中心・向き n・大きさ
  let GG = G; const face = (x, y, z, nx, nz, w, h, u) => { const G = GG, o = G.p.length / 3, rx = nz * w / 2, rz = -nx * w / 2; G.p.push(x - rx, y - h / 2, z - rz, x + rx, y - h / 2, z + rz, x + rx, y + h / 2, z + rz, x - rx, y + h / 2, z - rz); for (let k = 0; k < 4; k++) G.n.push(nx, 0, nz); G.u.push(u[0], u[3], u[2], u[3], u[2], u[1], u[0], u[1]); G.x.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  const board = (x, y, z, nx, nz, w, h, t, u) => { face(x + nx * t / 2, y, z + nz * t / 2, nx, nz, w, h, u); face(x - nx * t / 2, y, z - nz * t / 2, -nx, -nz, w, h, u); const rx = nz, rz = -nx; face(x + rx * w / 2, y, z + rz * w / 2, rx, rz, t, h, at.dark); face(x - rx * w / 2, y, z - rz * w / 2, -rx, -rz, t, h, at.dark); };
  for (const b of D.b) { if (b.roof || b.p[0] < W[0] - 40 || b.p[0] > W[2] + 40) continue; const a = b.p, q = SH.paint.find(([x, z]) => { let c = false; for (let i = 0, j = a.length - 2; i < a.length; j = i, i += 2) if ((a[i + 1] > z) !== (a[j + 1] > z) && x < (a[j] - a[i]) * (z - a[i + 1]) / (a[j + 1] - a[i + 1]) + a[i]) c = !c; return c; }); if (q) { b.c = lin(q[2]); b.st = q[3]; } }
  // 壁 p0→p1 の前に、表の店があるか
  const shopOn = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / L, dz = (z1 - z0) / L; return SH.shops.some(({p}) => { const x = (p[0] + p[2]) / 2 - x0, z = (p[1] + p[3]) / 2 - z0, t = x * dx + z * dz; return Math.abs(x * dz - z * dx) < 1.6 && t > -1 && t < L + 1; }); };
  D.b.forEach((b, bi) => {
    const a = b.p, r = b.r, cx = a[0], cz = a[1], inW = cx > W[0] - 20 && cx < W[2] + 20 && cz > W[1] - 20 && cz < W[3] + 20;
    const y0 = b.m || 0, bz = busy(cx, cz), sty = b.st ? b.st : b.s === 2 ? .66 : b.s === 1 ? .5 : [.2, .3, .5, .8][Math.floor(hash(bi * 4.1) * 3.4)];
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
        if (shopOn(x0, z0, x1, z1)) continue;
        if (L > 2.4) fronts.push([x0, z0, dx, dz, nx, nz, L, q.r.ped ? 1 : 0]);
        const s = hash(bi * 7.7 + i), bb = Math.max(bz, q.r.ped ? .7 : 0);
        for (let t = 2.3; t < L; t += 4.6) if (hash(bi + i * 3.1 + t) < .3 + .65 * bb) pool(x0 + dx * t + nx * 1.4, z0 + dz * t + nz * 1.4, 6.5, hash(t + bi) > .3 ? '#ffb068' : '#ffe2b8', .20 + .22 * bb);
        for (let t = 1.2, g = 0; t < L - 1 && !q.r.ped; t += 3.1, g++) { const v = hash(bi * 9.1 + i * 2.3 + g); if (v < .10) deco.push([v < .055 ? 0 : 1, x0 + dx * t + nx * .75, z0 + dz * t + nz * .75, Math.atan2(nx, nz), v * 100]); else if (v > .10 && v < .15) deco.push([3, x0 + dx * t + nx * .5, z0 + dz * t + nz * .5, Math.atan2(nx, nz), v * 100]); else if (v > .15 && v < .15 + .10 * bb) deco.push([4, x0 + dx * t + nx * 1.05, z0 + dz * t + nz * 1.05, Math.atan2(nx, nz), v * 100]); else if (v > .3 && v < .3 + .11 * bb) deco.push([5, x0 + dx * t, z0 + dz * t, Math.atan2(nx, nz), v * 100]); else if (v > .5 && v < .512) deco.push([6, x0 + dx * t + nx * .5, z0 + dz * t + nz * .5, Math.atan2(nx, nz), v * 100]); else if (v > .93 && q.r.w < 6 && !q.r.n) deco.push([2, x0 + dx * t + nx * .5, z0 + dz * t + nz * .5, 0, v]); }
        if (L > 2.6 && L < 30 && hash(bi * 3.3 + i) < .3 + .6 * bb) { // 店先の横看板
          const nn = Math.max(1, Math.min(4, Math.round(L / 6))); for (let n = 0; n < nn; n++) { const S_ = at.long[Math.floor(hash(bi * 1.7 + i + n * 5) * 16)], w = Math.min(L / nn - .5, 3.6), t = L * (n + .5) / nn, px = x0 + dx * t, pz = z0 + dz * t; board(px + nx * .14, 3.3, pz + nz * .14, nx, nz, w, w / S_.a, .2, S_.u); pool(px + nx * 1.6, pz + nz * 1.6, 5, S_.g, .22); } }
        if (L > 3 && s < .22 + .72 * bb && b.h > 8) { // 袖看板（ビルの縦の看板）
          const e = hash(bi + 9) > .5 ? .45 : L - .45, px = x0 + dx * e, pz = z0 + dz * e, w = 1.05, out_ = .2 + w / 2, ax = px + nx * out_, az = pz + nz * out_;
          if (hash(bi * 2.9) < .36) { const S_ = at.tall[Math.floor(hash(bi * 5.1) * 16)], h = Math.min(b.h - 5, 5.2); if (h > 2.4) { board(ax, 4.3 + h / 2, az, dx, dz, Math.min(w, h / 5 * 1.0), h, .22, S_.u); pool(ax, az, 9, S_.g, .34); halo.push(ax, 4.3 + h / 2, az, S_.g, 5.5); } }
          else { const n = Math.min(9, Math.floor((b.h - 4.8) / .62)); let c0 = null; for (let m = 0; m < n; m++) { const S_ = at.panel[Math.floor(hash(bi * 3.7 + m * 1.9) * 32)]; board(ax, 4.5 + m * .60, az, dx, dz, w, .54, .2, S_.u); if (m % 3 === 1) { pool(ax, az, 8, S_.g, .2); c0 = S_.g; } } if (c0) halo.push(ax, 4.5 + n * .3, az, c0, 5); } }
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
  SH.shops.forEach((s, si) => {
    const [x0, z0, x1, z1] = s.p, [nx, nz] = s.m, L = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / L, dz = (z1 - z0) / L, an = Math.atan2(nx, nz), P_ = (t, o) => [x0 + dx * t + nx * o, z0 + dz * t + nz * o];
    const un = Math.max(1, Math.round(L / 4.6)), top = s.f || s.k === 5 ? 3.0 : 3.7;
    const D_ = s.z ? null : doors.get(s.id), td = D_ ? (D_.door[0] - x0) * dx + (D_.door[1] - z0) * dz : 0; tint = [...lin(s.c), .3];
    const seg = (a, b, k) => { if (b - a < .05) return; const [u, v] = P_(a, .07), [w, y] = P_(b, .07), o = V.u.length; wallQuad(u, v, w, y, 0, top, nx, nz, [.13 + si % 70 * .01, 99, k, .8]); for (let i = o; i < V.u.length; i += 2) V.u[i] = D_ ? V.u[i] + a - td + 48.3 : V.u[i] * un * 4.6 / L; };
    if (D_ && s.k > 2 && s.k < 5) { const a = Math.max(0, td - 2.2), b = Math.min(L, td + 2.2); seg(0, a, 0); seg(a, b, 10 + s.k); seg(b, L, 0); } else seg(0, L, 10 + s.k); // 入口がある店は、戸の絵を入口の位置に合わせる
    if (D_) { const w = [1, 1.6, 1.1, 1.05, 1.05, 1.9, 1][s.k], at_ = (t, y, o, W_, h, d, c, e = 0) => { const [x, z] = P_(td + t, o); bx(x, y, z, W_, h, d, an, c, e); }, fr = s.k === 5 ? '#c9cdd0' : '#2a211b'; // 入口：枠・戸・敷居の灯り・小さな真鍮の丸札
      for (const o of [-1, 1]) at_(o * w / 2, 1.09, .13, .08, 2.18, .14, fr); at_(0, 2.2, .13, w + .08, .08, .14, fr);
      if (s.k < 1) { at_(0, 1.08, .1, w - .08, 2.1, .06, '#5a4030'); at_(w / 2 - .17, 1.05, .16, .04, .3, .06, '#c9a24a', .15); } else if (s.k < 3 || s.k === 5) { at_(0, 1.08, .11, .05, 2.1, .06, fr); at_(-.1, 1.05, .16, .03, .5, .05, '#b9bcc0', .1); }
      at_(0, .03, .22, w, .05, .1, '#ffb45c', .55); const [px, pz] = P_(td + w / 2 + .27, .13); add(new THREE.CylinderGeometry(.15, .15, .05, 20).rotateX(Math.PI / 2), M4(px, 1.5, pz, an), '#3a2a18'); add(new THREE.CylinderGeometry(.105, .105, .07, 20).rotateX(Math.PI / 2), M4(px, 1.5, pz, an), '#ffb03a', .7); pool(...P_(td, .8), 3, '#ffb068', .35); }
    const [mx, mz] = P_(L / 2, 0); GG = G2;
    if (s.F) { bx(mx + nx * .1, 3.4, mz + nz * .1, L, .8, .2, an, s.F.c, luma(s.F.c) < .16 ? 0 : .16); const w = Math.min(L - .3, 3.1), n = L > 11 ? 2 : 1; for (let i = 0; i < n; i++) { const [px, pz] = P_(L * (i + .5) / n, .215); face(px, 3.4, pz, nx, nz, w, w / s.F.a, s.F.u); } }
    if (s.F) { const w = s.f[0]; bx(mx + nx * .14, 3.83, mz + nz * .14, L, .06, .3, an, '#2b2a2c', 0); bx(mx + nx * .14, 2.98, mz + nz * .14, L, .05, .3, an, '#2b2a2c', 0); // 看板の縁
      if (si % 3 !== 1) for (let i = 0, n = Math.max(1, Math.min(4, Math.round(L / 2.4))); i < n; i++) { const [px, pz] = P_(L * (i + .5) / n, 0); bx(px, 4.02, pz, .035, .035, .62, an, '#1d1d1f', 0, 0, .36); bx(px, 3.98, pz, .16, .09, .17, an, '#1d1d1f', 0, 0, .66); bx(px, 3.93, pz, .12, .02, .13, an, '#fff0d4', 1.5, 0, .66); } } // 首の曲がった灯り
    if (s.k !== 5 && s.k !== 6 && s.id !== 'FL254' && s.id !== 'FL336' && si % 5 < 2 && !(D_ && Math.abs(td - .6) < 1.6)) { const [px, pz] = P_(.6, .62), l = byInk[(si * 5) % 8], S_ = l[si % l.length]; if (!blocked(px, pz)) { bx(px, .62, pz, .5, 1.12, .24, an, '#d9d6cc', .12); GG = G; face(px + nx * .125, .86, pz + nz * .125, nx, nz, .46, .23, S_.u); GG = G2; bx(px, .5, pz, .4, .36, .25, an, '#f6efe0', .3); bx(px, .05, pz, .54, .08, .3, an, '#2b2a2c', 0); pool(...P_(.6, 1.1), 2.4, '#ffe2b8', .3); } } // 置き看板
    if (D_ && s.k !== 5) { const t = td - [1, 1.6, 1.1, 1.05, 1.05, 1.9, 1][s.k] / 2 - .34; if (t > .2) { const [px, pz] = P_(t, .11); bx(px, 1.35, pz, .36, .52, .05, an, '#3a2a18', 0); bx(px, 1.35, pz, .30, .45, .07, an, '#f3ead6', .45); for (let j = 0; j < 4; j++) bx(px, 1.49 - j * .09, pz, .2, .018, .08, an, '#6b5a48', 0); bx(px, 1.66, pz, .3, .04, .13, an, '#1d1d1f', 0, 0, .04); } } // お品書き（文字は入れない）
    if (s.T) { const e = .5, h = s.t[0].length < 3 ? 2.2 : 3.6, [px, pz] = P_(e, .75); board(px, 4.2 + h / 2, pz, dx, dz, h / 5, h, .2, s.T.u); pool(px, pz, 8, s.T.g, .34); halo.push(px, 4.2 + h / 2, pz, s.T.g, 4); }
    if (s.cl) bx(mx + nx * .12, 3.9 + (s.cl[1] - 3.9) / 2, mz + nz * .12, L, s.cl[1] - 3.9, .2, an, s.cl[0], 0);
    if (s.cl) for (let t = .3; t < L; t += .45) { const [px, pz] = P_(t, .27); bx(px, 3.9 + (s.cl[1] - 3.9) / 2, pz, .1, s.cl[1] - 4, .1, an, '#3a3a3f', 0); }
    if (s.B) { const w = Math.min(L - .4, 7), h = w / s.B.a * 1.25; bx(mx + nx * .1, 5.3 + h / 2, mz + nz * .1, w + .2, h + .2, .16, an, s.bb[1], .2); face(mx + nx * .19, 5.3 + h / 2, mz + nz * .19, nx, nz, w, w / s.B.a, s.B.u); pool(mx + nx * 2, mz + nz * 2, 9, s.bb[1], .25); }
    GG = G;
    if (s.st) { const [px, pz] = P_(L - .5, .72); const n = Math.max(1, Math.min(s.st.length < 2 ? 1 : s.st.length * 3, 11, Math.floor((s.h - 4.6) / .72))); for (let i = 0; i < n; i++) { const l = byInk[+s.st[i % s.st.length]], S_ = l[Math.floor(hash(si * 3.7 + i * 1.9) * l.length)]; board(px, 4.7 + i * .72, pz, dx, dz, 1.28, .66, .22, S_.u); if (i % 3 === 1) pool(px, pz, 8, S_.g, .2); } halo.push(px, 4.7 + n * .36, pz, glowOf(...INK[+s.st[0]]), 4); }
    if (s.aw) { const y = 2.55, a = P_(.1, 1.15), b = P_(L - .1, 1.15), c = P_(L - .1, .1), d = P_(.1, .1); quad([[a[0], y, a[1]], [b[0], y, b[1]], [c[0], 3.02, c[1]], [d[0], 3.02, d[1]]], s.aw, .05); quad([[a[0], y - .24, a[1]], [b[0], y - .24, b[1]], [b[0], y, b[1]], [a[0], y, a[1]]], s.aw, .05); }
    if (s.nb) for (const t of L > 7 ? [.18, .82] : [.85]) deco.push([4, ...P_(L * t, .95), an, hash(si + t) * 100]);
    if (s.ln) deco.push([2, ...P_(L * .2, .5), 0, .5]);
    const lit = [.05, .24, .42, .16, .08, .62, .12][s.k]; for (let t = 2.3; t < L + 1; t += 4.6) { const [px, pz] = P_(Math.min(t, L - .5), 1.4); pool(px, pz, 6.5, s.k === 5 ? '#e6f0ff' : hash(si + t) > .3 ? '#ffb068' : '#ffe2b8', lit); }
    if (s.f) { const [px, pz] = P_(L / 2, 1.6); pool(px, pz, 5.5, s.F?.g || s.f[0], .24); }
  });
  // 東胡通りの門（歩ける範囲の東の外。位置と寸法は目測）
  { const x = 284, z = -77.6, a = Math.atan2(-94, -30), c = Math.cos(a), t = Math.sin(a); for (const o of [-4.2, 4.2]) cy(x + c * o, 2.9, z - t * o, .14, .12, 5.8, '#3b3f42'); bx(x, 5.5, z, 8.4, .12, .14, a, '#3b3f42', 0); bx(x, 5.05, z, 5.4, .95, .16, a, '#f4f1ea', .5); GG = G2; if (at2.arch) face(x + t * .1, 5.05, z + c * .1, t, c, 3.7, .92, at2.arch.u); GG = G; pool(x, z, 9, '#fff0dc', .4); }
  // お好み焼きの通りの門（動画の始まりに写る門の、位置と骨組みだけを写した。文字と提灯は創作。位置と寸法は目測）
  { const x = -128.6, z = -8.8, a = Math.atan2(-.977, -.216), c = Math.cos(a), t = Math.sin(a), at_ = (o, y, f = 0) => [x + c * o + t * f, y, z - t * o + c * f]; for (const o of [-4.7, 4.7]) { const p = at_(o, 0); bx(p[0], 2.75, p[2], .26, 5.5, .26, a, '#6f7679', 0); bx(p[0], .2, p[2], .42, .4, .42, a, '#4c5254', 0); }
    bx(x, 5.4, z, 9.7, .22, .26, a, '#6f7679', 0); bx(x, 5.55, z, 5.4, 1.36, .3, a, '#20272a', .06); for (const y of [4.86, 6.24]) bx(x, y, z, 5.5, .07, .36, a, '#c9482c', .25); GG = G2; if (at2.gate) for (const s of [1, -1]) { const p = at_(0, 5.55, .17 * s); face(...p, t * s, c * s, 4.6, 1.14, at2.gate.u); } GG = G;
    for (const o of [-4.1, -3.5, 3.5, 4.1]) { const p = at_(o, 4.82); cy(p[0], 5.17, p[2], .015, .015, .3, '#1b1b1d'); add(new THREE.SphereGeometry(.2, 10, 8), new THREE.Matrix4().makeScale(1, 1.28, 1).setPosition(...p), '#ff5a34', 1); for (const d of [-.26, .26]) cy(p[0], 4.82 + d, p[2], .1, .1, .05, '#17171a'); } pool(x, z, 12, '#ff9a62', .55); for (const o of [-3.8, 3.8]) halo.push(...at_(o, 4.82), '#ff6a3a', 2.6); }
  for (const [k, x, z, a, v] of deco) {
    if (x < W[0] || x > W[2] || z < W[1] || z > W[3] || k !== 5 && blocked(x, z)) continue;
    if (k !== 5 && SH.cards?.some(c => Math.hypot(c.door[0] - x, c.door[1] - z) < 1.5)) continue; // 入口の前はあける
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
  // 排水のますと、マンホール（位置は仮定、ふたの模様は創作）
  for (const r of roads) { if (!car(r) || r.c === 'service') continue; let acc = 4, k = 0; for (let i = 0; i + 3 < r.l.length; i += 2) { const x0 = r.l[i], z0 = r.l[i + 1], dx = r.l[i + 2] - x0, dz = r.l[i + 3] - z0, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L; while (acc < L) { const cx = x0 + ux * acc, cz = z0 + uz * acc; k++; acc += 11; if (cx < W[0] || cx > W[2] || cz < W[1] || cz > W[3] || near(cx, cz, q => car(q) && q !== r, 40)?.d < 6) continue; const flat = (u, v, a, b, y, c) => { const p = (s, t) => [cx + ux * (u + a * s) - uz * (v + b * t), y, cz + uz * (u + a * s) + ux * (v + b * t)]; quad([p(-1, -1), p(-1, 1), p(1, 1), p(1, -1)], c); };
      for (const s of [-1, 1]) { const o = s * (r.w / 2 - .2); if (blocked(cx - uz * o, cz + ux * o)) continue; flat(0, o, .3, .2, .022, '#8f908c'); flat(0, o, .26, .16, .026, '#1a1c1e'); for (let n = -2; n <= 2; n++) flat(n * .1, o, .018, .16, .03, '#7e8284'); }
      if (k % 4 === 2) { const o = r.w * .18 * (hash(cx) > .5 ? 1 : -1), ox = cx - uz * o, oz = cz + ux * o; for (const [R, y, c] of [[.33, .022, '#6d6f70'], [.30, .026, '#3b3e42'], [.19, .03, '#5a5e62'], [.16, .034, '#3b3e42'], [.05, .038, '#6d7175']]) { const g = new THREE.CircleGeometry(R, 14); g.rotateX(-Math.PI / 2); add(g, new THREE.Matrix4().setPosition(ox, y, oz), c); } for (let n = 0; n < 6; n++) { const a = n * 1.047, p = new THREE.PlaneGeometry(.09, .02); p.rotateX(-Math.PI / 2); add(p, M4(ox + Math.cos(a) * .245, .032, oz + Math.sin(a) * .245, -a), '#6d7175'); } } } acc -= L; } }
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
  const uni = {night: {value: 1}, ura: {value: 0}, wv: {value: 1e5}, still: {value: 0}, fsh: {value: new THREE.Vector4()}, mir: {value: 0}, lite: {value: 0}, eye: {value: new THREE.Vector3()}, gr: {value: new THREE.Vector4(GROUND.x, GROUND.z, S, 0)}, glow: {value: tex(lc, false)}, tall: {value: tex(hc, false)}, splat: {value: tex(sc)}, shade: {value: tex(dc)}, atlas: {value: at.tex}, cloud: {value: 0}, wet: {value: 1}, rain: {value: 0}, warm: {value: 0}, dim: {value: 0}, tm: {value: 0}, mirror: {value: null}, mat: {value: null}, res: {value: new THREE.Vector2(1, 1)}};
  const an = renderer.capabilities.getMaxAnisotropy(); uni.splat.value.anisotropy = uni.atlas.value.anisotropy = uni.shade.value.anisotropy = Math.min(8, an);
  { let m; if (img) { m = new THREE.Texture(img); m.needsUpdate = true; m.minFilter = THREE.LinearMipmapLinearFilter; m.anisotropy = Math.min(4, an); } else { m = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); m.needsUpdate = true; } m.wrapS = m.wrapT = THREE.RepeatWrapping; uni.mat.value = m; }
  // 80m角の区画に分け、見えない区画と遠い小物は描かない
  const far = [], tiles = (geo, ix, m, lim) => { const p = geo.attributes.position.array, T = new Map(); for (let i = 0; i < ix.length; i += 3) { const a = ix[i] * 3, k = Math.floor(p[a] / 80) + ',' + Math.floor(p[a + 2] / 80); let t = T.get(k); if (!t) T.set(k, t = {x: [], b: new THREE.Box3()}); for (let j = 0; j < 3; j++) { t.x.push(ix[i + j]); const o = ix[i + j] * 3; t.b.expandByPoint(tmp.set(p[o], p[o + 1], p[o + 2])); } }
    for (const t of T.values()) { const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(new THREE.BufferAttribute(new Uint32Array(t.x), 1)); g.boundingBox = t.b; g.boundingSphere = t.b.getBoundingSphere(new THREE.Sphere()); const o = new THREE.Mesh(g, m); o.matrixAutoUpdate = false; scene.add(o); far.push([o, t.b, lim]); } }, tmp = new THREE.Vector3();
  const cull = (x, z, k = 1) => { for (const [o, b, lim] of far) o.visible = Math.hypot(Math.max(b.min.x - x, 0, x - b.max.x), Math.max(b.min.z - z, 0, z - b.max.z)) < (lim < 1e3 ? lim * k : lim); };
  const f32 = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n), scene = new THREE.Scene();
  const mk = (vs, fs) => new THREE.ShaderMaterial({vertexShader: vs, fragmentShader: fs, uniforms: uni, side: THREE.DoubleSide, extensions: {derivatives: true}});
  const mesh = (g, m) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.matrixAutoUpdate = false; scene.add(o); return o; };
  const PLACES = [
    {name: 'アリスガーデン', x: -121, z: -25, yaw: 20}, {name: '本通り', x: -214, z: -131, yaw: 106}, {name: '並木通り', x: -190, z: 12, yaw: 14}, {name: '中央通り', x: -46, z: -92, yaw: 15}, {name: 'えびす通り', x: 30, z: -156, yaw: 106},
    {name: '新天地公園', x: 0, z: 40, yaw: 15}, {name: '流川通り（北口）', x: 127, z: -215, yaw: 195}, {name: '流川通り（中ほど）', x: 62, z: 8, yaw: 15}, {name: '薬研堀通り', x: 208, z: -52, yaw: 195}, {name: 'お好み焼きの通り', x: -119, z: -11, yaw: 235}];
  [[0, -1], [6, 1], [3, 4], [4, 3], [8, 2], [5, 7], [2, 5], [1, 6]].forEach(([p, i]) => { const q = PLACES[p], y = q.yaw * Math.PI / 180, s = i < 0 ? 0 : i; for (const sd of [2.6, -2.6, 4, -4, 1.8, -1.8]) { const x = q.x + Math.sin(y) * 8 + Math.cos(y) * sd, z = q.z - Math.cos(y) * 8 + Math.sin(y) * sd; if (!blocked(x, z)) { mark(x, z, s, -y); break; } } });

  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', f32(V.p, 3)); wg.setAttribute('normal', f32(V.n, 3)); wg.setAttribute('uv', f32(V.u, 2)); wg.setAttribute('info', f32(V.i, 4)); wg.setAttribute('tint', f32(V.c, 4)); tiles(wg, V.x, mk(WALL_V, WALL_F), 1e4);
  const sgeo = new THREE.BufferGeometry(); sgeo.setAttribute('position', f32(G.p, 3)); sgeo.setAttribute('normal', f32(G.n, 3)); sgeo.setAttribute('uv', f32(G.u, 2)); const signM = mk(VERT, SIGN_F); signM.side = THREE.FrontSide; tiles(sgeo, G.x, signM, 260);
  if (G2.x.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', f32(G2.p, 3)); g.setAttribute('normal', f32(G2.n, 3)); g.setAttribute('uv', f32(G2.u, 2)); at2.tex.anisotropy = Math.min(8, an); tiles(g, G2.x, new THREE.ShaderMaterial({vertexShader: VERT, fragmentShader: SIGN_F, uniforms: {...uni, atlas: {value: at2.tex}}, extensions: {derivatives: true}}), 260); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', f32(PR.p, 3)); pg.setAttribute('normal', f32(PR.n, 3)); pg.setAttribute('color', f32(PR.c, 3)); pg.setAttribute('lum', f32(PR.e, 1)); tiles(pg, Array.from({length: PR.e.length}, (_, i) => i), mk(PROP_V, PROP_F), 115);
  const gg = new THREE.PlaneGeometry(1600, 1600).rotateX(-Math.PI / 2), ground = mesh(gg, mk(VERT, GROUND_F));
  const sky = mesh(new THREE.SphereGeometry(900, 24, 16), new THREE.ShaderMaterial({side: THREE.DoubleSide, depthWrite: false, uniforms: uni, vertexShader: 'varying vec3 D; void main(){ D = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: GLSL + `varying vec3 D; void main(){ vec3 d = normalize(D), c = skyc(d); if (night < .5){ vec2 q = d.xz / (d.y + .18) * 1.6; q += vec2(tm * .004, 0.); vec2 o = SUN.xz / (SUN.y + .4) * .16; float k = ns(q) * .5 + ns(q * 2.1) * .26 + ns(q * 4.3) * .15 + ns(q * 11.) * .09, k2 = ns(q + o) * .5 + ns((q + o) * 2.1) * .26 + .12;
        float m = smoothstep(.50 + .06 * warm, .68, k) * smoothstep(.02, .22, d.y), li = clamp(.5 + (k - k2) * 3.2, 0., 1.); // 日の側が白く、反対側が青い灰色の雲
        c = mix(c, mix(mix(vec3(.55,.62,.73), vec3(1.55,1.50,1.42), li), mix(vec3(.62,.36,.42), vec3(1.5,.82,.50), li), warm), m * .92 * (1. - cloud)); c *= 1. + (k - .5) * .5 * cloud * smoothstep(0., .25, d.y); c += vec3(1.,.9,.7) * (pow(max(dot(d, SUN), 0.), 600.) * 6. + pow(max(dot(d, SUN), 0.), 12.) * .16) * (1. - cloud) * (1. - warm); c *= 1. - .5 * dim; }
      else { vec2 q = d.xz / (d.y + .3) * 60., i = floor(q); float s = h1(i); c += vec3(.8,.85,1.) * step(.985, s) * smoothstep(.35, .0, length(fract(q) - .5)) * smoothstep(.25, .7, d.y) * (s - .985) * 30. * (1. - min(1., cloud * 1.6)); } // 晴れた夜だけ、かすかな星
      if ((wv < 70. ? 1. - ura : ura) > .5) { const vec3 M = vec3(.4243,.4540,-.7835); float q = dot(d, M), r = acos(clamp(q, -1., 1.)), dk = smoothstep(.0600, .0575, r); vec2 mp = vec2(dot(d, normalize(cross(M, vec3(0.,1.,0.)))), d.y - M.y) * 26.; c += vec3(.16,.26,.52) * exp(-r * 5.) * .30 + vec3(.55,.62,.85) * exp(-r * 26.) * .28; c = mix(c, vec3(.60,.585,.53) * (.60 + .55 * smoothstep(.25, .75, ns(mp * 1.7 + 5.) * .7 + ns(mp * 4.) * .3)), dk); // 大きな月と、前を横切る薄雲
        float cl = mir > .5 || lite > 2.5 ? 0. : ns(vec2(d.x * 3. + tm * .006, d.y * 16.) + 2.) * .6 + ns(vec2(d.x * 9. + tm * .01, d.y * 40.)) * .4; c = mix(c, vec3(.045,.060,.150) + vec3(.10,.03,.09) * exp(-d.y * 6.), smoothstep(.52, .78, cl) * .72 * smoothstep(.03, .16, d.y)); }
     
      c = (c*(2.51*c+.03)) / (c*(2.43*c+.59)+.14); gl_FragColor = vec4(pow(clamp(c, 0., 1.), vec3(1./2.2)), 1.); }`})); sky.renderOrder = -1;
  // 光のにじみ
  const hp = [], hcArr = [], hs = []; for (let i = 0; i < halo.length; i += 5) { hp.push(halo[i], halo[i + 1], halo[i + 2]); const c = new THREE.Color(halo[i + 3]); hcArr.push(c.r, c.g, c.b); hs.push(halo[i + 4]); }
  const hgeo = new THREE.BufferGeometry(); hgeo.setAttribute('position', f32(hp, 3)); hgeo.setAttribute('color', f32(hcArr, 3)); hgeo.setAttribute('size', f32(hs, 1));
  const halos = new THREE.Points(hgeo, new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: uni, vertexShader: 'attribute vec3 color; attribute float size; uniform vec2 res; uniform vec3 eye; uniform float ura, wv; varying vec3 C; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * m; gl_PointSize = min(size * res.y * projectionMatrix[1][1] * .5 / -m.z, 500.); C = color * exp(-distance(position, eye) * .008); if ((distance(position.xz, eye.xz) < wv ? ura : 1. - ura) > .5) { float h = fract(sin(dot(floor(position.xz / 2.6), vec2(12.99, 78.23))) * 43758.5); C = mix(C, max(C.r, max(C.g, C.b)) * (h < .4 ? vec3(1.,.50,.18) : h < .7 ? vec3(1.,.16,.55) : vec3(.10,.62,1.)), .75); } }',
    fragmentShader: 'precision highp float; varying vec3 C; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = pow(max(1. - d, 0.), 2.4); gl_FragColor = vec4(C * (a * .24 + pow(max(1. - d, 0.), 9.) * .5), 1.); }'})); halos.frustumCulled = false; scene.add(halos);

  const areaName = [...D.areas].map(a => ({p: a.p, n: a.n && a.n.includes('西新天地') ? 'アリスガーデン' : a.n && a.n.includes('公園') ? a.n : null})).filter(a => a.n);
  const inside = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
  const nameAt = (x, z) => { for (const a of areaName) if (inside(x, z, a.p)) return a.n; if (Math.hypot(x, z - 38) < 24) return '新天地公園'; if (Math.hypot(x + 142, z + 15) < 9) return 'アリスガーデン'; const q = near(x, z, r => r.n && r.c !== 'tram', 60); if (!q) return '新天地・流川かいわい'; const n = q.r.n.replace('掘', '堀').replace('広島海田線', '電車通り'); return q.d < (q.r.c === 'secondary' ? 14 : q.r.n === '中央通り' ? 15 : 7) ? n : n + 'の近く'; };
  return {fronts, blocked, cull, scene, uni, ground, halos, canWalk, nameAt, PLACES, roads, near, inArea: (x, z) => D.areas.some(a => inside(x, z, a.p)) || Math.hypot(x, z - 38) < 24};
}
