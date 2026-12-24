"""焼いた光（.npy 4枚）のざらつきを取り、JPEG 2枚にする。a＝いつも点いている灯り（色つき）、b＝音に反応する3組（赤緑青に1組ずつ入れる）
使い方： python light.py 部屋の名前 作業フォルダ 出力フォルダ"""
import sys, numpy as np, pyoidn
from PIL import Image
n, work, out = sys.argv[1:4]; MA, MB = 6., 3.
D = lambda i: np.clip(pyoidn.denoise(np.ascontiguousarray(np.load(f'{work}/{n}_l{i}.npy').astype('f4')), hdr=True, filter_type='RTLightmap'), 0, None)
sv = lambda a, m, p, q: Image.fromarray((np.sqrt(np.clip(np.flipud(a) / m, 0, 1)) * 255 + .5).astype('u1')).save(p, quality=q, subsampling=0, optimize=True)
a = D(0); print('static', np.percentile(a, [50, 90, 99, 99.9])); sv(a, MA, f'{out}/room-{n}-a.jpg', 88)
b = np.stack([D(i).mean(2) for i in (1, 2, 3)], 2); print('react', np.percentile(b, [50, 90, 99, 99.9])); sv(b, MB, f'{out}/room-{n}-b.jpg', 86)
