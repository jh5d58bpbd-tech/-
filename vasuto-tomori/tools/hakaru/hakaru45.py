# ななめ45度の頭を、届いた絵と比べる（輪郭の重なり％と、重なった所の髪の色の差ΔE）: python hakaru45.py 置き場 …
import sys,cv2,numpy as np; sys.path.insert(0,'/tmp/claude-0/s/068880560709/scratchpad/t4')
import os; os.chdir('/tmp/claude-0/s/068880560709/scratchpad/t4'); import nana,zu
U,P=nana.U,nana.P; lab=lambda b:cv2.cvtColor((b/255.).astype(np.float32),cv2.COLOR_BGR2LAB)
for k in '8763':
    q=nana.N[k]; z=zu.Z[k]; im=cv2.imread(nana.SRC+q['im']); cz=z['cz']; E=nana.kao(q['id']); R=[]
    for O in sys.argv[1:]:
        for j,a in enumerate(q['a']):
            e=E[a['eye']]; ex,ey,es=e[0]/U+500,1200-e[1]/U,cz-e[2]/U; X0=nana.x0(z['head']['cx'],cz,a['f']); kx=a['k']/P; qx=ex*nana.C+a['f']*es*nana.C
            L=im@np.float32([.2,.5,.3]); pa=(L>243).astype(np.uint8); n,lb,st,_=cv2.connectedComponentsWithStats(pa); fg=(~np.isin(lb,[i for i in range(1,n) if st[i,4]>260])).astype(np.uint8); fg[:,:a['aru'][0]]=0; fg[:,a['aru'][1]:]=0
            T=np.float32([[kx,0,a['me'][0]-(qx-X0)*a['k']],[0,kx,a['me'][1]-(ey-nana.YT)*a['k']]]); w=lambda g,f:cv2.warpAffine(g,T,(1024,1024),flags=f|cv2.WARP_INVERSE_MAP,borderValue=0); M=w(fg,0); C=w(im,1); cy=(ey-nana.YT)*P
            if a.get('ue'): yo=np.arange(1024,dtype=np.float32); r=a['ue']/a['k']; yo=np.where(yo<cy,cy-(cy-yo)*r,yo); mx=np.tile(np.arange(1024,dtype=np.float32),(1024,1)); my=np.repeat(yo[:,None],1024,1).astype(np.float32); M=cv2.remap(M,mx,my,0); C=cv2.remap(C,mx,my,1)
            s=cv2.imread(f'../hakaru/{O}/{q["id"]}_{j}.png',-1); mp=2*24*np.tan(np.radians(2.35))/1200; f=a['f']; s_=U/P/mp; cx=500+((X0-(500+f*cz)*nana.C)*U)/mp; yy=600-((1200-nana.YT)*U-.92)/mp
            S=cv2.warpAffine(s,np.float32([[s_,0,cx],[0,s_,yy]]),(1024,1024),flags=1|cv2.WARP_INVERSE_MAP,borderValue=0); H=int((z['head']['chin']+4-nana.YT)*P); b=(0,)
            for dy in range(-60,61,4):
                for dx in range(-60,61,4):
                    m=np.roll(S[...,3]>128,(dy,dx),(0,1))[:H]; r_=M[:H]>0; i=(m&r_).sum()/(m|r_).sum()
                    if i>b[0]: b=(i,dy,dx)
            S=np.roll(S,(b[1],b[2]),(0,1)); m=(S[:H,:,3]>200)&(M[:H]>0); g=lambda x:cv2.GaussianBlur(x[...,:3].astype(np.float32),(0,0),9); d=np.sqrt(((lab(g(C[:H]))-lab(g(S[:H])))[m]**2).sum(1)).mean(); R.append(f'{O}{"左右"[j]} 輪郭{b[0]*100:.1f} 色差{d:.1f}')
    print(q['id'],' / '.join(R))
