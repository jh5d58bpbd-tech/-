"""Overture Maps の抽出結果（*.parquet）を viewer/city.json にまとめる.

    python3 build_city.py PARQUET_DIR DEST_DIR GML_DIR

座標は m。x=東, z=南, 原点=(LON0, LAT0)。店舗名・会社名は書き出さない。
建物の高さ: PLATEAU の実測値（輪郭の重なりで対応づけ）→ 地図の登録値 → 階数×3.5m → 面積からの仮の高さ（e=1）の順で決める。
"""
import json, math, sys, hashlib, re, glob
import numpy as np
import pyarrow.parquet as pq
import shapely
from shapely.geometry import box, Polygon

src, dst, gml = sys.argv[1:4]
LON0, LAT0 = 132.4634, 34.3914
KX, KZ = 111320 * math.cos(math.radians(LAT0)), 110930
WALK = box(-250, -285, 235, 245)           # 歩ける範囲
VIEW = WALK.buffer(130, join_style=2)      # 背景として建物を出す範囲
loc = lambda g: shapely.transform(g, lambda a: (a - [LON0, LAT0]) * [KX, -KZ])
rows = lambda n: pq.read_table(f'{src}/{n}.parquet').to_pylist()
geo = lambda r: loc(shapely.from_wkb(r['geometry']))
R1 = lambda v: round(v, 1)
R2 = lambda v: round(v, 2)
flat = lambda cs: [R2(v) for c in cs for v in c[:2]]
rnd = lambda s: int(hashlib.md5(s.encode()).hexdigest()[:8], 16) / 2**32

out = {'geo': [LON0, LAT0, round(KX, 2), KZ], 'walk': list(WALK.bounds), 'b': [], 'roads': [], 'pts': {}, 'areas': []}
PH, PG = [], []
for f in sorted(glob.glob(gml + '/*_bldg_*.gml')):
    for t in re.findall(r'<bldg:Building .*?</bldg:Building>', open(f, encoding='utf-8').read(), re.S):
        h = re.search(r'<bldg:measuredHeight[^>]*>([\d.-]+)', t)
        e = re.search(r'<bldg:lod0(?:RoofEdge|FootPrint)>.*?<gml:posList[^>]*>([^<]+)', t, re.S)
        if not h or not e or float(h[1]) <= 0: continue
        a = np.array(e[1].split(), float).reshape(-1, 3)
        g = loc(Polygon(a[:, [1, 0]])).buffer(0)
        if g.intersects(VIEW): PH.append(float(h[1])); PG.append(g)
TREE = shapely.STRtree(PG)
def measured(p):
    s = [(p.intersection(PG[i]).area, PH[i]) for i in TREE.query(p)]
    if not s or sum(a for a, _ in s) < p.area * .4: return None
    return max(s)[1]                       # いちばん広く重なる建物の高さ
diff = []
stat = {'plateau': 0, 'height': 0, 'floors': 0, 'est': 0}
COV = [geo(r) for r in rows('segment') if r['subtype'] == 'road'
       and any('is_covered' in f['values'] for f in r.get('road_flags') or [])]   # アーケード
for r in rows('building'):
    if r['is_underground'] or (r['level'] or 0) < 0: continue
    g = geo(r)
    if not g.intersects(VIEW): continue
    for p in getattr(g, 'geoms', [g]):
        p = shapely.geometry.polygon.orient(p.simplify(0.15), 1)
        if p.area < 6: continue
        h, fl = r['height'], r['num_floors']
        roof = r['class'] == 'roof' or r['subtype'] == 'transportation' and h is not None and h < 8
        ph = None if roof else measured(p)
        if ph and h: diff.append(ph - h)
        if ph: h = ph
        k = 'plateau' if ph else 'height' if h else 'floors' if fl else 'est'
        q = rnd(r['id'])
        if not h:
            if not fl:
                a = p.area
                fl = 2 + int(q * 2) if a < 60 else 3 + int(q * 4) if a < 180 else 5 + int(q * 4) if a < 700 else 7 + int(q * 3)
            h = fl * 3.5 + 0.8
        if roof:                                    # 屋根だけの建物。アーケードは 9m と仮定
            arc = sum(p.intersection(c).length for c in COV) > 15
            h = max(h, 9.0) if arc else max(r['height'] or 0, 4.7 if p.area > 40 else 3.2)
            r['min_height'] = h - 0.4
        stat[k] += 1
        b = {'p': flat(p.exterior.coords[:-1]), 'h': R1(h), 'r': R2(q)}
        if p.interiors: b['i'] = [flat(i.coords[:-1]) for i in p.interiors]
        if k == 'est': b['e'] = 1
        if r['min_height']: b['m'] = R1(r['min_height'])
        if roof: b['roof'] = 1
        out['b'].append(b)
for r in rows('segment'):
    if r['subtype'] not in ('road', 'rail') or r['class'] in ('standard_gauge', 'light_rail'): continue
    g = geo(r).intersection(VIEW)
    fl = [v for f in r.get('road_flags') or [] for v in f['values']]
    if any(v in ('is_tunnel',) for v in fl) or any((l['value'] or 0) < 0 for l in r.get('level_rules') or []): continue
    for l in getattr(g, 'geoms', [g]):
        if l.is_empty or l.length < 1: continue
        e = {'c': r['subclass'] or r['class'], 'l': flat(l.coords)}
        if 'is_covered' in fl: e['cov'] = 1
        if 'is_bridge' in fl: e['br'] = 1
        if r['names']: e['n'] = r['names']['primary']
        out['roads'].append(e)
KEEP = {'vending_machine', 'traffic_signals', 'tree', 'post_box', 'bench', 'crossing', 'street_lamp'}
for n in ('infrastructure', 'land'):
    for r in rows(n):
        g = geo(r)
        if r['class'] in KEEP and g.geom_type == 'Point' and g.within(VIEW):
            out['pts'].setdefault(r['class'], []).extend([R2(g.x), R2(g.y)])
for r in rows('land_use'):
    g = geo(r)
    if r['class'] in ('park', 'plaza', 'pedestrian', 'grass') and g.intersects(WALK) and g.geom_type == 'Polygon':
        out['areas'].append({'c': r['class'], 'n': (r['names'] or {}).get('primary'), 'p': flat(g.exterior.coords[:-1])})
json.dump(out, open(f'{dst}/city.json', 'w'), ensure_ascii=False, separators=(',', ':'))
W = [b for b in out['b'] if Polygon(list(zip(b['p'][::2], b['p'][1::2]))).intersects(WALK)]
print(stat, 'walk area buildings', len(W), 'est', sum('e' in b for b in W), 'roofs', sum('roof' in b for b in out['b']))
print({k: len(v) // 2 for k, v in out['pts'].items()}, [(a['c'], a['n'], R1(Polygon(list(zip(a['p'][::2], a['p'][1::2]))).area)) for a in out['areas']])
print('PLATEAU', len(PG), '登録値との差 中央値', R1(float(np.median(diff))), '絶対差の中央値', R1(float(np.median(np.abs(diff)))), 'n', len(diff))
