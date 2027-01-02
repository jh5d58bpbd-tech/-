# くり返せる面（一辺 1）：板・漆喰・瓦・石積み・柱・鉄板・かや・葉。高さを数式で彫って、ごく細かい網にする
from fushi import *
def men(kind,res=420,ma=.12):
    g=G('面・'+kind); dp=g.p('彫りの深さ',1.,0,3); w=1+2*ma; m=S(g,g.raw('GeometryNodeMeshGrid',[w,w,int(res*w),int(res*w)]).outputs[0]); P=g.pos(); x,y=P.x+.5,P.y+.5; tau=6.28318
    no=lambda f,d=3.,o=0.,ax=1.,ay=1.: g.noise(g.vec(g.cos(x*tau)*ax+o,g.sin(x*tau)*ax+o*1.7,g.cos(y*tau)*ay),f/tau,d,.55,g.sin(y*tau)*ay+o*.3)-.5
    md=lambda a,n: g.m('FLOORED_MODULO',a,float(n)); hori=None
    def moku(k): return no(3.,4.,k,7.,.8)*.010+no(9.,3.,k+5,5.,.5)*.005 # 木目：たてに長い
    if kind=='ita':
        u=x*4.; i=md(g.fl(u),4); f=g.abs(g.fr(u)-.5); id_=g.white(i+3.); gap=g.ss(.455,.495,f); h=id_*.018-gap*.055+moku(1.)*1.3+no(3.,2.,9.)*.006; v=g.fr(y*2.)-.5; n=g.len(g.vec((g.abs(f-.30))*.25,v*.5,0.)); h=h+g.ss(.012,.007,n)*.008; hori=gap
    elif kind=='shikkui':
        cr=no(2.,4.,2.); k=g.ss(.010,.0,g.abs(cr))*g.ss(.02,.12,no(2.,2.,7.)); ha=g.ss(.19,.215,no(2.5,4.,13.)); id_=g.noise(P,0.)*0.+.5+no(2.,2.,4.); h=no(3.,3.,1.)*.020+no(26.,3.,3.)*.007-k*.012-ha*.022; hori=g.max(k,ha*.6)
    elif kind=='kawara':
        v=y*4.; r=g.fl(v); u=x*4.+md(r,2)*.5; i=md(g.fl(u),4)+md(r,4)*7.; f=g.fr(u); q=g.fr(v); id_=g.white(i+1.); rib=g.cos((f-.5)*3.0)**2.; lip=g.ss(.0,.06,q); h=rib*.060+(1.-q)*.040*lip+id_*.008+no(14.,3.,2.)*.004; gap=g.max(g.ss(.465,.495,g.abs(f-.5)),1.-lip); h=h-gap*.020; hori=gap*.8
    elif kind=='ishizumi':
        v=y*4.+no(3.,2.,5.)*.16; r=g.fl(v); u=x*3.+g.white(md(r,4)+2.)*3.+no(3.,2.,8.)*.16; i=md(g.fl(u),3)+md(r,4)*5.; id_=g.white(i+6.); fx=.5-g.abs(g.fr(u)-.5); fy=.5-g.abs(g.fr(v)-.5); d=g.smin(fx*1.33,fy,.10); gap=g.ss(.085,.030,d); h=g.ss(.03,.17,d)*.050+id_*.022+no(8.,5.,1.)*.022-gap*.02; hori=gap
    elif kind=='hashira': id_=.5+no(1.5,2.,2.,3.,.5); k=g.ss(.014,0.,g.abs(no(2.,2.,6.,5.,.35)))*g.ss(.02,.10,no(2.,1.,3.)); h=moku(4.)*1.1+no(2.,2.,1.)*.012-k*.022; hori=k
    elif kind=='tetsu':
        u,v=x*2.,y*2.; id_=g.white(md(g.fl(u),2)+md(g.fl(v),2)*3.+1.); fx,fy=.5-g.abs(g.fr(u)-.5),.5-g.abs(g.fr(v)-.5); d=g.min(fx,fy); gap=g.ss(.022,.008,d); a,b=g.fr(u*4.)-.5,g.fr(v*4.)-.5; ry=g.ss(.19,.07,g.len(g.vec(a,b,0.)))*g.ss(.20,.18,d); h=id_*.006-gap*.016+ry*.013+no(3.,2.,2.)*.012+no(18.,3.,4.)*.0025; hori=gap
    elif kind=='kaya': id_=.5+no(4.,2.,1.,6.,.8); st=no(7.,3.,2.,9.,.7); dn=g.fr(y*3.); h=st*.075+(1.-dn)*.03*g.ss(0.,.08,dn); hori=g.ss(.02,-.14,st)
    elif kind=='juhi': # 木の皮：たてに長いうろこ
        u=x*5.+no(2.,3.,3.,1.,.6)*1.6; i=md(g.fl(u),5); v=y*1.5+g.white(i+2.)*3.+no(3.,2.,6.)*.5; r=g.fl(v); id_=g.white(i+md(r*2.,3)*5.+1.); fx=.5-g.abs(g.fr(u)-.5); gap=g.ss(.17,.03,fx+no(6.,3.,8.,3.,.8)*.22); h=(1.-gap)*.055+no(7.,4.,2.,5.,.6)*.045+no(22.,3.,4.,2.,1.)*.010; hori=gap
    elif kind=='iwahada': # 崖と峰：層と割れ目
        cr=no(1.6,4.,2.,1.4,.8); k=g.ss(.016,0.,g.abs(cr)); ly=g.sin(y*tau*5.+no(2.,3.,5.)*9.); id_=.5+no(1.5,2.,4.); h=no(2.,5.,1.)*.16+ly*.012+no(9.,4.,3.)*.045-k*.05; hori=k
    elif kind=='ha': u=g.abs(x-.5)*2.; id_=.5+no(2.,2.,1.); ve=g.abs(g.fr(y*6.-u*1.6)-.5); mi=g.ss(.07,.0,u); h=g.ss(.13,0.,ve)*-.008*(1.-u)+mi*-.016+no(6.,2.,2.)*.006; hori=g.max(g.ss(.10,0.,ve)*.35*(1.-u),mi*.5)
    m=g.store(m,'id',id_); m=g.store(m,'hori',hori); g.out(g.n('GeometryNodeSetPosition',{'Geometry':m,'Offset':g.vec(0.,0.,h*dp)})); return g
