"""人物の体と動きを、Blender などで開ける GLB に書き出す： python3 tools/people/glb.py 動き.json 出力先
絵は四方向の設定画そのまま。面ごとに、いちばん正面から見える絵を貼る"""
import sys, json, struct, zlib, io, math, numpy as np
from pathlib import Path
from PIL import Image
root = Path(__file__).resolve().parents[2]; clips = json.load(open(sys.argv[1])); out = Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
NM = ['hips','spine','head','armL','foreL','handL','armR','foreR','handR','legL','shinL','footL','legR','shinR','footR','blade','skirt','hair','saya']
PAR = dict(hips=None, spine='hips', head='spine', armL='spine', foreL='armL', handL='foreL', armR='spine', foreR='armR', handR='foreR', legL='hips', shinL='legL', footL='shinL', legR='hips', shinR='legR', footR='shinR', blade='handR', skirt='hips', hair='head', saya='hips')
def quat(v): # 回す順は YXZ
    x, y, z = (math.radians(a) / 2 for a in v); c1, c2, c3, s1, s2, s3 = math.cos(x), math.cos(y), math.cos(z), math.sin(x), math.sin(y), math.sin(z)
    return (s1*c2*c3 + c1*s2*s3, c1*s2*c3 - s1*c2*s3, c1*c2*s3 - s1*s2*c3, c1*c2*c3 + s1*s2*s3)
