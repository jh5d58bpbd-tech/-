"""街の人をつくる：体つき→服と髪→小物→面を減らす（近く用・遠く用）→陰を焼く→1枚の模様にまとめて書き出す
使い方： HUMAN_SRC=.../assets/human python build.py 作業 出力 [名前,名前…]   （bpy の入った Python で動かす。名前を省くと全員とまとめ）"""
import sys, os, math, json, base64, struct, pickle, time, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
from PIL import Image, ImageDraw, ImageFilter
from human import *
work, out = sys.argv[1:3]; only = sys.argv[3].split(',') if len(sys.argv) > 3 else None
pk = Pack(); lin = lambda c: np.where(np.asarray(c) <= .04045, np.asarray(c) / 12.92, ((np.asarray(c) + .055) / 1.055) ** 2.4); srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055); hexc = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
SKIN, HAIR, TOP, LOW, HAT, RAW = 0, 1, 2, 3, 4, 5; b_ = NM.index
# ---- 人。k＝形の指定、hair・clothes＝CC0の部品、props＝ここで作る小物、col＝見本の色 [肌, 髪, 上, 下]
A = dict(asian=.92)
MEN = {'eyes/l-eye-scale-incr': .2, 'eyes/r-eye-scale-incr': .2, 'eyes/l-eye-height2-incr': .5, 'eyes/r-eye-height2-incr': .5, 'cheek/l-cheek-volume-decr': .1, 'cheek/r-cheek-volume-decr': .1, 'nose/nose-point-width-decr': .2, 'eyes/l-eye-epicanthus-in': .25, 'eyes/r-eye-epicanthus-in': .25}
FEM = {'chin/chin-width-decr': .25, 'eyes/l-eye-scale-incr': .42, 'eyes/r-eye-scale-incr': .42, 'eyes/l-eye-height2-incr': .7, 'eyes/r-eye-height2-incr': .7, 'cheek/l-cheek-bones-decr': .3, 'cheek/r-cheek-bones-decr': .3, 'chin/chin-height-decr': .25, 'nose/nose-scale-horiz-decr': .2, 'mouth/mouth-angles-up': .15}
CALM = {'mouth-corner-puller': .16, 'eyebrows-left-inner-up': .45, 'eyebrows-right-inner-up': .45}; SM = {**CALM, 'mouth-corner-puller': .42}
WHO = {
 'sara': dict(k=dict(g=.92, years=41, height=.60, weight=.52, detail=MEN, expr=SM, **A), skin='middleage_asian_male', hair='culturalibre_hair_02', brow='eyebrow010', clothes=['toigo_male_suit_3', 'shoes03'], fix='suit', col=['#d9a67c', '#17120f', '#2a2f3d', '#2a2f3d']),
 'waka': dict(k=dict(g=.9, years=27, height=.58, weight=.42, detail=MEN, **A), skin='young_asian_male', hair='short01', brow='eyebrow010', clothes=['male_elegantsuit01', 'shoes03'], fix='suit', col=['#e0b08a', '#17120f', '#3c3d44', '#3c3d44']),
 'jore': dict(k=dict(g=.95, years=66, height=.50, weight=.62, detail={**MEN, 'eyes/l-eye-bag-incr': .4, 'eyes/r-eye-bag-incr': .4}, expr=SM, **A), skin='old_asian_male', hair='short04', brow='eyebrow009', clothes=['male_casualsuit05', 'shoes03'], fix='jacket', props=['glasses'], col=['#cf9c74', '#8f8c88', '#2a2f3a', '#1b1c20']),
 'suka': dict(k=dict(g=.88, years=23, height=.60, weight=.40, detail={**MEN, 'chin/chin-width-decr': .3}, **A), skin='young_asian_male', hair='short02', brow='eyebrow010', clothes=['male_casualsuit05', 'shoes05'], fix='suka', col=['#e6b892', '#120e0c', '#1b1b22', '#24262c']),
 'shok': dict(k=dict(g=.95, years=38, height=.56, weight=.55, muscle=.66, detail=MEN, **A), skin='middleage_asian_male', hair='short04', brow='eyebrow009', clothes=['male_casualsuit01', 'shoes04'], fix='work', props=['cap', 'towel', 'belt'], col=['#c08a60', '#17120f', '#1e2534', '#1c212c']),
 'shir': dict(k=dict(g=.85, years=33, height=.55, weight=.48, detail=MEN, expr=SM, **A), skin='young_asian_male', hair='short04', brow='eyebrow010', clothes=['male_casualsuit03', 'shoes01'], fix='shirt', col=['#dcab82', '#1a1411', '#6f7f93', '#2a3040']),
 'tabi': dict(k=dict(g=.8, years=29, height=.57, weight=.46, detail=MEN, expr=SM, **A), skin='young_asian_male', hair='short04', brow='eyebrow010', clothes=['male_casualsuit04', 'shoes05'], fix='tee', props=['cap', 'pack'], col=['#e0b08a', '#2b1d16', '#7a6a55', '#2f3f5c']),
 'ekak': dict(k=dict(g=.08, years=29, height=.56, weight=.42, detail=FEM, **A), skin='young_asian_female', hair='culturalibre_hair_01', brow='eyebrow011', clothes=['dress_maxi01', 'shoes03'], fix='apron', col=['#e9bd9a', '#2a1a14', '#e6ddcc', '#17171b']),
 'onga': dict(k=dict(g=.05, years=24, height=.60, weight=.42, detail=FEM, **A), skin='young_asian_female', hair='toigo_blunt_bob_with_bangs', brow='eyebrow011', clothes=['female_casualsuit01', 'shoes05'], fix='tee', props=['case', 'phones'], col=['#e9bd9a', '#4a2d20', '#17171a', '#7f9ab8']),
 'tech': dict(k=dict(g=.05, years=34, height=.56, weight=.46, detail=FEM, expr=SM, **A), skin='young_asian_female', hair='toigo_curled_under_bob', brow='eyebrow011', clothes=['female_elegantsuit01', 'shoes03'], fix='blouse', props=['glasses', 'bag'], col=['#e4b490', '#2b1d16', '#c8b897', '#3a4152']),
 'ofis': dict(k=dict(g=.05, years=31, height=.58, weight=.44, detail=FEM, **A), skin='young_asian_female', hair='rehmanpolanski_hair_bun_brown', brow='eyebrow011', clothes=['toigo_female_suit_2', 'shoes03'], fix='suit', props=['bag'], col=['#e4b490', '#1a1411', '#2b2f3a', '#2b2f3a']),
 'yoru': dict(k=dict(g=.04, years=28, height=.62, weight=.40, detail=FEM, expr=SM, **A), skin='young_asian_female', hair='long01', brow='eyebrow011', clothes=['toigo_halter_dress_midi', 'shoes03'], fix='one', col=['#e9bd9a', '#2b1a14', '#16161a', '#16161a']),
 'coat': dict(k=dict(g=.06, years=30, height=.57, weight=.44, detail=FEM, **A), skin='young_asian_female', hair='ponytail01', brow='eyebrow011', clothes=['dress_knee01', 'shoes03'], fix='dress', props=['bag'], col=['#e6b892', '#241812', '#8a7a62', '#8a7a62'])}
