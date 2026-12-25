"""お客様名・店名・会社名・住所の禁止語を、成果物の文字とファイル名から探す。匿名化もする。

禁止語の一覧は、案件フォルダの 禁止語.txt と perse_kit/禁止語.txt（1行1語。# で始まる行は無視）。どちらも公開しない。
画像に描かれた文字は読めないので、画像へ文字を描く元（表の文字列）も一緒に検査する。
"""
import re
import subprocess
import unicodedata
import zipfile
from pathlib import Path

KIT = Path(__file__).resolve().parent.parent
TEXT = ('.html', '.md', '.json', '.txt', '.csv', '.js', '.svg')
IMAGE = ('.jpg', '.jpeg', '.png', '.webp')


def norm(s):
    return re.sub(r'[\s　・\-－]', '', unicodedata.normalize('NFKC', str(s))).lower()


def words(case_dir=None):
    out = []
    for f in [KIT / '禁止語.txt'] + ([Path(case_dir) / '禁止語.txt'] if case_dir else []):
        if f.exists():
            out += [w.strip() for w in f.read_text(encoding='utf-8').splitlines() if w.strip() and not w.startswith('#')]
    return list(dict.fromkeys(out))


def mask(text, ws):
    """禁止語を〇〇に置き換える（公開用）。空白や全角半角の違いがあっても置き換える。"""
    for w in ws:
        key = norm(w)
        if key:
            pat = r'[\s　・\-－]*'.join(re.escape(ch) for ch in unicodedata.normalize('NFKC', w) if norm(ch))
            text = re.sub(pat, '〇〇', unicodedata.normalize('NFKC', text) if norm(w) in norm(text) else text, flags=re.I)
    return text


def read(path):
    """ファイルの中の「文字」を取り出す。"""
    s = path.suffix.lower()
    if s in TEXT:
        t = path.read_text(encoding='utf-8', errors='ignore')
        t = re.sub(r'data:[^"\')]+', '', t)
        t = re.sub(r'<script>!function.*?</script>|const EMBED=\{.*?\};', '', t, flags=re.S)
        return t
    if s in ('.xlsx', '.docx', '.zip'):
        with zipfile.ZipFile(path) as z:
            return ' '.join(z.read(n).decode('utf-8', 'ignore') for n in z.namelist() if n.endswith(('.xml',) + TEXT))
    if s == '.pdf':
        r = subprocess.run(['pdftotext', str(path), '-'], capture_output=True, text=True)
        meta = subprocess.run(['pdfinfo', str(path)], capture_output=True, text=True)
        return r.stdout + meta.stdout
    if s in IMAGE:
        from PIL import Image
        with Image.open(path) as im:
            return ' '.join(str(v) for v in list(im.info.values()) + list(im.getexif().values()) if not isinstance(v, bytes) or len(v) < 2000)
    return ''


def scan(paths, ws, extra_text=()):
    """-> (検査した件数, [見つかった場所])。見つかった語そのものは書き出さない（番号で示す）。"""
    keys = [(i, norm(w)) for i, w in enumerate(ws, 1) if norm(w)]
    hits, n = [], 0
    items = [(str(p.name), p.name + ' ' + read(p)) for p in paths if p.is_file()] + [(name, t) for name, t in extra_text]
    for name, body in items:
        n += 1
        b = norm(body)
        hits += [f'{mask(name, ws)}：禁止語の{i}番' for i, k in keys if k in b]
    return n, hits
