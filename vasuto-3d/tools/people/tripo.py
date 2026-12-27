"""ユキ。形は本人が Tripo で作った立体、色と顔は設定画の四方向の絵を焼きつけたものを、ゲームの体の形式へ詰める：
python tools/people/tripo.py 中間物の置き場 出力先
Tripo の無料版で作った立体は、公開・非商用の条件がある。売る前に有料版で作り直すこと"""
import sys, json, zlib, numpy as np
from PIL import Image
src, out = sys.argv[1:3]; meta = k = json.load(open(src + '/k.json')); n, st = k['nv'], k['st']; M = np.fromfile(src + '/k.bin', np.uint8)[:n * st * 4].view(np.float32).reshape(n, st); F = np.fromfile(src + '/k_small.bin', np.uint32).reshape(-1, 3).astype(int)
u = np.unique(F); mp = np.full(n, -1); mp[u] = np.arange(len(u)); F = mp[F]; M = M[u]; n = len(M); assert n < 65536
# 細い毛束。立体の毛の流れをたどって髪の上に重ね、毛先は透けて終わる
from scipy.spatial import cKDTree
h = np.load(src + '/licin.npz'); Pv, Nv, fl = h['Pv'] * 1.72, h['Nv'], h['fl_']; tr = cKDTree(Pv); lt = cKDTree(M[:, :3]); rg = np.random.default_rng(7); im = np.asarray(Image.open(src + '/col.png').convert('L')).astype(float)
c0 = np.array([.02, 1.56, -.01]); out_ = ((Pv - c0) * Nv).sum(1) > .03; pool = np.where(out_ & (Pv[:, 1] > 1.0) & (Pv[:, 1] < 1.66))[0]; sk_ = cKDTree(M[(M[:, 12] > .5) & (M[:, 1] > 1.3)][:, :3]); V2, F2 = [], []; bv = n
for s_ in range(170):
    i = rg.choice(pool); L = rg.uniform(.14, .34); K = 13; st = L / K; p = Pv[i] + Nv[i] * .002; d = fl[i]; wd = rg.uniform(.0011, .0026); lift = rg.uniform(.0015, .007); pts = []; ph = rg.uniform(0, 6.28); free = 0
    for k in range(K + 1):
        dd, j = tr.query(p); on = dd < .02 and not free
        if on: d = d * .45 + fl[j] * .55
        else: free += 1; d = d + np.array([-.02 * (p[0] < .02), -.05, 0]) + np.array([np.sin(ph + k), 0, np.cos(ph * 2 + k)]) * .05
        d = d / np.linalg.norm(d); nn = Nv[j]; pts.append((p.copy(), d.copy(), nn)); p = p + d * st
        if on: q_ = Pv[tr.query(p)[1]]; jj = tr.query(p)[1]; e = ((p - Pv[jj]) * Nv[jj]).sum(); p = p + Nv[jj] * (np.clip(lift * np.sin(min(k / K * 2.2, 1.57)) + .0012 - e, -.006, .006))
    if pts[-1][0][1] < .80 or free > 5 or sk_.query(np.array([a[0] for a in pts]))[0].min() < .022: continue
    P_ = np.array([a[0] for a in pts]); near = lt.query(P_)[1]; hair = M[near, 8] == 17; hair |= M[near, 9] == 17
    cd = lt.query(Pv[i], k=12)[1]; uvb = M[cd, 6:8]; br = im[np.clip((uvb[:, 1] * im.shape[0]).astype(int), 0, im.shape[0] - 1), np.clip((uvb[:, 0] * im.shape[1]).astype(int), 0, im.shape[1] - 1)]; uv0 = uvb[br.argmax()]
    if br.max() < 170: continue
    for k, (a, d, nn) in enumerate(pts):
        t = k / K; w = wd * min(1, t * 5 + .15) * (1 - t) ** .55; sd = np.cross(d, nn); sd /= np.linalg.norm(sd) + 1e-9; y = a[1] / 1.72; hb = np.clip((.87 - y) / .17, 0, 1); hb = hb * hb * (3 - 2 * hb) * .72; wi = np.clip((.86 - y) / .31, 0, 1); wi = wi * wi * (3 - 2 * wi) * .8
        for sg in (-1, 1): V2.append(np.r_[a + sd * w * sg, nn, uv0, 2, 17, hb, wi, np.clip((1 - t) * 2.6, 0, .999)])
        if k: b = bv + len(V2) - 4; F2 += [(b, b + 1, b + 2), (b + 1, b + 3, b + 2)]
al = np.r_[np.ones(n), [v[12] for v in V2]]; V2 = np.array(V2, np.float32); M = np.vstack([M, V2]); F = np.vstack([F, np.array(F2) - bv + n]); n = len(M); print('細い毛束', len(V2) // 28); assert n < 65536
q = np.zeros(n, dtype=[('p', '<i2', 3), ('n', 'i1', 3), ('s', 'u1'), ('k', 'u1', 4), ('w', 'u1', 4), ('a', 'u1'), ('z', 'u1')])
q['p'] = np.round(M[:, :3] / 2 * 32767); q['n'] = np.round(M[:, 3:6] * 127); q['s'] = np.where(al >= .9995, 128, np.round(al * 124)); q['k'][:, 0] = M[:, 8]; q['k'][:, 1] = M[:, 9]; q['w'][:, 1] = np.round(M[:, 10] * 255); q['w'][:, 0] = 255 - q['w'][:, 1]; q['a'] = np.clip(M[:, 11] * 255, 0, 255)
uv = np.round(np.clip(M[:, 6:8], 0, 1) * 65535).astype('<u2'); hd = json.dumps({'v': n, 'i': F.size, 'bind': meta['bind'], 'px': [1, 1, 0], 'uv': 1, 'eye': json.load(open(src + '/eyes.json'))}).encode(); hd += b' ' * (-len(hd) % 4); ix = F.astype('<u2').tobytes(); ix += b'\0' * (-len(ix) % 4)
open(out + '/yuki.bin', 'wb').write(np.uint32(len(hd)).tobytes() + hd + zlib.compress(q.tobytes() + ix + uv.tobytes(), 9)); Image.open(src + '/col.png').save(out + '/yuki.webp', quality=90, method=5); print('点', n, '面', len(F))
