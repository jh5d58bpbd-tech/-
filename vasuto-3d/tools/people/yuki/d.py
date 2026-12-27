import sys; sys.path[:0]=['/tmp/claude-0/s/068880560709/scratchpad/y3','/tmp/claude-0/s/068880560709/scratchpad/y4']
from lib import *; from scipy.sparse import coo_matrix,diags
Z=np.load(S+'y4/seg.npz'); P,N,C,F,lab=[Z[k] for k in ['P','N','C','F','lab']]; HAIR,SKIN,BODY,ARMR,ARML,LEGR,LEGL,_=range(8)
n=len(P); l=lab[F]; ym=P[F][:,:,1].mean(1); has=lambda v:(l==v).any(1)
arm=has(ARMR)|has(ARML); ar_only=np.isin(l,[ARMR,ARML]).all(1)
inn=Z['inn'][F].mean(1)>.5; cut=(arm&~ar_only&((ym<.725)&inn|(ym<.62))&~has(HAIR))|(has(HAIR)&~(l==HAIR).all(1)&~has(SKIN)&(ym<.90))|(has(HAIR)&has(SKIN)&(ym<.872))|(has(LEGR)&has(LEGL)&(ym<.485))
print('cut',cut.sum()); K=F[~cut]
# 切ったふちを輪にたどり、髪いがいの穴をふさぐ
def loops(K):
    e=np.vstack([K[:,:2],K[:,1:],K[:,[2,0]]]); key=np.sort(e,1); u,inv,c=np.unique(key,axis=0,return_inverse=True,return_counts=True); b=e[c[inv.ravel()]==1]; nx={}
    for a,d in b: nx.setdefault(d,[]).append(a)
    out=[]
    while nx:
        s=next(iter(nx)); L=[s]; cur=s
        while cur in nx:
            t=nx[cur].pop();  
            if not nx[cur]: del nx[cur]
            if t==s: break
            if t in L: 
                i=L.index(t); out.append(L[i:]); L=L[:i+1]; cur=t; continue
            L.append(t); cur=t
        if len(L)>2: out.append(L)
    return out
Ls=loops(K); add=[];np_=[];nl=[];nc=[];nn=[]; base=n
for L in Ls:
    L=np.array(L); q=lab[L]; v=np.bincount(q,minlength=8).argmax()
    if (v==HAIR and len(L)>140) or len(L)>4000: continue
    if len(L)<=8: add+= [(L[0],L[i],L[i+1]) for i in range(1,len(L)-1)]; continue
    # 細長い穴は、高さで割った二辺をはしご状に結ぶ
    pt=P[L]; ax=np.linalg.svd(pt-pt.mean(0),full_matrices=False)[2][0]; t=(pt@ax); a=int(t.argmin()); R=np.roll(np.arange(len(L)),-a); b=int(np.where(R==t.argmax())[0][0]); s1=L[R[:b+1]]; s2=np.r_[L[R[b:]],L[R[0]]][::-1]
    i=j=0
    while i<len(s1)-1 or j<len(s2)-1:
        di=np.linalg.norm(P[s1[i+1]]-P[s2[j]]) if i<len(s1)-1 else 9; dj=np.linalg.norm(P[s2[j+1]]-P[s1[i]]) if j<len(s2)-1 else 9
        if di<=dj:
            if s1[i]!=s2[j] and s1[i+1]!=s2[j]: add.append((s1[i],s1[i+1],s2[j]))
            i+=1
        else:
            if s1[i]!=s2[j] and s2[j+1]!=s1[i]: add.append((s1[i],s2[j+1],s2[j]))
            j+=1
