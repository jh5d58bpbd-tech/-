# 高精細の台紙を、目盛りつきで見る: python masu.py 番号 面 x0 x1 y0 y1 出力 [I|H]
import cv2,sys
k,v,x0,x1,y0,y1,o=sys.argv[1:8]; p=sys.argv[8] if len(sys.argv)>8 else 'H'; x0,x1,y0,y1=map(int,(x0,x1,y0,y1)); a=cv2.imread(f'{p}{k}_{v}.png')[(y0+40)*4:(y1+40)*4,x0*4:x1*4]
for t in range(x0//10*10,x1,10):
    x=(t-x0)*4; cv2.line(a,(x,0),(x,a.shape[0]),(0,0,255) if t%50==0 else (0,200,0),1) if t%20==0 else 0
    if t%20==0: cv2.putText(a,str(t),(x+1,14),0,.45,(255,0,0),1)
for t in range(y0//10*10,y1,20): y=(t-y0)*4; cv2.line(a,(0,y),(a.shape[1],y),(0,0,255) if t%100==0 else (0,200,0),1); cv2.putText(a,str(t),(1,y+14),0,.45,(255,0,0),1)
cv2.imwrite(o,a)
