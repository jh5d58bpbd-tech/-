# 顔の目印 468+虹彩10 点。crop は (cx,cy,半径,傾き)
import sys,cv2,numpy as np; from ai_edge_litert.interpreter import Interpreter
import os; S=os.environ['YUKI_WORK'].rstrip('/')+'/'; D=S+'n9/dl/m/mediapipe/modules/face_landmark/'
_m={}
def net(f):
    if f not in _m: _m[f]=Interpreter(D+f,num_threads=2); _m[f].allocate_tensors()
    return _m[f]
def run(im,cx,cy,r,f='face_landmark.tflite'):
    n=net(f); i=n.get_input_details()[0]; s=i['shape'][1]; k=s/(2*r); M=np.float32([[k,0,s/2-cx*k],[0,k,s/2-cy*k]]); a=cv2.warpAffine(im,M,(s,s),flags=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC,borderValue=(40,30,30))
    n.set_tensor(i['index'],a[None,...,::-1].astype(np.float32)/255); n.invoke(); o={d['shape'].tolist()[-1]:n.get_tensor(d['index']).ravel() for d in n.get_output_details()}
    L=o[1404].reshape(468,3).copy(); sc=max(v[0] for k_,v in o.items() if k_==1) if 1 in o else 0; L[:,0]=(L[:,0]-s/2)/k+cx; L[:,1]=(L[:,1]-s/2)/k+cy; L[:,2]/=k; return L,sc
def find(im,cx,cy,r,it=6):
    # 場所と大きさを変えて一番点の高い答え、平均して落ちつかせる
    best=(0,None)
    for dx in (-.12,0,.12):
        for dy in (-.12,0,.12):
            for q in (.85,1,1.15):
                L,s=run(im,cx+dx*r,cy+dy*r,r*q)
                if s>best[0]: best=(s,L)
    L=best[1]
    if L is None: return None,0
    for _ in range(3): 
        c=(L[:,:2].min(0)+L[:,:2].max(0))/2; R=(L[:,:2].max(0)-L[:,:2].min(0)).max()/2*1.5; L,s=run(im,*c,R)
    acc=[]; 
    for dx in(-.06,0,.06):
        for dy in(-.06,0,.06):
            for q in(.92,1,1.1): l,s_=run(im,c[0]+dx*R,c[1]+dy*R,R*q); acc.append(l)
    acc=np.array(acc); print('ばらつき px',acc.std(0)[:,:2].mean().round(2)); return np.median(acc,0),s
if __name__=='__main__':
    out=[]
    G={'03':(350,330,120),'04':(440,300,130),'08':(435,320,140),'06':(470,250,120)}
    for k,(fx,fy,r) in G.items():
        im=cv2.imread(f'{S}n9/{k}_0.png',-1)
        if im is None: continue
        b=(im[...,:3]*(im[...,3:]/255.)).astype(np.uint8); H=2400; W=b.shape[1]; L,s=find(b,fx,fy,r); print(k,b.shape,'score',s)
        if L is None: continue
        np.save(f'{S}n9/lm{k}.npy',L); c=L.mean(0); R=int((L[:,1].max()-L[:,1].min())*.75); x,y=int(c[0]),int(c[1]); q=cv2.copyMakeBorder(b,R,R,R,R,cv2.BORDER_CONSTANT)[y:y+2*R,x:x+2*R]; f=700/(2*R); q=cv2.resize(q,(700,700),interpolation=cv2.INTER_CUBIC); q2=q.copy()
        for p in L: cv2.circle(q2,(int((p[0]-x+R)*f),int((p[1]-y+R)*f)),2,(0,255,0),-1)
        out.append(np.vstack([q,q2]))
    cv2.imwrite(S+'ev/P.jpg',np.hstack(out))
