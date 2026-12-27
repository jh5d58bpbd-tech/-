# 四つ足の軽量化、骨の重み、展開
import sys,json,pickle; from ko import *; import fast_simplification as fs,xatlas; from scipy.sparse import coo_matrix
k=sys.argv[1]; RES=2048; d=pickle.load(open(D+f'vol_{k}.pkl','rb')); u=1.72/2400; ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
J=d.get('J') or dict(neck=(1130,330),hip=(1420,-300),sp=(1370,0),ax=165,hx=235,fz=[(1420,420),(1950,460),(2270,530)],hz=[(1420,-360),(1880,-430),(2250,-420)],tail=(1190,-480),jaw=0)
TG=d.get('TG') or dict(core=24000,tail=4200,orn=1500,whisk=9999); B=lambda x,y,z:(x*u,(2400-y)*u,z*u)
def smooth(p,f,it):
    e=np.unique(np.sort(np.vstack([f[:,:2],f[:,1:],f[:,[2,0]]]),1),axis=0); A=coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(p),)*2).tocsr(); dg=np.asarray(A.sum(1)).clip(1)
    for i in range(it):
        for l in(.5,-.52): p=p+l*(A@p/dg-p)
    return p
NM=['hips','spine','head','armL','foreL','handL','armR','foreR','handR','legL','shinL','footL','legR','shinR','footR','blade','skirt','hair','saya']; ix={n:i for i,n in enumerate(NM)}
b=dict(hips=B(0,*J['hip']),spine=B(0,*J['sp']),head=B(0,*J['neck']),skirt=B(0,*J['tail']),hair=B(0,300,560),saya=B(0,1200,0)); b['blade']=B(0,J['neck'][0],J['neck'][1]+300)
for s,g in(('L',1),('R',-1)):
    for n,(y,z) in zip(('arm','fore','hand'),J['fz']): b[n+s]=B(g*J['ax'],y,z)
    for n,(y,z) in zip(('leg','shin','foot'),J['hz']): b[n+s]=B(g*J['hx'],y,z)