Q0=P-np.array([.0325,0,.043]); ph0=np.arctan2(.122,.243); zz0=-Q0[:,0]*np.sin(ph0)+Q0[:,2]*np.cos(ph0)
be=[]
e_=np.vstack([K[:,:2],K[:,1:],K[:,[2,0]]]); ky=np.sort(e_,1); uu,iv,cc=np.unique(ky,axis=0,return_inverse=True,return_counts=True); bb=e_[cc[iv.ravel()]==1]
sel=(lab[bb]==HAIR).all(1)&(P[bb][:,:,1].min(1)>.815)&(P[bb][:,:,1].max(1)<.885)&(zz0[bb].max(1)<-.02); bb=bb[sel]; ids=np.unique(bb); print('hair edge',len(bb))
cen=np.array([.04,0,.045]); newp=P[ids].copy(); newp[:,1]-=.05; newp[:,[0,2]]=cen[[0,2]]+(newp[:,[0,2]]-cen[[0,2]])*.72
mp={int(a):n+i for i,a in enumerate(ids)}
for a,b in bb: a,b=int(a),int(b); add+=[(b,a,mp[a]),(b,mp[a],mp[b])]
P=np.vstack([P,newp]); N=np.vstack([N,N[ids]]); C=np.vstack([C,C[ids]*.72]); lab=np.r_[lab,np.full(len(ids),HAIR)]; n=len(P)
print('loops',len(Ls),'fill',len(add)); K=np.vstack([K,np.array(add)]); 
# 一つの点が髪と服で共有されないよう、名前ごとに点を分ける面はもう無い
Bd=bb if False else None
e_=np.vstack([K[:,:2],K[:,1:],K[:,[2,0]]]); ky=np.sort(e_,1); uu,cc=np.unique(ky,axis=0,return_counts=True); be=uu[cc==1]; deg=np.bincount(be.ravel(),minlength=n)
for _ in range(8):
    acc=np.stack([np.bincount(be[:,0],P[be[:,1],k],n)+np.bincount(be[:,1],P[be[:,0],k],n) for k in range(3)],1); g=deg==2; P=P.copy(); P[g]=.5*P[g]+.5*acc[g]/2
E=np.unique(np.sort(np.vstack([K[:,:2],K[:,1:],K[:,[2,0]]]),1),axis=0); A=coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(n,n)).tocsr(); L_=diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
def smooth(x,k):
    for _ in range(k): x=.5*x+.5*(L_@x)
    return x
ss=lambda a,b,t:(lambda q:q*q*(3-2*q))(np.clip((t-a)/(b-a),0,1))
# こめかみに残った、髪の先のこぶをならす
z2=np.load(S+'y4/ff2.npz'); q2=(P-np.array([.034,.905,.09]))@z2['R'].T; u2,v2=(q2[:,0]-z2['x0'])*9000+500,480-(q2[:,1]+.018)*9000; mk=(lab==SKIN)*np.clip(1.6-np.hypot(u2-835,(v2-235)*1.1)/75,0,1)*(q2[:,2]>-.06); P0_=P.copy()
for _ in range(400): P=P+(L_@P-P)*(mk*.6)[:,None]
print('こぶ',(mk>0).sum(),np.linalg.norm(P-P0_,axis=1).max())
import PR4
P[:,:]+=(PR4.slim(q2[:,0],q2[:,1],q2[:,2],z2['x0'])*smooth((lab==SKIN).astype(float),25))[:,None]*z2['R'][0][None]
O=P.copy(); ph=np.arctan2(.122,.243); c,s_=np.cos(ph),np.sin(ph); ctr=np.array([.0325,.043])
rot=lambda p,c,s_:np.stack([p[:,0]*c+p[:,2]*s_,p[:,1],-p[:,0]*s_+p[:,2]*c],1)
Q=P-np.array([ctr[0],0,ctr[1]]); Q=rot(Q,c,s_); NN=rot(N,c,s_)
# 余った長い布を、前と同じ丈へ縮める
R_,G_,B_=C[:,2],C[:,1],C[:,0]; blue=smooth((G_>R_*1.08).astype(float),4)
w=((lab==BODY)&((blue>.5)|(P[:,1]>.55)|(Q[:,2]<-.055)))*ss(.03,-.012,Q[:,2])*(Q[:,1]<.62); w=smooth(w.astype(float),12); y=Q[:,1].copy(); Q[:,1]=np.where(y<.62,y+w*(.62-(.62-y)*.55-y),y)
# 袖からちぎれて残った布は、脇へ寝かせる
tw_=np.interp(Q[:,1],[.47,.55,.60,.65,.70],[.106,.101,.097,.091,.087])+np.where(Q[:,2]<-.045,.012,0); ov=(lab==BODY)&(Q[:,1]<.70)&(Q[:,2]>-.092)&(np.abs(Q[:,0])>tw_); Q[ov,0]=(np.sign(Q[:,0])*(tw_+(np.abs(Q[:,0])-tw_)*.10))[ov]
# かばんを、設定画の奥行きと幅へ
bw=(lab==BODY)*ss(.803,.785,Q[:,1])*ss(.575,.59,Q[:,1]); z0=-.086; dz=np.minimum(Q[:,2]-z0,0); Q[:,0]+=bw*ss(0,-.03,dz)*(-.03-Q[:,0])*.13; Q[:,2]-=bw*dz*.27
# 顔を正面へ。首から上だけを、なめらかにひねる
face=(lab==SKIN)&(P[:,1]>.89); m=NN[face].mean(0); hy=.84
tw=np.where(np.isin(lab,[HAIR,SKIN]),ss(.79,.875,P[:,1]),0.); tw=smooth(tw,20); a=-hy*.62*tw; neck=rot(np.array([[.04-ctr[0],0,.055-ctr[1]]]),c,s_)[0]; ca,sa=np.cos(a),np.sin(a)
def twist(p,o): p=p-o; return np.stack([p[:,0]*ca+p[:,2]*sa,p[:,1],-p[:,0]*sa+p[:,2]*ca],1)+o
Q=twist(Q,neck); NN=twist(NN,np.zeros(3))
# 骨
def joint(line,y): p=np.array([[np.interp(y,line[:,0],line[:,1])-ctr[0],y,np.interp(y,line[:,0],line[:,2])-ctr[1]]]); return rot(p,c,s_)[0]
src=open(S+'y3/c.py').read(); 
import re
line=np.array
RA=eval(re.search(r'RA=line\((\[.*\])\)\n',src).group(1)); LA=eval(re.search(r'LA=line\((\[.*\])\)\n',src).group(1)); RA,LA=np.array(RA),np.array(LA); m_=re.search(r'Lr=line\((\[.*?\])\); Ll=line\((\[.*?\])\)',src); Lr,Ll=np.array(eval(m_.group(1))),np.array(eval(m_.group(2)))
J={'hips':[0,.54,0],'spine':[0,.62,0],'head':[neck[0],.855,neck[2]],'armR':joint(RA,.785),'foreR':joint(RA,.645),'handR':joint(RA,.485),'armL':joint(LA,.785),'foreL':joint(LA,.645),'handL':joint(LA,.485),'legR':joint(Lr,.51),'shinR':joint(Lr,.295),'footR':joint(Lr,.06),'legL':joint(Ll,.51),'shinL':joint(Ll,.295),'footL':joint(Ll,.06),'hair':[neck[0],.90,neck[2]-.045],'skirt':[0,.56,-.03],'blade':joint(RA,.45),'saya':[.08,.55,0]}
J={k:[float(v) for v in j] for k,j in J.items()}
IDX=['hips','spine','head','armL','foreL','handL','armR','foreR','handR','legL','shinL','footL','legR','shinR','footR','blade','skirt','hair','saya']
yy=P[:,1]; W=np.zeros((n,19)); one=lambda v:(lab==v).astype(float)
def limb(v,b,ys):
    m=one(v); k1=ss(ys[0]+ys[2],ys[0]-ys[2],yy); k2=ss(ys[1]+ys[3],ys[1]-ys[3],yy); W[:,b[0]]+=m*(1-k1); W[:,b[1]]+=m*k1*(1-k2); W[:,b[2]]+=m*k2
