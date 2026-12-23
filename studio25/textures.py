"""素材の下ごしらえ（Poly Haven の CC0 素材）。 python3 textures.py <ダウンロード先>"""
import json, sys, urllib.request
from pathlib import Path
import cv2, numpy as np

A = Path(__file__).resolve().parent / 'assets'; A.mkdir(exist_ok=True)


def fetch(asset, hdri=False):
    def get(u):
        return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'interior-render-client'}), timeout=120).read()
    d = json.loads(get('https://api.polyhaven.com/files/' + asset))
    data = get(d['tonemapped']['url'] if hdri else d['Diffuse']['1k']['jpg']['url'])
    return cv2.imdecode(np.frombuffer(data, np.uint8), 1)


def tint(im, rgb, contrast=1.0):
    g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32); g = (g / g.mean()) ** contrast
    return np.clip(g[..., None] * np.array(rgb[::-1], np.float32), 0, 255).astype(np.uint8)


def view_from_pano(pano, yaw, W=2100, H=760):
    """部屋の中央から窓の先の幕を見た時の絵を、全天球写真から切り出す。"""
    x = np.linspace(-3.6, 3.6, W, dtype=np.float32)[None, :].repeat(H, 0)
    y = np.linspace(2.62 - 1.25, -0.05 - 1.25, H, dtype=np.float32)[:, None].repeat(W, 1)
    z = 4.2
    lon = np.arctan2(x, z) + yaw; lat = np.arctan2(y, np.hypot(x, z)) + 0.05
    ph, pw = pano.shape[:2]
    return cv2.remap(pano, ((lon / (2 * np.pi)) % 1 * pw).astype(np.float32), ((0.5 - lat / np.pi) * ph).astype(np.float32), cv2.INTER_CUBIC)


if __name__ == '__main__':
    wood = cv2.rotate(fetch('wood_floor'), cv2.ROTATE_90_CLOCKWISE)
    cv2.imwrite(str(A / 'floor.jpg'), np.clip(wood.astype(np.float32) * (1.08, 1.14, 1.22), 0, 255).astype(np.uint8))
    ow = fetch('wood_floor_worn'); hsv = cv2.cvtColor(ow, cv2.COLOR_BGR2HSV).astype(np.float32); hsv[..., 1] *= 0.74; hsv[..., 2] *= 0.95
    cv2.imwrite(str(A / 'oldwood.jpg'), cv2.cvtColor(np.clip(hsv, 0, 255).astype(np.uint8), cv2.COLOR_HSV2BGR))
    pl = fetch('painted_plaster_wall')
    cv2.imwrite(str(A / 'wall.jpg'), tint(pl, (232, 227, 216), 0.6))
    cv2.imwrite(str(A / 'accent.jpg'), tint(pl, (128, 134, 104), 1.2))
    ln = fetch('rough_linen')
    for name, col in (('linen', (222, 212, 192)), ('terra', (158, 112, 92)), ('olive', (108, 110, 74)), ('mustard', (170, 142, 92))):
        cv2.imwrite(str(A / f'{name}.jpg'), tint(ln, col, 1.3))
    cv2.imwrite(str(A / 'view.jpg'), view_from_pano(fetch('meadow', True), float(sys.argv[1]) if len(sys.argv) > 1 else 1.4))
    print('ok', A)
