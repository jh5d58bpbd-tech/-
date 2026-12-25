#!/usr/bin/env python3
"""写真の床・壁紙の差し替え。写真の角度・レイアウト・光と影はそのまま、範囲の中だけ塗り替える.

    python3 photo.py jobs/写真_洗面所.json 1              1案
    python3 photo.py jobs/写真_洗面所.json all            4案＋切り替えて比べる比較.html
    python3 photo.py jobs/写真_洗面所.json 1 --床 PX-220  床を登録済みの品番にする（未登録なら止まる）
    python3 photo.py jobs/写真_洗面所.json --確認          切り抜き範囲を色で確認する
"""
import base64
import json
import sys
import time
from pathlib import Path

import cv2
import numpy as np

KIT = Path(__file__).resolve().parent
sys.path.insert(0, str(KIT / 'lib'))
from finishes import Library  # noqa: E402
from paths import perse_home  # noqa: E402
from texture import lin, make_tile, to8  # noqa: E402
from finish import PAGE, show  # noqa: E402

LUMA = np.array([0.0722, 0.7152, 0.2126], np.float32)          # BGR
rng = np.random.default_rng(5)


def noise(h, w, cell, octaves=4):
    out = np.zeros((h, w), np.float32); a = 1.0; tot = 0
    for o in range(octaves):
        c = max(2, cell >> o)
        small = rng.random((h // c + 2, w // c + 2)).astype(np.float32)
        out += a * cv2.resize(small, (w + c, h + c), interpolation=cv2.INTER_CUBIC)[:h, :w]; tot += a; a *= 0.5
    return out / tot


def srgb(c):
    return lin(np.array([[c[::-1]]], np.uint8))[0, 0]


def pattern(kind, color, h, w, mm):
    """未確定の案に使う見本柄（1px = mm ミリ）。品番ではない。"""
    base = srgb(color); y, x = np.mgrid[0:h, 0:w] * mm
    k = 0.95 + 0.1 * noise(h, w, 80)
    if kind == '大判':
        v = np.minimum(np.minimum(x % 450, 450 - x % 450), np.minimum(y % 450, 450 - y % 450))
        k *= 0.6 + 0.4 * np.clip((v - 1) / 3, 0, 1)
    elif kind == 'モルタル':
        k = 0.82 + 0.26 * noise(h, w, 300, 6) + 0.08 * noise(h, w, 16)
    elif kind == 'オーク':
        col = (x // 150).astype(int); shift = rng.uniform(0, 1200, 64)[col % 64]
        row = ((y + shift) // 1200).astype(int)
        grain = cv2.resize(cv2.resize(noise(h, w, 6, 3), (w, max(h // 6, 1))), (w, h))
        k = rng.uniform(0.84, 1.14, 4096)[(col * 31 + row * 7) % 4096] * (0.86 + 0.25 * grain)
        gap = np.minimum(np.minimum(x % 150, 150 - x % 150), np.minimum((y + shift) % 1200, 1200 - (y + shift) % 1200))
        k *= 0.65 + 0.35 * np.clip((gap - 0.5) / 2.5, 0, 1)
    t = (base[None, None, :] * k[..., None]).astype(np.float32)
    if kind == 'テラゾー':
        cols = [(170, 166, 160), (200, 192, 180), (112, 108, 104), (250, 248, 244), (176, 128, 104)]
        for n, r1, r2 in ((900, 2, 5), (6000, 1, 2)):
            for _ in range(n):
                c = tuple(float(v) for v in srgb(cols[rng.integers(5)]))
                cv2.ellipse(t, (int(rng.integers(w)), int(rng.integers(h))), (int(rng.integers(r1, r2 + 1)), int(rng.integers(r1, r2 + 1))), float(rng.uniform(0, 180)), 0, 360, c, -1, cv2.LINE_AA)
    return t


class Photo:
    def __init__(self, job):
        self.job = job
        local = Path(job.get('_dir', '.')) / job['写真']                 # 設定ファイルの隣の写真を先に探す
        path = local if local.exists() else perse_home() / job['写真']
        im = cv2.imread(str(path))
        if im is None:
            raise SystemExit(f'写真が読めません：{job["写真"]}（設定ファイルと同じ場所に置いてください）')
        self.im8 = im; self.H, self.W = im.shape[:2]; self.s = self.W / job['座標の基準幅']
        self.img = lin(im); self.L = self.img @ LUMA
        self.floor = self.mask(job['床'])
        self.walls = {k: self.mask(v) for k, v in job['壁'].items()}
        p = job['床']['遠近']
        self.Hf = cv2.getPerspectiveTransform(np.float32([[(x + 1200) / 2, (y + 300) / 2] for x, y in p['実寸mm']]), np.float32(p['写真の点']) * self.s)

    def mask(self, spec):
        m = np.zeros((self.H, self.W), np.uint8)
        for key, val in (('範囲', 255), ('除外', 0)):
            for poly in spec.get(key, []):
                cv2.fillPoly(m, [(np.array(poly) * self.s).astype(np.int32)], val)
        return m

    def blur(self, m, s):
        f = (m > 0).astype(np.float32)
        return cv2.GaussianBlur(self.L * f, (0, 0), s) / np.maximum(cv2.GaussianBlur(f, (0, 0), s), 1e-4)

    def paint(self, out, m, tex, light):
        a = cv2.GaussianBlur((m > 0).astype(np.float32), (0, 0), 1.0)
        a = np.where(m > 0, a, 0)[..., None]                      # 範囲の外へはにじませない
        return out * (1 - a) + tex * light[..., None] * a

    def render(self, plan, floor_finish=None):
        out = self.img.copy()
        if floor_finish:
            tile, wmm, hmm = make_tile(floor_finish)
            px = 2.0
            t = cv2.resize(tile, (int(wmm / px), int(hmm / px)), interpolation=cv2.INTER_AREA)
            tex = np.tile(t, (2150 // t.shape[0] + 1, 1800 // t.shape[1] + 1, 1))[:2150, :1800]
        else:
            tex = pattern(plan['床']['柄'], plan['床']['色'], 2150, 1800, 2.0)
        tex = cv2.warpPerspective(tex, self.Hf, (self.W, self.H), borderMode=cv2.BORDER_REFLECT)
        b = self.blur(self.floor, 14)
        light = b / 0.62 * (1 + 0.25 * (self.blur(self.floor, 3) / np.maximum(b, 1e-4) - 1))
        out = self.paint(out, self.floor, tex, light)
        for name, m in self.walls.items():
            spec = plan.get('アクセント') if name == '左' and plan.get('アクセント') else plan['壁']
            if spec.get('柄') == '木目':
                u = np.arange(self.W, dtype=np.float32)[None, :].repeat(self.H, 0)
                grain = cv2.resize(cv2.resize(noise(self.H, self.W, 10, 3), (self.W, self.H // 10)), (self.W, self.H))
                board = rng.uniform(0.85, 1.15, 64)[(u // (55 * self.s)).astype(int) % 64]
                t = srgb(spec['色'])[None, None, :] * (board * (0.82 + 0.34 * grain))[..., None]
            else:
                t = srgb(spec['色'])[None, None, :] * (0.96 + 0.06 * noise(self.H, self.W, 220))[..., None]
            b = self.blur(m, 5)
            out = self.paint(out, m, t.astype(np.float32), (b + 0.25 * (self.L - b)) / 0.74)
        res = to8(out)
        mask = self.floor.copy()
        for m in self.walls.values():
            mask |= m
        res[mask == 0] = self.im8[mask == 0]                       # 範囲の外は元の写真のまま
        return res, mask


def sheet(out, before, keys, job, finish_):
    """比較表：今の写真と各案を番号つきで1枚に並べる。"""
    from PIL import Image, ImageDraw, ImageFont
    font = ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf', 30)
    pics = [('今の写真', before)] + [(f"案{k}　{job['案'][k]['名前']}", cv2.imread(str(out / (f"案{k}" + (f"_{finish_['品番']}" if finish_ else '') + '.jpg')))) for k in keys]
    w = 640; h = int(before.shape[0] * w / before.shape[1]); cols = 2 if before.shape[1] >= before.shape[0] else 3
    im = Image.new('RGB', (cols * (w + 24) + 24, ((len(pics) + cols - 1) // cols) * (h + 70) + 24), (250, 248, 244)); d = ImageDraw.Draw(im)
    for i, (t, a) in enumerate(pics):
        x, y = 24 + (i % cols) * (w + 24), 24 + (i // cols) * (h + 70)
        im.paste(Image.fromarray(a[..., ::-1]).resize((w, h)), (x, y)); d.text((x, y + h + 10), t, font=font, fill=(42, 37, 32))
    im.save(out / '比較表.jpg', quality=90)


def adopt(job, out, k):
    """採用した案を、本制作（3Dパース・仕上げ表）への指示としてまとめる。"""
    plan = job['案'][k]
    (out / '採用案.md').write_text(
        f"# 採用：案{k}　{plan['名前']}\n\n本制作へ進める前に、次を決めます。\n\n"
        f"- 床：柄 {plan['床']['柄']}／見本色 RGB{tuple(plan['床']['色'])}。**品番は未定** → サンプルを受け取って `finish.py add` で登録\n"
        f"- 壁：見本色 RGB{tuple(plan['壁']['色'])}。品番は未定 → 同上\n"
        "- 登録後：`finish.py adopt` → `daynight.py`／`teian.py` で描き直すと、仕上げ表と色分け図にも反映\n", encoding='utf-8')
    print('→', out / '採用案.md')


def main():
    a = sys.argv[1:]
    job = json.loads(Path(a[0]).read_text(encoding='utf-8'))
    job['_dir'] = str(Path(a[0]).resolve().parent)
    code = a[a.index('--床') + 1] if '--床' in a else None
    finish_ = Library().get(code) if code else None                 # 未登録ならここで止まる
    p = Photo(job); out = KIT / 'out' / job['名前']; out.mkdir(parents=True, exist_ok=True)
    if '--採用' in a:
        return adopt(job, out, a[a.index('--採用') + 1])
    if '--確認' in a:
        ov = p.im8.copy()
        colors = [(0, 255, 0), (255, 0, 255), (255, 128, 0), (0, 200, 255)]
        for m, c in [(p.floor, (0, 0, 255))] + [(m, colors[i % 4]) for i, m in enumerate(p.walls.values())]:
            ov[m > 0] = (ov[m > 0] * 0.45 + np.array(c) * 0.55).astype(np.uint8)
        cv2.imwrite(str(out / '範囲の確認.jpg'), cv2.resize(ov, None, fx=0.5, fy=0.5)); print(out / '範囲の確認.jpg'); return
    keys = list(job['案']) if a[1] == 'all' else [a[1]]
    data = [{'name': '現況', 'img': None, 'text': '今の写真'}]
    t0 = time.time()
    for k in keys:
        plan = job['案'][k]
        res, mask = p.render(plan, finish_)
        stem = f"案{k}" + (f"_{finish_['品番']}" if finish_ else '')
        cv2.imwrite(str(out / f'{stem}.jpg'), res, [cv2.IMWRITE_JPEG_QUALITY, 93])
        print(f"{stem} {plan['名前']}　範囲の外で変わった画素 {int((np.abs(res.astype(int) - p.im8.astype(int)).sum(2)[mask == 0] > 0).sum())}")
        data.append({'name': f'案{k}', 'img': res, 'text': f"{plan['名前']}／床：{show(finish_) if finish_ else '品番未確定'}／壁紙：品番未確定"})
    print(f'{len(keys)}案 {time.time() - t0:.1f}秒')
    if len(keys) > 1:
        data[0]['img'] = p.im8
        for d in data:
            k_ = min(1.0, 1200 / max(d['img'].shape[:2]))
            small = cv2.resize(d['img'], None, fx=k_, fy=k_, interpolation=cv2.INTER_AREA)
            d['img'] = 'data:image/jpeg;base64,' + base64.b64encode(cv2.imencode('.jpg', small, [cv2.IMWRITE_JPEG_QUALITY, 86])[1]).decode()
        page = (PAGE % (job['名前'], json.dumps(data, ensure_ascii=False))).replace('max-width:1100px', 'max-width:640px').replace(
            '色はカタログ写真から採ったものです。決定は現物サンプルで確認してください。', '完成イメージです。色と柄は現物サンプルで確認してください。')
        (out / '比較.html').write_text(page, encoding='utf-8'); print('→', out / '比較.html')
        sheet(out, p.im8, keys, job, finish_)


if __name__ == '__main__':
    main()