for n, c, f in (('jib0', 'male_casualsuit03', 'shirt'), ('jib1', 'male_casualsuit05', 'jacket'), ('jib2', 'toigo_male_suit_3', 'suit')): # 自分で選ぶ姿：体は同じ、髪と帽子は別
    WHO[n] = dict(k=dict(g=.42, years=26, height=.56, weight=.42, detail=FEM, expr=SM, **A), skin='young_asian_female', hair=None, brow='eyebrow010', clothes=[c, 'shoes05'], fix=f, col=['#e6b892', '#1a1614', '#efeae0', '#22252e'])
for n, h in (('kam0', 'short04'), ('kam1', 'long01'), ('kam2', 'rehmanpolanski_hair_bun_brown')): WHO[n] = dict(WHO['jib0'], hair=h, only='hair')
for n, h in (('bou1', 'knit'), ('bou2', 'cap2'), ('meg', 'glasses'), ('mimi', 'over')): WHO[n] = dict(WHO['jib0'], hair=None, props=[h], only='props')
WHO['gal'] = dict(k=dict(g=.05, years=22, height=.55, weight=.42, detail=FEM, expr=SM, **A), skin='young_asian_female', hair='ponytail01', brow='eyebrow011', clothes=['female_casualsuit01', 'shoes05'], fix='tee', props=['bag'], col=['#e9bd9a', '#6b4326', '#c96f8f', '#7f9ab8'])
# ルミエの庭の店の人：床まであるドレス。肩や胸もとは、出しすぎない形をえらぶ
WHO['mai'] = dict(k=dict(g=.05, years=29, height=.60, weight=.41, detail=FEM, expr=SM, **A), skin='young_asian_female', hair='rehmanpolanski_hair_bun_brown', brow='eyebrow011', clothes=['dress_maxi01', 'shoes03'], fix='one', col=['#e9bd9a', '#2b1a14', '#123c30', '#123c30'])
WHO['yun'] = dict(k=dict(g=.05, years=31, height=.62, weight=.41, detail=FEM, expr=SM, **A), skin='young_asian_female', hair='long01', brow='eyebrow011', clothes=['toigo_halter_dress_with_fluted_skirt', 'shoes03'], fix='one', col=['#e9bd9a', '#2b1a14', '#4a1a2c', '#4a1a2c'])
WHO['oba'] = dict(k=dict(g=.08, years=64, height=.48, weight=.60, detail=FEM, expr=SM, **A), skin='old_asian_female', hair='toigo_curled_under_bob', brow='eyebrow011', clothes=['female_elegantsuit01', 'shoes03'], fix='blouse', props=['bag'], col=['#e2b48e', '#77706a', '#8a5a6a', '#2a2c36'])
SZ = dict(head=384, hand=96, limb=96, clothes=352, shoes=112, hair=256, eyes=80, brow=72)
def tri_uv(uv, F, n): return [[(float(u) * n, float(v) * n) for u, v in uv[f]] for f in F]
def raster(uv, F, n=512, grow=5):
    m = Image.new('L', (n, n)); d = ImageDraw.Draw(m)
    for t in tri_uv(uv % 1.0001, F, n): d.polygon(t, 255)
    return m.filter(ImageFilter.MaxFilter(grow))
def loadtex(p, n=None): im = Image.open(f'{SRC}/{p}').convert('RGBA'); return im if n is None else im.resize((n, n), Image.LANCZOS)
CELL = {} # 模様の部屋：鍵 → 画像
TINT = 'tint'
def swatch(h):
    if h == TINT: CELL.setdefault(TINT, Image.new('RGBA', (8, 8), (137, 137, 137, 255))); return TINT
    k = 'sw' + h; CELL.setdefault(k, Image.new('RGBA', (8, 8), tuple(int(v * 255 + .5) for v in hexc(h)) + (255,))); return k
def relief(im, nfile): # でこぼこの絵から、しわの陰を少しだけ足す
    if not nfile or not os.path.exists(f'{SRC}/{nfile}'): return im
    n = np.asarray(Image.open(f'{SRC}/{nfile}').convert('RGB').resize(im.size), 'f4') / 127.5 - 1; s = np.clip((n @ np.array([.25, .55, .8])) / .8, .35, 1.5)[..., None]; a = np.asarray(im, 'f4').copy(); a[..., :3] = np.clip(a[..., :3] * (.25 + .75 * s), 0, 255); return Image.fromarray(a.astype('u1'))
def neutral(im, mask, soft=.16): # 布の色を抜いて、あとから好きな色をのせられるようにする（濃淡は残す）。元の色から遠い所（ボタン・えり）は残す
    a = np.asarray(im, 'f4') / 255; L = lin(a[..., :3]); m = np.asarray(mask.resize(im.size), 'f4') / 255 > .5
    if not m.any(): return a, np.zeros(m.shape)
    med = np.median(L[m], 0); s = srgb(L); dist = np.linalg.norm(s - srgb(med), axis=2); t = np.clip(1.6 - dist / soft, 0, 1) * m; Y = L @ np.array([.3, .59, .11]); k = np.clip(Y / max(np.median(Y[m]), 1e-3), .12, 3.6) ** .8; return L, t, k
def dye(im, zones, always=False):
    a = np.asarray(im, 'f4') / 255; o = lin(a[..., :3]); al = np.full(o.shape[:2], .5)
    for z in zones:
        L, t, k = neutral(im, z)
        if always: t = (np.asarray(z.resize(im.size), 'f4') / 255 > .5) * 1.
        o = o * (1 - t[..., None]) + (k * .25)[..., None] * t[..., None]; al = np.maximum(al, .5 + .5 * t)
    return Image.fromarray((np.dstack([srgb(np.clip(o, 0, 1)), al]) * 255 + .5).astype('u1'), 'RGBA')
def shishu(im, seed=3): # 刺繍：鯉と波と花（自作）。黒い繻子の上に、銀・朱・金の糸
    import random; R = random.Random(seed); W = im.size[0]; d = ImageDraw.Draw(im); SV, RD, GD = (214, 214, 222, 128), (196, 44, 40, 128), (205, 160, 74, 128)
    def flower(x, y, r, c):
        for i in range(5): a = i * 1.257 + .3; X, Y = x + math.cos(a) * r * .62, y + math.sin(a) * r * .62; d.ellipse([X - r * .5, Y - r * .5, X + r * .5, Y + r * .5], c)
        d.ellipse([x - r * .25, y - r * .25, x + r * .25, y + r * .25], GD)
    def wave(x, y, r):
        for i in range(3): q = r * (1 - i * .27); d.arc([x - q, y - q, x + q, y + q], 180, 360, SV, 2)
    def koi(x, y, r, a):
        P = []
        for i in range(24): t = i / 23; s = math.sin(t * 5) * r * .28; P.append((x + (t - .5) * r * 2 * math.cos(a) - s * math.sin(a), y + (t - .5) * r * 2 * math.sin(a) + s * math.cos(a), r * .30 * math.sin(math.pi * (t * .86 + .1)) ** .8))
        for i, (X, Y, q) in enumerate(P): d.ellipse([X - q, Y - q, X + q, Y + q], RD if i % 7 < 3 else SV)
        for i in range(2, 22, 2): X, Y, q = P[i]; d.arc([X - q * .7, Y - q * .7, X + q * .7, Y + q * .7], 20, 160, GD, 1)
        X, Y, _ = P[-1]; d.polygon([(X, Y), (X + r * .45 * math.cos(a - .6), Y + r * .45 * math.sin(a - .6)), (X + r * .3 * math.cos(a), Y + r * .3 * math.sin(a)), (X + r * .45 * math.cos(a + .6), Y + r * .45 * math.sin(a + .6))], RD)
    return d, flower, wave, koi, W
