"""武器の絵（五段階×15人）を、届いた絵のまま切り抜く。 python kiru.py 絵の置き場 出す先 [id…]
 白い紙を透明にし、武器の中の白は残す。hold＝手に持つ形（まっすぐ立て、持ち手を下に）、card＝まわりのにじみごと"""
import cv2, numpy as np, sys
SRC, OUT = sys.argv[1], sys.argv[2]
B = lambda *a: ('b', a); X = lambda gx, gy, tx, ty, w: ('x', (gx, gy, tx, ty, w))  # 箱／持ち手→先と、幅
W = {
 'yuki': ('01', [B(28,72,222,420), B(250,38,508,428), B(520,25,812,428), B(826,25,1180,440), B(1192,2,1599,448)]),
 'aya': ('02', [X(33,22,412,550,82), X(302,22,742,548,84), X(592,22,1012,552,86), X(872,22,1320,552,92), X(1172,22,1598,550,92)]),
 'mayoi': ('03', [B(76,172,338,480), X(352,526,520,140,100), B(580,128,962,566), B(966,148,1232,516), B(1256,138,1592,498)]),
 'ren': ('04', [X(118,358,360,40,52), X(382,358,618,40,92), X(636,372,850,24,140), X(950,372,1176,36,190), X(1248,360,1470,20,175)]),
 'mori': ('04', [X(102,704,338,402,66), X(382,704,614,402,70), X(660,710,906,400,80), X(948,710,1200,400,84), B(1256,398,1556,738)]),
 'moku': ('05', [B(58,190,202,386), B(250,126,474,410), B(490,76,780,404), B(800,10,1150,414), B(1184,0,1599,414)]),
 'neo': ('06', [X(98,268,182,66,122), X(330,268,428,50,130), X(590,272,690,20,145), X(874,306,990,2,172), X(1220,284,1362,0,235)]),
 'matsu': ('06', [X(212,288,48,510,40), X(446,284,268,512,44), X(700,280,496,514,70), X(984,276,778,512,110), X(1352,258,1096,520,120)]),
 'machi': ('06', [X(78,750,170,532,46), X(298,750,404,524,56), X(540,752,664,510,92), X(838,752,958,506,120), X(1196,756,1310,496,190)]),
 'hoshi': ('06', [X(66,962,166,764,62), X(276,976,392,760,84), X(520,974,648,754,112), X(796,974,934,750,118), X(1110,1016,1300,744,190)]),
 'oto': ('06', [X(62,1178,172,980,48), B(260,984,442,1172), B(478,984,704,1198), B(744,974,1014,1199), B(1104,972,1599,1199)]),
 'cat': ('07', [B(40,92,210,366), B(248,86,422,360), B(484,64,684,380), X(914,28,694,426,92), X(1176,8,942,440,112)]),
 'cosmos': ('07', [X(54,800,170,532,46), X(244,822,372,500,66), X(470,844,606,478,96), X(716,848,846,440,112), X(996,846,1128,436,140)]),
 'rino': ('07', [B(20,932,240,1160), B(244,932,462,1144), B(486,928,692,1162), B(722,922,934,1172), B(972,886,1276,1214)]),
 'ena': ('07', [B(22,1302,192,1560), B(202,1280,382,1524), B(396,1256,612,1558), B(620,1240,892,1564), B(912,1240,1264,1578)]),
}
# 絵のほかの部分（犬や人の姿、となりの武器）を消す。[段, x0,y0,x1,y1]
R4 = lambda x0, y0, x1, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
NO = {'moku': [(0, R4(56,372,120,390)), (1, R4(225,346,328,500)), (2, R4(480,372,650,500)), (3, [(780,300),(862,308),(905,345),(912,392),(925,420),(925,505),(780,505)]), (4, [(1150,296),(1215,306),(1290,306),(1336,338),(1322,372),(1340,420),(1150,420)])],
      'mayoi': [(4, R4(1372,340,1552,530)), (0, R4(20,440,80,500)), (2, R4(620,470,852,570))], 'mori': [(0, R4(245,560,420,760)), (1, R4(505,560,700,760)), (2, R4(800,560,930,760)), (3, R4(1095,556,1230,760))],
      'ren': [(4, R4(1130,0,1302,262)), (4, R4(1060,0,1240,380))], 'neo': [(4, R4(1050,262,1215,520)), (4, R4(1300,262,1380,320)), (3, R4(900,272,1010,330)), (2, R4(640,276,760,330)), (2, R4(796,0,860,300)), (3, R4(1112,0,1200,330)), (3, R4(740,160,797,300)), (4, R4(1085,160,1118,300))],
      'matsu': [(i, R4(0,513,1600,800)) for i in range(5)] + [(2, R4(700,200,860,284)), (3, R4(985,200,1100,300)), (3, R4(1062,280,1200,520)), (4, R4(1190,200,1330,270)), (4, R4(1352,300,1600,520))],
      'machi': [(4, R4(1060,430,1192,536)), (4, R4(1060,430,1600,492)), (3, R4(760,430,1100,504)), (3, R4(770,640,845,760)), (2, R4(470,430,612,520))],
      'hoshi': [(i, R4(0,970,1600,1200)) for i in range(4)] + [(i, R4(0,700,1600,752)) for i in range(4)] + [(3, R4(1040,760,1110,990)), (4, R4(1112,982,1600,1200)), (4, R4(1060,740,1092,1000)), (4, R4(1060,700,1600,738))],
      'oto': [(i, R4(0,900,1600,978)) for i in range(4)] + [(3, R4(742,974,772,1000))]}