Ps,Ns,Fs,Ws,Pi,Wi=[],[],[],[],[],[]; o=0; names=list(d['M'])
for pi,n in enumerate(names):
    p,f=d['M'][n]; f=np.asarray(f)
    if n not in('orn','whisk','fur','eyes','glint'): p=smooth(p,f,6)
    hp=p.copy(); hn=vnorm(p,f)
    if len(f)>TG.get(n,9999):
        # 頭は細かく残す
        g=lambda z:z; hd=n=='core'; yk=(2400-J['neck'][0]+60)*u; q=p.copy()
        if hd: kk=1.55; q[:,1]=np.where(p[:,1]>yk,yk+(p[:,1]-yk)*kk,p[:,1]); xk=1+(kk-1)*ss(yk-.02,yk+.06,p[:,1]); q[:,0]*=xk; q[:,2]=p[:,2]*xk
        q2,f2=fs.simplify(q.astype(np.float32),f.astype(np.int32),target_count=TG[n],agg=3); i=cKDTree(q).query(q2)[1] if False else None
        from scipy.spatial import cKDTree; dd,i=cKDTree(q).query(q2,k=4); w=1/(dd+1e-6); w/=w.sum(1,keepdims=True); 
        if hd: y_=np.where(q2[:,1]>yk,yk+(q2[:,1]-yk)/kk,q2[:,1]); xk=1+(kk-1)*ss(yk-.02,yk+.06,y_); p=np.c_[q2[:,0]/xk,y_,q2[:,2]/xk].astype(float)
        else: p=q2.astype(float)
        f=np.asarray(f2); p,f,_=compact(p,f)
        nn=hn[cKDTree(hp).query(p)[1]]
    else: p,f,_=compact(p,f); nn=vnorm(p,f)
    x,y,z=p[:,0]/u,2400-p[:,1]/u,p[:,2]/u; w=np.zeros((len(p),19)); wind=np.zeros(len(p))
    if n=='tail': t=ss(-380,-600,z); t=np.maximum(ss(J['tail'][1]+120,J['tail'][1]-40,z),ss(J['tail'][0]-60,J['tail'][0]-200,y)); w[:,ix['skirt']]=t; w[:,0]=1-t; wind=t*.12
    elif n in('orn','whisk','eyes','glint'): w[:,2]=1
    else:
        ny_,nz_=J['neck']; t=((ny_-y)*.86+(z-nz_)*.32); h=ss(-110,110,t)*ss(nz_-330,nz_-150,z); w[:,2]=h; r=1-h
        fr=ss(-160,140,z); # 前後の分かれ目
        for sd,g_ in(('L',1),('R',-1)):
            lr=ss(-55,55,x*g_)
            for (ns,Jt,sel) in((('arm','fore','hand'),J['fz'],fr),(('leg','shin','foot'),J['hz'],1-fr)):
                top,kn,an=[a for a,_ in Jt]; l=ss(top+30,top+390,y)*sel*lr*r; kk=ss(kn-90,kn+90,y); aa=ss(an-50,an+40,y); w[:,ix[ns[0]+sd]]+=l*(1-kk); w[:,ix[ns[1]+sd]]+=l*kk*(1-aa); w[:,ix[ns[2]+sd]]+=l*kk*aa
        rest=np.clip(1-w.sum(1),0,1); a=ss(-330,130,z); w[:,1]+=rest*a; w[:,0]+=rest*(1-a)
    od=np.argsort(-w,1)[:,:4]; ww=np.take_along_axis(w,od,1); ww/=ww.sum(1,keepdims=True); Ps.append(p); Ns.append(nn); Fs.append(f+o); Ws.append(ww); Pi.append(np.full(len(p),pi)); Wi.append((od,wind)); o+=len(p)
