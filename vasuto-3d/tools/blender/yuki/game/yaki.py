# 一枚の絵へ展開して色を焼く → col.png / low_yuki.npz、さらにゲームの bin/webp
import sys,json,zlib,numpy as np,cv2,xatlas,time; from scipy.spatial import cKDTree; from scipy.ndimage import map_coordinates,gaussian_filter
S=__import__('os').environ['YUKI_WORK'].rstrip('/')+'/'; sys.path.insert(0,S+'h5'); from ko import raster,vnorm; from PIL import Image
t0=time.time(); U=1.72/2400; RES=3072; HT=3840; BO=RES+4; z=np.load('buhin.npz'); names=[str(a) for a in z['names']]; I=np.load(S+'f1/iro.npz'); K=np.load(S+'f1/katachi.npz'); H=__import__('kubi').atama(S+'h5/yuki_head.npz'); hm=np.load(S+'f1/himo.npz')
big=dict(head=2.1,eye=3.2,torso=1.1,slL=1.,slR=1.,pack=1.,legR=1.,legL=1.,bootR=1.25,bootL=1.25,hands=1.5,himo=.7,collar=.8,hood=.8,hair=.85,loose=.9)
at=xatlas.Atlas()
for n in names[:-1]: at.add_mesh((z[n+'_v']*big[n]).astype(np.float32),z[n+'_f'].astype(np.uint32),(z[n+'_n']).astype(np.float32))
co=xatlas.ChartOptions(); co.max_cost=3.; co.max_iterations=1; po=xatlas.PackOptions(); po.resolution=2048; po.padding=3; po.bilinear=True; po.create_image=False; at.generate(co,po); print('絵',at.width,at.height,at.atlas_count,'%.0fs'%(time.time()-t0))
P=[];N=[];F=[];UV=[];W=[];Wd=[];pt=[];LQ=[];n0=0
for i,n in enumerate(names):
    m,f,uv=at[i] if n!='loose' else (np.arange(len(z['LU'])),z['loose_f'],z['LU']); uv=uv/([RES,HT] if n=='loose' else [1,HT/RES]); P.append(z[n+'_v'][m]); N.append(z[n+'_n'][m]); W.append(z[n+'_W'][m]); Wd.append(z[n+'_w'][m]); F.append(f.astype(int)+n0); UV.append(uv); pt.append(np.full(len(m),i)); n0+=len(m); 0
