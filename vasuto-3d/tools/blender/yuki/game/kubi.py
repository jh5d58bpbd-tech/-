# 頭の形を読み、首を設定画の細さへ寄せる
import numpy as np
U=1.72/2400; ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def atama(fn):
    H=dict(np.load(fn)); v=H['v'].copy(); x,y,z=v[:,0]/U,(1.72-v[:,1])/U,v[:,2]/U
    w=ss(238,300,y)*(1-ss(0,52,z))*(1-np.clip(H['ear'],0,1)); x2=28+x*.56; v[:,0]=(x*(1-w)+x2*w)*U; H['v']=v; return H