def sub(P, uv, J, w, F, part, key, target): return dict(P=P, uv=uv, J=J, W=w, F=F, part=part, key=key, target=target)
def topw(j, w, mp): # 4本までの骨の重みを、少ない骨にまとめる
    D = np.zeros((len(j), len(NM)), 'f4'); np.add.at(D, (np.arange(len(j))[:, None], mp[j.astype(int)]), w); return D / np.maximum(D.sum(1, keepdims=True), 1e-6)
def crop(uv, F, im, n, pad=.012, fill=None):
    u = uv[np.unique(F)]; a, b = np.maximum(u.min(0) - pad, 0), np.minimum(u.max(0) + pad, 1); s = np.array(im.size); im = im.crop((*np.round(a * s).astype(int), *np.round(b * s).astype(int))); r = (b - a) * s; k = n / max(r); return im.resize((max(8, int(r[0] * k)), max(8, int(r[1] * k))), Image.LANCZOS), (uv - a) / (b - a)
def spread(im, mask): # 使っていない所を、となりの色で埋める（遠くで縁がにじまないように）
    a = im.convert('RGBA'); m = mask.resize(a.size); bg = a.copy(); bg.putalpha(m); o = a
    for r in (2, 4, 8, 16, 40):
        q = Image.merge('RGBA', [Image.composite(c, Image.new('L', a.size), m) for c in a.split()]).filter(ImageFilter.GaussianBlur(r)); w = np.asarray(m.filter(ImageFilter.GaussianBlur(r)), 'f4')[..., None] / 255; f = Image.fromarray(np.clip(np.asarray(q, 'f4') / np.maximum(w, 1e-3), 0, 255).astype('u1'), 'RGBA'); mm = Image.fromarray(((w[..., 0] > .02) * 255).astype('u1')); mm = Image.composite(Image.new('L', a.size, 0), mm, m); o = Image.composite(f, o, mm)
    return o
LOGO = {'female_casualsuit01': (819, 232), 'male_casualsuit04': (571, 169)}
def posmap(uv, V3, n=1024): # 布の絵の1点1点が、体のどこに当たるか
    M = np.full((n, n, 3), np.nan, 'f4'); U = uv * n
    for t, v in zip(U, V3):
        a, b = np.maximum(np.floor(t.min(0)).astype(int) - 1, 0), np.minimum(np.ceil(t.max(0)).astype(int) + 2, n); X, Y = np.meshgrid(np.arange(a[0], b[0]) + .5, np.arange(a[1], b[1]) + .5); d = (t[1, 1] - t[2, 1]) * (t[0, 0] - t[2, 0]) + (t[2, 0] - t[1, 0]) * (t[0, 1] - t[2, 1])
        if abs(d) < 1e-9: continue
        p = ((t[1, 1] - t[2, 1]) * (X - t[2, 0]) + (t[2, 0] - t[1, 0]) * (Y - t[2, 1])) / d; q = ((t[2, 1] - t[0, 1]) * (X - t[2, 0]) + (t[0, 0] - t[2, 0]) * (Y - t[2, 1])) / d; m = (p > -.05) & (q > -.05) & (p + q < 1.05); M[a[1]:b[1], a[0]:b[0]][m] = (p[..., None] * v[0] + q[..., None] * v[1] + (1 - p - q)[..., None] * v[2])[m]
    return M
def pieces(F, up, y, J, whole): # つながった布ごとに、上の服か下の服かを決める
    if whole: return up
    p = np.arange(F.max() + 1)
    def f(i):
        while p[i] != i: p[i] = p[p[i]]; i = p[i]
        return i
    for a, b, c in F: x, z, w = f(a), f(b), f(c); p[z] = x; p[w] = x
    r = np.array([f(i) for i in F[:, 0]]); o = up.copy()
    for k in np.unique(r): m = r == k; o[m] = y[m].mean() > J[b_('Hips')][1] - .01 or up[m].mean() > .62
    return o
