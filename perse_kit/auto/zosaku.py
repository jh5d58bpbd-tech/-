"""造作（斜めの壁、曲面の壁、梁、柱型、下がり天井、L字の欠き）。表の「造作」シートを形にする。

斜めと曲面は、長さ 200mm 以下に分ける（画角選びや点検は箱の外接で見るため、短いほど正確）。
描く時は、隣どうしの角を留め（斜めに合わせた継ぎ）にした継ぎ目のない面にする（install で描画側に渡す）。
"""
import math

import numpy as np

KINDS = ['斜め壁', '曲面壁', '梁', '柱型', '下がり天井', '欠き']
LINE = ('斜め壁', '曲面壁', '梁')


def points(r):
    """線の形の折れ線。曲面壁は 始点→終点 の弧（膨らみ＋は進む向きの右側）。"""
    a, b = np.array((r['x1'], r['z1'])), np.array((r['x2'], r['z2']))
    sag = r.get('膨らみ') or 0.0
    length = float(np.linalg.norm(b - a))
    if r['種類'] != '曲面壁' or abs(sag) < 0.005:
        n = max(1, int(math.ceil(length / 0.2)))
        return [a + (b - a) * i / n for i in range(n + 1)]
    d = (b - a) / length
    normal = np.array((-d[1], d[0]))                     # z が下向きなので、これが進む向きの右
    n = max(8, int(math.ceil((length + 2 * abs(sag)) / 0.18)))
    R = (length ** 2 / 4 + sag ** 2) / (2 * abs(sag))
    centre = (a + b) / 2 - normal * math.copysign(R - abs(sag), sag)
    t0, t1 = math.atan2(*(a - centre)[::-1]), math.atan2(*(b - centre)[::-1])
    dt = (t1 - t0 + math.pi) % (2 * math.pi) - math.pi
    return [centre + R * np.array((math.cos(t0 + dt * i / n), math.sin(t0 + dt * i / n))) for i in range(n + 1)]


def segments(r):
    """-> [(中心x, 中心z, 長さ, 向きの単位ベクトル)]"""
    out = []
    for p, q in zip(points(r), points(r)[1:]):
        v = q - p; n = float(np.linalg.norm(v))
        if n > 1e-4:
            out.append((*((p + q) / 2), n, v / n))
    return out


class Prism(np.ndarray):
    """箱の向き R に、平面の4つの角と法線を持たせたもの。描画側で継ぎ目のない面になる。"""
    def __new__(cls, R, corners, normals, caps, span, start):
        o = np.asarray(R, float).view(cls)
        o.corners, o.normals, o.caps, o.span, o.start = corners, normals, caps, span, start
        return o

    def __array_finalize__(self, o):
        for k in ('corners', 'normals', 'caps', 'span', 'start'):
            setattr(self, k, getattr(o, k, None))


STRIPS = []                    # 3D の焼き込み用：ひと続きの面の並び


def group(cen, loc2, dims, ls, lt, lv, co):
    """焼き込みの割り付けで、ひと続きの帯を1枚の長方形にまとめる（面ごとに分けると継ぎ目が縦じまになる）。"""
    lead = np.arange(len(dims))
    key = lambda c: tuple(np.round(c, 3))
    index = {}
    for i in np.flatnonzero(lt == 4):
        index.setdefault(key((cen[i, 0], cen[i, 2], -cen[i, 1])), []).append(int(i))
    done = 0
    for run in STRIPS:
        ids = []
        for c, *_ in run:
            hit = [index.get(tuple(np.round(np.array(k) + np.array(c), 3)), []) for k in np.array(np.meshgrid(*[(0, -.001, .001)] * 3)).T.reshape(-1, 3)]
            ids.append(next((j for h in hit for j in h if lead[j] == j and j not in ids), None))
        if len(run) < 2 or None in ids:
            continue
        U0, Y0 = min(r[1] for r in run), min(r[3] for r in run)
        dims[ids[0]] = (max(r[2] for r in run) - U0, max(r[4] for r in run) - Y0); dims[ids[1:]] = 0
        for i, (c, u0, u1, y0, y1, p, q) in zip(ids, run):
            lead[i] = ids[0]; p, q = np.array(p), np.array(q)
            for l in range(ls[i], ls[i] + 4):
                v = co[lv[l]]; at_ = np.array((v[0], -v[1]))
                loc2[l] = ((u0 if np.linalg.norm(at_ - p) < np.linalg.norm(at_ - q) else u1) - U0, v[2] - Y0)
        done += 1
    print('ひと続きにした帯', done, '/', sum(len(r) > 1 for r in STRIPS), flush=True)
    return lead