P,N,F,UV,W,Wd,pt=map(np.concatenate,(P,N,F,UV,W,Wd,pt)); print('点',len(P),'面',len(F))
assert names[-1]=='loose' and UV.max()<=1.001
fb,bc,_=raster(UV*[RES,HT],np.zeros(len(UV)),F,RES,HT)[:3]; m=fb>=0; f=F[fb[m]]; b=bc[m][...,None]; Q=(P[f]*b).sum(1); Nq=(N[f]*b).sum(1); Nq/=np.linalg.norm(Nq,axis=1,keepdims=True)+1e-9; pq=pt[f[:,0]]; C=np.zeros((len(Q),3)); print('焼く点',len(Q),'%.0fs'%(time.time()-t0))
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
    J_=__import__('jika')
    if n in('torso','slL','slR'):
        l=lab==('torso','slL','slR').index(n); e=near(I['body_v'][l],np.c_[I['body_c'],I['body_w']][l],q); c,cf=e[:,:3],e[:,3:]; b_=I['body_v'][l]; c=J_.utsusu(q,b_,I['body_wv'][l],I['body_mx'][l],I['body_w'][l],c,ke=1)[0] if n=='torso' else ura(I['body_v'][l],I['body_c'][l],I['body_w'][l],q)[0]
        c=(__import__('sode').sode(q,Nq[s],n[2],z['slL_v'],z['slR_v'],c) if n!='torso' else __import__('sode').waki(q,Nq[s],z['torso_v'],c))
        if n=='torso':
            for vw,g in(('f',Nq[s][:,2]>0),('b',Nq[s][:,2]<=0)):
                im=cv2.imread(S+f'f1/c_{vw}.png')[...,::-1]/255.; hh=cv2.imread(S+f'f1/h_{vw}.png').astype(np.float32)[...,:1]/255.; sx,sy=im.shape[1]/820,im.shape[0]/950; x,y=(px[s][g,0]-640)*sx-.5,(px[s][g,1]-320)*sy-.5; hq=at_(hh,x,y); ln=(1-np.clip((cf[g]-.35)/.4,0,1))*np.clip((abs(hq-.5)-.05)*6,0,.75)*np.where(hq<.5,.50,.62)*np.clip((abs(Nq[s][g,2:])-.45)/.25,0,1); d_=at_(im,x,y); e_=at_(cv2.GaussianBlur(im,(0,0),9*sx),x,y); a=.30*(1-cf[g]); b0=c[g]*(1-a)+e_*a; c[g]=b0*(1-ln)+d_*ln
            c=J_.mune(q,Nq[s],c)
            c=__import__('sode').waki2(q,Nq[s],z['torso_v'],c)
    elif n[:4]=='boot': c=__import__('kutsu').iro(q,Nq[s],n[4])
    elif n[:3]=='leg': c=__import__('ashi').iro(q,Nq[s],n[3])
    elif n=='hands': c=__import__('te').iro(q,Nq[s],z['slL_v'],z['slR_v'])
    elif n in('hood','collar','pack'):
        c=(lambda n_:near(I[n_+'_v'],I[n_+'_c'],q))('legs' if n[:3]=='leg' else n)
        c=J_.utsusu(q,I[n+'_v'],I[n+'_wv'],I[n+'_mx'],I[n+'_w'],c)[0]
        if n=='pack': c=__import__('sode').kaban(q,Nq[s],z['pack_v'],c)
    elif n=='himo': # 設定画の左の肩ひもの絵を、左右の帯へ写す
        c=near(hm['v'],hm['c'],q); rf=cv2.imread(S+'n9/R00_0.png')[...,::-1].astype(np.float32)/255; ry=np.array([421,462,513,564,615,667,718,751]); ra=np.array([1200,1174,1157,1159,1164,1174,1181,1184]); rb=np.array([1252,1225,1202,1199,1195,1203,1206,1209])
        hx,hy,hz=hm['v'][:,0]/U,(1.72-hm['v'][:,1])/U,hm['v'][:,2]/U; qx,qy,qz=q[:,0]/U,(1.72-q[:,1])/U,q[:,2]/U
        for sg in(1,-1):
            m_=(hx*sg>0)&(hz>20); ys=np.arange(380,900,10); lo_=[];hi_=[];yk=[]
            for y_ in ys:
                b_=m_&(abs(hy-y_)<14)
                if b_.sum()>4: a_=np.abs(hx[b_]); lo_.append(np.percentile(a_,3)); hi_.append(np.percentile(a_,97)); yk.append(y_)
            if not yk: continue
            t_=(np.abs(qx)-np.interp(qy,yk,lo_))/(np.interp(qy,yk,hi_)-np.interp(qy,yk,lo_)+1e-6); yy=np.clip(qy,421,749); xx=np.interp(yy,ry,ra)+(np.interp(yy,ry,rb)-np.interp(yy,ry,ra))*np.clip(t_,.17,.86); s_=(qx*sg>0)&(qz>20); cc_=at_(rf,xx,yy); cc_[qy>751]*=np.clip(1-(qy[qy>751]-751)/12,.0,1)[:,None]*.8+.2; c[s_]=cc_[s_]
    elif n in('head','eye'):
        sk=cv2.imread(S+'h5/skin.png')[...,::-1]/255.; v,ff=H['v'],H['f']; uv=H['uv']; fc=np.vstack([v]+[(v[ff]*np.array(w)[None,:,None]).sum(1) for w in((.34,.33,.33),(.6,.2,.2),(.2,.6,.2),(.2,.2,.6))]); fu=np.vstack([uv]+[(uv[ff]*np.array(w)[None,:,None]).sum(1) for w in((.34,.33,.33),(.6,.2,.2),(.2,.6,.2),(.2,.2,.6))]); c=near(fc,at_(sk,fu[:,0]*2048-.5,(1-fu[:,1])*2048-.5),q)
        k=np.load('kao.npz'); im=cv2.imread('kao.png',-1).astype(np.float32)/255; bw=np.zeros(im.shape[:2],np.float32); bw[300:520,360:780]=1; bw=cv2.GaussianBlur(bw,(0,0),14)[...,None]; im[...,:3]=im[...,:3]*(1-bw)+(cv2.GaussianBlur(im[...,:3],(0,0),5)*.8+cv2.GaussianBlur(im[...,:3],(0,0),25)*.2)*bw; l=(q-k['T'])@k['R']; x,y=(l[:,0]/.24+.5)*1600-.5,(.5-l[:,1]/.24)*1600-.5; e=at_(im,x,y); nz=(Nq[s]@k['R'])[:,2]; w=np.clip((nz-.25)/.3,0,1)*(e[:,3]>.98) if n=='head' else np.ones(len(q)); w=w*((l[:,2]>0)|(n=='eye')); c=c*(1-w[:,None])+e[:,2::-1]*w[:,None]
        # 設定画の顔の塗り（鼻すじ・頬・口・あごの影）を正面から写す。目のまわりは描いた方を残す
        rf=cv2.imread(S+'n9/R00_0.png')[...,::-1].astype(np.float32); r_,g_,b_=rf[...,0],rf[...,1],rf[...,2]; M=((r_>95)&(r_-b_>22)&(r_-g_>8)).astype(np.uint8); M[:60]=0; M[430:]=0; M[:,:900]=0; M[:,1130:]=0; nl,lb_,st_,_=cv2.connectedComponentsWithStats(cv2.morphologyEx(M,cv2.MORPH_OPEN,np.ones((3,3)))); M=(lb_==1+st_[1:,4].argmax()).astype(np.uint8); M=cv2.morphologyEx(M,cv2.MORPH_CLOSE,np.ones((25,25))); M=cv2.erode(M,np.ones((19,19))).astype(np.float32); fl=rf*M[...,None]; ww=M.copy(); out=rf.copy()
        done=M>.5
        for sg in(4,10,25,60):
            a_=cv2.GaussianBlur(fl,(0,0),sg)/(cv2.GaussianBlur(ww,(0,0),sg)[...,None]+1e-4); gg=(~done)&(cv2.GaussianBlur(ww,(0,0),sg)>.03); out[gg]=a_[gg]; done|=gg
        soft=out; u_,v_=q[:,0]/U+1000,(1.72-q[:,1])/U; lw=at_(cv2.GaussianBlur(out,(0,0),9),u_,v_)/255; rc=at_(soft,u_,v_)/255; lf=np.clip(1+.55*np.clip((1000-u_)/14,0,1)[:,None]*np.array([.35,.55,.6]),1,1.4)*np.clip(np.array([.74,.50,.40])/(lw+1e-3),1,1.75); rc=rc*lf**.8; dn=at_((done*1.)[...,None].astype(np.float32),u_,v_)[:,0]; mm=at_(M[...,None],u_,v_)[:,0]
        ez=np.zeros(len(q))
        for j in(0,1):
            g=H['g'][j]/np.linalg.norm(H['g'][j]); o=(H['C'][j]+g*float(H['r'])-k['T'])@k['R']; ez=np.maximum(ez,np.clip(1.9-1.0*np.sqrt(((l[:,0]-o[0])/.0165)**2+((l[:,1]-o[1]-.0015)/.0085)**2),0,1))
        ref=mm>.9; ref&=(ez<.01)&(nz>.6); gain=(rc[ref].mean(0)/c[ref].mean(0)) if ref.any() else 1; print('顔 写す点',ref.sum(),'色の比',np.round(gain,2)); sk_=np.clip((c[:,0]-c[:,2]-.08)/.1,0,1)*(n=='head'); own=c*(1+(gain-1)*sk_[:,None]); nz_=np.maximum(np.clip((nz-.15)/.35,0,1),np.clip((.082-abs(l[:,0]))/.02,0,1)*np.clip((l[:,2]-.0)/.02,0,1)*np.clip((nz+.55)/.3,0,1)); wf=nz_*dn*np.clip((v_-132-70*np.clip((1020-u_)/70,0,1))/34,0,1)*(1-np.clip((966-u_)/20,0,1)*np.clip((v_-238)/14,0,1))*(1-ez)*np.clip((.075-(k['T'][1]-q[:,1]-.0))/.01,0,1)*(l[:,2]>-.03)*(n=='head')*sk_; c=own*(1-wf[:,None])+rc*wf[:,None]
        mk=cv2.imread('me.png',-1).astype(np.float32)/255; e2=at_(mk,x,y); w2=(e2[:,3]*(np.clip((nz-.05)/.25,0,1)*(l[:,2]>0) if n=='head' else 1))[:,None]; w2=np.where((ez>.5)[:,None]&(l[:,2]>0)[:,None],np.maximum(w2,e2[:,3:]),w2); c=c*(1-w2)+e2[:,2::-1]*w2; ez=np.maximum(ez,w2[:,0])
        if n=='head': # 髪の下の地肌は、髪の影の色
            hv_=H['v']; hu=H['uv']; sc=sk[((1-hu[:,1])*2047).astype(int).clip(0,2047),(hu[:,0]*2047).astype(int).clip(0,2047)]; sp_=((sc[:,0]-sc[:,2])<.10)&(hv_[:,1]>1.72-262*U)&~(H['ear']>.3); da=cKDTree(hv_[sp_]).query(q)[0]; db=cKDTree(hv_[~sp_]).query(q)[0]; g_=(np.clip((db-da)/.006+.5,0,1)*np.clip(1-near(H['v'],H['ear'][:,None],q)[:,0]*4,0,1))[:,None]; y_e,z_e=(1.72-q[:,1])/U,q[:,2]/U; g_=np.maximum(g_,(np.clip((186-y_e)/8,0,1)*np.clip((92-z_e)/10,0,1)*(q[:,0]>.05)*np.clip(1-near(H['v'],H['ear'][:,None],q)[:,0]*4,0,1))[:,None]); c=c*(1-g_)+np.array([.87,.85,.89])*g_
        if n=='head': # 耳は肌の色で塗り、くぼみだけ赤く沈める
            E_=np.clip(near(H['v'],H['ear'][:,None],q)[:,0]*2.2-.3,0,1)[:,None]; g0=np.clip(np.abs(Nq[s][:,0])*np.sign(Nq[s][:,0]*q[:,0])*.8+Nq[s][:,2]*.45+.25,0,1)[:,None]; c=c*(1-E_)+(np.array([.80,.44,.36])*(1-g0)+np.array([.96,.70,.60])*g0)*E_
        if n=='head': # 髪が落とす影と、あごの下・首の影
            dl=cKDTree(z['loose_v']).query(q,workers=4)[0]; yy,zz=(1.72-q[:,1])/U,q[:,2]/U; nk_=np.clip((yy-262)/60,0,1)*np.clip((70-zz)/60,0,1); un=np.clip(-Nq[s][:,1]-.15,0,1)*np.clip((yy-300)/30,0,1); sg_=np.clip((db-da)/.006+.5,0,1); a_=np.clip(.34*np.exp(-(dl/.007)**2)*(1-ez)+.62*nk_+.7*un,0,.72)[:,None]*(1-sg_[:,None]*.75); c=c*(1-a_+a_*np.array([.66,.46,.47]))
    elif n=='loose': continue
    C[s]=c
