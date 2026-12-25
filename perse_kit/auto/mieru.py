"""各画角から最初に見える素材の名前を、粗い格子で調べて1行の JSON で出す（ANKEN_TABLE が必要）。"""
import json
import math

import numpy as np

import gen_scene as S

names = {v: k for k, v in S.NAMES.items()}
lo, hi, mat, group = [], [], [], []
for p in S.PRIMS:
    if p[1] in ('box', 'rbx'):
        c, h, m = np.array(p[2]), S.half_world(p), p[5]
    elif p[1] == 'cyl':
        a, b = np.array(p[2]), np.array(p[3]); c, h, m = (a + b) / 2, np.abs(a - b) / 2 + p[4], p[5]
    else:
        c, h, m = np.array(p[2]), np.array([p[4]] * 3), p[5]
    if S.MATS[m][1] == 2:
        continue
    lo.append(c - h); hi.append(c + h); mat.append(names[m]); group.append(p[0])
lo, hi, group = np.array(lo), np.array(hi), np.array(group)

out = {}
for key, view in S.VIEWS.items():
    cx, cy, cz, yaw, fov, _, shift = view['cam']
    t = math.tan(math.radians(fov) / 2)
    f = np.array([math.sin(yaw), 0, -math.cos(yaw)]); r = np.array([math.cos(yaw), 0, math.sin(yaw)]); up = np.array([0, 1, 0])
    u, v = np.meshgrid(np.linspace(-0.98, 0.98, 48), np.linspace(-0.98, 0.98, 30))
    d = f + r * (u.ravel()[:, None] * t) + up * ((v.ravel()[:, None] * 0.625 + 2 * shift) * t)
    d /= np.linalg.norm(d, axis=1)[:, None]
    inv = 1.0 / np.where(np.abs(d) < 1e-9, 1e-9, d)
    eye = np.array([cx, cy, cz])
    hide = np.isin(group, list(view.get('drop') or ()))             # 描く時に外す物だけを外す
    a = (lo[None] - eye) * inv[:, None]; b = (hi[None] - eye) * inv[:, None]
    tn = np.minimum(a, b).max(2); tf = np.maximum(a, b).min(2)
    tn = np.where((tf >= np.maximum(tn, 0)) & (tn > 0.02) & ~hide[None], tn, 1e9)
    i = tn.argmin(1)
    out[key] = [mat[k] if tn[n, k] < 1e8 else '' for n, k in enumerate(i)]
print(json.dumps(out, ensure_ascii=False))
