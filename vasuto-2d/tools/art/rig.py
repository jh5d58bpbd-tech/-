# 切り抜きを、腕・脚・からだに分けて、骨の印をつける
import cv2,numpy as np,json,glob,sys
sys.path.insert(0,'/tmp/claude-0/s/068880560709/scratchpad/v2'); from paint import kuwahara
S='/tmp/claude-0/s/068880560709/scratchpad/'
D={
'00':dict(n='yuki',arm=[(205,196),(240,184),(272,205),(277,250),(278,330),(284,400),(300,470),(306,520),(306,572),(266,572),(262,520),(248,480),(232,420),(200,350),(197,260)],ap=[(238,222),(240,372),(285,505)],
 leg=[(200,470),(322,470),(312,560),(292,640),(274,700),(267,790),(262,850),(285,925),(362,965),(362,1000),(190,1000),(200,860),(212,780),(212,700),(206,600)],lp=[(262,505),(246,705),(232,880)],cut=512,hair=[(200,90),(130,150),(0,230),(0,500),(160,500),(120,400),(108,280),(150,190)],ha=(200,120)),
'02':dict(n='neo',arm=[(100,238),(155,232),(188,320),(196,420),(192,500),(210,545),(197,598),(163,580),(160,524),(92,524),(98,420),(92,300)],ap=[(128,252),(135,390),(180,540)],leg=[(70,700),(150,700),(150,858),(228,975),(228,1000),(60,1000),(68,872),(80,810)],lp=[(110,560),(112,730),(108,890)],cut=868,hair=[(40,480),(90,500),(60,870),(0,870)],ha=(60,500),skirt=.5),
'01':dict(n='aya',arm=[(172,248),(235,230),(262,320),(264,430),(292,520),(290,568),(250,562),(238,520),(205,560),(160,560),(158,440),(165,330)],ap=[(208,252),(212,390),(262,520)],hair=[(200,150),(120,110),(0,200),(0,520),(130,520),(170,400),(160,250)],ha=(190,150),skirt=1),
'03':dict(n='matsu',arm=[(76,262),(130,255),(138,340),(136,420),(150,500),(172,560),(166,610),(132,598),(122,520),(94,430),(80,340)],ap=[(104,275),(112,400),(140,510)],skirt=.8),
'04':dict(n='machi',arm=[(172,215),(214,200),(236,300),(242,390),(255,470),(290,540),(290,598),(232,598),(222,525),(190,440),(172,330)],ap=[(204,232),(208,380),(248,515)],leg=[(160,470),(330,470),(318,700),(290,820),(300,890),(350,935),(350,1000),(176,1000),(176,880),(170,700)],lp=[(250,510),(248,690),(228,890)],cut=515),
'05':dict(n='hoshi',arm=[(84,196),(166,196),(188,290),(168,380),(196,480),(218,545),(208,602),(148,602),(138,525),(92,470),(88,385),(72,300)],ap=[(125,232),(125,380),(170,510)],leg=[(70,470),(250,470),(236,600),(222,690),(192,760),(184,850),(205,905),(268,985),(268,1000),(54,1000),(66,880),(78,780)],lp=[(155,500),(145,700),(125,890)],cut=505),
'06':dict(n='oto',arm=[(28,205),(66,190),(98,205),(106,262),(88,335),(97,430),(112,490),(132,540),(127,582),(84,578),(76,505),(46,410),(28,300)],ap=[(66,222),(72,360),(98,500)],leg=[(15,470),(165,470),(160,600),(128,700),(110,800),(105,870),(140,918),(188,962),(191,1000),(15,1000),(28,915),(46,860),(36,760),(58,640),(20,540)],lp=[(98,525),(80,710),(78,890)],cut=560),
'08':dict(n='sora',arm=[(98,222),(150,222),(160,300),(150,400),(165,480),(192,545),(192,608),(144,594),(128,505),(104,405),(96,300)],ap=[(126,245),(126,380),(158,500)],hair=[(110,130),(40,130),(0,300),(20,560),(92,580),(100,300)],ha=(90,140),skirt=1),
}
Q={'07':dict(n='cat',cut=742,legs=[([(108,640),(300,650),(292,745),(228,832),(284,985),(284,1000),(130,1000),(112,800)],(215,690)),([(235,700),(410,700),(322,832),(402,950),(280,950),(226,838)],(330,730)),([(490,655),(640,660),(628,850),(685,985),(685,1000),(550,1000),(502,800)],(572,690)),([(615,690),(672,680),(655,850),(712,965),(660,965),(622,870)],(642,715))],tail=[(0,120),(340,120),(340,340),(190,420),(150,500),(120,560),(0,560)],ta=(170,490)),
'dog':dict(n='moku',cut=745,legs=[([(90,640),(330,650),(312,740),(236,830),(196,900),(200,985),(200,1000),(0,1000),(0,800),(60,740)],(210,700)),([(190,740),(440,720),(332,825),(362,900),(362,945),(200,945),(190,850)],(310,740)),([(540,650),(730,650),(724,830),(778,960),(778,1000),(590,1000),(540,880)],(640,700)),([(716,690),(846,690),(842,840),(856,965),(780,972),(724,860)],(780,720))],tail=[(40,280),(270,280),(270,420),(190,480),(130,530),(40,500)],ta=(190,480))}
def pm(sh,p,soft=2.2): m=np.zeros(sh,np.uint8); cv2.fillPoly(m,[np.array(p,np.int32)],255); return cv2.GaussianBlur(m.astype(np.float32)/255,(0,0),soft)
def crop(im,pad=6):
    a=im[...,3]; ys,xs=np.where(a>.02); y0,y1,x0,x1=max(0,ys.min()-pad),min(a.shape[0],ys.max()+pad),max(0,xs.min()-pad),min(a.shape[1],xs.max()+pad); return im[y0:y1,x0:x1],(int(x0),int(y0))
