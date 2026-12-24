"""登録した仕上げ材から、実寸の繰り返し画像を作る（色と肌はサンプル写真、目地と板はカタログ記載の寸法）."""
import cv2
import numpy as np

from finishes import ROOT

PX_PER_MM = 1.0
CHIP_MM = 100          # サンプル写真の実寸は不明。横 100mm と仮定


def lin(x):
    x = x.astype(np.float32) / 255
    return np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)


def to8(x):
    x = np.clip(x, 0, 1)
    return (np.where(x <= 0.0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - 0.055) * 255 + 0.5).astype(np.uint8)


def _grain(chip, H, W):
    """サンプルの濃淡を、継ぎ目が出ないように反転しながら敷き詰める（平均 1.0）."""
    g = cv2.cvtColor(chip, cv2.COLOR_BGR2GRAY).astype(np.float32)
    g = g / np.maximum(cv2.GaussianBlur(g, (0, 0), g.shape[1] / 6), 1)        # 撮影の明暗ムラを除く
    s = CHIP_MM * PX_PER_MM / g.shape[1]
    g = cv2.resize(g, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
    t = np.block([[g, g[:, ::-1]], [g[::-1], g[::-1, ::-1]]])
    return np.tile(t, (H // t.shape[0] + 1, W // t.shape[1] + 1))[:H, :W]


def make_tile(f):
    """-> (線形BGRの画像, 横mm, 縦mm)"""
    if f['画像']:
        chip = cv2.imread(str(ROOT / f['画像']))
    else:                                                     # 自作の汎用見本：肌は乱数で作る
        n = np.random.default_rng(len(f['品番'])).normal(128, 7 + 9 * f.get('粗さ', 0.5), (200, 200))
        chip = cv2.cvtColor(np.clip(cv2.GaussianBlur(n, (0, 0), 1.2 if f['柄'] != '無地（濃淡）' else 3.0), 0, 255).astype(np.uint8), cv2.COLOR_GRAY2BGR)
    base = lin(np.array([[f['色RGB'][::-1]]], np.uint8))[0, 0]
    size = f['サイズ']; rng = np.random.default_rng(1)
    if f['柄'] == '木目':
        bw = size.get('板巾mm', 120); W, H = bw * 8, 2400
        k = np.ones((H, W), np.float32)
        for i in range(8):
            x = i * bw; off = int(rng.integers(0, 1200))
            for j in range(-1, 3):
                y1, y2 = max(j * 1200 + off, 0), min((j + 1) * 1200 + off, H)
                if y2 > y1:
                    k[y1:y2, x:x + bw] = rng.uniform(0.86, 1.14)
        g = cv2.rotate(_grain(chip, W, H), cv2.ROTATE_90_CLOCKWISE)           # 木目を板の長手へ
        tex = k * g
    else:
        step = size.get('格子mm')
        W = H = int(round(step * 4)) if step else 800
        tex = _grain(chip, H, W).astype(np.float32)
        if step:
            v = np.arange(W) % step
            joint = (np.minimum(v, step - v) < 1.5)
            tex[:, joint] *= 0.8; tex[joint, :] *= 0.8
    return (base[None, None, :] * tex[..., None]).astype(np.float32), W / PX_PER_MM, H / PX_PER_MM
