#!/usr/bin/env python3
"""パースと同じモデルから、平面図・展開図（立面）・詳細図・仕上げ表・照明コンセント図を出す。

    python3 zumen.py            図面セットを出す → out/案件D/図面/
    python3 zumen.py 変更 ZH1 6700 "理由"     変更の提案を記録（まだ反映しない）
    python3 zumen.py 承認 1                    1番の提案を反映（このあと図面もパースも同じ値になる）
    python3 zumen.py 取消 1
"""
import json
import math
import re
import sys
from datetime import date
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

KIT = Path(__file__).resolve().parent
sys.path.insert(0, str(KIT / 'lib'))
from model import CHANGES, changes, load  # noqa: E402
from paths import perse_home  # noqa: E402

FONT = '/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf'
W, H = 3508, 2480                       # A3 横 300dpi
INK, RED, DIM = (25, 25, 25), (185, 40, 40), (60, 60, 60)
out = KIT / 'out' / '案件D' / '図面'

# 材料名 → (図面に書く呼び名, 塗り色)。品番は仕上げ表で管理し、図には書かない
JA = {'plaster': ('壁：左官調 グレージュ', (232, 226, 214)), 'plaster_dk': ('壁：左官調 ダーク', (176, 166, 156)), 'kit_wall': ('厨房の壁', (190, 190, 188)),
      'stone': ('壁：石目調', (206, 202, 194)), 'grid': ('木ルーバー・縦格子', (222, 182, 132)), 'frame_wd': ('木部（枠・框・笠木）', (188, 138, 96)),
      'wood_fl': ('木目フローリング', (236, 206, 158)), 'tile_dk': ('フロアタイル600角', (150, 150, 148)), 'vinyl_lt': ('塩ビシート（段上げ床）', (188, 184, 178)),
      'carpet': ('タイルカーペット', (170, 160, 152)), 'ctr_top': ('天板（厚板）', (214, 164, 108)), 'ctr_front': ('カウンター腰', (180, 176, 170)),
      'tare_face': ('垂れ壁（チャコール）', (148, 144, 140)), 'ceil_wd': ('木の天井・軒裏', (226, 190, 146)), 'ceil_flat': ('平天井（チャコール）', (160, 156, 152)),
      'washi': ('和紙調ついたて', (246, 238, 218)), 'blk': ('黒（金物・造作）', (96, 96, 96)), 'marble': ('テーブル天板（大理石調）', (140, 134, 128)),
      'foil': ('箔パネル', (214, 190, 140)), 'frosted': ('すりガラス風建具', (214, 228, 232)), 'glassb': ('ガラス', (220, 238, 240)), 'glass': ('ガラス', (220, 238, 240)),
      'steel': ('ステンレス・鏡', (206, 212, 216)), 'ceramic': ('衛生陶器', (246, 246, 244)), 'raised': ('小上がり', (236, 206, 158)), 'wall': ('壁', (228, 224, 216)),
      'fabric_dk': ('張地', (110, 106, 104)), 'fabric_tp': ('張地', (170, 154, 140)), 'zabuton': ('座布団', (130, 126, 134)), 'leaf': ('植栽', (160, 188, 130)),
      'ceil_blk': ('天井（黒塗装）', (90, 90, 90)), 'dark': ('黒（脚・金物）', (96, 96, 96)), 'wood': ('木部（扉・カウンター）', (188, 138, 96)), 'floor': ('床', (225, 222, 216)), 'ceil': ('天井', (240, 240, 238))}
SKIP_GROUPS = {'lights', 'outside'}


def F(s):
    return ImageFont.truetype(FONT, s)


def sheet(title, scale, notes=()):
    im = Image.new('RGB', (W, H), 'white'); d = ImageDraw.Draw(im)
    d.rectangle((60, 60, W - 60, H - 60), outline=INK, width=4)
    d.rectangle((60, H - 220, W - 60, H - 60), outline=INK, width=4)
    d.text((90, H - 195), f'案件D（和食店）1F　{title}', font=F(62), fill=INK)
    d.text((90, H - 112), f'縮尺 {scale}（A3）　{date.today().isoformat()}　単位 mm', font=F(36), fill=INK)
    d.text((W - 1500, H - 190), '※ 図面を正とする。赤字と「仮」は未確定。現場で確認してから施工', font=F(34), fill=RED)
    for i, n in enumerate(notes):
        d.text((W - 1500, H - 140 + i * 38), n, font=F(30), fill=INK)
    return im, d


