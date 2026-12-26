"""見くらべ用に、設定画の四方向を切り抜いて一枚に並べる： python3 tools/people/kiri.py 切り抜き置き場 出力先
並びは 正面・右向き・後ろ・左向き。人物の高さをそろえ、体のまん中を枠のまん中に置く"""
import sys, json, cv2, numpy as np
from PIL import Image
src, out = sys.argv[1:3]; H, W = 720, 420; ID = {'00': 'yuki', '01': 'aya', '02': 'neo', '03': 'matsu', '04': 'machi', '05': 'hoshi', '06': 'oto', '07': 'cat', '08': 'cosmos'}
for k, name in ID.items():
    o = np.zeros((H, W * 4, 4), np.uint8)
    for v in range(4):
        i = {1: 3, 3: 1}.get(v, v) if k in ('01', '02', '03') else v; m = cv2.imread(f'{src}/{k}_{i}.png', -1); a = m[..., 3] > 100; ys = np.where(a.sum(1) > 2)[0]; m = m[ys.min():ys.max() + 1]; s = (H - 20) / m.shape[0]; s = min(s, (W - 8) / m.shape[1]); m = cv2.resize(m, None, fx=s, fy=s, interpolation=cv2.INTER_CUBIC); x = (W - m.shape[1]) // 2; y = H - 10 - m.shape[0]; o[y:y + m.shape[0], v * W + x:v * W + x + m.shape[1]] = m
    Image.fromarray(o[..., [2, 1, 0, 3]]).save(f'{out}/{name}.webp', quality=86, method=5); print(name)
