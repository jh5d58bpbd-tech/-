"""ルミエの庭の店の人（架空の6人）。近くで話しても崩れないように、街の人より細かく作る。顔は選択肢の数値から作った創作で、だれにも似せていない
体と肌と髪のもとは CC0（human.py と同じ）。ドレス・髪の束・飾り・化粧は、ここで作る
使い方： HUMAN_SRC=.../assets/human python cast.py 作業 出力 [名前,…]   （名前を省くと、できている全員をまとめる）"""
import sys, os, json, base64, pickle, time, math, random
work, out = sys.argv[1:3]; names6 = sys.argv[3].split(',') if len(sys.argv) > 3 else None; sys.argv = ['build', work, out, 'nobody']; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy, build as bd
from build import *
from mathutils.kdtree import KDTree
from mathutils.bvhtree import BVHTree
from mathutils import Vector
JEWEL = HAT; SH = LOW
E = lambda s, v: {f'eyes/{a}-eye-{s}': v for a in 'lr'}
CK = lambda s, v: {f'cheek/{a}-cheek-{s}': v for a in 'lr'}
BASE = {**E('scale-incr', .30), **E('height2-incr', .45), **E('epicanthus-in', .35), 'mouth/mouth-scale-vert' if 0 else 'mouth/mouth-lowerlip-volume-decr': .62, 'mouth/mouth-upperlip-volume-decr': .45, 'mouth/mouth-scale-horiz-decr': .18, 'eyebrows/eyebrows-angle-down': .15, 'neck/neck-scale-horiz-decr': .5, 'nose/nose-scale-depth-decr': .25, 'forehead/forehead-trans-backward': .15, 'torso/measure-bust-circ-decr': .5, 'torso/measure-waist-circ-decr': .35, 'torso/measure-shoulder-dist-decr': .75, **CK('bones-decr', .25), 'nose/nose-scale-horiz-decr': .35, 'nose/nose-point-width-decr': .3, 'nose/nose-flaring-decr': .3, 'chin/chin-width-decr': .35, 'chin/chin-bones-decr': .3, 'mouth/mouth-angles-up': .22, 'neck/neck-scale-vert-incr': .25}
def face(**k): d = dict(BASE); d.update({a.replace('__', '/').replace('_', '-'): v for a, v in k.items()}); return d
SM0 = {'mouth-corner-puller': .24, 'eyebrows-left-inner-up': .3, 'eyebrows-right-inner-up': .3}
WHO6 = dict(
 aoi=dict(n='アオイ', k=dict(years=28, height=.62, weight=.40, detail=face(head__head_oval=.45, nose__nose_scale_vert_decr=.15, mouth__mouth_scale_horiz_incr=.10, **{'eyes__l_eye_corner1_down': .2, 'eyes__r_eye_corner1_down': .2}), expr=SM0), hair='wave', tint=('#efc9a8', '#3a261c', '#0f4a38', '#101010', '#d9b46a'), dress=('one', None, .022, 0.128), brow=(.0023, .0212, .0016, .86, 1.05), lip=(176, 84, 82), ear='drop'),
 rei=dict(n='レイ', k=dict(years=30, height=.64, weight=.39, detail=face(head__head_invertedtriangular=.45, head__head_fat_decr=.45, chin__chin_height_incr=.2, **{'eyes__l_eye_corner1_up': .7, 'eyes__r_eye_corner1_up': .7, 'eyes__l_eye_height2_incr': .22, 'eyes__r_eye_height2_incr': .22}, nose__nose_scale_vert_incr=.25, mouth__mouth_scale_horiz_decr=.15), expr={**SM0, 'mouth-corner-puller': .16}), hair='low', tint=('#eec6a6', '#17110f', '#0d0d10', '#0c0c0c', '#dfe3e8'), dress=('square', .93, .022, 0.080), brow=(.0019, .0218, .0030, .95, .62), lip=(160, 66, 68), ear='long', neck=1),
 mai=dict(n='マイ', k=dict(years=27, height=.59, weight=.41, detail=face(head__head_round=.45, chin__chin_height_decr=.35, nose__nose_scale_vert_decr=.35, **{'eyes__l_eye_scale_incr': .5, 'eyes__r_eye_scale_incr': .5}, **CK('volume-incr', .2), mouth__mouth_scale_horiz_incr=.12), expr={**SM0, 'mouth-corner-puller': .36}), hair='half', tint=('#f0cbaa', '#5a3c28', '#c2a068', '#b79a66', '#f1ece2'), dress=('vee', None, .022, 0.176), brow=(.0024, .0214, .0010, .78, 1.45), lip=(190, 100, 92), ear='pearl', neck=1),
 chizuru=dict(n='チヅル', k=dict(years=29, height=.61, weight=.42, detail=face(head__head_oval=.4, head__head_fat_decr=.25, chin__chin_width_decr=.6, head__head_scale_vert_incr=.15, **{'eyes__l_eye_corner1_down': .35, 'eyes__r_eye_corner1_down': .35}, nose__nose_point_up=.2), expr=SM0), hair='bangs', tint=('#ecc4a2', '#1d1411', '#5e0f1c', '#14090b', '#d9b46a'), dress=('boat', .66, .022, 0.096), brow=(.0026, .0206, .0012, .92, .58), lip=(172, 66, 70), ear=None),
 shiori=dict(n='シオリ', k=dict(years=28, height=.60, weight=.40, detail=face(head__head_oval=.3, chin__chin_width_decr=.75, **CK('volume-decr', .35), mouth__mouth_cupidsbow_incr=.4, nose__nose_point_up=.25, **{'eyes__l_eye_trans_in': .15, 'eyes__r_eye_trans_in': .15}, mouth__mouth_lowerlip_volume_decr=.3), expr={**SM0, 'mouth-corner-puller': .3}), hair='bob', tint=('#efc8a8', '#2a1c18', '#16264e', '#0b0f1c', '#dfe3e8'), dress=('high', None, .022, 0.112), brow=(.0021, .0220, .0024, .88, .85), lip=(180, 88, 90), ear='long'),
 yuu=dict(n='ユウ', k=dict(years=29, height=.58, weight=.43, detail=face(head__head_round=.35, chin__chin_prominent_decr=.3, nose__nose_point_up=.35, mouth__mouth_scale_horiz_incr=.10, **{'eyes__l_eye_trans_out': .3, 'eyes__r_eye_trans_out': .3, 'eyes__l_eye_corner1_down': .4, 'eyes__r_eye_corner1_down': .4}, mouth__mouth_cupidsbow_decr=.3), expr=SM0), hair='side', tint=('#edc5a4', '#4c2f22', '#7a6282', '#4a3b50', '#f1ece2'), dress=('round', .20, .022, 0.160), brow=(.0022, .0216, .0008, .80, 1.25), lip=(184, 94, 98), ear='pearl'))
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
SKN = 'young_asian_female'
def weld(Q): _, i, v = np.unique(np.round(Q, 5), axis=0, return_index=True, return_inverse=True); return i, v.ravel()
def vnorm(Q, F, inv):
    n = np.cross(Q[F[:, 1]] - Q[F[:, 0]], Q[F[:, 2]] - Q[F[:, 0]]); N = np.zeros((inv.max() + 1, 3)); [np.add.at(N, inv[F[:, i]], n) for i in range(3)]; N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12); return N[inv]