def dim(d, a, b, text, off=(0, 0), size=40, col=DIM):
    a = (a[0] + off[0], a[1] + off[1]); b = (b[0] + off[0], b[1] + off[1])
    d.line((a, b), fill=col, width=3)
    hor = abs(b[0] - a[0]) >= abs(b[1] - a[1])
    for p in (a, b):
        d.line(((p[0] - 12, p[1] + 12), (p[0] + 12, p[1] - 12)), fill=col, width=4)
    mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
    f = F(size); tw = d.textlength(text, font=f)
    if hor:
        d.text((mx - tw / 2, my - size - 8), text, font=f, fill=col)
    else:
        t = Image.new('RGBA', (int(tw) + 8, size + 8)); ImageDraw.Draw(t).text((4, 2), text, font=f, fill=col)
        t = t.rotate(90, expand=True)
        d._image.paste(t, (int(mx - size - 14), int(my - tw / 2)), t)


def chain(d, pts, mm, off, size=40):
    """pts=画面の点の列、mm=同じ並びの実寸値。区間の寸法を並べて書く。"""
    for i in range(len(pts) - 1):
        dim(d, pts[i], pts[i + 1], f'{abs(mm[i + 1] - mm[i]):,.0f}', off, size)


class Model:
    def __init__(self):
        self.s, self.D = load('dshop_color')
        self.name = {v: k for k, v in self.s.NAMES.items()}

    def parts(self):
        """(group, kind, lo, hi, 底面の4隅, 材料名)"""
        for p in self.s.PRIMS:
            g, kind = p[0], p[1]
            if g in SKIP_GROUPS:
                continue
            if kind == 'cyl':
                a, b, r = np.array(p[2]), np.array(p[3]), p[4]
                lo, hi = np.minimum(a, b) - [r, 0, r], np.maximum(a, b) + [r, 0, r]; m = self.name[p[5]]
            elif kind == 'ell':                                   # 球（ペンダントなど）
                c = np.array(p[2]); r = p[4]; lo, hi = c - r, c + r; m = self.name[p[5]]
            else:
                c, h, R = np.array(p[2]), np.array(p[3]), np.array(p[4])
                e = np.abs(R) @ h; lo, hi = c - e, c + e; m = self.name[p[5]]
            yield g, kind, lo, hi, m


