# 奥行きを、傾いた四角の集まりに置きかえる。平らな面は大きく、ふちは細かく
import sys,zlib,cv2,numpy as np; sys.path.insert(0,'.'); from paint import *
W,H,F=2048,1280,1150.
def go(k,save=None):
    c=exr(f'r/z{k}.exr'); z=c[[q for q in c if q.endswith('Depth.Z')][0]]; ok=(z<900)&(z>.02); s=np.where(ok,1/np.clip(z,.02,1e9),0).astype(np.float64)
    done=np.zeros((H,W),bool); Q=[]; b=64
    e=np.zeros((H,W),np.float32)
    for dx,dy in((1,0),(0,1),(-1,0),(0,-1)): r=np.roll(s,(dy,dx),(0,1)); e=np.maximum(e,((r-s)*F*2.5>5)|((r>0)&(s==0)))   # となりが手前にある画素
    near=cv2.dilate(e.astype(np.uint8),np.ones((3,3)))
    while b>=2:
        h,w=H//b,W//b; S=s.reshape(h,b,w,b).transpose(0,2,1,3); O=ok.reshape(h,b,w,b).transpose(0,2,1,3); D=done.reshape(h,b,w,b).transpose(0,2,1,3)[:,:,0,0]
        g=(np.arange(b)-(b-1)/2); X=g[None,:]; Y=g[:,None]; n=(g*g).sum()*b; m=S.mean((2,3)); ax=(S*X).sum((2,3))/n; ay=(S*Y).sum((2,3))/n
        err=np.abs(S-(m[...,None,None]+ax[...,None,None]*X+ay[...,None,None]*Y)).max((2,3)); al=O.all((2,3)); an=O.any((2,3)); tol={64:1.0,32:1.0,16:1.1,8:2.6,4:11.0,2:0}[b]/(F*2.5)
        st=np.maximum(np.abs(ax),np.abs(ay))*b*F*2.5
        if b>2: t=al&(err<tol)&~D&((b>4)|(st<14))
        else:
            t=an&~D; mx=S.max((2,3)); bad=(err*F*2.5>3)|(st>9); m=np.where(bad|~al,mx,m); ax=np.where(bad|~al,0,ax); ay=np.where(bad|~al,0,ay)
        N=near.reshape(h,b,w,b).transpose(0,2,1,3).max((2,3)); y,x=np.where(t); Q.append(np.stack([x*b,y*b,np.full(len(x),b),np.where(N[t]>0,0,1),m[t],ax[t],ay[t]],1)); print(b,t.sum(),end=' ')
        T=np.repeat(np.repeat(t|D|~an,b,0),b,1); done=T; b//=2
    q=np.concatenate(Q); q=q[np.argsort(-q[:,4])]; r=np.zeros(len(q),dtype=[('x','<u2'),('y','<u2'),('b','u1'),('c','u1'),('s','<u2'),('ax','<i2'),('ay','<i2')]); r['x'],r['y'],r['b'],r['c']=q[:,0],q[:,1],q[:,2],q[:,3]*255; r['s']=np.clip(q[:,4]*32768,0,65535).round(); r['ax']=np.clip(q[:,5]*4e6,-32767,32767); r['ay']=np.clip(q[:,6]*4e6,-32767,32767)
    d=zlib.compress(r.tobytes(),9); print('面',len(q),'圧縮後KB',len(d)//1024); open(f'/home/user/-/vasuto-walk/src/art/v{k}.bin','wb').write(d)
for k in sys.argv[1:]: go(k)