for f in sorted((root / 'src/people').glob('*.bin')):
    b = f.read_bytes(); n = struct.unpack('<I', b[:4])[0]; h = json.loads(b[4:4+n]); d = zlib.decompress(b[4+n:]); V, I = h['v'], h['i']; bind, px = h['bind'], h['px']
    q = np.frombuffer(d, np.dtype([('p','<i2',3),('n','i1',3),('s','u1'),('k','u1',4),('w','u1',4),('a','u1'),('z','u1')]), V); idx = np.frombuffer(d, '<u2', I, V * 20).reshape(-1, 3)
    P = q['p'] / 32767 * 2; N = q['n'] / 127.; N = N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-6); sd = q['s'] / 255 * 2; fl = q['z']
    mir = (fl & 1) > 0; Q, M = P.copy(), N.copy(); Q[mir, 0] *= -1; M[mir, 0] *= -1
    k = np.stack([np.maximum(M[:,2],0), np.maximum(-M[:,0],0)*sd, np.maximum(-M[:,2],0), np.maximum(M[:,0],0)*sd], 1); face = k[idx].sum(1)
    adj = {}; [adj.setdefault((min(a, b_), max(a, b_)), []).append(t) for t, tri in enumerate(idx) for a, b_ in ((tri[0], tri[1]), (tri[1], tri[2]), (tri[2], tri[0]))] # 小さな飛び地をなくして、継ぎ目を減らす
    pr = np.array([e for e in adj.values() if len(e) == 2]); 
    for _ in range(10): s_ = face.copy(); np.add.at(s_, pr[:,0], face[pr[:,1]] * .6); np.add.at(s_, pr[:,1], face[pr[:,0]] * .6); face = s_ / s_.sum(1, keepdims=True).clip(1e-6)
    v4 = face.argmax(1); key = (idx.astype(np.int64) * 4 + v4[:, None]).ravel(); uq, inv = np.unique(key, return_inverse=True); vi, vw = uq // 4, uq % 4; F = inv.reshape(-1, 3)
    u = np.choose(vw, [Q[vi,0], Q[vi,2], -Q[vi,0], -Q[vi,2]]) * px[0] + .5; twin = ((fl[vi] & 2) > 0) & (vw == 3); col = np.where(twin, 1, vw); u = np.where(twin, -Q[vi,2] * px[0] + .5, u); uv = np.stack([(np.clip(u, .004, .996) + col) / 4, 1 - (1 - px[2] - Q[vi,1] * px[1]) if 0 else px[2] + (1 - px[2] - Q[vi,1] * px[1]) - px[2]], 1)
    if h.get('uv'): # 一枚の絵を巻いた体（ユキ）
        vi = np.arange(V); F = idx.astype(np.int64); o_ = V * 20 + I * 2; o_ += -o_ % 4; uv = np.frombuffer(d, '<u2', V * 2, o_).reshape(-1, 2) / 65535
    buf = bytearray(); vs, ac = [], []
    def add(a, ct, ty, tgt=None, mm=False):
        while len(buf) % 4: buf.append(0)
        raw = a.tobytes(); w = {'bufferView': len(vs), 'componentType': ct, 'count': len(a), 'type': ty}; x = {'buffer': 0, 'byteOffset': len(buf), 'byteLength': len(raw)}
        if tgt: x['target'] = tgt
        if mm: w['min'] = np.atleast_1d(a.min(0)).tolist(); w['max'] = np.atleast_1d(a.max(0)).tolist()
        vs.append(x); buf.extend(raw); ac.append(w); return len(ac) - 1
    f4 = lambda a: np.asarray(a, np.float32); W = q['w'][vi].astype(float); W /= W.sum(1, keepdims=True); K = np.where(W > 0, q['k'][vi], 0).astype(np.uint8)
    at = {'POSITION': add(f4(P[vi]), 5126, 'VEC3', 34962, True), 'NORMAL': add(f4(N[vi]), 5126, 'VEC3', 34962), 'TEXCOORD_0': add(f4(uv), 5126, 'VEC2', 34962), 'JOINTS_0': add(K, 5121, 'VEC4', 34962), 'WEIGHTS_0': add(f4(W), 5126, 'VEC4', 34962)}; ii = add(F.astype(np.uint32).ravel(), 5125, 'SCALAR', 34963)
    iv = np.tile(np.eye(4), (19, 1, 1)); iv[:, 3, :3] = [[-x for x in bind[m]] for m in NM]; ib = add(f4(iv.reshape(19, 16)), 5126, 'MAT4')
    nodes = [{'name': m, 'translation': [a - c for a, c in zip(bind[m], bind[PAR[m]] if PAR[m] else (0, 0, 0))]} for m in NM]
    for m in NM:
        if PAR[m]: nodes[NM.index(PAR[m])].setdefault('children', []).append(NM.index(m))
    nodes += [{'name': f.stem, 'mesh': 0, 'skin': 0}, {'name': 'root', 'children': [0, 19]}]; an = []
    for name, c in clips[f.stem].items():
        ks = c['keys']; t = add(f4(np.linspace(0, c['len'], len(ks))), 5126, 'SCALAR', None, True); ac[t]['min'], ac[t]['max'] = [0.], [float(np.float32(c['len']))]; sm, ch = [], []
        for j, m in enumerate(NM):
            r = f4([quat(p.get(m, (0, 0, 0))) for p in ks])
            for e in range(1, len(r)):
                if r[e] @ r[e-1] < 0: r[e] *= -1
            if np.ptp(r, 0).max() < 1e-5 and abs(r[0][3]) > .99999: r = r[[0, -1]]; tt = add(f4([0, c['len']]), 5126, 'SCALAR', None, True); ac[tt]['min'], ac[tt]['max'] = [0.], [float(np.float32(c['len']))]
            else: tt = t
            ch.append({'sampler': len(sm), 'target': {'node': j, 'path': 'rotation'}}); sm.append({'input': tt, 'output': add(r, 5126, 'VEC4')})
        hp = f4([[bind['hips'][0], bind['hips'][1] + (p.get('y') or 0), bind['hips'][2] + (p.get('z') or 0)] for p in ks]); ch.append({'sampler': len(sm), 'target': {'node': 0, 'path': 'translation'}}); sm.append({'input': t, 'output': add(hp, 5126, 'VEC3')}); an.append({'name': name, 'samplers': sm, 'channels': ch})
    im = Image.open(root / f'src/people/{f.stem}.webp').convert('RGB'); io_ = io.BytesIO(); im.save(io_, 'JPEG', quality=93, subsampling=0); raw = io_.getvalue()
    while len(buf) % 4: buf.append(0)
    vs.append({'buffer': 0, 'byteOffset': len(buf), 'byteLength': len(raw)}); buf.extend(raw)
    while len(buf) % 4: buf.append(0)
    j = {'asset': {'version': '2.0', 'generator': 'vasuto tools/people/glb.py'}, 'scene': 0, 'scenes': [{'nodes': [20]}], 'nodes': nodes, 'meshes': [{'primitives': [{'attributes': at, 'indices': ii, 'material': 0}]}], 'skins': [{'joints': list(range(19)), 'inverseBindMatrices': ib, 'skeleton': 0}], 'materials': [{'name': f.stem, 'doubleSided': True, 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': .85}}], 'textures': [{'source': 0, 'sampler': 0}], 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}], 'images': [{'mimeType': 'image/jpeg', 'bufferView': len(vs) - 1}], 'animations': an, 'accessors': ac, 'bufferViews': vs, 'buffers': [{'byteLength': len(buf)}]}
    js = json.dumps(j, separators=(',', ':'), ensure_ascii=False).encode(); js += b' ' * (-len(js) % 4); (out / f'{f.stem}.glb').write_bytes(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(buf)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(buf), 0x004E4942) + bytes(buf)); print(f.stem, '点', len(vi), '面', len(F), (out / f'{f.stem}.glb').stat().st_size // 1024, 'KB', list(clips[f.stem]))
