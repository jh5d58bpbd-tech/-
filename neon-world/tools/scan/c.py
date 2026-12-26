import sys; sys.path.insert(0,'/tmp/claude-0/s/068880560709/scratchpad/y3')
from lib import *; from scipy.sparse import coo_matrix,diags; from scipy.sparse.csgraph import connected_components
P0,N0,UV,F0=load(); T=cv2.imread(S+'in8/tex1.jpeg'); C0=sample(T,UV)/255.
u,ix,inv=np.unique(np.round(P0*1e5).astype(int),axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); n=len(u); P=P0[ix].astype(float); F=inv[F0]; F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]
cnt=np.bincount(inv,minlength=n)[:,None]; C=np.stack([np.bincount(inv,C0[:,k],n) for k in range(3)],1)/cnt; N=np.stack([np.bincount(inv,N0[:,k],n) for k in range(3)],1); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
E=np.unique(np.sort(np.vstack([F[:,:2],F[:,1:],F[:,[2,0]]]),1),axis=0)
A=coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(n,n)).tocsr(); D=diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1)); L=D@A
def smooth(x,k):
    for _ in range(k): x=.5*x+.5*(L@x)
    return x
def islands(lab,minf,vals):
    """小さな飛び地をまわりの名前へ変える"""
    for v in vals:
        e=E[(lab[E[:,0]]==v)&(lab[E[:,1]]==v)]; k,c=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(n,n))); z=np.bincount(c); sm=(lab==v)&(z[c]<minf)
        for _ in range(60):
            if not sm.any(): break
            votes=np.stack([L@((lab==w)&~sm).astype(float) for w in range(8)],1); b=votes.argmax(1); ok=sm&(votes.max(1)>0); lab[ok]=b[ok]; sm&=~ok
    return lab
x,y,z=P.T; mx=C.max(1); mn=C.min(1); sat=(mx-mn)/(mx+1e-6); B_,G_,R_=C.T
HAIR,SKIN,BODY,ARMR,ARML,LEGR,LEGL,BAG=range(8)
hair=((mx>.60)&(sat<.24)|(mx>.5)&(sat<.14))&(y>.525); hair=smooth(hair.astype(float),9)>.5
line=lambda t:np.array(t)
RA=line([(.40,-.104,-.005),(.45,-.104,-.005),(.49,-.099,-.008),(.53,-.089,-.018),(.58,-.068,-.034),(.64,-.046,-.042),(.70,-.029,-.035),(.75,-.018,-.028),(.80,-.005,-.018)])
LA=line([(.40,.159,.111),(.45,.159,.111),(.49,.151,.112),(.53,.154,.104),(.58,.160,.095),(.64,.168,.082),(.70,.157,.078),(.76,.141,.059),(.80,.125,.045)])
def dist(Q): return np.hypot(x-np.interp(y,Q[:,0],Q[:,1]),z-np.interp(y,Q[:,0],Q[:,2]))
dr,dl=dist(RA),dist(LA); lab=np.full(n,BODY)
rad=np.interp(y,[.4,.47,.50,.54,.58,.62,.7,.76],[.030,.030,.032,.041,.044,.044,.043,.040])
# 脚。腰から下
skinc=(R_>B_*1.35)&(R_>.45)&(G_>B_*.95)&(G_>.25)
cloth=lambda:(lab==BODY)
Lr=line([(.0,.01,-.02),(.12,.013,-.025),(.3,.002,.002),(.42,-.013,.018),(.45,-.012,.018),(.49,-.008,.02),(.53,0,.02)]); Ll=line([(.0,.17,.10),(.12,.163,.098),(.3,.122,.103),(.42,.099,.086),(.45,.096,.079),(.49,.088,.07),(.53,.08,.06)])
er,el=dist(Lr),dist(Ll); leg=(y<.512)&(np.minimum(er,el)<np.interp(y,[0,.1,.12,.3,.42,.45,.49,.512],[.2,.2,.05,.05,.052,.054,.056,.058]))
near=(np.minimum(er,el)<.055)&(y<.475)
lab[(dr<rad)&(y<.775)&(y>.425)&~near]=ARMR; lab[(dl<rad)&(y<.775)&(y>.425)&~near]=ARML
ph=np.arctan2(.122,.243); zr=-(x-.0325)*np.sin(ph)+(z-.043)*np.cos(ph); viol=smooth((G_<R_*1.08).astype(float),4)>.5; zc=np.where(er<=el,-(np.interp(y,Lr[:,0],Lr[:,1])-.0325)*np.sin(ph)+(np.interp(y,Lr[:,0],Lr[:,2])-.043)*np.cos(ph),-(np.interp(y,Ll[:,0],Ll[:,1])-.0325)*np.sin(ph)+(np.interp(y,Ll[:,0],Ll[:,2])-.043)*np.cos(ph))
back=(zr<zc-.022)&(y>.40); leg=(leg|((y<.515)&viol&(np.minimum(er,el)<.075)))&~(back&~viol)&~(back&(np.minimum(er,el)>.0535))
lab[leg&(er<=el)&(lab==BODY)]=LEGR; lab[leg&(el<er)&(lab==BODY)]=LEGL
thin=hair&(smooth(hair.astype(float),45)<.55)&(y>.80)&(y<.872); hair&=~thin; xr=(x-.0325)*np.cos(ph)+(z-.043)*np.sin(ph); tw_=np.interp(y,[.47,.55,.60,.65,.70,.73],[.108,.102,.098,.092,.088,.086]); sl=(lab==BODY)&(y>.525)&(y<.73)&(zr>-.066); lab[sl&(xr>tw_)&(dl<.056)]=ARML; lab[sl&(xr<-tw_)&(dr<.056)]=ARMR
lab[skinc&(y>.84)]=SKIN; lab[hair]=HAIR; chin=(y>.859)&(y<.888)&(np.hypot(x-.034,z-.105)<.040); lab[chin]=SKIN
px_,py_,qz_,_=faceframe(P); _,_,zb_=raster(np.stack([px_,py_],1),qz_,F,1000,1000); g_=np.clip(np.stack([px_,py_],1).astype(int),0,999); face_=jaw(px_,py_)&(qz_>zb_[g_[:,1],g_[:,0]]-.004)&(y>.845); lab[face_]=SKIN
lab=islands(lab,1500,[HAIR,SKIN]); lab[face_]=SKIN; lab=islands(lab,400,[BODY,ARMR,ARML,LEGR,LEGL])
print(np.bincount(lab,minlength=8))
ix_=np.where(np.abs(xr)>0,1,0); inn=np.where(dl<dr,(xr<(np.interp(y,LA[:,0],LA[:,1])-.0325)*np.cos(ph)+(np.interp(y,LA[:,0],LA[:,2])-.043)*np.sin(ph)+.004),(xr>(np.interp(y,RA[:,0],RA[:,1])-.0325)*np.cos(ph)+(np.interp(y,RA[:,0],RA[:,2])-.043)*np.sin(ph)-.004))
np.savez(S+'y3/seg.npz',inn=inn,P=P,N=N,C=C,F=F,lab=lab,ix=ix)
col=np.array([[230,230,230],[120,170,250],[160,90,40],[60,200,60],[60,60,230],[200,60,200],[60,220,230],[0,0,0]],float)
