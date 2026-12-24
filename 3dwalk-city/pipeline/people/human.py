"""CC0の人体データ（HumanForge がまとめた MakeHuman 由来の形・髪・服）を読み、体つき・服・髪を合わせて、腕を下ろした立ち姿にする。
形の組み立て方だけを自分で書いたもの。データの出典は README の「素材」"""
import gzip, json, struct, os, numpy as np
SRC = os.environ.get('HUMAN_SRC', ''); T = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}; S = dict(SCALAR=1, VEC2=2, VEC3=3, VEC4=4)
def glb(p):
    b = gzip.open(p).read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); base = 28 + n; out = {}; pr = j['meshes'][0]['primitives'][0]
    def rd(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t = np.dtype(T[a['componentType']]); k = S[a['type']]; st = v.get('byteStride', t.itemsize * k); o = base + v.get('byteOffset', 0) + a.get('byteOffset', 0); d = np.ndarray((a['count'], k), t, b, o, (st, t.itemsize)).copy()
        return np.maximum(-1, d / np.iinfo(t).max).astype('f4') if a.get('normalized') else d
    for k, i in pr['attributes'].items(): out[k] = rd(i)
    out['I'] = rd(pr['indices']).reshape(-1, 3).astype('i4'); return out
class Pack:
    def __init__(s, src=SRC):
        s.src = src; s.man = json.load(open(f'{src}/manifest.json')); sh = s.man['shapes']; raw = np.frombuffer(gzip.open(f"{src}/{sh['file']}").read(), 'u1'); N = s.N = s.man['vertexCount']
        def p16(at, n): return np.cumsum(raw[at:at + n].astype('i8') | raw[at + n:at + 2 * n].astype('i8') << 8) & 0xffff
        s.base = np.stack([sh['baseMin'][k] + p16(sh['baseOffset'] + k * N * 2, N) * sh['baseScale'][k] for k in range(3)], 1); s.mor = {}
        for m in sh['morphs']:
            n, at = m['count'], m['offset']; idx = p16(at, n); at += n * 2; d = np.empty((n, 3))
            for k in range(3):
                if m['bits'] == 8: v = np.cumsum(raw[at:at + n].astype('i8')) & 255; v = np.where(v > 127, v - 256, v); at += n
                else: v = p16(at, n); v = np.where(v > 32767, v - 65536, v); at += 2 * n
                d[:, k] = v * m['scale']
            s.mor[m['name']] = (idx, d)
        s.prox = {f"{p['kind']}-{p['id']}": p for p in s.man['proxies']}; s.body = glb(f"{src}/{s.man['body']['file']}"); s.c = {}
    def get(s, k):
        if k not in s.c: s.c[k] = glb(f"{s.src}/{s.prox[k]['file']}")
        return s.c[k]
    def shape(s, g=.5, years=25, muscle=.5, weight=.5, height=.5, asian=.8, detail={}, expr={}):
        P = s.base.copy()
        def add(n, w):
            if abs(w) > 1e-4: i, d = s.mor[n]; P[i] += d * w
        add('macro/sexF', max(0, 1 - 2 * g)); add('macro/sexM', max(0, 2 * g - 1))
        for v, n in ((muscle, 'muscle'), (weight, 'weight'), (.5 + (height - .5) * .36, 'height')):
            k, a = ('Up', 2 * v - 1) if v >= .5 else ('Down', 1 - 2 * v); add(f'macro/{n}{k}F', a * (1 - g)); add(f'macro/{n}{k}M', a * g)
        k, a = ('Young', (25 - years) / 7) if years < 25 else ('Old', (years - 25) / 65); add(f'macro/age{k}F', a * (1 - g)); add(f'macro/age{k}M', a * g)
        for r, w in (('asian', asian), ('caucasian', 1 - asian)): add(f'macro/{r}F', w * (1 - g)); add(f'macro/{r}M', w * g)
        for n, w in detail.items(): add(n, w)
        for n, w in expr.items(): add('expr/' + n, w)
        P[:, 1] -= P[s.man['groundVerts'], 1].mean(); return P
    def fit(s, k, P):
        g = s.get(k); r = g['_REFS'].astype('i4'); w = g['_REFW']; sc = np.array([abs(P[a, i] - P[b, i]) / d for i, (a, b, d) in enumerate(s.prox[k]['scale'])]); return (P[r] * w[:, :, None]).sum(1) + g['_OFFS'] * sc
    def bones(s, P): return np.array([[P[b['head']].mean(0), P[b['tail']].mean(0)] for b in s.man['bones']])
def rot(ax, a):
    ax = np.asarray(ax, float) / np.linalg.norm(ax); c, q = np.cos(a), np.sin(a); x, y, z = ax; K = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]]); return np.eye(3) + q * K + (1 - c) * K @ K
