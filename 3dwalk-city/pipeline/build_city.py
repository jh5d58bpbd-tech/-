"""Overture Maps の抽出結果（*.parquet）を viewer/city.json にまとめる.

    python3 build_city.py PARQUET_DIR DEST_DIR GML_DIR LOD2.json

座標は m。x=東, z=南, 原点=(LON0, LAT0)。店舗名・会社名は書き出さない。
建物は PLATEAU の外形・高さ・LOD2の形と色（plateau_lod2.py）を優先し、PLATEAU に無い建物と屋根だけの建物は地図から補う。
地図から補う建物の高さ: 地図の登録値 → 階数×3.5m → 面積からの仮の高さ（e=1）の順で決める。
"""
import json, math, sys, hashlib, re, glob
import numpy as np
import pyarrow.parquet as pq
import shapely
from shapely.geometry import box, Polygon

src, dst, gml, lod2 = sys.argv[1:5]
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
PH, PG, PL = [], [], []
for f in sorted(glob.glob(gml + '/*_bldg_*.gml')):
    for t in re.findall(r'<bldg:Building .*?</bldg:Building>', open(f, encoding='utf-8').read(), re.S):
        h = re.search(r'<bldg:measuredHeight[^>]*>([\d.-]+)', t)
        e = re.search(r'<bldg:lod0(?:RoofEdge|FootPrint)>.*?<gml:posList[^>]*>([^<]+)', t, re.S)
        if not h or not e or float(h[1]) <= 0: continue
        a = np.array(e[1].split(), float).reshape(-1, 3)
        g = loc(Polygon(a[:, [1, 0]])).buffer(0)
        if g.intersects(VIEW): PH.append(float(h[1])); PG.append(g); PL.append('lod2Solid' in t or 'lod2MultiSurface' in t)
stat = {'lod2': 0, 'lod1': 0, 'height': 0, 'floors': 0, 'est': 0}
COV = [geo(r) for r in rows('segment') if r['subtype'] == 'road'
       and any('is_covered' in f['values'] for f in r.get('road_flags') or [])]   # アーケード
L2 = json.load(open(lod2)); LG = [Polygon(np.array(o['u']).reshape(-1, 2)) for o in L2]; LT = shapely.STRtree(LG)
isroof = lambda r: r['class'] == 'roof' or r['subtype'] == 'transportation' and r['height'] is not None and r['height'] < 8
ROOF = shapely.unary_union([geo(r) for r in rows('building') if isroof(r) and not r['is_underground']]).buffer(.3)
used = []
def put(g, h, extra, key):
    for p in getattr(g, 'geoms', [g]):
        p = shapely.geometry.polygon.orient(p.simplify(0.15), 1)
        if p.area < 5: continue
        used.append(p); stat[key] += 1
        b = {'p': flat(p.exterior.coords[:-1]), 'h': R1(h), 'r': R2(rnd(f'{p.centroid.x:.0f},{p.centroid.y:.0f}'))}
        if p.interiors: b['i'] = [flat(i.coords[:-1]) for i in p.interiors]
        b.update(extra); out['b'].append(b)
for g, h, two in zip(PG, PH, PL):
    if g.intersection(ROOF).area > g.area * .5: continue          # アーケードや庇は、下を歩けるよう地図の屋根を使う
    m = [i for i in LT.query(g) if LG[i].intersection(g).area > LG[i].area * .6] if two else []
    if not m: put(g, h, {}, 'lod1'); continue
    for i in m:
        o = L2[i]; e = {k: o[k] for k in 'cs' if k in o}
        if LG[i].distance(WALK) < 30: e.update(w=[R2(v) for v in o['w']], f=o['f'])   # 歩ける範囲の近くだけ、屋根の形まで持つ
        put(LG[i], o['h'], e, 'lod2')
UT = shapely.STRtree(used)
for r in rows('building'):
    if r['is_underground'] or (r['level'] or 0) < 0: continue
    g = geo(r)
    if not g.intersects(VIEW): continue
    for p in getattr(g, 'geoms', [g]):
        p = shapely.geometry.polygon.orient(p.simplify(0.15), 1)
        if p.area < 6: continue
        h, fl = r['height'], r['num_floors']
        roof = isroof(r)
        if not roof and sum(p.intersection(used[i]).area for i in UT.query(p)) > p.area * .25: continue   # PLATEAU にある
        k = 'height' if h else 'floors' if fl else 'est'
        q = rnd(r['id'])
        if not h:
            if not fl:
                a = p.area
                fl = 2 + int(q * 2) if a < 60 else 3 + int(q * 4) if a < 180 else 5 + int(q * 4) if a < 700 else 7 + int(q * 3)
            h = fl * 3.5 + 0.8
        if roof:                                    # 屋根だけの建物。アーケードは 9m と仮定
            arc = sum(p.intersection(c).length for c in COV) > 15
            h = max(h, 9.0) if arc else max(r["height"] or 0, 5.6 if p.area > 40 else 3.2)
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
print('PLATEAU', len(PG))
