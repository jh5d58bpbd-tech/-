# 高精細の台紙から、髪だけの切り抜き(K)と、髪の下までつないだ顔を作る: python kiri.py 番号
import cv2,numpy as np,sys
k=sys.argv[1]; U=lambda x:int(x*4); YY=lambda y:int((y+40)*4)
C={'8':dict(eye=129,cx=501,chin=203,eyes=[(466,128,17,14.5),(536,128,17,14.5)],brow=[(474,95,500,103),(518,95,545,104)],yh=240,skinx=(436,566),mouth=(501,176,18,7))}[k]
def load(v):
    a=cv2.imread(f'H{k}_{v}.png'); o=cv2.imread(f'../t4/c{k}_{v}.png',-1); al=cv2.erode((o[...,3]>200).astype(np.uint8),np.ones((3,3))); o=cv2.copyMakeBorder(o[...,:3],40,0,0,0,cv2.BORDER_REPLICATE); al=cv2.copyMakeBorder(al,40,0,0,0,cv2.BORDER_CONSTANT)
    # 高精細にした時にずれた色を、元の絵の大きな色合いにもどす
    s=cv2.resize(a,(1000,1240),interpolation=cv2.INTER_AREA).astype(np.float32); w=al.astype(np.float32); B=lambda x:cv2.GaussianBlur(x,(0,0),5); d=B((o.astype(np.float32)-s)*w[...,None])/(B(w)[...,None]+.05); d=cv2.resize(d,(4000,4960),interpolation=cv2.INTER_LINEAR); return (a+d).clip(0,255).astype(np.uint8),al
def hair(a,v): # 髪の色で、紙でも肌でもない所
    I=a[:YY(C['yh'])].astype(int); mx=I.max(2); b,g,r=I[...,0],I[...,1],I[...,2]; m=(mx<205)&(b>=r-6)&~((g>b+6)&(mx>90)); lum=I.mean(2); m|=(b>r+14)&(mx<228); return m
if __name__=='__main__':
    for v in 'fsb':
        a,al=load(v); cv2.imwrite(f'I{k}_{v}.png',a); m=hair(a,v); np.save(f'm{k}_{v}.npy',m); print(v,m.mean())
        if v=='f':
            f=a.copy(); q=np.zeros((YY(260),4000),np.uint8); q[:len(m)]=m; keep=np.zeros_like(q)
            for x,y,rx,ry in C['eyes']: cv2.ellipse(keep,(U(x),YY(y)),(U(rx),U(ry)),0,0,360,1,-1)
            x,y,rx,ry=C['mouth']; cv2.ellipse(keep,(U(x),YY(y)),(U(rx),U(ry)),0,0,360,1,-1); np.save('keep.npy',keep)
            cv2.imwrite('../ev/h2.jpg',np.hstack([a[0:1160,1400:2660],np.where(m[0:1120,1400:2660,None],a[0:1120,1400:2660],(120,220,120)).astype(np.uint8)] if 0 else [np.where(m[0:1120,1400:2660,None],a[0:1120,1400:2660],(120,220,120)).astype(np.uint8)]))
        else: cv2.imwrite(f'../ev/h2{v}.jpg',np.where(m[0:1120,1500:2760,None],a[0:1120,1500:2760],(120,220,120)).astype(np.uint8))
