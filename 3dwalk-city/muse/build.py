# 相談メモ.md から「MUSEへ投げる」ページ（muse/page/index.html）を作る
import json,os
H=os.path.dirname(os.path.abspath(__file__)); memo=open(os.path.join(H,'相談メモ.md')).read().strip()
t=open(os.path.join(H,'page.template.html')).read().replace('__MEMO__',json.dumps(memo,ensure_ascii=False).replace('</','<\\/'))
os.makedirs(os.path.join(H,'page'),exist_ok=True); open(os.path.join(H,'page','index.html'),'w').write(t)
