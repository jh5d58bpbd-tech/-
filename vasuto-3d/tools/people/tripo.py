"""ユキ。形は本人が Tripo で作った立体、色と顔は設定画の四方向の絵を焼きつけたものを、ゲームの体の形式へ詰める：
python tools/people/tripo.py 中間物の置き場 出力先
Tripo の無料版で作った立体は、公開・非商用の条件がある。売る前に有料版で作り直すこと"""
import sys, json, zlib, numpy as np
from PIL import Image
src, out = sys.argv[1:3]; k = json.load(open(src + '/k.json')); n, st = k['nv'], k['st']; M = np.fromfile(src + '/k.bin', np.uint8)[:n * st * 4].view(np.float32).reshape(n, st); F = np.fromfile(src + '/k_small.bin', np.uint32).reshape(-1, 3).astype(int)
u = np.unique(F); mp = np.full(n, -1); mp[u] = np.arange(len(u)); F = mp[F]; M = M[u]; n = len(M); assert n < 65536
q = np.zeros(n, dtype=[('p', '<i2', 3), ('n', 'i1', 3), ('s', 'u1'), ('k', 'u1', 4), ('w', 'u1', 4), ('a', 'u1'), ('z', 'u1')])
q['p'] = np.round(M[:, :3] / 2 * 32767); q['n'] = np.round(M[:, 3:6] * 127); q['s'] = 128; q['k'][:, 0] = M[:, 8]; q['k'][:, 1] = M[:, 9]; q['w'][:, 1] = np.round(M[:, 10] * 255); q['w'][:, 0] = 255 - q['w'][:, 1]; q['a'] = np.clip(M[:, 11] * 255, 0, 255)
uv = np.round(np.clip(M[:, 6:8], 0, 1) * 65535).astype('<u2'); hd = json.dumps({'v': n, 'i': F.size, 'bind': k['bind'], 'px': [1, 1, 0], 'uv': 1, 'eye': json.load(open(src + '/eyes.json'))}).encode(); hd += b' ' * (-len(hd) % 4); ix = F.astype('<u2').tobytes(); ix += b'\0' * (-len(ix) % 4)
open(out + '/yuki.bin', 'wb').write(np.uint32(len(hd)).tobytes() + hd + zlib.compress(q.tobytes() + ix + uv.tobytes(), 9)); Image.open(src + '/col.png').save(out + '/yuki.webp', quality=90, method=5); print('点', n, '面', len(F))