im=np.zeros((HT,RES,3),np.float32); im[m]=C.clip(0,1); fil=m.astype(np.float32)
for sg in(1,2,4,8,20): # 縁の外へ色をのばす
    a=cv2.GaussianBlur(im*fil[...,None],(0,0),sg); w=cv2.GaussianBlur(fil,(0,0),sg); g=(fil<.5)&(w>.01); im[g]=a[g]/w[g][:,None]; fil[g]=1
# 毛の帯：一本ずつ描いて、毛先は細くほどく
rg=np.random.default_rng(9); AL=np.ones((HT,RES),np.float32); AL[BO:]=0; NS=12; SW=RES//NS; q2=3; hh=744
im[BO:]=[.80,.79,.83]
for k_ in range(NS):
    y_=(np.arange(hh)/(hh-1))[:,None]; X_=((np.arange(SW)+.5)/SW)[None]; thin_=k_>=NS-2; und=k_<4; lum=np.full((hh,SW),.80,np.float32); al=np.zeros((hh,SW),np.float32); nl=5 if thin_ else (1 if k_%3 else 2)
    base=np.sort(np.linspace(.13,.87,nl+2)[1:-1]+rg.normal(0,.03,nl)); hub=.5+rg.normal(0,.10); od=rg.permutation(nl)
    for e in list(od)+([] if thin_ or k_%3 else [None]):
        thr=e is None; x0=rg.uniform(.08,.92) if thr else base[e]; ln_=rg.uniform(.90,.995) if not thr else rg.uniform(.70,.90); w0=(.026 if thin_ else .012) if (thr or thin_) else rg.uniform(.80,.95)/nl; tt=np.clip(y_/ln_,0,1); g_=.86*tt**1.9 if not thin_ else .15*tt; cx=x0*(1-g_)+hub*g_+.035*np.sin(tt*rg.uniform(4,7)+rg.uniform(0,6))*tt; hw_=w0*(1-tt**3.4)**.9*(1+.25*(1-tt))+1e-4
        u_=(X_-cx)/hw_; ng_=np.interp(np.arange(80)/8.,np.arange(11),rg.random(11)); fi=np.interp(np.clip(u_*.5+.5,0,1).ravel(),np.linspace(0,1,46),rg.normal(0,1,46)).reshape(u_.shape); fw=np.interp(np.clip(u_*.5+.5,0,1).ravel(),np.linspace(0,1,9),rg.normal(0,1,9)).reshape(u_.shape); a_=np.clip((1-np.abs(u_))*hw_*SW/1.3+.12,0,1)*(tt<1)
        L_=(.965 if not thr else rg.choice([.80,1.0]))-(0 if thr else (.16+.14*np.clip((tt-.3)/.4,0,1))*np.abs(u_)**2.4)+(.030*fi+.035*fw)*(not thr); lum=lum*(1-a_)+L_*a_; al=np.maximum(al,a_)
    top_=np.clip(1-y_/.30,0,1); al=al if thin_ else np.maximum(al,np.clip(top_*3,0,1)*(np.abs(X_-.5)<.46)); dk_=.90+.028*k_ if und else 1.; rt_=np.clip(1-(y_-.10)/.30,0,1); lum=((lum*(1-rt_*.72)+.90*rt_*.72)*(1-(1-dk_)*(1-rt_))).clip(0,1.03); a2=al; f_=cv2.GaussianBlur(lum*a2,(0,0),6)/(cv2.GaussianBlur(a2,(0,0),6)+1e-3); lo_=np.where(a2>.3,lum,np.maximum(f_,.84)); x0=k_*SW; im[BO+4:BO+4+hh,x0:x0+SW]=lo_[...,None]; AL[BO+4:BO+4+hh,x0:x0+SW]=a2