def between(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); v = np.cross(a, b); s = np.linalg.norm(v); return np.eye(3) if s < 1e-6 else rot(v, np.arctan2(s, a @ b))
NM = 'Hips Spine Chest Neck Head LShoulder LArm LFore LHand RShoulder RArm RFore RHand LUp LLeg LFoot RUp RLeg RFoot'.split(); PAR = [-1, 0, 1, 2, 3, 2, 5, 6, 7, 2, 9, 10, 11, 0, 13, 14, 0, 16, 17]
def relax(pk, B):
    """腕を下ろし、ひじと指を少し曲げた姿にする行列（骨ごと）と、新しい関節の位置"""
    names = [b['name'].split(':')[1] for b in pk.man['bones']]; par = [b['parent'] for b in pk.man['bones']]; L = [None] * len(names); G = [None] * len(names)
    for i, n in enumerate(names):
        h, t = B[i]; R = np.eye(3); sx = 1 if n.startswith('Left') else -1; PR = G[par[i]][0] if par[i] >= 0 else np.eye(3); d = PR @ (t - h)
        if n.endswith('Shoulder'): R = rot((0, 0, 1), -sx * .06)
        elif n in ('LeftArm', 'RightArm'): R = between(d, np.array([sx * .105, -1, -.02]))
        elif n.endswith('ForeArm'): R = between(d, np.array([sx * .02, -1, .17]))
        elif n in ('LeftHand', 'RightHand'): R = between(d, np.array([-sx * .03, -1, .12]))
        elif n.endswith('UpLeg'): R = between(d, np.array([sx * .055, -1, .02]))
        elif n.endswith('Leg'): R = between(d, np.array([sx * .015, -1, -.03]))
        elif n.endswith('Foot'): R = PR.T @ rot((0, 1, 0), -sx * .10)
        elif 'Thumb' in n: R = rot((0, 0, 1), -sx * .10) @ rot((1, 0, 0), .16 if n.endswith('1') else .05)
        elif 'Hand' in n: # 指：手のひら側へ、少しずつ曲げる
            H = names.index(n[:4 if sx > 0 else 5] + 'Hand'); ax = np.array([0, 0, 1.]); k = int(n[-1]); hd = G[H][0] @ (B[H, 1] - B[H, 0]); R = between(d, d / np.linalg.norm(d) * .45 + hd / np.linalg.norm(hd) * .55) if k == 1 else np.eye(3); R = rot(ax, -sx * [.24, .42, .32][k - 1]) @ R
        W = R @ PR; p = G[par[i]][0] @ h + G[par[i]][1] if par[i] >= 0 else h; G[i] = (W, p - W @ h)
    M = np.array([np.hstack([w, p[:, None]]) for w, p in G]); J = np.array([M[i, :, :3] @ B[i, 0] + M[i, :, 3] for i in range(len(names))]); return M, J, names
def lbs(P, j, w, M): j = j.astype('i4'); w = w / np.maximum(w.sum(1, keepdims=True), 1e-6); q = np.einsum('nkab,nb->nka', M[j][:, :, :, :3], P) + M[j][:, :, :, 3]; return (q * w[:, :, None]).sum(1)
def merged(names):
    o = []
    for n in names:
        s = 'L' if n.startswith('Left') else 'R'; q = n.replace('Left', '').replace('Right', ''); o.append(NM.index({'Hips': 'Hips', 'Spine': 'Spine', 'Spine1': 'Chest', 'Spine2': 'Chest', 'Neck': 'Neck', 'Head': 'Head'}.get(n) or s + ('Hand' if q.startswith('Hand') else {'Shoulder': 'Shoulder', 'Arm': 'Arm', 'ForeArm': 'Fore', 'UpLeg': 'Up', 'Leg': 'Leg', 'Foot': 'Foot', 'ToeBase': 'Foot'}[q])))
    return np.array(o)
