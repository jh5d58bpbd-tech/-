import sys,cv2,numpy as np; sys.path.insert(0,'.'); from paint import *; from PIL import Image
src=open('look.py').read(); exec(src[src.index('def split'):src.index('b,l=split')])
n=sys.argv[1]; c=exr(f'r/{n}_f.exr'); a=np.clip(c['Combined'][...,3],0,1); b,l=split(c); EX={'eki':1.15,'syo':1.1,'oku':1.25,'d1':1.3,'d2':1.25,'d3':1.1}[n]
N=np.stack([c['Denoising Normal.'+k] for k in 'XYZ'],2); Z=np.log(np.clip(c['Denoising Depth.Z'],.1,400)); e=np.zeros(Z.shape,np.float32)
for dx,dy in((1,0),(0,1)): e=np.maximum(e,np.abs(Z-np.roll(Z,(dy,dx),(0,1)))*9); e=np.maximum(e,(1-np.clip((N*np.roll(N,(dy,dx),(0,1))).sum(2),0,1))*.8)
G=np.clip(1-(np.arange(Z.shape[0])[:,None]-1050)/60,0,1); LINE=cv2.GaussianBlur((np.clip(e-.12,0,.7)*G).astype(np.float32),(0,0),.9)
def fin(x,r):
    x=x+cv2.GaussianBlur(np.minimum(x,6),(0,0),10)*.10; s=grade(srgb(tone(x*EX)),1.06,(.05,.035,.09)).astype(np.float32); k=kuwahara(s,r*1.25); d=s-cv2.GaussianBlur(s,(0,0),2.0); k=k+d*.22; k=k+(k-cv2.GaussianBlur(k,(0,0),1.3))*.55
    k=k*(1-np.clip(LINE*1.1,0,.62)[...,None]*np.array([.9,.95,.72]))
    # 筆の跡
    # 地面の強い光は、白くつぶさず月の色で残す
    g=np.clip((np.arange(k.shape[0])[:,None]-1060)/90,0,1).astype(np.float32)*np.clip((k.min(2)-.45)/.4,0,1); k=k*(1-g[...,None]*np.array([.12,.24,.40],np.float32))
    q=np.random.default_rng(4).random(k.shape[:2]).astype(np.float32); q=cv2.GaussianBlur(q,(0,0),1.1); q=cv2.blur(q,(9,2)); q=(q-q.mean())/q.std(); return np.clip(k*(1+.018*q[...,None]),0,1)
h=cv2.GaussianBlur(a,(0,0),.7)
if __name__=='__main__':
    L=fin(b+l,3.6); D=fin(b*.95+l*.045,3.6); f=lambda x,a:Image.fromarray((np.dstack([x,a]).clip(0,1)*255+.5).astype(np.uint8))
    f(L,h).save(f'art/{n}.webp',quality=88,method=5,alpha_quality=90); d=cv2.resize(D.astype(np.float32),None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA); Image.fromarray((d.clip(0,1)*255).astype(np.uint8)).save(f'art/{n}_n.webp',quality=82,method=5)
    s=np.array([.35,.28,.5]); v=(L*h[...,None]+s*(1-h[...,None])); Image.fromarray((v*255).astype(np.uint8)).save(f'{n}_v.jpg',quality=92)
