# マヨイ：水彩の8方向の絵から、左ななめ後ろ（髪）と後ろ（布）を四倍に
import os,sys; os.environ.setdefault('TH','2')
from up import up; import cv2
I=cv2.imread('../uke_0102/8.jpg')
for n,(x0,y0,x1,y1) in dict(o9vk=(380,800,625,1280),o9vn=(925,1060,1180,1400),o9vs=(660,180,800,470)).items():
    if len(sys.argv)<2 or n in sys.argv[1:]: cv2.imwrite(n+'.png',up(I[y0:y1,x0:x1])); print(n,flush=True)
