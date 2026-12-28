# 設定画との差を数字にする：髪の形の重なり・毛先のなめらかさ・色。引数＝絵の頭（ev/y_a）
import cv2,numpy as np,sys,json; S=__import__('os').environ['YUKI_WORK'].rstrip('/')+'/'; tag=sys.argv[1] if len(sys.argv)>1 else 'ev/y_a'
k=622/2560*2560/2400; O=(1000,944,830,701); W,H=520,560; r=[]
def kami(a): # 背景（ふちの暗い色）との差で人物を抜く
    a=a.copy(); a[cv2.erode((a.max(2)<9).astype(np.uint8),np.ones((3,3)))>0]=(40,29,26); a[cv2.dilate((a.max(2)<9).astype(np.uint8),np.ones((3,3)))>0]=(40,29,26)
    g=cv2.GaussianBlur(a,(0,0),1).astype(int); bg=np.array([40,29,26]); d=abs(g-bg).max(2); return (d>26).astype(np.uint8)
def oo(m):
    m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((5,5))); n,l,s,_=cv2.connectedComponentsWithStats(m); m=(l==1+s[1:,4].argmax()).astype(np.uint8); c,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); return cv2.drawContours(m*0,c,-1,1,-1)
def ran(m): c,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); return sum(cv2.arcLength(a,True) for a in c)/np.sqrt(m.sum()+1)
for v in range(4):
    a=cv2.imread(S+f'n9/R00_{v}.png'); p=cv2.imread(S+f'{tag}{v}.png'); w=int(260/k)
    pad=lambda im: cv2.resize(cv2.copyMakeBorder(im,0,0,w,w,cv2.BORDER_CONSTANT,value=(40,29,26))[:int(H/k),O[v]:O[v]+2*w],(W,H),interpolation=cv2.INTER_AREA)
    A=pad(a); hm=kami(A); y0=42; B=np.zeros_like(A)+np.array([40,29,26],np.uint8); q=p[y0:y0+H]; B[:len(q)]=q[:,:W]; bm=kami(B); A_,B_=oo(hm),oo(bm); lim=int(1240*k); A_[lim:]=0; B_[lim:]=0
    t=int(650*k); r.append(dict(muki='前右後左'[v],kasanari=round(float((A_&B_).sum()/(A_|B_).sum()),3),giza_e=round(float(ran(A_[t:])),2),giza_ima=round(float(ran(B_[t:])),2),iro=[int(x) for x in B[B_>0].mean(0)-A[A_>0].mean(0)])); sg=[-1,-1,1,1][v]; ed=lambda m:[int((np.where(m[int(y*k)])[0].max() if sg>0 else np.where(m[int(y*k)])[0].min())/k-260/k)*sg if m[int(y*k)].any() else 0 for y in range(300,1240,100)]; print('  縁 設定画',ed(A_),'\n     今    ',ed(B_)); cv2.imwrite(S+f'ev/sa{v}.png',np.hstack([A_*255,B_*255]))
for e in r: print(json.dumps(e,ensure_ascii=False))
print('平均の重なり',round(float(np.mean([e['kasanari'] for e in r])),3),' 毛先のギザギザ（設定画を1）',round(float(np.mean([e['giza_ima']/e['giza_e'] for e in r])),2))
