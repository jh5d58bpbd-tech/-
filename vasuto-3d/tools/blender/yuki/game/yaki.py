# 一枚の絵へ展開して色を焼く → col.png / low_yuki.npz、さらにゲームの bin/webp
import sys,json,zlib,numpy as np,cv2,xatlas,time; from scipy.spatial import cKDTree; from scipy.ndimage import map_coordinates,gaussian_filter
S=__import__('os').environ['YUKI_WORK'].rstrip('/')+'/'; sys.path.insert(0,S+'h5'); from ko import raster,vnorm; from PIL import Image
t0=time.time(); U=1.72/2400; RES=2048; HT=2800; z=np.load('buhin.npz'); names=[str(a) for a in z['names']]; I=np.load(S+'f1/iro.npz'); K=np.load(S+'f1/katachi.npz'); H=np.load(S+'h5/yuki_head.npz'); km=np.load(S+'h5/kami.npz'); hm=np.load(S+'f1/himo.npz')
big=dict(head=2.1,eye=3.2,torso=1.1,slL=1.,slR=1.,pack=1.,legR=.8,legL=.8,hands=1.1,himo=.7,collar=.8,hood=.8,hair=.85,loose=.9)
at=xatlas.Atlas()
for n in names[:-1]: at.add_mesh((z[n+'_v']*big[n]).astype(np.float32),z[n+'_f'].astype(np.uint32),(z[n+'_n']).astype(np.float32))
co=xatlas.ChartOptions(); co.max_cost=3.; co.max_iterations=1; po=xatlas.PackOptions(); po.resolution=RES; po.padding=3; po.bilinear=True; po.create_image=False; at.generate(co,po); print('絵',at.width,at.height,at.atlas_count,'%.0fs'%(time.time()-t0))
P=[];N=[];F=[];UV=[];W=[];Wd=[];pt=[];LQ=[];n0=0
for i,n in enumerate(names):
    m,f,uv=at[i] if n!='loose' else (np.arange(len(z['LU'])),z['loose_f'],z['LU']); uv=uv/([2048,HT] if n=='loose' else [1,HT/2048]); P.append(z[n+'_v'][m]); N.append(z[n+'_n'][m]); W.append(z[n+'_W'][m]); Wd.append(z[n+'_w'][m]); F.append(f.astype(int)+n0); UV.append(uv); pt.append(np.full(len(m),i)); n0+=len(m); LQ.append(z['LK'][m] if n=='loose' else np.zeros((len(m),3)))
P,N,F,UV,W,Wd,pt=map(np.concatenate,(P,N,F,UV,W,Wd,pt)); print('点',len(P),'面',len(F))
assert names[-1]=='loose' and UV.max()<=1.001
fb,bc,_=raster(UV*[RES,HT],np.zeros(len(UV)),F,RES,HT)[:3]; m=fb>=0; f=F[fb[m]]; b=bc[m][...,None]; Q=(P[f]*b).sum(1); Nq=(N[f]*b).sum(1); Nq/=np.linalg.norm(Nq,axis=1,keepdims=True)+1e-9; pq=pt[f[:,0]]; Lq=(np.concatenate(LQ)[f]*b).sum(1); C=np.zeros((len(Q),3)); print('焼く点',len(Q),'%.0fs'%(time.time()-t0))
def near(V,c,q,k=4):
    d,j=cKDTree(V).query(q,k=k,workers=4); w=1/(d+.0004)**2; w/=w.sum(1,keepdims=True); return (c[j]*w[...,None]).sum(1)
def ura(V,c,w,q): # どの絵にも写っていない内がわは、同じ高さの外がわを鏡に写す
    e=near(V,np.c_[c,w],q); b=np.clip(((V[:,1]-V[:,1].min())/.012).astype(int),0,400); n_=np.bincount(b,minlength=402); mid=lambda k: np.bincount(b,V[:,k],402)/n_.clip(1); yb=V[:,1].min()+(np.arange(402)+.5)*.012; g=n_>0; cx=np.interp(q[:,1],yb[g],gaussian_filter(mid(0)[g],2)); m=q.copy(); m[:,0]=2*cx-m[:,0]; e2=near(V,np.c_[c,w],m); t=(np.clip(1-e[:,3]/.6,0,1)*np.clip(e2[:,3]/.5,0,1))[:,None]; return e[:,:3]*(1-t)+e2[:,:3]*t,e[:,3:]
