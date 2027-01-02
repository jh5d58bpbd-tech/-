# 高精細の形：岩・木は符号付き距離場（SDF）、下草と家は Geometry Nodes の組み立て。引数はみなモディファイアに残る
import math
from fushi import *
pi=math.pi
def rand(g,se,i): return g.white(se*17.13+i*3.71,True)*2+(-1.,-1.,-1.)
def iwa(res=96):
    g=G('岩'); se=g.p('種',3.); hy=g.p('たて',.8,.2,2); wx=g.p('よこ',1.1,.4,2); k=g.p('角のまるみ',.1,0,.6); dp=g.p('面の深さ',.72,.3,1); ar=g.p('荒さ',.15,0,.6); so=g.p('層',.05,0,.3); wa=g.p('割れ目',.05,0,.3)
    P=g.pos(); q=g.vec(P.x/wx,P.y,P.z/hy); big=g.vec(g.noise(q,1.1,2,.5,se)-.5,g.noise(q,1.1,2,.5,se+9)-.5,g.noise(q,1.1,2,.5,se+21)-.5); q=q+big*(ar*1.6)
    d=g.len(q)-1.18
    for i in range(11): # 平らな面で切り落とす。切り口の角は丸める
        r=rand(g,se,i); a=i*2.39996; n=g.nrm(g.vec(r.x*.45+math.cos(a),r.y*.45+math.sin(a),r.z*.9)); d=g.smax(d,g.dot(q,n)-(dp+(r.x*.5+.5)*.24),k)
    lay=g.sin((P.z+g.noise(P,1.6,2,.5,se)*.55)*19.); d=d+lay*so*.35+(g.noise(P,3.4,5,.55,se)-.5)*ar*.55+(g.noise(P,11.,4,.6,se)-.5)*ar*.16
    cr=g.voro(P+big*1.6,.75,se,'DISTANCE_TO_EDGE'); d=d+g.ss(.035,0.,cr)*wa*g.ss(.42,.62,g.noise(P,1.3,1,.5,se+4))
    d=g.smax(d,P.z*-1-.42,.05) # 底は平ら（土の中）
    b=1.75; t=g.topo((-b,-b,-.6),(b,b,1.9),(res,res,int(res*2.5/3.5))); g.out(g.mesh(g.grid(t,d*-1))); return g
