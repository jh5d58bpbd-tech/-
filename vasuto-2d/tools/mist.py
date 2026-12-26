"""人影を、霧にとける絵の質感にする： python tools/mist.py 入出力フォルダ"""
import sys, cv2, numpy as np
R = {'npc1': (120, 190, 255, 1, 'k'), 'npc2': (170, 150, 255, 1, 'k'), 'npc3': (235, 245, 165, 1, 'k')}
B = lambda x, s: cv2.GaussianBlur(x, (0, 0), s)
def fbm(h, w, sx, sy, seed):
    q = np.random.default_rng(seed).random((h, w)).astype(np.float32); o = 0
    for k in (1, .5, .25): z = cv2.GaussianBlur(q, (0, 0), sigmaX=sx * k, sigmaY=sy * k); o = o + (z - z.mean()) / z.std() * k
    return o / 1.75
for n, (b, g, r, d, _) in R.items():
    im = cv2.imread(f'{sys.argv[1]}/{n}.png', -1).astype(np.float32) / 255; h, w = im.shape[:2]; im = cv2.copyMakeBorder(im, 30, 0, 30, 30, cv2.BORDER_CONSTANT); h, w = im.shape[:2]; a = im[..., 3]
    # ゆらぎで輪郭をくずす
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); dx, dy = fbm(h, w, 26, 26, 1) * 3, fbm(h, w, 26, 26, 2) * 3; im = cv2.remap(im, xx + dx, yy + dy, cv2.INTER_LINEAR); a = im[..., 3]
    c = B(im[..., :3] * a[..., None], 4) / np.maximum(B(a, 4), .02)[..., None]; c = c * .72 + im[..., :3] * .28
    H = B(a, 13); gx, gy = cv2.Sobel(H, 5, 1, 0) * 13, cv2.Sobel(H, 5, 0, 1) * 13; lit = np.clip(-(gx * .8 * d) * -1 * 0 + (-gx * .75 + gy * .55), 0, 1.4); lit2 = np.clip(gx * .8, 0, 1)
    c = c * (.82 + .1 * fbm(h, w, 3, 14, 3)[..., None]) + lit[..., None] * np.array([b, g, r]) / 255 * .40 + lit2[..., None] * np.array([.95, .55, .45]) * .22
    y = yy / h; e = B(a, 2.2); fade = np.clip((1.04 - y) / .30 + fbm(h, w, 34, 16, 5) * .22, 0, 1); al = np.clip((e - .12) / .76, 0, 1) * (.35 + .65 * fade) * .96; halo = B(a, 16) * .22 * (1 - al)
    A = al + halo; C = (c * al[..., None] + np.array([b, g, r]) / 255 * halo[..., None]) / np.maximum(A, 1e-3)[..., None]
    cv2.imwrite(f'{sys.argv[1]}/{n}.png', (np.dstack([C, A]).clip(0, 1) * 255).astype(np.uint8))
