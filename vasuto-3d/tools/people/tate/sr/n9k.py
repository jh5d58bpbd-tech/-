# 顔の大きな絵（07）を四倍に
from up import up; import cv2
cv2.imwrite('o9k.png',up(cv2.imread('../uke_0101/07.jpg')[0:590,60:560])); print('k',flush=True)