def ki(vox=.030,ha=False):
    """幹 → 枝 → 小枝・根。線の上に玉を並べて SDF にし、つなぎ目を溶かしてから、樹皮を刻む"""
    g=G('木'); I={n:g.p(n,d) for n,d in dict(種=5.,高さ=3.,太さ=.3,曲がり=.34,枝の長さ=1.5,枝の上がり=.55,根の張り=.9,樹皮の深さ=.03).items()}; ne=g.p('枝の数',6,1,16,'Int'); se=I['種']; H=I['高さ']; R=I['太さ']
    idx=g.n('GeometryNodeInputIndex'); par=lambda: g.n('GeometryNodeSplineParameter')
    line=lambda a,b,c: g.n('GeometryNodeCurvePrimitiveLine',{0:a,1:b}) and g.n('GeometryNodeResampleCurve',{'Curve':g.n('GeometryNodeCurvePrimitiveLine',{0:a,1:b}),'Count':c})
    move=lambda geo,off: g.n('GeometryNodeSetPosition',{'Geometry':geo,'Offset':off})
    rad=lambda geo,r: g.store(geo,'r',r)
    def wig(p,s,a): return g.vec(g.noise(p,s,2,.5,se)-.5,g.noise(p,s,2,.5,se+13)-.5,g.noise(p,s,2,.5,se+29)-.5)*a
    # 幹
    t=par(); P=g.pos(); tr=line(g.vec(0.,0.,-.35),g.vec(0.,0.,H),40); tr=rad(tr,R*(1.-t*.62)+R*.55*g.ss(.20,0.,t)); tr=move(tr,g.vec(g.sin(t*3.6+se)*I['曲がり']*t,g.cos(t*2.9+se*1.7)*I['曲がり']*t,0.)+wig(P,.9,.25)*t)
    # 大枝：幹の上半分に、黄金角でひらく
    def eda(moto,cnt,L,up,lo,hi,r0,r1,tw,oya=1):
        pts=g.n('GeometryNodePoints',{'Count':cnt}); u=(g.fl(idx/oya)+.5)/g.m('MAXIMUM',g.fl((cnt*1.)/oya),1.) if oya!=1 else (idx+.5)/g.m('MAXIMUM',cnt,1.); a=idx*2.39996+se*1.3+tw
        smp=g.raw('GeometryNodeSampleCurve',mode='FACTOR'); oya!=1 and g.t.links.new(g.m('FLOORED_MODULO',idx,oya).o,smp.inputs['Curve Index']); g.t.links.new(moto.o,smp.inputs['Curves']); g.t.links.new((u*(hi-lo)+lo).o,smp.inputs['Factor']); pts=g.n('GeometryNodeSetPosition',{'Geometry':pts,'Position':S(g,smp.outputs['Position'],True)})
        dr=g.nrm(g.vec(g.cos(a),g.sin(a),up)); rot=g.n('FunctionNodeAlignRotationToVector',{'Vector':dr},v=True); le=L*(1.05-u*.45)*(g.white(idx*1.7+se+tw)*.4+.8)
        cv=line((0,0,0),(0,0,1),22); w=par(); cv=rad(cv,(1.-w)**.8*(r0-r1)+r1); ins=g.n('GeometryNodeInstanceOnPoints',{'Points':pts,'Instance':cv,'Rotation':rot,'Scale':g.vec(1.,1.,le)}); ins=g.n('GeometryNodeRealizeInstances',[ins]); P2=g.pos()
        return move(ins,wig(P2,1.5,.60)*w+g.vec(0.,0.,w*w*.28*up))
    b1=eda(tr,ne,I['枝の長さ'],I['枝の上がり'],.52,.98,R*.46,R*.10,0.)
    b2=eda(b1,ne*4,I['枝の長さ']*.52,I['枝の上がり']*.8,.35,.98,R*.17,R*.055,2.,ne)
    # 根
    ni=7; a=idx*(2*pi/ni)+se; rp=g.n('GeometryNodePoints',{'Count':ni,'Position':g.vec(0.,0.,.20)}); rc=line((0,0,0),(0,0,1),18); w=par(); rc=rad(rc,R*.44*(1.-w*.78)); ri=g.n('GeometryNodeInstanceOnPoints',{'Points':rp,'Instance':rc,'Rotation':g.n('FunctionNodeAlignRotationToVector',{'Vector':g.nrm(g.vec(g.cos(a),g.sin(a),-.12))},v=True),'Scale':g.vec(1.,1.,I['根の張り']*(g.white(idx+se)*.5+.75))}); ri=g.n('GeometryNodeRealizeInstances',[ri]); rc=move(ri,wig(g.pos(),2.1,.42)*w+g.vec(0.,0.,w*w*-.26))
    if ha: # 葉の場所：枝の先のほうの点と、根もとからの割合
        w=par(); q=g.raw('GeometryNodeJoinGeometry'); [g.t.links.new(g.store(x,'saki',w).o,q.inputs[0]) for x in (b1,b2)]; g.out(g.n('GeometryNodeCurveToPoints',{'Curve':S(g,q.outputs[0]),'Count':9})); return g
    al=g.raw('GeometryNodeJoinGeometry'); [g.t.links.new(x.o,al.inputs[0]) for x in (tr,b1,b2,rc)]; al=S(g,al.outputs[0])
    pt=g.n('GeometryNodeCurveToPoints',{'Curve':al,'Length':.035},mode='LENGTH'); ra=g.n('GeometryNodeInputNamedAttribute',{'Name':'r'},data_type='FLOAT')
    sd=g.n('GeometryNodePointsToSDFGrid',{'Points':pt,'Radius':g.max(ra,vox*1.3),'Voxel Size':vox}); sd=g.n('GeometryNodeSDFGridFillet',[sd,6]); sd=g.n('GeometryNodeSDFGridMean',[sd,1,1])
    me=g.n('GeometryNodeGridToMesh',[sd,0.,0.]); me=g.n('GeometryNodeSubdivisionSurface',{'Mesh':me,'Level':1}); P=g.pos(); nn=g.n('GeometryNodeInputNormal',v=True)
    # 樹皮：たてに長いすじと、うねり。細い枝では浅く
    q=g.vec(P.x,P.y,P.z*.20)+wig(P,2.,.22); ba=g.voro(q,10.,se,'DISTANCE_TO_EDGE'); fine=g.noise(g.vec(P.x,P.y,P.z*.3),26.,3,.6,se)-.5; thick=g.ss(.9*1.,0.,g.len(g.vec(P.x,P.y,g.max(P.z-H*.55,0.)*1.4)))
    me=g.n('GeometryNodeSetPosition',{'Geometry':me,'Offset':nn*((g.ss(0.,.30,ba)-.75)*I['樹皮の深さ']*(thick*.85+.15)+fine*I['樹皮の深さ']*.35)}); g.out(me)
    return g