im[BO+4:BO+38,RES-36:RES-2]=[.88,.87,.91]; AL[BO+4:BO+38,RES-36:RES-2]=1
y_=np.linspace(0,1,hh)[:,None]; r3=np.random.default_rng(14); fb_=np.stack([np.interp(np.arange(SW),np.linspace(0,SW,n_),r3.normal(size=n_)) for n_ in(9,26,80)]).T@np.array([.020,.022,.014]); x_=np.linspace(-1,1,SW)[None] # 房の絵：抜きなし、流れる筋だけ
l_=(.955+fb_[None]*(1+.6*y_)-.10*np.abs(x_)**3).clip(.70,1.03).astype(np.float32); im[BO+4:BO+4+hh,11*SW:12*SW]=cv2.GaussianBlur(l_,(0,0),.8)[...,None]; AL[BO+4:BO+4+hh,11*SW:12*SW]=1
cv2.imwrite('kami_e.png',np.dstack([im[BO:,:,::-1]*255,AL[BO:]*255]).astype(np.uint8))
cv2.imwrite('col.png',(im[...,::-1]*255).round().astype(np.uint8)); print('%.0fs'%(time.time()-t0))
# 書き出し
o=np.argsort(-W,1)[:,:4]; w4=np.take_along_axis(W,o,1); w4/=w4.sum(1,keepdims=True); n=len(P); r=float(H['r']); eye=[]
for c_,g in zip(H['C'],H['g']): e=c_+g/np.linalg.norm(g)*r; eye.append([round(float(a),4) for a in e])
eye.sort(); sl=(eye[1][1]-eye[0][1])/(eye[1][0]-eye[0][0]); hp=np.where((pt==names.index('head'))&(N[:,2]>.2))[0]; lid=[]
for e in eye:
    j=hp[cKDTree(P[hp]).query(np.array(e)+[0,.019,.002],k=12)[1]]; t=(UV[j]*[RES,HT]).astype(int); lid.append([round(float(a),3) for a in np.median(im[t[:,1],t[:,0]],0)]+[round(float(sl)+(-.27 if e is eye[0] else .25),3)])
