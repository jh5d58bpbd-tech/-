"""表（表.xlsx）から3Dの部屋を組み立てる。kyuke_cycles.py が読むシーンと同じ形（MATS / PRIMS / LIGHTS / VIEWS）。

環境変数 ANKEN_TABLE（表の場所）、ANKEN_MODE（day / night）。座標は m、x=東、y=上、z=南。
"""
import math
import os
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent / 'lib')]
import table  # noqa: E402
import zosaku  # noqa: E402
from finishes import Library  # noqa: E402

CASE, _errs = table.read(os.environ['ANKEN_TABLE'])
if _errs:
    raise SystemExit('表に直す所があります：\n  ' + '\n  '.join(_errs))
MODE = os.environ.get('ANKEN_MODE', 'night')
NIGHT = MODE == 'night'
LOWPOLY = bool(os.environ.get('ANKEN_WALK'))       # 3Dの焼き込み用：面を減らす
W, D, CH = CASE['幅'], CASE['奥行'], CASE['天井高']
LOOK = int(float(CASE['基本'].get('画づくり') or 1))     # 2：飾りを増やし、トイレは便器が見える画角にする
T_OUT, T_IN = 0.15, 0.10


def srgb(r, g, b):
    f = lambda c: (c / 255) / 12.92 if c / 255 <= 0.04045 else ((c / 255 + 0.055) / 1.055) ** 2.4
    return (f(r), f(g), f(b))


MATS, NAMES, PRIMS, LIGHTS = [], {}, [], []


def mat(name, rgb, typ=0, tex=0, ks=0.0, ex=50, emit=(0, 0, 0), bump=0.0, axis=-1):
    if name not in NAMES:
        NAMES[name] = len(MATS)
        MATS.append((srgb(*rgb), typ, tex, ks, ex, emit, bump, axis))
    return name


def pick(day, night):
    return night if NIGHT else day


mat('wood', (150, 104, 66), tex=2, ks=0.04, ex=70)
mat('wood_lt', (196, 160, 114), tex=2, ks=0.04, ex=70)
mat('black', (34, 32, 30), ks=0.04, ex=90)
mat('steel', (188, 190, 190), typ=4, ex=120)
mat('glass', (232, 240, 240), typ=2)
mat('mirror', (232, 234, 234), typ=1)
mat('ceramic', (236, 233, 226), ks=0.08, ex=400)
mat('glaze_ai', (52, 70, 92), ks=0.09, ex=500)
mat('glaze_seiji', (132, 160, 140), ks=0.09, ex=500)
mat('glaze_kaki', (148, 80, 46), ks=0.06, ex=200)
mat('washi', (238, 230, 208), tex=8)
mat('cloth', (120, 96, 72), tex=8)
mat('zabuton', (82, 70, 90), tex=8)
mat('ink', (36, 34, 34))
mat('leaf', (92, 120, 58), tex=7)
mat('leaf2', (128, 146, 70), tex=7)
mat('soil', (70, 54, 40), tex=7)
mat('bark', (110, 92, 70), tex=7)
mat('lens', (255, 255, 255), emit=pick((1.2, 1.15, 1.05), (1.6, 1.25, 0.85)))
mat('bulb', (255, 255, 255), emit=pick((0.9, 0.75, 0.55), (1.5, 1.05, 0.55)))
mat('led', (255, 255, 255), emit=pick((0.12, 0.10, 0.07), (0.55, 0.36, 0.17)))
mat('candle', (255, 255, 255), emit=pick((0.6, 0.4, 0.2), (2.2, 1.4, 0.6)))
mat('sky', (255, 255, 255), emit=pick((0.55, 0.64, 0.8), (0.0012, 0.0020, 0.0042) if LOOK >= 2 else (0.003, 0.006, 0.018)))
mat('glow', (255, 255, 255), emit=pick((0.10, 0.08, 0.06), (1.1, 0.72, 0.38)))   # 正面の窓の内側の明かり
mat('sign', (236, 228, 210), emit=pick((0.25, 0.23, 0.2), (1.4, 1.2, 0.9)))
mat('road', (78, 78, 80), tex=7)
mat('stone_out', (72, 70, 68), tex=9, bump=0.0)
mat('wall_out', (132, 124, 112), tex=3, bump=1.0)
mat('rock', (96, 88, 80), tex=9)

GROUP = ['shell']
def setg(g): GROUP[0] = g
def _flags(ns): return (1 if ns else 0) | (2 if GROUP[0] == 'shell' else 0)


