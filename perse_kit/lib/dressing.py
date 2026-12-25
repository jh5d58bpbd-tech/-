"""寂しい面の小物と腰壁（提案の見せ方。工事には含まない）。描画と3Dだけに足し、図面と寸法には足さない。

画角・レイアウト・家具は変えない。掛け軸の書は自作の抽象。
"""
import math


def add(d):
    if getattr(d, '_dressed', False):
        return
    d._dressed = True
    for name, rgb, typ, ks in (('dr_wood', (128, 92, 60), 0, 0.03), ('dr_koshi', (74, 58, 46), 0, 0.02), ('dr_cloth', (150, 130, 105), 0, 0.0),
                               ('dr_washi', (236, 230, 216), 0, 0.0), ('dr_ink', (34, 30, 28), 0, 0.0), ('dr_ai', (44, 62, 92), 0, 0.12),
                               ('dr_kaki', (170, 82, 40), 0, 0.12), ('dr_seiji', (150, 176, 160), 0, 0.12), ('dr_leaf', (92, 116, 58), 0, 0.02),
                               ('dr_bark', (88, 66, 46), 0, 0.0)):
        d.mat(name, rgb, typ=typ, ks=ks)
    old = d.GROUP[0]
    d.setg('dressing')

    def vessel(x, y, z, kind, s=1.0):
        prof = [[(0.055, 0.03), (0.085, 0.09), (0.07, 0.04), (0.03, 0.05), (0.038, 0.012)], [(0.05, 0.02), (0.095, 0.035), (0.11, 0.025)],
                [(0.04, 0.02), (0.06, 0.16), (0.035, 0.04), (0.045, 0.015)]][kind % 3]
        for r, h in prof:
            d.cyl((x, y, z), (x, y + h * s, z), r * s, ('dr_ai', 'dr_kaki', 'dr_seiji')[kind % 3])
            y += h * s
        return y

    def sprig(x, y, z, seed, s=1.0):                          # 枝もの（乱数を使わず毎回同じ形）
        for i in range(5):
            a = seed + i * 2.4
            tip = (x + 0.09 * s * math.sin(a), y + s * (0.14 + 0.035 * i), z + 0.09 * s * math.cos(a))
            d.cyl((x, y - 0.03, z), tip, 0.004, 'dr_bark')
            for k in range(3):
                b = a * 3 + k * 2.1
                d.rr((tip[0] + 0.025 * math.sin(b), tip[1] + 0.012 * (k - 1), tip[2] + 0.025 * math.cos(b)), (0.022 * s, 0.006 * s, 0.014 * s), 'dr_leaf', r=0.005)

    def wall(axis, face, out):
        """壁の面に沿った座標系。axis='x' は面が x=face（u は z 方向）、'z' は面が z=face（u は x 方向）。out は室内側の向き。"""
        P = (lambda u, y, o: (face + out * o, y, u)) if axis == 'x' else (lambda u, y, o: (u, y, face + out * o))

        def B(u0, y0, o0, u1, y1, o1, m):
            a, b = P(u0, y0, o0), P(u1, y1, o1)
            d.box(*(min(i, j) for i, j in zip(a, b)), *(max(i, j) for i, j in zip(a, b)), m)
        return P, B

    def koshi(axis, face, out, u0, u1, floor=0.0, h=0.86):
        _, B = wall(axis, face, out)
        B(u0, floor, 0.0, u1, floor + h, 0.008, 'dr_koshi')
        B(u0, floor + h, 0.0, u1, floor + h + 0.035, 0.022, 'dr_wood')

    def lamp(P, u, y, I=0.9):
        p, q = P(u, y, 0.34), P(u, y - 0.9, 0.02)
        d.light(p, I, d=tuple((j - i) / math.dist(p, q) for i, j in zip(p, q)), inner=14, outer=34, rad=0.02)

    def kakejiku(axis, face, out, u, top, s=1.0):
        P0, B0 = wall(axis, face, out)
        at = lambda u_, y_: (u + (u_ - u) * s, top + (y_ - top) * s)          # 上端を固定して縮める

        def P(u_, y_, o):
            return P0(*at(u_, y_), o)

        def B(u0, y0, o0, u1, y1, o1, m):
            (a0, b0), (a1, b1) = at(u0, y0), at(u1, y1)
            B0(a0, b0, o0, a1, b1, o1, m)
        B(u - 0.22, top - 0.92, 0.004, u + 0.22, top, 0.012, 'dr_cloth')
        B(u - 0.175, top - 0.79, 0.012, u + 0.175, top - 0.15, 0.016, 'dr_washi')
        for y in (top - 0.93, top + 0.01):
            d.cyl(P(u - 0.25, y, 0.016), P(u + 0.25, y, 0.016), 0.015, 'dr_ink')
        n = 34
        pts = [P(u + 0.09 * math.cos(t), top - 0.43 + 0.125 * math.sin(t), 0.019) for t in (math.radians(70 + 322 * k / n) for k in range(n + 1))]
        for k, (a, b) in enumerate(zip(pts, pts[1:])):
            d.cyl(a, b, 0.015 - 0.010 * k / n, 'dr_ink')
        B(u + 0.08, top - 0.72, 0.016, u + 0.115, top - 0.685, 0.018, 'dr_kaki')
        lamp(P0, u, min(top + 0.34, d.CH - 0.08))

    def shelf(axis, face, out, u, y, seed, w=0.66):
        P, B = wall(axis, face, out)
        B(u - w / 2, y - 0.032, 0.0, u + w / 2, y, 0.16, 'dr_wood')
        x, _, z = P(u - w * 0.24, y, 0.085)
        sprig(x, vessel(x, y, z, 2 + seed, 0.95), z, seed + 1, 0.8)
        x, _, z = P(u + w * 0.14, y, 0.085)
        vessel(x, y, z, 1 + seed, 0.85)
        lamp(P, u, min(y + 0.85, d.CH - 0.08), 0.7)

    # 半個室：南の壁に掛け軸、東の壁に器の棚、南東の隅に植栽、腰壁
    koshi('z', d.ZF, -1, d.XH + 0.08, d.XR)
    koshi('x', d.XR, -1, d.ZH1 + 0.06, d.ZF)
    kakejiku('z', d.ZF, -1, 11.43, 2.12)
    shelf('x', d.XR, -1, 7.75, 1.28, 0)
    px, pz = d.XR - 0.24, d.ZF - 0.24
    d.cyl((px, 0, pz), (px, 0.34, pz), 0.13, 'dr_ai')
    for i in range(3):
        top = (px - 0.09 + 0.05 * i, 0.92 + 0.19 * i, pz - 0.07 * (i % 2))
        d.cyl((px, 0.3, pz), top, 0.008, 'dr_bark')
        sprig(top[0], top[1] - 0.14, top[2], 10 + i, 1.25)
    # 掘りごたつ：通路から見える目隠し壁の無地の面に掛け軸
    kakejiku('x', d.XHS, -1, 6.08, 1.83, 0.8)
    # トイレ1・2：西の壁に小棚と器、腰壁
    for z0, seed in ((d.ZT + 0.06, 1), (d.ZT + 1.375 + 0.06, 2)):
        z1 = min(z0 + 1.25, d.ZT + 2.875 - 0.06)
        koshi('x', 0.0, 1, z0, z1)
        shelf('x', 0.0, 1, (z0 + z1) / 2 + 0.06, 1.30, seed, 0.56)
    d.setg(old)
