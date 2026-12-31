# 設定画（前・横・後）と、ゲームの人物を交互に並べる: python narabe.py 番号 id 出力
import cv2,numpy as np,sys
k,i,o=sys.argv[1:]; H=1140; R=[]
def I(v): a=cv2.imread(f'sr/I{k}_{v}.png'); q=1.72/1200/4; s=H/(2*10*np.tan(np.radians(5.4))); return cv2.warpAffine(a,np.float32([[q*s,0,300-2000*q*s],[0,q*s,H/2+(.9-1.72)*s-160*q*s]]),(600,H),flags=cv2.INTER_AREA,borderValue=(240,240,238))
G=[cv2.imread(f'hakaru/yo/{i}_z{j}.png') for j in range(4)]; G=[cv2.resize(g,(700,H),interpolation=cv2.INTER_AREA)[:,50:650] for g in G]
cv2.imwrite(o,np.hstack([I('f'),G[0],G[1],G[2],I('s'),I('b'),G[3]])[:,:])