def person(name, c):
    P = pk.shape(**{'expr': CALM, **c['k']}); B = pk.bones(P); M, J0, names = relax(pk, B); mp = merged(names); J = np.zeros((len(NM), 3)); parts = []
    for i in reversed(range(len(names))): J[mp[i]] = J0[i]
    J[b_('Chest')] = J0[names.index('Spine1')]; b = pk.body; mh = b['_MH'][:, 0].astype(int); Q = lbs(P[mh], b['JOINTS_0'], b['WEIGHTS_0'], M); D = topw(b['JOINTS_0'], b['WEIGHTS_0'], mp); hid = np.zeros(pk.N, bool); cl = c['clothes']
    if not c.get('only'):
        for k in cl:
            for x in pk.prox['clothes-' + k].get('deleteVerts') or []: hid[x[0]:x[1] + 1] = True
        F = b['I']; F = F[~hid[mh[F]].any(1)]; Hd = (D[:, b_('Head')] + D[:, b_('Neck')])[F].mean(1) > .5; Hn = (D[:, b_('LHand')] + D[:, b_('RHand')])[F].mean(1) > .5
        sk = loadtex(f"skins/{c['skin']}_2k.webp"); uv = b['TEXCOORD_0']; face = Image.new('L', (8, 8), 255); a = np.asarray(sk, 'f4')[..., :3] / 255; hf = uv[np.unique(F[Hd])]; H = lin(a); s = np.array(sk.size); lo, hi = (np.quantile(hf, .3, 0) * s).astype(int), (np.quantile(hf, .7, 0) * s).astype(int); med = np.median(H[lo[1]:hi[1], lo[0]:hi[0]].reshape(-1, 3), 0); sk = Image.fromarray((np.dstack([srgb(np.clip(H / med * .30, 0, 1)), np.ones(H.shape[:2])]) * 255 + .5).astype('u1'), 'RGBA') # 肌は、平均の色を抜いた濃淡だけにする
        for sel, kd, tg in ((Hd, 'head', 1900), (Hn, 'hand', 420), (((D[:, b_('Head')] + D[:, b_('Neck')])[F].mean(1) < .93) & ~Hn, 'limb', 420)):
            f = F[sel]
            if not len(f): continue
            key = f"{kd}:{c['skin']}"; im, u2 = crop(uv, f, sk, SZ[kd] if key not in CELL else 8)
            if kd != 'head': key += ':' + c['clothes'][0]; im, u2 = crop(uv, f, sk, SZ[kd])
            CELL.setdefault(key, im); q2 = Q
            if kd == 'limb': nk = J[b_('Neck')]; hw = np.clip((D[:, b_('Head')] + D[:, b_('Neck')] - .5) * 2.5, 0, 1)[:, None]; q2 = Q + hw * (np.array([nk[0], 0, nk[2]]) - Q * [1, 0, 1]) * .05 # 顔とのつなぎ目は、少し内側へ
            parts.append(sub(q2, u2, None, D, f, SKIN, key, tg))
    def prox(k, tg, part, key, im=None, uvf=None):
        g = pk.get(k); q = lbs(pk.fit(k, P), g['_JOINTS'], g['_WEIGHTS'], M); d = topw(g['_JOINTS'], g['_WEIGHTS'], mp); parts.append(sub(q, g['TEXCOORD_0'] if uvf is None else uvf(g['TEXCOORD_0'], q), None, d, g['I'], part, key, tg)); return parts[-1]
    if not c.get('only'):
        e = prox('eyes-high-poly', 150, RAW, 'eyes'); f = e['F']; f = e['F'] = f[~((e['uv'][f].mean(1) > .84).all(1))]; im = loadtex('eyes/brown.webp'); im.putalpha(255); d = ImageDraw.Draw(im); q = im.size[0]; [d.ellipse([(x - .017) * q, (y - .045) * q, (x + .013) * q, (y - .015) * q], (255, 255, 255, 255)) for x, y in ((.707, .365), (.288, .709))]; im, u = crop(e['uv'], f, im, SZ['eyes']); CELL.setdefault('eyes', im); e['uv'] = u
        k = 'eyebrows-' + c['brow']; e = prox(k, 60, HAIR, k); im = loadtex(pk.prox[k]['texture']); a = np.asarray(im).copy(); a[..., :3] = 120; a[..., 3] = np.clip(a[..., 3] * 1.7, 0, 255); CELL.setdefault(k, Image.fromarray(a).resize((SZ['brow'],) * 2, Image.LANCZOS))
    if c['hair']:
        k = 'hair-' + c['hair']; g = pk.get(k); im = loadtex(pk.prox[k]['texture'], 512); a = np.asarray(im, 'f4') / 255; al = a[..., 3]; Y = lin(a[..., :3]) @ np.array([.3, .59, .11]); m = al > .6; Y = np.clip(Y / max(np.median(Y[m]), 1e-3), .15, 3.4) ** .75 * .25; o = np.dstack([srgb(np.repeat(Y[..., None], 3, 2)), np.clip((al - .12) * 1.5, 0, 1)]); e = prox(k, min(1500, len(g['I'])), HAIR, k); im = Image.fromarray((o * 255 + .5).astype('u1'), 'RGBA'); im, e['uv'] = crop(e['uv'], e['F'], im, SZ['hair']); CELL.setdefault(k, im)
    hat = [q for q in c.get('props', []) if q in ('cap', 'cap2', 'knit')]
    if c.get('only'):
        for q in c.get('props', []) if c['only'] == 'props' else []: parts += prop(q, J, Q, P)
        return parts, J, P, M
    waist = J[b_('Hips')][1] + .10
    for k0 in cl:
        k = 'clothes-' + k0; meta = pk.prox[k]; g = pk.get(k); sh = k0.startswith('shoes'); e = prox(k, 420 if sh else 2300, TOP, k + ':' + c['fix']); F = e['F']; cy = e['P'][F].mean(1); up = cy[:, 1] > waist; D = e['W']; arm = D[F][:, :, [b_(q) for q in ('LShoulder', 'LArm', 'LFore', 'LHand', 'RShoulder', 'RArm', 'RFore', 'RHand')]].sum(2).mean(1) > .5; up |= arm; up = pieces(F, up, cy[:, 1], J, meta.get('tileable'))
        if sh:
            im = relief(loadtex(meta['texture'], 512), meta.get('normalTexture')); im.putalpha(255); a = np.asarray(im, 'f4').copy()
            if k0 == 'shoes05': a[..., :3] = np.clip(a[..., :3] * 1.05 + 14, 0, 255)
            if k0 == 'shoes04': a[..., :3] *= .8
            im, e['uv'] = crop(e['uv'], F, Image.fromarray(a.astype('u1')), SZ['shoes']); e['part'] = RAW; e['key'] = k; CELL.setdefault(k, im); continue
        if meta.get('tileable'): # 布だけの服：無地に陰だけ。色は場所で分ける
            n = 64; CELL.setdefault('nuno', dye(Image.fromarray(np.uint8(np.clip(150 + np.random.default_rng(1).normal(0, 2.5, (n, n, 1)).repeat(4, 2), 0, 255))), [Image.new('L', (n, n), 255)], True)); e['key'] = 'nuno'
            nn = np.cross(e['P'][F[:, 1]] - e['P'][F[:, 0]], e['P'][F[:, 2]] - e['P'][F[:, 0]]); out_ = (nn[:, [0, 2]] * (e['P'][F].mean(1)[:, [0, 2]] - [0, J[b_('Chest')][2]])).sum(1); sg = 1 if (out_ > 0).sum() >= (out_ < 0).sum() else -1; keep = arm | (out_ * sg > -1e-7) | (abs(nn[:, 1]) > .8 * np.linalg.norm(nn, axis=1)); F, up, cy, arm = F[keep], up[keep], cy[keep], arm[keep] # 裏地は、見えないので外す
            e['uv'] = np.stack([(g['TEXCOORD_0'][:, 0] * .5) % .8 + .1, (g['TEXCOORD_0'][:, 1] * .5) % .8 + .1], 1); parts.pop()
            groups = [(up, TOP, 'nuno'), (~up, LOW, 'nuno')]
            if c['fix'] == 'apron':
                fr = ~arm & (cy[:, 2] > J[b_('Chest')][2] + .005) & (cy[:, 1] > .03) & (abs(cy[:, 0]) < .33); n = 512; y1 = J[b_('Neck')][1] + .06; X = lambda x: (x + .36) / .72 * n; Yp = lambda y: (y1 - y) / y1 * n; pic = Image.new('RGBA', (n, n), (22, 22, 26, 255)); d = ImageDraw.Draw(pic); w = J[b_('Hips')][1] + .13; ch = J[b_('Chest')][1]; d.rectangle([0, 0, n, Yp(w)], fill=(226, 217, 201, 255)); G1, G2 = (49, 62, 47, 255), (36, 47, 36, 255)
                d.polygon([(X(-.095), Yp(ch + .08)), (X(.095), Yp(ch + .08)), (X(.17), Yp(w)), (X(.215), Yp(.50)), (X(-.215), Yp(.50)), (X(-.17), Yp(w))], fill=G1); [d.line([(X(q * .085), Yp(ch + .08)), (X(q * .070), 0)], fill=G1, width=14) for q in (-1, 1)]; d.line([(X(-.2), Yp(w)), (X(.2), Yp(w))], fill=G2, width=12); d.rectangle([X(-.10), Yp(.80), X(.10), Yp(.64)], outline=G2, width=4); d.line([(X(0), Yp(.80)), (X(0), Yp(.64))], fill=G2, width=3)
                for x, y, r, col in ((-.05, .70, 7, (196, 60, 40)), (.06, .60, 9, (60, 110, 160)), (.10, .74, 5, (214, 160, 60)), (-.12, .56, 6, (220, 214, 200)), (.02, .53, 5, (196, 60, 40))): d.ellipse([X(x) - r, Yp(y) - r, X(x) + r, Yp(y) + r], fill=col + (255,)) # 絵の具のしみ
                for i in range(-6, 7): d.line([(X(i * .055), Yp(.48)), (X(i * .060), n)], fill=(34, 34, 40, 255), width=5)
                CELL['maekake'] = pic.resize((224, 224), Image.LANCZOS); fu = np.stack([(e['P'][:, 0] + .36) / .72, (y1 - e['P'][:, 1]) / y1], 1).clip(.002, .998); fr &= ~(up & (abs(cy[:, 0]) > .17)); groups = [(up & ~fr, TOP, 'nuno'), (~up & ~fr, LOW, 'nuno'), (fr, RAW, 'maekake')]
            for s, pt, ky in groups:
                if s.any(): u = e['uv'] if ky == 'nuno' else fu; parts.append(sub(e['P'], u, None, D, F[s], pt, ky, int(2300 * s.mean()) + 60))
            continue
        im = loadtex(meta['texture']); al = np.asarray(im)[..., 3].min(); im.putalpha(255); im = relief(im.resize((1024, 1024), Image.LANCZOS), meta.get('normalTexture')); uv = e['uv']; zu, zl = raster(uv, F[up], 1024), raster(uv, F[~up], 1024); fx = c['fix']
        if fx == 'tee': q = im.crop((190, 160, 300, 270) if k0 != 'male_casualsuit04' else (500, 275, 640, 375)).resize((200, 200), Image.LANCZOS); x, y = LOGO.get(k0, (819, 232)); im.paste(q, (x - 100, y - 100)) # 元の印を消す
        if fx in ('jacket', 'suka'): # 中のシャツは白、上着とズボンは染める
            a = np.asarray(im, 'f4') / 255; r = (a[..., 0] - a[..., 1]) > .06; r = Image.fromarray(np.uint8(r * 255)).filter(ImageFilter.MaxFilter(13)); inn = np.asarray(r) > 0; inn &= np.asarray(zu) > 0; Lm = a[..., :3].mean(2, keepdims=True); a2 = np.asarray(im, 'f4').copy(); a2[inn, :3] = (214 + (Lm[inn] - .3) * 26); im = Image.fromarray(np.clip(a2, 0, 255).astype('u1')); jk = Image.fromarray(np.uint8((np.asarray(zu) > 0) & ~inn) * 255); t = dye(im, [zl], True); t2 = dye(im, [jk], True); im = Image.composite(t2, t, jk); a = np.asarray(im).copy(); a[inn, 3] = 128; im = Image.fromarray(a)
            if fx == 'suka': # 袖口・えり・すその赤い編み地と、胸・背中・袖の刺繍。場所は、着た形の上で決める
                V3 = e['P'][F]; c3 = V3.mean(1); nn = np.cross(V3[:, 1] - V3[:, 0], V3[:, 2] - V3[:, 0]); nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9); jm = np.asarray(jk) > 0; u3 = (uv[F].mean(1) * 1024).astype(int).clip(0, 1023); isj = up & jm[u3[:, 1], u3[:, 0]]; hy = c3[isj & ~arm][:, 1].min(); wy = c3[isj & arm][:, 1].min(); NK = J[b_('Neck')][1]
                PM_ = posmap(uv[F], V3); am = np.asarray(raster(uv, F[arm], 1024, 3)) > 0; py = np.nan_to_num(PM_[..., 1], nan=9.)
                def band(m, col): im.paste(Image.new('RGBA', im.size, col), (0, 0), Image.fromarray(np.uint8(m & jm) * 255))
                for lo, hi, col in ((0, .055, (150, 26, 30, 128)), (.020, .029, (226, 222, 214, 128))): band(~am & (py > hy + lo - .02 * (lo == 0)) & (py < hy + hi), col); band(am & (py > wy + lo - .02 * (lo == 0)) & (py < wy + hi), col)
                d, flower, wave, koi, W = shishu(im); RD_, SV_ = (196, 44, 40, 128), (214, 214, 222, 128)
                def at(p, n): p = np.array(p); q = np.argmin(np.linalg.norm(c3 - p, axis=1) + 2 * (~isj) + .6 * (nn @ np.array(n) < .3)); return uv[F[q]].mean(0) * 1024
                cx = J[b_('Chest')]; ar = J[b_('LArm')]; Z = c3[isj][:, 2]; fz, bz = Z.max(), Z.min()
                for sx in (1, -1):
                    x, y = at((sx * .12, cx[1] + .19, fz), (0, 0, 1)); flower(x, y, 18, SV_ if sx > 0 else RD_)
                    x, y = at((sx * (ar[0] + .06), ar[1] - .12, ar[2] + .05), (sx, 0, .4)); flower(x, y, 26, RD_); x, y = at((sx * (ar[0] + .07), ar[1] - .20, ar[2] + .04), (sx, 0, .4)); flower(x, y, 18, SV_)
                x, y = at((0, cx[1] + .10, bz), (0, 0, -1)); koi(x, y, 105, 1.0); flower(x - 70, y + 60, 26, RD_); flower(x + 72, y + 40, 22, SV_); [wave(x - 80 + i * 40, y + 118, 22) for i in range(5)]
        elif fx == 'blouse': a = np.asarray(im, 'f4').copy(); z = np.asarray(zu) > 0; a[z, :3] = 150 + (a[z, :3].mean(1, keepdims=True) - 60) * .12; im = dye(Image.fromarray(np.clip(a, 0, 255).astype('u1')), [zu, zl], True)
        elif fx == 'shirt': a = np.asarray(im, 'f4').copy(); z = np.asarray(zu) > 0; a[z, :3] = 140 + (a[z, :3].mean(1, keepdims=True) - 70) * .35; im = dye(Image.fromarray(np.clip(a, 0, 255).astype('u1')), [zu, zl], True)
        elif fx == 'one': a = np.asarray(im, 'f4').copy(); a[..., :3] = 110 + (a[..., :3].mean(2, keepdims=True) - a[..., :3].mean()) * .10; up[:] = True; im = dye(Image.fromarray(np.clip(a, 0, 255).astype('u1')), [Image.new('L', (1024, 1024), 255)], True)
        elif fx == 'suit': im = dye(im, [Image.fromarray(np.maximum(np.asarray(zu), np.asarray(zl)))])
        else: im = dye(im, [zu, zl], True)
        im = spread(im, raster(uv, F, 1024, 3)); a = np.asarray(im).copy(); a[..., 3] = np.maximum(a[..., 3], 128); im, u = crop(uv, F, Image.fromarray(a), SZ['clothes']); CELL.setdefault(e['key'], im); parts.pop(); n = 2300
        for s, pt in ((up, TOP), (~up, LOW)):
            if s.any(): parts.append(sub(e['P'], u, None, D, F[s], pt, e['key'], int(n * s.mean()) + 40))
    for q in c.get('props', []): parts += prop(q, J, Q, P)
    return parts, J, P, M
