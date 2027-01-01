# マヨイの三方の台紙(1単位=4画素、上に40の余白)と切り抜き。体=08（鬼の娘）、頭=06、後ろ頭=03
import cv2,numpy as np
S=4; WH=(4000,4960); D=(253,253,253)
def warp(im,M,val=D): return cv2.warpAffine(im,np.float32(M),WH,flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT,borderValue=val)
def poly(P): return cv2.fillPoly(np.zeros(WH[::-1],np.uint8),[((np.array(p,float)+[0,40])*S).astype(np.int32) for p in P],255)
def mix(a,b,m,s=5): w=cv2.GaussianBlur(m,(0,0),s)[...,None]/255.; return (a*(1-w)+b*w).astype(np.uint8)
V=dict(f=dict(o=(0,90),cx=180,y0=172,q=1.783),s=dict(o=(632,90),cx=742,y0=188,q=1.856),b=dict(o=(900,90),cx=1030,y0=179,q=1.82))
def U(v,x,y): d=V[v]; return (500+(x-d['cx'])*d['q'],(y-d['y0'])*d['q'])
def UP(v,P): return [U(v,*p) for p in P]
def body(v):
    d=V[v]; a=cv2.imread(f'o9{v}.png'); q=d['q']; tx=500+(d['o'][0]-d['cx'])*q; ty=(d['o'][1]-d['y0'])*q+40; return warp(a,[[q,0,tx*S],[0,q,ty*S]])
def paste(a,v,box,dst,flip=False): # 絵の四角 box を、単位で dst（中心x, 上y）へ移す
    x0,y0,x1,y1=box; (ux0,uy0),(ux1,uy1)=U(v,x0,y0),U(v,x1,y1); p=a[int((uy0+40)*S):int((uy1+40)*S),int(ux0*S):int(ux1*S)].copy(); p=p[:,::-1] if flip else p; return p
def paper(a,t=14):
    L=cv2.cvtColor(a,cv2.COLOR_BGR2LAB).astype(np.float32); return np.linalg.norm((L-[252,128,128])*[.8,1.4,1.4],axis=2)>t
if __name__=='__main__':
    O={}
    for v in 'fsb':
        a=body(v); O[v]=a
    np.savez_compressed('dai9.npz',**O)
    vis=[]
    for v in 'fsb':
        g=cv2.resize(O[v],(1000,1240),interpolation=cv2.INTER_AREA)[:,180:820]
        for t in range(200,820,50): cv2.line(g,(t-180,0),(t-180,1240),(0,150,255),1); cv2.putText(g,str(t),(t-178,10),0,.35,(0,0,255),1)
        for t in range(0,1200,50): cv2.line(g,(0,t+40),(640,t+40),(0,150,255),1); cv2.putText(g,str(t),(0,t+39),0,.35,(0,0,255),1)
        vis.append(g)
    cv2.imwrite('../ev/x8.jpg',np.hstack(vis))
