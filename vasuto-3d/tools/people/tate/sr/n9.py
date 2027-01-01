# マヨイ（番号 9）：三方の図を四倍に
from up import up; import cv2
I=cv2.imread('../uke_0101/08.jpg')
for n,(x0,y0,x1,y1) in dict(o9f=(0,90,335,860),o9s=(632,90,940,860),o9b=(900,90,1200,860)).items(): cv2.imwrite(n+'.png',up(I[y0:y1,x0:x1])); print(n,flush=True)
