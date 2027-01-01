# 会話の立ち絵の表情：元のイラストの線を動かして、うれしい・悲しい・びっくり・決意・眠いを作る（自然は元の絵のまま）: python hyo.py [見本の出力先]
# 出すのは顔の部分だけの絵（src/hyo/名前_表情.webp）と、貼る場所（src/hyo/ba.json）
import cv2,numpy as np,json,sys,os
from PIL import Image
T=os.path.abspath(os.path.dirname(__file__)+'/../../src')+'/'; Z=4
# eye: 中心x,y,半幅,上,下,傾き度,まつげの太さ  brow: 中心,半幅,傾き,外がわの向き  mouth: 中心,半幅,傾き  hoho: ほお
M=dict(
 rino=dict(box=(150,100,350,262),eye=[(204,173,22,-17,13,0,6),(284,173,22,-17,13,0,6)],brow=[(209,134,16,0,-1),(274,133,16,0,1)],mouth=(244,223,15,0),hoho=[(196,196,15),(293,196,15)],g=1.,o=(.27,.29),line=(70,70,120)),
 ena=dict(box=(180,100,325,250),eye=[(215,180,18,-10,10,-14,4),(283,158,20,-12,10,-10,4)],brow=[(207,154,14,-22,-1),(266,134,22,-8,1)],mouth=(260,219,9,-10),hoho=[(216,199,11),(288,180,12)],g=.95,o=(.40,.44),wg=.9,line=(60,60,120)),
 ren=dict(box=(165,105,285,222),eye=[(189,158,11,-4,5,-4,3),(238,138,15,-6,6,-12,3)],brow=[(184,148,10,8,-1),(230,128,20,-15,1)],mouth=(229.5,196,12,-12),hoho=[(203,172,10),(252,160,11)],g=.8,o=(.42,.24),wg=.8,mabuta=5.,line=(50,50,100)),
 mayoi=dict(box=(300,232,424,350),eye=[(328,296,11,-7,7,-4,3),(385,268,16,-9,9,-14,4)],brow=[(325,277,8,-14,-1),(371,249,14,-17,1)],mouth=(368,331,7,-14),hoho=[(333,312,9),(392,290,10)],g=.72,o=(.5,.34),wg=.8,mabuta=5.,line=(60,50,90)),
 mori=dict(box=(370,160,500,290),eye=[(401,216,13,-5,7,14,4),(456,201,18,-9,8,-22,4)],brow=[(390,201,12,24,-1),(447,187,24,-22,1)],mouth=(441,262,16,-10),hoho=[(398,232,11),(466,222,12)],g=.85,o=(.46,.22),wg=.7,mabuta=6.,line=(30,40,80)))
