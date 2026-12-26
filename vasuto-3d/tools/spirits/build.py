"""設定画 → 骨つき・動きつきの GLB。使い方: build.py 設定画 切り抜きの置き場 出力先 [番号,番号] [png]
切り抜きは mt.py（birefnet）で作った m0.png〜m7.png"""
import sys, io, json, struct, math
import numpy as np, cv2
from scipy import sparse, ndimage
from scipy.sparse.linalg import spsolve
from spec import S, ring as ring_
def line_(p, k): c = [((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) for a, b in zip(p, p[::-1])]; return [(c[j][0] + (q[0] - c[j][0]) * k, c[j][1] + (q[1] - c[j][1]) * k) for j, q in enumerate(p)]
SRC, MAT, OUT = sys.argv[1:4]; PICK = [int(i) for i in sys.argv[4].split(',')] if len(sys.argv) > 4 else range(8); PNG = len(sys.argv) > 5
K = 1.144; M = 1 / 235; GY = 800; Q = 2.0  # 作業は設定画の2倍の細かさ
IMG = cv2.imread(SRC)
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def build(i):
    s = S[i]; x0, x1 = s['box']; x0 -= 8; x1 += 8; y0, y1 = 180, 830
    if i == 1: x1 += 0
    W, H = int((x1 - x0) * Q), int((y1 - y0) * Q); ux = lambda x: (x - x0) * Q; uy = lambda y: (y - y0) * Q
    pad = cv2.copyMakeBorder(IMG, 0, 0, 40, 40, cv2.BORDER_REPLICATE); T = np.float32([[K / Q, 0, x0 * K + 40], [0, K / Q, y0 * K]])
    im = cv2.warpAffine(pad, T, (W, H), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP).astype(np.float32); im = np.clip(im + .5 * (im - cv2.GaussianBlur(im, (0, 0), 1.6)), 0, 255)
    m = cv2.imread(f'{MAT}/m{i}.png', 0); bx0, bx1 = s['box']; mw = m.shape[1] / (bx1 - bx0); mh = m.shape[0] / 650
    mat = cv2.warpAffine(m, np.float32([[mw / Q, 0, (x0 - bx0) * mw], [0, mh / Q, 0]]), (W, H), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP).astype(np.float32) / 255
    def poly(p, f=1.2): a = np.zeros((H, W), np.uint8); cv2.fillPoly(a, [np.int32([[ux(x) * 8, uy(y) * 8] for x, y in p])], 255, cv2.LINE_AA, 3); return cv2.GaussianBlur(a, (0, 0), f).astype(np.float32) / 255
    # 背景との色の差。細い線や針葉を抜く
    bg = cv2.resize(cv2.medianBlur(cv2.resize(im, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA).clip(0, 255).astype(np.uint8), 41), (W, H)).astype(np.float32); diff = np.abs(im - bg).max(2); lum = im.max(2) - bg.max(2)
    keyA = np.maximum(sm(7, 24, cv2.GaussianBlur(diff, (0, 0), 1.1)), 0); keyB = sm(4, 20, cv2.GaussianBlur(lum, (0, 0), .8))
    lim = poly(s['limit'], 7); al = mat * lim
    if i == 2: al = np.maximum(al, np.maximum(poly(s['solid'], 3), poly([(540, 600), (690, 600), (668, 680), (712, 720), (725, 775), (700, 797), (640, 797), (660, 740), (590, 690), (565, 640)], 6) * .95) * lim)
    if s.get('fade'): yy = np.arange(H)[:, None] / Q + y0; nz = cv2.GaussianBlur(np.random.default_rng(40 + i).random((H, W)).astype(np.float32), (0, 0), sigmaX=5, sigmaY=26); nz = np.clip((nz - nz.mean()) / nz.std() * .24 + .5, .03, .97); al *= 1 - sm(-.16, .16, sm(s['fade'][0] - 25, s['fade'][1], yy) * 1.12 - nz)
    body = im.copy(); hole = np.zeros((H, W), np.float32); parts = []
    for p in s['parts']:
        a = poly(p['poly']); k = p.get('key'); e = a
        if k == 1: e = a * np.maximum(keyA, mat * .9 if p['n'].startswith(('hari', 'fusa')) is False else 0)
        if p['n'].startswith('hari'): e = a * np.maximum(sm(95, 150, im.max(2)), poly(line_(p['poly'], .45), .8))
        if k == 2: e = a * keyB
        if p['n'].startswith('neon'): e = a * sm(70, 120, cv2.GaussianBlur(im.max(2), (0, 0), 1.5))
        parts.append([p, e, im.copy()])
        d = np.maximum(hole, (cv2.dilate(e, np.ones((7, 7))) > .15).astype(np.float32)); hole = d
    # 部品の下の体を塗りつないで埋める。体の外の部品は体から外す
    small = lambda a, f, it=cv2.INTER_AREA: cv2.resize(a, None, fx=f, fy=f, interpolation=it)
    def fill(img, h, r=5): g = cv2.inpaint(small(img, .5).clip(0, 255).astype(np.uint8), (small(h, .5) > .05).astype(np.uint8) * 255, r, cv2.INPAINT_TELEA); g = cv2.resize(g, (W, H), interpolation=cv2.INTER_CUBIC).astype(np.float32); w = cv2.GaussianBlur(h, (0, 0), 2)[..., None]; return img * (1 - w) + g * w
    body = fill(body, hole)
    for q in parts:
        if q[0]['n'] == 'dial': h = sum(cv2.dilate(r[1], np.ones((5, 5))) for r in parts if r[0]['n'].startswith('hari')).clip(0, 1); q[2] = fill(im, h, 4)
        if q[0]['n'] == 'gaku': h = sum(r[1] for r in parts if r[0]['n'].startswith('te')).clip(0, 1); q[2] = fill(im, h * (q[1] > .3), 4)
        q[0]['_in'] = float((al * q[1]).sum() / max(q[1].sum(), 1))
    core = cv2.morphologyEx((al > .3).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9)))
    for p, e, _ in parts:
        inside = ndimage.binary_fill_holes(core | 0) if p['at'] != 'root' else core
        if p['at'] in ('root',) or p['n'] in ('kippu', 'seiza', 'matsu', 'matsu2', 'matsu3', 'ito', 'gosen2', 'fude1', 'fude2', 'fusa', 'kakera1') or p['n'].startswith('ha') and i == 6:
            near = cv2.erode(core, np.ones((25, 25))); al = al * (1 - cv2.dilate(e, np.ones((5, 5))) * (1 - near))
        elif p['n'] in ('dial', 'suzu', 'tokei', 'akari', 'men', 'onpu0', 'gaku') or p['n'].startswith(('ie', 'hoshi')): al = np.maximum(al, e * (1 if p['n'] not in ('gaku',) else 0) * inside)
    if i == 6: al = np.maximum(al, poly(ring_(s['vortex'][0], 118), 9))
    if i == 7: al *= 1 - poly([(1835, 235), (1960, 235), (1960, 372), (1918, 372), (1895, 350), (1870, 345), (1840, 330)], 3) * (1 - poly([(1840,365),(1842,305),(1880,300),(1912,318),(1925,372)], 3))
    # 飛び地を消す
    lab, n = ndimage.label(al > .12); sz = ndimage.sum(al > .12, lab, range(1, n + 1)); keep = np.isin(lab, [j + 1 for j, z in enumerate(sz) if z > (120 if i == 6 else .04 * max(sz))]); al = al * cv2.GaussianBlur(keep.astype(np.float32), (0, 0), 1)
    # 背中。顔の闇と飾りを布で埋め、暗く落とす
    b = body.copy(); hb = sum((poly(q, 3) for q in s['back']), np.zeros((H, W), np.float32)).clip(0, 1); f8 = small(b * al[..., None], .125); w8 = small(al, .125) * (1 - small(hb, .125)) * np.exp(-np.maximum(small(b, .125).max(2) - 90, 0) / 25); f8 = small(b, .125) * w8[..., None]
    g = cv2.GaussianBlur(f8, (0, 0), 7) / np.maximum(cv2.GaussianBlur(w8, (0, 0), 7), 1e-3)[..., None]; g = cv2.resize(g, (W, H), interpolation=cv2.INTER_CUBIC); hb = cv2.GaussianBlur(hb, (0, 0), 7)[..., None]
    fold = (cv2.GaussianBlur(np.random.default_rng(i).normal(0, 1, (H, W)).astype(np.float32), (0, 0), sigmaX=4, sigmaY=70)); fold /= fold.std(); sh = int(150 * Q); lb = cv2.GaussianBlur(b.mean(2), (0, 0), 1); lb = np.where(al > .5, lb, np.nan); src = np.full((H, W), np.nan, np.float32); src[:-sh] = lb[sh:]; alt = np.nan_to_num(src, nan=float(np.nanmean(lb))).astype(np.float32); det = np.clip(alt / np.maximum(cv2.GaussianBlur(alt, (0, 0), 16), 4), .6, 1.7); back = (b * (1 - hb) + g * (1 + .05 * fold[..., None]) * det[..., None] * hb) * (.95 if s.get('stone') else .8)
    # ふくらみ
    def inflate(a, thr=.3, c=4):
        q = small(a, 1 / c); mk = q > thr; ix = -np.ones(mk.shape, int); n = mk.sum(); ix[mk] = np.arange(n); r, cc = np.nonzero(mk); L = [np.full(n, 4.)]; R = [np.arange(n)]; C = [np.arange(n)]
        for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)):
            y, x = r + dy, cc + dx; ok = (y >= 0) & (y < mk.shape[0]) & (x >= 0) & (x < mk.shape[1]); o = np.where(ok, ix[y.clip(0, mk.shape[0] - 1), x.clip(0, mk.shape[1] - 1)], -1); k = o >= 0; R.append(np.arange(n)[k]); C.append(o[k]); L.append(np.full(k.sum(), -1.))
        u = np.zeros(mk.shape); u[mk] = spsolve(sparse.csr_matrix((np.concatenate(L), (np.concatenate(R), np.concatenate(C))), (n, n)), np.full(n, 2.)); return cv2.resize(np.sqrt(np.maximum(u, 0)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC).clip(0) * c / Q * M
    full = ndimage.binary_fill_holes(cv2.morphologyEx((al > .3).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((15, 15)))).astype(np.float32); z = cv2.GaussianBlur(inflate(full) * s['depth'], (0, 0), 3)
    g1 = cv2.GaussianBlur(body.mean(2), (0, 0), 3) - cv2.GaussianBlur(body.mean(2), (0, 0), 22); zf = z + np.clip(g1 / 255, -.18, .18) * (.42 if s.get('stone') else .22) * sm(0, .1, z)
    zb = -z * .85
    # 横から見た姿勢。頭は少し前へ、背は丸く、裾はうしろへ流れる
    yy = np.arange(H)[:, None] / Q + y0; bend = 0 if s.get('stone') or s.get('vortex') else (np.interp(yy, [230, 330, 430, 540, 640, 720, 800], [.13, .10, -.01, -.05, 0, -.03, -.2]).astype(np.float32)); bend = cv2.GaussianBlur(np.broadcast_to(bend, (H, W)).astype(np.float32).copy(), (0, 0), 25) if s.get('fade') and i != 6 else 0
    zf = zf + bend; zb = zb + bend
    for q, d in s['hollow']: zf = zf - cv2.GaussianBlur(poly(q, 4), (0, 0), 3) * d
    if s.get('vortex'):  # 渦。まわりが手前、中心ほど奥へ落ちる
        (cx, cy), R0 = s['vortex']; yy, xx = np.mgrid[0:H, 0:W]; r = np.hypot(xx / Q + x0 - cx, yy / Q + y0 - cy) / R0; k = 1 - sm(.95, 1.35, r) * 1.0; fn = np.where(r < 1.4, .16 * np.exp(-((r - .82) / .22) ** 2) - .62 * (1 - sm(.12, .78, r)), 0); low = sm(1.0, 1.4, r) * (yy / Q + y0 > cy); zf = z * .8 * low + fn * k; zb = zf - .05 - z * .7 * low
    # 骨
    mx, my = s['mid']; BN = [('root', None, (mx, GY)), ('waist', 'root', (mx, 640)), ('tail', 'waist', (mx, 720)), ('chest', 'waist', (mx, 520)), ('head', 'chest', (mx, 390))]
    if i == 6: BN = [('root', None, (mx, GY)), ('waist', 'root', (mx, 640)), ('tail', 'waist', (mx, 720)), ('chest', 'waist', s['vortex'][0]), ('head', 'chest', s['vortex'][0]), ('oku', 'chest', s['vortex'][0])]
    for n, (pv, _) in s['arms'].items(): BN.append((n, 'chest', pv))
    PV = {}
    for p, e, _ in parts:
        yy, xx = np.nonzero(e > .3); c = p.get('pivot') or ((xx.mean() / Q + x0, yy.mean() / Q + y0) if len(xx) else s['mid']); PV[p['n']] = c; BN.append((p['n'], p['at'], c))
    for k in range(6): BN.append((f'hikari{k}', None, (mx, 600 - k * 50)))
    names = [b[0] for b in BN]; idx = {n: k for k, n in enumerate(names)}; depthOf = {}
    # 絵を一枚に並べる
    TW = 1024; tiles = [('body', body, al, 1.0), ('back', back, al, .5)] + [(p['n'], q, e, 1.0) for p, e, q in parts]; rects = []
    for n, q, e, f in tiles:
        yy, xx = np.nonzero(e > .02)
        if len(xx) < 6: continue
        a0, a1, c0, c1 = max(yy.min() - 5, 0), min(yy.max() + 6, H), max(xx.min() - 5, 0), min(xx.max() + 6, W); rects.append([n, q, e, f * (.78 if n == 'body' else .78), a0, a1, c0, c1])
    order = sorted(rects, key=lambda r: -(r[5] - r[4]) * r[3])
    while True:
        px = py = sh = 0; pos = {}; ok = True
        for r in order:
            w, h = int((r[7] - r[6]) * r[3]) + 4, int((r[5] - r[4]) * r[3]) + 4
            if px + w > TW: px = 0; py += sh; sh = 0
            pos[r[0]] = (px + 2, py + 2); px += w; sh = max(sh, h)
        TH = py + sh + 12
        if TH <= 1024: break
        for r in order: r[3] *= .96
    TH = 1024; tex = np.zeros((TH, TW, 4), np.float32); UV = {}
    GL = {p['n']: p.get('glow', 0) for p, _, _ in parts}
    for n, q, e, f, a0, a1, c0, c1 in order:
        w, h = int((c1 - c0) * f), int((a1 - a0) * f); X, Y = pos[n]; e8 = (e > .5).astype(np.uint8); pre = q[a0:a1, c0:c1]; al_ = e[a0:a1, c0:c1]
        blur = cv2.GaussianBlur(pre * (al_ ** 2)[..., None], (0, 0), 5) / np.maximum(cv2.GaussianBlur(al_ ** 2, (0, 0), 5), 1e-3)[..., None]; k = sm(.25, .8, al_)[..., None]; pre = pre * k + blur * (1 - k)  # 縁に背景の色を残さない
        tex[Y:Y + h, X:X + w, :3] = cv2.resize(pre, (w, h), interpolation=cv2.INTER_AREA); tex[Y:Y + h, X:X + w, 3] = cv2.resize(al_, (w, h), interpolation=cv2.INTER_AREA) * 255; UV[n] = (X - c0 * f, Y - a0 * f, f)
    tex[-10:, -10:] = (150, 205, 255, 255)
    # 面
    V, N, U, J, WT, E, F = [], [], [], [], [], [], []
    def sheet(name, e, zz, step, flip, bones, tile, glow, back=False):
        st = step * Q; gw, gh = int(math.ceil(W / st)), int(math.ceil(H / st)); gx, gy = np.meshgrid(np.arange(gw + 1) * st, np.arange(gh + 1) * st); cov = cv2.dilate(e, np.ones((5, 5))); base = len(np.concatenate(V)) if V else 0
        cell = np.array([[cov[int(y * st):int((y + 1) * st) + 1, int(x * st):int((x + 1) * st) + 1].max(initial=0) > .1 for x in range(gw)] for y in range(gh)])
        use = np.zeros((gh + 1, gw + 1), bool); use[:-1, :-1] |= cell; use[1:, :-1] |= cell; use[:-1, 1:] |= cell; use[1:, 1:] |= cell; ix = -np.ones(use.shape, int); ix[use] = np.arange(use.sum()) + base; X, Y = gx[use], gy[use]
        smp = lambda a: ndimage.map_coordinates(a, [Y.clip(0, H - 1), X.clip(0, W - 1)], order=1); zz_ = smp(zz); dx = ndimage.map_coordinates(ndimage.gaussian_filter1d(zz, 3, axis=1, order=1), [Y.clip(0, H - 1), X.clip(0, W - 1)], order=1) * Q / M; dy = ndimage.map_coordinates(ndimage.gaussian_filter1d(zz, 3, axis=0, order=1), [Y.clip(0, H - 1), X.clip(0, W - 1)], order=1) * Q / M
        nn = np.stack([-dx, dy, np.ones_like(dx)], 1); nn /= np.linalg.norm(nn, axis=1)[:, None]; nn = -nn if flip else nn
        vx, vy = X / Q + x0, Y / Q + y0; V.append(np.stack([(vx - mx) * M, (GY - vy) * M, zz_], 1)); N.append(nn); ox, oy, f = UV[tile]; U.append(np.stack([(X * f + ox) / TW, (Y * f + oy) / TH], 1)); j, w = bones(vx, vy); J.append(j); WT.append(w); E.append(np.full(len(X), glow))
        r, c = np.nonzero(cell); a, b_, d, e_ = ix[r, c], ix[r, c + 1], ix[r + 1, c], ix[r + 1, c + 1]; t = np.concatenate([np.stack([a, d, b_], 1), np.stack([b_, d, e_], 1)]); F.append(t[:, ::-1] if flip else t)
    armW = {n: cv2.GaussianBlur(poly(q, 2), (0, 0), 9) for n, (_, q) in s['arms'].items()}
    def skin(vx, vy):
        w = np.zeros((len(vx), 4)); j = np.zeros((len(vx), 4), int); ys = [760, 655, 540, 395] if i != 6 else [760, 660, 570, 420]; ks = ['tail', 'waist', 'chest', 'head']; hw = np.zeros((len(vx), 4))
        for k in range(4):
            up = ys[k + 1] if k < 3 else -1e9; dn = ys[k - 1] if k else 1e9; hw[:, k] = np.minimum(1 if k == 3 else (vy - up) / (ys[k] - up), 1) if False else 0
        t = np.interp(-vy, [-y for y in ys], [0, 1, 2, 3]); a = np.floor(t).astype(int).clip(0, 2); f = t - a; f = f * f * (3 - 2 * f); j[:, 0] = [idx[ks[k]] for k in a]; j[:, 1] = [idx[ks[k + 1]] for k in a]; w[:, 0] = 1 - f; w[:, 1] = f
        for n, q in armW.items():
            v = ndimage.map_coordinates(q, [((vy - y0) * Q).clip(0, H - 1), ((vx - x0) * Q).clip(0, W - 1)], order=1); b2 = v > w[:, 3]; j[b2, 3] = idx[n]; w[b2, 3] = v[b2]
        w[:, :2] *= (1 - w[:, 3])[:, None]; return j, w
    rigid = lambda n: (lambda vx, vy: (np.tile([idx[n], 0, 0, 0], (len(vx), 1)), np.tile([1., 0, 0, 0], (len(vx), 1))))
    arm3 = sum(armW.values()) if armW else 0
    if len(s['arms']): zf = zf + np.clip(arm3, 0, 1) * .09
    sheet('body', al, zf, 6.5 if i != 6 else 6, False, skin, 'body', 0); sheet('back', al, zb, 11, True, skin, 'back', 0)
    # 前と後ろの縁をつなぐ帯。横から見ても継ぎ目が開かない
    def wall(al, zf, zb, skin, tile, glow, inn=7, fat=.035, dens=13, R_=4):
     cs, _ = cv2.findContours((cv2.GaussianBlur(al, (0, 0), 1.5) > .42).astype(np.uint8), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE); sd = cv2.GaussianBlur(al, (0, 0), 5); sx, sy = cv2.Sobel(sd, cv2.CV_32F, 1, 0), cv2.Sobel(sd, cv2.CV_32F, 0, 1); ox, oy, f = UV[tile]
     at_ = lambda a, X, Y: ndimage.map_coordinates(a, [Y.clip(0, H - 1), X.clip(0, W - 1)], order=1)
     for c in cs:
        c = c[:, 0].astype(float); n = len(c)
        if n < 60: continue
        m_ = max(6, n // dens); q = c[(np.arange(m_) * n // m_)]; X, Y = q[:, 0], q[:, 1]; g = np.stack([-at_(sx, X, Y), -at_(sy, X, Y)], 1); g /= np.maximum(np.linalg.norm(g, axis=1), 1e-5)[:, None]; za, zc_ = at_(zf, X, Y), at_(zb, X, Y); base = sum(map(len, V))
        for r in range(R_ + 1):
            u = r / R_; b_ = np.sin(u * math.pi) * np.minimum(fat, (za - zc_) * .22); vx, vy = X / Q + x0, Y / Q + y0; V.append(np.stack([(vx - mx) * M + g[:, 0] * b_, (GY - vy) * M - g[:, 1] * b_, za + (zc_ - za) * u], 1)); nn = np.stack([g[:, 0], -g[:, 1], np.full(m_, .9 * (1 - 2 * u))], 1); N.append(nn / np.linalg.norm(nn, axis=1)[:, None])
            ix_, iy_ = X - g[:, 0] * (inn + inn * 2 * u), Y - g[:, 1] * (inn + inn * 2 * u); bad = at_(al, ix_, iy_) < .7; ix_ = np.where(bad, X - g[:, 0] * 5, ix_); iy_ = np.where(bad, Y - g[:, 1] * 5, iy_); U.append(np.stack([(ix_ * f + ox) / TW, (iy_ * f + oy) / TH], 1)); j, w = skin(vx, vy); J.append(j); WT.append(w); E.append(np.full(m_, glow))
        a = np.arange(m_); b_ = (a + 1) % m_
        for r in range(R_): p0, p1 = base + r * m_, base + (r + 1) * m_; t = np.concatenate([np.stack([p0 + a, p1 + a, p0 + b_], 1), np.stack([p0 + b_, p1 + a, p1 + b_], 1)]); F.append(t)
    wall(al, zf, zb, skin, 'body', 0, dens=26 if i == 6 else 13, R_=2 if i == 6 else 4)
    zc = lambda n: ndimage.map_coordinates(cv2.GaussianBlur(zf, (0, 0), 6), [[np.clip((PV[n][1] - y0) * Q, 0, H - 1)], [np.clip((PV[n][0] - x0) * Q, 0, W - 1)]], order=1)[0]; base = {}
    for p, e, _ in parts:
        n = p['n']
        if n not in UV: continue
        ins = zf[e > .4]; b0 = 0 if p['at'] == 'root' else base.get(p.get('under') or p['at'], None)
        if b0 is None: b0 = float(np.percentile(ins, 80 if n not in ('gaku',) else 88)) if len(ins) and p['_in'] > .5 and p['z'] >= 0 else (float(np.percentile(ins, 90)) if len(ins) and p['z'] > 0 else 0)
        z0 = b0 + p['z']; base[n] = z0
        if n == 'mon': z0 = -.40; base[n] = z0
        if p.get('wrap'):  # 五線は体のまわりを巻く
            yy, xx = np.mgrid[0:H, 0:W]; d = np.clip(1 - ((xx / Q + x0 - mx) / 125) ** 2, 0, 1); zz = np.sqrt(d) * .42 + .02; tk = .008
            sheet(n, e, zz + tk, 5, False, rigid(n), n, p.get('glow', 0)); sheet(n, e, zz - tk, 9, True, rigid(n), n, p.get('glow', 0)); continue
        thin = p['t'] < .02 or p.get('key') == 2; dome = np.minimum(inflate(cv2.GaussianBlur(e, (0, 0), 1), .3, 2) * 1.0, p['t']) if not thin else np.full((H, W), p['t'] / 2, np.float32); dome = cv2.GaussianBlur(dome, (0, 0), 2)
        if n == 'men': g2 = cv2.GaussianBlur(im.mean(2), (0, 0), 3) - cv2.GaussianBlur(im.mean(2), (0, 0), 14); dome = dome * .8 + inflate(e, .3, 2) * .35 + np.clip(g2 / 255, -.12, .12) * .22 * sm(0, .04, dome)
        if n.startswith('ie'): g2 = cv2.GaussianBlur(im.mean(2), (0, 0), 1.5) - cv2.GaussianBlur(im.mean(2), (0, 0), 9); dome = dome + np.clip(-g2 / 255, -.1, .1) * .15 * sm(0, .04, dome)
        A_ = float((e > .2).sum()) / Q / Q; st = float(np.clip(math.sqrt(A_ / 70), 2.2, 9)) if n not in ('men', 'tsuki') else 4
        if p.get('key'): st = max(st, 5)
        sheet(n, e, z0 + dome, st, False, rigid(n), n, p.get('glow', 0)); sheet(n, e, z0 - dome * (.6 if not thin else 1), st * (1.4 if not thin else 1), True, rigid(n), n, p.get('glow', 0))
        if not thin and not p.get('key') and not n.startswith(('neon', 'hoshi', 'te')): wall(e, z0 + dome, z0 - dome * .6, rigid(n), n, p.get('glow', 0), 4, .012, 12 if n in ('gaku', 'tsuki', 'men') else 16, 2)
    # 光の粒
    rg = np.random.default_rng(7 + i); base_ = len(np.concatenate(V)); mv, mn, mj, mf = [], [], [], []
    for k in range(60):
        c = np.array([rg.normal(0, .26), rg.uniform(.15, 2.1), rg.normal(0, .16)]); r = rg.uniform(.012, .03); o = np.array([[1, 0, 0], [-1, 0, 0], [0, 1.3, 0], [0, -1.3, 0], [0, 0, 1], [0, 0, -1]]); q = len(mv) * 6 + base_; mv.append(c + o * r); mn.append(o / np.linalg.norm(o, axis=1)[:, None]); mj.append(np.tile([idx[f'hikari{k % 6}'], 0, 0, 0], (6, 1))); mf.append(np.array([[0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4], [2, 0, 5], [1, 2, 5], [3, 1, 5], [0, 3, 5]]) + q)
    mv = np.concatenate(mv); V.append(mv); N.append(np.concatenate(mn)); U.append(np.tile([(TW - 5) / TW, (TH - 5) / TH], (len(mv), 1))); J.append(np.concatenate(mj)); WT.append(np.tile([1., 0, 0, 0], (len(mv), 1))); E.append(np.full(len(mv), 3.)); F.append(np.concatenate(mf))
    V, N, U, J, WT, E, F = map(np.concatenate, (V, N, U, J, WT, E, F)); WT = WT / WT.sum(1, keepdims=True); BZ = {n: base.get(n, 0) for n in names}
    P3 = {n: np.array([(c[0] - mx) * M, (GY - c[1]) * M, BZ[n]]) for n, _, c in BN}; 
    if i == 6: P3['oku'][2] = -.4
    par = {n: p for n, p, _ in BN}
    from motion import clips
    anim = clips(s, i, names, par, P3)
    write(s, i, V, N, U, J, WT, E, F, names, par, P3, anim, tex)
def write(s, i, V, N, U, J, WT, E, F, names, par, P3, anim, tex):
    buf = bytearray(); bv, ac = [], []
    def put(a, ct, ty, tgt=None, norm=False, mm=False):
        while len(buf) % 4: buf.append(0)
        o = len(buf); buf.extend(a.tobytes()); v = dict(buffer=0, byteOffset=o, byteLength=a.nbytes)
        if tgt: v['target'] = tgt
        bv.append(v); q = dict(bufferView=len(bv) - 1, componentType=ct, count=len(a), type=ty)
        if norm: q['normalized'] = True
        if mm: q['min'] = [float(x) for x in np.atleast_1d(a.min(0))]; q['max'] = [float(x) for x in np.atleast_1d(a.max(0))]
        ac.append(q); return len(ac) - 1
    w8 = np.round(WT * 255).astype(int); w8[np.arange(len(w8)), w8.argmax(1)] += 255 - w8.sum(1); n8 = np.concatenate([np.round(N * 127), np.zeros((len(N), 1))], 1).astype(np.int8); col = np.concatenate([np.round(np.clip(E / 4, 0, 1) * 255)[:, None].repeat(3, 1), np.full((len(E), 1), 255)], 1).astype(np.uint8)
    at = dict(POSITION=put(V.astype('<f4'), 5126, 'VEC3', 34962, mm=True), NORMAL=put(n8, 5120, 'VEC4', 34962, True) , TEXCOORD_0=put(np.round(U.clip(0, 1) * 65535).astype('<u2'), 5123, 'VEC2', 34962, True), JOINTS_0=put(J.astype(np.uint8), 5121, 'VEC4', 34962), WEIGHTS_0=put(w8.astype(np.uint8), 5121, 'VEC4', 34962, True), _GLOW=put(col, 5121, 'VEC4', 34962, True))
    ac[at['NORMAL']]['type'] = 'VEC3'; bv[ac[at['NORMAL']]['bufferView']]['byteStride'] = 4
    if len(V) > 65535: raise SystemExit('点が多すぎる')
    ind = put(F.astype('<u2').reshape(-1), 5123, 'SCALAR', 34963); nodes = [dict(name=f'{s["id"]}', mesh=0, skin=0)]; k0 = 1
    for n in names: q = P3[n] - (P3[par[n]] if par[n] else 0); nodes.append(dict(name=n, translation=[float(x) for x in q], **({'scale': [1e-4] * 3} if n.startswith('hikari') else {})))
    for j, n in enumerate(names):
        c = [k0 + a for a, m in enumerate(names) if par[m] == n]
        if c: nodes[k0 + j]['children'] = c
    ibm = np.stack([np.array([[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [*(-P3[n]), 1]], '<f4').reshape(-1) for n in names]); im_ = put(ibm.astype('<f4'), 5126, 'MAT4'); AN = []
    for nm, (tm, tr) in anim.items():
        ch, sa = [], []; ti = put(tm.astype('<f4'), 5126, 'SCALAR', mm=True)
        for (n, path), a in tr.items(): sa.append(dict(input=ti, output=put(a.astype('<f4'), 5126, 'VEC4' if path == 'rotation' else 'VEC3'), interpolation='LINEAR')); ch.append(dict(sampler=len(sa) - 1, target=dict(node=k0 + names.index(n), path=path)))
        AN.append(dict(name=nm, channels=ch, samplers=sa))
    from PIL import Image
    rgb = np.clip(tex, 0, 255).astype(np.uint8)[:, :, [2, 1, 0, 3]]; o = io.BytesIO(); I = Image.fromarray(rgb); I.save(o, 'PNG', optimize=True) if PNG else I.save(o, 'WEBP', quality=88, alpha_quality=80, method=6, exact=True); o = o.getvalue()
    while len(buf) % 4: buf.append(0)
    bv.append(dict(buffer=0, byteOffset=len(buf), byteLength=len(o))); buf.extend(o)
    while len(buf) % 4: buf.append(0)
    tx = dict(sampler=0, source=0) if PNG else dict(sampler=0, extensions=dict(EXT_texture_webp=dict(source=0)))
    J_ = dict(asset=dict(version='2.0', generator='VASUTO'), scene=0, scenes=[dict(name=s['name'], nodes=[0] + [k0 + j for j, n in enumerate(names) if par[n] is None])], nodes=nodes, meshes=[dict(name=s['name'], primitives=[dict(attributes=at, indices=ind, material=0)])], skins=[dict(joints=[k0 + j for j in range(len(names))], inverseBindMatrices=im_)],
      materials=[dict(name=s['name'], pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicFactor=0, roughnessFactor=.9), emissiveTexture=dict(index=0), emissiveFactor=[.75] * 3, alphaMode='MASK', alphaCutoff=.42)], textures=[tx], images=[dict(bufferView=len(bv) - 1, mimeType='image/png' if PNG else 'image/webp')], samplers=[dict(magFilter=9729, minFilter=9987, wrapS=33071, wrapT=33071)],
      animations=AN, accessors=ac, bufferViews=bv, buffers=[dict(byteLength=len(buf))], extras=dict(name=s['name']))
    if not PNG: J_['extensionsUsed'] = J_['extensionsRequired'] = ['EXT_texture_webp']
    j = json.dumps(J_, ensure_ascii=False, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    with open(f'{OUT}/{s["id"]}.glb', 'wb') as f: f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(buf)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(buf), b'BIN\0') + bytes(buf))
    print(s['id'], '点', len(V), '面', len(F), '骨', len(names), f'絵{len(o)//1024}KB 計{(len(j)+len(buf))//1024}KB', flush=True)
for i in PICK: build(i)
