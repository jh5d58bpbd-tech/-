import sys; sys.path.insert(0,'/tmp/claude-0/s/068880560709/scratchpad/v2')
from kit import *; import kit
start(); W,H,UP=3800,1730,1040
def build():
    ground(river=5.2); water(5.2,60,-2.4,400,-.7); night((17,75,30),7,amb=1.5,moonp=3.5,fill=3.2)
    # 花と古道具の店
    b1=brick('#7a5a86','#3a2c4c'); holes=winholes(-11.2,-5.2,4.4,7.2,4,1)+winholes(-11.2,-5.2,7.2,10,4,1)
    wall(-12.9,-5,0,10,[(-11.2,-5.6,.45,3.0)]+holes,b1); room(-11.2,-5.6,.45,3.0,2.3,3,power=150); front(-11.2,-5.6,.45,3.0,4)
    box(-12.9,-5,-.16,.0,0,.4,mat('stone','#4a4458',.6,noise=.8,bump=.4)); windows(-11.2,-5.2,4.4,7.2,4,1,5); windows(-11.2,-5.2,7.2,10,4,1,9)
    awning(-11.4,-5.4,3.55,1.15,.55,'#0f5a66','#0a3b52'); box(-12.9,-5,-.18,.02,3.75,3.95,mat('corn','#2a2234',.5)); box(-12.9,-5,-.2,.02,7.1,7.3,mat('corn','#2a2234',.5))
    # ネオン：月にとまる鳥
    y=-.32; c='#38e6e0'; box(-10.1,-7.5,-.24,-.02,4.0,5.8,mat('board','#0a2a3a',.35)); neon(arc(-9.1,4.9,.72,.9,5.4,y,26),c); neon(arc(-8.86,4.98,.56,1.15,5.1,y,22),c); neon([(-8.7,y,4.72),(-8.3,y,4.62),(-7.95,y,4.8),(-7.82,y,5.05),(-7.7,y,5.02),(-7.84,y,5.18),(-8.02,y,5.16),(-8.2,y,4.98),(-8.55,y,5.02),(-8.95,y,5.3),(-8.7,y,4.72)],c)
    # 縦の看板
    box(-5.3,-4.5,-.75,-.55,3.9,8.6,mat('board2','#1c0a34',.4)); neon([(-5.24,-.82,3.98),(-4.56,-.82,3.98),(-4.56,-.82,8.5),(-5.24,-.82,8.5)],'#c04cff',closed=True); [glyph(-4.9,4.5+i*.88,.42,.6,-.82,'#ff5ad8',40+i) for i in range(5)]
    [tube([(-4.9,-.6,z),(-4.9,.05,z)],.025,mat('iron','#15121c',.4,.8)) for z in(4.4,8)]
    # 駅舎
    st=mat('stationw','#a88aa8',.6,noise=.7,nscale=4,bump=.3); dk=mat('trim','#4a3a62',.45,noise=.5); ar=[(-3.5,-1.7),(-1.3,1.3),(1.7,3.5)]
    wall(-5,4.3,0,4.6,[(a,b,0,3.0) for a,b in ar],st)
    for a,b in ar:
        r=(b-a)/2; cx=(a+b)/2; n=18; k=.42 if b-a>2 else .5; v=[]; f=[]
        for i in range(n+1): t=pi*i/n; v+=[(cx+cos(t)*r,-.005,2.35+sin(t)*r*k),(cx+cos(t)*r,-.005,3.05),(cx+cos(t)*r,.2,2.35+sin(t)*r*k)]
        for i in range(n): f+=[(i*3,i*3+1,i*3+4,i*3+3),(i*3,i*3+3,i*3+5,i*3+2)]
        poly(v,f,st); tube([(cx+cos(pi*i/n)*(r+.04),-.05,2.35+sin(pi*i/n)*(r*k+.04)) for i in range(n+1)],.055,dk); [box(q-.07,q+.07,-.12,.05,0,2.4,dk) for q in(a-.05,b+.05)]
        [tube([(cx,.12,2.35),(cx+cos(pi*i/6)*r,.12,2.35+sin(pi*i/6)*r*k)],.014,dk) for i in range(1,6)]; box(a,b,.1,.14,2.32,2.38,dk)
        neon([(cx+cos(pi*i/n)*(r+.13),-.1,2.35+sin(pi*i/n)*(r*k+.13)) for i in range(n+1)],'#ff9a4a' if r<1 else '#ff7ab0',.014,e=9)
    # 中：待合、改札
    wl=mat('wallst','#d8a070',.8,noise=.5); box(-3.8,3.8,3.6,3.7,0,3.3,wl,0); box(-3.8,-3.7,.2,3.6,0,3.3,wl,0); box(3.7,3.8,.2,3.6,0,3.3,wl,0); box(-3.8,3.8,.2,3.7,3.2,3.3,wl,0); box(-3.8,3.8,.2,3.6,0,.015,mat('fl','#6a4a3a',.15,noise=.4),0)
    for i in range(5): x=-1.6+i*.8; box(x-.1,x+.1,1.5,2.6,0,1.0,mat('gate','#36506a',.3,.4)); box(x-.08,x+.08,1.49,1.5,.75,.88,mat('gl','#4fe8d0' if i%2 else '#ff8a5a',.3,emit=9),0,'lit')
    for x in(-2.9,2.7): put('painted_wooden_bench',x,1.4,0,.85,0); put('wooden_bookshelf_worn',x,3.2,0,2.0,0)
    for x in(-2.6,-.9,.9,2.6): ball(x,1.5,2.85,.13,mat('globe','#ffd9a0',.4,emit=16),1,'lit'); tube([(x,1.5,2.95),(x,1.5,3.2)],.012,dk); lamp('POINT',x,1.5,2.6,'#ffa858',120,.12)
    lamp('AREA',0,1.8,3.1,'#ffb068',260,6,sy=2); deco(-3.5,3.4,3.59,1.35,2.7,4); [bush(x,2.9,0,.36,f,i+70,pot=.45) for i,(x,f) in enumerate(((-2.1,PK),(-.95,None),(1.0,WI),(3.3,PK)))]; [lantern(x,2.4,2.6,c,.15,p=5,drop=.5) for x,c in((-3.0,'#ff86a8'),(-1.75,'#ffb060'),(.0,'#ff86a8'),(1.6,'#ffb060'),(3.1,'#ff86a8'))]; put('vintage_suitcase',-2.2,1.15,0,.5,.2,['_01']); put('standing_chalkboard_01',1.15,1.0,0,.95,-.3); box(-1.25,1.25,.5,.54,2.42,2.92,mat('bd','#1a1c40',.4)); [motif(-1.0+i*.5,2.67,.15,.49,i%6,mat('bdi',['#ffb060','#50e8e0'][i%2],.4,emit=5)) for i in range(5)]
    [bush(x,-.7,2.5+.1*(i%2),.24,[PK,WI][i%2],120+i,320) for i,x in enumerate((-1.52,1.52))]; wisteria(-1.6,1.6,-1.05,-.85,3.55,16,99,(.2,.5)); wisteria(-4.9,-3.6,-.35,-.1,4.4,12,97,(.4,1.1),PK); leaves([(-4.9+k*.22,-.2,4.45+.05*(k%2),.2) for k in range(7)],900,.05,GR,96); leaves([(4.2+.1*(k%2),-.2,4.6-k*.3,.22) for k in range(10)],1300,.05,GR,95); leaves([(4.15,-.35,4.4-k*.45,.2) for k in range(6)],260,.035,PK,94); put('vintage_grandfather_clock_01',-3.3,3.0,0,2.2)
    # 時計塔。文字盤に数字は入れない
    wall(-1.7,1.7,4.6,9.5,[],st); box(-5,4.4,-.2,.1,4.5,4.72,dk); box(-1.9,1.9,-.22,.1,8.2,8.42,dk); pass
    disc=[(cos(2*pi*i/48)*.92,-.12,6.35+sin(2*pi*i/48)*.92) for i in range(48)]; poly(disc,[tuple(range(48))],mat('face','#ffe9c0',.5,emit=3.2),'lit'); tube(disc,.09,mat('brass','#8a6236',.3,.9),closed=True)
    for i in range(12): a=i*pi/6; tube([(cos(a)*.74,-.14,6.35+sin(a)*.74),(cos(a)*.84,-.14,6.35+sin(a)*.84)],.016 if i%3 else .03,mat('hand','#2a1a2a',.5))
    tube([(0,-.15,6.35),(-.32,-.15,6.7)],.032,mat('hand','#2a1a2a',.5)); tube([(0,-.15,6.35),(.1,-.15,7.05)],.022,mat('hand','#2a1a2a',.5)); lamp('AREA',0,-1.4,6.35,'#ffd08a',18,.9,rot=(-pi/2,0,0))
    for x0,x1,s in((-4.7,-1.9,11),(1.9,4.2,14)): wall(x0-.3,x1+.2,4.72,8,winholes(x0,x1,5.1,7.4,2,1),brick('#8a6490','#3a2c4c')); windows(x0,x1,5.1,7.4,2,1,s,.7,cool=.2)
    box(-5,-1.7,-.25,.3,8,8.25,dk); box(1.7,4.45,-.25,.3,8,8.25,dk); box(4.1,4.35,-.1,9,0,8,b1,0)
    awning(-1.6,1.6,3.95,1.0,.28,'#6a2458','#3a1a50'); [lantern(x,-1.02,3.2,'#ff86a8',.15,p=5) for x in(-1.35,-.45,.45,1.35)]; [lantern(x,-.5,3.2,'#ffb060',.15,p=5) for x in(-4.2,3.95)]
    # 右：川べり
    ir=mat('iron','#15121c',.4,.8); stn=mat('stone','#4a4458',.6,noise=.8,bump=.4); path(); box(6.5,60,-2.55,-2.25,-1,.14,stn); box(9.6,13.8,.6,3.6,-1,.1,stn)
    for i in range(26): x=6.6+i*.7; cyl(x,-2.4,.1,1.02,.025,ir,n=8)
    for z in(1.0,.6): tube([(6.6,-2.4,z),(24,-2.4,z)],.03 if z==1 else .015,ir)
    for i in range(20): y=-2.4+i*1.1; cyl(6.6,y,.1,1.12,.025,ir,n=8) if y<13.4 else None
    [tube([(6.6,-2.4,z),(6.6,13.4,z)],r,ir) for z,r in((1.1,.03),(.65,.015))]
    # 橋
    bw=mat('bridge','#3a2a40',.5,noise=.6); br=[(7+i*1.3,9+i*.2,.0+1.5*sin(pi*i/24)) for i in range(25)]
    for a,b in zip(br,br[1:]): poly([(a[0],a[1],a[2]),(b[0],b[1],b[2]),(b[0],b[1]+2,b[2]),(a[0],a[1]+2,a[2]),(a[0],a[1],a[2]-.25),(b[0],b[1],b[2]-.25)],[(0,1,2,3),(0,4,5,1)],bw)
    for i,p in enumerate(br):
        cyl(p[0],p[1],p[2],p[2]+.95,.035,bw,n=8)
        if i%4==0: ball(p[0],p[1],p[2]+1.12,.11,mat('blamp','#ffc27a',.4,emit=22),1,'lit'); lamp('POINT',p[0],p[1]-.3,p[2]+1.1,'#ffb060',16,.1)
    tube([(p[0],p[1],p[2]+.95) for p in br],.04,bw); tube([(p[0],p[1],p[2]+.5) for p in br],.02,bw)
    # 街灯とベンチ
    for x,y in((4.62,-2.2),(10.4,-2.75)):
        cyl(x,y,0,3.3,.05,ir,.04); tube([(x,y,3.3),(x+.12,y,3.5),(x+.42,y,3.55)],.03,ir); ball(x+.45,y,3.36,.15,mat('lampg','#ffd08a',.4,emit=26),1.1,'lit'); cyl(x+.45,y,3.46,3.56,.2,ir,.05); lamp('POINT',x+.45,y-.1,3.1,'#ffb868',95,.12)
    put('painted_wooden_bench',8.3,-2.95,0,.95,pi)
    # 通りの物
    for i,(x,y,r,f,pt) in enumerate(((-12.2,-.9,.42,WI,.4),(-11.55,-.6,.3,PK,.3),(-10.7,-.55,.3,None,.45),(-10.0,-.6,.26,PK,.25),(-8.6,-.62,.3,PK,.3),(-7.0,-.6,.36,None,.4),(-6.35,-.7,.28,WI,.28),(-5.7,-.6,.32,PK,.35),(-4.55,-.6,.34,WI,.42),(-1.5,-.5,.28,PK,.4),(1.5,-.5,.28,PK,.4),(3.85,-.65,.4,WI,.4),(3.3,-1.0,.24,PK,.25),(9.35,-2.8,.34,PK,.3),(11.2,-2.8,.3,WI,.3),(12.1,-2.8,.4,PK,.35),(7.2,-2.8,.3,None,.3))): bush(x,y,0,r,f,i,pot=pt)
    for i,(x0,x1) in enumerate(((-11.3,-9.6),(-7.6,-5.3))): leaves([(x0+(x1-x0)*k/6,-1.12,3.02-.1*(k%2),.22) for k in range(7)],900,.05,GR,80+i); wisteria(x0,x1,-1.2,-1.0,2.95,9,60+i,(.25,.6),PK if i else WI)
    panel(-2.95,5.2,0,0,0,'#000','#000',1) if False else None
    panel(-3.35,5.05-.95,1.7,.62,-.3,'#ff8a3a','#ffd06a',3); panel(3.05,4.1,1.5,.62,-.3,'#ff6ab8','#ffb0d8',5); panel(-11.95,5.6,1.15,2.3,-.35,'#35d8d0','#8af0ff',8); panel(4.55,5.6,.8,2.2,-.95,'#36d6c8','#b0fff0',12); panel(-6.2,4.7,1.0,1.0,-.32,'#ff9a3a','#ff5a6a',15)
    car(10.9,-4.6,'#c8506a',-1,.0001) if False else None
    tree(11.6,-.2+2,4.4,[(11.4,1.6,4.3,1.2),(12.6,1.6,3.9,1.0),(10.5,1.8,3.9,.85),(11.9,1.2,5.0,.9)],PK,5,12000,.06)
    [bush(x,-.75,z,.2,PK,90,300) for x,z in((-10.9,2.75),(-8.4,2.7),(-6.2,2.8),(-3.62,2.75))]; put('utility_box_02',-2.6+.0,-.3,0,.0001) if False else None
    put('standing_chalkboard_01',-7.5,-1.1,0,.95,.2); put('wooden_crate_01',-10.0,-.95,0,.3,.1); put('vintage_suitcase',2.9,-.5,0,.5,.1,['_02']); put('exterior_aircon_unit',-5.7,-.35,6.5,.7,0,['unit_rusted']); put('korean_public_payphone_01',-4.7+.05,-.12,1.1,.65)
    t1=pole(-5.1,-1.9,8.6); 0; 0
    tree(-13.2,-2.2,6,[(-12.6,-2.2,5.6,1.1),(-13.4,-2.0,6.3,1.3),(-11.7,-2.0,6.1,.8)],GR,2,7000,.09,.2); wisteria(-13.3,-11.2,-2.6,-1.6,5.5,26,3,(.6,1.7))

