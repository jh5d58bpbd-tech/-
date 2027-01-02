# 手計算（アプリの計算は使わない）。1件ごとに1円未満切り捨て、消費税は合計の10%を切り捨て
from fractions import Fraction as Fr
from math import floor
import json
U={'K':23500,'M':24750};OT=3125
SITE={'AM':'K','CB':'K','TK':'M'}
# 日, 現場, 人工, 残業時間, その日だけの単価
ME=[(5,'AM','1','0',0),(6,'AM','1','0',0),(7,'AM','1','1.5',0),(8,'AM','.5','0',0),(8,'TK','.5','0',0),(9,'TK','1','0',0),(12,'TK','1','0',0),(13,'TK','1','0',0),(14,'TK','1','0',0),(15,'AM','1','0',0),(16,'CB','1','0',0),(18,'CB','1','0',0),(19,'CB','1','2',0),(20,'TK','1','0',0),(21,'TK','1','0',0),(22,'CB','1','0',0),(25,'CB','1','0',0),(26,'CB','1','0',0),(27,'CB','1.5','0',28000),(28,'AM','1','0',0),(29,'AM','1','0',0)]
W={'佐藤':(18500,2750),'鈴木':(17250,2125)}
SUB=[(12,'TK','佐藤','1','0'),(13,'TK','佐藤','1','0'),(13,'TK','鈴木','1','0'),(14,'TK','佐藤','1','0'),(14,'TK','鈴木','.5','0'),(15,'AM','佐藤','1','0'),(20,'TK','鈴木','1','0'),(22,'CB','佐藤','1','1'),(25,'CB','佐藤','1','0'),(25,'CB','鈴木','1','.5'),(26,'CB','佐藤','1','0'),(29,'AM','鈴木','.5','0')]
EX=[(6,'AM',3278),(9,None,6543),(13,'TK',1200),(19,'CB',2870),(25,None,12980)]
f=lambda a,b:floor(Fr(a)*b)
me=[(d,s,f(n,u or U[SITE[s]])+f(o,OT)) for d,s,n,o,u in ME]
sub=[(d,s,w,f(n,W[w][0])+f(o,W[w][1])) for d,s,w,n,o in SUB]
tax=lambda x:x*10//100
R={'出勤日数':len({m[0] for m in ME}),'人工':str(sum(Fr(m[2]) for m in ME))}
K=sum(a for d,s,a in me if SITE[s]=='K');M1=sum(a for d,s,a in me if s=='TK' and d<=20);M2=sum(a for d,s,a in me if s=='TK' and d>20)
for k,v in (('架空建設1月',K),('見本工務店1/20締め',M1),('見本工務店2/20締めの途中',M2)):R[k]={'税抜':v,'消費税':tax(v),'税込':v+tax(v)}
for w in W:
    v=sum(a for d,s,x,a in sub if x==w);R[w]={'税抜':v,'消費税':tax(v),'払う額':v+tax(v)}
R['外注合計税抜']=sum(a for *_,a in sub);R['経費']=sum(e[2] for e in EX);R['売上税抜']=K+M1+M2
R['残り（売上税抜−外注税抜−経費）']=R['売上税抜']-R['外注合計税抜']-R['経費']
for s in SITE:
    a=sum(x for d,t,x in me if t==s);b=sum(x for d,t,w,x in sub if t==s);c=sum(x for d,t,x in EX if t==s);R['現場'+s]={'売上':a,'外注':b,'経費':c,'残り':a-b-c}
json.dump({'ME':ME,'SUB':SUB,'EX':EX,'SITE':SITE,'U':U,'W':W},open(__import__('os').environ.get('MONTH_DIR','/tmp')+'/hand_rows.json','w'),ensure_ascii=False)
json.dump(R,open(__import__('os').environ.get('MONTH_DIR','/tmp')+'/hand.json','w'),ensure_ascii=False,indent=1);print(json.dumps(R,ensure_ascii=False,indent=1))