def clip(V, F, f): # f>0 のところだけを残す。境目は、まっすぐに切る。V は名前→点ごとの値
    A = f[F] > 0; keep = [F[A.all(1)]]; new = {k: [] for k in V}; n0 = len(f); n = n0; add = []
    for t, a in zip(F[A.any(1) & ~A.all(1)], A[A.any(1) & ~A.all(1)]):
        P = []
        for i in range(3):
            p, q = t[i], t[(i + 1) % 3]
            if a[i]: P.append(int(p))
            if a[i] != a[(i + 1) % 3]:
                w = f[p] / (f[p] - f[q]); [new[k].append(V[k][p] * (1 - w) + V[k][q] * w) for k in V]; P.append(n); n += 1
        for i in range(1, len(P) - 1): add.append((P[0], P[i], P[i + 1]))
    return {k: np.concatenate([V[k], np.array(new[k]).reshape((-1,) + V[k].shape[1:])]) if new[k] else V[k] for k in V}, np.concatenate(keep + ([np.array(add)] if add else []))
def strands(n, m, seed, k=.55): # 髪の筋の絵（縦に流れる）
    R = np.random.default_rng(seed); x = np.zeros(n)
    for w, a in ((2, .5), (5, .7), (14, .6)): q = R.normal(0, 1, n // w + 2); x += a * np.interp(np.arange(n) / w, np.arange(len(q)), q)
    im = np.repeat(np.exp(x * k * .5)[None], m, 0); return im * .25 / np.median(im)
def lock(path, r, flat=.45, n=6, bv=None, gap=.010): # 髪の束：先へ細くなる、平たい管
    C = np.array(path, float); m = len(C)
    if bv:
        for i in range(m):
            q, nn, _, d = bv.find_nearest(Vector(C[i])); 
            if q is not None:
                s = (Vector(C[i]) - q).dot(nn)
                if s < gap: C[i] = np.array(q + nn * gap)
    T = np.gradient(C, axis=0); T /= np.maximum(np.linalg.norm(T, axis=1, keepdims=True), 1e-9); V, U = [], []
    for i in range(m):
        o = C[i] * [1, 0, 1]; o = o / max(np.linalg.norm(o), 1e-6); a = np.cross(T[i], o); a /= max(np.linalg.norm(a), 1e-6); b = np.cross(a, T[i]); t = i / (m - 1); w = r * min(1, .35 + t * 3.2) * (1 - t ** 3.2 * .93)
        for j in range(n): an = TAU_ * j / n; V.append(C[i] + a * math.cos(an) * w + b * math.sin(an) * w * flat); U.append(((j / (n - 1)) * .9 + .05, t * .96 + .02))
    F = [t for i in range(m - 1) for j in range(n) for t in ((i * n + j, i * n + (j + 1) % n, i * n + n + (j + 1) % n), (i * n + j, i * n + n + (j + 1) % n, i * n + n + j))]; return np.array(V), np.array(F), np.array(U)
TAU_ = math.tau
def folds(kind, n=512): # ドレスの布のひだ：明るさだけの絵。上半分＝身ごろ（前｜うしろ）、下半分＝スカート
    R = np.random.default_rng(abs(hash(kind)) % 999 if 0 else sum(map(ord, kind))); h = n // 2; Y, X = np.mgrid[0:h, 0:h] / h; I = np.ones((n, n))
    def rays(px, py, k, amp, fall): a = np.arctan2(Y - py, X - px); d = np.hypot(Y - py, X - px); w = np.interp(a, np.linspace(-np.pi, np.pi, 60), np.cumsum(R.uniform(.4, 1.6, 60))); return amp * np.sin(w * k) * np.exp(-d * fall) * sm(.0, .10, d)
    for s in (0, 1):
        q = {'one': rays(.86 if not s else .14, .16, 5.2, .55, 1.2) + rays(.36, .92, 4.0, .30, 2.6), 'vee': (rays(.18, .86, 5.0, .45, 1.1) + rays(.82, .20, 4.4, .25, 1.6)) , 'square': rays(.5, 1.05, 3.6, .22, 2.0), 'boat': rays(.5, 1.05, 4.4, .24, 1.7) + rays(.1, .3, 3, .12, 3), 'high': rays(.5, .02, 5.4, .40, 1.5), 'round': rays(.25, .95, 4.4, .30, 1.6)}[kind]; I[:h, s * h:(s + 1) * h] += q
    x = np.arange(n) / n; f = np.zeros((h, n)); y = np.arange(h)[:, None] / h
    for i in range(1, 9): f += np.sin(TAU_ * (x[None] * R.integers(5, 26) + R.random()) + y * R.uniform(-3, 3)) / (1 + i * .35) * (.25 + .75 * y)
    side = np.exp(-((x[None] - .16) * 7) ** 2 - (y * 1.6) ** 2) * np.sin((x[None] - .16) * 60 + y * 26) * (kind in ('one', 'vee')) * .5; I[h:] += f * .085 + side
    I = np.clip(I, .35, 1.8) * .25; return Image.fromarray((np.dstack([srgb(np.repeat(I[..., None], 3, 2)), np.ones((n, n))]) * 255 + .5).astype('u1'), 'RGBA')
def person6(key, c):
    random.seed(sum(map(ord, key))); k = dict(g=.03, asian=.95, **c['k']); ex = k.pop('expr'); P = pk.shape(**k, expr=ex); Ps = pk.shape(**k, expr={**ex, 'mouth-corner-puller': ex['mouth-corner-puller'] + .42, 'mouth-elevation': .10, 'eye-left-slit': .28, 'eye-right-slit': .28}); Pb = pk.shape(**k, expr={**ex, 'eye-left-closure': 1, 'eye-right-closure': 1})
    B = pk.bones(P); M, J0, names = relax(pk, B); mp = merged(names); J = np.zeros((len(NM), 3))
    for i in reversed(range(len(names))): J[mp[i]] = J0[i]
    J[b_('Chest')] = J0[names.index('Spine1')]; b = pk.body; mh = b['_MH'][:, 0].astype(int); L = lambda P: lbs(P[mh], b['JOINTS_0'], b['WEIGHTS_0'], M); Q = L(P); dS, dB = L(Ps) - Q, L(Pb) - Q; D = topw(b['JOINTS_0'], b['WEIGHTS_0'], mp); uv = b['TEXCOORD_0']; F = b['I']; parts, mov = [], []
    iw, inv = weld(Q); # 胸もとは、布ごしに体の形が出ないよう、もとの形から丸くならしておく
    y_, x_ = J[b_('LArm')][1], J[b_('LArm')][0]; Q0, Fw = Q[iw], inv[F]; ar = np.zeros(len(Q0)); t_ = np.linalg.norm(np.cross(Q0[Fw[:, 1]] - Q0[Fw[:, 0]], Q0[Fw[:, 2]] - Q0[Fw[:, 0]]), axis=1); [np.add.at(ar, Fw[:, i], t_) for i in range(3)]; m_ = sm(y_ - .31, y_ - .24, Q0[:, 1]) * sm(y_ - .01, y_ - .07, Q0[:, 1]) * sm(x_ + .03, x_ - .02, abs(Q0[:, 0])) * sm(-.01, .03, Q0[:, 2] - J[b_('Chest')][2]) * (D[iw][:, [b_('LArm'), b_('RArm')]].sum(1) < .5); Q1 = Q0.copy()
    for i in np.nonzero(m_ > 0)[0]: d_ = ((Q0 - Q0[i]) ** 2).sum(1); g_ = np.exp(-d_ / (2 * .027 ** 2)) * ar * (Q0[:, 2] > J[b_('Chest')][2] - .03) * (D[iw][:, [b_('LArm'), b_('RArm'), b_('LFore'), b_('RFore')]].sum(1) < .6); Q1[i] = Q0[i] * (1 - m_[i]) + m_[i] * (g_ @ Q0 / g_.sum())
    Q = Q1[inv]; NQ = vnorm(Q, F, inv); W = lambda *n: D[:, [b_(q) for q in n]].sum(1); arm = W('LArm', 'LFore', 'LHand', 'RArm', 'RFore', 'RHand'); hw = W('Head', 'Neck'); hand = W('LHand', 'RHand'); foot = W('LFoot', 'RFoot')
    def prox(k, tg, part, key, d=True):
        g = pk.get(k); f = lambda P: lbs(pk.fit(k, P), g['_JOINTS'], g['_WEIGHTS'], M); q = f(P); e = sub(q, g['TEXCOORD_0'], None, topw(g['_JOINTS'], g['_WEIGHTS'], mp), g['I'], part, key, tg)
        if d: mov.append((q, f(Ps) - q, f(Pb) - q))
        return e
    # ---- ドレスの形：えりの線と袖。f>0 が布
    kind, slv, hem, flare = c['dress']; xs, ys = J[b_('LArm')][0], J[b_('LArm')][1]; yh = J[b_('LHand')][1]; X, Y, Z = Q.T; ax = abs(X); bk = sm(.02, -.03, Z - J[b_('Neck')][2]); top = dict(
        one=lambda: (ys + .055 - (xs * .62 - X) * .60).clip(ys - .095, 9), square=lambda: ys - .046 + bk * .045 + ((ax - xs * .60) * 3.).clip(0, .3), vee=lambda: ys - .040 + ax * 1.9 - bk * .02, boat=lambda: ys + .030 - sm(0, xs, ax) * .012 + bk * .01, high=lambda: J[b_('Neck')][1] + .035 + 0 * X, round=lambda: ys + .004 + ax ** 2 * 1.6)[kind]()
    f = np.minimum((top - Y) * 1.0, .3)
    if slv is None:
        cut = .34 - arm
        if kind == 'one': cut = np.where(X > 0, .40 - arm, .34 - arm)
        if kind == 'vee': cut = .52 - arm; cut = np.minimum(cut, np.where(Y > ys - .03, (xs * .94 - ax) * 6, 9))
        if kind == 'high': cut = np.minimum(cut, (xs * .50 + (ys + .045 - Y).clip(0) * 1.0 - ax) * 6)
        f = np.minimum(f, cut * .12)
    else: s_ = (ys - Y) / (ys - yh); f = np.where(arm > .4, np.minimum((slv - s_) * .3, np.where(kind == 'square', 9, f)), f); f = np.minimum(f, .5 - hand)
    rn = np.hypot(X, Z - J[b_('Neck')][2]); f = f if kind == 'high' else np.minimum(f, np.maximum(rn - .074, (ys - .01 - Y))); f = np.minimum(f, J[b_('Head')][1] - .01 - Y); wa = J[b_('Hips')][1] + .135; yl = wa - .035; body = f.copy(); f = np.minimum(f, Y - yl)
    # 布は体の表面をならしてから、少し浮かせる
    S0 = Q[iw]; Fi = inv[F]; ed = np.unique(np.sort(np.concatenate([Fi[:, [0, 1]], Fi[:, [1, 2]], Fi[:, [2, 0]]]), 1), axis=0); ed = ed[ed[:, 0] != ed[:, 1]]; S = S0.copy(); fl_ = None; on = (f[iw] > -.02)[:, None]
    for it in range(30):
        if it == 12: fl_ = S.copy()
        a = np.zeros_like(S); n_ = np.zeros(len(S)); [(np.add.at(a, ed[:, i], S[ed[:, 1 - i]]), np.add.at(n_, ed[:, i], 1)) for i in (0, 1)]; S = np.where(on, S * .5 + a / np.maximum(n_, 1)[:, None] * .5, S)
    N0 = NQ[iw]; am = arm[iw]; g_ = .0055 + .0045 * (1 - sm(.2, .6, am)) + (.012 * sm(.5, .95, (ys - S0[:, 1]) / (ys - yh)) * am if slv and slv > .5 else 0); bx = (sm(ys - .27, ys - .22, S0[:, 1]) * sm(ys - .04, ys - .07, S0[:, 1]) * sm(xs + .02, xs - .02, abs(S0[:, 0])) * sm(.0, .03, S0[:, 2] - J[b_('Chest')][2]))[:, None]; N1 = np.zeros_like(S); tr = np.cross(fl_[Fi[:, 1]] - fl_[Fi[:, 0]], fl_[Fi[:, 2]] - fl_[Fi[:, 0]]); [np.add.at(N1, Fi[:, i], tr) for i in range(3)]; N1 /= np.maximum(np.linalg.norm(N1, axis=1, keepdims=True), 1e-12); N0 = N0 * (1 - bx) + N1 * bx; N0 /= np.maximum(np.linalg.norm(N0, axis=1, keepdims=True), 1e-9); fl_ = S0 * (1 - bx) + fl_ * bx; out_ = ((S - fl_) * N0).sum(1); S = S + N0 * np.maximum(g_ - out_, 0)[:, None]; C = S[inv]
    V, Fc = clip(dict(P=C, W=D, n=NQ, b=Q), F, f); fn = V['n'][Fc].mean(1)[:, 2] < 0; T = V['P'][Fc].reshape(-1, 3); wT = V['W'][Fc].reshape(-1, len(NM)); u = ((T[:, 0] / .52 + .5).clip(.01, .99) * np.where(np.repeat(fn, 3), -1, 1) % 1) * .5 + np.repeat(fn, 3) * .5; v = ((ys + .10 - T[:, 1]) / (ys + .10 - yl)).clip(.01, .99) * .5; parts.append(sub(T, np.stack([u, v], 1), None, wT, np.arange(len(T)).reshape(-1, 3), TOP, 'dress' + kind, 4200))
    # えりと袖口の細い返し：切り口をたどって、細い管を通す
    iv, wv = weld(V['P']); G3 = wv[Fc]; ee = np.concatenate([G3[:, [0, 1]], G3[:, [1, 2]], G3[:, [2, 0]]]); q, cn = np.unique(np.sort(ee, 1), axis=0, return_counts=True); nb = {}
    for a, b2 in q[cn == 1]:
        if a != b2 and min(V['P'][iv[a]][1], V['P'][iv[b2]][1]) > yl + .02: nb.setdefault(a, []).append(b2); nb.setdefault(b2, []).append(a)
    left = set(nb)
    while left:
        a = next(iter(left)); ch = [a]; left.discard(a)
        while True:
            n2 = [x for x in nb[ch[-1]] if x in left]
            if not n2: break
            ch.append(n2[0]); left.discard(n2[0])
        if len(ch) < 14: continue
        pv, pw = V['P'][iv[ch]], V['W'][iv[ch]]; 
        for _ in range(5): pv = (np.roll(pv, 1, 0) + pv * 2 + np.roll(pv, -1, 0)) / 4
        d = np.append(0, np.cumsum(np.linalg.norm(np.diff(np.append(pv, pv[:1], 0), axis=0), axis=1))); m_ = max(10, int(d[-1] / .013)); t_ = np.linspace(0, d[-1], m_); C2 = np.stack([np.interp(t_, d, np.append(pv[:, i], pv[0, i])) for i in range(3)], 1); W2 = np.stack([np.interp(t_, d, np.append(pw[:, i], pw[0, i])) for i in range(len(NM))], 1); g = tube(C2, .0034, 5); parts.append(sub(g[0], np.full((len(g[0]), 2), (.3, .3)), None, np.repeat(W2, 5, 0), g[1], TOP, 'dress' + kind, 9999))
    # ---- スカート：腰の形から始めて、すそへ広がる。ひだは下ほど深い
    nx, ny = 64, 26; ti = np.linspace(0, TAU_, nx, endpoint=False); hs = np.linspace(wa, hem, ny); near = (arm < .2) & (hw < .2); zc = Q[(abs(Y - wa) < .03) & near][:, 2].mean(); G = []; pr = None
    for y in hs:
        m = near & (abs(Y - max(y, .30)) < .022); q = Q[m][:, [0, 2]] - [0, zc]; dv = np.stack([np.sin(ti), np.cos(ti)], 1); r = (q @ dv.T).max(0); G.append(r)
    G = np.array(G); G2 = G.copy()
    for i in range(ny): # 凸の形（支える幅）から、輪かくの半径へ
        s = G2[i]; r = np.array([min(s[j] / max(math.cos(ti[j] - a), 1e-3) for j in range(nx) if math.cos(ti[j] - a) > .2) for a in ti]); G[i] = r
    for i in range(1, ny): t = i / (ny - 1); G[i] = np.maximum(G[i], G[i - 1] * (1 - .017 * (t > .28))) # ひざ下は、少しだけしぼむ
    ph = [random.random() * TAU_ for _ in range(3)]; PV, PU, PW = [], [], []; yk = J[b_('LLeg')][1]
    for i, y in enumerate(hs):
        t = i / (ny - 1); w = sm(.40, 1, t); r = G[i] + .010 + flare * .30 * w ** 1.5; r = r * (1 + w * (.050 * np.sin(ti * 7 + ph[0] + t * .8) + .030 * np.sin(ti * 12 + ph[1] - t) + .018 * np.sin(ti * 19 + ph[2])))
        for j in range(nx + 1):
            a = ti[j % nx]; x, z = r[j % nx] * math.sin(a), zc + r[j % nx] * math.cos(a) - .02 * w; yy = y; PV.append((x, yy, z)); PU.append((j / nx * .98 + .01, .5 + (t * .98 + .01) * .5))
            q = np.zeros(len(NM)); s = float(sm(-.085, .085, x)); dn = float(sm(wa - .06, wa - .22, yy)); kn = float(sm(yk + .07, yk - .07, yy)); q[b_('Hips')] = 1 - dn; q[b_('LUp')] = dn * s * (1 - kn); q[b_('LLeg')] = dn * s * kn; q[b_('RUp')] = dn * (1 - s) * (1 - kn); q[b_('RLeg')] = dn * (1 - s) * kn; PW.append(q)
    m = nx + 1; Fs = np.array([t for i in range(ny - 1) for j in range(nx) for t in ((i * m + j, i * m + m + j, i * m + m + j + 1), (i * m + j, i * m + m + j + 1, i * m + j + 1))]); parts.append(sub(np.array(PV), np.array(PU), None, np.array(PW), Fs, TOP, 'dress' + kind, 9999))
    CELL.setdefault('dress' + kind, folds(kind).resize((384, 384), Image.LANCZOS))
    bw = V['P']; ring = bw[(abs(bw[:, 1] - wa - .004) < .014) & (V['W'][:, [b_(q) for q in ('LArm', 'LFore', 'LHand', 'RArm', 'RFore', 'RHand')]].sum(1) < .2)]; rs = [(lambda q: (q @ [math.sin(a), math.cos(a)]).max())(ring[:, [0, 2]] - [0, zc]) for a in ti] # 腰の細い帯
    band = np.array([(math.sin(a) * (r + o), wa + dy, zc + math.cos(a) * (r + o)) for dy, o in ((-.012, .003), (-.008, .008), (.008, .008), (.012, .002)) for a, r in zip(np.append(ti, ti[0]), np.append(rs, rs[0]))]); Fb = np.array([t for i in range(3) for j in range(nx) for t in ((i * m + j, i * m + j + 1, i * m + m + j + 1), (i * m + j, i * m + m + j + 1, i * m + m + j))]); wb = np.zeros((len(band), len(NM))); wb[:, b_('Hips')] = .6; wb[:, b_('Spine')] = .4; parts.append(sub(band, np.stack([np.tile(np.linspace(.02, .98, m), 4), np.repeat([.55, .57, .6, .62], m)], 1), None, wb, Fb, TOP, 'dress' + kind, 9999))
    if kind in ('one', 'vee'): # 布の結び目
        an = np.array((xs * .60, ys + .052, J[b_('LArm')][2] + .012) if kind == 'one' else (-.085, wa + .005, 0)); 
        if kind == 'vee': an[2] = ring[abs(ring[:, 0] + .085) < .02][:, 2].max() + .006
        for q in range(4): a = -.6 + q * .4; g = tube([an + np.array([-.040, .010 * math.sin(a * 2), -.004]), an + np.array([0, .012 * (q - 1.5), .008]), an + np.array([.040, -.012 * (q - 1.5), -.004])], .0085, 7); wk = np.zeros((len(g[0]), len(NM))); wk[:, b_('LShoulder' if kind == 'one' else 'Hips')] = 1; parts.append(sub(g[0], np.full((len(g[0]), 2), (.3, .3)), None, wk, g[1], TOP, 'dress' + kind, 9999))
    # ---- 肌：布の下は外す
    hidv = np.minimum(body, np.maximum(Y - hem - .10, -1)) > .006; Fk = F[~hidv[F].all(1)]; Hd = hw[Fk].mean(1) > .5; Hn = hand[Fk].mean(1) > .5; Ft = Y[Fk].mean(1) < .12
    raw = np.asarray(loadtex(f'skins/{SKN}_2k.webp'), 'f4')[..., :3] / 255; fuv = uv[np.unique(F[hw[F].mean(1) > .5])]; s = np.array([raw.shape[1], raw.shape[0]]); lo, hi = (np.quantile(fuv, .3, 0) * s).astype(int), (np.quantile(fuv, .7, 0) * s).astype(int); H = lin(raw); med = np.median(H[lo[1]:hi[1], lo[0]:hi[0]].reshape(-1, 3), 0); H = H / med; H = 1 + (H - 1) * np.array([.62, .62, .62]) # 赤みのむらを、少しおさえる
    # ---- 化粧：顔の形の上で、場所を決めて塗る
    fh = F[hw[F].mean(1) > .4]; n = 1024; pm = posmap(uv[fh], Q[fh], n); H = np.asarray(Image.fromarray((np.clip(H / 3, 0, 1) * 255).astype('u1')).resize((n, n), Image.LANCZOS), 'f4') / 255 * 3; ok = ~np.isnan(pm[..., 0]); pm = np.nan_to_num(pm, nan=9.)
    eye = prox('eyes-high-poly', 420, RAW, 'eyes'); ex_ = [eye['P'][eye['P'][:, 0] * s > 0] for s in (1, -1)]; ec = [(q.max(0) + q.min(0)) / 2 for q in ex_]; er = [(q.max(0) - q.min(0))[1] / 2 for q in ex_]
    lm = np.zeros(pk.N)
    for q in ('mouth/mouth-upperlip-volume-incr', 'mouth/mouth-lowerlip-volume-incr'): i, d = pk.mor[q]; a = np.linalg.norm(d, axis=1); lm[i] = np.maximum(lm[i], a / a.max())
    red = H[..., 0] / np.maximum(H[..., 1], .05); Lc = Q[lm[mh] > .55].mean(0) if (lm[mh] > .55).any() else np.array([0, ec[0][1] - .065, ec[0][2]]); px, py, pz = pm[..., 0], pm[..., 1], pm[..., 2]; dlt = ((px / .031) ** 2 + ((py - Lc[1]) / .016) ** 2); lipz = sm(1.5, .7, dlt) * (pz > Lc[2] - .035); lt = np.asarray(Image.fromarray(np.uint8(np.clip(paint(uv[F], lm[mh][F], n), 0, 1) * 255)).filter(ImageFilter.GaussianBlur(1.6)), 'f4') / 255; rr = np.median(red[lipz > .5]) if (lipz > .5).any() else 1.2; lips = np.clip(sm(.17, .42, lt) * sm(1.8, .95, dlt), 0, 1) * ok
    ref = lin(hexc('#efc9a8')); lc = lin(np.array(c['lip']) / 255) / ref; Lh = H.mean(2, keepdims=True); H = H * (1 - lips[..., None] * .62) + lips[..., None] * .62 * lc * (.55 + .45 * Lh)
    for s_, ce, r_ in zip((1, -1), ec, er):
        d = np.linalg.norm(pm - ce, axis=2); fr = pz > ce[2]; up = sm(-.004, .006, py - ce[1]); ox = (px - ce[0]) * s_; ln = sm(r_ + .0042, r_ + .0016, d) * fr * (.35 + .65 * up); H *= (1 - .72 * ln)[..., None] # 目のきわ
        sh = np.exp(-((ox - .003) / .017) ** 2 - ((py - ce[1] - .010) / .0085) ** 2) * fr; H *= 1 - sh[..., None] * np.array([.16, .30, .34]) # まぶた
        ta = np.exp(-((ox - .002) / .013) ** 2 - ((py - ce[1] + .0115) / .004) ** 2) * fr; H *= 1 + ta[..., None] * np.array([.09, .06, .05])
        bl = np.exp(-((ox - .010) / .017) ** 2 - ((py - ce[1] + .036) / .013) ** 2) * fr; H *= 1 - bl[..., None] * np.array([.02, .16, .13]) # ほお
    bw_, bh, ba, bt, bs = c['brow']; bc = np.array([.15, .085, .055]) * bs # まゆ：板を張らず、肌にやわらかく描く。目頭は淡く、目尻へ細く
    for s_, ce in zip((1, -1), ec):
        t = (px * s_ - (ce[0] * s_ - .0150)) / .041; yb = ce[1] + bh + ba * np.sin(np.clip(t, 0, 1.05) ** 1.5 * np.pi * .86) - .0022 * np.clip(t, 0, 1.1) ** 2; hw2 = bw_ * 1.32 * np.interp(t, [0, .16, .55, .8, 1], [.80, 1, .92, .62, .16]); g = sm(hw2 + .0009, hw2 - .0010, abs(py - yb)) * sm(-.02, .14, t) * sm(1.03, .94, t) * (pz > ce[2] - .02); hair_ = .86 + .14 * np.sin((px * s_ * 1.0 - (py - yb) * .55) * 5200); g = g * (.5 + .5 * hair_) * (.80 + .20 * sm(.05, .40, t)) * min(1, bt * 1.12); H = H * (1 - g[..., None]) + g[..., None] * bc
    H *= (1 + .07 * np.exp(-(px / .005) ** 2) * (abs(py - ec[0][1] + .018) < .022) * (pz > ec[0][2] + .01))[..., None]
    skin = Image.fromarray((np.dstack([srgb(np.clip(H * .30, 0, 1)), np.ones((n, n))]) * 255 + .5).astype('u1'), 'RGBA')
    shoe = np.where(foot > .3, .052 + .030 * sm(-.02, -.10, Z - J[b_('LFoot')][2]) - .030 * sm(.02, .07, Z - J[b_('LFoot')][2]) * sm(.15, .09, Z - J[b_('LFoot')][2]) - Y, -1); keep = ~(((foot > .3) & (Y < .062)) | (shoe > .002))[Fk].any(1); Fk, Hd, Hn = Fk[keep], Hd[keep], Hn[keep]; Hn &= ~Hd; comp = Image.new('RGBA', (512, 704)); PV_, PU_, PW_, PF_, k0 = [], [], [], [], 0
    for sel, box in ((Hd, (0, 0, 512, 512)), (~Hd & ~Hn, (0, 512, 330, 192)), (Hn, (330, 512, 182, 192))):
        fk = Fk[sel]; u_ = uv[np.unique(fk)]; a_, b2 = np.maximum(u_.min(0) - .004, 0), np.minimum(u_.max(0) + .004, 1); s_ = np.array(skin.size); comp.paste(skin.crop((*np.round(a_ * s_).astype(int), *np.round(b2 * s_).astype(int))).resize(box[2:], Image.LANCZOS), box[:2]); PV_.append(Q - NQ * (.009 * sm(-.002, .010, body))[:, None]); PW_.append(D); PU_.append(((uv - a_) / (b2 - a_)).clip(.002, .998) * [box[2] / 512, box[3] / 704] + [box[0] / 512, box[1] / 704]); PF_.append(fk + k0); k0 += len(Q)
    CELL['hada:' + key] = comp; parts.append(sub(np.concatenate(PV_), np.concatenate(PU_), None, np.concatenate(PW_), np.concatenate(PF_), SKIN, 'hada:' + key, 9500))
    mov.append((Q[hw > .3], dS[hw > .3], dB[hw > .3]))
    CELL.setdefault('kutsu', Image.new('RGBA', (8, 8), (137, 137, 137, 255)))
    for s_, bn in ((1, 'LFoot'), (-1, 'RFoot')):
        q = Q[(D[:, b_(bn)] > .5) & (Y < .07)]; z0, z1 = q[:, 2].min() - .004, q[:, 2].max() + .016; SV, SF, m_, k_ = [], [], 14, 16
        for i in range(k_):
            t = i / (k_ - 1); z = z0 + (z1 - z0) * t; near_ = q[abs(q[:, 2] - z) < .02]; cx = (near_[:, 0].max() + near_[:, 0].min()) / 2 if len(near_) else SV[-1][0]; hw_ = max(.002, ((near_[:, 0].max() - near_[:, 0].min()) / 2 + .003 if len(near_) and t < .62 else 0)) * .93; 
            if t >= .62: hw_ = last_w * max(0, 1 - ((t - .62) / .385) ** 1.9) ** .75 + .001; cx = last_x - s_ * .010 * (t - .62) / .38
            else: last_w, last_x = hw_, cx
            hw_ *= math.sin(min(1, (t + .02) / .10) * math.pi / 2); ht_ = float(np.interp(t, [0, .06, .22, .45, .7, .9, 1], [.046, .060, .054, .033, .029, .020, .009]))
            for j in range(m_): an = TAU_ * j / m_; SV.append((cx + math.cos(an) * hw_, max(.001, ht_ * .42 + math.sin(an) * ht_ * .58), z))
        SF = [t for i in range(k_ - 1) for j in range(m_) for t in ((i * m_ + j, i * m_ + m_ + (j + 1) % m_, i * m_ + m_ + j), (i * m_ + j, i * m_ + (j + 1) % m_, i * m_ + m_ + (j + 1) % m_))]; w_ = np.zeros((len(SV), len(NM))); w_[:, b_(bn)] = 1; parts.append(sub(np.array(SV), np.full((len(SV), 2), .5), None, w_, np.array(SF), SH, 'kutsu', 9999))
    # ---- 目・まつげ・まゆ
    fe = eye['F']; fe = eye['F'] = fe[~((eye['uv'][fe].mean(1) > .84).all(1))]; im = loadtex('eyes/brown.webp'); im.putalpha(255); a = np.asarray(im, 'f4').copy(); a[..., :3] = np.clip((a[..., :3] / 255) ** 1.25 * 235, 0, 255); im = Image.fromarray(a.astype('u1')); im, u = crop(eye['uv'], fe, im, 160); CELL.setdefault('eyes', im); eye['uv'] = u; parts.append(eye)
    lk = 'eyelashes-eyelashes0' + ('1' if key in ('rei', 'shiori') else '2'); e = prox(lk, 368, HAIR, lk); a = np.asarray(loadtex(pk.prox[lk]['texture'], 256)).copy(); a[..., :3] = 34; a[..., 3] = np.clip(a[..., 3] * 1.5, 0, 255); im, e['uv'] = crop(e['uv'], e['F'], Image.fromarray(a), 192); CELL.setdefault(lk, im); parts.append(e)
    # ---- 髪：もとの形（CC0）に、毛束を足す
    hname = dict(wave='sonntag78_junglebook_hair', long='long01', low='rehmanpolanski_hair_bun_brown', half='long01', bangs='cortu_straight_bangs', bob='toigo_blunt_bob', side='ponytail01')[c['hair']]; hk = 'hair-' + hname; e = prox(hk, 6200, HAIR, hk + ':c', False); im = loadtex(pk.prox[hk]['texture'], 1024); a = np.asarray(im, 'f4') / 255; al = a[..., 3]; Yh = lin(a[..., :3]) @ np.array([.3, .59, .11]); mm = al > .6; Yh = np.clip(Yh / max(np.median(Yh[mm]), 1e-3), .12, 4) ** .85; Yh = Yh * (strands(1024, 1024, 5, .30) / .25) ** .5 * .25; o = np.dstack([srgb(np.repeat(np.clip(Yh, 0, 1)[..., None], 3, 2)), np.clip((al - .10) * 1.5, 0, 1)]); im, e['uv'] = crop(e['uv'], e['F'], Image.fromarray((o * 255 + .5).astype('u1'), 'RGBA'), 448); CELL.setdefault(e['key'], im)
    hy = J[b_('Head')][1]; hc = Q[(hw > .9) & (Y > hy + .04)]; ht = hc[:, 1].max(); cz = (hc[:, 2].max() + hc[:, 2].min()) / 2; hp = e['P']
    if c['hair'] in ('long', 'half'): # ゆるい巻き：耳より下を、大きくうねらせる
        t = sm(ht - .11, ht - .34, hp[:, 1]); an = np.arctan2(hp[:, 0], hp[:, 2] - cz); ph_ = hp[:, 1] * 44 + an * 2.2 + .9 * np.sin(an * 5); am_ = .019 * t; dr = np.stack([np.sin(an), np.cos(an)], 1); hp[:, 0] += dr[:, 0] * am_ * np.sin(ph_) + dr[:, 1] * am_ * .8 * np.cos(ph_) + hp[:, 0] * .12 * t; hp[:, 2] += dr[:, 1] * am_ * np.sin(ph_) - dr[:, 0] * am_ * .8 * np.cos(ph_)
    if c['hair'] == 'bangs': k_ = sm(cz + .045, cz + .07, hp[:, 2]) * sm(ec[0][1] - .03, ec[0][1] - .005, hp[:, 1]) * sm(ht - .02, ht - .06, hp[:, 1]); hp[:, 1] += .014 * k_; hp[:, 2] += .003 * k_
    if c['hair'] == 'side': # ひとつに結んだ髪を、肩の前へ流して、ゆるく巻く
        tail = sm(cz - .075, cz - .10, hp[:, 2]) * sm(ht - .10, ht - .135, hp[:, 1]); y0 = ht - .13; dn = (y0 - hp[:, 1]).clip(0); mid = np.array([np.average(hp[:, 0], weights=tail + 1e-9), np.average(hp[:, 2], weights=tail + 1e-9)]); ph_ = dn * 34 + hp[:, 0] * 60; gx = -.088 * sm(0, .10, dn) - .012 * sm(.10, .3, dn) + .011 * np.sin(ph_) * sm(.03, .12, dn); gz = cz - .085 + .165 * sm(.02, .17, dn) + .010 * np.cos(ph_) * sm(.03, .12, dn); wd = 1.15; hp[:, 0] += tail * ((gx + (hp[:, 0] - mid[0]) * wd) - hp[:, 0]); hp[:, 2] += tail * ((gz + (hp[:, 2] - mid[1]) * wd * .8) - hp[:, 2]); hp[:, 1] = hp[:, 1] + tail * dn * .30
    parts.append(e); vb = np.concatenate([Q, V['P']]); bv = BVHTree.FromPolygons([Vector(q) for q in vb], [tuple(int(i) for i in t) for t in np.concatenate([F, Fc + len(Q)])]); LV = []
    def curl(a, y0, y1, r, amp, turns, rr=.0, front=0, r0=1.0, seg=13, ph=0): # 頭のまわりの角度 a から、下へ
        q = []
        for i in range(seg):
            t = i / (seg - 1); y = y0 + (y1 - y0) * t; hh = sm(ht + .01, ht - .10, y); R_ = (.074 * r0 * (.55 + .45 * float(hh)) + .012 * t + rr * t); w = amp * float(sm(.15, .55, t)); q.append((math.sin(a) * R_ * 1.0 + w * math.sin(turns * TAU_ * t + ph) , y, cz + math.cos(a) * R_ * 1.18 + w * math.cos(turns * TAU_ * t + ph) + front * t))
        LV.append(lock(q, r, bv=bv))
    def wisp(s_, a0, y0, y1, r, amp, turns, ph): # 顔のそばの、細いおくれ毛。根もとは髪の中から
        q = []
        for i in range(15): t = i / 14; q.append((math.sin(s_ * a0) * (.071 + .006 * t) + amp * float(sm(.1, .6, t)) * math.sin(turns * TAU_ * t + ph), y0 + (y1 - y0) * t, cz + math.cos(a0) * .098 - .004 + amp * float(sm(.1, .6, t)) * math.cos(turns * TAU_ * t + ph)))
        LV.append(lock(q, r, .35, 5, bv, -.001 if 0 else .002))
    if c['hair'] in ('low', 'side'):
        for s_ in (1, -1): wisp(s_, 1.12, ht - .072, ht - .225, .0034, .006, 1.3, 1 + s_); wisp(s_, 1.20, ht - .078, ht - .260, .0028, .008, 1.6, 2.4 + s_)
    if c['hair'] == 'low':
        for i in range(12): # 低くまとめた髪の、うねる束
            a = i / 12 * TAU_; o_ = np.array([0, ht - .150, cz - .100]); LV.append(lock([o_ + np.array([math.cos(a + t * 2.6) * (.046 - .030 * t), math.sin(a + t * 2.6) * (.042 - .028 * t), -.002 - .030 * math.sin(t * 2.6)]) for t in np.linspace(0, 1, 10)], .0125, .7))
    if not LV: LV.append(lock([(0, ht - .08 - i * .004, cz) for i in range(4)], .001))
    st = strands(96, 192, 9, .5) * np.linspace(1.2, 1.6, 192)[:, None]; CELL.setdefault('taba', Image.fromarray((np.dstack([srgb(np.repeat(np.clip(st, 0, 1)[..., None], 3, 2)), np.ones((192, 96))]) * 255 + .5).astype('u1'), 'RGBA')); VV, FF, UU, k_ = [], [], [], 0
    for v_, f_, u_ in LV: VV.append(v_); FF.append(f_ + k_); UU.append(u_); k_ += len(v_)
    VV = np.concatenate(VV); wl = np.zeros((len(VV), len(NM))); t = sm(ys - .02, J[b_('Head')][1] - .01, VV[:, 1]); wl[:, b_('Head')] = t; wl[:, b_('Chest')] = 1 - t; parts.append(sub(VV, np.concatenate(UU), None, wl, np.concatenate(FF), HAIR, 'taba', 5200))
    e['W'] = e['W'].copy(); tt = sm(ys - .02, J[b_('Head')][1] - .01, e['P'][:, 1])[:, None]; ho = np.zeros(len(NM)); ho[b_('Head')] = 1; hc_ = np.zeros(len(NM)); hc_[b_('Chest')] = 1; e['W'] = tt * ho + (1 - tt) * hc_
    # ---- 飾り
    CELL.setdefault('kazari', Image.new('RGBA', (8, 8), (137, 137, 137, 255)))
    def jw(g, bone, at=(0, 0, 0)): v_ = g[0] + np.array(at); w_ = np.zeros((len(v_), len(NM))); w_[:, b_(bone)] = 1; parts.append(sub(v_, np.full((len(v_), 2), .5), None, w_, g[1], JEWEL, 'kazari', 9999))
    def bead(r, sy=1): return lathe([(0, -r * sy), (r * .7, -r * .7 * sy), (r, 0), (r * .7, r * .7 * sy), (0, r * sy)], 8)
    for s_ in (1, -1) if c['ear'] else (): # 耳：耳たぶのいちばん外
        q = Q[(hw > .9) & (X * s_ > .055) & (Y < ec[0][1] - .015) & (Y > ec[0][1] - .055)]; lo_ = q[q[:, 1] < np.quantile(q[:, 1], .5)]; p = lo_[np.argmax(lo_[:, 0] * s_)] + np.array([s_ * .003, -.003, .002])
        if c['ear'] == 'pearl': jw(bead(.0022), 'Head', p); jw(bead(.0056), 'Head', p + [0, -.0085, 0])
        elif c['ear'] == 'drop': jw(bead(.0024), 'Head', p); jw(torus(.0085, .0011, 16, 5), 'Head', p + [0, -.0115, 0]); jw(bead(.0028, 1.6), 'Head', p + [0, -.0115, 0])
        else: [jw(bead(.0022 + .0006 * (i == 4), 1.3), 'Head', p + [0, -.0066 * i, 0]) for i in range(5)]
    if c.get('neck'):
        q = [];
        for a in np.linspace(-2.5, 2.5, 35):
            nk = J[b_('Neck')]; o_ = Vector((0, nk[1] + .012, nk[2] + .005)); d_ = Vector((math.sin(a), .16 - .62 * (math.cos(a) * .5 + .5), math.cos(a))); h_ = bv.ray_cast(o_, d_.normalized())[0]; y = nk[1]; q.append(np.array(h_) + np.array([math.sin(a), 0, math.cos(a)]) * .0022 if h_ else np.array([math.sin(a) * .06, y, J[b_('Neck')][2] + math.cos(a) * .06]))
        jw(tube(q, .0011, 5), 'Chest'); jw(bead(.0032, 1.3), 'Chest', q[17] + [0, -.004, .002])
    hx = J[b_('RHand')]; # 手首の細い輪
    q = Q[(D[:, b_('RHand')] + D[:, b_('RFore')] > .8) & (abs(Y - hx[1] - .012) < .008)]; 
    if len(q) and not (slv and slv > .9): c_ = (q.max(0) + q.min(0)) / 2; rx, rz = (q.max(0) - q.min(0))[[0, 2]] / 2 + .0025; g = torus(1, .035, 22, 5); v_ = g[0][:, [0, 2, 1]] * [rx, .03, rz]; jw((v_, g[1]), 'RHand', [c_[0], hx[1] + .012, c_[2]])
    return parts, J, mov
def paint(U, v, n): # 点の値を、模様の座標の上へなめらかに塗る
    o = np.zeros((n, n), 'f4'); T = U * n; m = v.max(1) > .02
    for t, a in zip(T[m], v[m]):
        x0, y0 = np.floor(t.min(0)).astype(int); x1, y1 = np.ceil(t.max(0)).astype(int) + 1; x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, n), min(y1, n)
        if x1 <= x0 or y1 <= y0: continue
        Yy, Xx = np.mgrid[y0:y1, x0:x1] + .5; d = (t[1, 1] - t[2, 1]) * (t[0, 0] - t[2, 0]) + (t[2, 0] - t[1, 0]) * (t[0, 1] - t[2, 1])
        if abs(d) < 1e-9: continue
        a0 = ((t[1, 1] - t[2, 1]) * (Xx - t[2, 0]) + (t[2, 0] - t[1, 0]) * (Yy - t[2, 1])) / d; a1 = ((t[2, 1] - t[0, 1]) * (Xx - t[2, 0]) + (t[0, 0] - t[2, 0]) * (Yy - t[2, 1])) / d; a2 = 1 - a0 - a1; s = (a0 > -.05) & (a1 > -.05) & (a2 > -.05); w = o[y0:y1, x0:x1]; w[s] = np.maximum(w[s], (a0 * a[0] + a1 * a[1] + a2 * a[2])[s])
    return o
