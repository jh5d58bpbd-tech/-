from up import up; import cv2
I=cv2.imread('../uke_0101/03.jpg')
a=up(I[388:470,795:905]); cv2.imwrite('o9hb.png',up(cv2.resize(a,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA))); print('hb',flush=True) # 後ろ頭 8倍
cv2.imwrite('o9nagare.png',up(I[150:640,0:330])); print('nagare',flush=True) # 流れる髪 4倍
