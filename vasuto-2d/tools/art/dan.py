import sys; sys.path.insert(0,'/tmp/claude-0/s/068880560709/scratchpad/v2')
from kit import *
start(); W,H,UP=3800,1730,1040; K=int(sys.argv[1][1]); q=random.Random(K)
def mist_water(col): 
    m=water(-60,60,-12,300,0,1.5).data.materials[0]; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=rgb(col); b.inputs['IOR'].default_value=2.0; [setattr(n.inputs['Strength'],'default_value',.12) for n in m.node_tree.nodes if n.type=='BUMP']
def tilt(o,a,b=0): o.rotation_euler=(a,b,o.rotation_euler[2]); return o
def one():
    """帰り道を忘れた駅。水にうかぶ待合と、進まない時計"""
    mist_water('#0c2a4a'); night((-2,75,20),9,sky='#123a6a',low='#2a7a9a',amb=1.1,moonp=2.4,fill=1.9); dk=mat('trim','#3a4a72',.45,noise=.5); st=mat('stone','#6a7aa8',.5,noise=.8,bump=.4)
    for r in range(4):
        x=-9.5+r*6.33; isle(x,.2,2.2,.12,'#5a6a98',r+3); door(x+2.9,.5,.05,2.4,1.1,['#ffb868','#8af0e0','#ff9ac0','#ffe0a0'][r],5,-.25); 
        for s in(-1,1): cyl(x+s*1.5,.9,.1,3.1,.06,dk,n=10)
        box(x-1.9,x+1.9,.3,1.5,3.1,3.2,dk); [lantern(x+s*.9,.5,2.62,['#ffb060','#8af0e0'][(r+(s>0))%2],.13,p=7,drop=.3) for s in(-1,1)]
        put('painted_wooden_bench',x-.5,.55,.12,.9,0); bush(x+1.3,.3,.12,.3,[WI,PK][r%2],r,pot=.3)
    for i,(x,y,z,h,a) in enumerate(((-11.6,2.5,.6,2.4,.2),(-7.4,3,2.3,2.0,-.35),(-4.7,1.2,.35,2.3,.12),(-1.4,3.5,2.9,2.2,.4),(1.2,1.4,1.0,1.7,-.2),(5.1,3,2.5,2.3,.3),(7.9,1.3,.4,2.3,-.12),(11.3,2.6,2.0,2.5,-.3))): tilt(put('vintage_grandfather_clock_01',x,y,z,h),0,a)
    for i in range(14): x=-12+i*1.85; tilt(put('wall_clock',x+q.uniform(-.4,.4),q.uniform(0,3),q.uniform(3.2,6.6),q.uniform(.5,1.2)),q.uniform(-.3,.3),q.uniform(-.8,.8))
    for i in range(7): x=-11+i*3.6; tilt(put('vintage_suitcase',x+q.uniform(-.5,.5),q.uniform(-.8,.2),q.uniform(.02,.1),.5,q.uniform(-.6,.6),['_0%d'%(1+i%2)]),-1.2)
    for i in range(60): x=-14+i*.5; box(x,x+.16,5,6.6,.02,.1,mat('wood','#5a4a6a',.6))
    for y in(5.3,6.3): tube([(-20,y,.14),(20,y,.14)],.035,mat('rail','#c8d8f0',.2,.9))
    for x in(-8,3,13): cyl(x,4.6,0,4.2,.06,dk,n=10); ball(x,4.45,3.7,.17,mat('sig','#ff7a8a' if x<0 else '#6af0d0',.3,emit=14),1,'lit'); lamp('POINT',x,4.2,3.7,'#ff7a8a' if x<0 else '#6af0d0',40,.1)
    paper(40,-13,13,-1,4,.6,6,5,.4)