# 刀身：まん中のふくらみ、半幅、つばより先のはじまり
HA = {'aya': [(19, 17), (19, 19), (17, 30), (19, 44), (19, 24)]}
im = {}
def load(k):
    if k not in im: im[k] = cv2.imread(f'{SRC}/{k}.jpg').astype(np.float32)
    return im[k]
def alpha(c):
    """外がわの紙だけ透明に。中の白は残す"""
    mn = c.min(2); h, w = mn.shape; soft = np.clip((250 - mn) / 110, 0, 1)
    ink = (mn < 222).astype(np.uint8); ink = cv2.morphologyEx(ink, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    f = np.pad(ink, 2); m = np.zeros((h + 6, w + 6), np.uint8); cv2.floodFill(f, m, (0, 0), 2); solid = (f[2:-2, 2:-2] != 2).astype(np.uint8)
    return soft, solid
def ana(c, a, lo=60):
    """輪の中などに残った、まっ白な紙をぬく"""
    w = (c.min(2) > 246).astype(np.uint8); w = cv2.morphologyEx(w, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); n, lab, st, _ = cv2.connectedComponentsWithStats(w, connectivity=4); m = np.zeros_like(w)
    for i in range(1, n):
        if st[i, 4] > lo: m[lab == i] = 1
    m = cv2.dilate(m, np.ones((3, 3), np.uint8)); return a * (1 - cv2.GaussianBlur(m.astype(np.float32), (0, 0), 0.9))
def work(c, keep, lo=60):
    soft, solid = alpha(c); n, lab, st, _ = cv2.connectedComponentsWithStats(solid, connectivity=8)
    big = np.zeros_like(solid); order = sorted(range(1, n), key=lambda i: -st[i, 4]); top = st[order[0], 4] if order else 1
    for i in order:
        if st[i, 4] > top * 0.05: big[lab == i] = 1
    # 手に持つ形：うすいにじみは落とし、濃い所だけ
    mn = c.min(2); dark = ((mn < 196).astype(np.uint8)); dark = cv2.morphologyEx(dark, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)); f = np.pad(dark, 2); m = np.zeros((f.shape[0] + 2, f.shape[1] + 2), np.uint8); cv2.floodFill(f, m, (0, 0), 2); d = (f[2:-2, 2:-2] != 2).astype(np.uint8); d = cv2.morphologyEx(d, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); n, lab, st, _ = cv2.connectedComponentsWithStats(d, connectivity=8); h = np.zeros_like(d)
    if n > 1:
        t = st[1:, 4].max()
        for i in range(1, n):
            if st[i, 4] > t * 0.06: h[lab == i] = 1
    hs = cv2.GaussianBlur(h.astype(np.float32), (0, 0), 0.8) * keep; ca = np.maximum(soft, cv2.GaussianBlur(big.astype(np.float32), (0, 0), 0.8)) * keep
    return ana(c, hs, lo), np.maximum(ana(c, ca, lo), soft * keep * 0.0)
def rgba(c, a):
    k = np.maximum(a, 0.12)[..., None]; col = np.clip((c - (1 - k) * 255) / k, 0, 255); inside = (a > 0.96)[..., None]; col = np.where(inside, c, col); return np.dstack([col, a * 255]).astype(np.uint8)
