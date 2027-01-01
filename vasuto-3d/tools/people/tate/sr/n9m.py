from up import up; import cv2
I=cv2.imread('../uke_0101/06.jpg')
for n,(x0,y0,x1,y1) in dict(o9mf=(60,180,300,420),o9mb=(900,180,1160,420),o9ms=(640,180,880,420)).items(): cv2.imwrite(n+'.png',up(I[y0:y1,x0:x1])); print(n,flush=True)
