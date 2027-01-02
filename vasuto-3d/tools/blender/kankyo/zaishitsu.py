# 質感（PBR）：色・ラフネス・メタリックを、形から読んだ「ふち」「くぼみ」「上向き」で変える。数字は atai.json の hyomen と zentai
import bpy
from fushi import *
def tukuru(name,h,z,tile=False):
    """Principled につないだ質感。焼く時は kaku() で、出す値だけを光らせる"""
    ma=bpy.data.materials.new(name); t=ma.node_tree; t.nodes.clear(); g=G(name,tree=t)
    def val(n,v): q=t.nodes.new('ShaderNodeValue'); q.label=n; q.name=n; q.outputs[0].default_value=v; return S(g,q.outputs[0])
    def rgb(n,v): q=t.nodes.new('ShaderNodeRGB'); q.label=n; q.name=n; q.outputs[0].default_value=(*v,1); return S(g,q.outputs[0],True)
    A,B=rgb('色',h['色']),rgb('色2',h['色2']); ro=val('ラフネス',h['ラフネス']); me=val('メタリック',h['メタリック']); we=val('ふちの摩耗',h['ふちの摩耗']*z['ふちの摩耗']); du=val('ほこり',h['ほこり']*z['ほこり']); sc=val('傷',h['傷']*z['傷'])
    geo=t.nodes.new('ShaderNodeNewGeometry'); pt=S(g,geo.outputs['Pointiness']); N=S(g,geo.outputs['Normal'],True); P=S(g,geo.outputs['Position'],True)
    if tile: # 端がつながる模様。平面を四次元の輪に巻く
        tau=6.28318; cx,sx,cy,sy=g.cos(P.x*tau),g.sin(P.x*tau),g.cos(P.y*tau),g.sin(P.y*tau)
        no=lambda f,d=3.,r=.5,o=0.,ax=1.,ay=1.: g.noise(g.vec(cx*ax+o,sx*ax+o*1.7,cy*ay),f/tau,d,r,sy*ay*1.+o*.3)
    else: no=lambda f,d=3.,r=.5,o=0.,ax=1.,ay=1.: g.noise(g.vec(P.x*ax+o,P.y*ax+o*1.7,P.z*ay),f*.45,d,r)
    at=t.nodes.new('ShaderNodeAttribute'); at.attribute_name='id'; idn=S(g,at.outputs['Fac']); ak=t.nodes.new('ShaderNodeAttribute'); ak.attribute_name='hori'; hori=S(g,ak.outputs['Fac']) # 面ごとの番号、彫りの深さ
    st=lambda a: g.ss(.28,.72,a); ed=g.ss(.506,.545,pt); ko=g.ss(.494,.455,pt); big=st(no(3.,3.)); mid=st(no(9.,4.,.6,3.)); fin=st(no(34.,3.,.6,7.))
    wear=g.min(ed*we*(mid*.8+.35)*1.3,1.)
    s1=g.ss(.030,0.,g.abs(no(5.,1.,.4,11.,6.,.5)-.5)); s2=g.ss(.030,0.,g.abs(no(5.,1.,.4,17.,.5,6.)-.5)); kizu=g.min((s1+s2)*g.ss(.52,.66,no(6.,2.,.5,23.))*sc,1.)
    dust=g.min((ko*.75+g.ss(.45,.95,N.z if not tile else big)*g.ss(.35,.8,big)*.55)*du*1.5,1.)
    c=g.mix(A,B,g.min(g.max((idn-.5)*.9+big*.8+(mid-.5)*.5+.08,0.),1.)); c=c*(1.-hori*.55)*(.70+fin*.36+mid*.28-ko*.22)
    wc=g.mix(c*1.75+(.03,.028,.025),(.52,.50,.47),me*.75); c=g.mix(c,wc,wear*.85); c=g.mix(c,c*1.5+(.02,.02,.02),kizu*.6); c=g.mix(c,(.30,.265,.225),dust*.42)
    sabi=me*g.ss(.52,.68,no(4.,4.,.6,31.)+ko*.25); c=g.mix(c,(.235,.088,.038),sabi*.8)
    r=ro+(mid-.5)*.30+(fin-.5)*.14-wear*.20+kizu*.14+dust*.28+sabi*.38; r=g.min(g.max(r,.06),1.); m=me*(1.-dust*.8)*(1.-sabi*.92)
    col=g.n('ShaderNodeCombineColor',[c.x,c.y,c.z],v=True); pb=t.nodes.new('ShaderNodeBsdfPrincipled'); t.links.new(col.o,pb.inputs['Base Color']); t.links.new(r.o,pb.inputs['Roughness']); t.links.new(m.o,pb.inputs['Metallic'])
    out=t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(pb.outputs[0],out.inputs[0]); em=t.nodes.new('ShaderNodeEmission'); orm=g.n('ShaderNodeCombineColor',[r,m,wear],v=True)
    an=t.nodes.new('ShaderNodeAmbientOcclusion'); an.only_local=True; an.samples=16; an.inputs['Distance'].default_value=.6; aoc=S(g,an.outputs['Color'],True) # 自分の形だけでかげりを見る。軽い形が上にかぶさっても黒くならない
    return ma,dict(ao=aoc,t=t,out=out,pb=pb,em=em,base=col,orm=orm)
def kaku(k,what):
    t=k['t']; [t.links.remove(l) for l in list(k['out'].inputs[0].links)]
    if what=='pbr': t.links.new(k['pb'].outputs[0],k['out'].inputs[0]); return
    t.links.new(k[what].o,k['em'].inputs[0]); t.links.new(k['em'].outputs[0],k['out'].inputs[0])
