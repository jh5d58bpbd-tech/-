# 設定画の顔を、顔の真正面の座標（kao.png と同じ）へ写しなおす
import numpy as np,cv2,sys; from scipy.spatial import cKDTree; from scipy.interpolate import LinearNDInterpolator as LI
S=__import__('os').environ['YUKI_WORK'].rstrip('/')+'/'; sys.path.insert(0,S+'h5'); H=__import__('kubi').atama(S+'h5/yuki_head.npz'); k=np.load('kao.npz'); U=1.72/2400
def e_():
    l=(H['v']-k['T'])@k['R']; m=(l[:,2]>.0)&(abs(l[:,0])<.09)&(abs(l[:,1])<.11); eyes=[]
    P=l[m]; f=LI(P[:,:2],P[:,2]); g=np.linspace(0,1599,400); X,Y=np.meshgrid((g+.5)/1600*.24-.12,.12-(g+.5)/1600*.24)
    Z=f(X,Y); Z=np.where(np.isnan(Z),0,Z); Z=cv2.GaussianBlur(Z,(0,0),4); q=np.stack([X,Y,Z],-1)@k['R'].T+k['T']; u=cv2.resize((q[...,0]/U+1000).astype(np.float32),(1600,1600)); v=cv2.resize(((1.72-q[...,1])/U).astype(np.float32),(1600,1600))
    return cv2.remap(cv2.imread(S+'n9/H00_0.png'),((u+.5-462)*1388/1042-.5).astype(np.float32),((v+.5)*3200/2400-.5).astype(np.float32),cv2.INTER_CUBIC)
if __name__=='__main__':
    a=e_(); b=cv2.imread('kao.png',-1); b=(b[...,:3]*(b[...,3:]/255.)).astype(np.uint8); cv2.imwrite('kao_e.png',a); c=[x[380:900,350:1250] for x in(a,b)]; [cv2.line(x,(0,y),(900,y),(255,255,0),1) for x in c for y in range(0,520,100)]; cv2.imwrite(S+'ev/nagare.jpg',np.vstack(c))
    for j in 0,1: g=H['g'][j]/np.linalg.norm(H['g'][j]); o=(H['C'][j]+g*float(H['r'])-k['T'])@k['R']; print((o[0]/.24+.5)*1600,(.5-o[1]/.24)*1600)