def path():
    b1=brick('#7a5a86','#3a2c4c'); b2=brick('#8a6490','#3a2c4c'); dk=mat('trim','#4a3a62',.45,noise=.5); fr=mat('frame2','#1c1826',.4); ir=mat('iron','#15121c',.4,.8); wd=mat('wood','#5a3420',.5,noise=1,nscale=6,planks=6)
    g=ground(x0=-60,x1=-59); poly([(4.35,-2.4,.12),(6.7,-2.4,.12),(6.7,16,.12),(4.35,16,.12)],[(0,1,2,3)],g); stn=mat('stone','#4a4458',.6,noise=.8,bump=.4); box(4.3,6.7,-2.42,16,-1,.115,stn)
    box(4.1,4.35,9,14.2,0,8,b1,0); box(4.3,4.42,-.1,14.2,3.7,3.86,dk); box(4.3,4.40,-.1,14.2,.1,.5,mat('stone','#4a4458',.6,noise=.8,bump=.4))
    # 壁の窓と、小さな入口
    def win(y,z,w,h,c,e=2.6,aw=True):
        box(4.35,4.365,y-w/2,y+w/2,z,z+h,mat('pane',c,.3,emit=e),0,'lit')
        for a in(y-w/2,y,y+w/2): box(4.35,4.40,a-.03,a+.03,z,z+h,fr,.006)
        for q in(z,z+h*.62,z+h): box(4.35,4.41,y-w/2-.05,y+w/2+.05,q-.03,q+.03,fr,.006)
        box(4.35,4.56,y-w/2-.1,y+w/2+.1,z-.1,z-.03,wd,.01); lamp('AREA',4.7,y,z+h/2,c,30*w*h,w,rot=(0,-pi/2,0),sy=h)
        if aw:
            col=['#6a2458','#0f5a66'][int(y)%2]; a=mat('awn',col,.55,noise=.7,nscale=5); Z=z+h+.42; poly([(4.35,y-w/2-.15,Z),(4.35,y+w/2+.15,Z),(4.95,y+w/2+.15,Z-.32),(4.95,y-w/2-.15,Z-.32),(4.96,y+w/2+.15,Z-.48),(4.96,y-w/2-.15,Z-.48)],[(0,1,2,3),(3,2,4,5)],a)
    win(1.7,1.15,1.3,1.35,'#ffb060'); win(5.2,1.15,1.5,1.35,'#ffa85a'); win(8.9,1.15,1.2,1.35,'#ff9ac0'); win(12.0,1.15,1.3,1.35,'#ffb060')
    for y,c in((1.5,'#ffb060'),(4.2,'#6fb8ff'),(7.2,'#ffb060'),(10.4,'#ffb060'),(12.8,'#6fb8ff')): win(y,4.5,.9,1.5,c,2,False)
    for i,(y,c) in enumerate(((.55,'#ff86a8'),(3.2,'#ffb060'),(3.75,'#ff86a8'),(6.9,'#ffb060'),(7.45,'#ff86a8'),(10.3,'#ffb060'),(10.85,'#ff86a8'))): tube([(4.35,y,3.3),(4.78,y,3.3)],.018,ir); lantern(4.75,y,2.85,c,.16,p=9,drop=.22)
    for i,(y,r,f,pt) in enumerate(((.5,.3,PK,.35),(2.9,.32,WI,.4),(3.5,.26,PK,.3),(4.0,.3,None,.35),(6.6,.34,PK,.4),(7.2,.26,WI,.3),(7.8,.3,PK,.35),(10.2,.34,WI,.4),(10.9,.28,PK,.3),(13.2,.36,PK,.4))): bush(4.72,y,.12,r,f,200+i,pot=pt)
    for i,y in enumerate((-.6,2.3,5.4,9.2,11.8)): bush(6.42,y,.12,.24,[PK,WI][i%2],230+i,340,pot=.26)
    # 藤の棚
    for y in(6.0,8.6):
        for x in(4.5,6.5): cyl(x,y,.12,3.5,.05,wd)
        box(4.38,6.62,y-.05,y+.05,3.45,3.57,wd)
    for i in range(7): x=4.5+i*.33; box(x-.03,x+.03,5.7,8.9,3.57,3.65,wd)
    leaves([(4.6+.38*i,6.0+.52*j,3.75,.32) for i in range(6) for j in range(6)],7000,.055,GR,300); wisteria(4.5,6.5,5.9,8.7,3.6,70,301,(.4,1.1)); wisteria(4.5,6.5,5.9,8.7,3.6,26,302,(.3,.8),PK)
    # 川側の灯り
    for y in(1.0,4.3,10.6): cyl(6.6,y,.1,2.9,.04,ir,.03); ball(6.6,y,3.02,.14,mat('lampg','#ffd08a',.4,emit=22),1.1,'lit'); lamp('POINT',6.45,y,2.9,'#ffb868',55,.12)
    # つきあたりの家
    wall(4.35,9.2,0,6.4,[(4.9,6.2,0,2.7)],b2,14.0); box(4.35,9.3,13.9,14.0,6.3,6.6,dk); box(4.2,6.9,14.3,16.2,.1,.13,wd,0); box(4.4,6.8,16.1,16.2,0,3.2,mat('wallst','#d8a070',.8,noise=.5),0); lamp('AREA',5.55,15.2,2.9,'#ffa24a',160,1.2)
    for x in(4.86,6.24): box(x-.07,x+.07,13.88,14.05,.1,2.75,dk)
    box(4.8,6.3,13.86,14.05,2.68,2.82,dk); deco(4.6,6.6,16.08,1.0,2.6,11); neon([(5.55+cos(pi*i/18)*.85,13.88,2.82+sin(pi*i/18)*.42) for i in range(19)],'#ff7ab0',.014,e=9)
    disc=[(5.55+cos(2*pi*i/32)*.5,13.93,4.5+sin(2*pi*i/32)*.5) for i in range(32)]; poly(disc,[tuple(range(32))],mat('pane','#ffb060',.3,emit=2.6),'lit'); tube(disc,.05,fr,closed=True); tube([(5.05,13.92,4.5),(6.05,13.92,4.5)],.025,fr); tube([(5.55,13.92,4),(5.55,13.92,5)],.025,fr)
    lantern(4.72,13.6,2.5,'#ff86a8',.18,p=10); lantern(6.42,13.6,2.5,'#ff86a8',.18,p=10)
    tree(7.6,11.4,5.2,[(7.2,11.2,4.9,1.3),(6.3,10.8,5.2,1.0),(8.4,11.6,4.7,1.2),(7.5,10.6,5.9,1.0)],PK,310,14000,.065); box(6.9,8.6,10.6,12.2,-1,.2,stn)