def clean(q):
    lum=cv2.GaussianBlur(q[...,:3].max(2),(0,0),5); m=pm(q.shape[:2],[(0,380),(60,440),(135,420),(150,540),(0,560)],6); q[...,3]*=1-m*np.clip((.42-lum)/.1,0,1)
def load(k):
    q=cv2.imread(S+f'cut2/f{k}.png',-1).astype(np.float32)/255; h,w=q.shape[:2]; P=60; (k=='01') and clean(q); q=cv2.copyMakeBorder(q,0,0,P,P,cv2.BORDER_REPLICATE); q[:,:P,3]=0; q[:,-P:,3]=0; q[...,:3]=q[...,:3]*.45+kuwahara(q[...,:3].copy(),2.0)*.55; return q,P
def pack(n,parts,W,meta):
    """パーツを一枚に並べる"""
    parts=sorted(parts,key=lambda p:-p[1].shape[0]); x=y=rowh=0; H=0; pos=[]
    for nm,im,off in parts:
        h,w=im.shape[:2]
        if x+w+4>W: x=0; y+=rowh+4; rowh=0
        pos.append((x,y)); x+=w+4; rowh=max(rowh,h)
    H=y+rowh; at=np.zeros((H,W,4),np.float32); fl=np.zeros((H,W,3),np.float32); m={}
    for (nm,im,off),(px,py) in zip(parts,pos): h,w=im.shape[:2]; at[py:py+h,px:px+w]=im[...,:4]; m[nm]=dict(uv=[px/W,py/H,w/W,h/H],o=list(off),s=[w,h]); (im.shape[2]>4 and fl.__setitem__((slice(py,py+h),slice(px,px+w)),im[...,4:7]))
    rgb=at[...,:3]*255; a=at[...,3]; 
    fill=rgb.copy(); ww=(a>.5).astype(np.float32); done=ww>0; acc=rgb*ww[...,None]
    for sg in(1.5,4,10): b=cv2.GaussianBlur(acc,(0,0),sg); c=cv2.GaussianBlur(ww,(0,0),sg); u=(~done)&(c>.01); fill[u]=(b/np.maximum(c,1e-4)[...,None])[u]; done|=u
    from PIL import Image
    im=np.dstack([fill[...,::-1],a*255]).clip(0,255).astype(np.uint8); Image.fromarray(im).save(S+f'v2/ch/{n}.png'); Image.fromarray((cv2.resize(fl,(W//4,H//4),interpolation=cv2.INTER_AREA)*255).clip(0,255).astype(np.uint8)).save(S+f'v2/ch/{n}_f.png'); meta[n]=dict(parts=m,size=[W,H]); return meta[n]
M={}
def flow(sh,poly,anchor,L):
    yy,xx=np.mgrid[0:sh[0],0:sh[1]].astype(np.float32); m=cv2.dilate(pm(sh,poly,1),np.ones((31,31))); m=cv2.GaussianBlur(m,(0,0),14); d=np.sqrt((xx-anchor[0])**2+(yy-anchor[1])**2)/L; return np.clip(m*np.clip(d-.12,0,1)**1.1,0,1)
for k,r in D.items():
    q,P=load(k); sh=q.shape[:2]; sf=lambda pts:[(x+P,y) for x,y in pts]; A=q[...,3]; arm=pm(sh,sf(r['arm']))*A; body=q.copy(); parts=[]
    # 腕の下を、まわりの布でうめる
    hole=((pm(sh,sf(r['arm']),1)>.02)*255).astype(np.uint8); hole=cv2.dilate(hole,np.ones((9,9))); small=cv2.resize((q[...,:3]*255).astype(np.uint8),None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA); hs=cv2.resize(hole,(small.shape[1],small.shape[0]),interpolation=cv2.INTER_NEAREST); ins=cv2.erode((cv2.resize(A,(small.shape[1],small.shape[0]))>.6).astype(np.uint8),np.ones((5,5))); hs2=np.where((hs>0)|(ins==0),255,0).astype(np.uint8); f=cv2.resize(cv2.inpaint(small,np.where(hs>0,255,0).astype(np.uint8),7,cv2.INPAINT_TELEA),(sh[1],sh[0]),interpolation=cv2.INTER_CUBIC).astype(np.float32)/255; n=np.random.default_rng(1).normal(0,.03,sh).astype(np.float32); f=f*.86+cv2.GaussianBlur(n,(0,0),1.4)[...,None]*2; hm=cv2.GaussianBlur((hole>0).astype(np.float32),(0,0),2)[...,None]; body[...,:3]=body[...,:3]*(1-hm)+f*hm
    if 'leg' in r:
        leg=q.copy(); leg[...,:3]=body[...,:3]; leg[...,3]=pm(sh,sf(r['leg']))*A; c,off=crop(leg); parts.append(('leg',c,(off[0]-P,off[1]))); yy=np.arange(1000)[:,None]
        if k=='02': fm=pm(sh,sf([(62,858),(152,800),(152,858),(240,960),(240,1010),(40,1010),(60,880)]),1.5); body[...,3]*=1-fm*(yy>795)
        else:
            y0=r['cut']; keep=1-np.clip((yy-y0)/6,0,1); body[...,3]*=keep
    # 腕がからだの外にはみ出すところは、からだから消す
    out=arm*(cv2.GaussianBlur(cv2.erode((A>.5).astype(np.float32),np.ones((3,3))),(0,0),1)); 
    fl=np.zeros((*sh,3),np.float32)
    if 'hair' in r: fl[...,0]=flow(sh,sf(r['hair']),(r['ha'][0]+P,r['ha'][1]),330 if k!='02' else 380)
    yy=np.arange(1000)[:,None]*np.ones((1,sh[1])); 
    if r.get('skirt'): fl[...,1]=np.clip((yy-480)/500,0,1)*r['skirt']
    else: fl[...,1]=np.clip((yy-400)/(r['cut']-400),0,1)*.12
    c,off=crop(np.dstack([body,fl]),10); parts.append(('body',c,(off[0]-P,off[1]))); a=q.copy(); a[...,3]=arm; c,off=crop(a); parts.append(('arm',c,(off[0]-P,off[1])))
    m=pack(r['n'],parts,1024,M); m.update(w=sh[1]-2*P,ap=r['ap'],lp=r.get('lp'),skirt=r.get('skirt',0))
def quad(k,r):
    q,P=load(k); sh=q.shape[:2]; sf=lambda pts:[(x+P,y) for x,y in pts]; A=q[...,3].copy(); body=q.copy(); parts=[]; un=np.zeros(sh,np.float32); taken=np.zeros(sh,np.float32)
    for i,(poly,pv) in enumerate(r['legs']):
        l=q.copy(); ty=min(y for _,y in poly); l[...,3]=pm(sh,sf(poly))*A*(1-(taken if i%2 else 0))*np.clip((np.arange(1000)[:,None]-ty)/70,0,1); taken=np.maximum(taken,pm(sh,sf(poly),1.2)); c,off=crop(l); parts.append((f'l{i}',c,(off[0]-P,off[1]))); un=np.maximum(un,pm(sh,sf(poly)))
    yy=np.arange(1000)[:,None]; body[...,3]*=1-un*np.clip((yy-r['cut'])/14,0,1); body[...,3]*=np.clip((r['cut']+34-yy)/26,0,1); fl=np.zeros((*sh,3),np.float32); fl[...,0]=flow(sh,sf(r['tail']),(r['ta'][0]+P,r['ta'][1]),380); c,off=crop(np.dstack([body,fl]),10); parts.append(('body',c,(off[0]-P,off[1]))); m=pack(r['n'],parts,2048 if sh[1]>900 else 1400,M); m.update(w=sh[1]-2*P,legs=[l[1] for l in r['legs']])
if __name__=='__main__':
    for k in Q:
        if 'legs' in Q[k]: quad(k,Q[k])
    json.dump(M,open(S+'v2/ch/rig.json','w'),separators=(',',':'))
    from PIL import Image,ImageFilter
    F={'aya':('01',18,766,234),'neo':('02',10,790,240),'matsu':('03',30,724,268),'machi':('04',14,884,244),'hoshi':('05',196,896,186),'oto':('06',14,852,284),'cat':('07',12,740,326),'sora':('08',12,800,232),'yuki':('00',58,572,182),'moku':('00',829,590,162)}
    for n,(k,x,y,s) in F.items(): im=Image.open(glob.glob(S+f'in9b/*/characters/{k}*.jpg')[0]).convert('RGB').crop((x,y,x+s,y+s)).resize((320,320),Image.LANCZOS); (n=='hoshi') and im.paste(im.crop((184,78,262,116)).filter(ImageFilter.MedianFilter(17)).filter(ImageFilter.GaussianBlur(3)),(184,78)); im.save(S+f'v2/ch/{n}_p.png')
