# コノハの体の正面（前の設定画）を4倍にする → o3f.png
import cv2
from up import up
a=cv2.imread([p for p in __import__('glob').glob('../zip_3ff/**/f03.webp',recursive=True)][0]); print(a.shape); cv2.imwrite('o3f.png',up(a[30:850,0:470])); print('OK')
