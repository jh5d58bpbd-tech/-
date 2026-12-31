# ヨイの体：台紙の絵を4倍に: python n5.py f|b
import cv2,numpy as np,sys; from up import up
v=sys.argv[1]; c=cv2.imread(f'../t4/c5_{v}.png')[:,:,:3]; x0,x1,y0,y1=(180,892,180,800) if v=='f' else (180,890,180,825)
o=cv2.copyMakeBorder(cv2.resize(c,(4000,4800),interpolation=cv2.INTER_CUBIC),160,0,0,0,cv2.BORDER_REPLICATE)
for a in range(y0,y1,160): # 帯に分けて
    b=min(a+160,y1); p0,p1=max(a-10,y0),min(b+10,y1); w=up(c[p0:p1,x0:x1]); o[(a+40)*4:(b+40)*4,x0*4:x1*4]=w[(a-p0)*4:(a-p0)*4+(b-a)*4]; print(v,b,flush=True)
cv2.imwrite(f'I5_{v}.png',o)
if v=='f': cv2.imwrite('I5_s.png',o)
print('OK',v)