# まぶた(0〜1), 下まぶた, 見開き, 眉の上げ, 眉の内がわ上げ, 口の曲がり, 口の幅, 口の開き, ほおの赤み
H=dict(ureshii=(.10,.34,0,2.2,0,4.6,1.16,0,.34),kanashii=(.30,0,0,.5,4.6,-3.4,.86,0,0),bikkuri=(0,0,.17,5.4,1.2,0,.7,1,.06),ketsui=(.16,.14,0,-2.2,-4.4,-1.0,1.0,0,0),nemui=(.74,0,0,1.8,1.4,.8,.8,0,.14))
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def kao(a,c,h):
    lid,low,wide,up,inn,cur,mw,op,red=h; g=c['g']; im=a.astype(np.float32); hh,ww=im.shape[:2]; yy,xx=np.mgrid[0:hh,0:ww].astype(np.float32); x0,y0=c['box'][:2]; X=xx/Z+x0; Y=yy/Z+y0
    def loc(cx,cy,th): t=np.radians(th); dx,dy=X-cx,Y-cy; return dx*np.cos(t)+dy*np.sin(t),-dx*np.sin(t)+dy*np.cos(t),t
    def ugo(im,du,dv,t): return cv2.remap(im,xx+(du*np.cos(t)-dv*np.sin(t)).astype(np.float32)*Z,yy+(du*np.sin(t)+dv*np.cos(t)).astype(np.float32)*Z,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    for cx,cy,w,th,sg in c['brow']:
        u,v,t=loc(cx,cy,th); k=np.exp(-(np.abs(u)/(w*1.25))**4)*np.exp(-(np.abs(v)/10.5)**3); im=ugo(im,0*u,k*(up+inn*np.clip(-sg*u/w,-1,1))*g,t)
    for cx,cy,w,vt,vb,th,tl in c['eye']:
        u,v,t=loc(cx,cy,th); p=np.clip(1-(u/w)**2,0,1); tp,bt=vt*p,vb*p
        if wide: k=np.exp(-(np.abs(u)/(w*1.2))**4)*np.exp(-(np.abs(v)/(max(vb-vt,18)*.85))**4); im=ugo(im,0*u,-k*v*wide*c.get('wg',1.),t)
        if low: # 下まぶたを持ちあげる
            d=low*(bt-tp)*.62*g; e=bt-d; m=v>e; f=np.clip(1-(v-e)/16,0,1); s=ugo(im,0*u,np.where(m,d*f,0),t); q=np.clip((v-e)*1.4+.5,0,1)[...,None]*(p>.02)[...,None]; im=im*(1-q)+s*q
        if lid: # 上まぶたが、まつげごと下りて、ひとみに重なる
            d=lid*np.maximum(bt*.92-tp-tl,0); e=tp+d+tl; lt=tl+1.4; a0=tp-c.get('mabuta',8.); b0=tp-1.4; src=np.where(v>e-lt,v-d,np.where(v>a0,a0+(v-a0)*(b0-a0)/np.maximum(e-lt-a0,.1),v)); s=ugo(im,0*u,src-v,t); q=np.clip((e-v)*1.4+.5,0,1)[...,None]*np.clip(p*12,0,1)[...,None]; im=im*(1-q)+s*q
    cx,cy,w,th=c['mouth']; u,v,t=loc(cx,cy,th); k=np.exp(-(np.abs(u)/(w*1.75))**4)*np.exp(-(np.abs(v)/9.)**4); r=np.clip(np.abs(u)/w,0,1.35); im=ugo(im,k*(u/mw-u),k*cur*g*(r**2-.45),t)
    if op: # 小さく開いた口
        rx,ry=w*c['o'][0],w*c['o'][1]; e=np.hypot(u/rx,(v-1.)/ry); sk=np.median(im[(np.abs(u)<w*.5)&(v>7)&(v<10)],0); base=ugo(im,0*u,-9*np.exp(-(np.abs(u)/(w*1.1))**4)*np.exp(-(np.abs(v)/4.5)**4)*np.sign(0*v+1),t); q=(np.exp(-(np.abs(u)/(w*.95))**6)*np.exp(-(np.abs(v)/3.6)**6))[...,None]; im=im*(1-q)+base*q
        ln=np.array(c['line'],np.float32); inn_=sk*np.array([.40,.34,.54]); tg=sk*np.array([.62,.55,.84]); kk=ss(.1,.9,(v-1.)/ry)[...,None]; o=inn_*(1-kk)+tg*kk; q=np.clip((1-e)*rx*Z*.5+.5,0,1)[...,None]; im=im*(1-q)+o*q; q=(np.exp(-((e-1)*rx/ .6)**2)*.55)[...,None]; im=im*(1-q)+ln*q
    if red:
        sk=(im[...,2]>im[...,0]+14)&(im.max(2)>130); sk=cv2.GaussianBlur(sk.astype(np.float32),(0,0),2)
        for cx,cy,r in c['hoho']: u,v,t=loc(cx,cy,c['mouth'][3]); q=(np.exp(-(u/r)**2-(v/(r*.5))**2)*red*sk)[...,None]; im=im*(1-q)+(im*np.array([.80,.72,1.]))*q
    return im
ba={}; mi=[]; out=T+'hyo/'; os.makedirs(out,exist_ok=True)
for i,c in M.items():
    a=cv2.imread(T+f'art/{i}.webp',-1); x0,y0,x1,y1=c['box']; p=a[y0:y1,x0:x1]; A=cv2.resize(p[...,:3],None,fx=Z,fy=Z,interpolation=cv2.INTER_CUBIC); base=cv2.resize(A,(x1-x0,y1-y0),interpolation=cv2.INTER_AREA).astype(np.float32); ba[i]=[x0,y0,x1-x0,y1-y0,a.shape[1],a.shape[0]]; r=[p]
    for k,h in H.items():
        n=cv2.resize(kao(A,c,h).clip(0,255),(x1-x0,y1-y0),interpolation=cv2.INTER_AREA); d=n-base; f=np.ones(d.shape[:2],np.float32); f[[0,-1]]=0; f[:,[0,-1]]=0; f=np.clip(cv2.distanceTransform((f>0).astype(np.uint8),cv2.DIST_L2,3)/8,0,1)[...,None]; o=(p[...,:3]+d*f).clip(0,255).astype(np.uint8); o=np.dstack([o,p[...,3]]); ch=np.abs(d).max(2)>2; r.append(o); Image.fromarray(cv2.cvtColor(o,cv2.COLOR_BGRA2RGBA)).save(out+f'{i}_{k}.webp',quality=92,method=6)
    mi.append(np.hstack([cv2.resize((q[...,:3]*(q[...,3:]/255.)+235*(1-q[...,3:]/255.)).astype(np.uint8),(430,int(430*(y1-y0)/(x1-x0))),interpolation=cv2.INTER_CUBIC) for q in r]))
json.dump(ba,open(out+'ba.json','w'))
if len(sys.argv)>1: cv2.imwrite(sys.argv[1],np.vstack(mi))
