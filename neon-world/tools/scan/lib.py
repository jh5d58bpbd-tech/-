import numpy as np, json, struct, cv2
S='/tmp/claude-0/s/068880560709/scratchpad/'
def load(p=S+'in8/girl.glb'):
    f=open(p,'rb'); f.read(12); n,_=struct.unpack('<I4s',f.read(8)); j=json.loads(f.read(n)); n2,_=struct.unpack('<I4s',f.read(8)); B=f.read(n2)
    def acc(i):
        a=j['accessors'][i]; b=j['bufferViews'][a['bufferView']]; c={'VEC3':3,'VEC2':2,'SCALAR':1}[a['type']]; t={5126:np.float32,5125:np.uint32}[a['componentType']]
        return np.frombuffer(B,t,a['count']*c,b.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,c).copy()
    return acc(0),acc(1),acc(2),acc(3).reshape(-1,3).astype(int)
def raster(P2,Z,F,W,H,batch=200000):
    """正投影のZバッファ。P2は画素座標。面番号と重心座標を返す"""
    zb=np.full((H,W),-1e9); fb=np.full((H,W),-1); bc=np.zeros((H,W,3),np.float32)
    a,b,c=P2[F[:,0]],P2[F[:,1]],P2[F[:,2]]; mn=np.floor(np.minimum(np.minimum(a,b),c)).astype(int); mx=np.ceil(np.maximum(np.maximum(a,b),c)).astype(int)
    A=(b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(b[:,1]-a[:,1])*(c[:,0]-a[:,0]); ok=(np.abs(A)>1e-9)&(mx[:,0]>=0)&(mx[:,1]>=0)&(mn[:,0]<W)&(mn[:,1]<H); sz=(mx-mn+1).max(1)
    for lim0,lim in [(0,3),(3,6),(6,12),(12,30),(30,100),(100,300),(300,1500)]:
        I=np.where(ok&(sz>lim0)&(sz<=lim))[0]
        if not len(I): continue
        lim=int(sz[I].max())
        step=max(1,int(4e6/(lim*lim))) 
        for s in range(0,len(I),step):
            i=I[s:s+step]; g=np.arange(lim); X=mn[i,0][:,None,None]+g[None,None,:]; Y=mn[i,1][:,None,None]+g[None,:,None]; X=np.broadcast_to(X,(len(i),lim,lim)); Y=np.broadcast_to(Y,(len(i),lim,lim))
            px=X+.5; py=Y+.5; f=lambda v,k:v[i,k][:,None,None]
            w1=((px-f(a,0))*(f(c,1)-f(a,1))-(py-f(a,1))*(f(c,0)-f(a,0)))/A[i][:,None,None]; w2=((f(b,0)-f(a,0))*(py-f(a,1))-(f(b,1)-f(a,1))*(px-f(a,0)))/A[i][:,None,None]; w0=1-w1-w2
            m=(w0>=-1e-4)&(w1>=-1e-4)&(w2>=-1e-4)&(X>=0)&(Y>=0)&(X<W)&(Y<H)
            if not m.any(): continue
            k=np.nonzero(m); ii=i[k[0]]; x=X[m];y=Y[m]; w=np.stack([w0[m],w1[m],w2[m]],1); z=(Z[F[ii]]*w).sum(1)
            o=np.argsort(z,kind='stable'); x,y,z,ii,w=x[o],y[o],z[o],ii[o],w[o]
            np.maximum.at(zb,(y,x),z); g2=z>=zb[y,x]-1e-12; fb[y[g2],x[g2]]=ii[g2]; bc[y[g2],x[g2]]=w[g2]
    return fb,bc,zb
def sample(img,uv):
    h,w=img.shape[:2]; sh=uv.shape[:-1]; q=uv.reshape(-1,2); x=np.clip(q[:,0]*w-.5,0,w-1.001); y=np.clip(q[:,1]*h-.5,0,h-1.001); a=x.astype(int); b=y.astype(int); fx=(x-a)[:,None]; fy=(y-b)[:,None]
    a1=np.minimum(a+1,w-1); b1=np.minimum(b+1,h-1); I=img if img.ndim==3 else img[...,None]
    r=(I[b,a]*(1-fx)+I[b,a1]*fx)*(1-fy)+(I[b1,a]*(1-fx)+I[b1,a1]*fx)*fy; return r.reshape(sh+(I.shape[2],))
def view(P,yaw,W,H,s,cy=.5,cx=0):
    c,si=np.cos(yaw),np.sin(yaw); X=P[:,0]*c-P[:,2]*si; Z=P[:,0]*si+P[:,2]*c   # yaw=0 前(+Z)、pi 後ろ
    return np.stack([W/2+(X-cx)*s,H/2-(P[:,1]-cy)*s],1),Z

def faceframe(P):
    a,b,c=np.radians([-18,-14,-4]); Ry=np.array([[np.cos(a),0,-np.sin(a)],[0,1,0],[np.sin(a),0,np.cos(a)]]); Rx=np.array([[1,0,0],[0,np.cos(b),-np.sin(b)],[0,np.sin(b),np.cos(b)]]); Rz=np.array([[np.cos(c),-np.sin(c),0],[np.sin(c),np.cos(c),0],[0,0,1]]); M=Rz@Rx@Ry; q=(P-np.array([.034,.905,.09]))@M.T
    return q[:,0]*7500+500,500-q[:,1]*7500,q[:,2],M
def jaw(px,py): return (((px-562)/292)**2+((py-600)/345)**2<1)&(py>520)
