# リノの雨具：手・かばん・ドローンにかくれた所を、反対がわの絵で補った一枚
import cv2,numpy as np
a=cv2.resize(cv2.imread('I8_f.png')[160:4960],(2000,2400),interpolation=cv2.INTER_AREA); f=cv2.warpAffine(a,np.float32([[-1,0,2008],[0,1,0]]),(2000,2400),borderValue=(255,255,255))
def on(a,p): m=cv2.fillPoly(np.zeros((2400,2000),np.uint8),[(np.array(p,float)*2).astype(np.int32)],1); g=np.clip(cv2.GaussianBlur(m.astype(np.float32),(0,0),5)*2-.5,0,1)[...,None]; return (a*(1-g)+f*g).astype(np.uint8)
b=on(a,[(280,440),(455,440),(458,470),(450,560),(441,650),(436,672),(280,672)]); b=on(b,[(592,672),(720,655),(780,655),(780,850),(600,850),(596,740)]); cv2.imwrite('../t4/ban8_coat.png',b); cv2.imwrite('../ev/b8.jpg',b[400:1720,540:1480])
c=on(b,[(425,466),(476,466),(476,560),(425,560)]); cv2.imwrite('../t4/ban8_core.png',c)
