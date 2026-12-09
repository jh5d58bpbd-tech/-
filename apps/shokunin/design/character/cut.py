# 白背景のキャラ画像を透明に切り抜いて、指定の高さのPNGにする
# 使い方: python3 -I cut.py 入力 出力.png 高さ [--keep-all] [--min 最小の画素数] [--color 色の元画像] [--gap x,y]
import sys, os
from PIL import Image
import numpy as np
from scipy import ndimage as nd
args=sys.argv[1:]; src,dst,h=args[0],args[1],int(args[2])
keep_all='--keep-all' in args
color=args[args.index('--color')+1] if '--color' in args else src
gaps=[tuple(map(int,args[i+1].split(','))) for i,v in enumerate(args) if v=='--gap']
a=np.asarray(Image.open(src).convert('RGB')).astype(int)
c=np.asarray(Image.open(color).convert('RGB'))
white=(a.min(axis=2)>225)&((a.max(axis=2)-a.min(axis=2))<25)
lab,n=nd.label(white)
border=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
fg=nd.binary_opening(~np.isin(lab,list(border)),iterations=1)
l2,n2=nd.label(fg); sizes=nd.sum(fg,l2,range(1,n2+1))
mn=int(args[args.index('--min')+1]) if '--min' in args else max(300,int(sizes.max()*0.002))
if keep_all: keep=[i+1 for i,s in enumerate(sizes) if s>=mn]
else: keep=[int(np.argmax(sizes))+1]
m=nd.binary_fill_holes(np.isin(l2,keep))
objs=nd.find_objects(lab)
for x,y in gaps:  # 腕と体のすき間など、囲まれた白を抜く（その点を囲む白のかたまり）
    for i,sl in enumerate(objs,1):
        if sl is None or i in border: continue
        if sl[1].start<=x<sl[1].stop and sl[0].start<=y<sl[0].stop and (lab[sl]==i).sum()<40000:
            m&=~nd.binary_dilation(lab==i,iterations=1); print('gap removed',i)
ys,xs=np.where(m); alpha=nd.gaussian_filter(m.astype(float),0.8)
out=Image.fromarray(np.dstack([c,(alpha*255).clip(0,255)]).astype('uint8'),'RGBA')
out=out.crop((max(xs.min()-4,0),max(ys.min()-4,0),xs.max()+5,ys.max()+5))
sm=out.resize((round(out.width*h/out.height),h),Image.LANCZOS); sm.save(dst,optimize=True)
print(dst,sm.size,os.path.getsize(dst),'bytes')