def install(K):
    """描画側の箱作りに、Prism を面で描く処理を足す（元のプログラムは変えない）。"""
    if getattr(K, '_zosaku', None):
        return
    K._zosaku = orig = K.box_mesh

    def box_mesh(buf, c, h, R, mat_axis, seed, rad=0.0):
        if getattr(R, 'corners', None) is None:
            return orig(buf, c, h, R, mat_axis, seed, rad)
        (a, b, d, e), (na, nb) = R.corners, R.normals              # a→b が進む向きの右側の面、e→d が左側
        y0, y1 = c[1] - h[1], c[1] + h[1]
        V = lambda p, y: (p[0], y, p[1])
        N = lambda n, s: (n[0] * s, 0.0, n[1] * s)
        u0, u1 = R.span
        if R.start:                                                # 新しい帯の始まり（右の面と左の面）
            STRIPS.extend(([], []))
        for i, (p, q) in enumerate(((a, b), (e, d))):
            STRIPS[-2 + i].append((((p[0] + q[0]) / 2, (y0 + y1) / 2, (p[1] + q[1]) / 2), u0, u1, y0, y1, p, q))

        def quad(vs, ns, uv):
            p = np.array(vs, float); nf = np.cross(p[1] - p[0], p[2] - p[0]); order = [0, 1, 2, 3]
            if np.dot(nf, np.sum(np.array(ns), 0)) < 0:
                order = order[::-1]
            buf.add(p, [order], [tuple(ns[i]) for i in order], [uv[i] for i in order], [uv[i] for i in order])
        side = [(u0, y0), (u1, y0), (u1, y1), (u0, y1)]
        quad([V(a, y0), V(b, y0), V(b, y1), V(a, y1)], [N(na, 1), N(nb, 1), N(nb, 1), N(na, 1)], side)
        quad([V(e, y0), V(d, y0), V(d, y1), V(e, y1)], [N(na, -1), N(nb, -1), N(nb, -1), N(na, -1)], side)
        flat = [(u0, 0), (u1, 0), (u1, 2 * h[2]), (u0, 2 * h[2])]
        quad([V(p, y1) for p in (a, b, d, e)], [(0, 1, 0)] * 4, flat)
        quad([V(p, y0) for p in (a, b, d, e)], [(0, -1, 0)] * 4, flat)
        t = R @ np.array((1.0, 0, 0))
        for on, p, q, s in ((R.caps[0], a, e, -1), (R.caps[1], b, d, 1)):
            if on:
                quad([V(p, y0), V(q, y0), V(q, y1), V(p, y1)], [tuple(np.asarray(t) * s)] * 4, [(0, y0), (2 * h[2], y0), (2 * h[2], y1), (0, y1)])
    K.box_mesh = box_mesh


def length(r):
    ps = points(r)
    return float(sum(np.linalg.norm(q - p) for p, q in zip(ps, ps[1:])))


def parts(r):
    """開口の端でも切った区間。-> [dict(u0,u1 始点からの長さ, p,q 中心線の端, np,nq 右向きの法線, m 留めの伸び, 開口)]"""
    ps = points(r)
    us = [0.0]
    for p, q in zip(ps, ps[1:]):
        us.append(us[-1] + float(np.linalg.norm(q - p)))
    tan = [ps[min(i + 1, len(ps) - 1)] - ps[max(i - 1, 0)] for i in range(len(ps))]
    if r['種類'] == '曲面壁':                                       # 弧の端の法線は、弧の接線から
        tan[0] = 2 * (ps[1] - ps[0]) - (ps[2] - ps[0]) / 2; tan[-1] = 2 * (ps[-1] - ps[-2]) - (ps[-1] - ps[-3]) / 2
    tan = [t / np.linalg.norm(t) for t in tan]
    ops = r.get('開口') or []
    cuts = sorted({round(u, 5) for u in us} | {round(v, 5) for o in ops for v in (o['始点'], o['始点'] + o['幅']) if 0 < v < us[-1]})

    def at(u):
        i = min(max(int(np.searchsorted(us, u, side='right')) - 1, 0), len(ps) - 2)
        t = (u - us[i]) / (us[i + 1] - us[i])
        v = tan[i] * (1 - t) + tan[i + 1] * t; v = v / np.linalg.norm(v)
        return ps[i] + (ps[i + 1] - ps[i]) * t, np.array((-v[1], v[0]))
    out = []
    for u0, u1 in zip(cuts, cuts[1:]):
        if u1 - u0 < 1e-3:
            continue
        (p, np_), (q, nq) = at(u0), at(u1)
        o = next((o for o in ops if o['始点'] - 1e-4 <= (u0 + u1) / 2 <= o['始点'] + o['幅'] + 1e-4), None)
        out.append(dict(u0=u0, u1=u1, p=p, q=q, np=np_, nq=nq, 開口=o))
    return out


