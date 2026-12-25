"""仕上げ材ライブラリ（finishes/library.json ＋ finishes/images/）."""
import json
import re
import unicodedata

import cv2

from paths import KIT

ROOT = KIT / 'finishes'
FIELDS = ['メーカー', '品番', '分類', '色RGB', '柄', '質感', '光沢', 'サイズ']
PATTERNS = ['無地（濃淡）', '木目', 'タイル目地', '織物', '格子柄']
GLOSS = ['マット', '半ツヤ', 'ツヤ']


def norm(s):
    return unicodedata.normalize('NFKC', str(s)).replace(' ', '').upper()


class Unregistered(SystemExit):
    pass


def need_sample(maker, code):
    return (f'要サンプル：{maker or ""} {code} は未登録です。色や柄を推測では作りません。次の画像と情報をください。\n'
            '  1. カタログの、品番が読めるページの写真\n'
            '  2. 見本帳かサンプル片を正面から撮った写真（自然光、白い紙を横に置く）\n'
            '  3. 柄の繰り返しと目地が分かる、定規を当てた写真（タイル・板・柄物のとき）\n'
            '  4. メーカー名、分類（床・壁など）、巾・厚み・1枚の大きさ、光沢、貼り方向の指定')


class Library:
    def __init__(self):
        p = ROOT / 'library.json'
        self.items = json.loads(p.read_text(encoding='utf-8')) if p.exists() else []
        for f in self.items:                                   # 古い登録にも全項目をそろえる
            f.setdefault('粗さ', {'マット': 0.85, '半ツヤ': 0.45, 'ツヤ': 0.15}.get(f['光沢'], 0.7))
            f.setdefault('目地', f"約{f['サイズ']['格子mm']}角の目地" if 'サイズ' in f and '格子mm' in f['サイズ'] else ('板の継ぎ目' if f['柄'] == '木目' else '不明'))
            f.setdefault('貼り方向', '不明')
            f.setdefault('確認状態', 'カタログ写真から色を採取。現物サンプル未確認')
        g = ROOT / 'generic.json'
        self.generic = json.loads(g.read_text(encoding='utf-8')) if g.exists() else []

    def find(self, code, maker=None):
        m = re.match(r'^(自-.+?)(濃|淡)([1-3])$', str(code))         # 自作の見本色だけ：同じ柄で1段ずつ濃く／淡く
        if m:
            base = self.find(m.group(1), maker)
            if not base:
                return None
            n = int(m.group(3))
            rgb = [round(c * 0.62 ** n) if m.group(2) == '濃' else min(248, round(c * 1.32 ** n + 8 * n)) for c in base['色RGB']]
            return {**base, '品番': str(code), '色RGB': rgb, 'シリーズ': f"{base['シリーズ']}（{n}段{'濃い' if m.group(2) == '濃' else '淡い'}色）"}
        for f in self.items + self.generic:
            if norm(f['品番']) == norm(code) and (maker is None or norm(f['メーカー']) == norm(maker)):
                return f

    def get(self, code, maker=None):
        f = self.find(code, maker)
        if not f:
            raise Unregistered(need_sample(maker, code))
        if f['画像'] and not (ROOT / f['画像']).exists():
            raise Unregistered(f'{code} のサンプル画像がありません。写真を送るか、lib/register_catalog.py を実行してください。')
        return f

    def add(self, item, image_bgr):
        miss = [k for k in FIELDS if item.get(k) in (None, '')]
        if miss:
            raise SystemExit('登録に足りない項目：' + '、'.join(miss))
        if item['柄'] not in PATTERNS or item['光沢'] not in GLOSS:
            raise SystemExit(f'柄は {PATTERNS}、光沢は {GLOSS} から選んでください。')
        (ROOT / 'images').mkdir(parents=True, exist_ok=True)
        rel = f"images/{norm(item['メーカー'])}_{norm(item['品番'])}.png"
        cv2.imwrite(str(ROOT / rel), image_bgr)
        item = {'粗さ': {'マット': 0.85, '半ツヤ': 0.45, 'ツヤ': 0.15}[item['光沢']], '目地': '不明', '貼り方向': '不明', '出典': '不明', '確認状態': '現物未確認', **item, '画像': rel}
        self.items = [f for f in self.items if not (norm(f['品番']) == norm(item['品番']) and norm(f['メーカー']) == norm(item['メーカー']))]
        self.items.append(item)

    def save(self):
        ROOT.mkdir(exist_ok=True)
        self.items.sort(key=lambda f: (f['メーカー'], f['品番']))
        (ROOT / 'library.json').write_text(json.dumps(self.items, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
