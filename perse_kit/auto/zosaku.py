"""造作（斜めの壁、曲面の壁、梁、柱型、下がり天井、L字の欠き）。表の「造作」シートを形にする。

斜めと曲面は、長さ 200mm 以下の回転した箱に分ける（画角選びや点検は箱の外接で見るため、短いほど正確）。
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
