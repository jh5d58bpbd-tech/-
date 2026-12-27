# ゲーム用の bin と webp へ書き出す。まぶたの色は、焼いた絵の目の上から取る
import sys,json,zlib,pickle; from ko import *; from spec import SP; from PIL import Image
from scipy.spatial import cKDTree
k=sys.argv[1]; dst=sys.argv[2]; c=SP[k]; z=np.load(D+f'low_{k}.npz'); P,N,F,uv,W,K,wind,part=[z[a] for a in('P','N','F','uv','W','K','wind','part')]; names=[str(a) for a in z['names']]; tx=cv2.imread(D+f'col_{k}.png')
E=pickle.load(open(D+f'vol_{k}.pkl','rb'))['EYE']; print('目',E); n=len(P); hd={'v':n,'i':int(F.size),'bind':json.loads(str(z['bind'])),'px':[1,1,0],'uv':1}
TW_=pickle.load(open(D+f'vol_{k}.pkl','rb')).get('TW')
if TW_: hd['turn']=round(TW_['th'],4)
if 'splay' in c: hd['splay']=round(float(np.radians(c['splay'])),4)
if E is not None and len(E)==2 and not c.get('noblink'):
    hv=np.where(part==names.index('head'))[0]; hv=hv[N[hv,2]>.3]; u=1.72/2400; o=[]
    for a,b in E: q=np.array([(a-float(c['c'][0]))*u,(2400-b)*u]); o.append([*q,float(P[hv[cKDTree(P[hv][:,:2]).query(q,k=4)[1]],2].mean())])
    E=o; E.sort(key=lambda e:e[0]); hp=np.where(part==names.index('head'))[0]; lid=[]
    for e in E:
        q=np.array(e[:3])+[0,.0165,.004]; fr=hp[N[hp,2]>.2]; d,i=cKDTree(P[fr]).query(q,k=10); t=uv[fr[i]]*tx.shape[0]; s=np.median([tx[min(int(b),tx.shape[0]-1),min(int(a),tx.shape[1]-1)] for a,b in t],axis=0)[::-1]/255; lid.append([round(float(v),3) for v in s]+[c.get('tilt',(0,0))[len(lid)]])
    hd["eye"]=[[round(float(v),4) for v in e[:3]] for e in E]; hd['lid']=lid; hd['er']=c.get('er',.0215); print('まぶた',lid)
if 'eyes' in c: hd['eye']=c['eyes']
if 'scale' in c: P=P*c['scale']; hd['bind']={a_:[round(t*c['scale'],4) for t in b_] for a_,b_ in hd['bind'].items()}
q=np.zeros(n,dtype=[('p','<i2',3),('n','i1',3),('s','u1'),('k','u1',4),('w','u1',4),('a','u1'),('z','u1')]); assert abs(P).max()<2,abs(P).max()
q['p']=np.round(P/2*32767); q['n']=np.round(N*127); q['s']=128; w=np.round(W*255).astype(int); w[:,0]+=255-w.sum(1); q['k']=K; q['w']=w; q['a']=np.round(wind.clip(0,1)*255)
h=json.dumps(hd).encode(); h+=b' '*(-len(h)%4); ix=F.astype('<u2').tobytes(); ix+=b'\0'*(-len(ix)%4)
b=np.uint32(len(h)).tobytes()+h+zlib.compress(q.tobytes()+ix+np.round(uv.clip(0,1)*65535).astype('<u2').tobytes(),9); open(f"{dst}/{c['id']}.bin",'wb').write(b); Image.fromarray(tx[...,::-1]).save(f"{dst}/{c['id']}.webp",quality=88,method=5); print(c['id'],'点',n,'面',len(F),'KB',len(b)//1024)
