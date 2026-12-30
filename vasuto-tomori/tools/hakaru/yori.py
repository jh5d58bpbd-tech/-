import cv2,sys,numpy as np
import os; S=os.environ['OKIBA']+'/'
rows=[]
for k in range(4): rows.append(np.hstack([cv2.resize(cv2.imread(S+f'hakaru/yo/{i}_{k}.png'),(400,400),interpolation=cv2.INTER_AREA) for i in sys.argv[2:]]))
cv2.imwrite(S+'ev/'+sys.argv[1],np.vstack(rows),[1,90])
