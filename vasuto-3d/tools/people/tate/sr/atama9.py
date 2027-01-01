import cv2,numpy as np
from dai9 import *
from scipy.ndimage import binary_fill_holes
Z=np.load('gatt9.npz'); X=lambda x:int(round(x*S)); Yy=lambda y:int(round((y+40)*S)); yy,xx=np.mgrid[0:WH[1],0:WH[0]].astype(np.float32); uy=yy/S-40; ux=xx/S; rm=lambda im,a,b:cv2.remap(im,a.astype(np.float32),b.astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
# 前の頭：あごを首の真上へ
f=Z['hf']; g=np.clip((uy-118)/67,0,1.6)*ss(260,190,uy); f=rm(f,(ux+16*g)*S,(uy+40)*S)
# 後ろ頭：背中の髪の束を、つむじへ集める
b=Z['b']; B=Z['b']; hw=80*np.sqrt(np.clip(1-np.clip((95-uy)/97,0,1)**2.3,0.0004,1))+np.clip(uy-95,0,999)*.06; t=(ux-503)/hw; sx=530+np.clip(t,-1.05,1.05)*40; sy=200+uy*.44
hb=rm(B,sx*S,(sy+40)*S).astype(np.float32); sh=1-.30*np.clip(np.abs(t),0,1)**3; kira=.20*np.exp(-((uy-38-18*t**2)/9)**2)*(.55+.45*np.sin(t*46)+.0*ux)*ss(1,.7,np.abs(t)); hb=(hb*(sh+kira)[...,None]).clip(0,255).astype(np.uint8)
mb=((np.abs(t)<1)&(uy>-2)&(uy<262)).astype(np.uint8)
s=Z['hs']
def utsushi(a,P,dx,dy,sg=7): return mix(a,cv2.warpAffine(a,np.float32([[1,0,-dx*S],[0,1,-dy*S]]),WH,borderMode=cv2.BORDER_REPLICATE),poly([P]),sg)
f=utsushi(f,[(516,52),(545,50),(566,86),(566,100),(540,104),(520,84)],-46,-14); f=utsushi(f,[(543,92),(556,92),(558,146),(545,146)],9,0,4)
s=utsushi(s,[(466,38),(504,32),(524,60),(524,82),(502,88),(470,88)],44,-2); s=utsushi(s,[(489,82),(502,82),(502,138),(489,138)],-12,0,4)
# 髪の範囲
HP=dict(f=[[(408,70),(414,48),(428,28),(446,10),(462,2),(480,-3),(500,2),(520,15),(540,35),(556,62),(566,88),(575,112),(588,145),(600,180),(606,215),(612,262),(540,262),(536,200),(470,200),(468,262),(362,262),(376,235),(400,205),(410,180),(424,165),(424,112),(410,95)]],
 s=[[(430,120),(432,85),(440,55),(455,30),(470,10),(490,0),(515,0),(540,8),(560,28),(574,55),(582,85),(590,115),(600,145),(612,175),(628,210),(645,262),(400,262),(425,225),(440,190),(448,150)]])
M={}
for v,a in (('f',f),('s',s)):
    I=a.astype(int); b_,g_,r_=I[...,0],I[...,1],I[...,2]; mx=I.max(2); hc=(b_-r_>12)&(b_-r_<(66 if v=='f' else 74))&(mx>112)&(r_>78); m=hc&(poly(HP[v])>0); m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((7,7),np.uint8))
    skin=(r_>b_+10)&(mx>120); inv=(m==0).astype(np.uint8); n,l,st,_=cv2.connectedComponentsWithStats(inv,connectivity=4)
    for i in range(1,n):
        if st[i,4]<2600 and skin[l==i].mean()<.3: m[l==i]=1
    n,l,st,_=cv2.connectedComponentsWithStats(m); m=np.isin(l,[i for i in range(1,n) if st[i,4]>4000]); M[v]=m
M['b']=mb>0
ke=lambda c,w:c-w*np.abs(np.sin(ux*.16+1.3*np.sin(ux*.05)))-.5*w*np.abs(np.sin(ux*.37)) # 下は毛先の形で終える（続きは、長い束）
M['f']&=uy<ke(262,34); M['s']&=uy<ke(262,34); M['b']&=uy<ke(262,30); M['s']&=poly([[(500,186),(540,182),(568,215),(584,262),(470,262)]])==0
# 体：傘の柄を消して、頭を重ねる
F=Z['f'].copy(); F=mix(F,cv2.flip(F,1),poly([[(438,160),(480,160),(474,215),(456,290),(430,372),(396,372),(398,340),(420,300)]]),6)
O={}
def ana(m,mx=9000):
    n,l,st,_=cv2.connectedComponentsWithStats((m==0).astype(np.uint8),connectivity=4); k=np.zeros(n,bool); k[1:]=st[1:,4]<mx; return (m>0)|k[l]