px=np.c_[Q[:,0]/U+1000,(1.72-Q[:,1])/U,Q[:,2]/U]; at_=lambda im,x,y: np.stack([map_coordinates(im[...,k].astype(np.float32),[y,x],order=1,mode='nearest') for k in range(im.shape[2])],1)
lab=K['lab']
for i,n in enumerate(names):
    s=pq==i
    if not s.any(): continue
    q=Q[s]
    if n in('torso','slL','slR'):
        l=lab==('torso','slL','slR').index(n); e=near(I['body_v'][l],np.c_[I['body_c'],I['body_w']][l],q); c,cf=e[:,:3],e[:,3:]; c=c if n=='torso' else ura(I['body_v'][l],I['body_c'][l],I['body_w'][l],q)[0]
        if n=='torso':
            for vw,g in(('f',Nq[s][:,2]>0),('b',Nq[s][:,2]<=0)):
                im=cv2.imread(S+f'f1/c_{vw}.png')[...,::-1]/255.; hh=cv2.imread(S+f'f1/h_{vw}.png').astype(np.float32)[...,:1]/255.; sx,sy=im.shape[1]/820,im.shape[0]/950; x,y=(px[s][g,0]-640)*sx-.5,(px[s][g,1]-320)*sy-.5; ln=np.clip((abs(at_(hh,x,y)-.5)-.05)*6,0,.75); d_=at_(im,x,y); e_=at_(cv2.GaussianBlur(im,(0,0),9*sx),x,y); a=.30*(1-cf[g]); b0=c[g]*(1-a)+e_*a; c[g]=b0*(1-ln)+d_*ln
    elif n[:3]=='leg': sL=cKDTree(z[n+'_v']).query(I['legs_v'])[0]<=cKDTree(z[('legL' if n=='legR' else 'legR')+'_v']).query(I['legs_v'])[0]; c=ura(I['legs_v'][sL],I['legs_c'][sL],I['legs_w'][sL],q)[0]
    elif n in('hood','collar','pack','legR','legL','hands'): c=(lambda n_:near(I[n_+'_v'],I[n_+'_c'],q))('legs' if n[:3]=='leg' else n)
    elif n=='himo': c=near(hm['v'],hm['c'],q)
    elif n in('head','eye'):
        sk=cv2.imread(S+'h5/skin.png')[...,::-1]/255.; v,ff=H['v'],H['f']; uv=H['uv']; fc=np.vstack([v]+[(v[ff]*np.array(w)[None,:,None]).sum(1) for w in((.34,.33,.33),(.6,.2,.2),(.2,.6,.2),(.2,.2,.6))]); fu=np.vstack([uv]+[(uv[ff]*np.array(w)[None,:,None]).sum(1) for w in((.34,.33,.33),(.6,.2,.2),(.2,.6,.2),(.2,.2,.6))]); c=near(fc,at_(sk,fu[:,0]*2048-.5,(1-fu[:,1])*2048-.5),q)
        k=np.load('kao.npz'); im=cv2.imread('kao.png',-1).astype(np.float32)/255; l=(q-k['T'])@k['R']; x,y=(l[:,0]/.24+.5)*1600-.5,(.5-l[:,1]/.24)*1600-.5; e=at_(im,x,y); nz=(Nq[s]@k['R'])[:,2]; w=np.clip((nz-.25)/.3,0,1)*(e[:,3]>.98) if n=='head' else np.ones(len(q)); w=w*((l[:,2]>0)|(n=='eye')); c=c*(1-w[:,None])+e[:,2::-1]*w[:,None]
        # 設定画の顔の塗り（鼻すじ・頬・口・あごの影）を正面から写す。目のまわりは描いた方を残す
        rf=cv2.imread(S+'n9/R00_0.png')[...,::-1].astype(np.float32); r_,g_,b_=rf[...,0],rf[...,1],rf[...,2]; M=((r_>95)&(r_-b_>22)&(r_-g_>8)).astype(np.uint8); M[:60]=0; M[430:]=0; M[:,:900]=0; M[:,1130:]=0; nl,lb_,st_,_=cv2.connectedComponentsWithStats(cv2.morphologyEx(M,cv2.MORPH_OPEN,np.ones((3,3)))); M=(lb_==1+st_[1:,4].argmax()).astype(np.uint8); M=cv2.morphologyEx(M,cv2.MORPH_CLOSE,np.ones((25,25))); M=cv2.erode(M,np.ones((19,19))).astype(np.float32); fl=rf*M[...,None]; ww=M.copy(); out=rf.copy()
        done=M>.5
        for sg in(4,10,25,60):
            a_=cv2.GaussianBlur(fl,(0,0),sg)/(cv2.GaussianBlur(ww,(0,0),sg)[...,None]+1e-4); gg=(~done)&(cv2.GaussianBlur(ww,(0,0),sg)>.03); out[gg]=a_[gg]; done|=gg
        soft=cv2.GaussianBlur(out,(0,0),1.2); u_,v_=q[:,0]/U+1000,(1.72-q[:,1])/U; lw=at_(cv2.GaussianBlur(out,(0,0),9),u_,v_)/255; rc=at_(soft,u_,v_)/255; lf=np.clip(1+.55*np.clip((1000-u_)/14,0,1)[:,None]*np.array([.35,.55,.6]),1,1.4)*np.clip(np.array([.74,.50,.40])/(lw+1e-3),1,1.75); rc=rc*lf**.8; dn=at_((done*1.)[...,None].astype(np.float32),u_,v_)[:,0]; mm=at_(M[...,None],u_,v_)[:,0]
        ez=np.zeros(len(q))
        for j in(0,1):
            g=H['g'][j]/np.linalg.norm(H['g'][j]); o=(H['C'][j]+g*float(H['r'])-k['T'])@k['R']; ez=np.maximum(ez,np.clip(1.9-1.0*np.sqrt(((l[:,0]-o[0])/.0165)**2+((l[:,1]-o[1]-.0015)/.0085)**2),0,1))
        ref=mm>.9; ref&=(ez<.01)&(nz>.6); gain=(rc[ref].mean(0)/c[ref].mean(0)) if ref.any() else 1; print('顔 写す点',ref.sum(),'色の比',np.round(gain,2)); sk_=np.clip((c[:,0]-c[:,2]-.08)/.1,0,1)*(n=='head'); own=c*(1+(gain-1)*sk_[:,None]); wf=np.clip((nz-.15)/.35,0,1)*dn*(1-np.clip((966-u_)/20,0,1)*np.clip((v_-238)/14,0,1))*(1-ez)*np.clip((.075-(k['T'][1]-q[:,1]-.0))/.01,0,1)*(l[:,2]>-.03)*(n=='head')*sk_; c=own*(1-wf[:,None])+rc*wf[:,None]
        if n=='eye': # 目の光
            c=c*.86
            for j in(0,1):
                g=H['g'][j]/np.linalg.norm(H['g'][j]); o=(H['C'][j]+g*float(H['r'])-k['T'])@k['R']; d=np.hypot(l[:,0]-o[0]+.0030,(l[:,1]-o[1]-.0034)); d2=np.hypot(l[:,0]-o[0]-.0032,(l[:,1]-o[1]+.0036)); c+=(np.clip((.0024-d)/.0008,0,1)*.95+np.clip((.0022-d2)/.0018,0,1)*.16)[:,None]
    elif n in('hair','loose'):
        pk=np.clip((1.25-q[:,1])/.45,0,1)[:,None]; c=np.array([.93,.925,.955])*(1-pk)+np.array([.965,.865,.94])*pk; det=np.ones(len(q))
        if n=='hair': c=c*(1-(.17*(1-np.clip((q[:,1]-1.42)/.08,0,1)))[:,None]*[1,1.08,.85])
        else:
            lk=Lq[s]; sd=np.round(lk[:,0]).astype(int); rnd=lambda k_:np.modf(np.abs(np.sin(sd*12.9898+k_*78.233)*43758.5453))[0]; T_=np.random.default_rng(7).normal(0,1,(4096,2))
            def nz(u,k_): x=(u+rnd(k_)*900)%4095; i0=x.astype(int); fr=x-i0; fr=fr*fr*(3-2*fr); return T_[i0,k_%2]*(1-fr)+T_[i0+1,k_%2]*fr
            u=lk[:,1]+.0012*np.sin(lk[:,2]*7+rnd(3)*6); st=.55*nz(u/.0021,0)+.45*nz(u/.0009,1)+.25*nz(u/.0021+lk[:,2]*2.5,2); w0=np.interp(lk[:,2],[0,.2,.7,1],[.6,1,1,.3])*.012; ed=np.clip(np.abs(lk[:,1])/w0,0,1)**3; det=(1+.115*st.clip(-1.8,1.5))*(1-.22*ed)*(.95+.09*rnd(5))
        # 設定画の髪を、見えている向きから写す
        A=np.zeros((len(q),3)); w_=np.zeros(len(q)); al=np.arange(len(P))
        for v_,(fx,ax,sg) in enumerate([(lambda p:p[:,0]/U+1000,2,1),(lambda p:p[:,2]/U+944,0,-1),(lambda p:830-p[:,0]/U,2,-1),(lambda p:701-p[:,2]/U,0,1)]):
            im=cv2.imread(S+f'n9/R00_{v_}.png').astype(np.float32); mn,mx=im.min(2),im.max(2); r_,g_,b_=im[...,2],im[...,1],im[...,0]; ok=(((mn>105)&(mx-mn<110))|((r_>150)&(b_>125)&(g_>95)))&~((r_-b_)>25); hz=gaussian_filter(ok.astype(np.float32),2.5); wg=ok.astype(np.float32); im=im if n=='hair' else cv2.GaussianBlur(im*wg[...,None],(0,0),5)/(cv2.GaussianBlur(wg,(0,0),5)[...,None]+1e-3); p2=np.stack([fx(P),(1.72-P[:,1])/U],1); dp=P[:,ax]*sg; zb=np.maximum(raster(p2,dp,F,2000,2400)[2],raster(p2,dp,F[:,::-1],2000,2400)[2]); p=np.stack([fx(q),(1.72-q[:,1])/U],1); sm=lambda a: map_coordinates(a,[p[:,1],p[:,0]],order=1,mode='nearest'); vis=np.clip(1-(sm(zb)-q[:,ax]*sg-.006)/.008,0,1); w=np.clip(Nq[s][:,ax]*sg,0,1)**3*vis*np.clip(sm(hz)*2-1,0,1); A+=w[:,None]*np.stack([sm(im[...,k]) for k in(2,1,0)],1)/255; w_+=w
        a=np.clip(w_/.25,0,1)[:,None]*.85; print('髪 写した割合',a.mean().round(2)); A=A/(w_[:,None]+1e-6); mA=A.mean(1,keepdims=True); sa=np.ptp(A,axis=1)[:,None]; A=mA+(A-mA)*np.minimum(1,.13/(sa+1e-3)); kk=(.55 if n=='loose' else .9); c=(c*(1-kk*a)+kk*a*A)*det[:,None]
    C[s]=c
