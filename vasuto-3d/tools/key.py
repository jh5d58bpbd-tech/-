"""題字の絵を軽くして入れる： python3 tools/key.py 絵のファイル（長辺1600px以下、300KB目安。形も色も変えない）"""
import sys
from pathlib import Path
import cv2
m = cv2.imread(sys.argv[1]); assert m is not None, '絵を開けません'
k = min(1, 1600 / max(m.shape[:2])); m = cv2.resize(m, None, fx=k, fy=k, interpolation=cv2.INTER_AREA) if k < 1 else m
for q in range(90, 44, -5):
    ok, b = cv2.imencode('.webp', m, [cv2.IMWRITE_WEBP_QUALITY, q])
    if len(b) <= 300_000: break
(Path(__file__).resolve().parent.parent / 'src/key/title.webp').write_bytes(b.tobytes()); print(m.shape[1], m.shape[0], '画質', q, len(b) // 1000, 'KB')
p = Path(__file__).resolve().parent.parent / 'index.html'; p.write_text(p.read_text().replace('data-art="0"', 'data-art="1"'))