def make6(key, c):
    bpy.ops.wm.read_factory_settings(use_empty=True); parts, J, mov = person6(key, c); objs, mats = [], []
    for i, p in enumerate(parts):
        o, n = tomesh(p, f'p{i}'); decimate(o, p['target'] / n); k = (p['part'], p['key']); k in mats or mats.append(k); o.data.materials.append(None); o['m'] = mats.index(k); objs.append(o)
    ms = [bpy.data.materials.new(f'm{i}') for i in range(len(mats))]
    for o in objs:
        o.data.materials.clear(); [o.data.materials.append(m) for m in ms]
        for f in o.data.polygons: f.material_index = o['m']; f.use_smooth = True
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in objs]; bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); o = objs[0]; o.data.color_attributes.new('ao', 'FLOAT_COLOR', 'CORNER'); o.data.color_attributes.active_color = o.data.color_attributes['ao']; me = o.data; co = np.empty(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('co', co); q = co.reshape(-1, 3).copy(); gi = {b_(n) for n in ('LFore', 'LHand', 'RFore', 'RHand')}; am = np.array([sum(g.weight for g in v.groups if g.group in gi) for v in me.vertices]); q[:, 0] += np.sign(q[:, 0]) * am * .32; me.vertices.foreach_set('co', q.ravel()); me.update(); o.update_tag(); bpy.context.view_layer.update(); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 40; w = bpy.data.worlds.new('w'); s.world = w; w.light_settings.distance = .22; s.render.bake.target = 'VERTEX_COLORS'; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.bake(type='AO'); me.vertices.foreach_set('co', co); me.update(); L = [dump(o, mats)]
    # 笑顔とまばたき：近い点の動きを写す
    A = np.concatenate([m[0] for m in mov]); S = np.concatenate([m[1] for m in mov]); Bk = np.concatenate([m[2] for m in mov]); kd = KDTree(len(A)); [kd.insert(v, i) for i, v in enumerate(A)]; kd.balance(); q = L[0]; q['S'] = np.zeros_like(q['P']); q['B'] = np.zeros_like(q['P'])
    face_ = np.isin(q['m'], [i for i, m in enumerate(mats) if m[1].split(':')[0] in ('hada', 'eyes') or m[1].startswith('eye')])
    for i in np.nonzero(face_)[0]:
        N = kd.find_n(q['P'][i], 3); w = np.array([1 / (d + 1e-5) for _, _, d in N]); w /= w.sum(); j = [x[1] for x in N]; q['S'][i] = w @ S[j]; q['B'][i] = w @ Bk[j]
    n = len(o.data.polygons); decimate(o, 3000 / n); L.append(dump(o, mats)); print(key, [len(q['T']) for q in L], round(L[0]['P'][:, 1].max(), 2), flush=True); return dict(J=J, lod=L, col=list(c['tint']), n=c['n'], hat=0)
def bundle6():
    cells, all_ = {}, {}
    for n in WHO6:
        if os.path.exists(f'{work}/c_{n}.pkl'): r, c = pickle.load(open(f'{work}/c_{n}.pkl', 'rb')); all_[n] = r; [cells.setdefault(k, v) for k, v in c.items()]
    A, R, W, H = pack(cells); A.save(f'{out}/cast.webp', quality=88, method=6, alpha_quality=85); head, blob = {}, b''
    for n, r in all_.items():
        ent = dict(J=np.round(r['J'], 4).tolist(), col=r['col'], hat=0, n=r['n'], lod=[])
        for q in r['lod']:
            x = 'S' in q; rec = np.zeros(len(q['P']), np.dtype([('p', '<i2', 3), ('k', '<i2'), ('n', 'i1', 3), ('a', 'u1'), ('t', '<u2', 2), ('b', 'u1', 4), ('w', 'u1', 4)] + ([('s', 'i1', 4), ('c', 'i1', 4)] if x else []))); rec['p'] = np.round(q['P'] * 10000).clip(-32767, 32767); rec['n'] = np.round(q['N'] * 127); rec['k'] = np.array([m[0] for m in q['mats']])[q['m']]; pk_ = np.array([m[0] for m in q['mats']])[q['m']]; rec['a'] = np.clip(np.where(pk_ == SKIN, .45 + .55 * q['ao'], np.where(np.array([m[1] == 'taba' for m in q['mats']])[q['m']], .75 + .25 * q['ao'], np.where(pk_ == HAIR, .30 + .70 * q['ao'], .45 + .55 * q['ao']))) * 255, 0, 255); uv = q['uv']
            rr = np.array([R[m[1]] for m in q['mats']], 'f4')[q['m']]; rec['t'][:, 0] = np.clip((rr[:, 0] + np.clip(uv[:, 0], 0, 1) * rr[:, 2]) / W * 65535, 0, 65535); rec['t'][:, 1] = np.clip((rr[:, 1] + np.clip(uv[:, 1], 0, 1) * rr[:, 3]) / H * 65535, 0, 65535)
            if x: rec['s'][:, :3] = np.round(q['S'] / .012 * 127).clip(-127, 127); rec['c'][:, :3] = np.round(q['B'] / .016 * 127).clip(-127, 127)
            o = np.argsort(-q['W'], 1)[:, :3]; w = np.take_along_axis(q['W'], o, 1); w = w / np.maximum(w.sum(1, keepdims=True), 1e-6); w = np.round(w * 255); w[:, 0] = 255 - w[:, 1:].sum(1); rec['b'][:, :3] = o; rec['w'][:, :3] = w
            u, inv = np.unique(rec, return_inverse=True); idx = inv.ravel()[q['T']].astype('<u2'); assert len(u) < 65536; ent['lod'].append([len(blob), len(u), len(blob) + u.nbytes, idx.size, int(x)]); blob += u.tobytes() + idx.tobytes(); blob += b'\0' * (-len(blob) % 4)
        head[n] = ent
    json.dump(dict(who=head, bin=[base64.b64encode(blob[i:i + 49152]).decode() for i in range(0, len(blob), 49152)]), open(f'{out}/cast.json', 'w'), separators=(',', ':')); print('大きさ', len(blob) // 1000, 'KB', os.path.getsize(f'{out}/cast.webp') // 1000, 'KB')
if __name__ == '__main__':
    if names6:
        for n in names6: t = time.time(); CELL.clear(); r = make6(n, WHO6[n]); pickle.dump((r, dict(CELL)), open(f'{work}/c_{n}.pkl', 'wb')); print(round(time.time() - t), 's', flush=True)
    else: bundle6()