hd=dict(v=n,i=int(F.size),bind=json.loads(str(z['bind'])),px=[1,1,0],uv=1,eye=eye,lid=lid,er=.0225); print(hd['eye'],lid)
q=np.zeros(n,dtype=[('p','<i2',3),('n','i1',3),('s','u1'),('k','u1',4),('w','u1',4),('a','u1'),('z','u1')]); assert abs(P).max()<2,n; q['p']=np.round(P/2*32767); q['n']=np.round(N*127); q['s']=128; q['s'][pt==names.index('loose')]=np.round(z['shd']*128).clip(60,200); w=np.round(w4*255).astype(int); w[:,0]+=255-w.sum(1); q['k']=o; q['w']=w; rk_=np.zeros(n); rk_[pt==names.index('loose')]=z['rk']; q['z']=np.where(pt==names.index('loose'),2,0)+4*np.round(rk_*63).astype(int); q['a']=np.round(Wd.clip(0,1)*255)
h=json.dumps(hd).encode(); h+=b' '*(-len(h)%4); ix=F.astype('<u2' if n<65536 else '<u4').tobytes(); ix+=b'\0'*(-len(ix)%4); by=np.uint32(len(h)).tobytes()+h+zlib.compress(q.tobytes()+ix+np.round(UV.clip(0,1)*65535).astype('<u2').tobytes(),9); open('yuki.bin','wb').write(by); Image.fromarray(np.dstack([im.clip(0,1)*255,AL.clip(0,1)*255]).round().astype(np.uint8),'RGBA').save('yuki.webp',quality=88,alpha_quality=90,method=5,exact=True); np.savez('low.npz',P=P,N=N,F=F,uv=UV,W=W,pt=pt); print('KB',len(by)//1024)