def at(r, u):
    """始点から長さ u の所。-> (位置, 進む向き, 右向き)"""
    for s in parts(r):
        if s['u0'] - 1e-6 <= u <= s['u1'] + 1e-6:
            t = (u - s['u0']) / (s['u1'] - s['u0'])
            n = s['np'] * (1 - t) + s['nq'] * t; n = n / np.linalg.norm(n)
            return s['p'] + (s['q'] - s['p']) * t, np.array((n[1], -n[0])), n


def quads(r):
    """平面図用：壁の残る所の四角（開口を抜いたもの）。"""
    h = r['厚み'] / 2
    return [[tuple(s['p'] + s['np'] * h), tuple(s['q'] + s['nq'] * h), tuple(s['q'] - s['nq'] * h), tuple(s['p'] - s['np'] * h)]
            for s in parts(r) if not (s['開口'] and s['開口']['下端'] < 1.2)]


def check_opening(r, o, CH):
    if r['種類'] not in ('斜め壁', '曲面壁'):
        return f"{r['種類']}には開口を付けられません"
    if o['種類'] == '入口':
        return '入口は外周の壁（北・南・西・東）に付けてください'
    if o['種類'] == '引戸' and r['種類'] == '曲面壁':
        return '曲面壁には引戸を付けられません（扉・窓・開口は可）'
    if o['始点'] < 0.03 or o['始点'] + o['幅'] > length(r) - 0.03:
        return f'壁の長さ {length(r) * 1000:,.0f} からはみ出し（両端は30以上残す）'
    if not 0 <= o['下端'] < o['上端'] <= CH + 0.001:
        return '下端・上端が天井高と合いません'
    return None


def yspan(r, CH):
    if r['種類'] == '下がり天井' or r['種類'] == '梁':
        return CH - r['下がり'], CH
    return 0.0, CH


def outline(r):
    """平面図用の外形（多角形の点の並び）。"""
    if r['種類'] not in LINE:
        x1, x2 = sorted((r['x1'], r['x2'])); z1, z2 = sorted((r['z1'], r['z2']))
        return [(x1, z1), (x2, z1), (x2, z2), (x1, z2)]
    ps = points(r); h = r['厚み'] / 2
    left, right = [], []
    for i, p in enumerate(ps):
        v = ps[min(i + 1, len(ps) - 1)] - ps[max(i - 1, 0)]; v = v / np.linalg.norm(v)
        nv = np.array((-v[1], v[0]))
        left.append(tuple(p + nv * h)); right.append(tuple(p - nv * h))
    return left + right[::-1]


def note(r):
    k = r['種類']
    f = lambda v: f'{v * 1000:,.0f}'
    if k in ('梁', '下がり天井'):
        return f"{k} 下がり{f(r['下がり'])}"
    if k == '曲面壁':
        return f"曲面壁 膨らみ{f(abs(r['膨らみ']))}"
    if k == '斜め壁':
        return f"斜め壁 L{f(math.hypot(r['x2'] - r['x1'], r['z2'] - r['z1']))}"
    return f"{k} {f(abs(r['x2'] - r['x1']))}×{f(abs(r['z2'] - r['z1']))}"


def check(r, W, D, CH):
    """表の間違いを言葉で返す（無ければ None）。"""
    k = r['種類']
    if min(r['x1'], r['x2']) < -0.001 or max(r['x1'], r['x2']) > W + 0.001 or min(r['z1'], r['z2']) < -0.001 or max(r['z1'], r['z2']) > D + 0.001:
        return '外壁からはみ出しています'
    if k in LINE:
        if math.hypot(r['x2'] - r['x1'], r['z2'] - r['z1']) < 0.1:
            return '始点と終点が近すぎます'
        if not 0.03 <= r['厚み'] <= 1.0:
            return '厚み（梁は幅）は 30〜1,000mm'
    elif abs(r['x2'] - r['x1']) < 0.05 or abs(r['z2'] - r['z1']) < 0.05:
        return '四角の大きさがありません（x1,z1 と x2,z2 は対角の角）'
    if k in ('梁', '下がり天井') and not 0.02 <= r['下がり'] <= CH - 1.8:
        return f'下がりは 20〜{(CH - 1.8) * 1000:,.0f}mm（床から1,800は残す）'
    if k == '曲面壁':
        if abs(r['膨らみ']) < 0.02 or abs(r['膨らみ']) > math.hypot(r['x2'] - r['x1'], r['z2'] - r['z1']) / 2:
            return '膨らみは 20mm以上、両端の距離の半分まで'
        if any(not (-0.01 <= p[0] <= W + 0.01 and -0.01 <= p[1] <= D + 0.01) for p in points(r)):
            return '曲がった先が外壁からはみ出しています'
    return None
