import sys; sys.argv=['x','q']; src=open('v2/fig.py').read(); src=src[:src.index("from scipy")]; exec(src)
out2=[]
for k,n in(('yf','1-front'),('yb','3-back')):
    g=cv2.imread(S+f'tripo-yuki/yuki-{n}.png'); a=isn(g); from scipy.ndimage import binary_fill_holes
    a=np.maximum(a,(np.abs(g.astype(float)-g[5,5]).max(2)>26).astype(np.float32)*(cv2.dilate((a>.1).astype(np.uint8),np.ones((9,9)))>0))
    bg=np.median(g[:8].reshape(-1,3),0); d=np.abs(cv2.GaussianBlur(g,(0,0),.6).astype(float)-bg).max(2); sat=g.max(2).astype(int)-g.min(2)
    n,l,st,_=cv2.connectedComponentsWithStats(((d<13)&(sat<14)).astype(np.uint8),connectivity=4); big_=l==l[2,2]; hole=np.zeros_like(big_)
    for i in range(1,n):
        if st[i,4]>25:
            m=l==i; ring=(cv2.dilate(m.astype(np.uint8),np.ones((5,5)))>0)&~m
            if d[ring].mean()>60 or (big_&ring).any(): hole|=m
    k0=cv2.dilate((big_|hole).astype(np.uint8),np.ones((3,3))); a=a*(1-cv2.GaussianBlur(k0.astype(np.float32),(0,0),.7)); e_=cv2.erode((a>.5).astype(np.uint8),np.ones((3,3))); a=np.minimum(a,cv2.GaussianBlur(e_.astype(np.float32),(0,0),.8)*1.15); out(k,g,a)
    q=cv2.imread(S+f'cut2/f{k}.png',-1); H,W=q.shape[:2]; hsv=cv2.cvtColor(q[...,:3],cv2.COLOR_BGR2HSV); m=((hsv[...,2]>135)&(hsv[...,1]<95)&(q[...,3]>40)).astype(np.float32); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((5,5))); m[620:]=0
    y=np.arange(H)[:,None]; f=cv2.GaussianBlur(m,(0,0),9)*np.clip((y-150)/330,0,1); Image=__import__('PIL.Image',fromlist=['x']); A='/home/user/-/vasuto-walk/src/art/'
    Image.fromarray(q[...,[2,1,0,3]]).resize((W*4//5,H*4//5),3).save(A+f'{k}.webp',quality=90); Image.fromarray(np.dstack([f*255,f*0,f*0]).astype(np.uint8)).resize((W//4,H//4)).save(A+f'{k}_f.webp',quality=60)
    al=q[...,3:]/255.; v=(q[...,:3]*al+np.array([110,60,70])*(1-al)).astype(np.uint8).copy()
    for i in range(0,1000,100): cv2.line(v,(0,i),(W,i),(255,255,255),1)
    print(k,W,H,'width',[(y0,np.where(q[y0,:,3]>120)[0][[0,-1]].tolist()) for y0 in(500,600,700,950)]); out2.append(v)
w=max(v.shape[1] for v in out2); cv2.imwrite(S+'q3d.jpg',np.hstack([cv2.copyMakeBorder(v,0,0,0,w-v.shape[1],cv2.BORDER_CONSTANT) for v in out2]))
