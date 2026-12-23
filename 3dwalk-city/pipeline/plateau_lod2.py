"""PLATEAU（広島市 2024年度）のLOD2から、建物の実際の形と、壁の写真から測った色を取り出す。
    python3 plateau_lod2.py GML_DIR IMAGE_DIR OUT.json
写真そのものは出力しない（実在の看板が写っているため）。GML_DIR は fetch_plateau.py、IMAGE_DIR は fetch_plateau.py の --images で作る。
出力: [{g:外形, w:[x0,z0,x1,z1,下0,下1,上0,上1,...], f:[[x,y,z,...],...], c:[r,g,b](0-1, 線形), s:窓の並びの型}]"""
import re, glob, math, json, sys
import numpy as np, shapely, cv2
from shapely.geometry import Polygon, Point, box
LON0, LAT0 = 132.4634, 34.3914
KX, KZ = 111320 * math.cos(math.radians(LAT0)), 110930
VIEW = box(-250, -285, 235, 245).buffer(130, join_style=2)

def ring(s):
    a = np.array(s.split(), float).reshape(-1, 3)
    return np.c_[(a[:, 1] - LON0) * KX, a[:, 2], -(a[:, 0] - LAT0) * KZ][:-1]

def height(P, x, z):                        # 屋根の面の、その位置での高さ
    a = P['pl']; return a[0] * x + a[1] * z + a[2]

def shape(S):
    """屋根の面を地面まで下ろした立体として組み直す（隣の面に隠れる壁は省く）"""
    R = []
    base = min(r[0][0][:, 1].min() for _, r in S)
    for k, r in S:
        if k != 'Roof': continue
        a = r[0][0].copy(); a[:, 1] -= base
        g = Polygon(a[:, [0, 2]])
        if not g.is_valid: g = g.buffer(0)
        if g.geom_type != 'Polygon' or g.area < .8: continue
        A = np.c_[a[:, 0], a[:, 2], np.ones(len(a))]
        m = a.mean(0); pl = np.linalg.lstsq(A - [m[0], m[2], 0], a[:, 1], rcond=None)[0]
        if math.hypot(pl[0], pl[1]) > 3: continue
        pl = np.array([pl[0], pl[1], pl[2] - pl[0] * m[0] - pl[1] * m[2]])
        g = shapely.geometry.polygon.orient(g.simplify(.12), 1)
        R.append({'g': g, 'pl': pl, 'top': a[:, 1].max()})
    if not R: return None
    walls, faces = [], []
    T = shapely.STRtree([p['g'] for p in R])
    for p in R:
        c = np.array(p['g'].exterior.coords)
        faces.append([round(float(v), 2) for x, z in c[:-1] for v in (x, height(p, x, z), z)])
        rings = [c] + [np.array(i.coords) for i in p['g'].interiors]
        for c in rings:
            for (x0, z0), (x1, z1) in zip(c[:-1], c[1:]):
                L = math.hypot(x1 - x0, z1 - z0)
                if L < .08: continue
                n = max(1, min(6, round(L / 3))); seg = []
                nx, nz = (z1 - z0) / L, -(x1 - x0) / L       # 外向き
                for i in range(n):                             # 区間ごとに、外側に接する面の高さを調べる
                    t = (i + .5) / n; x, z = x0 + (x1 - x0) * t + nx * .2, z0 + (z1 - z0) * t + nz * .2; q = Point(x, z)
                    lo = max([height(R[j], x, z) for j in T.query(q) if R[j] is not p and R[j]['g'].contains(q)], default=0)
                    seg.append(max(0, lo))
                i = 0
                while i < n:
                    j = i
                    while j + 1 < n and abs(seg[j + 1] - seg[i]) < .3: j += 1
                    a, b = i / n, (j + 1) / n; X = [x0 + (x1 - x0) * a, z0 + (z1 - z0) * a, x0 + (x1 - x0) * b, z0 + (z1 - z0) * b]
                    t0, t1 = height(p, X[0], X[1]), height(p, X[2], X[3]); lo = min(seg[i:j + 1])
                    if max(t0, t1) - lo > .15: walls.append([round(float(v), 2) for v in (*X, min(lo, t0), min(lo, t1), t0, t1)])
                    i = j + 1
    u = shapely.unary_union([p['g'].buffer(.06, join_style=2) for p in R]).buffer(-.06, join_style=2)
    u = max(getattr(u, 'geoms', [u]), key=lambda v: v.area).simplify(.15)
    return u, walls, faces, max(p['top'] for p in R)

