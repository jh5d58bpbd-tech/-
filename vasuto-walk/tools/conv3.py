# 3Dの絵を、2D版と同じ筆致に仕上げる
import sys,json,cv2,numpy as np; sys.path.insert(0,'.'); from paint import *; from PIL import Image
src=open('look.py').read(); exec(src[src.index('def split'):src.index('b,l=split')])
F,UP=1150.,800; V=json.load(open('views.json')); OUT='/home/user/-/vasuto-walk/src/art/'
def go(i):
    c=exr(f'r/f{i}.exr'); zc=exr(f'r/z{i}.exr'); z=zc[[q for q in zc if q.endswith('Depth.Z')][0]]; a=np.clip(c['Combined'][...,3],0,1); hard=((z<900)&(z>.02)).astype(np.float32)
    b,l=split(c); un=1/np.clip(a,.15,1)[...,None]; b,l=b*un,l*un
    # 絵のない所へ、ふちの色をのばす
    def ext(x):
        m=((a>.6)&(hard>0)).astype(np.float32); f=x*m[...,None]; o=x.copy(); d=m>0
        for s in(1.5,4,10): p=cv2.GaussianBlur(f,(0,0),s); w=cv2.GaussianBlur(m,(0,0),s); t=(~d)&(w>.01); o[t]=(p/np.maximum(w,1e-4)[...,None])[t]; d|=t
        o[~d]=.03; return o.astype(np.float32)
    b,l=ext(b),ext(l); Z=np.log(np.clip(np.where(hard>0,z,400),.1,400)).astype(np.float32); N=np.stack([c['Denoising Normal.'+k] for k in 'XYZ'],2); e=np.zeros(Z.shape,np.float32)
    for dx,dy in((1,0),(0,1)): e=np.maximum(e,np.abs(Z-np.roll(Z,(dy,dx),(0,1)))*7); e=np.maximum(e,(1-np.clip((N*np.roll(N,(dy,dx),(0,1))).sum(2),0,1))*.7)
    H,W=Z.shape; hgt=V[i][2]+(UP-np.arange(H)[:,None]-.5)/F*z; gr=cv2.GaussianBlur(((hgt<.13)&(hard>0)).astype(np.float32),(0,0),1.2); far=np.clip(1.5-z/22,0.15,1); LINE=cv2.GaussianBlur((np.clip(e-.12,0,.7)*(1-gr)*far).astype(np.float32),(0,0),.8)
    def fin(x,r):
        x=x+cv2.GaussianBlur(np.minimum(x,6),(0,0),9)*.10*hard[...,None]; s=grade(srgb(tone(x*1.15)),1.06,(.05,.035,.09)).astype(np.float32); k=kuwahara(s,r*1.25); d=s-cv2.GaussianBlur(s,(0,0),2.0); k=k+d*.22; k=k+(k-cv2.GaussianBlur(k,(0,0),1.3))*.55
        k=k*(1-np.clip(LINE*1.1,0,.62)[...,None]*np.array([.9,.95,.72])); g=gr*np.clip((k.min(2)-.45)/.4,0,1); k=k*(1-g[...,None]*np.array([.12,.24,.40],np.float32))
        q=np.random.default_rng(4).random(k.shape[:2]).astype(np.float32); q=cv2.GaussianBlur(q,(0,0),1.1); q=cv2.blur(q,(9,2)); q=(q-q.mean())/q.std(); return np.clip(k*(1+.018*q[...,None]),0,1)
    L=fin(b+l,3.0); D=fin(b*.95+l*.045,3.0); al=cv2.GaussianBlur(cv2.dilate(hard,np.ones((2,2))),(0,0),.5)
    Image.fromarray((np.dstack([L,al]).clip(0,1)*255+.5).astype(np.uint8)).save(OUT+f'v{i}.webp',quality=86,method=4,alpha_quality=80,exact=True); d=cv2.resize(D.astype(np.float32),None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA); Image.fromarray((d.clip(0,1)*255).astype(np.uint8)).save(OUT+f'v{i}_n.webp',quality=80,method=4)
for q in sys.argv[1:]: go(int(q))
