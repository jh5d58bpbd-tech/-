# 設定画とゲームの立体を、前・横・後ろの順に交互に: zenin.py 出力 id…
import cv2,numpy as np,sys; sys.path.insert(0,'hakaru'); sys.argv,av=['x'],sys.argv[1:]
src=open('hakaru/hakaru.py').read(); src=src[:src.index('def fit')]; exec(src); O=[]
def crop(im,a): ys=np.where(a.any(1))[0]; xs=np.where(a.any(0))[0]; o=im.copy(); o[~a]=(238,238,238); o=o[ys[0]:ys[-1]+1,xs[0]:xs[-1]+1]; h=620; w=int(o.shape[1]*h/o.shape[0]); o=cv2.resize(o,(w,h),interpolation=cv2.INTER_AREA); t=np.full((h,330,3),238,np.uint8); c=min(w,330); t[:,(330-c)//2:(330-c)//2+c]=o[:,(w-c)//2:(w-c)//2+c]; return t
for i in av[1:]:
    L=[]
    for v,z in((0,0),(1,2),(2,3)):
        r=ref(i,v) if i in N else None
        if r is None and i=='yoi': m=cv2.imread(S+f"t4/c5_{'fsb'[v]}.png",-1); r=(m[...,:3],big(m[...,3]>120))
        L.append(crop(*r)); g=cv2.imread(f'hakaru/yo/{i}_z{z}.png'); L.append(crop(g,big(np.abs(g.astype(int)-(238,240,240)).max(2)>10)))
    O.append(np.hstack(L))
cv2.imwrite(av[0],np.vstack(O),[1,90])
