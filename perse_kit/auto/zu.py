"""表と3Dの部品から図面一式（A3横 300dpi の PNG と 1つの PDF）を出す。"""
import math
import os
import sys
from datetime import date
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
FONT = '/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf'
PW, PH = 3508, 2480
INK, RED, DIM = (25, 25, 25), (185, 40, 40), (70, 70, 70)


def F(s):
    return ImageFont.truetype(FONT, s)


def rgb(c):
    """素材の色（線形）→ 図面の塗り色（少し白へ寄せる）。"""
    s = [12.92 * v if v <= 0.0031308 else 1.055 * v ** (1 / 2.4) - 0.055 for v in c]
    return tuple(int(255 * (0.55 * min(max(v, 0), 1) + 0.45)) for v in s)


BLUE = (30, 90, 160)
MARU = '０①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳'


class Sheet:
    def __init__(self, project, title, scale_note):
        self.im = Image.new('RGB', (PW, PH), 'white'); self.d = ImageDraw.Draw(self.im)
        d = self.d
        d.rectangle((60, 60, PW - 60, PH - 60), outline=INK, width=4)
        d.rectangle((60, PH - 220, PW - 60, PH - 60), outline=INK, width=4)
        d.text((90, PH - 195), f'{project}　{title}', font=F(58), fill=INK)
        d.text((90, PH - 112), f'{scale_note}　{date.today().isoformat()}　単位 mm', font=F(36), fill=INK)
        d.text((PW - 1600, PH - 170), '※ 「仮」は未確定。現場で実測して確認してから施工', font=F(40), fill=RED)

    def text(self, x, y, t, size=36, fill=INK, anchor='mm'):
        self.d.text((x, y), t, font=F(size), fill=fill, anchor=anchor)

    def dim(self, a, b, t, size=38, col=DIM):
        d = self.d
        d.line([a, b], fill=col, width=3)
        v = (b[0] - a[0], b[1] - a[1]); n = math.hypot(*v) or 1
        px, py = -v[1] / n * 16, v[0] / n * 16
        for p in (a, b):
            d.line([(p[0] - px, p[1] - py), (p[0] + px, p[1] + py)], fill=col, width=3)
        m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        if abs(v[0]) >= abs(v[1]):
            d.text((m[0], m[1] - 8), t, font=F(size), fill=col, anchor='ms')
        else:
            im = Image.new('RGBA', (int(F(size).getlength(t)) + 8, size + 12), (0, 0, 0, 0))
            ImageDraw.Draw(im).text((4, 2), t, font=F(size), fill=col)
            im = im.rotate(90, expand=True)
            self.im.paste(im, (int(m[0] - im.width - 6), int(m[1] - im.height / 2)), im)


def mm(v):
    return f'{v * 1000:,.0f}'


def weak(r):
    return '（仮）' if r.get('根拠') in ('仮定', '') else ''


