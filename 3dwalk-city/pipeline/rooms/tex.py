"""模様を、平均の明るさをそろえた1枚の帯（512×512 を縦に9枚）にする。元は Poly Haven の CC0 素材。石と金属の筋は計算でつくる
使い方： python tex.py 素材フォルダ 作業フォルダ 出力フォルダ"""
import sys, numpy as np, cv2
src, work, out = sys.argv[1:4]; S = 512; rng = np.random.default_rng(3)
L = lambda a: np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4); E = lambda a: np.where(a <= .0031308, a * 12.92, 1.055 * np.clip(a, 0, None) ** (1 / 2.4) - .055)
def noise(o=6, sx=1, sy=1, b=4):
    n = np.zeros((S, S))
    for k in range(o):
        a = rng.random((max(1, int(b * sy)) * 2 ** k, max(1, int(b * sx)) * 2 ** k)); a = np.pad(a, 2, mode='wrap'); h, w = a.shape; q = cv2.resize(a, (int(S * w / (w - 4)), int(S * h / (h - 4))), interpolation=cv2.INTER_CUBIC); y, x = (q.shape[0] - S) // 2, (q.shape[1] - S) // 2; n += q[y:y + S, x:x + S] / 2 ** k
    return (n - n.min()) / (n.max() - n.min())
T = [np.ones((S, S, 3))]
for f, rot, k in (('smoked_walnut_veneer', 0, 1.25), ('fabric_leather_02', 0, .8), ('clay_plaster', 0, 1.6), ('concrete_floor_01', 0, 1.0), ('herringbone_parquet', 0, 1), ('oak_veneer_01', 1, 1.1)):
    a = L(cv2.resize(cv2.imread(f'{src}/{f}.jpg'), (S, S), interpolation=cv2.INTER_AREA)[..., ::-1] / 255.); a = a / a.mean((0, 1)); a = np.rot90(a) if rot else a; T.append(np.clip(a, .02, 4) ** k)
n, m = noise(6), noise(5, b=3); v = np.exp(-np.abs(np.sin((n * 3.2 + m) * 3.14)) * 9); v2 = np.exp(-np.abs(np.sin((m * 5 + n * 2) * 3.14)) * 22); a = .55 + n * .5 + v * 1.5 + v2 * .9; T.append(np.repeat((a / a.mean())[..., None], 3, 2))
a = .82 + .36 * noise(5, sx=.25, sy=16); T.append(np.repeat((a / a.mean())[..., None], 3, 2))
N = ['plain', 'walnut', 'leather', 'plaster', 'speck', 'herring', 'oak', 'marble', 'brush']; O = [np.clip(E(t / 4) * 255 + .5, 0, 255).astype('u1')[..., ::-1] for t in T]
for n, o in zip(N, O): cv2.imwrite(f'{work}/n_{n}.png', o)
cv2.imwrite(f'{out}/room-tex.jpg', np.concatenate(O), [cv2.IMWRITE_JPEG_QUALITY, 84])