def fit(x, w, h, base):
    a = x[..., 3]; ys, xs = np.where(a > 24); x = x[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; s = min(w / x.shape[1], h / x.shape[0]); nw, nh = max(1, round(x.shape[1] * s)), max(1, round(x.shape[0] * s))
    p = x.astype(np.float32); p[..., :3] *= p[..., 3:] / 255; p = cv2.resize(p, (nw, nh), interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_LANCZOS4); p = np.clip(p, 0, 255); q = np.maximum(p[..., 3:], 1) / 255; p[..., :3] = np.clip(p[..., :3] / q, 0, 255)
    o = np.zeros((h, w, 4), np.uint8); X0 = (w - nw) // 2; Y0 = h - nh if base else (h - nh) // 2; o[Y0:Y0 + nh, X0:X0 + nw] = p; return o
CW, CH = 256, 320
BOKASI = ('mayoi',)
def hashi(h, w, k=12):
    y, x = np.mgrid[0:h, 0:w]; d = np.minimum(np.minimum(x, w - 1 - x), np.minimum(y, h - 1 - y)) / k; return np.clip(d, 0, 1).astype(np.float32)
for id in (sys.argv[3:] or W):
    f, S = W[id]; src = load(f); H, Wd = src.shape[:2]; row_h, row_c = [], []
    for i, (k, a) in enumerate(S):
        ban = np.ones((H, Wd), np.float32)
        for j, poly in NO.get(id, []):
            if j == i: cv2.fillPoly(ban, [np.int32(poly)], 0)
            
        if id in BOKASI: # 切り口を四角く見せない。ひもや布は、先へ向かって消える
            d1 = cv2.distanceTransform((ban > 0).astype(np.uint8), cv2.DIST_L2, 5); fe = np.clip(d1 / 46, 0, 1); fe = fe * fe * (3 - 2 * fe)
        else: fe = None
        if k == 'b':
            x0, y0, x1, y1 = a; c = src[y0:y1, x0:x1]; keep = ban[y0:y1, x0:x1]; hs, ca = work(np.where(keep[..., None] > 0, c, 255), keep)
            if fe is not None: q = fe[y0:y1, x0:x1] * hashi(y1 - y0, x1 - x0); hs, ca = hs * q, ca * q
            ph, pc = rgba(c, hs), rgba(c, ca)
        else:
            gx, gy, tx, ty, w = a; L = np.hypot(tx - gx, ty - gy); u = np.array([tx - gx, ty - gy]) / L; sc = 2; m = int(w * 2 * sc); n = int(L * sc)
            # 先が上、持ち手が下。絵の左右は保つ
            r = np.array([-u[1], u[0]]); M = np.float32([[r[0] / sc, -u[0] / sc, 0], [r[1] / sc, -u[1] / sc, 0]]); M[:, 2] = [gx + u[0] * L - r[0] * w, gy + u[1] * L - r[1] * w]
            c = cv2.warpAffine(src, M, (m, n), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderValue=(255, 255, 255)); c = np.clip(c, 0, 255); kp = cv2.warpAffine(ban, M, (m, n), flags=cv2.INTER_NEAREST | cv2.WARP_INVERSE_MAP, borderValue=0); hs, ca = work(np.where(kp[..., None] > 0, c, 255), kp, 260 if id in ('aya', 'ren') else 200)
            if id in HA:
                bow, hw = HA[id][i]; yy, xx = np.mgrid[0:n, 0:m]; t = 1 - yy / n; off = np.abs(xx / sc - w - bow * 4 * t * (1 - t)); lim = np.where(t > 0.36, hw, np.where(t > 0.27, 62, 34 if i < 3 else 70)); g = np.clip((lim - off) * 0.7 + 0.5, 0, 1).astype(np.float32); _, so = alpha(c); so = cv2.GaussianBlur(so.astype(np.float32), (0, 0), 0.8); hs = so * g; wide = np.clip((np.where(t > 0.36, hw + 30, 72) - off) * 0.08, 0, 1).astype(np.float32); ca = np.maximum(ca * wide, hs)
            if fe is not None: q = hashi(n, m, 24); hs, ca = hs * q, ca * q
            ph, pc = rgba(c, hs), rgba(c, ca)
        row_h.append(fit(ph, CW, CH, k == 'x')); row_c.append(fit(pc, CW, CH, False))
    cv2.imwrite(f'{OUT}/{id}.webp', np.vstack([np.hstack(row_h), np.hstack(row_c)]), [cv2.IMWRITE_WEBP_QUALITY, 78])
