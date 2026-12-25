"""通れる幅を、3Dの部品を上から見た地図で測る（床から100〜1,200mmにある物が障害物。椅子は置いたままの位置）。

入口から各区画まで「いちばん狭い所が最も広くなる道」の、その狭い所の幅を返す。法令の判断はしない。
"""
import cv2
import numpy as np

G = 0.025      # 地図のます目 m


def clear_map(S):
    """-> (障害物の地図, 各点から障害物までの距離 m, 入口の内側の点 ix, iz)"""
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
    return occ, dist, ix, iz


def narrow(S):
    """入口から各区画・各席までの道で、いちばん狭い所。-> [dict(名前, 幅, 点, 端=(a,b), 道)]（行けない所は幅0）"""
    import heapq
    occ, dist, ix, iz = clear_map(S)
    nz, nx = occ.shape
    k = 2                                                             # 5cm のます目で道を探す
    d = dist[::k, ::k]; H, W = d.shape
    y0, x0 = max(iz // k - 8, 0), max(ix // k - 8, 0)
    win = d[y0:iz // k + 9, x0:ix // k + 9]
    s = np.unravel_index(int(np.argmax(win)), win.shape); start = (int(s[0]) + y0, int(s[1]) + x0)
    best = np.zeros((H, W)); cost = np.full((H, W), 1e9); prev = {}
    best[start] = d[start]; cost[start] = 0
    heap = [(-float(d[start]), 0.0, start)]                           # 最も広く通れる道。同じ広さなら短く、壁から離れて
    done = np.zeros((H, W), bool)
    while heap:
        b, c, (y, x) = heapq.heappop(heap)
        if done[y, x]:
            continue
        done[y, x] = True
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1)):
            v, u = y + dy, x + dx
            if not (0 <= v < H and 0 <= u < W) or done[v, u] or d[v, u] < 0.1:
                continue
            nb, nc = min(-b, float(d[v, u])), c + (abs(dy) + abs(dx)) ** 0.5 * (1 + 0.15 / float(d[v, u]))
            if (nb, -nc) > (best[v, u], -cost[v, u]):
                best[v, u], cost[v, u], prev[(v, u)] = nb, nc, (y, x)
                heapq.heappush(heap, (-nb, nc, (v, u)))
    goals = []
    for q in S.CASE['区画']:
        m = np.zeros((H, W), bool); g = G * k
        m[int(q['z'] / g):int((q['z'] + q['奥行']) / g), int(q['x'] / g):int((q['x'] + q['幅']) / g)] = True
        goals.append((q['名前'], m))
    yy, xx = np.mgrid[0:H, 0:W] * G * k
    seats = {}
    for n, x, z in S.SEATS:
        seats.setdefault(n, []).append((x, z))
    for n, ps in seats.items():
        for i, (x, z) in enumerate(ps):
            goals.append(((n, i), np.hypot(xx - x, yy - z) < 0.75))
    out, worst = [], {}
    for name, m in goals:
        w = np.where(m & done, best, 0); j = np.unravel_index(int(np.argsort(-w, axis=None)[0 if isinstance(name, tuple) else 10]), w.shape)   # 部屋は、体が入る広さまで届くこと
        if w[j] <= 0:
            r = dict(名前=name, 幅=0.0, 点=None, 端=None, 道=[])
        else:
            path = [tuple(int(v) for v in j)]
            while path[-1] in prev:
                path.append(prev[path[-1]])
            p = min(path, key=lambda q: d[q]); cy, cx = p[0] * k, p[1] * k
            r_ = int(dist[cy, cx] / G) + 3                             # いちばん近い障害物と、その反対側
            pad = np.pad(occ, r_ + 1, constant_values=1)[cy:cy + 2 * r_ + 3, cx:cx + 2 * r_ + 3]
            oy, ox = np.nonzero(pad); oy, ox = oy - r_ - 1, ox - r_ - 1; n_ = int(np.argmin(oy ** 2 + ox ** 2))
            v = np.array((ox[n_], oy[n_])) * G; c = np.array((cx + 0.5, cy + 0.5)) * G; u = v / max(np.linalg.norm(v), 1e-6)
            half = float(dist[cy, cx])
            r = dict(名前=name, 幅=round(half * 2, 2), 点=tuple(c), 端=(tuple(c - u * half), tuple(c + u * half)), 道=[((b + .5) * G * k, (a + .5) * G * k) for a, b in path])
        if isinstance(name, tuple):                                    # 席はまとまりごとに、いちばん狭いもの
            n = name[0] + 'の席'; r['名前'] = n
            if n not in worst or r['幅'] < worst[n]['幅']:
                worst[n] = r
        else:
            out.append(r)
    return out + list(worst.values())


def widths(S):
    occ, dist, ix, iz = clear_map(S)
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
