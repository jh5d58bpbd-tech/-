"""通れる幅を、3Dの部品を上から見た地図で測る（床から100〜1,200mmにある物が障害物。椅子は置いたままの位置）。

入口から各区画まで「いちばん狭い所が最も広くなる道」の、その狭い所の幅を返す。法令の判断はしない。
"""
import cv2
import numpy as np

G = 0.025      # 地図のます目 m


def widths(S):
    nx, nz = int(np.ceil(S.W / G)), int(np.ceil(S.D / G))
    occ = np.zeros((nz, nx), np.uint8)
    for p in S.PRIMS:
        g = p[0]
        if g in ('facade', 'outside', 'lights', 'decor') or p[1] == 'ell':
            continue
        if p[1] in ('box', 'rbx'):
            c, h, R = np.array(p[2]), np.array(p[3]), np.array(p[4])
            half = S.half_world(p)
        else:
            a, b = np.array(p[2]), np.array(p[3]); c = (a + b) / 2; half = np.abs(a - b) / 2 + p[4]; R, h = np.eye(3), half
        x, z = c[0], c[2]
        q = S.zone_at(min(max(x, 0), S.W), min(max(z, 0), S.D))
        fl = q['床の高さ'] if q else 0.0
        if c[1] - half[1] > fl + 1.2 or c[1] + half[1] < fl + 0.1:
            continue
        pts = [(c + R @ (h * np.array((i, 0, k))))[[0, 2]] for i, k in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        cv2.fillPoly(occ, [np.round(np.array(pts) / G - 0.5).astype(np.int32)], 1)
    dist = cv2.distanceTransform(np.pad(1 - occ, 1), cv2.DIST_L2, 5)[1:-1, 1:-1] * G

    ent = next(o for o in S.CASE['開口'] if o['種類'] == '入口')
    x1, z1, x2, z2 = S.WALLS[ent['壁']]
    m = (x1 if z1 == z2 else z1) + ent['始点'] + ent['幅'] / 2
    ex, ez = (m, z1) if z1 == z2 else (x1, m)
    ix, iz = int(min(max(ex, 0.3), S.W - 0.3) / G), int(min(max(ez, 0.3), S.D - 0.3) / G)

    def reach(r):
        free = (dist >= r).astype(np.uint8)
        n, lab = cv2.connectedComponents(free, connectivity=4)
        near = lab[max(iz - 16, 0):iz + 17, max(ix - 16, 0):ix + 17]
        near = near[near > 0]
        if not len(near):
            return set()
        main = np.bincount(near).argmax()
        ok = set()
        for q in S.CASE['区画']:
            sub = lab[int(q['z'] / G):int((q['z'] + q['奥行']) / G), int(q['x'] / G):int((q['x'] + q['幅']) / G)]
            if (sub == main).sum() > 40:
                ok.add(q['名前'])
        return ok
    out = {q['名前']: 0.0 for q in S.CASE['区画']}
    for r in np.arange(0.10, 0.75, 0.025):
        for name in reach(r):
            out[name] = round(float(r) * 2, 2)
    return out