# ---- 小物（ここで作る形）
def solid(fn): bm = bmesh.new(); fn(bm); bmesh.ops.triangulate(bm, faces=bm.faces); bm.normal_update(); bm.verts.ensure_lookup_table(); P = np.array([v.co[:] for v in bm.verts]); F = np.array([[v.index for v in f.verts] for f in bm.faces]); bm.free(); return P, F
def bx(w, h, d, bev=.01): 
    def f(bm): bmesh.ops.create_cube(bm, size=1); [setattr(v, 'co', (v.co.x * w, v.co.y * h, v.co.z * d)) for v in bm.verts]; bev and bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bev, segments=2, affect='EDGES', profile=.6)
    return solid(f)
def lathe(prof, n=20, sx=1, sz=1, a0=0, a1=math.tau): R = [(r * math.cos(a0 + (a1 - a0) * i / n) * sx, y, r * math.sin(a0 + (a1 - a0) * i / n) * sz) for r, y in prof for i in range(n + 1)]; m = n + 1; return np.array(R), np.array([t for k in range(len(prof) - 1) for i in range(n) for t in ((k * m + i, k * m + i + 1, k * m + m + i + 1), (k * m + i, k * m + m + i + 1, k * m + m + i))])
def torus(R, r, n=22, m=7, sx=1, sy=1, a0=0, a1=math.tau): V = np.array([((R + r * math.cos(v)) * math.cos(u) * sx, (R + r * math.cos(v)) * math.sin(u) * sy, r * math.sin(v)) for u in np.linspace(a0, a1, n) for v in np.linspace(0, math.tau, m, endpoint=False)]); return V, np.array([t for i in range(n - 1) for j in range(m) for t in ((i * m + j, (i + 1) * m + j, (i + 1) * m + (j + 1) % m), (i * m + j, (i + 1) * m + (j + 1) % m, i * m + (j + 1) % m))])
def tube(pts, r, m=6): return torus_path(np.array(pts, float), r, m)
def torus_path(C, r, m):
    T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); V = []
    for c, t in zip(C, T): a = np.cross(t, (0, 1, 0) if abs(t[1]) < .9 else (1, 0, 0)); a /= np.linalg.norm(a); b = np.cross(t, a); V += [c + r * (math.cos(v) * a + math.sin(v) * b) for v in np.linspace(0, math.tau, m, endpoint=False)]
    return np.array(V), np.array([q for i in range(len(C) - 1) for j in range(m) for q in ((i * m + j, (i + 1) * m + j, (i + 1) * m + (j + 1) % m), (i * m + j, (i + 1) * m + (j + 1) % m, i * m + (j + 1) % m))])