class Plan:
    def __init__(self, S, sheet, box=(220, 260, PW - 1000, PH - 420)):
        self.S, self.s = S, sheet
        x1, y1, x2, y2 = box
        self.k = min((x2 - x1) / S.W, (y2 - y1) / S.D)
        self.o = (x1 + ((x2 - x1) - S.W * self.k) / 2, y1 + ((y2 - y1) - S.D * self.k) / 2)

    def P(self, x, z):
        return self.o[0] + x * self.k, self.o[1] + z * self.k

    def rect(self, x1, z1, x2, z2, **kw):
        self.s.d.rectangle([self.P(x1, z1), self.P(x2, z2)], **kw)

    def walls(self):
        S = self.S
        for name, (x1, z1, x2, z2) in S.WALLS.items():
            a0, a1 = (x1, x2) if z1 == z2 else (z1, z2)
            outer = name in ('北', '南', '西', '東')
            off = ((-S.T_OUT, 0) if name in ('北', '西') else (0, S.T_OUT)) if outer else (-S.T_IN / 2, S.T_IN / 2)
            if outer:
                a0, a1 = a0 - S.T_OUT, a1 + S.T_OUT
            for s, e, ya, yb in S.pieces(a0, a1, [dict(o, 下端=-1, 上端=9) for o in S.OPENINGS.get(name, []) if o['下端'] < 1.2], 0, 1.2):
                if z1 == z2:
                    self.rect(s, z1 + off[0], e, z1 + off[1], fill=(60, 58, 55))
                else:
                    self.rect(x1 + off[0], s, x1 + off[1], e, fill=(60, 58, 55))
            for o in S.OPENINGS.get(name, []):
                self.opening(name, o, outer, off)

    def opening(self, name, o, outer, off):
        S, d = self.S, self.s.d
        x1, z1, x2, z2 = S.WALLS[name]; horiz = z1 == z2
        pt = lambda u, v: self.P(u, z1 + v) if horiz else self.P(x1 + v, u)
        s, e = o['s'], o['e']
        if o['種類'] == '窓':
            for v in (off[0], (off[0] + off[1]) / 2, off[1]):
                d.line([pt(s, v), pt(e, v)], fill=INK, width=3)
        elif o['種類'] in ('扉', '引戸', '入口'):
            if o['種類'] == '扉':
                v = off[1]
                pts = [pt(s + (e - s) * math.cos(t), v + (e - s) * math.sin(t)) for t in np.linspace(0, math.pi / 2, 24)]
                d.line(pts, fill=DIM, width=2); d.line([pt(s, v), pt(s, v + (e - s))], fill=INK, width=5)
            else:
                d.line([pt(s, off[0]), pt((s + e) / 2 + 0.05, off[0])], fill=INK, width=5)
                d.line([pt((s + e) / 2 - 0.05, off[1]), pt(e, off[1])], fill=INK, width=5)
        label = f"{o['種類']} W{mm(o['幅'])}{weak(o)}"
        mid = (s + e) / 2
        inward = 0.17 if name != '南' and name != '東' else -0.17
        px, py = pt(mid, inward)
        self.s.text(px, py, label, 28, DIM)

    def furniture(self, fill=(255, 255, 255)):
        S, d = self.S, self.s.d
        items = []
        for p in S.PRIMS:
            g = p[0]
            if not g.startswith(('seat', 'counter', 'fix')):
                continue
            if p[1] in ('box', 'rbx'):
                c, h = p[2], p[3]; mi = p[5]
                if h[0] * h[2] < 0.012 or c[1] > 2.0:
                    continue
                items.append((c[1] + h[1], 'r', (c[0] - h[0], c[2] - h[2], c[0] + h[0], c[2] + h[2]), mi))
            elif p[1] == 'cyl' and p[4] > 0.08 and p[2][1] < 1.6:
                items.append((max(p[2][1], p[3][1]), 'c', (p[2][0], p[2][2], p[4]), p[5]))
        for _, kind, geo, mi in sorted(items, key=lambda t: t[0]):
            if kind == 'r':
                self.rect(*geo, fill=fill, outline=(90, 90, 90), width=2)
            else:
                x, z, r = geo
                d.ellipse([self.P(x - r, z - r), self.P(x + r, z + r)], outline=(90, 90, 90), width=2)

    def zosaku(self):
        """斜め壁・曲面・柱型は塗り、梁と下がり天井は点線。"""
        S, d = self.S, self.s.d
        for r in S.CASE['造作']:
            pts = [self.P(*q) for q in S.zosaku.outline(r)]
            if r['種類'] in ('梁', '下がり天井'):
                for a, b in zip(pts, pts[1:] + pts[:1]):
                    n = max(1, int(math.hypot(b[0] - a[0], b[1] - a[1]) / 34))
                    for i in range(n):
                        d.line([(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n),
                                (a[0] + (b[0] - a[0]) * (i + 0.55) / n, a[1] + (b[1] - a[1]) * (i + 0.55) / n)], fill=RED, width=3)
            else:
                if r['種類'] in S.zosaku.LINE:
                    for q in S.zosaku.quads(r):
                        d.polygon([self.P(*v) for v in q], fill=(60, 58, 55))
                    for o in r['開口']:
                        c, along, nv = S.zosaku.at(r, o['始点'] + o['幅'] / 2)
                        if o['種類'] == '窓':
                            for k in (-r['厚み'] / 2, 0, r['厚み'] / 2):
                                d.line([self.P(*(c - along * o['幅'] / 2 + nv * k)), self.P(*(c + along * o['幅'] / 2 + nv * k))], fill=INK, width=3)
                        if o['種類'] == '扉':
                            a = S.zosaku.at(r, o['始点'])[0]
                            pts_ = [self.P(*(a + (along * math.cos(t) + nv * math.sin(t)) * o['幅'])) for t in np.linspace(0, math.pi / 2, 20)]
                            d.line(pts_, fill=DIM, width=2); d.line([self.P(*a), pts_[-1]], fill=INK, width=5)
                        if o['種類'] == '引戸':
                            w = o['幅']; e = o['始点'] + w; k = nv * (r['厚み'] / 2 + 0.03)
                            m = c + along * (w if S.zosaku.length(r) - e >= o['始点'] else -w) + k
                            d.line([self.P(*(m - along * w / 2)), self.P(*(m + along * w / 2))], fill=INK, width=5)
                        x_, y_ = self.P(*(c + nv * 0.25)); self.s.text(x_, y_, f"{o['種類']} W{mm(o['幅'])}{weak(o)}", 28, DIM)
                else:
                    d.polygon(pts, fill=(60, 58, 55))
            cx = sum(q[0] for q in pts) / len(pts); cy = sum(q[1] for q in pts) / len(pts)
            self.s.text(cx, cy - 34, S.zosaku.note(r) + weak(r), 28, RED)

    def overall_dims(self):
        S, s = self.S, self.s
        a, b = self.P(0, -S.T_OUT), self.P(S.W, -S.T_OUT)
        s.dim((a[0], a[1] - 70), (b[0], b[1] - 70), mm(S.W), 46)
        a, b = self.P(-S.T_OUT, 0), self.P(-S.T_OUT, S.D)
        s.dim((a[0] - 70, a[1]), (b[0] - 70, b[1]), mm(S.D), 46)