HD=dict(f=[(412,70),(440,15),(480,-4),(520,12),(556,60),(575,112),(590,150),(590,182),(560,180),(534,180),(526,204),(484,204),(470,180),(440,182),(412,180),(404,120)],s=[(425,120),(440,50),(480,0),(530,0),(575,50),(592,115),(620,175),(600,200),(540,185),(470,190),(430,200)],b=[(415,150),(420,60),(460,5),(510,-4),(550,8),(590,60),(595,150),(590,200),(415,200)])
for v,bd,hd in(('f',F,f),('s',Z['s'],s),('b',B,hb)):
    al=Z['m'+v].copy(); J=bd.astype(int); ak=((J[...,2]>J[...,1]+45)&(J[...,2]>J[...,0]+25)).astype(np.uint8); ak[:Yy(700)]=0; ak=ak&(1-cv2.morphologyEx(ak,cv2.MORPH_OPEN,np.ones((23,23),np.uint8))); ak=cv2.dilate(ak,np.ones((11,11),np.uint8)); pw=paper(bd,13); out_=ak&(cv2.blur((~pw).astype(np.float32),(61,61))>.35).astype(np.uint8); bd=cv2.inpaint(bd,ak,5,cv2.INPAINT_TELEA) if v!='s' else bd; L=(pw&(out_==0)).astype(np.uint8); L[(poly([HD[v]])>0)]=1; al=(al>0)&(L>0); al=ana(cv2.morphologyEx(al.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((13,13),np.uint8))); al=cv2.morphologyEx(al.astype(np.uint8),cv2.MORPH_OPEN,cv2.getStructuringElement(2,(17,17)))
    o=bd.copy(); w=poly([HD[v]]); o=mix(o,hd,w,6); hm=M[v]|((poly([HD[v]])>0)&(uy>95)&(uy<192)&(np.abs(ux-500)<45) if v=='f' else M[v]); inn=poly([HD[v]])>0
    al[inn]=0; A=al|((M[v]|((o[...,2].astype(int)>o[...,0].astype(int)+8)&(o.max(2)>110)))&inn&(uy<215)).astype(np.uint8); A=cv2.morphologyEx(A,cv2.MORPH_CLOSE,np.ones((25,25),np.uint8)); A=ana(A).astype(np.uint8)
    n,l,st,_=cv2.connectedComponentsWithStats(A); A=(l==1+st[1:,4].argmax()).astype(np.uint8)*255
    o[A==0]=(o[A==0]*.0+253).astype(np.uint8) if 0 else o[A==0]; cv2.imwrite(f'I9_{v}.png',o); np.save(f'm9_{v}.npy',M[v]); c=cv2.resize(o,(1000,1240),interpolation=cv2.INTER_AREA)[40:]; ca=cv2.resize(A,(1000,1240),interpolation=cv2.INTER_AREA)[40:]; cv2.imwrite(f'../t4/c9_{v}.png',np.dstack([c,ca])); O[v]=(c,ca)
v1=[(c*(a[...,None]/255.)+np.array([90,170,90])*(1-a[...,None]/255.)).astype(np.uint8)[:,180:820] for c,a in O.values()]; cv2.imwrite('../ev/x8.jpg',np.hstack(v1))
v2=[]
for v,im in(('f',f),('s',s),('b',hb)): g=np.where(M[v][...,None],im,(90,200,90)).astype(np.uint8)[:1200,1400:2680]; v2.append(cv2.resize(g,(640,600),interpolation=cv2.INTER_AREA))
cv2.imwrite('../ev/x9.jpg',np.hstack(v2))

# 髪の切り抜き四枚
def tile(im,m,x0):
    q=1024/300/S; A=np.float32([[q,0,-x0*S*q],[0,q,0]]); c=cv2.warpAffine(im,A,(1024,1024),flags=cv2.INTER_AREA); al=cv2.warpAffine((m*255).astype(np.uint8),A,(1024,1024),flags=cv2.INTER_AREA); al=cv2.GaussianBlur(al,(0,0),.8); w=(al>200).astype(np.float32); B=c.astype(np.float32)*w[...,None]; o=None
    for sg in(40,12,4,1.5): d=cv2.GaussianBlur(w,(0,0),sg)[...,None]; z=cv2.GaussianBlur(B,(0,0),sg)/(d+1e-5); t_=np.clip(d*4,0,1); o=z if o is None else o*(1-t_)+z*t_
    a=(al/255.)[...,None]; a=np.clip(a*2-1,0,1); return np.dstack([(o*(1-a)+c*a).clip(0,255).astype(np.uint8),al])
E={} # 耳も、髪の面にのせる
I=s.astype(int); ear=poly([[(524,108),(533,98),(545,100),(547,112),(540,128),(530,139),(523,138)]])>0; M['s']=M['s']|ear
I=f.astype(int); M['f']=M['f']|((poly([[(556,118),(566,114),(573,126),(570,140),(560,152),(556,148)]])>0)&(I[...,2]>I[...,0]+6))
K=np.vstack([np.hstack([tile(f,M['f'],350),tile(s,M['s'],370)]),np.hstack([tile(hb,M['b'],350),tile(s,M['s'],370)])]); cv2.imwrite('../t4/kami9.png',K); cv2.imwrite('../t4/kami9_moto.png',K); cv2.imwrite('A9_f.png',f); al=K[...,3:]/255.; cv2.imwrite('../ev/x9.jpg',cv2.resize((K[...,:3]*al+np.array([90,190,90])*(1-al)).astype(np.uint8),(1200,1200),interpolation=cv2.INTER_AREA))
