# v33 の通しの手計算（アプリの計算は使わない）。分数のまま計算し、1件ごとに1円未満切り捨て、消費税は合計の10%を切り捨て
# 前の1か月（hand.py）に、①忘れた3日 ②鈴木さんの残業は「8時間で1人工」 ③入金不足2件 を足したもの
from fractions import Fraction as Fr
from math import floor
import json,os
U={'K':23500,'M':24750};OT=3125
SITE={'AM':'K','CB':'K','TK':'M'}
# 日, 現場, 人工, 残業時間, その日だけの単価, どの請求書に入るか（空＝ふつうの締め）
ME=[(5,'AM','1','0',0,''),(6,'AM','1','0',0,''),(7,'AM','1','1.5',0,''),(8,'AM','.5','0',0,''),(8,'TK','.5','0',0,''),(9,'TK','1','0',0,''),
 (11,'TK','.5','0',0,'M2'), # 忘れた日：見本工務店を請求したあとに思い出す → 次の締めへ
 (12,'TK','1','0',0,''),(13,'TK','1','0',0,''),(14,'TK','1','0',0,''),(15,'AM','1','0',0,''),(16,'CB','1','0',0,''),(18,'CB','1','0',0,''),(19,'CB','1','2',0,''),(20,'TK','1','0',0,''),(21,'TK','1','0',0,''),(22,'CB','1','0',0,''),
 (23,'CB','1','0',0,''),   # 忘れた日：架空建設を請求したあと（入金前）→ 請求済みを取り消して直す
 (25,'CB','1','0',0,''),(26,'CB','1','0',0,''),(27,'CB','1.5','0',28000,''),(28,'AM','1','0',0,''),(29,'AM','1','0',0,''),
 (30,'AM','.5','0',0,'K2')] # 忘れた日：架空建設が入金になったあと → 次の締めだけ
W={'佐藤':18500,'鈴木':17250}
SUB=[(12,'TK','佐藤','1','0'),(13,'TK','佐藤','1','0'),(13,'TK','鈴木','1','0'),(14,'TK','佐藤','1','0'),(14,'TK','鈴木','.5','0'),(15,'AM','佐藤','1','0'),(20,'TK','鈴木','1','0'),(22,'CB','佐藤','1','1'),(25,'CB','佐藤','1','0'),(25,'CB','鈴木','1','.5'),(26,'CB','佐藤','1','0'),(29,'AM','鈴木','.5','0')]
EX=[(6,'AM',3278),(9,None,6543),(13,'TK',1200),(19,'CB',2870),(25,None,12980)]
FEE,KAI=660,3813   # 見本工務店：振込手数料／架空建設：協力会費
f=lambda a,b:floor(Fr(a)*Fr(b))
wot=lambda w,h:f(h,2750) if w=='佐藤' else floor(Fr(h)*Fr(W[w])/8)
me=[(d,s,f(n,u or U[SITE[s]])+f(o,OT),b) for d,s,n,o,u,b in ME]
sub=[(d,s,w,f(n,W[w])+wot(w,o)) for d,s,w,n,o in SUB]
inv=lambda d,s,b:b or (SITE[s]=='K' and 'K' or (d<=20 and 'M1' or 'M2'))
tax=lambda x:x*10//100
P=lambda v:{'税抜':v,'消費税':tax(v),'税込':v+tax(v)}
R={k:P(sum(a for d,s,a,b in me if inv(d,s,b)==k)) for k in ('K','M1','M2','K2')}
R['K_はじめ']=P(sum(a for d,s,a,b in me if inv(d,s,b)=='K' and d!=23))
for w in W:R[w]=P(sum(a for d,s,x,a in sub if x==w))
# 1/29 の夜の「今の締めの分」：まだ請求していない架空建設（1/23・1/30 はまだ忘れている）と、見本工務店の次の締め
nx=[x for x in ME if inv(x[0],x[1],x[5]) in('K','M2') and x[0]!=23]
R['今の締めの分']=[R['K_はじめ']['税込']+R['M2']['税込'],len({x[0] for x in nx})]
R['売上']=sum(a for _,_,a,_ in me);R['外注']=sum(a for *_,a in sub);R['経費']=sum(e[2] for e in EX);R['残り']=R['売上']-R['外注']-R['経費']
R['日数']=len({m[0] for m in ME});R['人工']=float(sum(Fr(m[2]) for m in ME))
R['入金']={'見本':R['M1']['税込']-FEE,'架空':R['K']['税込']-KAI,'手数料':FEE,'会費':KAI}
R['入金ベースの売上']=R['K']['税抜']+R['M1']['税抜']
for s in SITE:
    a=sum(x for d,t,x,_ in me if t==s);b=sum(x for d,t,w,x in sub if t==s);c=sum(x for d,t,x in EX if t==s);R['現場'+s]=[a,b,c,a-b-c]
json.dump(R,open(os.environ.get('MONTH_DIR','/tmp')+'/hand33.json','w'),ensure_ascii=False,indent=1);print(json.dumps(R,ensure_ascii=False))
