# 新しい設定画（レンの正面、剣なし）を4倍にして、台紙へ重ねる → ../t4/ban6_f.png
import cv2,numpy as np
from up import up
a=cv2.imread('../in_7fd09/04.jpg')[150:690,335:512]; u=up(a); print(u.shape); cv2.imwrite('n6.png',u)