def side_list(s, title, lines, x=PW - 920, y=200, size=34, gap=52):
    s.text(x, y, title, 44, INK, 'lm')
    for i, (t, col) in enumerate(lines):
        for j, chunk in enumerate([t[k:k + 24] for k in range(0, len(t), 24)] or ['']):
            y += gap
            if y > PH - 260:
                return
            s.text(x, y, chunk, size, col, 'lm')


def plan_sheet(S, project):
    s = Sheet(project, '平面図', '縮尺 合わせ込み（寸法値を正とする）'); p = Plan(S, s)
    for q in S.ZONES:
        p.rect(q['x'], q['z'], q['x'] + q['幅'], q['z'] + q['奥行'], outline=(200, 195, 188), width=2)
    p.furniture(); p.walls(); p.zosaku(); p.overall_dims()
    for q in S.ZONES:
        cx, cy = p.P(q['x'] + q['幅'] / 2, q['z'] + q['奥行'] / 2)
        t = f"{q['名前']}{weak(q)}"; size = f"{mm(q['幅'])}×{mm(q['奥行'])}" + (f"　床+{mm(q['床の高さ'])}" if q['床の高さ'] else '')
        w = max(F(40).getlength(t), F(30).getlength(size)) / 2 + 12
        s.d.rectangle((cx - w, cy - 36, cx + w, cy + 48), fill='white')
        s.text(cx, cy - 10, t, 40); s.text(cx, cy + 28, size, 30, DIM)
    seats = {}
    for n, *_ in S.SEATS:
        seats[n] = seats.get(n, 0) + 1
    side_list(s, '席数', [(f'{n}：{v}席', INK) for n, v in seats.items()] + [(f'合計：{len(S.SEATS)}席', INK), ('', INK), (f'天井高 {mm(S.CH)}', INK)])
    return s