im=np.zeros((HT,RES,3),np.float32); im[m]=C.clip(0,1); fil=m.astype(np.float32)
for sg in(1,2,4,8,20): # 縁の外へ色をのばす
    a=cv2.GaussianBlur(im*fil[...,None],(0,0),sg); w=cv2.GaussianBlur(fil,(0,0),sg); g=(fil<.5)&(w>.01); im[g]=a[g]/w[g][:,None]; fil[g]=1
cv2.imwrite('col.png',(im[...,::-1]*255).round().astype(np.uint8)); print('%.0fs'%(time.time()-t0))
# 書き出し
o=np.argsort(-W,1)[:,:4]; w4=np.take_along_axis(W,o,1); w4/=w4.sum(1,keepdims=True); n=len(P); r=float(H['r']); eye=[]
for c_,g in zip(H['C'],H['g']): e=c_+g/np.linalg.norm(g)*r; eye.append([round(float(a),4) for a in e])
eye.sort(); sl=(eye[1][1]-eye[0][1])/(eye[1][0]-eye[0][0]); hp=np.where((pt==names.index('head'))&(N[:,2]>.2))[0]; lid=[]
for e in eye:
    j=hp[cKDTree(P[hp]).query(np.array(e)+[0,.019,.002],k=12)[1]]; t=(UV[j]*[RES,HT]).astype(int); lid.append([round(float(a),3) for a in np.median(im[t[:,1],t[:,0]],0)]+[round(float(sl),3)])