def two():
    """言えなかった言葉。閉じた扉、逆さの傘、しまわれた手紙"""
    mist_water('#1c1442'); night((9,75,24),8,sky='#241a62',low='#8a4a9a',amb=1.1,moonp=2.2,fill=1.9); st=mat('stone','#7a6a9a',.5,noise=.8,bump=.4); wd=mat('wood2','#6a4258',.5,noise=1,nscale=6,planks=6)
    C=['#c84a6a','#e8a04a','#3a9aa8','#8a5ac8','#d86aa8','#4a6ac8','#f0d0b0']
    for r in range(4):
        x=-9.5+r*6.33; isle(x,.1,2.3,.12,'#6a5a90',r+13); [door(x+(k-1)*1.25,1.1+abs(k-1)*.25,.12,2.3,.95,['#ffb868','#ff9ac0','#a8c0ff'][(k+r)%3],[0,4,0][(k+r)%3],(k-1)*-.3,['#5a3a5a','#3a4a6a','#7a4a4a'][(k+r)%3],ajar=.0 if (k+r)%3!=1 else .5) for k in range(3)]; door(x+3.1,.3,.05,2.5,1.15,'#ffe0a8',5.5,-.25,'#8a6a8a')
        put('standing_chalkboard_01',x-1.7,-.2,.12,.95,.4); bush(x+1.9,-.1,.12,.3,[PK,WI][r%2],r,pot=.3); panel(x-.1,3.6+.35*(r%2),1.7,.6,.9,*[('#ff7a9a','#ffb0a0'),('#8a6aff','#d0a0ff'),('#38d0c8','#a0f0ff'),('#ffa04a','#ffd880')][r],60+r,e=2.4)
    for i in range(30): umbrella(-13+i*.92+q.uniform(-.3,.3),q.uniform(.3,4.5),q.uniform(3.6,7.2),q.uniform(.45,.8),C[i%7],(q.uniform(-.5,.5)+(pi if i%4==0 else 0),q.uniform(-.5,.5),q.random()*6),i%5==2)
    for i in range(7): umbrella(-11.5+i*3.9,q.uniform(-1,0),.35,.55,C[(i*3)%7],(q.uniform(1.2,1.9),q.uniform(-.5,.5),q.random()*6))
    for i in range(9): x=-12+i*3; tilt(put('korean_public_payphone_01' if i%2 else 'vintage_telephone_wall_clock',x,2.6,q.uniform(1.5,3.4),.7),0,q.uniform(-.4,.4))
    paper(150,-13,13,-1.5,4.5,.3,6.5,8,.45); [lantern(-12+i*2.7,2.2+(i%3)*.6,2.6+(i%2)*1.5,['#ff86a8','#ffb060','#b48aff'][i%3],.17,p=8,drop=2.5) for i in range(10)]
def tri():
    """自分の帰り道。月へのぼる石段と、灯りの残る窓"""
    mist_water('#141a4a'); night((2,75,30),13,sky='#1c2a72',low='#5a6ac8',amb=1.3,moonp=3.4,fill=2.0); wh=mat('white','#d8d0f0',.5,noise=.4)
    for r in range(4):
        x=-9.5+r*6.33; isle(x,.1,2.3,.12,'#8a86c0',r+23); stairs(x+1.2,.8+.3*(r%2),.1,9+r*2,1.3,.26,.2,'#a8a0d8'); door(x+2.9,-.1,.05,2.4,1.1,['#ffd890','#ffb0c8','#a8e8ff','#fff0c8'][r],6,-.25,'#8a80b8'); bush(x-1.6,.1,.12,.32,[WI,PK][r%2],r,pot=.3)
        # 小さな家
        hx,hz=x-.7,.12; box(hx-.8,hx+.8,.9,2.1,hz,hz+1.5,wh); poly([(hx-1,.7,hz+1.45),(hx+1,.7,hz+1.45),(hx,.7,hz+2.35),(hx-1,2.3,hz+1.45),(hx+1,2.3,hz+1.45),(hx,2.3,hz+2.35)],[(0,1,2),(3,5,4),(0,2,5,3),(1,4,5,2)],mat('roof',['#5a4a9a','#8a4a7a','#3a6a9a','#9a6a5a'][r],.4,noise=.6)); box(hx-.5,hx-.05,.87,.9,hz+.5,hz+1.1,mat('win','#ffc878',.4,emit=5),0,'lit'); box(hx+.2,hx+.62,.87,.9,hz,hz+1.05,mat('doorh','#6a4a5a',.5)); lamp('AREA',hx-.28,.6,hz+.8,'#ffb868',22,.5,rot=(-pi/2,0,0))
    for i in range(16): 
        x=-13+i*1.75+q.uniform(-.3,.3); y=q.uniform(1.5,5); z=q.uniform(3.2,7.4); w=q.uniform(.35,.6); a=q.uniform(-.3,.3); on=i%3!=1; b=set(bpy.data.objects); box(-w-.08,w+.08,-.06,.06,-w*1.3-.08,-w*1.3,wh); box(-w-.08,w+.08,-.06,.06,w*1.3,w*1.3+.08,wh); [box(k*w-.04,k*w+.04,-.05,.05,-w*1.3,w*1.3,wh) for k in(-1,0,1)]; box(-w,w,-.03,.03,-.03,.03,wh); box(-w,w,.0,.02,-w*1.3,w*1.3,mat('wl',['#ffc878','#ff9ac0','#8ad8ff'][i%3],.4,emit=4) if on else mat('dark','#1a2448',.12,.1),0,'lit' if on else None)
        for o in set(bpy.data.objects)-b: o.location=(x,y,z); o.rotation_euler=(0,a,q.uniform(-.0,.0)+a*.5)
    for i in range(22): isle(-14+i*1.33,q.uniform(2,8),q.uniform(.15,.5),q.uniform(1.6,7),'#8a86c0',i+50,.35)
    [ball(-13+i*1.4+q.uniform(-.4,.4),q.uniform(0,5),q.uniform(1,7),.045,mat('st','#fff0c8',.3,emit=22),1,'lit') for i in range(20)]; paper(26,-13,13,-1,4,.6,6,15,.6)
[one,two,tri][K-1](); camera(W,H,UP,0)
render(sys.argv[2],W,H,int(sys.argv[3]),int(sys.argv[4]))
