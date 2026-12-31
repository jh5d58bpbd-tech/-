# ヨイ：大きな絵の頭を4倍にし、傾きをまっすぐにして台紙へ: python hr5.py → H5_f.png H5_s.png
import cv2,numpy as np; from up import up
K=cv2.imread('../ev/K.jpg')
# 切り出し(x0,y0,x1,y1)、回す角度、倍率、絵の点→台紙の点
for v,(x0,y0,x1,y1),an,q,(px,py),(cx,cy) in [('f',(190,0,560,300),-17,.86,(304,167),(502,140)),('s',(890,20,1270,360),-8,.80,(1000,208),(455,140))]:
    w=up(K[y0:y1,x0:x1]); A=cv2.getRotationMatrix2D((0,0),an,q*4)/4; M=np.zeros((2,3),np.float32); M[:,:2]=A[:,:2]; o=np.array([cx*4,(cy+40)*4])-A[:,:2]@np.array([(px-x0)*4,(py-y0)*4]); M[:,2]=o
    H=cv2.warpAffine(w,M,(4000,4960),flags=cv2.INTER_CUBIC,borderValue=(90,50,30)); cv2.imwrite(f'H5_{v}.png',H); print(v,w.shape,flush=True)
