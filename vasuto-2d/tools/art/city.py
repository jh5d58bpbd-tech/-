import sys; sys.path.insert(0,'.'); import types
src=open('far.py').read().split("def sky(")[0]; exec(src)
def tower(d,e,x,base,w,h,kind,body,edge,wins,q,S):
    """d=形 e=光"""
    def R(x0,y0,x1,y1,c): d.rectangle([x0*S,y0*S,x1*S,y1*S],fill=c)
    top=base-h; segs=[(x,w,base,top)]
    if kind==1: segs=[(x,w,base,base-h*.62),(x+w*.12,w*.76,base-h*.62,base-h*.84),(x+w*.26,w*.48,base-h*.84,top)]
    if kind==2: 
        n=7; segs=[(x+w*.5*(i/n)**1.6*.9,w*(1-(i/n)**1.6*.9),base-h*i/n,base-h*(i+1)/n) for i in range(n)]
    if kind==3: segs=[(x,w,base,base-h*.9)]; d.polygon([(x*S,(base-h*.9)*S),((x+w)*S,(base-h*.9)*S),((x+w)*S,(base-h*.96)*S),((x+w*.35)*S,top*S),(x*S,(base-h*.96)*S)],fill=body)
    for sx,sw,b,t in segs:
        R(sx,t,sx+sw,b,body); R(sx,t,sx+sw*.18,b,tuple(int(a*.55+c*.45) for a,c in zip(body,edge))); R(sx+sw*.18,t,sx+sw*.2,b,edge)
        cw,ch=6,9; dens=q.uniform(.12,.5); col=q.choice(wins); y=t+8
        while y<b-6:
            row=q.random()<.10; X=sx+4
            while X<sx+sw-6:
                if row or q.random()<dens: c=col if q.random()<.75 else q.choice(wins); e.rectangle([X*S,y*S,(X+cw*.55)*S,(y+ch*.42)*S],fill=c+(int(255*q.uniform(.35,1)),))
                X+=cw
            y+=ch
    cx=x+w*.5 if kind!=3 else x+w*.3
    if kind in(1,2) or q.random()<.4: L=q.uniform(20,90); d.line([(cx*S,top*S),(cx*S,(top-L)*S)],fill=body,width=int(2.4*S)); e.ellipse([(cx-2)*S,(top-L-2)*S,(cx+2)*S,(top-L+2)*S],fill=(255,110,130,255))
def sign(e,x,y,w,h,c,q,S):
    e.rounded_rectangle([x*S,y*S,(x+w)*S,(y+h)*S],radius=w*.3*S,outline=c+(255,),width=int(2.2*S)); k=int(h/w)
    for i in range(k): cy=y+(i+.5)*h/k; m=q.randrange(3); s=w*.24; B=[(x+w/2-s)*S,(cy-s)*S,(x+w/2+s)*S,(cy+s)*S]; (e.ellipse(B,outline=c+(255,),width=int(2*S)) if m==0 else e.arc(B,40,300,fill=c+(255,),width=int(2*S)) if m==1 else e.line([B[0],cy*S,B[2],cy*S],fill=c+(255,),width=int(2*S)))
C=lambda s:tuple(int(s[i:i+2],16) for i in(1,3,5))
def city(n,W,H,rows,haze,wins,seed,signs):
    S=2; q=random.Random(seed); out=np.zeros((H,W,3),np.float32); al=np.zeros((H,W),np.float32); gl=np.zeros((H,W,3),np.float32)
    for ri,(hmin,hmax,wmin,wmax,body,edge,hz) in enumerate(rows):
        im=Image.new('RGBA',(W*S,H*S),C(body)+(0,)); d=ImageDraw.Draw(im); el=Image.new('RGBA',(W*S,H*S),(0,0,0,0)); e=ImageDraw.Draw(el); x=-20
        class D: 
            pass
        while x<W:
            w=q.uniform(wmin,wmax); h=hmin+(hmax-hmin)*q.random()**2.2; tower(d,e,x,H,w,h,q.choice([0,0,1,1,2,3]),C(body)+(255,),C(edge)+(255,),[C(c) for c in wins],q,S); 
            if ri>0 and q.random()<signs: sh=q.uniform(50,120); sign(e,x+w*.6,H-h+q.uniform(20,h*.3+21),14+ri*5,sh,C(q.choice(['#40f0e0','#ff6ac8','#ffa050','#a070ff'])),q,S)
            x+=w*q.uniform(.75,1.35)
        a=np.asarray(im.resize((W,H),Image.LANCZOS)).astype(np.float32)/255; l=np.asarray(el.resize((W,H),Image.LANCZOS)).astype(np.float32)/255; y=np.linspace(0,1,H)[:,None,None]; col=a[...,:3]*(1-hz*y**1.5)+hx(haze)*hz*y**1.5; lum=l[...,:3]*l[...,3:]; k=a[...,3:]; out=out*(1-k)+col*k; gl=gl*(1-k)+lum*k*(1-hz*.4*y); al=al+(1-al)*k[...,0]
    out=kuwahara(np.where(al[...,None]>.02,out,out),3); g=gl+cv2.GaussianBlur(gl,(0,0),4)*1.3+cv2.GaussianBlur(gl,(0,0),14)*.9; save(n,1-(1-np.clip(out,0,1))*(1-np.clip(g,0,1)),al)
W1=['#ffd08a','#ffb060','#8ae8ff','#ff9ad0','#c8b0ff']
city('far_eki',2600,820,[(180,560,50,110,'#3a4a92','#6a8ac8',.75),(120,470,60,130,'#2a3278','#5a78c0',.6),(60,280,70,150,'#1e2258','#4a58a0',.42)],'#e890b0',W1,3,.35)
city('far_syo',2600,820,[(220,640,60,120,'#2c5a92','#6ac0d8',.75),(140,520,70,140,'#263a7c','#58a0c8',.6),(60,300,70,150,'#241f58','#6a58a8',.42)],'#f098b8',W1,14,.5)
city('far_oku',3000,760,[(160,680,50,100,'#2f7898','#80e0d8',.75),(90,360,60,130,'#3a5492','#78a8d0',.65),(40,200,60,140,'#3a3a7a','#8a78b8',.55)],'#ffb898',W1,25,.25)