HATY = []; OFF = .016
def prop(q, J, Q, P):
    def strap(x0, r, col): # 肩ひも：体の表面を測って、少し外側を通す
        c = J[b_('Chest')]; o = []; tor = Q[(abs(Q[:, 0]) < .19) & (Q[:, 1] < J[b_('Neck')][1] + .01)]
        for s in (-1, 1):
            pt = []
            for y, dx in ((-.10, .03), (0, .012), (.08, .004), (.15, 0), (.20, 0)): m = tor[(abs(tor[:, 1] - c[1] - y) < .03) & (abs(tor[:, 0] - s * (x0 + dx)) < .035)]; pt.append((s * (x0 + dx), c[1] + y, (m[:, 2].max() if len(m) else .1) + OFF + .012))
            m = tor[(abs(tor[:, 0] - s * x0) < .03)]; ty = m[:, 1].max(); pt.append((s * x0, ty + .022 + OFF * .5, c[2] + .02)); bk = [(s * x0, ty - .02, m[:, 2].min() - .02 - OFF)]; o.append((tube([(s * (x0 + .05), c[1] - .12, c[2] - .02)] + pt + bk, r), col))
        return o
    o = []; Wt = lambda n, b: np.eye(len(NM), dtype='f4')[[b_(b)] * n]
    def add(g, at, col, bone, R=None, tg=9999, W=None): V, F = g; V = (V if R is None else V @ np.asarray(R).T) + np.array(at); o.append(sub(V, np.full((len(V), 2), .5), None, Wt(len(V), bone) if W is None else W, F, HAT if col == TINT else RAW, swatch(col), tg))
    hd = Q[(Q[:, 1] > J[b_('Head')][1] + .03)]; top = hd[:, 1].max(); cen = np.array([0, top, hd[:, 2].mean()]); bw = hd[:, 0].max(); fz, bz = hd[:, 2].max(), hd[:, 2].min(); eye = np.array([0, P[[5399, 11998], 1].mean(), 0]); 
    ey = top - .118; skull = hd[hd[:, 1] > top - .07]; sr = abs(skull[:, 0]).max(); sz = (skull[:, 2].max() - skull[:, 2].min()) / 2; scz = (skull[:, 2].max() + skull[:, 2].min()) / 2
    if q in ('cap', 'cap2', 'knit'): HATY[:] = [top - .068]
    if q == 'glasses':
        z = hd[abs(hd[:, 1] - ey) < .012][:, 2].max() - .004
        for x in (-.034, .034): add(torus(.0215, .0016, 20, 5, 1.12, .88), (x, ey - .004, z), '#15120f', 'Head')
        add(tube([(-.011, ey, z), (0, ey + .003, z + .002), (.011, ey, z)], .0014), (0, 0, 0), '#15120f', 'Head')
        for s in (-1, 1): add(tube([(s * .058, ey, z - .002), (s * .070, ey + .001, z - .03), (s * (bw - .008), ey + .001, z - .10)], .0014), (0, 0, 0), '#15120f', 'Head')
    if q == 'knit': V, F = lathe([(1.03, -.062), (1.10, -.060), (1.11, -.030), (1.05, -.026), (1.06, .0), (.93, .034), (.62, .058), (.25, .068), (0, .070)], 26, sr + .012, sz + .014); add((V, F), (0, top - .022, scz - .002), TINT, 'Head')
    if q == 'over': add(torus(.103, .0075, 22, 7, sr / .103 * 1.06, 1.12, .0, math.pi), (0, ey - .004, scz + .012), '#d8d5cc', 'Head'); [add(lathe([(0, -.018), (.036, -.018), (.040, 0), (.034, .018), (0, .018)], 16), (s * (bw + .006), ey - .012, scz + .012), '#d8d5cc', 'Head', rot((0, 0, 1), math.pi / 2)) for s in (-1, 1)]
    if q in ('cap', 'cap2'):
        cc = TINT if q == 'cap2' else '#17191e'
        pr = [(1.04, -.052), (1.075, -.02), (1.0, .012), (.72, .040), (.3, .052), (0, .054)]; V, F = lathe([(r, y) for r, y in pr], 24, sr + .012, sz + .014); add((V, F), (0, top - .025, scz - .002), cc, 'Head'); V, F = lathe([(.0, 0), (.6, .003), (1., .0)], 16, .082, .088, .25, math.pi - .25); V[:, 1] -= (V[:, 0] / .08) ** 2 * .012 + np.maximum(V[:, 2], 0) * .10; add((V, F), (0, top - .060, scz + sz - .012), cc, 'Head')
    if q == 'towel': # 首にかけた手ぬぐい。胸の形に沿わせる
        n = J[b_('Neck')]; ch = Q[(abs(Q[:, 1] - n[1] + .12) < .03) & (abs(Q[:, 0]) < .09)]; fz2 = ch[:, 2].max() + .030; ring = [(.075 * math.sin(a), n[1] + .022 - .020 * math.cos(a), n[2] - .010 - .078 * math.cos(a)) for a in np.linspace(-2.2, 2.2, 15)]
        for s in (-1, 1): ring = (ring + [(.070, n[1] - .02, fz2 - .035), (.062, n[1] - .07, fz2 - .006), (.058, n[1] - .20, fz2 + .006)]) if s > 0 else [(-.058, n[1] - .20, fz2 + .006), (-.062, n[1] - .07, fz2 - .006), (-.070, n[1] - .02, fz2 - .035)] + ring
        add(tube(ring, .021, 8), (0, 0, 0), '#a9a69d', 'Chest')
    if q == 'belt':
        h = J[b_('Hips')]; ring = Q[abs(Q[:, 1] - h[1] - .055) < .02]; ring = ring[abs(ring[:, 0]) < .19]; rx = abs(ring[:, 0]).max() + .022; rz = (ring[:, 2].max() - ring[:, 2].min()) / 2 + .024; cz = (ring[:, 2].max() + ring[:, 2].min()) / 2; V, F = lathe([(1, -.02), (1.03, 0), (1, .02)], 28, rx, rz); add((V, F), (0, h[1] + .055, cz), '#3a2516', 'Hips')
        for x, z, a in ((rx, cz, 1.57), (-rx, cz, -1.57), (rx * .75, cz - rz * .7, 2.3)): add(bx(.13, .17, .055, .014), (x * 1.06, h[1] - .045, z), '#4a3220', 'Hips', rot((0, 1, 0), a)); add(bx(.012, .15, .012, .003), (x * 1.08, h[1] + .06, z + .02), '#a33a22', 'Hips')
    if q == 'pack': c = J[b_('Chest')]; z = Q[abs(Q[:, 1] - c[1] - .1) < .05]; z = z[abs(z[:, 0]) < .08][:, 2].min(); add(bx(.29, .42, .15, .045), (0, c[1] + .06, z - .095), '#3b4436', 'Chest'); add(bx(.21, .17, .05, .02), (0, c[1] - .03, z - .185), '#2f372b', 'Chest'); [add(g, (0, 0, 0), h, 'Chest') for g, h in strap(.095, .013, '#2f372b')]
    if q == 'case': # 背中のギターの入れ物
        c = J[b_('Chest')]; z = Q[abs(Q[:, 1] - c[1] - .1) < .05]; z = z[abs(z[:, 0]) < .08][:, 2].min(); prof = [(.0, -.46), (.13, -.45), (.175, -.36), (.175, -.24), (.13, -.12), (.115, -.06), (.135, .03), (.12, .12), (.065, .20), (.05, .50), (.062, .55), (.06, .64), (.0, .66)]; V, F = lathe(prof, 18, 1, .36); V[:, 2] = np.sign(V[:, 2]) * np.minimum(abs(V[:, 2]), .055); add((V, F), (.02, c[1] + .06, z - .075), '#121216', 'Chest', rot((0, 0, 1), -.13)); [add(g, (0, 0, 0), h, 'Chest') for g, h in strap(.09, .011, '#1b1b20')]
    if q == 'phones': # 首にかけた耳あて
        n = J[b_('Neck')]; add(torus(.082, .0085, 24, 7, 1.05, .95, -2.5, 2.5), (0, n[1] + .015, n[2] + .002), '#d8d5cc', 'Chest', rot((1, 0, 0), math.pi / 2 - .28) @ rot((0, 0, 1), math.pi / 2)); [add(lathe([(0, -.016), (.034, -.016), (.036, 0), (.03, .016), (0, .016)], 16), (s * .062, n[1] - .032, n[2] + .078), '#d8d5cc', 'Chest', rot((1, 0, 0), 1.15) @ rot((0, 0, 1), s * .3)) for s in (-1, 1)]
    if q == 'bag': h = J[b_('Hips')]; s = -1; add(bx(.075, .19, .25, .02), (s * .225, h[1] - .02, h[2] + .02), '#3a2a22', 'Hips'); c = J[b_('Chest')]; add(tube([(s * .215, h[1] + .07, h[2] - .07), (s * .13, c[1] + .10, h[2] - .10), (s * .095, c[1] + .235, c[2] - .03), (s * .10, c[1] + .20, c[2] + .09), (s * .15, c[1] + .04, c[2] + .135), (s * .215, h[1] + .07, h[2] + .10)], .0075), (0, 0, 0), '#33241d', 'Chest')
    return o