def box(x1, y1, z1, x2, y2, z2, m, ns=False):
    x1, x2 = sorted((x1, x2)); y1, y2 = sorted((y1, y2)); z1, z2 = sorted((z1, z2))
    if min(x2 - x1, y2 - y1, z2 - z1) < 1e-4:
        return
    PRIMS.append((GROUP[0], 'box', ((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2), ((x2 - x1) / 2, (y2 - y1) / 2, (z2 - z1) / 2), np.eye(3), NAMES[m], _flags(ns)))


def rr(x1, y1, z1, x2, y2, z2, m, r=0.012):
    x1, x2 = sorted((x1, x2)); y1, y2 = sorted((y1, y2)); z1, z2 = sorted((z1, z2))
    if LOWPOLY:
        return box(x1, y1, z1, x2, y2, z2, m)
    PRIMS.append((GROUP[0], 'rbx', ((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2), ((x2 - x1) / 2, (y2 - y1) / 2, (z2 - z1) / 2), np.eye(3), NAMES[m], _flags(False), r))


def cyl(p0, p1, r, m, ns=False):
    PRIMS.append((GROUP[0], 'cyl', tuple(p0), tuple(p1), r, NAMES[m], _flags(ns)))


def ell(c, radii, m):
    if LOWPOLY and LOOK >= 2 and m.startswith('leaf'):       # 葉は向きを散らした薄い板にする
        a, b = (c[0] * 97 + c[2] * 53) % 6.283, (c[1] * 131 + c[0] * 29) % 1.6 - 0.8
        ca, sa, cb, sb = math.cos(a), math.sin(a), math.cos(b), math.sin(b)
        R = np.array(((ca, 0, -sa), (0, 1, 0), (sa, 0, ca))) @ np.array(((cb, -sb, 0), (sb, cb, 0), (0, 0, 1)))
        PRIMS.append((GROUP[0], 'box', tuple(c), (radii[0] * 0.95, 0.004, radii[2] * 0.8), R, NAMES[m], _flags(False)))
        return
    if LOWPOLY:                                  # 葉や石は小さな箱で代用
        h = [r * 0.6 for r in radii]
        return box(c[0] - h[0], c[1] - h[1], c[2] - h[2], c[0] + h[0], c[1] + h[1], c[2] + h[2], m)
    PRIMS.append((GROUP[0], 'ell', tuple(c), np.diag([1 / x for x in radii]), max(radii), NAMES[m], _flags(False)))


def light(p, I, d=(0, -1, 0), inner=30, outer=70, rad=0.05, col=(1.0, 0.97, 0.93), up=0.0):
    if I <= 0:
        return
    LIGHTS.append((GROUP[0], tuple(p), tuple(d), (I * col[0], I * col[1], I * col[2]), inner, outer, rad, up))


WARM, DAY = (1.0, 0.80, 0.58), (1.0, 0.95, 0.90)
TONE = pick(DAY, WARM)

def ceil_at(x, z):
    """その場所の天井の高さ（下がり天井と梁の下端）。"""
    h = CH
    for r in CASE['造作']:
        if r['種類'] == '下がり天井' and min(r['x1'], r['x2']) <= x <= max(r['x1'], r['x2']) and min(r['z1'], r['z2']) <= z <= max(r['z1'], r['z2']):
            h = min(h, CH - r['下がり'])
        elif r['種類'] == '梁':
            a, b = np.array((r['x1'], r['z1'])), np.array((r['x2'], r['z2'])); v = b - a
            t = float(np.clip(np.dot((x, z) - a, v) / np.dot(v, v), 0, 1))
            if np.linalg.norm((x, z) - a - v * t) <= r['厚み'] / 2 + 0.06:
                h = min(h, CH - r['下がり'])
    return h


def half_world(p):
    """箱の、向きを考えた外接の半分の大きさ。"""
    return np.abs(np.asarray(p[4])) @ np.asarray(p[3])


# ---------------------------------------------------------------- 仕上げ
LIB = Library()
PRESET = __import__('json').loads((HERE.parent / 'finishes' / 'presets.json').read_text(encoding='utf-8'))[CASE['雰囲気']]
SWAPS = {}              # 素材の番号 -> カタログ画像のある品番（render.py が画像を貼る）
SCHEDULE = []           # 仕上げ表の行
TEX = {'木目': 2, '無地（濃淡）': 3, 'タイル目地': 12, '織物': 8, '格子柄': 3}
GLOSS = {'マット': (0.0, 50), '半ツヤ': (0.045, 60), 'ツヤ': (0.09, 300)}


def finish_row(zone, part):
    """区画の指定 → 全体の指定 → 雰囲気の見本。-> (品番, メーカー, 指定があったか)"""
    for name in (zone, '全体'):
        for r in CASE['仕上げ']:
            if r['区画'] == name and r['部位'] == part:
                if r.get('品番'):
                    return str(r['品番']), r.get('メーカー') or None, True
    preset = {'腰': '木目', '床': '床', '壁': '壁', '天井': '天井', '建具': '建具', 'カウンター': 'カウンター'}[part]
    return PRESET[preset], None, False


def finish_mat(zone, part):
    code, maker, given = finish_row(zone, part)
    f = LIB.get(code, maker)                                  # 未登録はここで「要サンプル」で止まる
    name = f'{part}_{f["品番"]}'
    if name not in NAMES:
        ks, ex = GLOSS.get(f['光沢'], (0.0, 50))
        tex = TEX.get(f['柄'], 3)
        if part == '床' and f['柄'] == '木目':
            tex = 1
        size = (f.get('サイズ') or {}).get('格子mm', 450) / 1000 if tex == 12 else (1.0 if tex == 3 else 0.0)
        mat(name, f['色RGB'], tex=tex, ks=ks, ex=ex, bump=size)
        if f.get('画像'):
            SWAPS[NAMES[name]] = f
    return name, f, given


def schedule_add(zone, part, f, given):
    row = (zone, part, f['シリーズ'], f['品番'] if not str(f['品番']).startswith('自-') else '未定', '指定' if given else '仮（雰囲気の見本）')
    if row not in SCHEDULE:
        SCHEDULE.append(row)


ZONES = CASE['区画']


def zone_at(x, z):
    for q in ZONES:
        if q['x'] - 1e-6 <= x <= q['x'] + q['幅'] + 1e-6 and q['z'] - 1e-6 <= z <= q['z'] + q['奥行'] + 1e-6:
            return q


def floor_at(x, z):
    q = zone_at(x, z)
    return q['床の高さ'] if q else 0.0


# ---------------------------------------------------------------- 壁と開口
WALLS = CASE['壁の線']                                          # 名前 -> (x1,z1,x2,z2)
HEIGHT = {**{n: CH for n in '北南西東'}, **{w['名前']: min(w['高さ'], CH) for w in CASE['壁']}}
OPENINGS = {}
for o in CASE['開口']:
    x1, z1, x2, z2 = WALLS[o['壁']]
    a0 = x1 if z1 == z2 else z1
    OPENINGS.setdefault(o['壁'], []).append(dict(o, s=a0 + o['始点'], e=a0 + o['始点'] + o['幅']))


def pieces(a0, a1, holes, y0, y1):
    """区間 [a0,a1]×高さ [y0,y1] から開口を抜いた四角の一覧。"""
    cuts = sorted({a0, a1, *[v for h in holes for v in (h['s'], h['e']) if a0 < v < a1]})
    out = []
    for s, e in zip(cuts, cuts[1:]):
        m = (s + e) / 2
        spans = [(y0, y1)]
        for h in holes:
            if h['s'] <= m <= h['e']:
                spans = [(y0, min(y1, h['下端'])), (max(y0, h['上端']), y1)]
        out += [(s, e, a, b) for a, b in spans if b - a > 1e-3]
    return out


def wall_box(name, s, e, y0, y1, off0, off1, m):
    """壁の線に沿った箱。off は線から直角方向の距離（+は東・南側）。"""
    x1, z1, x2, z2 = WALLS[name]
    if z1 == z2:
        box(s, y0, z1 + off0, e, y1, z1 + off1, m)
    else:
        box(x1 + off0, y0, s, x1 + off1, y1, e, m)


def wall_faces(name):
    """外周は内側の面だけ、内壁は両面。-> [(壁の面の位置, 部屋側の向き)]"""
    if name in ('北', '西'):
        return [(0.0, 1)]
    if name in ('南', '東'):
        return [(0.0, -1)]
    return [(T_IN / 2, 1), (-T_IN / 2, -1)]


def build_shell():
    setg('shell')
    base_floor, f, g = finish_mat('全体', '床')
    ceil, fc, gc = finish_mat('全体', '天井')
    wall, fw, gw = finish_mat('全体', '壁')
    door, fd, gd = finish_mat('全体', '建具')
    holes = [q for q in ZONES if q['種類'] == '掘りごたつ']
    box(-T_OUT, -0.6, -T_OUT, W + T_OUT, -0.45, D + T_OUT, base_floor)
    # 床は区画ごと（掘りごたつの穴を開けるため細かく分ける）
    pits = [(t['x'] - t['幅'] / 2 - 0.05, t['z'] - t['奥行'] / 2 - 0.05, t['x'] + t['幅'] / 2 + 0.05, t['z'] + t['奥行'] / 2 + 0.05)
            for t in CASE['席'] if t['種類'] == '掘りごたつ']
    xs = sorted({-T_OUT, W + T_OUT, 0, W, *[v for q in ZONES for v in (q['x'], q['x'] + q['幅'])], *[v for p in pits for v in (p[0], p[2])]})
    zs = sorted({-T_OUT, D + T_OUT, 0, D, *[v for q in ZONES for v in (q['z'], q['z'] + q['奥行'])], *[v for p in pits for v in (p[1], p[3])]})
    for x1, x2 in zip(xs, xs[1:]):
        for z1, z2 in zip(zs, zs[1:]):
            cx, cz = (x1 + x2) / 2, (z1 + z2) / 2
            q = zone_at(cx, cz)
            m = finish_mat(q['名前'], '床')[0] if q else base_floor
            top = q['床の高さ'] if q else 0.0
            if any(p[0] < cx < p[2] and p[1] < cz < p[3] for p in pits):
                top = max(top - 0.35, 0.0)
            box(x1, -0.45, z1, x2, top, z2, m)
            if q and top > 0.02:
                box(x1, top - 0.03, z1, x2, top + 0.001, z2, m)
    box(-T_OUT, CH, -T_OUT, W + T_OUT, CH + 0.12, D + T_OUT, ceil)
    for q in ZONES:
        cm, fc2, gc2 = finish_mat(q['名前'], '天井')
        if cm != ceil:
            box(q['x'], CH - 0.006, q['z'], q['x'] + q['幅'], CH, q['z'] + q['奥行'], cm)
    # 壁本体
    for name in WALLS:
        x1, z1, x2, z2 = WALLS[name]
        a0, a1 = (x1, x2) if z1 == z2 else (z1, z2)
        outer = name in '北南西東' and len(name) == 1
        if outer:
            a0, a1 = a0 - T_OUT, a1 + T_OUT
            off = (-T_OUT, 0) if name in ('北', '西') else (0, T_OUT)
        else:
            off = (-T_IN / 2, T_IN / 2)
        for s, e, ya, yb in pieces(a0, a1, OPENINGS.get(name, []), 0, HEIGHT[name]):
            wall_box(name, s, e, ya, yb, off[0], off[1], wall)
        if HEIGHT[name] < CH - 0.01:                          # 低い壁の上に笠木
            wall_box(name, a0, a1, HEIGHT[name], HEIGHT[name] + 0.04, off[0] - 0.015, off[1] + 0.015, 'wood')
    # 区画ごとの壁の仕上げ、腰壁、見切り、巾木
    for q in ZONES:
        wm, fw2, gw2 = finish_mat(q['名前'], '壁')
        has_koshi = any(r['部位'] == '腰' and r['区画'] in (q['名前'], '全体') and r.get('品番') for r in CASE['仕上げ'])
        km = finish_mat(q['名前'], '腰')[0] if has_koshi else None
        rail = q['種類'] in ('個室', '半個室', '掘りごたつ', '座敷', 'トイレ')
        fl = q['床の高さ']
        edges = [(q['z'], True, q['x'], q['x'] + q['幅'], 1), (q['z'] + q['奥行'], True, q['x'], q['x'] + q['幅'], -1),
                 (q['x'], False, q['z'], q['z'] + q['奥行'], 1), (q['x'] + q['幅'], False, q['z'], q['z'] + q['奥行'], -1)]
        for line, horiz, lo, hi, side in edges:
            for name, (x1, z1, x2, z2) in WALLS.items():
                if (z1 == z2) != horiz or abs((z1 if horiz else x1) - line) > 0.06:
                    continue
                a0, a1 = (x1, x2) if horiz else (z1, z2)
                s0, s1 = max(lo, a0), min(hi, a1)
                if s1 - s0 < 0.02:
                    continue
                pos = next((p for p, d_ in wall_faces(name) if d_ == side), None)
                if pos is None:
                    continue
                ops = OPENINGS.get(name, [])

                def skin(ya, yb, depth, m, base=0.0):
                    for s, e, u, v in pieces(s0, s1, ops, ya, yb):
                        wall_box(name, s, e, u, v, pos + side * base, pos + side * (base + depth), m)
                if wm != wall:
                    skin(fl, HEIGHT[name], 0.004, wm)
                if km:
                    skin(fl, fl + 0.9, 0.012, km)
                if rail or km:
                    skin(fl + 0.9, fl + 0.935, 0.022, 'wood')
                skin(fl, fl + 0.07, 0.016, 'wood')
                skin(HEIGHT[name] - 0.03, HEIGHT[name], 0.018, 'wood')
    # 仕上げ表
    for q in ZONES:
        for part in ('床', '壁', '天井'):
            _, f2, g2 = finish_mat(q['名前'], part)
            schedule_add(q['名前'], part, f2, g2)
        if any(r['部位'] == '腰' and r['区画'] in (q['名前'], '全体') and r.get('品番') for r in CASE['仕上げ']):
            _, f2, g2 = finish_mat(q['名前'], '腰')
            schedule_add(q['名前'], '腰', f2, g2)
    schedule_add('全体', '建具', fd, gd)
    dress_openings(door)


def dress_openings(door):
    """枠、戸（開けた状態）、窓の格子とガラス、外の明るさ。"""
    lattice = CASE['雰囲気'] in ('和風', '落ち着いた店舗')
    for name, ops in OPENINGS.items():
        x1, z1, x2, z2 = WALLS[name]
        outer = name in ('北', '南', '西', '東')
        out = -1 if name in ('北', '西') else 1
        half = 0.0 if outer else T_IN / 2
        d0, d1 = (min(0, out * T_OUT), max(0, out * T_OUT)) if outer else (-half, half)
        for o in ops:
            s, e, b, t = o['s'], o['e'], o['下端'], o['上端']
            setg('shell')
            for a, c in ((s, s + 0.04), (e - 0.04, e)):
                wall_box(name, a, c, b, t, d0 - 0.012, d1 + 0.012, 'wood')
            wall_box(name, s, e, t - 0.04, t, d0 - 0.012, d1 + 0.012, 'wood')
            if b > 0.01:
                wall_box(name, s, e, b, b + 0.035, d0 - 0.02, d1 + 0.02, 'wood')
            if o['種類'] == '窓':
                mid = out * 0.08 if outer else 0.0
                inward = -out if outer else 1
                if lattice:
                    n = max(2, int((e - s) / 0.11))
                    for i in range(1, n):
                        u = s + (e - s) * i / n
                        wall_box(name, u - 0.012, u + 0.012, b, t, inward * 0.008 - 0.012, inward * 0.008 + 0.012, 'wood_lt')
                else:
                    wall_box(name, (s + e) / 2 - 0.02, (s + e) / 2 + 0.02, b, t, -0.02, 0.02, 'wood')
                if outer:
                    setg('outside')
                    off = out * 0.35
                    wall_box(name, s - 0.1, e + 0.1, max(b - 0.1, 0), t + 0.1, off - 0.005, off + 0.005, 'sky')
            elif o['種類'] in ('引戸', '扉', '入口'):
                wdt = e - s
                leaves = [(s - wdt / 2 - 0.02, s + 0.02), (e - 0.02, e + wdt / 2 + 0.02)] if o['種類'] == '入口' else [(e - 0.02, e + wdt)]
                a0, a1 = (x1, x2) if z1 == z2 else (z1, z2)
                for a, c in leaves:
                    if c > a1 + 0.01 and o['種類'] != '入口':           # 右に引けない時は左へ
                        a, c = s - wdt, s + 0.02
                    a, c = max(a, a0), min(c, a1)
                    if c - a < 0.1:
                        continue
                    face = -out * 0.035 if outer else half + 0.03
                    wall_box(name, a, c, b + 0.02, t - 0.05, face - 0.015, face + 0.015, door)
                    wall_box(name, c - 0.09, c - 0.06, 0.9, 1.15, face - 0.03, face + 0.03, 'black')
            if o['種類'] == '入口' and outer:
                setg('outside')
                off = out * 0.45
                wall_box(name, s - 0.3, e + 0.3, 0, t + 0.2, off - 0.005, off + 0.005, 'sky')
    setg('shell')


def obox(cx, cz, length, depth, d, y0, y1, m):
    """向きを持った箱。d は長手の向き（x,z）。"""
    if y1 - y0 < 1e-4:
        return
    R = np.array(((d[0], 0, -d[1]), (0, 1, 0), (d[1], 0, d[0])), float)
    PRIMS.append((GROUP[0], 'box', (cx, (y0 + y1) / 2, cz), (length / 2, (y1 - y0) / 2, depth / 2), R, NAMES[m], _flags(False)))


def strip(ps, half, y0, y1, m, start=True, ends=(True, True)):
    """連続した区間を、継ぎ目のない壁にする。start=False は、前の帯と同じ1枚の面として扱う（3Dの継ぎ目を消す）。"""
    if y1 - y0 < 1e-3:
        return False
    for i, s in enumerate(ps):
        v = s['q'] - s['p']; n = float(np.linalg.norm(v)); d = v / n; c = (s['p'] + s['q']) / 2
        corners = (s['p'] + s['np'] * half, s['q'] + s['nq'] * half, s['q'] - s['nq'] * half, s['p'] - s['np'] * half)
        R = zosaku.Prism(((d[0], 0, -d[1]), (0, 1, 0), (d[1], 0, d[0])), corners, (s['np'], s['nq']), (ends[0] and i == 0, ends[1] and i == len(ps) - 1), (s['u0'], s['u1']), start and i == 0)
        PRIMS.append((GROUP[0], 'box', (c[0], (y0 + y1) / 2, c[1]), (n / 2, (y1 - y0) / 2, half), R, NAMES[m], _flags(False)))
    return True


def runs(ps, key):
    out = []
    for s in ps:
        k = key(s)
        if out and out[-1][0] == k:
            out[-1][1].append(s)
        else:
            out.append((k, [s]))
    return out


def build_line(r, wall, y0, y1):
    ps, h = zosaku.parts(r), r['厚み'] / 2
    if r['種類'] == '梁':
        return strip(ps, h, y0, y1, 'wood')

    def zone_mat(s):
        c = (s['p'] + s['q']) / 2; q = zone_at(*c)
        return (finish_mat(q['名前'], '壁')[0] if q else wall, floor_at(*c))
    parts_ = runs(ps, lambda s: (*zone_mat(s), r['開口'].index(s['開口']) if s['開口'] else None))
    first = True
    for (m, fl, i), run in parts_:                                  # 壁は全長で1枚。ふたは壁の両端だけ（開口の脇は枠が隠す）
        o = None if i is None else r['開口'][i]
        for a, b in ([(0, CH)] if o is None else [(0, o['下端']), (o['上端'], CH)]):
            if strip(run, h, a, b, m, first, (run[0] is ps[0], run[-1] is ps[-1])):
                first = False
    for (m, fl, i), run in parts_:
        o = None if i is None else r['開口'][i]
        if o is None or o['下端'] > 0.1:
            strip(run, h + 0.015, fl, fl + 0.07, 'wood')
        if o is None or o['上端'] < CH - 0.05:
            strip(run, h + 0.017, CH - 0.03, CH, 'wood')
    for o in r['開口']:
        s, e, b, t = o['始点'], o['始点'] + o['幅'], o['下端'], o['上端']
        inside = [p for p in ps if p['開口'] is o]
        strip(inside, h + 0.012, t - 0.04, t, 'wood')
        if b > 0.01:
            strip(inside, h + 0.02, b, b + 0.035, 'wood')
        for u in (s + 0.02, e - 0.02):
            c, d, nv = zosaku.at(r, u); obox(c[0], c[1], 0.04, r['厚み'] + 0.026, d, b, t, 'wood')
        if o['種類'] == '窓':
            n = max(2, int((e - s) / 0.11))
            for k in range(1, n):
                c, d, nv = zosaku.at(r, s + (e - s) * k / n); obox(c[0], c[1], 0.024, 0.024, d, b, t, 'wood_lt')
        door = finish_mat('全体', '建具')[0]
        if o['種類'] == '扉':                                        # 開けた状態：吊元から直角に、右側の部屋へ
            c, d, nv = zosaku.at(r, s + 0.03); w = o['幅'] - 0.06; m_ = c + nv * (h + w / 2)
            obox(m_[0], m_[1], w, 0.034, nv, b + 0.02, t - 0.05, door)
            k = c + nv * (h + w - 0.08); obox(k[0], k[1], 0.03, 0.09, nv, 0.95, 1.05, 'black')
        if o['種類'] == '引戸':                                      # 斜め壁だけ：壁に沿って引いた状態
            L = zosaku.length(r); w = o['幅']
            u = e + w / 2 if L - e >= s else s - w / 2
            c, d, nv = zosaku.at(r, (s + e) / 2); c = c + d * (u - (s + e) / 2) + nv * (h + 0.03)
            obox(c[0], c[1], w, 0.03, d, b + 0.02, t - 0.05, door)


def build_zosaku():
    ceil = finish_mat('全体', '天井')[0]
    wall = finish_mat('全体', '壁')[0]
    for i, r in enumerate(CASE['造作']):
        setg(f'zosaku{i}')
        k = r['種類']; y0, y1 = zosaku.yspan(r, CH)
        if k in zosaku.LINE:
            build_line(r, wall, y0, y1)
            continue
        x1, x2 = sorted((r['x1'], r['x2'])); z1, z2 = sorted((r['z1'], r['z2']))
        if k == '下がり天井':
            box(x1, y0, z1, x2, CH, z2, ceil)
            for a, b, c, d in ((x1, z1, x2, z1 + 0.02), (x1, z2 - 0.02, x2, z2), (x1, z1, x1 + 0.02, z2), (x2 - 0.02, z1, x2, z2)):
                box(a, y0 - 0.012, b, c, y0, d, 'wood')
        else:                                                       # 柱型、欠き
            q = zone_at((x1 + x2) / 2, (z1 + z2) / 2)
            box(x1, 0, z1, x2, CH, z2, finish_mat(q['名前'], '壁')[0] if q else wall)
            fl = floor_at((x1 + x2) / 2, (z1 + z2) / 2)
            box(x1 - 0.015, fl, z1 - 0.015, x2 + 0.015, fl + 0.07, z2 + 0.015, 'wood')


# ---------------------------------------------------------------- 家具
SEATS = []               # (場所の名前, x, z)


def chair(x, z, face, h0=0.0, stool=None):
    """face = 座った人が向く向き（dx, dz）。stool = 座面の高さ（カウンター椅子）。"""
    sh = stool or 0.45
    fx, fz = face
    for dx in (-0.18, 0.18):
        for dz in (-0.18, 0.18):
            cyl((x + dx, h0, z + dz), (x + dx, h0 + sh - 0.04, z + dz), 0.016, 'black' if stool else 'wood')
    if stool:
        for a, b in (((-0.18, -0.18), (0.18, -0.18)), ((-0.18, 0.18), (0.18, 0.18))):
            cyl((x + a[0], h0 + 0.24, z + a[1]), (x + b[0], h0 + 0.24, z + b[1]), 0.01, 'steel')
    rr(x - 0.21, h0 + sh - 0.04, z - 0.21, x + 0.21, h0 + sh + 0.025, z + 0.21, 'cloth', r=0.025)
    bx, bz = x - fx * 0.20, z - fz * 0.20
    wx, wz = (0.20, 0.022) if fz else (0.022, 0.20)
    for k in (-1, 1):
        px, pz = bx + (0.17 * k if fz else 0), bz + (0.17 * k if fx else 0)
        cyl((px, h0 + sh, pz), (px, h0 + sh + 0.36, pz), 0.014, 'wood')
    rr(bx - wx, h0 + sh + 0.22, bz - wz, bx + wx, h0 + sh + 0.38, bz + wz, 'wood', r=0.015)


def setting(x, z, y, face):
    """席ごとの器と箸。"""
    fx, fz = face
    cyl((x, y, z), (x, y + 0.012, z), 0.095, 'glaze_ai')
    cyl((x, y + 0.012, z), (x, y + 0.035, z), 0.05, 'ceramic')
    sx, sz = (1, 0) if fz else (0, 1)
    cyl((x + sx * 0.16, y, z + sz * 0.16), (x + sx * 0.16, y + 0.085, z + sz * 0.16), 0.03, 'glaze_seiji')
    for k in (0.125, 0.14):
        cyl((x - sx * k - fx * 0.09, y + 0.008, z - sz * k - fz * 0.09), (x - sx * k + fx * 0.09, y + 0.008, z - sz * k + fz * 0.09), 0.004, 'wood_lt')


def vessel(x, y, z, kind=0, s=1.0):
    glaze = ['glaze_ai', 'glaze_kaki', 'glaze_seiji', 'ceramic'][kind % 4]
    prof = [[(0.055, 0.03), (0.085, 0.09), (0.07, 0.04), (0.03, 0.05), (0.038, 0.012)],
            [(0.05, 0.02), (0.095, 0.035), (0.11, 0.025)],
            [(0.04, 0.02), (0.06, 0.16), (0.035, 0.04), (0.045, 0.015)]][kind % 3]
    for r, h in prof:
        cyl((x, y, z), (x, y + h * s, z), r * s, glaze)
        y += h * s
    return y


def sprig(x, y, z, seed=1, s=1.0):
    rng = np.random.default_rng(seed)
    for i in range(4):
        tip = (x + rng.uniform(-0.09, 0.09) * s, y + rng.uniform(0.10, 0.28) * s, z + rng.uniform(-0.09, 0.09) * s)
        cyl((x, y - 0.03, z), tip, 0.004, 'bark')
        for _ in range(3):
            ell((tip[0] + rng.uniform(-0.03, 0.03), tip[1] + rng.uniform(-0.02, 0.03), tip[2] + rng.uniform(-0.03, 0.03)), (0.028 * s, 0.012 * s, 0.018 * s), 'leaf' if i % 2 else 'leaf2')


def pendant(x, z, y_table, I=None):
    top = ceil_at(x, z)
    y = max(min(y_table + 0.85, top - 0.35), 1.45)
    cyl((x, y + 0.16, z), (x, top, z), 0.004, 'black')
    cyl((x, y, z), (x, y + 0.16, z), 0.085, 'black')
    cyl((x, y - 0.012, z), (x, y, z), 0.05, 'bulb', ns=True)
    light((x, y - 0.03, z), I if I is not None else pick(0.7, 1.1), inner=30, outer=62, rad=0.05, col=TONE)


def build_tables():
    for i, t in enumerate(CASE['席']):
        q = zone_at(t['x'], t['z'])
        setg(f'seat{i}')
        fl = q['床の高さ'] if q else 0.0
        x, z, w, d_ = t['x'], t['z'], t['幅'], t['奥行']
        kind, n = t['種類'], int(t['席数'])
        top = fl + {'テーブル': 0.72, '掘りごたつ': 0.36, '座卓': 0.35}[kind]
        foot = fl - 0.35 if kind == '掘りごたつ' else fl
        foot = max(foot, 0.0)
        rr(x - w / 2, top - 0.045, z - d_ / 2, x + w / 2, top, z + d_ / 2, 'wood_lt', r=0.01)
        for dx in (-w / 2 + 0.07, w / 2 - 0.07):
            for dz in (-d_ / 2 + 0.07, d_ / 2 - 0.07):
                box(x + dx - 0.025, foot, z + dz - 0.025, x + dx + 0.025, top - 0.045, z + dz + 0.025, 'black')
        along_x = t['長手'] == '東西'
        sides = [(n + 1) // 2, n // 2]
        length = w if along_x else d_
        for side, count in zip((-1, 1), sides):
            for k in range(count):
                u = -length / 2 + length * (k + 0.5) / count
                if along_x:
                    cx, cz, face = x + u, z + side * (d_ / 2 + 0.17), (0, -side)
                    px, pz = x + u, z + side * (d_ / 2 - 0.17)
                else:
                    cx, cz, face = x + side * (w / 2 + 0.17), z + u, (-side, 0)
                    px, pz = x + side * (w / 2 - 0.17), z + u
                if kind == 'テーブル':
                    chair(cx, cz, face, fl)
                else:
                    rr(cx - 0.23, fl, cz - 0.23, cx + 0.23, fl + 0.07, cz + 0.23, 'zabuton', r=0.03)
                setting(px, pz, top, face)
                SEATS.append((q['名前'] if q else '?', cx, cz))
        vessel(x, top, z, 2, 0.8); sprig(x, top + 0.18, z, i + 3, 0.8)
        cx2, cz2 = (x + 0.14, z) if along_x else (x, z + 0.14)
        cyl((cx2, top, cz2), (cx2, top + 0.055, cz2), 0.026, 'candle')
        pendant(x, z, top)


def build_counters():
    cm, f, g = finish_mat('全体', 'カウンター')
    for i, c in enumerate(CASE['カウンター']):
        schedule_add(c['名前'] or 'カウンター', 'カウンター', f, g)
        setg(f'counter{i}')
        ew = c['向き'] == '東西'
        x1, z1 = c['x'], c['z']
        x2, z2 = (x1 + c['長さ'], z1 + c['奥行']) if ew else (x1 + c['奥行'], z1 + c['長さ'])
        h = c['高さ']; fl = floor_at((x1 + x2) / 2, (z1 + z2) / 2)
        front = {'南': (0, 1), '北': (0, -1), '東': (1, 0), '西': (-1, 0)}[c['客側']]
        rec = 0.22
        bx1, bz1, bx2, bz2 = x1, z1, x2, z2
        if front[0] > 0: bx2 -= rec
        if front[0] < 0: bx1 += rec
        if front[1] > 0: bz2 -= rec
        if front[1] < 0: bz1 += rec
        box(bx1, fl, bz1, bx2, fl + h - 0.06, bz2, 'wood')
        n_slat = int(c['長さ'] / 0.09)
        for k in range(n_slat + 1):                             # 腰の縦格子
            u = k * c['長さ'] / max(n_slat, 1)
            if ew:
                zz = bz2 if front[1] > 0 else bz1
                box(x1 + u - 0.015, fl + 0.1, zz, x1 + u + 0.015, fl + h - 0.1, zz + front[1] * 0.018, 'wood_lt')
            else:
                xx = bx2 if front[0] > 0 else bx1
                box(xx, fl + 0.1, z1 + u - 0.015, xx + front[0] * 0.018, fl + h - 0.1, z1 + u + 0.015, 'wood_lt')
        rr(x1 - 0.02, fl + h - 0.06, z1 - 0.02, x2 + 0.02, fl + h, z2 + 0.02, cm, r=0.012)
        if ew:
            zz = z2 - 0.06 if front[1] > 0 else z1 + 0.06
            box(x1 + 0.03, fl + h - 0.075, zz - 0.012, x2 - 0.03, fl + h - 0.062, zz + 0.012, 'led', ns=True)
        else:
            xx = x2 - 0.06 if front[0] > 0 else x1 + 0.06
            box(xx - 0.012, fl + h - 0.075, z1 + 0.03, xx + 0.012, fl + h - 0.062, z2 - 0.03, 'led', ns=True)
        n = int(c['席数'])
        for k in range(n):
            u = c['長さ'] * (k + 0.5) / n
            if ew:
                sx, sz = x1 + u, (z2 + 0.12 if front[1] > 0 else z1 - 0.12)
                px, pz = x1 + u, (z2 - 0.16 if front[1] > 0 else z1 + 0.16)
            else:
                sx, sz = (x2 + 0.12 if front[0] > 0 else x1 - 0.12), z1 + u
                px, pz = (x2 - 0.16 if front[0] > 0 else x1 + 0.16), z1 + u
            chair(sx, sz, (-front[0], -front[1]), fl, stool=h - 0.30)
            setting(px, pz, fl + h, (-front[0], -front[1]))
            SEATS.append((c['名前'] or 'カウンター', sx, sz))
        npend = max(2, int(round(c['長さ'] / 1.1)))
        for k in range(npend):
            u = c['長さ'] * (k + 0.5) / npend
            px, pz = (x1 + u, (z1 + z2) / 2) if ew else ((x1 + x2) / 2, z1 + u)
            pendant(px, pz, fl + h, pick(0.6, 0.95))
        for k, u in enumerate((0.12, 0.88)):                     # 端に器と花
            px, pz = (x1 + c['長さ'] * u, (z1 + z2) / 2) if ew else ((x1 + x2) / 2, z1 + c['長さ'] * u)
            y = vessel(px, fl + h, pz, k * 2 + 2, 1.0)
            if k == 0:
                sprig(px, y, pz, 40 + i)


def local(x, z, back):
    """背にする壁の向きから、(右方向, 手前方向) を返す。"""
    front = {'北': (0, 1), '南': (0, -1), '西': (1, 0), '東': (-1, 0)}[back]
    right = (front[1], -front[0])

    def P(u, v):
        return x + right[0] * u + front[0] * v, z + right[1] * u + front[1] * v

    def B(u1, y1, v1, u2, y2, v2, m, round_=0.0):
        a, b = P(u1, v1); c, d_ = P(u2, v2)
        (rr(a, y1, b, c, y2, d_, m, r=round_) if round_ else box(a, y1, b, c, y2, d_, m))
    return P, B, front


def build_fixtures():
    for i, r in enumerate(CASE['設備']):
        setg(f'fix{i}')
        fl = floor_at(r['x'], r['z'])
        P, B, front = local(r['x'], r['z'], r['背にする壁'])
        k = r['種類']
        if k == '便器' and LOOK >= 2:
            B(-0.20, fl + 0.40, -0.34, 0.20, fl + 0.80, -0.17, 'ceramic', 0.045)          # タンク
            B(-0.215, fl + 0.80, -0.35, 0.215, fl + 0.835, -0.16, 'ceramic', 0.012)       # タンクのふた
            a, b = P(0.13, -0.255); cyl((a, fl + 0.835, b), (a, fl + 0.855, b), 0.022, 'steel')
            B(-0.11, fl, -0.20, 0.11, fl + 0.30, 0.10, 'ceramic', 0.05)                   # 足元
            a, b = P(0, 0.07); c_, d_ = P(0, -0.04)
            for y0, y1, r_ in ((0.20, 0.30, 0.150), (0.30, 0.39, 0.180), (0.39, 0.425, 0.195)):
                cyl((a, fl + y0, b), (a, fl + y1, b), r_, 'ceramic'); cyl((c_, fl + y0 + 0.0015, d_), (c_, fl + y1 - 0.0015, d_), r_ * 0.93, 'ceramic')
            B(-0.19, fl + 0.34, -0.18, 0.19, fl + 0.425, 0.02, 'ceramic', 0.03)
            B(0.30, fl + 0.68, -0.33, 0.44, fl + 0.74, -0.24, 'wood', 0.01)
            a, b = P(0.37, -0.27); e_, f_ = P(0.37, -0.20); cyl((a, fl + 0.62, b), (e_, fl + 0.62, f_), 0.055, 'washi')
        elif k == '便器':
            B(-0.19, fl + 0.35, -0.33, 0.19, fl + 0.78, -0.17, 'ceramic', 0.03)
            B(-0.17, fl, -0.17, 0.17, fl + 0.38, 0.27, 'ceramic', 0.09)
            B(-0.19, fl + 0.38, -0.18, 0.19, fl + 0.43, 0.31, 'ceramic', 0.02)
            B(0.30, fl + 0.68, -0.33, 0.44, fl + 0.74, -0.24, 'wood', 0.01)
        elif k == '手洗い':
            B(-0.40, fl + 0.76, -0.22, 0.40, fl + 0.80, 0.20, 'wood', 0.008)
            B(-0.19, fl + 0.80, -0.12, 0.19, fl + 0.90, 0.16, 'ceramic', 0.05)
            a, b = P(0, -0.17); c, d_ = P(0, -0.06)
            cyl((a, fl + 0.80, b), (a, fl + 1.02, b), 0.013, 'black'); cyl((a, fl + 1.01, b), (c, fl + 1.01, d_), 0.011, 'black')
            B(-0.31, fl + 1.07, -0.23, 0.31, fl + 1.83, -0.205, 'wood')
            B(-0.28, fl + 1.10, -0.21, 0.28, fl + 1.80, -0.195, 'mirror')
        elif k == 'シンク':
            B(-0.45, fl, -0.30, 0.45, fl + 0.82, 0.30, 'steel'); B(-0.46, fl + 0.82, -0.31, 0.46, fl + 0.85, 0.31, 'steel', 0.008)
            B(-0.25, fl + 0.851, -0.18, 0.25, fl + 0.853, 0.18, 'black')
        elif k == 'コンロ':
            B(-0.45, fl, -0.30, 0.45, fl + 0.82, 0.30, 'steel'); B(-0.45, fl + 0.82, -0.30, 0.45, fl + 0.86, 0.30, 'black')
            for u in (-0.2, 0.2):
                a, b = P(u, 0)
                cyl((a, fl + 0.86, b), (a, fl + 0.99, b), 0.12, 'steel')
        elif k == '冷蔵庫':
            B(-0.40, fl, -0.35, 0.40, fl + 1.85, 0.35, 'steel', 0.012)
            B(-0.02, fl + 0.6, 0.35, 0.0, fl + 1.4, 0.37, 'black')
        elif k == '棚':
            for n, y in enumerate((1.25, 1.62)):
                B(-0.55, fl + y, -0.14, 0.55, fl + y + 0.03, 0.14, 'wood')
                for j, u in enumerate((-0.40, -0.12, 0.16, 0.42)):
                    a, b = P(u, 0)
                    vessel(a, fl + y + 0.03, b, n + j, 0.9)
        elif k == 'レジ':
            B(-0.40, fl, -0.28, 0.40, fl + 0.95, 0.28, 'wood', 0.01)
            B(-0.16, fl + 0.95, -0.10, 0.16, fl + 1.17, -0.06, 'black')


def decor(kind, x, z, back, seed=0):
    setg('decor')
    fl = floor_at(x, z)
    P, B, front = local(x, z, back)
    if kind == '掛け軸':                                        # 自作の抽象の書（実在の作品ではない）
        B(-0.25, fl + 0.98, 0.012, 0.25, fl + 2.02, 0.022, 'cloth')
        B(-0.20, fl + 1.12, 0.022, 0.20, fl + 1.86, 0.027, 'washi')
        for y in (0.97, 2.02):
            a, b = P(-0.28, 0.025); c, d_ = P(0.28, 0.025)
            cyl((a, fl + y, b), (c, fl + y, d_), 0.016, 'black')
        pts = [(0.10 * math.cos(t), 1.52 + 0.14 * math.sin(t)) for t in np.linspace(math.radians(70), math.radians(392), 34)]
        for j, ((u1, y1), (u2, y2)) in enumerate(zip(pts, pts[1:])):
            a, b = P(u1, 0.029); c, d_ = P(u2, 0.029)
            cyl((a, fl + y1, b), (c, fl + y2, d_), 0.017 - 0.012 * j / 33, 'ink')
        B(0.09, fl + 1.20, 0.027, 0.13, fl + 1.24, 0.029, 'glaze_kaki')
        a, b = P(0, 0.34)
        light((a, min(fl + 2.45, CH - 0.06), b), pick(0.35, 0.6), d=(-front[0] * 0.45, -1, -front[1] * 0.45), inner=14, outer=32, col=WARM)
    elif kind == '額':                                           # 色の面だけの自作の抽象画
        B(-0.27, fl + 1.20, 0.012, 0.27, fl + 1.82, 0.030, 'black')
        B(-0.245, fl + 1.225, 0.030, 0.245, fl + 1.795, 0.034, 'washi')
        for u1, y1, u2, y2, m_ in ((-0.17, 1.30, 0.02, 1.55, 'glaze_kaki'), (-0.04, 1.46, 0.17, 1.72, 'glaze_ai'), (0.05, 1.29, 0.17, 1.40, 'glaze_seiji')):
            B(u1 if seed % 2 == 0 else -u2, fl + y1, 0.034, u2 if seed % 2 == 0 else -u1, fl + y2, 0.036 + 0.001 * (y1 > 1.4), m_)
        a, b = P(0, 0.32)
        light((a, min(fl + 2.35, ceil_at(a, b) - 0.06), b), pick(0.25, 0.45), d=(-front[0] * 0.4, -1, -front[1] * 0.4), inner=14, outer=34, col=WARM)
    elif kind == '器棚':
        B(-0.38, fl + 1.20, 0.0, 0.38, fl + 1.235, 0.17, 'wood', 0.005)
        a, b = P(-0.20, 0.09)
        y = vessel(a, fl + 1.235, b, 2 + seed, 0.95); sprig(a, y, b, seed + 7, 0.75)
        a, b = P(0.10, 0.09); vessel(a, fl + 1.235, b, 1 + seed, 0.8)
        a, b = P(0.27, 0.09); vessel(a, fl + 1.235, b, seed, 0.6)
        a, b = P(0, 0.30)
        light((a, min(fl + 2.3, CH - 0.06), b), pick(0.3, 0.55), d=(-front[0] * 0.3, -1, -front[1] * 0.3), inner=16, outer=36, col=WARM)
    elif kind == '植栽':
        a, b = P(0, 0.20)
        cyl((a, fl, b), (a, fl + 0.34, b), 0.14, 'glaze_ai'); cyl((a, fl + 0.34, b), (a, fl + 0.355, b), 0.125, 'soil')
        rng = np.random.default_rng(seed + 11)
        for _ in range(3):
            top = (a + rng.uniform(-0.13, 0.13), fl + rng.uniform(0.85, 1.35), b + rng.uniform(-0.13, 0.13))
            cyl((a, fl + 0.34, b), top, 0.008, 'bark')
            for j in range(26):
                ell((top[0] + rng.uniform(-0.15, 0.15), top[1] + rng.uniform(-0.22, 0.12), top[2] + rng.uniform(-0.15, 0.15)),
                    (0.05, 0.012, 0.03), 'leaf' if j % 3 else 'leaf2')


# ---------------------------------------------------------------- 照明
def build_lights():
    setg('lights')
    for q in ZONES:
        x, z, w, d_ = q['x'], q['z'], q['幅'], q['奥行']
        nx, nz = max(1, int(round(w / 1.5))), max(1, int(round(d_ / 1.5)))
        kind = q['種類']
        k = {'厨房': 1.5, 'トイレ': 0.75, '客席': 0.8, '倉庫': 0.6, '通路': 0.8}.get(kind, 0.65)
        for i in range(nx):
            for j in range(nz):
                px, pz = x + w * (i + 0.5) / nx, z + d_ * (j + 0.5) / nz
                top = ceil_at(px, pz)
                cyl((px, top - 0.012, pz), (px, top - 0.002, pz), 0.045, 'lens', ns=True)
                light((px, top - 0.04, pz), k * pick(2.0, 1.15), inner=28, outer=68, rad=0.04, col=TONE)
        if kind not in ('トイレ', '倉庫', '厨房'):                   # 天井際の間接照明（長い辺の片側）
            if w >= d_:
                box(x + 0.15, CH - 0.05, z + 0.09, x + w - 0.15, CH - 0.035, z + 0.11, 'led', ns=True)
            else:
                box(x + 0.09, CH - 0.05, z + 0.15, x + 0.11, CH - 0.035, z + d_ - 0.15, 'led', ns=True)
        light((x + w / 2, ceil_at(x + w / 2, z + d_ / 2) - 0.25, z + d_ / 2), pick(0.55, 0.16) * min(w * d_ / 4, 2.5), inner=70, outer=89, rad=0.18, col=TONE)
    if not NIGHT:
        for name, ops in OPENINGS.items():
            if name not in ('北', '南', '西', '東'):
                continue
            x1, z1, x2, z2 = WALLS[name]
            dx, dz = {'北': (0, 1), '南': (0, -1), '西': (1, 0), '東': (-1, 0)}[name]
            for o in ops:
                if o['種類'] != '窓':
                    continue
                m = (o['s'] + o['e']) / 2
                px, pz = (m, z1 + dz * 0.12) if z1 == z2 else (x1 + dx * 0.12, m)
                light((px, (o['下端'] + o['上端']) / 2, pz), 2.0 * (o['e'] - o['s']), d=(dx, -0.35, dz), inner=50, outer=85, rad=0.06, col=(0.95, 0.97, 1.0))


# ---------------------------------------------------------------- 正面（外観）
def build_facade():
    setg('facade')
    zf = D + T_OUT
    ops = OPENINGS.get('南', [])
    top = CH + 0.55
    box(-4, -0.62, zf, W + 4, -0.02, zf + 9, 'road')
    for s, e, a, b in pieces(-T_OUT, W + T_OUT, ops, -0.02, top):
        box(s, a, zf, e, b, zf + 0.02, 'wall_out')
    for s, e, a, b in pieces(-T_OUT, W + T_OUT, [o for o in ops if o['下端'] < 0.5], -0.02, 0.55):
        lim = min([b] + [o['下端'] for o in ops if o['s'] < (s + e) / 2 < o['e']])
        box(s, a, zf + 0.02, e, lim, zf + 0.06, 'stone_out')
    box(-T_OUT - 0.1, top, zf - 0.1, W + T_OUT + 0.1, top + 0.07, zf + 0.12, 'black')
    head = max([o['上端'] for o in ops] or [2.0])
    box(-T_OUT, head + 0.17, zf, W + T_OUT, head + 0.26, zf + 0.62, 'black')
    for k in range(5):
        box(-T_OUT + 0.02, head + 0.155, zf + 0.08 + k * 0.11, W + T_OUT - 0.02, head + 0.17, zf + 0.15 + k * 0.11, 'wood')
    door = None
    for o in ops:
        s, e, b, t = o['s'], o['e'], o['下端'], o['上端']
        box(s, b, zf - 0.04, e, t, zf - 0.03, 'glow', ns=True)
        if o['種類'] == '窓':
            box(s, b, zf - 0.02, e, t, zf - 0.012, 'glass', ns=True)
            n = max(3, int((e - s) / 0.13))
            for i in range(n + 1):
                u = s + (e - s) * i / n
                box(u - 0.02, b - 0.06, zf + 0.09, u + 0.02, t + 0.06, zf + 0.14, 'wood')
            for y in (b - 0.09, t + 0.06):
                box(s - 0.06, y, zf + 0.02, e + 0.06, y + 0.04, zf + 0.15, 'black')
        else:
            door = door or o
            mid = (s + e) / 2
            for a, c in ((s, mid - 0.004), (mid + 0.004, e)):
                for u in (a, c - 0.06):
                    box(u, 0.0, zf + 0.02, u + 0.06, t, zf + 0.07, 'wood')
                for y in (0.0, 0.30, t - 0.09):
                    box(a, y, zf + 0.02, c, y + 0.09, zf + 0.07, 'wood')
                n = int((c - a - 0.12) / 0.085)
                for i in range(1, max(n, 1)):
                    u = a + 0.06 + (c - a - 0.12) * i / n
                    box(u - 0.012, 0.39, zf + 0.025, u + 0.012, t - 0.09, zf + 0.06, 'wood')
                hx = c - 0.11 if a == s else a + 0.08
                box(hx, 0.85, zf + 0.07, hx + 0.03, 1.25, zf + 0.10, 'black')
            for u in (s - 0.06, e):
                box(u, 0, zf, u + 0.06, t + 0.08, zf + 0.12, 'black')
            box(mid - 0.45, t + 0.33, zf + 0.02, mid + 0.45, t + 0.62, zf + 0.09, 'black')
            box(mid - 0.42, t + 0.355, zf + 0.09, mid + 0.42, t + 0.595, zf + 0.095, 'sign', ns=True)
            light((mid, head + 0.14, zf + 0.45), pick(0.0, 3.0), d=(0, -1, -0.15), inner=40, outer=80, col=WARM)
    for i in range(max(2, int(W / 1.6))):                       # 庇の下のダウンライトで壁を洗う
        x = W * (i + 0.5) / max(2, int(W / 1.6))
        light((x, head + 0.14, zf + 0.34), pick(0.0, 3.0), d=(0, -1, -0.28), inner=18, outer=46, col=WARM)
    # 昼の日差し（左上から）
    sx, sy_, sz = -0.25 * W, 7.5, zf + 6.5
    aim = np.array([W * 0.55 - sx, 1.0 - sy_, zf - sz]); aim /= np.linalg.norm(aim)
    light((sx, sy_, sz), pick(320.0, 0.0), d=tuple(aim), inner=55, outer=75, rad=0.12, col=(1.0, 0.93, 0.82))
    # 植え込み：開口の下や壁の前
    rng = np.random.default_rng(5)
    solid = []
    cur = 0.1
    for o in sorted([o for o in ops if o['下端'] < 0.3], key=lambda o: o['s']) + [{'s': W - 0.1, 'e': W}]:
        if o['s'] - 0.3 - cur > 0.6:
            solid.append((cur, o['s'] - 0.3))
        cur = o['e'] + 0.3
    for a, b in solid:
        box(a, -0.02, zf + 0.20, b, 0.09, zf + 0.62, 'stone_out')
        box(a + 0.04, 0.09, zf + 0.24, b - 0.04, 0.10, zf + 0.58, 'soil')
        for k in range(int((b - a) / 0.28)):
            x = a + 0.2 + k * 0.28 + rng.uniform(-0.07, 0.07)
            if k % 4 == 1:
                ell((x, 0.14, zf + 0.42), (0.17, 0.12, 0.13), 'rock')
            else:
                for j in range(16):
                    ell((x + rng.uniform(-0.1, 0.1), 0.13 + rng.uniform(0, 0.13), zf + 0.4 + rng.uniform(-0.1, 0.1)), (0.045, 0.02, 0.03), 'leaf' if j % 3 else 'leaf2')
        for k in range(max(1, int((b - a) / 2.2))):
            x = a + (b - a) * (k + 0.5) / max(1, int((b - a) / 2.2))
            cyl((x, 0.1, zf + 0.42), (x + 0.06, 1.55, zf + 0.42), 0.018, 'bark')
            for j in range(150):
                h = rng.uniform(1.0, 2.05)
                ell((x + 0.04 + rng.normal(0, 0.17), h, zf + 0.42 + rng.normal(0, 0.09)), (0.045, 0.018, 0.028), 'leaf' if j % 3 else 'leaf2')
            light((x + 0.1, 0.14, zf + 0.62), pick(0.0, 1.4), d=(-0.1, 1, -0.35), inner=20, outer=50, col=WARM)
        box(a, 0.56, zf + 0.06, b, 0.575, zf + 0.075, 'led', ns=True)
        light(((a + b) / 2, 0.52, zf + 0.16), pick(0.0, 0.25 * (b - a)), d=(0, -1, -0.3), inner=60, outer=88, rad=0.1, col=WARM)


# ---------------------------------------------------------------- 画角（カメラ）
def _solids():
    lo, hi, kind = [], [], []
    for p in PRIMS:
        g = p[0]
        if g in ('facade', 'outside') or (p[1] in ('box', 'rbx') and MATS[p[5]][1] == 2):
            continue
        if p[1] in ('box', 'rbx'):
            c, h = np.array(p[2]), half_world(p); mi = p[5]
        elif p[1] == 'cyl':
            a, b = np.array(p[2]), np.array(p[3]); c, h = (a + b) / 2, np.abs(a - b) / 2 + p[4]; mi = p[5]
        else:
            c, h = np.array(p[2]), np.array([p[4]] * 3); mi = p[5]
        lo.append(c - h); hi.append(c + h)
        kind.append(2 if g == 'decor' else 1 if g.startswith(('seat', 'counter', 'fix')) else 0)
    return np.array(lo), np.array(hi), np.array(kind)


def cast(solids, eye, yaw, fov, shift=-0.12, nu=24, nv=15):
    lo, hi, kind = solids
    t = math.tan(math.radians(fov) / 2)
    f = np.array([math.sin(yaw), 0, -math.cos(yaw)]); r = np.array([math.cos(yaw), 0, math.sin(yaw)]); up = np.array([0, 1, 0])
    u, v = np.meshgrid(np.linspace(-0.96, 0.96, nu), np.linspace(-0.96, 0.96, nv))
    dirs = (f + r * (u.ravel()[:, None] * t) + up * ((v.ravel()[:, None] * 0.625 + shift) * t))
    dirs /= np.linalg.norm(dirs, axis=1)[:, None]
    inv = 1.0 / np.where(np.abs(dirs) < 1e-9, 1e-9, dirs)
    a = (lo[None] - eye) * inv[:, None]; b = (hi[None] - eye) * inv[:, None]
    tn = np.minimum(a, b).max(2); tf = np.maximum(a, b).min(2)
    tn = np.where((tf >= np.maximum(tn, 0)) & (tn > 0.02), tn, 1e9)
    i = tn.argmin(1); dist = tn[np.arange(len(i)), i]
    return np.minimum(dist, 8.0), np.where(dist < 1e8, kind[i], 0)


def inside_solid(solids, p, pad=0.12):
    lo, hi, _ = solids
    return bool(np.any(np.all((lo - pad < p) & (hi + pad > p), axis=1)))


def toilet_of(q):
    return next(((f['x'], f['z']) for f in CASE['設備'] if f['種類'] == '便器' and zone_at(f['x'], f['z']) is q), None)


def auto_camera(solids, q, extra=()):
    """区画の隅と出入口の外から候補を作り、奥行きと家具の見え方が一番良い所を選ぶ。"""
    x, z, w, d_, fl = q['x'], q['z'], q['幅'], q['奥行'], q['床の高さ']
    eye_h = fl + (1.20 if q['種類'] in ('掘りごたつ', '座敷') else 1.42)
    cands = []
    for u in (0.0, 0.25, 0.5, 0.75, 1.0):
        for v in (0.0, 0.25, 0.5, 0.75, 1.0):
            if u in (0.0, 1.0) or v in (0.0, 1.0):
                cands.append((min(max(x + u * w, x + 0.22), x + w - 0.22), min(max(z + v * d_, z + 0.22), z + d_ - 0.22)))
    for name, ops in OPENINGS.items():
        x1, z1, x2, z2 = WALLS[name]
        for o in ops:
            if o['種類'] == '窓':
                continue
            m = (o['s'] + o['e']) / 2
            line = z1 if z1 == z2 else x1
            lo, hi = (z, z + d_) if z1 == z2 else (x, x + w)
            a, b = (x, x + w) if z1 == z2 else (z, z + d_)
            if a - 0.05 < m < b + 0.05 and (abs(line - lo) < 0.08 or abs(line - hi) < 0.08):
                out = -1 if abs(line - lo) < 0.08 else 1
                for k in (0.25, 0.7):
                    p = (m, line + out * k) if z1 == z2 else (line + out * k, m)
                    if 0.1 < p[0] < W - 0.1 and 0.1 < p[1] < D - 0.1:
                        cands.append(p)
    cands += list(extra)
    targets = [(x + w / 2, z + d_ / 2), (x + w * 0.25, z + d_ * 0.25), (x + w * 0.75, z + d_ * 0.75), (x + w * 0.25, z + d_ * 0.75), (x + w * 0.75, z + d_ * 0.25)]
    wc = toilet_of(q) if LOOK >= 2 and q['種類'] == 'トイレ' else None
    if wc:                                                        # 狭いので、隅まで候補にして便器を必ず入れる
        cands += [(x + w * u, z + d_ * v) for u in (0.12, 0.5, 0.88) for v in (0.12, 0.5, 0.88)]
        targets += [wc]
    best = None
    for cx, cz in cands:
        eye = np.array([cx, eye_h, cz])
        if inside_solid(solids, eye):
            continue
        for tx, tz in targets:
            if math.hypot(tx - cx, tz - cz) < 0.45:
                continue
            yaw = math.atan2(tx - cx, -(tz - cz))
            dist, kind = cast(solids, eye, yaw, 88)
            score = (np.minimum(dist, 4.5).mean() / 4.5 + 1.6 * min((kind == 1).mean(), 0.35)
                     + 2.0 * min((kind == 2).mean(), 0.10) - 2.2 * (dist < 0.65).mean() - 0.6 * (dist < 1.1).mean())
            if wc:
                away = math.hypot(wc[0] - cx, wc[1] - cz)
                off = abs((math.atan2(wc[0] - cx, -(wc[1] - cz)) - yaw + math.pi) % (2 * math.pi) - math.pi)
                score += (1.2 if 0.8 <= away <= 2.2 and off < 0.5 else -1.0) + 0.3 * min(away, 1.6)
            if best is None or score > best[0]:
                best = (score, cx, cz, yaw, eye_h)
    return best


def make_view(cx, cz, yaw, eye_h, fov=88, drop=('facade',), sy=-0.12):
    return dict(cam=(cx, eye_h, cz, yaw, fov, 0.0, sy), drop=set(drop))


VIEWS, VIEW_ZONE = {}, {}
DECOR = []


def place_decor(q, cam, solids):
    """カメラの正面に見える壁へ、区画の種類に合わせて控えめに置く。"""
    plan = {'個室': ['掛け軸', '植栽'], '半個室': ['掛け軸', '器棚'], '掘りごたつ': ['掛け軸', '器棚'], '座敷': ['掛け軸', '植栽'],
            'トイレ': ['器棚'], '客席': ['植栽', '器棚']}.get(q['種類'], [])
    if LOOK >= 2:                                             # 長い壁が寂しくならないよう、置ける数だけ足す
        long_ = max(q['幅'], q['奥行'])
        plan = {'客席': ['植栽', '器棚', '額', '額', '掛け軸', '器棚'][:max(2, int(long_ * 1.2))],
                'トイレ': ['額', '器棚'], '個室': ['掛け軸', '植栽', '額'], '半個室': ['掛け軸', '器棚', '額']}.get(q['種類'], plan)
    if not plan:
        return
    x, z, w, d_ = q['x'], q['z'], q['幅'], q['奥行']
    cx, cz, yaw = cam[1], cam[2], cam[3]
    fwd = (math.sin(yaw), -math.cos(yaw))
    spots = []
    for line, horiz, lo, hi, back in ((z, True, x, x + w, '北'), (z + d_, True, x, x + w, '南'), (x, False, z, z + d_, '西'), (x + w, False, z, z + d_, '東')):
        for name, (x1, z1, x2, z2) in WALLS.items():
            if (z1 == z2) != horiz or abs((z1 if horiz else x1) - line) > 0.06 or HEIGHT[name] < 2.0:
                continue
            a0, a1 = (x1, x2) if horiz else (z1, z2)
            face = (0 if name in '北南西東' else T_IN / 2) * (1 if back in ('北', '西') else -1)
            for t in np.arange(max(lo, a0) + 0.42, min(hi, a1) - 0.41, 0.2):
                if any(o['s'] - 0.35 < t < o['e'] + 0.35 and o['下端'] < 2.0 for o in OPENINGS.get(name, [])):
                    continue
                px, pz = (t, line + face) if horiz else (line + face, t)
                v = (px - cx, pz - cz); n = math.hypot(*v)
                if n < 0.7:
                    continue
                ahead = (v[0] * fwd[0] + v[1] * fwd[1]) / n
                if ahead < 0.55:
                    continue
                spots.append((ahead + min(n, 3) / 6, px, pz, back))
    spots.sort(reverse=True)
    used = []
    for kind in plan:
        for _, px, pz, back in spots:
            if any(math.hypot(px - a, pz - b) < (1.1 if LOOK >= 2 else 0.85) for a, b in used):
                continue
            off = 0.22 if kind == '植栽' else 0.12
            if LOOK >= 2 and kind != '植栽':                      # 窓の前や、設備・造作と重なる所には掛けない
                along = (px, pz)
                if any(math.hypot(along[0] - f['x'], along[1] - f['z']) < 0.6 for f in CASE['設備']):
                    continue
            fx, fz = {'北': (0, 1), '南': (0, -1), '西': (1, 0), '東': (-1, 0)}[back]
            y = floor_at(px + fx * off, pz + fz * off) + (0.6 if kind == '植栽' else 1.5)
            clash = inside_solid(solids, np.array([px + fx * off, y, pz + fz * off]), 0.16 if kind == '植栽' else 0.04)
            if clash:
                continue
            decor(kind, px, pz, back, len(DECOR))
            DECOR.append((q['名前'], kind, px, pz))
            used.append((px, pz))
            break


def entrance():
    for name, ops in OPENINGS.items():
        for o in ops:
            if o['種類'] == '入口':
                x1, z1, x2, z2 = WALLS[name]
                m = (o['s'] + o['e']) / 2
                if z1 == z2:
                    return m, z1 + (-0.35 if name == '南' else 0.35), 0.0 if name == '南' else math.pi
                return x1 + (-0.35 if name == '東' else 0.35), m, math.pi / 2 if name == '西' else -math.pi / 2


def build_views():
    solids = _solids()
    ex, ez, eyaw = entrance()
    wanted = []
    if CASE['画角']:
        for r in CASE['画角']:
            q = next((q for q in ZONES if q['名前'] == r['区画']), None) or zone_at(r['カメラx'], r['カメラz'])
            yaw = math.atan2(r['見るx'] - r['カメラx'], -(r['見るz'] - r['カメラz']))
            eye = (q['床の高さ'] if q else 0) + 1.42
            wanted.append((r['名前'], q, (1.0, r['カメラx'], r['カメラz'], yaw, eye), int(r['画角'])))
    else:
        # 入口から店内：入口まわりの数か所から一番良い所
        halls = [q for q in ZONES if q['種類'] == '客席'] or ZONES
        hall = max(halls, key=lambda q: q['幅'] * q['奥行'])
        best = None
        for dx in (-0.5, -0.25, 0.0, 0.25, 0.5):
            for k in (0.0, 0.3):
                cx = ex + dx * abs(math.cos(eyaw)) - k * -math.sin(eyaw)
                cz = ez + dx * abs(math.sin(eyaw)) - k * math.cos(eyaw)
                if not (0.2 < cx < W - 0.2 and 0.2 < cz < D - 0.2) or inside_solid(solids, np.array([cx, 1.45, cz])):
                    continue
                yaw = math.atan2(hall['x'] + hall['幅'] / 2 - cx, -(hall['z'] + hall['奥行'] / 2 - cz))
                for yw in (yaw, yaw - 0.3, yaw + 0.3, eyaw):
                    dist, kind = cast(solids, np.array([cx, 1.45, cz]), yw, 88)
                    s = np.minimum(dist, 6).mean() / 6 + 1.5 * min((kind == 1).mean(), 0.35) - 2.0 * (dist < 0.8).mean()
                    if best is None or s > best[0]:
                        best = (s, cx, cz, yw, 1.45)
        wanted.append(('入口から店内', hall, best, 88))
        order = {'客席': 0, 'カウンター': 1, '個室': 2, '半個室': 3, '掘りごたつ': 4, '座敷': 5, 'トイレ': 6}
        items = [(order[q['種類']], q['名前'], q) for q in ZONES if q['種類'] in order]
        seen_wc = False
        for _, name, q in sorted(items, key=lambda t: t[0]):
            if q['種類'] == 'トイレ':
                if seen_wc:
                    continue
                seen_wc = True
            cam = auto_camera(solids, q)
            if cam:
                wanted.append((name, q, cam, 88))
        for c in CASE['カウンター']:
            ew = c['向き'] == '東西'
            mx = c['x'] + (c['長さ'] if ew else c['奥行']) / 2
            mz = c['z'] + (c['奥行'] if ew else c['長さ']) / 2
            front = {'南': (0, 1), '北': (0, -1), '東': (1, 0), '西': (-1, 0)}[c['客側']]
            best = None
            for along in (-0.75, -0.6, -0.4, 0.4, 0.6, 0.75):
                for out_ in (0.6, 0.9, 1.3, 1.7):
                    cx = mx + front[0] * out_ + (along * c['長さ'] if ew else 0)
                    cz = mz + front[1] * out_ + (0 if ew else along * c['長さ'])
                    if not (0.2 < cx < W - 0.2 and 0.2 < cz < D - 0.2) or inside_solid(solids, np.array([cx, 1.48, cz])):
                        continue
                    yaw = math.atan2(mx - cx, -(mz - cz))
                    dist, kind = cast(solids, np.array([cx, 1.48, cz]), yaw, 84)
                    s = np.minimum(dist, 4).mean() / 4 + 1.8 * min((kind == 1).mean(), 0.45) - 2.0 * (dist < 0.7).mean()
                    if best is None or s > best[0]:
                        best = (s, cx, cz, yaw, 1.48)
            if best:
                wanted.append((c['名前'] or 'カウンター', zone_at(best[1], best[2]), best, 84))
    # 小物：表に指定があればそれだけ、無ければ画角に合わせて自動
    if CASE['小物']:
        for r in CASE['小物']:
            decor(r['種類'], r['x'], r['z'], r['背にする壁'], len(DECOR))
            DECOR.append(((zone_at(r['x'], r['z']) or {}).get('名前', ''), r['種類'], r['x'], r['z']))
    else:
        done = set()
        for name, q, cam, fov in wanted:
            if q and q['名前'] not in done:
                done.add(q['名前'])
                place_decor(q, cam, _solids())
    for i, (name, q, cam, fov) in enumerate(wanted, 1):
        key = f'{i:02d}_{name}'
        low = -0.26 if LOOK >= 2 and q and q['種類'] == 'トイレ' else -0.12          # トイレは少し見下ろす
        VIEWS[key] = make_view(cam[1], cam[2], cam[3], cam[4], fov, sy=low)
        VIEW_ZONE[key] = q['名前'] if q else ''
    if str(CASE['基本'].get('外観') or '要') == '要':
        dist = max(W * 0.62, 5.0)
        VIEWS['00_外観'] = dict(cam=(W * 0.36, 1.55, D + T_OUT + dist, math.atan2(W * 0.14, dist), 70, 0.0, 0.10), drop={'outside'})
        VIEW_ZONE['00_外観'] = '外観'


build_shell()
build_zosaku()
build_tables()
build_counters()
build_fixtures()
build_lights()
build_views()
if str(CASE['基本'].get('外観') or '要') == '要':
    build_facade()
ENV = pick((0.03, 0.03, 0.035), (0.006, 0.006, 0.009))
SKY_OUT = pick((0.55, 0.68, 0.90), (0.015, 0.030, 0.085))        # 外観のときの空
