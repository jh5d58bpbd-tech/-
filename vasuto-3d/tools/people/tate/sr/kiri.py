# 高精細の台紙から、髪だけの切り抜き(K)と、髪の下までつないだ顔を作る: python kiri.py 番号
import cv2,numpy as np,sys
k=sys.argv[1]; U=lambda x:int(x*4); YY=lambda y:int((y+40)*4)
C={'2':dict(yh=259,eyes=[(481,101,12,7),(523,101,12,7)],mouth=(502,143,13,5)),
 '4':dict(yh=259,eyes=[(463,143,14,7),(513,142,14,7)],mouth=(489,184,18,9)),
 '1':dict(yh=259,eyes=[(480,137,12,7),(530,136,13,7)],mouth=(505,176,12,5)),
 '8':dict(eye=129,cx=501,chin=203,eyes=[(466,128,17,14.5),(536,128,17,14.5)],brow=[(474,95,500,103),(518,95,545,104)],yh=240,skinx=(436,566),mouth=(501,176,18,7)),
 '7':dict(yh=240,eyes=[(482,115,17,13),(540,115,17,13)],mouth=(512,157,14,6)),
 '6':dict(yh=150,eyes=[(476,102,11,7),(520,102,13,7)],mouth=(498,141,13,6)),
 '3':dict(yh=245,eyes=[(477.7,126,13,8),(527,122,13,8)],mouth=(507,165,14,6))}[k]
def load(v):
    a=cv2.imread(f'H{k}_{v}.png'); o=cv2.imread(f'../t4/c{k}_{v}.png',-1); al=cv2.erode((o[...,3]>200).astype(np.uint8),np.ones((3,3))); o=cv2.copyMakeBorder(o[...,:3],40,0,0,0,cv2.BORDER_REPLICATE); al=cv2.copyMakeBorder(al,40,0,0,0,cv2.BORDER_CONSTANT)
    if k=='3' and v=='f': # コノハの頭の正面だけは、新しい設定画の色に合わせる
        q=1.82; t_=cv2.imread('../in_7fd09/05.jpg'); o=cv2.warpAffine(t_,np.float32([[q,0,508-381*q],[0,q,123.5-328.6*q+40]]),(1000,1240),flags=cv2.INTER_CUBIC,borderValue=(253,253,253)); al=cv2.erode((o.min(2)<235).astype(np.uint8),np.ones((3,3))); al[275:]=0
    # 高精細にした時にずれた色を、元の絵の大きな色合いにもどす
    s=cv2.resize(a,(1000,1240),interpolation=cv2.INTER_AREA).astype(np.float32); w=al.astype(np.float32); B=lambda x:cv2.GaussianBlur(x,(0,0),5); d=B((o.astype(np.float32)-s)*w[...,None])/(B(w)[...,None]+.05); d=cv2.resize(d,(4000,4960),interpolation=cv2.INTER_LINEAR); return (a+d).clip(0,255).astype(np.uint8),al
def hair(a,v): # 髪の色で、紙でも肌でもない所
    I=a[:YY(C['yh'])].astype(int); mx=I.max(2); b,g,r=I[...,0],I[...,1],I[...,2]; m=(mx<205)&(b>=r-6)&~((g>b+6)&(mx>90)); lum=I.mean(2); m|=(b>r+14)&(mx<228); 
    if k=='7': m=((b>r+5)&(mx<214))|(mx<92)|((b>=r-8)&(mx<140))
    if k=='6': m=((mx<165)&(b>=r-2))|(mx<78)
    if k=='3': m=((mx<125)&(b>=r-4))|((g>r+14)&(b>r+4)&(mx<165))|(mx<52)
    if k=='4': m=(mx<84)|((mx<128)&(r-b<24))
    if k=='1': m=((mx<150)&(b>=r-2))|((b>r+16)&(mx<215))|(mx<46)
    return m
if __name__=='__main__':
    for v in (sys.argv[2] if len(sys.argv)>2 else 'fsb'):
        a,al=load(v); cv2.imwrite(f'I{k}_{v}.png',a); m=hair(a,v); np.save(f'm{k}_{v}.npy',m); print(v,m.mean())
        if v=='f':
            f=a.copy(); q=np.zeros((YY(260),4000),np.uint8); q[:len(m)]=m; keep=np.zeros_like(q)
            for x,y,rx,ry in C['eyes']: cv2.ellipse(keep,(U(x),YY(y)),(U(rx),U(ry)),0,0,360,1,-1)
            x,y,rx,ry=C['mouth']; cv2.ellipse(keep,(U(x),YY(y)),(U(rx),U(ry)),0,0,360,1,-1); np.save('keep.npy',keep)
            cv2.imwrite('../ev/h2.jpg',np.hstack([a[0:1160,1400:2660],np.where(m[0:min(1120,len(m)),1400:2660,None],a[0:min(1120,len(m)),1400:2660],(120,220,120)).astype(np.uint8)] if 0 else [np.where(m[0:min(1120,len(m)),1400:2660,None],a[0:min(1120,len(m)),1400:2660],(120,220,120)).astype(np.uint8)]))
        else: cv2.imwrite(f'../ev/h2{v}.jpg',np.where(m[0:min(1120,len(m)),1500:2760,None],a[0:min(1120,len(m)),1500:2760],(120,220,120)).astype(np.uint8))
