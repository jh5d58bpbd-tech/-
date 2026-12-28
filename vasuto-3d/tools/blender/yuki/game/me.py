# 目もと：設定画の目を真正面へ展開した絵を下地に、まぶた・瞳・光を同じ位置へくっきり描き起こす → me.png（透明度＝使う範囲）
import numpy as np,cv2; from scipy.interpolate import PchipInterpolator as PI
import utsu_me; S=utsu_me.S; a=utsu_me.e_().astype(np.float32)/255; Q=2; OX,OY=350,380
def cur(P,n=160): P=np.array(P,float); d=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]; return (PI(d,P)(np.linspace(0,d[-1],n))+[OX,OY])*Q
A=cv2.resize(a,None,fx=Q,fy=Q,interpolation=cv2.INTER_CUBIC); h,w=A.shape[:2]; Y,X=np.mgrid[0:h,0:w].astype(np.float32)
def poly(p,s): m=np.zeros((h,w),np.float32); cv2.fillPoly(m,[np.round(p*16).astype(np.int32)],1,cv2.LINE_AA,4); return cv2.GaussianBlur(m,(0,0),s) if s else m
def band(p,wd,s): # 太さの変わる線
    m=np.zeros((h,w),np.float32)
    for i in range(len(p)-1): cv2.line(m,tuple(int(v*16) for v in p[i]),tuple(int(v*16) for v in p[i+1]),1.,max(1,int(round(wd[i]*Q))),cv2.LINE_AA,4)
    return cv2.GaussianBlur(m,(0,0),s*Q)
def mix(c,m,k=1.): global A; m=np.clip(m*k,0,1)[...,None]; A=A*(1-m)+np.array(c[::-1],np.float32)*m
EY=[dict(up=[(292,286),(268,248),(228,210),(172,190),(118,190),(66,204)],lo=[(292,288),(262,297),(205,301),(150,297),(102,275),(66,204)],wing=[(66,204),(36,208),(4,218)],I=(214,236),r=66,cat=(180,226),c2=(238,268),sc=(.80,.68,.68),br=(.44,.26,.15),t=np.linspace(0,1,159)),
    dict(up=[(592,270),(624,226),(668,184),(720,161),(776,156),(828,170),(868,192)],lo=[(592,272),(636,289),(692,295),(762,284),(828,246),(868,192)],wing=[(868,192),(886,188),(906,176)],I=(768,212),r=77,cat=(812,204),c2=(738,256),sc=(.86,.74,.73),br=(.38,.20,.13),t=np.linspace(0,1,159))]
MK=np.zeros((h,w),np.float32); rg=np.random.default_rng(3)
for e in EY:
    up,lo=cur(e['up']),cur(e['lo']); op=poly(np.vstack([up,lo[::-1]]),0); sm=cv2.GaussianBlur(op,(0,0),1.2*Q); ix,iy=[(v+o)*Q for v,o in zip(e['I'],(OX,OY))]; r=e['r']*Q; d=np.hypot(X-ix,(Y-iy)); s0=A.copy()
    # 白目：設定画の桃色の白、下と奥は少し暗く
    L=A.copy(); A=L; mix(e['sc'],sm,.80); inn=cv2.GaussianBlur(op,(0,0),11*Q); mix((.52,.30,.28),sm*np.clip(1.25-inn*1.35,0,1),.75)
    # 瞳：ふちは濃く、下がわに明るい茶
    im_=np.clip((r-d)/(3.2*Q)+.5,0,1)*sm; mix((.115,.055,.05),im_,.96); rr=d/r; th=np.arctan2(Y-iy,X-ix); fib=.80+.20*np.interp(th,np.linspace(-np.pi,np.pi,130),rg.random(130)); low=np.clip((Y-iy)/r*.75+.55,0,1); mix(e['br'],im_*np.clip((.90-rr)/.22,0,1)*np.clip((rr-.28)/.25,0,1)*low*fib,.92); mix((.05,.025,.03),im_*np.clip((.46-rr)/.20,0,1),.88)
    # 上まぶたが落とす影
    ys=np.interp(X[0],np.sort(up[:,0]),up[np.argsort(up[:,0]),1]); sh=np.clip(1-(Y-ys[None])/(46*Q),0,1)**1.2; mix((.10,.045,.05),sm*sh,.86)
    # 光：設定画と同じ側に縦長、反対の下に弱い照り返し
    cx,cy=[(v+o)*Q for v,o in zip(e['cat'],(OX,OY))]; k=np.exp(-(((X-cx)/(8.5*Q))**2+((Y-cy)/(15*Q))**2)**1.6); mix((1.,.95,.86),k*sm,.96); cx,cy=[(v+o)*Q for v,o in zip(e['c2'],(OX,OY))]; mix((.80,.52,.34),np.exp(-(((X-cx)/(20*Q))**2+((Y-cy)/(9*Q))**2))*im_,.55)
    # 下まぶた：細く赤み
    mix((.55,.27,.24),band(lo,np.full(160,3.),1.4),.55); mix((.90,.62,.56),band(lo+[0,5*Q],np.full(160,3.),1.8),.35)
    # 上まぶたの線：目頭は細く、目じりへ太く、上のふちはぼかす
    t=np.linspace(0,1,160); mix((.20,.075,.075),band(up-[0,5*Q],6+13*t,4.5),.75); mix((.075,.03,.04),band(up,3.5+12*t**.8,1.1),.97); wg=cur(e['wing']); mix((.09,.035,.045),band(wg,14*(1-t)**.8+1.5,1.5),.92); sd=np.sign(wg[-1,0]-wg[0,0])
    for q in(): p=up[int(q*159)]; tip=p+np.array([sd*(20+8*q),-15-6*q])*Q; mid=(p+tip)/2+np.array([sd*3,4])*Q; cv=(PI([0,.5,1],np.array([p,mid,tip]))(np.linspace(0,1,30))); mix((.09,.035,.045),band(cv,np.linspace(6,1,30),.9),.85)
    # ふたえの線
    cr=up-np.array([0,1.])*np.interp(t,[0,.25,.6,1],[4,20,25,15])[:,None]*Q; mix((.58,.27,.23),band(cr[14:],np.full(146,4.),2.2),.42)
    c_=np.vstack([up,lo]).mean(0); MK=np.maximum(MK,np.clip(2.6-2.0*np.sqrt(((X-c_[0]-sd*8*Q)/(200*Q))**2+((Y-c_[1]+8*Q)/(112*Q))**2),0,1))
MK*=np.clip((( 915+OX)*Q-X)/(34*Q),0,1)*np.clip((X-(8+OX)*Q)/(34*Q),0,1)
A=cv2.resize(a,(w,h),interpolation=cv2.INTER_CUBIC)*.72+A*.28 # 高精細にした設定画の目そのものを主に使う
o=cv2.resize(np.dstack([A.clip(0,1),MK]),(1600,1600),interpolation=cv2.INTER_AREA); cv2.imwrite('me.png',(o*255).round().astype(np.uint8)); cv2.imwrite(S+'ev/nagare.jpg',np.vstack([(a*255)[480:760,350:1250],o[480:760,350:1250,:3]*255]))