def aisle_sheet(S, project, rows=None):
    """入口から各部屋・各席までの道と、いちばん狭い所の幅。"""
    import tsuro
    rows = rows if rows is not None else tsuro.narrow(S)
    s = Sheet(project, '席と通路の幅', '図面と表の寸法から計算（椅子は置いたまま。±50 の誤差）'); p = Plan(S, s)
    for q in S.ZONES:
        p.rect(q['x'], q['z'], q['x'] + q['幅'], q['z'] + q['奥行'], outline=(210, 205, 198), width=2)
    for r in rows:
        if len(r['道']) > 1:
            s.d.line([p.P(*q) for q in r['道']], fill=(214, 226, 236), width=26, joint='curve')
    p.furniture(); p.walls(); p.zosaku(); p.overall_dims()
    lines, marks = [], []
    for r in rows:
        if not r['幅']:
            lines.append((f"{r['名前']}：入口から通れません", RED)); continue
        i = next((i for i, m in enumerate(marks, 1) if math.dist(m['点'], r['点']) < 0.25), 0)
        if not i:
            marks.append(r); i = len(marks)
        lines.append((f"{r['名前']}：約{mm(r['幅'])}（{MARU[i]}）", RED if r['幅'] < 0.6 else INK))
    for i, r in enumerate(marks, 1):
        col = RED if r['幅'] < 0.6 else BLUE
        a, b = p.P(*r['端'][0]), p.P(*r['端'][1]); s.d.line([a, b], fill=col, width=9)
        for q in (a, b):
            s.d.ellipse((q[0] - 11, q[1] - 11, q[0] + 11, q[1] + 11), fill=col)
        m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); t = f"{MARU[i]} 約{mm(r['幅'])}"; w = F(40).getlength(t) / 2 + 10
        s.d.rectangle((m[0] - w, m[1] - 78, m[0] + w, m[1] - 22), fill='white', outline=col, width=3); s.text(m[0], m[1] - 50, t, 40, col)
    side_list(s, 'いちばん狭い所の幅', lines + [('', INK), ('赤は600未満（社内の目安）', RED), ('法令の幅かどうかは判断していない', RED)])
    return s


def zosaku_sheets(S, project):
    """開口のある斜め壁・曲面壁を、まっすぐに伸ばして描く。"""
    out = []
    rows = [r for r in S.CASE['造作'] if r.get('開口')]
    for n in range(0, len(rows), 2):
        s = Sheet(project, '斜め壁・曲面壁の展開図', '壁の始点から伸ばした図（曲面壁は中心線の長さ）')
        for j, r in enumerate(rows[n:n + 2]):
            L = S.zosaku.length(r); k = min((PW - 700) / L, 640 / S.CH); ox, oy = 420, 300 + j * 980
            P = lambda x, y: (ox + x * k, oy + (S.CH - y) * k)
            s.text(ox, oy - 90, f"{r['名前']}（{S.zosaku.note(r)}）{weak(r)}", 44, INK, 'lm')
            s.d.rectangle((*P(0, S.CH), *P(L, 0)), outline=INK, width=5)
            s.dim((P(0, 0)[0] - 70, P(0, S.CH)[1]), (P(0, 0)[0] - 70, P(0, 0)[1]), f'CH {mm(S.CH)}')
            s.dim((P(0, 0)[0], P(0, 0)[1] + 170), (P(L, 0)[0], P(0, 0)[1] + 170), f'全長 {mm(L)}')
            at = 0.0
            for o in sorted(r['開口'], key=lambda o: o['始点']):
                a, b = o['始点'], o['始点'] + o['幅']
                s.d.rectangle((*P(a, o['上端']), *P(b, o['下端'])), outline=RED, width=5)
                c = P((a + b) / 2, (o['上端'] + o['下端']) / 2)
                s.text(c[0], c[1] - 40, f"{o['種類']}{weak(o)}", 38, RED); s.text(c[0], c[1] + 6, f"H{mm(o['上端'] - o['下端'])}", 30, RED); s.text(c[0], c[1] + 46, f"下端{mm(o['下端'])}", 30, RED)
                y = P(0, 0)[1] + 80
                s.dim((P(at, 0)[0], y), (P(a, 0)[0], y), mm(a - at)); s.dim((P(a, 0)[0], y), (P(b, 0)[0], y), mm(o['幅'])); at = b
            y = P(0, 0)[1] + 80; s.dim((P(at, 0)[0], y), (P(L, 0)[0], y), mm(L - at))
        out.append(s)
    return out