IM = {}
def photo(S, imdir):
    """壁の写真から、色（中央値）と窓の並び（横帯・縦割り）を測る"""
    px, hv = [], []
    for k, r in S:
        a, tc = r[0]
        if k != 'Wall' or tc is None or np.ptp(a[:, 1]) < 5: continue
        if tc[0] not in IM: IM[tc[0]] = cv2.imread(f'{imdir}/{tc[0]}')
        im = IM[tc[0]]
        if im is None: continue
        h, w = im.shape[:2]; q = np.c_[tc[1][:, 0] * w, (1 - tc[1][:, 1]) * h].astype(np.int32)
        x0, y0 = np.maximum(q.min(0), 0); x1, y1 = q.max(0) + 1
        if x1 - x0 < 6 or y1 - y0 < 10: continue
        m = np.zeros((y1 - y0, x1 - x0), np.uint8); cv2.fillPoly(m, [q - [x0, y0]], 1); c = im[y0:y1, x0:x1]
        m = m[:c.shape[0], :c.shape[1]]
        f = (np.ptp(c.astype(int), 2) < 4) & (np.abs(c.mean(2) - 62) < 4) | (np.ptp(c.astype(int), 2) < 4) & (np.abs(c.mean(2) - 92) < 4)   # 撮れていない灰色
        ok = (m > 0) & ~f
        if ok.sum() < 60 or ok.mean() < .3: continue
        px.append(c[ok][:: max(1, ok.sum() // 4000)]); g = cv2.GaussianBlur(cv2.cvtColor(c, 6), (3, 3), 0).astype(float)
        hv.append((np.abs(np.diff(g, axis=0))[ok[1:]].mean(), np.abs(np.diff(g, axis=1))[ok[:, 1:]].mean(), ok.sum()))
    if not px: return None
    p = np.concatenate(px)[:, ::-1] / 255.; l = p.mean(1); p = p[(l > np.percentile(l, 45)) & (l < np.percentile(l, 92))]   # 窓（暗い）と飛んだ所を除く
    v = np.array(hv); return np.median(p, 0) ** 2.2, float((v[:, 0] * v[:, 2]).sum() / max(1e-6, (v[:, 1] * v[:, 2]).sum()))

def main(gml, imdir, out):
    O = []
    for f in sorted(glob.glob(gml + '/*_bldg_*.gml')):
        s = open(f, encoding='utf-8').read(); T = {}; m8 = f.split('/')[-1][:8]
        for m in re.finditer(r'<app:ParameterizedTexture>.*?</app:ParameterizedTexture>', s, re.S):
            u = re.search(r'imageURI>([^<]+)', m[0])[1].split('/')[-1]
            for t in re.finditer(r'<app:textureCoordinates ring="#([^"]+)">([^<]+)', m[0]): T[t[1]] = (m8 + '_' + u, np.array(t[2].split(), float).reshape(-1, 2)[:-1])
        for t in re.findall(r'<bldg:Building .*?</bldg:Building>', s, re.S):
            e = re.search(r'<bldg:lod0(?:RoofEdge|FootPrint)>.*?<gml:posList[^>]*>([^<]+)', t, re.S)
            if not e or not Polygon(ring(e[1])[:, [0, 2]]).buffer(0).intersects(VIEW): continue
            S = [(k, [(ring(x[1]), T.get(x[0])) for x in R]) for k in ('Roof', 'Wall') for w in re.findall(rf'<bldg:{k}Surface .*?</bldg:{k}Surface>', t, re.S)
                 for p in re.findall(r'<gml:Polygon.*?</gml:Polygon>', w, re.S) if (R := re.findall(r'<gml:LinearRing gml:id="([^"]+)">\s*<gml:posList[^>]*>([^<]+)', p))]
            if not S: continue
            r = shape(S)
            if not r: continue
            c = photo(S, imdir); O.append({'u': r[0], 'w': r[1], 'f': r[2], 'h': r[3], 'c': c})
    C = np.array([o['c'][0] for o in O if o['c']]); gain = np.array([1.05, 1., .93]) * C.mean() / C.mean(0)   # 上空写真の青かぶりを直す
    H = np.array([o['c'][1] for o in O if o['c']])
    lo, hi = np.percentile(C.mean(1), [5, 95]); print('壁の色を測れた建物', len(C), '/', len(O), '青かぶり補正', gain.round(2), '横/縦', np.percentile(H, [10, 50, 90]).round(2))
    J = []
    for o in O:
        d = {'u': [round(float(v), 2) for q in list(o['u'].exterior.coords)[:-1] for v in q], 'w': [v for w in o['w'] for v in w], 'f': o['f'], 'h': round(float(o['h']), 1)}
        if o['c']:
            c = o['c'][0] * gain; l = c.mean(); k = .16 + .50 * np.clip((l - lo) / (hi - lo), 0, 1) ** .9   # 明るさは日向・日陰の差をならす
            c = l + (c - l) * 1.25; d['c'] = [round(float(v), 3) for v in np.clip(c / l * k, .03, .8)]; d['s'] = 2 if o['c'][1] > np.percentile(H, 72) else 1 if o['c'][1] < np.percentile(H, 25) else 0
        J.append(d)
    json.dump(J, open(out, 'w'), separators=(',', ':'))
    print(len(O), '壁', sum(len(o['w']) // 8 for o in O), '屋根の面', sum(len(o['f']) for o in O))
if __name__ == '__main__': main(*sys.argv[1:4])
