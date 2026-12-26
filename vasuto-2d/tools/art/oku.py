import sys; sys.path.insert(0,'/tmp/claude-0/s/068880560709/scratchpad/v2')
from kit import *
start(); W,H,UP=3800,1730,1040
def build():
    ground(yfar=2.2,tile=1.0,col='#34345a'); night((4,75,34),12,sky='#1a3a7e',low='#7a5aa8',amb=1.5,moonp=4.5,fill=3.0)
    ir=mat('iron','#1d1a2c',.4,.8); st=mat('stone','#6a6490',.6,noise=.8,bump=.4); dk=mat('trim','#4a3a62',.45,noise=.5); wh=mat('white','#b8b0d8',.6,noise=.5)
    box(-16,16,2.2,2.5,-.2,.62,st); box(-16,16,2.12,2.58,.62,.72,dk)
    for i in range(33): x=-13+i*.8; cyl(x,2.35,.7,1.55,.02,ir,n=8)
    [tube([(-16,2.35,z),(16,2.35,z)],.026,ir) for z in(1.55,1.12)]
    # 階段室
    b=brick('#7a6a9a','#302a4c'); wall(-12.9,-9.2,0,3.3,[(-11.4,-10.3,0,2.3)],b,0); box(-9.35,-9.2,0,2.6,0,3.3,b,0); box(-13.1,-9.0,-.2,2.8,3.3,3.5,dk); room(-11.4,-10.3,0,2.3,2.2,12,power=80); front(-11.4,-10.3,.02,2.3,1); panel(-12.25,2.0,.9,1.1,-.2,'#ff9a4a','#ffd070',3); put('industrial_wall_lamp',-10.85,-.02,2.6,.35); lamp('POINT',-10.85,-.4,2.55,'#ffb868',40,.08); ball(-10.85,-.18,2.62,.09,mat('lampg','#ffd08a',.4,emit=26),1,'lit')
    # 水のタンク
    for x in(-11.9,-10.5): 
        for y in(.8,2): cyl(x,y,3.5,4.4,.06,ir,n=10)
    cyl(-11.2,1.4,4.4,6.2,.95,mat('tank','#5a8a9a',.4,.4,noise=.7),n=40); cyl(-11.2,1.4,6.2,6.6,1.0,dk,.1,40); [tube([(-11.2+cos(a)*.97,1.4+sin(a)*.97,z) for a in [2*pi*i/40 for i in range(40)]],.02,ir,closed=True) for z in(4.7,5.3,5.9)]; tube([(-9.9,-.1,0),(-9.9,-.1,3.4)],.05,mat('pipe','#8a6a8a',.4,.6))
    # 室外機と管
    for i,x in enumerate((-8.3,-7.2,-6.1)): put('exterior_aircon_unit',x,1.3,.12,.85,0,['unit_rusted' if i==1 else 'unit']) ; box(x-.45,x+.45,1.1,1.6,0,.14,dk)
    tube([(-8.8,1.7,.3),(-5.5,1.7,.3),(-5.5,1.7,0)],.05,mat('pipe','#8a6a8a',.4,.6)); tube([(-8.8,1.8,.5),(-5.3,1.8,.5),(-5.3,1.8,0)],.04,mat('pipe','#8a6a8a',.4,.6))
    # 物干し
    for x in(-4.6,-.8): cyl(x,.6,0,2.5,.035,ir,n=10); box(x-.02,x+.02,.2,1.0,2.4,2.46,ir)
    for y in(.25,.95): tube(sag((-4.6,y,2.43),(-.8,y,2.43),.06),.008,ir)
    for x,w,h,c in((-4.2,.7,1.05,'#c8b8f0'),(-3.35,.55,.8,'#ffb0c8'),(-2.6,.8,1.25,'#a8d8f0'),(-1.6,.6,.95,'#ffd8a8')):
        n=14; v=[]; [v.extend([(x+w*i/n,.25+.05*sin(i*1.3+x)*j,2.4-h*j/5+.04*sin(i*.6)*j/5) for i in range(n+1)]) for j in range(6)]; poly(v,[(j*(n+1)+i,j*(n+1)+i+1,(j+1)*(n+1)+i+1,(j+1)*(n+1)+i) for j in range(5) for i in range(n)],mat('cloth',c,.8),smooth=True)
    # 温室
    gx0,gx1=.4,3.6; [box(x-.03,x+.03,.1,.16,0,2.0,wh) for x in(gx0,1.2,2.0,2.8,gx1)]; [box(gx0,gx1,.1,.16,z-.025,z+.025,wh) for z in(.05,.7,2.0)]; pk=(2.0,1.0,2.9)
    for x in(gx0,1.2,2.0,2.8,gx1): tube([(x,.13,2.0),(x,1.0,2.85),(x,1.9,2.0),(x,1.9,0)],.03,wh)
    tube([(gx0,1.0,2.85),(gx1,1.0,2.85)],.035,wh); [box(gx0+.1,gx1-.1,y,y+.4,z-.04,z,mat('wood','#5a3420',.5,noise=1,nscale=6,planks=6)) for y,z in((1.3,.75),(1.5,1.3),(.7,.45))]; [bush(gx0+.3+i*.42,.9 if i%2 else 1.45,.45 if i%2 else .78,.24,[PK,WI,None][i%3],i,260,pot=.16) for i in range(7)]; [bush(gx0+.4+i*.5,1.6,1.32,.2,[WI,PK][i%2],i+9,240,pot=.14) for i in range(6)]
    for x in(1.2,2.0,2.8): ball(x,.9,2.35,.075,mat('bulb','#ffcf8a',.3,emit=42),1.1,'lit'); tube([(x,.9,2.4),(x,1.0,2.85)],.006,ir); lamp('POINT',x,.85,2.25,'#ffa858',75,.08)
    # ベンチ、望遠鏡、灯りの糸
    put('painted_wooden_bench',5.6,.5,0,.95,0); put('Lantern_01',5.0,.15,0,.36); ball(5.0,.15,.17,.06,mat('lampg','#ffd08a',.4,emit=22),1,'lit'); lamp('POINT',5.0,-.05,.3,'#ffb060',14,.06); put('vintage_suitcase',6.7,.6,0,.5,0,['_02'])
    for a in(0,2.1,4.2): tube([(8.1,.6,1.15),(8.1+cos(a)*.45,.6+sin(a)*.45,0)],.02,ir)
    t=cyl(0,0,-.55,.6,.07,mat('scope','#e8d0f0',.25,.6),.1); t.location=(8.1,.6,1.3); t.rotation_euler=(.35,.95,0)
    for x in(-9,-4.9,-.5,4.2,9.4): cyl(x,1.9,0,3.7 if x!=-9 else 3.9,.03,ir,n=8)
    q=[(-9,1.9,3.8),(-4.9,1.9,3.6),(-.5,1.9,3.6),(4.2,1.9,3.6),(9.4,1.9,3.6),(14,1.9,3.8)]
    for a,b_ in zip(q,q[1:]): g=sag(a,b_,.55,9); tube(g,.008,ir); [(ball(p[0],p[1],p[2]-.07,.055,mat('bulb2',['#ffcf8a','#ff9ac8','#8af0ff'][i%3],.3,emit=26),1.2,'lit'),lamp('POINT',p[0],p[1]-.1,p[2]-.12,['#ffb060','#ff80b8','#60e0ff'][i%3],8,.05)) for i,p in enumerate(g) if 0<i<9]
    # 裏から見える大きな看板とアンテナ
    for x in(10.2,12.2): cyl(x,1.6,0,4.2,.07,ir,n=10); tube([(x,1.6,3.4),(x,2.6,.2)],.04,ir)
    panel(11.2,3.7,3.0,1.9,1.45,'#ff5aa8','#ffb060',41,e=3.6); panel(10.3,1.7,.9,.8,1.45,'#38d8d0','#a8fff0',43); 
    for i in range(5): z=5.0-.0+i*.28; tube([(-7.2-.5+.06*i,2.2,z),(-7.2+.5-.06*i,2.2,z)],.012,ir)
    cyl(-7.2,2.2,0,6.4,.03,ir,n=8); [bush(x,1.6,0,r,f,i+40,pot=.35) for i,(x,r,f) in enumerate(((-5.0,.36,WI),(4.2,.34,PK),(6.9+.4,.3,None),(9.3,.4,PK),(-9.0,.32,PK),(12.9,.4,WI)))]
build(); camera(W,H,UP,2)
render(sys.argv[1],W,H,int(sys.argv[2]),int(sys.argv[3]))