def kusa(haba):
    """下草：一枚の葉を、そりの付いた帯で作り、株のまわりへ黄金角で並べる"""
    g=G('下草'); se=g.p('種',1.); n=g.p('葉の数',11,1,60,'Int'); L=g.p('葉の長さ',.45); W=g.p('葉のはば',.17); c=g.p('そり',.9); idx=g.n('GeometryNodeInputIndex')
    nx=2 if haba else 1; ny=5 if haba else 4; q=g.raw('GeometryNodeMeshGrid',[1.,1.,nx+1,ny+1]); m=S(g,q.outputs[0]); P=g.pos(); t=P.y+.5; u=P.x*2
    sh=g.m('POWER',g.sin(g.m('POWER',t,.8)*(pi*.97)+.06),.75) if haba else (1.-t)**.6; a=c*t*1.5
    m=g.store(m,'u',P.x+.5); m=g.store(m,'t',t); m=g.n('GeometryNodeSetPosition',{'Geometry':m,'Position':g.vec(u*W*.5*sh,g.sin(a)*L/c*.66*t**.15,g.sin(a*.5+.35)*L*.9*t+g.abs(u)*W*.16*sh)})
    k=g.white(idx*3.3+se); k2=g.white(idx*5.1+se+4); a=idx*2.39996+k*.7; r=k2*.05+.02; pt=g.n('GeometryNodePoints',{'Count':n,'Position':g.vec(g.cos(a)*r*-1.,g.sin(a)*r*-1.,0.)})
    i=g.n('GeometryNodeInstanceOnPoints',{'Points':pt,'Instance':m,'Rotation':g.vec((k2-.35)*.75,0.,a-pi/2),'Scale':(g.white(idx*7.7+se)*.55+.62)}); i=g.store(i,'id',k,'INSTANCE'); g.out(g.n('GeometryNodeRealizeInstances',[i])); return g

# ---- 家の部材。寸法は atai.json の ie。面取りした角材と、丸い瓦を並べて組む
def kakuzai(g,w,h,a,b,ch=.014):
    """面取りした角材。a から b まで"""
    pr=g.n('GeometryNodeCurvePrimitiveQuadrilateral',[w,h],mode='RECTANGLE'); pr=g.n('GeometryNodeFilletCurve',{'Curve':pr,'Count':1,'Radius':ch}); return g.n('GeometryNodeCurveToMesh',{'Curve':g.n('GeometryNodeCurvePrimitiveLine',{0:a,1:b}),'Profile Curve':pr,'Fill Caps':True})
def awase(g,L):
    j=g.raw('GeometryNodeJoinGeometry'); [g.t.links.new(x.o,j.inputs[0]) for x in L]; return S(g,j.outputs[0])
def narabe(g,m,n,p,off): return g.n('GeometryNodeRealizeInstances',[g.n('GeometryNodeInstanceOnPoints',{'Points':g.n('GeometryNodeMeshLine',{'Count':n,'Start Location':p,'Offset':off},count_mode='TOTAL',mode='OFFSET'),'Instance':m})])
def maru(g,r,l,n):
    c=g.n('GeometryNodeMeshCylinder',{'Vertices':n,'Radius':r,'Depth':l},fill_type='NGON'); return g.n('GeometryNodeTransform',{'Geometry':c,'Rotation':(pi/2,0.,0.)})