# ---- まとめる：つなぐ → 面を減らす → 陰を焼く → 書き出し用の並びにする
def tomesh(p, nm):
    F = p['F']; used, inv = np.unique(F, return_inverse=True); F = inv.reshape(-1, 3); V, UV, W = p['P'][used], p['uv'][used], p['W'][used]; _, f, wv = np.unique(np.round(V, 5), axis=0, return_index=True, return_inverse=True); wv = wv.ravel(); G = wv[F]; ok = (G[:, 0] != G[:, 1]) & (G[:, 1] != G[:, 2]) & (G[:, 0] != G[:, 2]); F, G = F[ok], G[ok]; _, k = np.unique(np.sort(G, 1), axis=0, return_index=True); F, G = F[k], G[k]
    me = bpy.data.meshes.new(nm); me.from_pydata(V[f].tolist(), [], G.tolist()); u = me.uv_layers.new(name='uv'); u.data.foreach_set('uv', UV[F].reshape(-1, 2).ravel().astype('f4')); o = bpy.data.objects.new(nm, me); bpy.context.scene.collection.objects.link(o)
    for i, n in enumerate(NM):
        g = o.vertex_groups.new(name=n); w = W[f][:, i]
        for v in np.nonzero(w > .004)[0]: g.add([int(v)], float(w[v]), 'REPLACE')
    return o, len(G)
def apply(o, m): bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.modifier_apply(modifier=m)
def decimate(o, r):
    if r < .98: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = r; m.use_collapse_triangulate = True; apply(o, 'd')