def numbered(d, mats, x, y, cols=1, size=38, width=760):
    for i, m in enumerate(mats):
        ja, col = JA.get(m, (m, (220, 220, 220)))
        X, Y = x + (i % cols) * width, y + (i // cols) * (size + 22)
        d.rectangle((X, Y, X + size + 16, Y + size), fill=col, outline=INK, width=2)
        d.text((X + 6, Y - 1), str(i + 1), font=F(size - 6), fill=INK)
        d.text((X + size + 30, Y), ja, font=F(size), fill=INK)


def tag(d, xy, n):
    x, y = xy
    d.ellipse((x - 30, y - 30, x + 30, y + 30), fill='white', outline=INK, width=3)
    f = F(36); d.text((x - d.textlength(str(n), font=f) / 2, y - 19), str(n), font=f, fill=INK)


# ------------------------------------------------------------------ 平面図
def plan_base(M, d, P, fill=True):
    D = M.D
    parts = [p for p in M.parts() if p[0] not in ('grid', 'spots', 'indirect', 'hori_frame', 'deco') and p[1] != 'ell' and p[4] not in ('candle', 'branch', 'flower', 'vase') and p[2][1] < 1.0
             and not (p[3][1] < 0.02 and p[0] in ('shell', 'floors'))]
    parts.sort(key=lambda p: p[3][1])
    for g, kind, lo, hi, m in parts:
        cut = g in ('shell', 'kosh', 'store', 'wc', 'screen', 'hanko', 'tare') and hi[1] > 1.5 and min(hi[0] - lo[0], hi[2] - lo[2]) < 0.55
        if lo[1] >= 1.0 or (hi[1] - lo[1] < 0.03 and hi[0] - lo[0] > 2 and hi[2] - lo[2] > 1):
            continue
        box = (*P(lo[0], lo[2]), *P(hi[0], hi[2]))
        if kind == 'cyl':
            if hi[0] - lo[0] > 0.1:
                d.ellipse(box, outline=(130, 130, 130), width=2)
            continue
        col = (95, 95, 95) if cut else ((250, 248, 244) if fill else None)
        d.rectangle(box, fill=col, outline=(70, 70, 70), width=2)


def plan_dims(M, d, P, sc):
    D = M.D
    top = P(0, 0)[1]; left = P(0, 0)[0]; right = P(D.XR, 0)[0]; bottom = P(0, D.ZF)[1]
    xs = [0, D.X1, D.X2, D.XR]
    chain(d, [(P(x, 0)[0], top) for x in xs], [x * 1000 for x in xs], (0, -90))
    dim(d, (P(0, 0)[0], top), (P(D.XR, 0)[0], top), f'{D.XR * 1000:,.0f}', (0, -180))
    zs = [0, D.ZK, D.ZT, D.ZW1, D.ZW2, D.ZF]
    chain(d, [(left, P(0, z)[1]) for z in zs], [z * 1000 for z in zs], (-90, 0))
    zr = [0, D.ZP, D.ZA1, D.ZA2, D.ZH1, D.ZF]
    chain(d, [(right, P(0, z)[1]) for z in zr], [z * 1000 for z in zr], (110, 0))
    dim(d, (right, P(0, 0)[1]), (right, P(0, D.ZF)[1]), f'{D.ZF * 1000:,.0f}', (220, 0))
    xb = [D.XS, 3.72, 5.555, D.XE1, D.XE2, D.XR]
    chain(d, [(P(x, 0)[0], bottom) for x in xb], [x * 1000 for x in xb], (0, 120))
    # 席まわりの内法
    chain(d, [(P(x, 0)[0], P(0, 6.9)[1]) for x in (D.XC0, D.XC1 - 0.6, D.XT)], [x * 1000 for x in (D.XC0, D.XC1 - 0.6, D.XT)], (0, 0), 36)
    dim(d, P(D.XT, 5.2), P(D.XH, 5.2), f'通路 {1000 * (D.XH - D.XT):,.0f}', size=36)


ROOMS = [('個室（8席）', 9.0, 0.35), ('掘りごたつ席2', 11.0, 2.85), ('掘りごたつ席1', 11.0, 6.25), ('半個室（4席）', 10.9, 7.85), ('カウンター（8席）', 4.0, 7.2),
         ('調理スペース', 3.6, 3.85), ('ドリンカー・バックヤード', 2.6, 1.5), ('トイレ1', 0.45, 5.0), ('トイレ2', 0.45, 6.35), ('倉庫', 2.2, 8.6), ('クローゼット', 4.0, 8.6), ('レジ', 7.35, 7.85)]


def draw_plan(M, rooms=True, fade=False):
    im, d = sheet('平面図' if rooms else '照明・コンセント位置図（仮）', '1/50')
    sc = 190.0; ox, oz = 420, 330
    P = lambda x, z: (ox + x * sc, oz + z * sc)
    plan_base(M, d, P)
    if rooms:
        plan_dims(M, d, P, sc)
        for t, x, z in ROOMS:
            f = F(38); X, Y = P(x, z); tw = d.textlength(t, font=f)
            d.rectangle((X - 6, Y - 4, X + tw + 6, Y + 42), fill='white'); d.text((X, Y), t, font=f, fill=INK)
    return im, d, P


def sheet_plan(M):
    im, d, P = draw_plan(M)
    x = 3100
    d.text((x, 330), '床の高さ（仮）', font=F(44), fill=INK)
    for i, t in enumerate([f'通路　FL±0', f'段上げ　+{M.D.RS * 1000:,.0f}', f'階段　+{M.D.SR * 1000:,.0f}／+{M.D.S2 * 1000:,.0f}', f'座敷　+{M.D.RH * 1000:,.0f}', f'天井高　{M.D.CH * 1000:,.0f}']):
        d.text((x, 400 + i * 56), t, font=F(36), fill=RED)
    d.text((x, 720), '濃い灰色＝壁', font=F(34), fill=INK)
    return im


# ------------------------------------------------------------------ 照明・コンセント
def sheet_elec(M):
    im, d, P = draw_plan(M, rooms=False)
    n = {'spot': 0, 'dl': 0, 'pend': 0}
    seen = []
    for p in M.s.PRIMS:
        g, kind, mname = p[0], p[1], M.name[p[5]]
        if g == 'spots' and kind == 'cyl' and mname == 'blk' and p[4] > 0.02:
            X, Y = P(p[2][0], p[2][2]); d.ellipse((X - 20, Y - 20, X + 20, Y + 20), fill=INK); n['spot'] += 1
        elif kind == 'cyl' and mname == 'lens':
            X, Y = P(p[2][0], p[2][2])
            if all(math.hypot(X - a, Y - b) > 10 for a, b in seen):
                seen.append((X, Y)); n['dl'] += 1
                d.ellipse((X - 22, Y - 22, X + 22, Y + 22), outline=INK, width=4); d.line((X - 22, Y - 22, X + 22, Y + 22), fill=INK, width=4); d.line((X - 22, Y + 22, X + 22, Y - 22), fill=INK, width=4)
    for lo, hi in [(p[2], p[3]) for p in M.parts() if p[4] == 'led']:
        d.rectangle((*P(lo[0], lo[2]), *P(hi[0], hi[2])), outline=(225, 135, 0), width=8)
    for tx in (9.14, 10.54):
        X, Y = P(tx, 1.36); d.ellipse((X - 34, Y - 34, X + 34, Y + 34), outline=(170, 115, 20), width=8); n['pend'] += 1
    D = M.D
    outlets = [(2.4, 4.40, ''), (3.6, 4.40, ''), (4.8, 4.40, ''), (6.0, 4.40, ''), (5.3, 2.62, '酒棚'), (2.0, 1.0, ''), (5.5, 0.9, ''), (7.2, 8.6, 'レジ'), (7.15, 1.2, '個室'),
               (D.XR - 0.12, 3.2, '掘り2'), (D.XR - 0.12, 5.4, '掘り1'), (D.XR - 0.12, 8.4, '半個室'), (0.10, D.ZT + 0.40, '便座'), (0.10, D.ZW1 + 0.40, '便座'), (3.0, 8.10, '清掃')]
    switches = [(7.75, 8.15), (1.62, D.ZT + 0.25), (1.62, D.ZW1 + 0.25), (D.XT - 0.05, D.ZP + 0.25)]
    blue = (30, 90, 200)
    for x, z, lab in outlets:
        X, Y = P(x, z); d.ellipse((X - 20, Y - 20, X + 20, Y + 20), fill='white', outline=blue, width=5)
        for dx in (-7, 7):
            d.line((X + dx, Y - 8, X + dx, Y + 8), fill=blue, width=5)
        d.text((X + 26, Y - 18), lab, font=F(32), fill=blue)
    for x, z in switches:
        X, Y = P(x, z); d.ellipse((X - 14, Y - 14, X + 14, Y + 14), fill=blue)
    x = 2920; y = 330
    for t, sub in [(f"● スポット {n['spot']}台", '黒・角度可変'), (f"⊗ ダウンライト {n['dl']}台", '軒裏・厨房'), (f"◎ ペンダント {n['pend']}群", '個室テーブル上'),
                   ('━ 間接照明（LED）', '電源装置は点検できる所へ'), (f'コンセント {len(outlets)}か所（青丸）', '位置・口数はすべて仮'), (f'スイッチ {len(switches)}か所（青点）', '回路分けは仮')]:
        d.text((x, y), t, font=F(36), fill=INK); d.text((x, y + 46), sub, font=F(28), fill=DIM); y += 120
    for t in ['元の図面に電気の記載なし。', '全部パースから起こした仮定。', 'トイレ・倉庫の器具は未配置。', '200V・ガス・換気は', '設備業者と確定。']:
        d.text((x, y), t, font=F(32), fill=RED); y += 48
    return im


# ------------------------------------------------------------------ 展開図（立面）
# 視線の向き: N=北を見る(-z) E=東(+x) S=南(+z) W=西(-x)
def view_rect(face, box):
    x1, x2, z1, z2 = box
    if face == 'N':
        return (lambda lo, hi: (lo[0] - x1, hi[0] - x1, lo[2] - z1)), x2 - x1
    if face == 'S':
        return (lambda lo, hi: (x2 - hi[0], x2 - lo[0], z2 - hi[2])), x2 - x1
    if face == 'W':
        return (lambda lo, hi: (z2 - hi[2], z2 - lo[2], lo[0] - x1)), z2 - z1
    return (lambda lo, hi: (lo[2] - z1, hi[2] - z1, x2 - hi[0])), z2 - z1


def elevation(M, d, face, box, ch, origin, sc, levels, order, groups_off):
    """box の中を face 向きに正投影。遠い物から順に塗る。"""
    x1, x2, z1, z2 = box
    proj, width = view_rect(face, box)
    depth_max = (z2 - z1) if face in 'NS' else (x2 - x1)
    items = []
    for g, kind, lo, hi, m in M.parts():
        if g in groups_off or g == 'deco' or kind == 'ell' or m in ('led', 'lens', 'bulb', 'candle', 'ceil', 'ceil_blk', 'sky', 'branch', 'vase', 'flower', 'leaf', 'bottle1', 'bottle2'):
            continue
        if hi[0] < x1 - 0.02 or lo[0] > x2 + 0.02 or hi[2] < z1 - 0.02 or lo[2] > z2 + 0.02 or lo[1] >= ch - 0.005:
            continue
        u1, u2, depth = proj(lo, hi)
        if depth > depth_max * 0.55 or (hi[1] - lo[1] < 0.012):
            continue                                                   # 手前側（見ている人の後ろ）は描かない
        u1, u2 = max(u1, 0), min(u2, width); y1, y2 = max(lo[1], 0), min(hi[1], ch)
        if u2 - u1 < 0.004 or y2 - y1 < 0.004:
            continue
        items.append((depth, u1, u2, y1, y2, m, kind))
    ox, oy = origin
    P = lambda u, y: (ox + u * sc, oy - y * sc)
    d.rectangle((*P(0, ch), *P(width, 0)), fill=(246, 244, 240))
    area = {}
    for depth, u1, u2, y1, y2, m, kind in sorted(items, key=lambda t: t[0]):   # 奥から手前へ
        col = JA.get(m, (m, (220, 220, 220)))[1]
        d.rectangle((*P(u1, y2), *P(u2, y1)), fill=col, outline=(60, 60, 60), width=2)
        a = (u2 - u1) * (y2 - y1)
        if a > area.get(m, (0,))[0]:
            area[m] = (a, P((u1 + u2) / 2, (y1 + y2) / 2))
    d.rectangle((*P(0, ch), *P(width, 0)), outline=INK, width=6)
    placed = []
    for m, (a, xy) in sorted(area.items(), key=lambda t: -t[1][0]):
        if a < 0.03 or len(placed) >= 6:
            continue
        x, y = xy
        while any(math.hypot(x - p, y - q) < 66 for p, q in placed):
            y -= 68
        placed.append((x, y))
        if m not in order:
            order.append(m)
        tag(d, (x, y), order.index(m) + 1)
    dim(d, P(0, 0), P(width, 0), f'{width * 1000:,.0f}', (0, 90))
    lv = sorted({0, ch, *[v for v in levels if 0 < v < ch]})
    chain(d, [P(0, v) for v in lv], [v * 1000 for v in lv], (-60, 0), 32)
    dim(d, P(width, 0), P(width, ch), f'CH {ch * 1000:,.0f}', (90, 0), 36)


def elevation_sheets(M):
    D, s = M.D, M.s
    kosh = (D.X2 + 0.06, D.XR, 0.0, D.ZP - 0.06)
    hori = (D.XHS, D.XR, D.ZP + 0.06, D.ZH1 - 0.05)
    hanko = (D.XH, D.XR, D.ZH1 + 0.05, D.ZF)
    counter = (D.XC0, D.XT, 3.5, 7.09)
    ktop = M.D.RS + 0.75
    rooms = [('個室', kosh, 2.40, [0.90, 2.00], 'NESW', {'grid', 'spots'}),
             ('掘りごたつ席', hori, s.YC, [D.RH, s.YK, s.HD], 'NESW', {'grid', 'spots'}),
             ('半個室', hanko, s.GY, [0.70, 2.10], 'NESW', {'grid', 'spots'}),
             ('カウンターまわり', counter, s.GY, [D.RS, ktop, D.TB], 'NE', {'grid', 'spots', 'chairs'}),
             ('トイレ1', (0.0, D.XS - 0.06, D.ZT + 0.0, D.ZW1 - 0.06), D.CH, [0.80, 2.0], 'NSW', set()),
             ('トイレ2', (0.0, D.XS - 0.06, D.ZW1 + 0.06, D.ZW2 - 0.06), D.CH, [0.80, 2.0], 'NSW', set())]
    for name, box, ch, levels, faces, off in rooms:
        im, d = sheet(f'展開図　{name}', '約1/30', ['高さはすべて仮定（元の図面に高さの記載なし）'])
        order = []
        names = {'N': '北面', 'E': '東面', 'S': '南面', 'W': '西面'}
        widest = max((box[1] - box[0]), (box[3] - box[2]))
        sc = min(1180 / widest, 620 / ch)
        for i, face in enumerate(faces):
            ox = 300 + (i % 2) * 1600; oy = 960 + (i // 2) * 900
            d.text((ox - 60, oy - ch * sc - 90), f'{names[face]}（室内から{names[face][0]}を見る）', font=F(46), fill=INK)
            elevation(M, d, face, box, ch, (ox, oy), sc, levels, order, off)
        d.text((300, 2045), '仕上げ番号', font=F(36), fill=INK)
        numbered(d, order, 560, 2040, cols=4, size=32, width=700)
        yield f'展開図_{name}', im


# ------------------------------------------------------------------ 詳細図（断面）
def section(M, d, axis, at, rng, ymax, origin, sc, flip=False, groups_off=frozenset()):
    """axis='x' なら x=at で切る（横軸は z）、'z' なら z=at（横軸は x）。切れた面だけを描く。"""
    k, u = (0, 2) if axis == 'x' else (2, 0)
    ox, oy = origin
    P = lambda a, y: (ox + ((rng[1] - a) if flip else (a - rng[0])) * sc, oy - y * sc)
    used = []
    for g, kind, lo, hi, m in M.parts():
        if g in groups_off or m in ('led', 'lens', 'sky') or not (lo[k] <= at <= hi[k]) or hi[u] < rng[0] or lo[u] > rng[1] or lo[1] > ymax:
            continue
        a, b = max(lo[u], rng[0]), min(hi[u], rng[1]); y1, y2 = max(lo[1], -0.05), min(hi[1], ymax)
        if b - a < 0.002 or y2 - y1 < 0.002:
            continue
        x1, x2 = sorted((P(a, 0)[0], P(b, 0)[0]))
        d.rectangle((x1, P(a, y2)[1], x2, P(a, y1)[1]), fill=JA.get(m, (m, (220, 220, 220)))[1], outline=INK, width=3)
        used.append((m, ((x1 + x2) / 2, (P(a, y2)[1] + P(a, y1)[1]) / 2), (b - a) * (y2 - y1)))
    d.line((ox - 20, oy, ox + (rng[1] - rng[0]) * sc + 20, oy), fill=INK, width=8)
    return P, used


def tags(d, used, order):
    best = {}
    for m, xy, a in used:
        if a > best.get(m, (0,))[0]:
            best[m] = (a, xy)
    placed = []
    for m, (a, (x, y)) in sorted(best.items(), key=lambda t: -t[1][0]):
        if m not in order:
            order.append(m)
        px, py = x + 70, y - 40
        while any(math.hypot(px - p, py - q) < 66 for p, q in placed):
            px += 68
        placed.append((px, py)); d.line((x, y, px, py), fill=INK, width=2); tag(d, (px, py), order.index(m) + 1)


def detail_sheet(M):
    D, s = M.D, M.s
    im, d = sheet('詳細図（断面）', '約1/15', ['下地・見切り・固定方法は未検討（現場で決定）'])
    order = []
    ct = D.RS + 0.75
    # 1 カウンター・垂れ壁・軒
    sc = 620.0
    d.text((140, 130), '① カウンター・垂れ壁・軒の断面', font=F(50), fill=INK)
    P, used = section(M, d, 'x', 4.0, (4.95, 6.55), 2.66, (330, 1900), sc, groups_off={'chairs', 'stools'})
    tags(d, used, order)
    zz = [5.13, 5.68, 6.47]
    chain(d, [P(z, 0) for z in zz], [z * 1000 for z in zz], (0, 100))
    dim(d, P(5.13, s.TB), P(5.13 + s.NK, s.TB), f'軒の出 {s.NK * 1000:,.0f}', (0, 110))
    lv = [0, D.RS, ct, D.TB, s.GY]
    chain(d, [P(4.95, v) for v in lv], [v * 1000 for v in lv], (-90, 0))
    d.text((330, 2070), f'天板の高さ：床から{ct * 1000:,.0f}（段上げ床から{(ct - D.RS) * 1000:,.0f}）', font=F(36), fill=RED)
    # 2 階段・小上がり
    sc = 1050.0
    d.text((1700, 130), '② 上がり段・小上がり・縦格子の断面', font=F(50), fill=INK)
    P, used = section(M, d, 'z', 5.985, (9.85, 10.75), 1.15, (1960, 1500), sc)
    tags(d, used, order)
    xx = [D.XS0, D.ST1, D.XHS]
    chain(d, [P(x, 0) for x in xx], [x * 1000 for x in xx], (0, 90))
    lv = [0, D.SR, D.S2, D.RH, s.YK]
    chain(d, [P(9.85, v) for v in lv], [v * 1000 for v in lv], (-80, 0), 34)
    d.text((1960, 1640), '格子：見付30・ピッチ約105（仮）／笠木の上は壁', font=F(36), fill=RED)
    d.text((1700, 1705), '仕上げ番号', font=F(34), fill=INK)
    numbered(d, order, 1700, 1760, cols=2, size=34, width=700)
    return im


# ------------------------------------------------------------------ 仕上げ表
def schedule_rows():
    from finishes import Library
    from proposal import schedule
    job = json.loads((KIT / 'jobs' / '案件D_提案.json').read_text(encoding='utf-8'))
    job = {**json.loads((KIT / 'jobs' / job['部位の定義']).read_text(encoding='utf-8')), **job}
    adopted = KIT / 'out' / job['名前'] / '採用.json'
    chosen = json.loads(adopted.read_text(encoding='utf-8')) if adopted.exists() else {}
    return schedule(job, chosen, Library())


def sheet_finish():
    rows = schedule_rows()
    pages = []
    cols = [('部屋', 110, 430), ('部位', 540, 400), ('仕上げ', 940, 1560), ('品番', 2500, 560), ('状態', 3060, 330)]
    per = 30
    for k in range(0, len(rows), per):
        im, d = sheet('仕上げ表', '-')
        d.rectangle((90, 110, W - 90, 170), fill=(235, 230, 220))
        for name, x, w in cols:
            d.text((x, 118), name, font=F(40), fill=INK)
        for i, r in enumerate(rows[k:k + per]):
            y = 190 + i * 66
            for (name, x, w), v in zip(cols, r):
                v = str(v); size = 36
                while size > 22 and d.textlength(v, font=F(size)) > w - 20:
                    size -= 2
                d.text((x, y), v, font=F(size), fill=RED if v in ('未定', '確認中') else INK)
            d.line((90, y + 52, W - 90, y + 52), fill=(190, 190, 190), width=2)
        pages.append(im)
    return pages


# ------------------------------------------------------------------ 仕上げ色分け平面図
# 記号, 材料名, 部位, 呼び名（採用した品番があれば上書き）
FLOORS = [('F1', 'wood_fl', '座敷・小上がり', '木目フローリング'), ('F2', 'tile_dk', '通路・トイレ・倉庫', 'フロアタイル600角 ダークグレー'), ('F3', 'vinyl_lt', 'カウンター席（段上げ）', '塩ビシート ライトグレー'),
          ('F4', 'carpet', '個室', 'タイルカーペット ダーク'), ('F5', 'kit_wall', '厨房', '未定（防滑床を想定）')]
FCOL = {'F1': (236, 206, 158), 'F2': (150, 150, 148), 'F3': (176, 196, 206), 'F4': (196, 160, 140), 'F5': (228, 228, 220)}


def adopted_floors():
    """採用.json の品番を、素材名 → (色, 呼び名) にする。"""
    from finishes import Library
    p = KIT / 'out' / '案件D' / '採用.json'; j = KIT / 'jobs' / '案件D_仕上げ.json'
    if not (p.exists() and j.exists()):
        return {}
    parts = json.loads(j.read_text(encoding='utf-8'))['部位']; lib = Library(); res = {}
    for part, c in json.loads(p.read_text(encoding='utf-8')).items():
        f = lib.get(c['品番'], c.get('メーカー'))
        res[parts[part]['素材']] = (tuple(f['色RGB']), f"{f['メーカー']} {f['品番']}（採用）")
    return res


def sheet_color_plan(M):
    im, d = sheet('仕上げ色分け平面図（床・壁）', '1/50', ['色は区分を示すもので、材料の色ではない'])
    sc = 190.0; P = lambda x, z: (420 + x * sc, 330 + z * sc)
    new = adopted_floors()
    colors = {m: (new[m][0] if m in new else FCOL[c]) for c, m, _, _ in FLOORS}
    D = M.D
    for x1, z1, x2, z2 in ((0, D.ZT, D.XR, D.ZF), (D.X1, D.ZK, D.X2, D.ZT), (D.X2, 0, D.XR, D.ZT)):
        d.rectangle((*P(x1, z1), *P(x2, z2)), fill=colors['tile_dk'])
    flo = [p for p in M.parts() if p[4] in colors and p[3][1] < 0.6 and p[3][1] - p[2][1] < 0.5 and (p[3][0] - p[2][0]) * (p[3][2] - p[2][2]) > 0.3 and p[0] != 'shell']
    for g, kind, lo, hi, m in sorted(flo, key=lambda p: p[3][1]):
        if m != 'tile_dk':
            d.rectangle((*P(max(lo[0], 0), max(lo[2], 0)), *P(min(hi[0], D.XR), min(hi[2], D.ZF))), fill=colors[m])
    for g, kind, lo, hi, m in M.parts():                           # 壁
        if kind == 'box' and g in ('shell', 'kosh', 'store', 'wc', 'screen', 'hanko', 'tare') and lo[1] < 0.3 and hi[1] > 1.5 and min(hi[0] - lo[0], hi[2] - lo[2]) < 0.55:
            d.rectangle((*P(lo[0], lo[2]), *P(hi[0], hi[2])), fill=(70, 70, 70))
    marks = [('F1', 11.0, 3.5), ('F1', 11.0, 5.6), ('F2', 9.0, 6.0), ('F3', 4.5, 6.08), ('F4', 9.8, 2.0), ('F5', 4.0, 2.8), ('F2', 0.75, 5.8)]
    walls = [('W1', 7.6, 1.2), ('W1', 12.3, 1.6), ('W2', 12.3, 7.9), ('W2', 6.0, 8.95), ('W3', 4.0, 1.0), ('W4', 3.2, 4.75)]
    for t, x, z in marks + walls:
        X, Y = P(x, z); f = F(48); tw = d.textlength(t, font=f)
        shape = d.rectangle if t[0] == 'W' else d.ellipse
        shape((X - 48, Y - 38, X + 48, Y + 38), fill='white', outline=INK, width=4)
        d.text((X - tw / 2, Y - 26), t, font=f, fill=INK)
    x, y = 2900, 200
    d.text((x, y), '床', font=F(56), fill=INK); y += 90
    for code, m, part, name in FLOORS:
        d.rectangle((x, y, x + 80, y + 60), fill=colors[m], outline=INK, width=3)
        d.text((x + 100, y + 2), f'{code} {part}', font=F(32), fill=INK)
        d.text((x, y + 70), new[m][1] if m in new else name, font=F(28), fill=RED if m in new or '未定' in name else INK); y += 135
    d.text((x, y), '壁', font=F(56), fill=INK); y += 80
    for code, name, sub in (('W1', '左官調 ダーク', '個室'), ('W2', '左官調 グレージュ', '客席・通路'), ('W3', '厨房の壁', '厨房（不燃の確認）'), ('W4', '石目調', 'カウンター内の垂れ壁まわり')):
        d.text((x, y), f'{code} {name}', font=F(32), fill=INK); d.text((x, y + 42), sub, font=F(28), fill=DIM); y += 100
    d.text((x, y + 20), '品番は仕上げ表。未定は赤字', font=F(30), fill=RED)
    return im


# ------------------------------------------------------------------ 工事順序メモ
STEPS = [('1', '着手前の確認', '現調で寸法・天井高・下地・既存配管を確認。図面と違う所は書き戻してから着手'),
         ('2', '養生・解体', '残すもの（サッシ・設備）を養生。解体前にガス・水道・電気を止める'),
         ('3', '墨出し', '通り芯、床の段（段上げ150・座敷）、カウンター、掘りごたつの位置を床に出す'),
         ('4', '設備の先行配管・配線', '厨房の給排水・ガス・換気、照明とコンセントの配線。位置は図面の「仮」を施主と確定してから'),
         ('5', '軽鉄・木下地', '間仕切り、垂れ壁、軒、棚の受け、手すりの下地を入れる。重い物の下地を忘れない'),
         ('6', 'ボード・左官下地', '防火区画・内装制限の範囲は不燃／準不燃の認定材を使う（要確認）'),
         ('7', '造作', 'カウンター、座敷の框、掘りごたつ、格子、建具枠'),
         ('8', '左官・塗装・クロス', '色は現物サンプルで承認をもらってから'),
         ('9', '床仕上げ', 'タイル→塩ビシート→フローリングの順は現場の下地高さで調整。厨房は防滑'),
         ('10', '器具付け・建具・什器', '照明、間接照明の電源は点検できる所。衛生器具、建具の建付け調整'),
         ('11', '清掃・是正・引き渡し', '図面と仕上げ表を持って施主と確認。違いは写真で残す')]


def sheet_steps():
    im, d = sheet('工事順序メモ（職人説明用）', '-', ['日数は現場と職人の段取りで決める（未定）'])
    y = 120
    for n, head, body in STEPS:
        d.ellipse((110, y + 8, 200, y + 98), outline=INK, width=5); d.text((155 - d.textlength(n, font=F(50)) / 2, y + 26), n, font=F(50), fill=INK)
        d.text((240, y + 4), head, font=F(56), fill=INK); d.text((240, y + 76), body, font=F(40), fill=INK)
        d.line((240, y + 134, W - 110, y + 134), fill=(190, 190, 190), width=2); y += 162
    d.text((240, y + 6), '法令の確認（飲食店の保健所基準・内装制限・消防）は、この図面では判断していません。', font=F(40), fill=RED)
    return im


def make():
    out.mkdir(parents=True, exist_ok=True)
    for old in out.glob('*.png'):
        old.unlink()
    M = Model()
    pages = [('平面図', sheet_plan(M)), ('仕上げ色分け平面図', sheet_color_plan(M)), *elevation_sheets(M), ('詳細図', detail_sheet(M))]
    pages += [(f'仕上げ表{i + 1}', p) for i, p in enumerate(sheet_finish())]
    pages.append(('照明コンセント位置図_仮', sheet_elec(M)))
    pages.append(('工事順序メモ', sheet_steps()))
    for i, (name, im) in enumerate(pages, 1):
        im.save(out / f'{i:02d}_{name}.png')
    pages[0][1].save(out / '図面セット.pdf', save_all=True, append_images=[p for _, p in pages[1:]], resolution=300)
    print('→', out, f'{len(pages)}枚')


def edit(a):
    items = changes()
    if a[0] == '変更':
        sys.path.insert(0, str(perse_home() / 'render'))
        import dshop
        name, mm = a[1], float(a[2])
        if not isinstance(getattr(dshop, name, None), float):
            sys.exit(f'変えられる寸法に {name} がありません')
        old = getattr(dshop, name)
        items.append({'定数': name, 'mm': mm, '元mm': round(old * 1000), '理由': a[3] if len(a) > 3 else '', '承認': False})
        print(f'提案 {len(items)}番：{name} {old * 1000:,.0f} → {mm:,.0f}。まだ反映していません。')
        lit = re.compile(rf'(?<![\d.]){re.escape(format(old, "g"))}0*(?![\d.])')
        for f in ('dshop.py', 'dshop_color.py'):
            for i, line in enumerate((perse_home() / 'render' / f).read_text(encoding='utf-8').split('\n'), 1):
                if lit.search(line.split('#')[0]) and not re.match(rf'^[A-Z0-9_, ]*\b{name}\b[A-Z0-9_, ]*=', line):
                    print(f'  注意：同じ数値の直書きが残っています（一緒に動かない可能性） {f}:{i}')
    else:
        items[int(a[1]) - 1]['承認'] = a[0] == '承認'
        print(a[1], a[0], items[int(a[1]) - 1])
    CHANGES.write_text(json.dumps(items, ensure_ascii=False, indent=1), encoding='utf-8')


if __name__ == '__main__':
    edit(sys.argv[1:]) if len(sys.argv) > 1 else make()