limb(ARMR,[6,7,8],[.645,.485,.035,.015]); limb(ARML,[3,4,5],[.645,.485,.035,.015]); limb(LEGR,[12,13,14],[.295,.07,.035,.03]); limb(LEGL,[9,10,11],[.295,.07,.035,.03])
sp=ss(.55,.67,yy); bd=one(BODY); hem=bd*ss(.60,.50,yy)*.30; side=(Q[:,0]>0); W[:,1]+=bd*sp; W[:,0]+=bd*(1-sp)-hem; W[:,9]+=hem*side; W[:,12]+=hem*~side
W[:,2]+=one(SKIN); hr=one(HAIR); h=ss(.87,.70,yy)*.72; W[:,2]+=hr*(1-h); W[:,17]+=hr*h
W=smooth(W,140); W/=W.sum(1,keepdims=True)
o=np.argsort(-W,1)[:,:2]; w2=np.take_along_axis(W,o,1); w2/=w2.sum(1,keepdims=True); aB=np.stack([o[:,0],o[:,1],w2[:,1]],1)
wind=hr*ss(.86,.55,yy)
rag=(lab[K]==BODY).all(1)&(Q[K][:,:,1].max(1)<.497)&((Q[K][:,:,0].mean(1)>.085)|(Q[K][:,:,0].mean(1)<-.085)); print('rag',rag.sum()); K=K[~rag]
np.savez(S+'y4/mesh.npz',O=O,Q=Q,N=NN,C=C,F=K,lab=lab,aB=aB,wind=wind,pr=np.vstack([Z['pr'],np.tile([1.,0,0],(len(P)-len(Z['pr']),1))])); json.dump({'J':J,'idx':IDX},open(S+'y4/bones.json','w')); print(J)
