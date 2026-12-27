# 四方向を同じものさしの台紙へ。高さ2400=1.72m、まん中 x=1000
from ko import *; import sys
ER={'08':{1:[(0,95,758,999),(0,86,765,772)],3:[(140,999,772,999),(152,999,755,999)] and [(139,999,770,999)]},
'04':{0:[(125,222,900,999)],1:[(0,27,900,999),(192,999,900,999),(0,999,979,1025)],2:[(0,45,900,999),(123,232,900,1025),(312,999,900,999)],3:[(160,999,895,999),(0,999,979,1025)]},
'03':{3:[(204,999,782,999),(0,999,813,999)]},
'02':{0:[(265,999,888,999)],1:[(168,999,885,999),(0,999,917,999)]},
'05':{0:[(0,84,945,999)],1:[(0,77,940,999)],2:[(0,60,940,999),(332,999,945,999)],3:[(0,34,950,999),(216,999,940,999)]},
'06':{0:[(172,224,880,999),(292,999,870,999)],2:[(0,94,870,999),(163,214,870,999),(280,999,870,999),(0,999,939,999)]}}
def alpha(k,v):
    a=cv2.imread(f'{D}a{k}_{v}.png',0)
    for x0,x1,y0,y1 in ER.get(k,{}).get(v,[]): a[y0:y1,x0:x1]=0
    n,l,st,_=cv2.connectedComponentsWithStats((cv2.dilate(a,np.ones((3,3)))>100).astype(np.uint8)); i=st[1:,4].argmax()+1; a[l!=i]=0
    f=(a<100).astype(np.uint8); n,l,st,_=cv2.connectedComponentsWithStats(f)   # 小さな穴をふさぐ
    for j in range(1,n):
        if st[j,4]<25: a[l==j]=255
    return a
if __name__=='__main__':
    for k in sys.argv[1:]:
        A=[alpha(k,v) for v in range(4)]; r=[np.where((a>120).sum(1)>1)[0] for a in A]; top,bot=r[0].min(),r[0].max()+1; q=2400/(bot-top); print(k,'top/bot',[(int(t.min()),int(t.max())+1) for t in r],'q',round(q,3))
        for v in range(4):
            u=cv2.imread(f'{D}u{k}_{v}.png'); a=A[v]; c=np.where((a>120).any(0))[0]; x=(c[0]+c[-1]+1)/2; m=np.float32([[q/4,0,1000-x*q],[0,q/4,-top*q]]); s=q/4
            if s<1: u=cv2.GaussianBlur(u,(0,0),.42/s)
            o=cv2.warpAffine(u,m,(2000,2400),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); al=cv2.warpAffine(a,np.float32([[q,0,1000-x*q],[0,q,-top*q]]),(2000,2400),flags=cv2.INTER_CUBIC); al=cv2.GaussianBlur(al.astype(np.float32),(0,0),2.2); al=np.clip((al-105)/50,0,1)*255
            vo={1:3,3:1}.get(v,v) if k in('01','02','03') else v   # 1=画面の右を向く絵、3=左を向く絵
            cv2.imwrite(f'{D}K{k}_{vo}.png',np.dstack([o,al.astype(np.uint8)]))
