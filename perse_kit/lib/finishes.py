"""仕上げ材ライブラリ（finishes/library.json ＋ finishes/images/）."""
import json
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


class Library:
    def __init__(self):
        p = ROOT / 'library.json'
        self.items = json.loads(p.read_text(encoding='utf-8')) if p.exists() else []

    def find(self, code, maker=None):
        for f in self.items:
            if norm(f['品番']) == norm(code) and (maker is None or norm(f['メーカー']) == norm(maker)):
                return f

    def get(self, code, maker=None):
        f = self.find(code, maker)
        if not f:
            raise Unregistered(f'未登録です：{maker or ""} {code}\n'
                               '色や柄を推測では作りません。カタログのそのページの写真か、サンプルの画像を送ってください。')
        if not (ROOT / f['画像']).exists():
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
        item = {**item, '画像': rel}
        self.items = [f for f in self.items if not (norm(f['品番']) == norm(item['品番']) and norm(f['メーカー']) == norm(item['メーカー']))]
        self.items.append(item)

    def save(self):
        ROOT.mkdir(exist_ok=True)
        self.items.sort(key=lambda f: (f['メーカー'], f['品番']))
        (ROOT / 'library.json').write_text(json.dumps(self.items, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