def dump(o, mats):
    me = o.data; me.calc_loop_triangles(); nl = len(me.loops); vi = np.empty(nl, 'i4'); me.loops.foreach_get('vertex_index', vi); co = np.empty(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('co', co); no = np.empty(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('normal', no); uv = np.empty(nl * 2, 'f4'); me.uv_layers['uv'].data.foreach_get('uv', uv); a = np.empty(nl * 4, 'f4'); me.color_attributes['ao'].data.foreach_get('color', a); W = np.zeros((len(me.vertices), len(NM)), 'f4')
    for v in me.vertices:
        for g in v.groups: W[v.index, g.group] = g.weight
    T = np.empty(len(me.loop_triangles) * 3, 'i4'); me.loop_triangles.foreach_get('loops', T); T = T.reshape(-1, 3); mt = np.array([t.material_index for t in me.loop_triangles]); lm = np.zeros(nl, 'i4')
    for t, m in zip(T, mt): lm[t] = m
    return dict(P=co.reshape(-1, 3)[vi], N=no.reshape(-1, 3)[vi], uv=uv.reshape(-1, 2), ao=a.reshape(-1, 4)[:, 0], W=W[vi], T=T, m=lm, mats=mats)
def make(name, c):
    bpy.ops.wm.read_factory_settings(use_empty=True); parts, J, P, M = person(name, c); objs, mats = [], []
    for i, p in enumerate(parts):
        o, n = tomesh(p, f'p{i}'); decimate(o, p['target'] / n); k = (p['part'], p['key'])
        if k not in mats: mats.append(k)
        o.data.materials.append(None); o['m'] = mats.index(k); objs.append(o)
    for _ in mats: pass
    ms = [bpy.data.materials.new(f'm{i}') for i in range(len(mats))]
    for o in objs:
        o.data.materials.clear(); [o.data.materials.append(m) for m in ms]
        for f in o.data.polygons: f.material_index = o['m']; f.use_smooth = True
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in objs]; bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); o = objs[0]; o.data.color_attributes.new('ao', 'FLOAT_COLOR', 'CORNER'); o.data.color_attributes.active_color = o.data.color_attributes['ao']; s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 48; w = bpy.data.worlds.new('w'); s.world = w; w.light_settings.distance = .35; s.render.bake.target = 'VERTEX_COLORS'; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO'); L = [dump(o, mats)]
    n = len(o.data.polygons)
    if not c.get('only'): decimate(o, 950 / n); L.append(dump(o, mats))
    print(name, [(len(q['T'])) for q in L], round(max(q['P'][:, 1].max() for q in L), 2), flush=True); return dict(J=J, lod=L, col=c['col'], hat=float(HATY.pop()) if HATY else 0)
def pack(cells, W=2048):
    L = sorted(cells.items(), key=lambda q: -q[1].size[1]); x = y = h = 0; R = {}
    for k, im in L:
        w, q = im.size[0] + 6, im.size[1] + 6
        if x + w > W: x = 0; y += h; h = 0
        R[k] = (x + 3, y + 3, im.size[0], im.size[1]); x += w; h = max(h, q)
    H = y + h; H = 1024 if H <= 1024 else 1536 if H <= 1536 else 2048 if H <= 2048 else H; A = Image.new('RGBA', (W, H), (90, 90, 90, 128)); print('模様', W, H, y + h, flush=True)
    for k, im in L: # ふち3画素は、となりへにじまないよう引き延ばす
        x, y, w, h = R[k]; A.paste(im.resize((w + 6, h + 6), Image.NEAREST), (x - 3, y - 3)); A.paste(im, (x, y))
    return A, R, W, H
if __name__ == '__main__':
    t = time.time()
    for n in only or WHO:
        if n not in WHO: continue
        CELL.clear(); r = make(n, WHO[n]); pickle.dump((r, dict(CELL)), open(f'{work}/{n}.pkl', 'wb')); print(round(time.time() - t), 's', flush=True)
    if only: sys.exit()
def bundle():
    cells, all_ = {}, {}
    for n in WHO: r, c = pickle.load(open(f'{work}/{n}.pkl', 'rb')); all_[n] = r; [cells.setdefault(k, v) for k, v in c.items()]
    A, R, W, H = pack(cells); A.save(f'{out}/people.webp', quality=82, method=6, alpha_quality=80); head, blob = {}, b''
    for n, r in all_.items():
        ent = dict(J=np.round(r['J'], 4).tolist(), col=r['col'], hat=round(r['hat'], 3), lod=[])
        for q in r['lod']:
            rec = np.zeros(len(q['P']), np.dtype([('p', '<i2', 3), ('k', '<i2'), ('n', 'i1', 3), ('a', 'u1'), ('t', '<u2', 2), ('b', 'u1', 4), ('w', 'u1', 4)])); rec['p'] = np.round(q['P'] * 10000 / 1.0).clip(-32767, 32767); rec['n'] = np.round(q['N'] * 127); pk_ = np.array([m[0] for m in q['mats']])[q['m']]; rec['a'] = np.clip(np.where(pk_ == SKIN, .42 + .58 * q['ao'], np.where(np.array([m[1] == 'eyes' for m in q['mats']])[q['m']], .86, np.where(pk_ == HAIR, .5 + .5 * q['ao'], .34 + .66 * q['ao']))) * 255, 0, 255); uv = q['uv']; kk = np.array([m[0] for m in q['mats']]); rec['k'] = kk[q['m']]
            rr = np.array([R[m[1]] for m in q['mats']], 'f4')[q['m']]; rec['t'][:, 0] = np.clip((rr[:, 0] + np.clip(uv[:, 0], 0, 1) * rr[:, 2]) / W * 65535, 0, 65535); rec['t'][:, 1] = np.clip((rr[:, 1] + np.clip(uv[:, 1], 0, 1) * rr[:, 3]) / H * 65535, 0, 65535)
            o = np.argsort(-q['W'], 1)[:, :3]; w = np.take_along_axis(q['W'], o, 1); w = w / np.maximum(w.sum(1, keepdims=True), 1e-6); w = np.round(w * 255); w[:, 0] = 255 - w[:, 1:].sum(1); rec['b'][:, :3] = o; rec['w'][:, :3] = w
            u, inv = np.unique(rec, return_inverse=True); idx = inv.ravel()[q['T']].astype('<u2'); assert len(u) < 65536; ent['lod'].append([len(blob), len(u), len(blob) + u.nbytes, idx.size]); blob += u.tobytes() + idx.tobytes(); blob += b'\0' * (-len(blob) % 4)
        head[n] = ent
    json.dump(dict(bones=NM, par=PAR, who=head, bin=[base64.b64encode(blob[i:i + 49152]).decode() for i in range(0, len(blob), 49152)]), open(f'{out}/people.json', 'w'), separators=(',', ':')); print('大きさ', len(blob) // 1000, 'KB', os.path.getsize(f'{out}/people.webp') // 1000, 'KB', flush=True)
if __name__ == '__main__': bundle()