P=np.vstack(Ps); N=np.vstack(Ns); F=np.vstack(Fs); W=np.vstack(Ws); part=np.concatenate(Pi); K=np.vstack([a for a,_ in Wi]); wind=np.concatenate([a for _,a in Wi])
isH=(part==names.index('core'))&(P[:,1]>(2400-1060)*u); sc=np.where(isH,1.7,np.where(part==names.index('whisk') if 'whisk' in names else False,.3,1.0)); mid=isH[F].any(1)
at=xatlas.Atlas(); at.add_mesh((P*sc[:,None]).astype(np.float32),F.astype(np.uint32),N.astype(np.float32)); co=xatlas.ChartOptions(); co.max_iterations=2; co.normal_deviation_weight=1.6; co.max_cost=2.5; po=xatlas.PackOptions(); po.resolution=RES; po.padding=4; po.bilinear=True; po.create_image=False; at.generate(co,po); vm,Fi,uv=at[0]; uv=np.asarray(uv); uv=uv/[at.width,at.height] if uv.max()>2 else uv; print('面',len(F),'点',len(vm),'展開',at.chart_count,at.width,at.height); assert len(vm)<65536
P,N,F,W,K,wind,part=P[vm],N[vm],np.asarray(Fi).astype(int),W[vm],K[vm],wind[vm],part[vm]
if 'TF' in d: # りんかくの毛先。根もとの毛の色のまま、流れにそって少し外へ出す
    t=d['TF']; rg=np.random.default_rng(5); fa=np.isin(part[F[:,0]],[names.index(a) for a in('core','tail') if a in names]); Fc=F[fa]; ar=np.linalg.norm(np.cross(P[Fc[:,1]]-P[Fc[:,0]],P[Fc[:,2]]-P[Fc[:,0]]),axis=1); c=P[Fc].mean(1); x,y,z=c[:,0]/u,2400-c[:,1]/u,c[:,2]/u; nn=N[Fc].mean(1); ta=part[Fc[:,0]]==(names.index('tail') if 'tail' in names else -1); hd=(y<t['neck'])&(z>50)&~ta
    q=ar*np.where(hd,2.2,1.)*np.where(ta,2.2,1.); q[(y>t['feet'])|((z>t['face'][2])&(y>t['face'][0])&(y<t['face'][1])&(np.abs(x)<330))|(nn[:,1]<-.6)]=0
    if 'ears' in t: q[(y<t['ears'])&~ta]=0; q[(y>940)&(y<1330)&(z>150)&~ta]=0
    if t['strap']: q[(~ta)&(y>1240)&(y<1990)&(z>-190)&(z<730)&(nn[:,1]>-.6)&((np.abs(z+95)<95)|(y<1690))]=0
    pk=rg.choice(len(Fc),t['n'],p=q/q.sum(),replace=False); aP,aN,aF,aU,aW,aK,awi,apa=[],[],[],[],[],[],[],[]; o=len(P)
    for i in pk:
        a=c[i]; m=nn[i]/np.linalg.norm(nn[i]); L=rg.uniform(*(t['head'] if hd[i] else t['body']))*u; fl=np.array([m[0]*.4,-1.,-.35]) if not ta[i] else np.array([0,.3,-1.]); fl+=np.array([0,1.5*max(m[1],0),0]) ; fl=fl-m*(fl@m); fl/=np.linalg.norm(fl)+1e-6; fl+=rg.normal(0,.35,3); sd=np.cross(m,fl); sd/=np.linalg.norm(sd)+1e-6; w0=t['w']*u*rg.uniform(.8,1.3); v0=Fc[i][0]; b0=len(aP)
        for j,(s_,ww) in enumerate(((-.12,1.),(.38,.85),(.75,.5))):
            pc=a+m*L*(.50*s_)+fl*L*(s_*s_*.55+.45*s_)*.8; 
            for g_ in(sd*ww*w0,-sd*ww*w0,m*ww*w0*.7): aP.append(pc+g_)
        aP.append(a+m*L*.44+fl*L*.8)
        for j in range(10): aN.append(m); aU.append(uv[Fc[i][min(j//3,2)]]*(.75 if j>2 else 1)+uv[v0]*(.25 if j>2 else 0)); aW.append(W[v0]); aK.append(K[v0]); awi.append(wind[v0]+.03*(j//3)); apa.append(part[v0])
        for j in range(2):
            for g_ in range(3): A,B_=o+b0+j*3+g_,o+b0+j*3+(g_+1)%3; aF+=[(A,B_,A+3),(B_,B_+3,A+3)]
        aF+=[(o+b0+6+g_,o+b0+6+(g_+1)%3,o+b0+9) for g_ in range(3)]
    aP=np.array(aP); aF=np.array(aF); cc=aP.reshape(-1,10,3).mean(1).repeat(15,0); al_=np.vstack([P,aP]); fl_=(np.cross(al_[aF[:,1]]-al_[aF[:,0]],al_[aF[:,2]]-al_[aF[:,0]])*(al_[aF].mean(1)-cc)).sum(1).reshape(-1,15).sum(1)<0; aF=np.where(np.repeat(fl_,15)[:,None],aF[:,::-1],aF)
    nT=len(aP); P=al_; N=np.vstack([N,aN]); F=np.vstack([F,aF]); uv=np.vstack([uv,aU]); W=np.vstack([W,aW]); K=np.vstack([K,aK]); wind=np.r_[wind,awi]; part=np.r_[part,apa]; tuft=np.r_[np.zeros(len(P)-nT,bool),np.ones(nT,bool)]; print('毛先',t['n'],'面',len(F))
else: tuft=np.zeros(len(P),bool)
np.savez(D+f'low_{k}.npz',P=P,N=N,F=F,uv=uv,W=W,K=K,wind=wind,part=part,tuft=tuft,names=np.array(names),bind=json.dumps({n:[round(float(t),4) for t in b[n]] for n in NM}))
