"""オープニングの絵を用意する： python3 tools/key.py 絵のファイル
title.webp＝絵そのもの（形も色も変えない）、sky.webp＝題字のうしろの夜空、logo.webp＝題字だけの切り抜き、map.png＝揺れる所(赤)・動物(緑)・灯る順(青)"""
import sys
from pathlib import Path
import cv2
import numpy as np
out = Path(__file__).resolve().parent.parent / 'src/key'
m = cv2.imread(sys.argv[1]); assert m is not None, '絵を開けません'
H, W = m.shape[:2]; assert (W, H) == (1206, 1508), '場所の指定は 1206x1508 の絵に合わせてある'
def save(n, a, q):
    ok, b = cv2.imencode('.webp', a, [cv2.IMWRITE_WEBP_QUALITY, q]); (out / n).write_bytes(b.tobytes()); print(n, a.shape[1], a.shape[0], len(b) // 1000, 'KB')
save('title.webp', m, 86)
# 題字。暗い夜空より明るい所を、そのまま文字の濃さにする
x0, y0, x1, y1 = 30, 125, 610, 285; r = m[y0:y1, x0:x1].astype(np.float32); bg = cv2.medianBlur(m, 0x5f)[y0:y1, x0:x1].astype(np.float32)
base = cv2.GaussianBlur(np.minimum(bg, cv2.erode(cv2.GaussianBlur(m, (0, 0), 3), np.ones((61, 61)))[y0:y1, x0:x1] + 14), (0, 0), 14)
d = np.clip((r - base)[:, :, 1:].max(2), 0, None); a = np.clip((d - 14) / 120, 0, 1); f = np.zeros_like(a); f[8:-8, 12:-12] = 1; a *= cv2.GaussianBlur(f, (0, 0), 4)
c = np.where(a[..., None] > .02, (r - base * (1 - a[..., None])) / np.maximum(a[..., None], .02), 255); save('logo.webp', np.dstack([np.clip(c, 0, 255), a * 255]).astype(np.uint8), 92)
# 文字のない夜空。もとの空のざらつきを足して、境目をなじませる
ink = cv2.dilate((d > 9).astype(np.uint8), np.ones((9, 9))); sky = cv2.inpaint(r.astype(np.uint8), ink, 5, cv2.INPAINT_TELEA).astype(np.float32); sky = np.where(ink[..., None] > 0, cv2.GaussianBlur(sky, (0, 0), 9), r); edge = np.zeros(ink.shape, np.float32); edge[5:-5, 5:-5] = 1; edge = cv2.GaussianBlur(edge, (0, 0), 2)[..., None]; save('sky.webp', np.clip(sky * edge + r * (1 - edge), 0, 255).astype(np.uint8), 90)
# 動きの地図
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
def blob(x, y, rx, ry, k=1.0, deg=0):
    t = np.radians(deg); u = (xx - x) * np.cos(t) + (yy - y) * np.sin(t); v = -(xx - x) * np.sin(t) + (yy - y) * np.cos(t); return k * np.exp(-((u / rx) ** 2 + (v / ry) ** 2))
sway = np.zeros((H, W), np.float32)
for b in [(470, 610, 90, 90), (440, 700, 60, 55), (1110, 650, 90, 90, .8), (90, 1130, 70, 170, .5), (930, 1250, 150, 90, .55), (1090, 1290, 120, 50, .6), (100, 850, 60, 130, .35), (300, 760, 30, 60, .5)]: sway = np.maximum(sway, blob(*b))
sway *= 1 - np.clip(blob(640, 560, 60, 80) * 1.4, 0, 1)
beast = np.maximum(blob(335, 1035, 75, 85), blob(535, 1030, 85, 80)); turn = blob(640, 565, 62, 78)
rng = np.random.default_rng(7); hsv = cv2.cvtColor(m, cv2.COLOR_BGR2HSV); city = ((xx < 230) | (xx > 1080) | (yy > 900)) & (yy > 230); br = cv2.GaussianBlur(hsv[..., 2].astype(np.float32), (0, 0), 7) * city; pts = []
for _ in range(90):
    j = int(br.argmax()); y, x = divmod(j, W)
    if br[y, x] < 90: break
    pts.append((x, y)); cv2.circle(br, (x, y), 46, 0, -1)
q = np.array(pts, np.float32); near = np.stack([(xx - x) ** 2 + ((yy - y) * .8) ** 2 for x, y in q]).argmin(0); when = (0.24 + .4 * rng.random(len(q)))[near].astype(np.float32); when = cv2.GaussianBlur(when, (0, 0), 9)
moon = np.hypot(xx - 910, yy - 325); when = np.where(yy < 1e9, when, when); s = np.clip((moon - 235) / 500, 0, 1); air = 1 - np.clip(cv2.GaussianBlur(city.astype(np.float32), (0, 0), 30), 0, 1); when = when * (1 - air) + (.05 + .3 * s) * air
def body(k, *bs):
    global when; w = np.clip(sum(blob(*b) for b in bs) * 1.7, 0, 1); when = when * (1 - w) + k * w
body(.50, (240, 590, 100, 130)); body(.54, (180, 900, 130, 230)); body(.58, (380, 820, 80, 160)); body(.52, (1000, 760, 130, 220)); body(.56, (1090, 1010, 100, 190)); body(.62, (840, 960, 110, 330), (980, 1230, 160, 110))
body(.66, (290, 1200, 120, 200)); body(.69, (530, 1170, 120, 230)); body(.66, (630, 850, 120, 240), (670, 1200, 70, 200), (520, 640, 130, 110)); body(.74, (640, 570, 90, 105))
when = cv2.GaussianBlur(when, (0, 0), 16)
edge = np.clip((moon - 222) / 10, 0, 1); when = .02 * (1 - edge) + when * edge
g = np.clip(np.where(beast > turn, .5 + beast * .5, .5 - turn * .5), 0, 1)
p = np.dstack([when, g, sway]); p = cv2.resize(p, (302, 378), interpolation=cv2.INTER_AREA); ok, b = cv2.imencode('.png', np.clip(p * 255, 0, 255).astype(np.uint8)); (out / 'map.png').write_bytes(b.tobytes()); print('map.png', len(b) // 1000, 'KB', len(pts), '灯')

