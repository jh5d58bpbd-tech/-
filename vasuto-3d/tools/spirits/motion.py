"""五つの動き。待機 idle、移動 move、攻撃 attack（0.8秒で当たる）、ほどかれる unravel、光の粒になる light"""
import numpy as np
from math import pi
ease = lambda a, b, t: (lambda x: x * x * (3 - 2 * x))(np.clip((t - a) / (b - a), 0, 1))
def quat(e):
    e = np.radians(e) / 2; cx, cy, cz = np.cos(e).T; sx, sy, sz = np.sin(e).T
    return np.stack([sx * cy * cz + cx * sy * sz, cx * sy * cz - sx * cy * sz, cx * cy * sz + sx * sy * cz, cx * cy * cz - sx * sy * sz], 1)
def clips(s, i, names, par, P):
    stone = i == 3; props = [n for n in names if n not in ('root', 'waist', 'tail', 'chest', 'head', 'armL', 'armR', 'oku') and not n.startswith('hikari')]; out = {}
    loc = {n: P[n] - (P[par[n]] if par[n] else 0) for n in names}; amp = .3 if stone else 1.
    def pose(kind, t, T):
        n = len(t); w = 2 * pi * t / T; R = {k: np.zeros((n, 3)) for k in names}; D = {k: np.zeros((n, 3)) for k in names}; C = {k: np.ones((n, 3)) for k in names}; sn = np.sin
        def float_(k=1.):
            D['root'][:, 1] += .045 * sn(w) * amp * k + (0 if stone else .05); R['waist'][:, 2] += 2.2 * sn(w + .4) * amp * k; R['chest'][:, 2] += 1.6 * sn(w + 1.1) * amp * k; R['chest'][:, 0] += 1.6 * sn(w) * amp * k; R['head'][:, 0] += 2.4 * sn(w + .9) * amp * k; R['head'][:, 1] += 5 * sn(w + 2) * amp * k; R['tail'][:, 2] += -6 * sn(w + 1.6) * amp * k; R['tail'][:, 0] += 5 * sn(w + .3) * amp * k
            C['chest'][:, 0] *= 1 + .012 * sn(w); C['chest'][:, 2] *= 1 + .03 * sn(w)
            for a, sg in (('armL', 1), ('armR', -1)):
                if a in R: R[a][:, 2] += 4 * sn(w + .7 * sg) * k; R[a][:, 0] += 3 * sn(w + 1.5) * k
            for q, p in enumerate(props):
                f = q * 1.7
                if p in ('kippu', 'suzu', 'tokei', 'fusa', 'fude1', 'fude2'): R[p][:, 2] += 8 * sn(w + f + 1) * k; R[p][:, 0] += 6 * sn(w + f) * k
                if p.startswith('hari1'): u = t / T * 8; R[p][:, 2] -= 45 * (np.floor(u) + ease(0, .28, u - np.floor(u)))
                if p.startswith('hari2'): R[p][:, 2] += 26 * sn(w) + 7 * sn(w * 6)
                if p.startswith(('neon', 'kakera', 'onpu')) and p != 'onpu0': D[p][:, 1] += .035 * sn(w + f); D[p][:, 0] += .02 * sn(w + f * 1.3); R[p][:, 2] += 7 * sn(w + f * .8); R[p][:, 1] += 16 * sn(w + f)
                if p.startswith('ha') and i == 6: D[p][:, 1] += .06 * sn(w + f); D[p][:, 0] += .05 * np.cos(w + f); R[p][:, 1] += 30 * sn(w + f); R[p][:, 2] += 20 * sn(w + f * .6)
                if p.startswith(('matsu', 'seiza', 'ito')): R[p][:, 2] += 2.6 * sn(w + f); R[p][:, 1] += 5 * sn(w + f + 1)
                if p.startswith('gosen'): R[p][:, 1] += 9 * sn(w + f); D[p][:, 1] += .02 * sn(w + f)
                if p in ('gaku',): R[p][:, 2] += 1.5 * sn(w); R[p][:, 0] += 2 * sn(w + 1)
                if p == 'tsuki': R[p][:, 2] += 3 * sn(w + .5); D[p][:, 1] += .015 * sn(w)
                if p.startswith('hoshi'): C[p] *= (1 + .16 * sn(w * 2 + f))[:, None]
            if i == 6: R['chest'][:, 2] += 7 * sn(w); R['waist'][:, 1] += 8 * sn(w); C['oku'][:, :2] *= (1 + .03 * sn(w))[:, None]
        if kind == 'idle': float_()
        if kind == 'move':
            float_(1.3); R['root'][:, 0] += 5 if stone else 11; R['waist'][:, 0] += 6 * amp; R['tail'][:, 0] += (20 + 7 * sn(w * 2)) * amp; R['tail'][:, 2] += 9 * sn(w * 2 + 1) * amp; R['head'][:, 0] -= 7
            if stone: R['root'][:, 2] += 4 * sn(w); D['root'][:, 1] += .05 * np.abs(sn(w))
            if i == 6: R['chest'][:, 2] += 16 * sn(w)
        if kind == 'attack':
            float_(.4); a, b, r = ease(0, .55, t), ease(.62, .82, t), ease(.98, T, t); wd = a * (1 - b); hi = b * (1 - r)
            R['chest'][:, 0] += -15 * wd * (.6 + .4 * amp) + 24 * hi * (.6 + .4 * amp); R['waist'][:, 0] += -6 * wd + 10 * hi; R['head'][:, 0] += -9 * wd + 12 * hi; R['tail'][:, 0] += 18 * wd * amp - 24 * hi * amp; D['root'][:, 2] += -.16 * wd + .5 * hi; D['root'][:, 1] += .12 * wd * amp - .06 * hi; R['chest'][:, 1] += (26 * wd - 22 * hi) * (.7 if stone else 1)
            for k, sg in (('armL', 1), ('armR', -1)):
                if k in R: R[k][:, 2] += sg * (-26 * wd + 20 * hi); R[k][:, 0] += -30 * wd - 34 * hi; D[k][:, 2] += .14 * hi
            for q, p in enumerate(props):
                o = P[p] - P['chest']; o = o / max(np.linalg.norm(o[:2]), .1)
                if p == 'hari1': R[p][:, 2] -= 720 * ease(.1, 1., t)
                elif p == 'hari2': R[p][:, 2] -= 360 * ease(.1, 1., t)
                elif p.startswith(('neon', 'kakera', 'onpu', 'ha')) and p not in ('onpu0', 'hari1', 'hari2'): D[p] += np.outer(wd, [o[0] * .16, o[1] * .16, -.1]) + np.outer(hi, [-o[0] * .22, -o[1] * .1, .75]); R[p][:, 2] += 160 * b * (1 if q % 2 else -1) * (1 - r)
                elif p in ('kippu',): D[p][:, 2] += .35 * hi; R[p][:, 1] += 60 * hi
                elif p == 'gaku': D[p][:, 2] += .05 * wd + .32 * hi; R[p][:, 0] += 6 * hi
                elif p.startswith('gosen'): R[p][:, 1] += -50 * wd + 70 * hi; C[p] *= (1 + .25 * hi)[:, None]
                elif p == 'tsuki': D[p][:, 2] += .1 * hi; D[p][:, 1] += .05 * wd + .04 * hi; R[p][:, 2] += 26 * wd - 40 * hi
                elif p.startswith('ie'): D[p][:, 2] += .05 * hi
                elif p.startswith(('matsu', 'seiza')): R[p][:, 2] += -14 * wd + 18 * hi; R[p][:, 0] += 14 * hi
            if i == 6: R['chest'][:, 2] += 34 * wd - 52 * hi; C['chest'] *= (1 + .16 * hi - .1 * wd)[:, None]
        if kind in ('unravel', 'light'):
            u = ease(0, T, t) if kind == 'unravel' else np.ones(n); z = np.zeros(n) if kind == 'unravel' else t / T; g = u + .5 * z
            D['root'][:, 1] += (.05 if stone else .05) + .18 * g; R['chest'][:, 1] += 34 * g * (.4 if stone else 1); R['waist'][:, 1] += 30 * g * (.3 if stone else 1); R['tail'][:, 1] += 40 * g; R['head'][:, 0] += -14 * g; R['chest'][:, 0] += -8 * g; C['tail'][:, 0] *= 1 - .35 * u; C['tail'][:, 1] *= 1 + .35 * u; C['chest'][:, 0] *= 1 + .10 * u; C['chest'][:, 2] *= 1 - .2 * u
            for k, sg in (('armL', 1), ('armR', -1)):
                if k in R: R[k][:, 2] += sg * -34 * g; R[k][:, 0] += -26 * g
            for q, p in enumerate(props):
                o = P[p] - P['chest']; o = np.array([o[0], o[1], 0]) / max(np.linalg.norm(o[:2]), .12); far = .16 if par[p] not in ('root', 'chest', 'head', 'waist') else .34 if not p.startswith('ie') else .2
                D[p] += np.outer(g, [o[0] * far, o[1] * far * .6 + .16, .12 if P[p][2] >= 0 else -.1]); R[p] += np.outer(g, [14 * (-1) ** q, 40 * (-1) ** (q // 2), 30 * (-1) ** q])
            if i == 6: R['chest'][:, 2] += -48 * g; C['chest'][:, :2] *= (1 + .28 * u)[:, None]
            if kind == 'light':
                for k, a in (('tail', 0), ('head', .28), ('armL', .15), ('armR', .15)):
                    if k in C: C[k] *= np.maximum(1 - ease(a, a + .5, z), 1e-3)[:, None]
                C['root'] *= np.maximum(1 - ease(.35, .95, z), 1e-3)[:, None]; D['root'][:, 1] += .9 * ease(.35, .95, z)
                for q, p in enumerate(props): C[p] *= np.maximum(1 - ease(.05 + .03 * q, .5 + .03 * q, z), 1e-3)[:, None]
                for k in range(6): h = f'hikari{k}'; e = ease(.03 + .05 * k, .35 + .05 * k, z); C[h] *= np.maximum(e * (1 - ease(.75, 1, z)), 1e-4)[:, None] ; D[h] += np.stack([.25 * np.sin(k * 2.1 + z * 2.5) * z, (.35 + .16 * k) * z ** 1.3 * 1.8, .2 * np.cos(k * 1.7 + z * 2) * z], 1); R[h][:, 1] += 80 * z * (-1) ** k
        if i == 6: R['oku'][:, 2] -= R['chest'][:, 2]  # 門はいつも、まっすぐ立つ
        if kind != 'light':
            for k in range(6): C[f'hikari{k}'] *= 1e-4
        return R, D, C
    for kind, T, fps in (('idle', 4., 8), ('move', 2., 12), ('attack', 1.5, 20), ('unravel', 1.7, 10), ('light', 1.6, 14)):
        n = int(T * fps) + 1; t = np.linspace(0, T, n); R, D, C = pose(kind, t, T); tr = {}
        for k in names:
            q = quat(R[k]); 
            for a in range(1, n):
                if (q[a] * q[a - 1]).sum() < 0: q[a] *= -1
            if np.abs(R[k]).max() > .01: tr[(k, 'rotation')] = q
            else: tr[(k, 'rotation')] = q[:1].repeat(n, 0) if k in ('root',) else None
            if np.abs(D[k]).max() > 1e-4: tr[(k, 'translation')] = D[k] + loc[k]
            tr[(k, 'scale')] = C[k] if np.abs(C[k] - 1).max() > 1e-4 else None
        out[kind] = (t, {k: v for k, v in tr.items() if v is not None})
    return out