def color_sheet(S, project):
    s = Sheet(project, '仕上げ色分け平面図', '色は区分の目安'); p = Plan(S, s)
    floors, walls, legend = {}, {}, []
    for q in S.ZONES:
        for part, table_, tag in (('床', floors, 'F'), ('壁', walls, 'W')):
            _, f, _g = S.finish_mat(q['名前'], part)
            if f['品番'] not in table_:
                table_[f['品番']] = (f'{tag}{len(table_) + 1}', f)
    for q in S.ZONES:
        _, f, _g = S.finish_mat(q['名前'], '床')
        p.rect(q['x'], q['z'], q['x'] + q['幅'], q['z'] + q['奥行'], fill=rgb(S.srgb(*f['色RGB'])), outline=(120, 120, 120), width=2)
    p.walls(); p.zosaku(); p.overall_dims()
    for q in S.ZONES:
        cx, cy = p.P(q['x'] + q['幅'] / 2, q['z'] + q['奥行'] / 2)
        a = floors[S.finish_mat(q['名前'], '床')[1]['品番']][0]; b = walls[S.finish_mat(q['名前'], '壁')[1]['品番']][0]
        s.d.rectangle((cx - 110, cy - 44, cx + 110, cy + 44), fill='white', outline=INK)
        s.text(cx, cy - 18, q['名前'][:6], 30); s.text(cx, cy + 20, f'床{a}　壁{b}', 32)
    y = 220
    for head, tbl in (('床', floors), ('壁', walls)):
        s.text(PW - 920, y, head, 44, INK, 'lm'); y += 70
        for tag, f in tbl.values():
            s.d.rectangle((PW - 920, y - 26, PW - 840, y + 26), fill=rgb(S.srgb(*f['色RGB'])), outline=INK)
            code = f['品番'] if not f['品番'].startswith('自-') else '品番未定'
            s.text(PW - 815, y - 14, f"{tag}　{f['シリーズ']}", 34, INK, 'lm'); s.text(PW - 815, y + 26, code, 28, RED if code == '品番未定' else INK, 'lm'); y += 100
        y += 40
    return s