def ie(part,far=False):
    """+Y が家の外、+Z が上。noki＝軒先の瓦（はば 1.24）、mune＝棟（はば 1）、taruki＝垂木（はば 1.1）、mado＝格子窓（1×1）"""
    g=G('家・'+part); sp=g.p('瓦のはば',.31); rr=g.p('丸瓦の太さ',.072); hb=g.p('柱の太さ',.24); tk=g.p('垂木の間',.55); ks=g.p('格子の太さ',.045); n=6 if far else 10
    if part=='noki':
        a=narabe(g,maru(g,rr,.20,n),4,g.vec(sp*-1.5,0.,.02),g.vec(sp,0.,0.)); L=[a]
        if not far: b=narabe(g,maru(g,rr*.55,.235,6),4,g.vec(sp*-1.5,0.,.02),g.vec(sp,0.,0.)); L+=[b]
        L+=[kakuzai(g,.05,.11,g.vec(sp*-2.,-.02,-.045),g.vec(sp*2.,-.02,-.045),.016)]; g.out(awase(g,L))
    elif part=='mune':
        L=[kakuzai(g,.07,.40,(-.5,0.,.035),(.5,0.,.035),.016),kakuzai(g,.07,.30,(-.5,0.,.110),(.5,0.,.110),.016)]; c=g.n('GeometryNodeTransform',{'Geometry':maru(g,.098,1.,n),'Rotation':(0.,0.,pi/2),'Translation':(0.,0.,.19)}); L+=[c]
        if not far: L+=[narabe(g,g.n('GeometryNodeTransform',{'Geometry':maru(g,.116,.045,n),'Rotation':(0.,0.,pi/2)}),2,(-.25,0.,.19),(.5,0.,0.))]
        g.out(awase(g,L))
    elif part=='taruki': g.out(narabe(g,kakuzai(g,.085,.065,(0.,-.75,.10),(0.,.02,-.04),.010),2,g.vec(tk*-.5,0.,0.),g.vec(tk,0.,0.)))
    elif part=='mado':
        w=.085; L=[kakuzai(g,w,.10,(-.5-w,.02,y),(.5+w,.02,y),.014) for y in(-w/2,1+w/2)]+[kakuzai(g,w,.09,(x,.02,0.),(x,.02,1.),.014) for x in(-.5-w/2,.5+w/2)]+[kakuzai(g,.05,.20,(-.66,.06,-.11),(.66,.06,-.11),.014)]
        if not far: L+=[narabe(g,kakuzai(g,ks*.8,.03,(0.,.0,0.),(0.,.0,1.),.006),4,(-.3,0.,0.),(.2,0.,0.)),kakuzai(g,.03,.026,(-.5,-.004,.36),(.5,-.004,.36),.006),kakuzai(g,.03,.026,(-.5,-.004,.70),(.5,-.004,.70),.006)]
        g.out(awase(g,L))
    return g
def oni(vox=.012):
    """棟の端の飾り瓦。雲の形（顔は付けない）"""
    g=G('鬼瓦'); P=g.pos(); k=g.p('まるみ',.03); q=g.vec(g.abs(P.x),P.y,P.z); ball=lambda c,r,f: (g.len(g.vec((q.x-c[0]),(q.y)*f,(q.z-c[1])))-r)
    d=g.smin(ball((0.,.30),.15,1.3),ball((.17,.13),.12,1.3),k); d=g.smin(d,ball((.27,.02),.08,1.2),k); d=g.smin(d,ball((0.,.05),.19,1.5),k); d=g.smin(d,ball((0.,.47),.055,.8),.05)
    ring=lambda c,r: g.abs(g.len(g.vec(q.x-c[0],0.,q.z-c[1]))-r); gr=g.ss(.020,.0,g.min(ring((0.,.30),.085),ring((.17,.13),.065)))*g.ss(.03,.06,g.abs(q.y)); d=d+gr*.018; d=g.smax(d,P.z*-1.-.06,.02)
    t=g.topo((-.42,-.2,-.1),(.42,.2,.6),(70,34,58)); g.out(g.mesh(g.grid(t,d*-1))); return g
