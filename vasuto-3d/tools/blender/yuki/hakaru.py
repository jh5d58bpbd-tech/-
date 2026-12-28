# 設定画と描いた絵の顔の目印をくらべる（両目の外の幅を100とした比）。python hakaru.py 絵
import sys,cv2,numpy as np; import lm
A=np.load('lm_front.npy')[:,:2]; im=cv2.imread(sys.argv[1]); h=im.shape[0]/1250
B,sc=lm.find(im,500*h,700*h,320*h); B=B[:,:2]; print('score',sc)
# 相似で重ねる
def al(P,Q): 
    p,q=P-P.mean(0),Q-Q.mean(0); U,s,Vt=np.linalg.svd(p.T@q); R=(U@Vt); k=s.sum()/(p**2).sum(); return k*p@R+Q.mean(0)
Bn=al(B,A); u=np.linalg.norm(A[33]-A[263])/100
D=lambda L,a,b: np.linalg.norm(L[a]-L[b])/u
for n,a,b in(('小鼻の幅',64,294),('鼻の穴の幅',98,327),('鼻の長さ',168,4),('口の幅',61,291),('上くちびる',0,13),('下くちびる',14,17),('鼻下〜口',2,13),('口〜あご',17,152),('ほほの幅',234,454),('えらの幅',172,397),('あごの幅',149,378),('目〜眉(左)',159,52),('右目の高さ',159,145),('左目の高さ',386,374)): print(f'{n}\t設定画 {D(A,a,b):.1f}\t今 {D(Bn,a,b):.1f}')
e=(Bn-A)/u; print('ずれ平均',np.linalg.norm(e,axis=1).mean().round(2)); 
for n,i in(('鼻先',4),('口右',61),('口左',291),('口中',13),('あご',152),('小鼻右',64),('小鼻左',294),('えら右',172),('えら左',397)): print(n,e[i].round(1))
r=cv2.imread('../n9/R00_0.png'); T,_=cv2.estimateAffinePartial2D(B.astype(np.float32),A.astype(np.float32)); w=cv2.warpAffine(im,T,(r.shape[1],r.shape[0]),flags=cv2.INTER_AREA); s=np.s_[60:380,860:1160]; a,b=r[s],w[s]
z=lambda i: cv2.resize(i,None,fx=2.5,fy=2.5,interpolation=cv2.INTER_CUBIC); cv2.imwrite('../ev/H.jpg',np.hstack([z(a),z(b),z(cv2.addWeighted(a,.5,b,.5,0))]))
