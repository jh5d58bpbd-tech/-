"""図面の読み取りを、答えを見ずに試すための手書き風の図面を3枚作る（弱・中・強の傾き、影、かすれ。毎回2か所を汚す）。

    python3 tests/手書き図面を作る.py 出力フォルダ 手書き風フォント.ttf

zumen1〜3.jpg を先に読んで値を書き出し、そのあとで seikai1〜3.json と照らす。汚した所を「要確認」にできれば合格。
"""
import json, random, secrets, sys, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
D, FONT = sys.argv[1], sys.argv[2]
def F(s): return ImageFont.truetype(FONT, s)
def make(n, level):
    r=random.Random(secrets.randbits(64)); R=lambda a,b,s=10: r.randrange(a,b+1,s)
    W,H=R(5400,8200),R(4200,6200); CH=R(2350,2900)
    px=W-R(1500,2300); pz=R(1400,1900)          # トイレ：右上 px..W × 0..pz
    ds=R(250,450); dw=R(650,800)                # 扉（西側の壁、上から）
    es=R(500,1500); ew=R(850,1600)              # 入口（南）
    ws=R(500,1200); ww=R(1200,2000); wb=R(700,1000,50) # 窓（西、北から）
    cl=R(2000,3000); cd=R(500,700); cx=R(300,600); cz=R(700,1100); cn=r.randint(3,5); chh=R(900,1050)
    tw=R(600,800,50); td=R(600,800,50); tx=R(1200,2200); tz=H-R(1300,1500); tn=2; 
    T=dict(幅=W,奥行=H,天井高=CH,トイレ幅=W-px,トイレ奥行=pz,扉始点=ds,扉幅=dw,入口始点=es,入口幅=ew,窓始点=ws,窓幅=ww,窓下端=wb,
           カウンター長さ=cl,カウンター奥行=cd,カウンターx=cx,カウンターz=cz,カウンター高さ=chh,椅子=cn,卓x=tx,卓z=tz,卓幅=tw,卓奥行=td)
    hide=r.sample(['窓幅','カウンター長さ','入口幅','トイレ奥行','卓x','天井高'],2)
    k=0.17; ox,oy=330,330; iw,ih=int(W*k)+800,int(H*k)+720
    im=Image.new('RGB',(iw,ih),(250,248,240)); d=ImageDraw.Draw(im); ink=(40,42,60)
    rn=np.random.default_rng(secrets.randbits(32))
    for y in range(0,ih,42): d.line((0,y,iw,y),fill=(214,226,232),width=1)
    for x in range(0,iw,42): d.line((x,0,x,ih),fill=(214,226,232),width=1)
    P=lambda x,z:(ox+x*k,oy+z*k)
    def line(a,b,w=4):
        L=max(2,int(np.hypot(b[0]-a[0],b[1]-a[1])/40)); o=rn.normal(0,1.3,(L+1,2))
        pts=[(a[0]+(b[0]-a[0])*i/L+o[i][0],a[1]+(b[1]-a[1])*i/L+o[i][1]) for i in range(L+1)]; d.line(pts,fill=ink,width=w,joint='curve')
    def text(x,y,t,key=None,rot=0,s=34):
        f=F(s); w=int(f.getlength(t))+12; q=Image.new('RGBA',(w,s+18),(0,0,0,0)); ImageDraw.Draw(q).text((6,4),t,font=f,fill=ink)
        q=q.rotate(rot+rn.normal(0,2.5),expand=True,resample=Image.BICUBIC); x0,y0=int(x-q.width/2),int(y-q.height/2); im.paste(q,(x0,y0),q)
        if key in hide:                          # 汚れで読めない
            for _ in range(70):
                a=x+rn.normal(0,q.width/3.2); b=y+rn.normal(0,q.height/3.2); e=rn.uniform(7,18); c=int(rn.uniform(95,150)); d.ellipse((a-e,b-e*.7,a+e,b+e*.7),fill=(c,c-10,c-25))
    def dimh(x1,x2,z,off,t,key=None):
        a,b=P(x1,z),P(x2,z); y=a[1]+off; line((a[0],y),(b[0],y),2)
        for q in (a,b): line((q[0],y-10),(q[0],y+10),2)
        text((a[0]+b[0])/2,y-24,t,key)
    def dimv(z1,z2,x,off,t,key=None):
        a,b=P(x,z1),P(x,z2); xx=a[0]+off; line((xx,a[1]),(xx,b[1]),2)
        for q in (a,b): line((xx-10,q[1]),(xx+10,q[1]),2)
        text(xx-26,(a[1]+b[1])/2,t,key,90)
    line(P(0,0),P(W,0),8); line(P(W,0),P(W,H),8); line(P(0,H),P(es,H),8); line(P(es+ew,H),P(W,H),8); line(P(0,0),P(0,ws),8); line(P(0,ws+ww),P(0,H),8)
    for o in (-8,0,8): line((ox+o,P(0,ws)[1]),(ox+o,P(0,ws+ww)[1]),2)
    line(P(px,0),P(px,ds),7); line(P(px,ds+dw),P(px,pz),7); line(P(px,pz),P(W,pz),7)
    line(P(px,ds),P(px+dw,ds),3)
    line(P(es,H),P(es+ew*.55,H),3); a=P(es+ew*.45,H); b=P(es+ew,H); line((a[0],a[1]+9),(b[0],b[1]+9),3)
    c=[P(cx,cz),P(cx+cl,cz),P(cx+cl,cz+cd),P(cx,cz+cd)]
    for u,v in zip(c,c[1:]+c[:1]): line(u,v,4)
    for i in range(cn):
        q=P(cx+cl*(i+.5)/cn,cz+cd+230); d.ellipse((q[0]-24,q[1]-24,q[0]+24,q[1]+24),outline=ink,width=3)
    c=[P(tx-tw/2,tz-td/2),P(tx+tw/2,tz-td/2),P(tx+tw/2,tz+td/2),P(tx-tw/2,tz+td/2)]
    for u,v in zip(c,c[1:]+c[:1]): line(u,v,4)
    for s in (-1,1):
        q=P(tx+s*(tw/2+230),tz); d.ellipse((q[0]-24,q[1]-24,q[0]+24,q[1]+24),outline=ink,width=3)
    q=P(W-450,430); d.ellipse((q[0]-32,q[1]-42,q[0]+32,q[1]+42),outline=ink,width=3); d.rectangle((q[0]-36,q[1]-72,q[0]+36,q[1]-44),outline=ink,width=3)
    dimh(0,W,0,-190,str(W)); dimh(0,px,0,-85,str(px)); dimh(px,W,0,-85,str(W-px)); dimv(0,H,0,-215,str(H))
    dimv(0,ws,0,-100,str(ws)); dimv(ws,ws+ww,0,-100,str(ww),'窓幅')
    dimh(0,es,H,95,str(es)); dimh(es,es+ew,H,95,str(ew),'入口幅')
    dimv(0,pz,W,110,str(pz),'トイレ奥行'); dimv(0,ds,px,-40,str(ds)); dimv(ds,ds+dw,px,-40,str(dw))
    dimh(cx,cx+cl,cz,-42,str(cl),'カウンター長さ'); q=P(cx+cl/2,cz+cd/2); text(q[0],q[1],f'カウンター D{cd} H{chh}',s=30)
    dimh(0,cx,cz+cd,60,str(cx)); dimv(0,cz,cx,14,str(cz))
    q=P(tx,tz); text(q[0],q[1],f'{tw}×{td}',s=26); dimh(0,tx,tz,130,str(tx),'卓x'); dimv(tz,H,tx,170,str(H-tz))
    q=P(px+(W-px)/2,pz*.75); text(q[0],q[1],'トイレ'); q=P(W*.62,H*.55); text(q[0],q[1],'客席'); q=P(W*.8,H*.72); text(q[0],q[1],f'CH={CH}','天井高')
    q=P(0,ws+ww/2); text(q[0]+95,q[1]+60,f'窓下 {wb}',s=28); q=P(es+ew/2,H); text(q[0],q[1]-34,'入口',s=30)
    a=np.array(im)[...,::-1].astype(np.float32); h,w=a.shape[:2]
    ang=[0.8,3.5,-5][level]; M=np.vstack([cv2.getRotationMatrix2D((w/2,h/2),ang*(1 if rn.random()<.5 else -1),0.93),[0,0,1]])
    p=[0,2e-5,6e-5][level]; M=np.array([[1,0,0],[0,1,0],[p,p*.6,1]])@M
    a=cv2.warpPerspective(a,M,(w,h),borderValue=(92,110,128))
    yy,xx=np.mgrid[0:h,0:w]; sh=1-[0.1,0.3,0.45][level]*np.clip((xx*.8+yy*.6-w*.45)/(w*.5),0,1); a*=sh[...,None]
    if level: a=255-(255-a)*[1,.75,.55][level]*1.0; a*=0.93
    a=cv2.GaussianBlur(a,(0,0),[.5,1.0,1.5][level]); a+=rn.normal(0,[2,5,8][level],a.shape)
    cv2.imwrite(f'{D}/zumen{n}.jpg',np.clip(a,0,255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,[88,70,45][level]])
    json.dump({'正解':T,'読めない':hide},open(f'{D}/seikai{n}.json','w'),ensure_ascii=False)
for i in range(3): make(i+1,i)