hd=dict(v=n,i=int(F.size),bind=json.loads(str(z['bind'])),px=[1,1,0],uv=1,eye=eye,lid=lid,er=.0225); print(hd['eye'],lid)
q=np.zeros(n,dtype=[('p','<i2',3),('n','i1',3),('s','u1'),('k','u1',4),('w','u1',4),('a','u1'),('z','u1')]); assert abs(P).max()<2 and n<65536,n; q['p']=np.round(P/2*32767); q['n']=np.round(N*127); q['s']=128; w=np.round(w4*255).astype(int); w[:,0]+=255-w.sum(1); q['k']=o; q['w']=w; q['a']=np.round(Wd.clip(0,1)*255)
h=json.dumps(hd).encode(); h+=b' '*(-len(h)%4); ix=F.astype('<u2').tobytes(); ix+=b'\0'*(-len(ix)%4); by=np.uint32(len(h)).tobytes()+h+zlib.compress(q.tobytes()+ix+np.round(UV.clip(0,1)*65535).astype('<u2').tobytes(),9); open('yuki.bin','wb').write(by); Image.fromarray((im*255).round().astype(np.uint8)).save('yuki.webp',quality=88,method=5); np.savez('low.npz',P=P,N=N,F=F,uv=UV,W=W,pt=pt); print('KB',len(by)//1024)
