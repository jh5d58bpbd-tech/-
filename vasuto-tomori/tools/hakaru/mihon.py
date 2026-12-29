# 見本を集めて、同じ台紙（高さ1200、まん中500）へ
import cv2,numpy as np,glob,sys
from functools import reduce
import os; S=os.environ['OKIBA']+'/'
def put(m):
    a=m[...,3]>120; ys=np.where(a.sum(1)>2)[0]; m=m[ys.min():ys.max()+1]; q=1200/m.shape[0]; r=cv2.resize(m,None,fx=q,fy=q,interpolation=cv2.INTER_AREA if q<1 else cv2.INTER_CUBIC); a=r[...,3]>120
    xs=np.where(a[:260].any(0))[0]; c=int((xs.min()+xs.max())/2); o=np.zeros((1200,1000,4),np.uint8)
    for x in range(1000):
        s=x-500+c
        if 0<=s<r.shape[1]: o[:r.shape[0],x]=r[:1200,s]
    return o
if __name__=='__main__':
    row=[]
    for n in range(9):
        for v in range(4):
            m=put(cv2.imread(S+f'hull/{n:02d}_{v}.png',-1)); cv2.imwrite(S+f'hakaru/ref/h{n}_{v}.png',m)
            g=(m[...,:3]*(m[...,3:]/255.)+90*(1-m[...,3:]/255.)).astype(np.uint8); row.append(cv2.resize(g[:,150:850],(175,300)))
    for n in range(1,9):
        for v in 'fsb':
            m=cv2.imread(S+f't4/c{n}_{v}.png',-1); g=(m[...,:3]*(m[...,3:]/255.)+90*(1-m[...,3:]/255.)).astype(np.uint8); row.append(cv2.resize(g[:,150:850],(175,300)))
        row.append(row[0]*0)
    cv2.imwrite(S+'ev/mihon.jpg',np.vstack([np.hstack(row[k:k+12]) for k in range(0,len(row)-len(row)%12,12)]))
