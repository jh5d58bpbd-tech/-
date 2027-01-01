# 立ち絵のふちと髪の間に残った白い地を透明に戻す。線と色は変えない: python fuchi.py 元フォルダ 出力フォルダ
import cv2,numpy as np,sys
from PIL import Image
I,O=sys.argv[1:3]
# 髪のまわり（ここは中にある白い地も抜く） [x0,y0,x1,y1]。nuku は白い地の中の一点
K=dict(rino=[(80,0,210,290),(290,0,410,290),(80,0,410,60)],ena=[(0,290,75,770),(100,0,195,250),(100,0,400,40)],ren=[(150,0,420,175)],mori=[(300,0,720,300),(0,760,160,860)])
# 守る所：顔、白い花と札、白い服、髪の金具やつや
# 白い地に少し色がついている所
U=dict(mori=[(360,225,425,352),(590,200,660,300)])
# 水色の地（レンの髪の外）
B=dict(ren=[(322,60,350,165),(140,0,175,52)])
# 元の切り抜きで欠けた所をうめる（エナの札と肩）
T=dict(ena=[(368,150,392,225,15),(385,262,436,396,17)])
M=dict(rino=[(165,90,312,265)],ena=[(195,90,330,250),(360,62,470,150),(388,150,425,262)],ren=[(165,90,345,222)],mori=[(385,150,500,250)])
SH=dict(rino=6,ena=5,ren=6,mori=6)
for i in K:
    a=cv2.imread(f'{I}/{i}.webp',-1); h,w=a.shape[:2]; c=a[...,:3].astype(np.float32); al=a[...,3].astype(np.float32)/255; mn=c.min(2); sa=c.max(2)-mn; box=np.zeros((h,w),bool); ma=np.zeros((h,w),bool)
    for x0,y0,x1,y1 in K[i]: box[y0:y1,x0:x1]=1
    for x0,y0,x1,y1 in M[i]: ma[y0:y1,x0:x1]=1
    for x0,y0,x1,y1,k in T.get(i,[]):
        m=(al[y0:y1,x0:x1]>.5).astype(np.uint8); f=(cv2.morphologyEx(m,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(k,k)))>0)&(m==0); q=cv2.inpaint(c[y0:y1,x0:x1].astype(np.uint8),(m==0).astype(np.uint8),3,cv2.INPAINT_TELEA); b=c[y0:y1,x0:x1]; lt=np.median(b[(m>0)&(b.min(2)>195)],0); q=np.where(q.min(2,keepdims=True)<205,lt,q); b[f]=q[f]; al[y0:y1,x0:x1][f]=1
    mn=c.min(2); sa=c.max(2)-mn
    out=al<.05
    # 1) 外とつながった白、2) 髪の中に閉じこめられた、広い白
    wh=(mn>205)&(sa<26)&(al>.05)&box&~ma; ub=np.zeros((h,w),bool)
    for x0,y0,x1,y1 in U.get(i,[]): ub[y0:y1,x0:x1]=1
    for x0,y0,x1,y1 in B.get(i,[]): t=np.zeros((h,w),bool); t[y0:y1,x0:x1]=1; wh|=t&(c[...,0]>135)&(c[...,0]-c[...,2]>18)&(al>.05)
    wh|=ub&(mn>160)&(sa<48)&(al>.05)&~ma; n,l,s,_=cv2.connectedComponentsWithStats((wh|out).astype(np.uint8),connectivity=4); big=np.zeros(n,bool); big[1:]=s[1:,4]>=(14 if i!='mori' else 20); bg=big[l]&(wh|out); bg|=out
    d=cv2.distanceTransform((~bg).astype(np.uint8),cv2.DIST_L2,5); band=(d<=SH[i])&~bg
    # 内がわの色（まわりで一番こい所）を手がかりに、白のまざった割合を出して抜く
    core=(~bg)&((mn<150)|(d>SH[i]+1)); _,lb=cv2.distanceTransformWithLabels((~core).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); yy,xx=np.nonzero(core); idx=np.zeros((lb.max()+1,3),np.float32); idx[lb[yy,xx]]=c[yy,xx]; F=idx[lb]; fm=F.min(2)
    use=band&(box|(d<=2.2))&~ma&(fm<185)&(sa<70); A=np.ones((h,w),np.float32); A[use]=np.clip((255-mn[use])/(255-fm[use]),0,1); A=np.where(A>.93,1,A); C=c.copy(); k=use&(A<1); aa=np.maximum(A,.12)[...,None]; C2=(c-(1-aa)*255)/aa; C[k]=np.clip(C2,0,255)[k]; C=np.where(k[...,None],np.minimum(C,F*.35+C*.65+12),C)
    al2=np.where(bg&~out,0,al*A); al2[(al2<.06)]=0; C[al2==0]=F[al2==0]
    # ちぎれた小さなかけらを消す
    n,l,s,_=cv2.connectedComponentsWithStats((al2>.1).astype(np.uint8),connectivity=8); sm=np.zeros(n,bool); sm[1:]=s[1:,4]<12; al2[sm[l]&box]=0
    o=np.dstack([C.clip(0,255),al2*255]).round().astype(np.uint8); Image.fromarray(cv2.cvtColor(o,cv2.COLOR_BGRA2RGBA)).save(f'{O}/{i}.webp',quality=92,method=6); print(i,'抜いた割合',round(float((al-al2).sum()/al.sum())*100,2))