def elevation(S, project, q):
    """区画の4面を、その区画の中から壁を見た形で描く。"""
    s = Sheet(project, f"展開図　{q['名前']}", '各面は部屋の中から見た図')
    x, z, w, d_, fl = q['x'], q['z'], q['幅'], q['奥行'], q['床の高さ']
    views = [('北面', 'z', z, 0, +1), ('東面', 'x', x + w, 1, -1), ('南面', 'z', z + d_, 1, -1), ('西面', 'x', x, 0, +1)]
    cells = [(150, 200), (PW // 2 + 40, 200), (150, 1220), (PW // 2 + 40, 1220)]
    cw, ch = PW // 2 - 330, 800
    for (title, axis, line, mirror, depth_dir), (ox, oy) in zip(views, cells):
        lo, hi = (x, x + w) if axis == 'z' else (z, z + d_)
        k = min(cw / (hi - lo), ch / S.CH)
        P = lambda u, y: (ox + 90 + ((hi - u) if mirror else (u - lo)) * k, oy + 60 + (S.CH - y) * k)
        items = []
        for pr in S.PRIMS:
            if pr[0] in ('facade', 'outside', 'lights') or pr[1] == 'ell':
                continue
            if pr[1] in ('box', 'rbx'):
                c, h = np.array(pr[2]), S.half_world(pr); mi = pr[5]
            else:
                a, b = np.array(pr[2]), np.array(pr[3]); c, h = (a + b) / 2, np.abs(a - b) / 2 + pr[4]; mi = pr[5]
            u, du = (c[0], h[0]) if axis == 'z' else (c[2], h[2])
            v, dv = (c[2], h[2]) if axis == 'z' else (c[0], h[0])
            if u + du <= lo + 0.01 or u - du >= hi - 0.01 or c[1] - h[1] >= S.CH - 0.001 or c[1] + h[1] <= fl - 0.3:
                continue
            near, far = v - dv, v + dv
            span = (w if axis == 'x' else d_)
            dist = (near - line) if depth_dir > 0 else (line - far)         # 壁の線から部屋側への距離
            far_side = (far - line) if depth_dir > 0 else (line - near)
            if far_side < -0.2 or dist > span * 0.55:
                continue
            items.append((far_side, u - du, u + du, c[1] - h[1], c[1] + h[1], mi))
        for _, u1, u2, y1, y2, mi in sorted(items, key=lambda t: t[0]):
            a, b = P(max(u1, lo), max(y1, 0)), P(min(u2, hi), min(y2, S.CH))
            x1_, x2_ = sorted((a[0], b[0])); y1_, y2_ = sorted((a[1], b[1]))
            if x2_ - x1_ >= 1 and y2_ - y1_ >= 1:
                s.d.rectangle((x1_, y1_, x2_, y2_), fill=rgb(S.MATS[mi][0]), outline=(95, 90, 85))
        p0, p1 = P(lo, fl), P(hi, S.CH)
        left, right = sorted((p0[0], p1[0]))
        s.d.rectangle((left, p1[1], right, p0[1]), outline=INK, width=4)
        s.text(left, oy + 24, title, 44, INK, 'lm')
        s.dim((left, P(lo, 0)[1] + 60), (right, P(lo, 0)[1] + 60), mm(hi - lo) + weak(q))
        s.dim((left - 40, p1[1]), (left - 40, p0[1]), f'CH {mm(S.CH - fl)}')
        for name, (x1, z1, x2, z2) in S.WALLS.items():
            if (z1 == z2) != (axis == 'z') or abs((z1 if axis == 'z' else x1) - line) > 0.06:
                continue
            for o in S.OPENINGS.get(name, []):
                if o['s'] >= lo - 0.01 and o['e'] <= hi + 0.01:
                    a, b = P(o['s'], o['下端']), P(o['e'], o['上端'])
                    l, r = sorted((a[0], b[0]))
                    s.d.rectangle((l, b[1], r, a[1]), outline=RED, width=3)
                    s.text((l + r) / 2, b[1] + 34, f"{o['種類']} {mm(o['幅'])}×{mm(o['上端'] - o['下端'])}{weak(o)}", 30, RED)
                    if o['下端'] > 0.01:
                        s.text((l + r) / 2, a[1] - 24, f"下端 {mm(o['下端'])}", 28, RED)
    lines = []
    for part in ('床', '壁', '天井'):
        _, f, _g = S.finish_mat(q['名前'], part)
        code = f['品番'] if not f['品番'].startswith('自-') else '品番未定'
        lines.append(f"{part}：{f['シリーズ']}（{code}）")
    s.text(150, PH - 265, '　／　'.join(lines), 34, INK, 'lm')
    return s


def schedule_sheets(S, project):
    out = []
    rows = S.SCHEDULE
    for n in range(0, len(rows), 34):
        s = Sheet(project, f'仕上げ表 {n // 34 + 1}', '')
        xs = [150, 750, 1100, 2150, 2700]
        for x, h in zip(xs, ('部屋', '部位', '仕上げ', '品番', '状態')):
            s.text(x, 180, h, 40, DIM, 'lm')
        for i, r in enumerate(rows[n:n + 34]):
            y = 260 + i * 54
            s.d.line((140, y + 27, PW - 140, y + 27), fill=(210, 205, 196), width=2)
            for x, t in zip(xs, r):
                s.text(x, y, str(t), 34, RED if t == '未定' or str(t).startswith('仮') else INK, 'lm')
        out.append(s)
    return out


def light_sheet(S, project):
    s = Sheet(project, '照明・コンセント位置図（仮）', '位置は提案用の仮。電気工事の前に確定する'); p = Plan(S, s)
    for q in S.ZONES:
        p.rect(q['x'], q['z'], q['x'] + q['幅'], q['z'] + q['奥行'], outline=(205, 200, 192), width=2)
    p.furniture(); p.walls(); p.zosaku(); p.overall_dims()
    n_dl = n_pd = 0
    for pr in S.PRIMS:
        if pr[1] == 'cyl' and pr[5] == S.NAMES['lens']:
            x, z = pr[2][0], pr[2][2]; n_dl += 1
            a = p.P(x, z); s.d.ellipse((a[0] - 17, a[1] - 17, a[0] + 17, a[1] + 17), outline=(200, 110, 20), width=5)
        if pr[1] == 'cyl' and pr[5] == S.NAMES['bulb']:
            x, z = pr[2][0], pr[2][2]; n_pd += 1
            a = p.P(x, z); s.d.ellipse((a[0] - 17, a[1] - 17, a[0] + 17, a[1] + 17), fill=(200, 110, 20))
    outlets = []
    for c in S.CASE['カウンター']:
        ew = c['向き'] == '東西'
        for k in range(max(1, int(c['席数']) // 2)):
            u = c['長さ'] * (k + 0.5) / max(1, int(c['席数']) // 2)
            outlets.append((c['x'] + u, c['z'] + (c['奥行'] if c['客側'] == '南' else 0)) if ew else (c['x'] + (c['奥行'] if c['客側'] == '東' else 0), c['z'] + u))
    for q in S.ZONES:
        if q['種類'] in ('客席', '個室', '半個室', '掘りごたつ', '座敷', '厨房'):
            outlets.append((q['x'] + 0.08, q['z'] + q['奥行'] / 2))
        if q['種類'] == 'トイレ':
            outlets.append((q['x'] + q['幅'] - 0.08, q['z'] + q['奥行'] / 2))
    for x, z in outlets:
        a = p.P(x, z); s.d.rectangle((a[0] - 15, a[1] - 15, a[0] + 15, a[1] + 15), fill=(30, 90, 160))
    side_list(s, '凡例（すべて仮）', [(f'○ ダウンライト {n_dl}', (200, 110, 20)), (f'● ペンダント {n_pd}', (200, 110, 20)), (f'■ コンセント {len(outlets)}', (30, 90, 160)), ('間接照明：天井際、カウンター下', INK), ('厨房の専用回路は設備業者と確認', RED)])
    return s


def detail_sheet(S, project):
    s = Sheet(project, '詳細図（断面）', '高さの確認用')
    k = 900                                                          # px/m
    base = PH - 520
    if S.CASE['カウンター']:
        c = S.CASE['カウンター'][0]; h, dep = c['高さ'], c['奥行']; ox = 450
        P = lambda u, y: (ox + u * k, base - y * k)
        r = lambda u1, y1, u2, y2, fill: s.d.rectangle((*P(u1, y2), *P(u2, y1)), fill=fill, outline=INK, width=3)
        r(0, 0, dep - 0.22, h - 0.06, (222, 196, 160)); r(-0.02, h - 0.06, dep + 0.02, h, (200, 160, 110))
        r(dep - 0.07, h - 0.075, dep - 0.05, h - 0.062, (255, 210, 90))
        r(dep + 0.12 - 0.2, h - 0.30 - 0.04, dep + 0.12 + 0.2, h - 0.30, (170, 150, 130))
        s.d.line((*P(-0.2, 0), *P(dep + 0.5, 0)), fill=INK, width=6)
        s.dim(P(-0.12, 0), P(-0.12, h), mm(h) + weak(c)); s.dim(P(-0.02, h + 0.14), P(dep + 0.02, h + 0.14), mm(dep + 0.04) + '（天板）')
        s.dim(P(dep + 0.42, 0), P(dep + 0.42, h - 0.30), f'座面 {mm(h - 0.30)}'); s.dim(P(dep - 0.22, -0.1), P(dep, -0.1), '足元 220')
        s.text(ox, 220, f"カウンター断面（{c['名前'] or 'カウンター'}）", 46, INK, 'lm')
    ox = 2100
    P = lambda u, y: (ox + u * k, base - y * k)
    raised = [q for q in S.ZONES if q['床の高さ'] > 0]
    if raised:
        q = raised[0]; h = q['床の高さ']
        s.d.rectangle((*P(0, h), *P(0.9, 0)), fill=(236, 206, 158), outline=INK, width=3)
        s.d.line((*P(-0.45, 0), *P(1.1, 0)), fill=INK, width=6)
        s.dim(P(-0.1, 0), P(-0.1, h), mm(h) + weak(q))
        s.text(ox - 200, 220, f"段差（{q['名前']}）", 46, INK, 'lm')
    else:
        s.text(ox, 220, '壁の見切り', 46, INK, 'lm')
        s.d.rectangle((*P(0, 1.25), *P(0.12, 0)), fill=(215, 205, 190), outline=INK, width=3)
        for y1, y2 in ((0, 0.07), (0.9, 0.935)):
            s.d.rectangle((*P(0.12, y2), *P(0.14, y1)), fill=(180, 130, 90), outline=INK)
        s.dim(P(0.35, 0), P(0.35, 0.9), '見切り下端 900'); s.dim(P(0.6, 0), P(0.6, 0.07), '巾木 70')
    return s


def work_steps(S):
    """この案件の形と設備から組んだ工事の順番。-> [(職種, すること, 始める前に決まっていること)]"""
    C = S.CASE; kinds = {r['種類'] for r in C['造作']}
    door = [o for o in C['開口'] + [o for r in C['造作'] for o in r.get('開口', [])] if o['種類'] in ('扉', '引戸', '入口')]
    shape = '、'.join(k for k in ('斜め壁', '曲面壁', '下がり天井') if k in kinds)
    raised = [q['名前'] for q in S.ZONES if q['床の高さ'] > 0]
    wet = any(q['種類'] in ('厨房', 'トイレ') for q in S.ZONES) or C['カウンター']
    rows = [('現場監督', '実測。図面の寸法、床の傾き' + ('、梁と柱型の位置' if kinds & {'梁', '柱型'} else '') + '、設備の位置を照合', '（仮）と書いた寸法の一覧'),
            ('解体', '養生、解体、廃材の搬出', '残す物と捨てる物'),
            ('大工', '墨出し。壁、開口、カウンター、床の高さ' + (f'、{shape}の線' if shape else ''), '実測した寸法'),
            *([('設備', '給水、排水、ガス、換気の先行配管', '便器、手洗い、流しの位置')] if wet else []),
            ('電気', '先行配線', '照明とコンセントの位置'),
            ('大工', '下地。間仕切り壁、天井' + (f'、床を上げる所（{"、".join(raised)}）' if raised else '') + ('、掘りごたつの掘り込み' if any(t['種類'] == '掘りごたつ' for t in C['席']) else ''), '壁の中の補強が要る所（棚、手すり、額）'),
            *([('大工', '曲面の下地と曲げられるボード張り', '膨らみの寸法、下地の間隔')] if '曲面壁' in kinds else []),
            ('大工・建具', f'建具枠と窓まわり（出入口 {len(door)} か所）' + ('、カウンターの下地' if C['カウンター'] else ''), '建具の寸法と開く向き'),
            ('大工', 'ボード張り', '電気と配管の確認が済んでいること'), ('内装', '下地処理、塗装・左官・クロス', '壁と天井の品番'), ('内装', '床仕上げ', '床の品番、張る向き'),
            ('大工', ('カウンター天板、' if C['カウンター'] else '') + '棚、見切り、巾木', '天板の材料と寸法'), ('電気・設備', '照明器具、コンセント、衛生器具、厨房機器の取り付け', '器具の品番'),
            ('現場監督', '清掃、手直し、引き渡し前の確認', '手直しの一覧')]
    return rows


def work_sheet(S, project):
    s = Sheet(project, '工事順序', '現場の条件で入れ替える')
    for x, t in ((260, '職種'), (640, 'すること'), (2300, '始める前に決まっていること')):
        s.text(x, 170, t, 38, DIM, 'lm')
    for i, (who, what, need) in enumerate(work_steps(S), 1):
        y = 160 + i * 112
        s.text(130, y, str(i), 44, INK, 'lm'); s.text(260, y, who, 42, BLUE, 'lm')
        for j, chunk in enumerate([what[k:k + 38] for k in range(0, len(what), 38)]):
            s.text(640, y + j * 46 - (22 if len(what) > 38 else 0), chunk, 42, INK, 'lm')
        s.text(2300, y, need, 38, INK, 'lm'); s.d.line((110, y + 56, PW - 110, y + 56), fill=(220, 215, 208), width=2)
    s.text(130, PH - 265, '着工前に確認：内装制限、保健所、消防（この資料では判断していない）', 42, RED, 'lm')
    return s


def run(S, project, out):
    out = Path(out); out.mkdir(parents=True, exist_ok=True)
    for f in out.glob('*.png'):
        f.unlink()
    sheets = [('01_平面図', plan_sheet(S, project)), ('02_席と通路の幅', aisle_sheet(S, project)), ('03_仕上げ色分け図', color_sheet(S, project))]
    n = 4
    for q in S.ZONES:
        if q['種類'] in ('通路', '倉庫'):
            continue
        sheets.append((f"{n:02d}_展開図_{q['名前']}", elevation(S, project, q))); n += 1
    for name, s in [(f'斜め壁・曲面壁の展開図{i or ""}', x) for i, x in enumerate(zosaku_sheets(S, project))] + [('詳細図', detail_sheet(S, project))] + [(f'仕上げ表{i}', x) for i, x in enumerate(schedule_sheets(S, project), 1)] + [('照明コンセント図', light_sheet(S, project)), ('工事順序', work_sheet(S, project))]:
        sheets.append((f'{n:02d}_{name}', s)); n += 1
    for name, s in sheets:
        s.im.save(out / f'{name}.png', optimize=True)
    sheets[0][1].im.save(out / '図面セット.pdf', save_all=True, append_images=[s.im for _, s in sheets[1:]], resolution=300)
    print('→', out, f'{len(sheets)}枚')
    return len(sheets)