build(); lamp('POINT',7.3,-3.5,3.8,'#ff9ac0',30,.4)
import json
V=json.load(open('views.json')); a=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]; W,H,F,UP=2048,1280,1150,800
vl=S_=kit.S.view_layers[0]; vl.use_pass_z=True; y=kit.S.cycles; kit.S.render.engine='CYCLES'; y.samples=1; y.use_adaptive_sampling=False; y.use_denoising=False; y.max_bounces=0; y.pixel_filter_type='BOX'; y.filter_width=.01
R_=kit.S.render; R_.resolution_x=W; R_.resolution_y=H; R_.resolution_percentage=100; R_.film_transparent=True
if hasattr(R_.image_settings,'media_type'): R_.image_settings.media_type='MULTI_LAYER_IMAGE'
R_.image_settings.file_format='OPEN_EXR_MULTILAYER'; R_.image_settings.color_depth='32'
for k in a:
    x,yy,h=V[int(k)]
    if kit.S.camera: bpy.data.objects.remove(kit.S.camera)
    camera(W,H,UP,x,F,-yy,h,upm=1,w0=x); kit.S.camera.data.shift_y=-(H/2-UP)/W; kit.S.camera.data.clip_start=.05; R_.filepath=f'/tmp/claude-0/s/068880560709/scratchpad/v2/r/z{k}.exr'; bpy.ops.render.render(write_still=True)
