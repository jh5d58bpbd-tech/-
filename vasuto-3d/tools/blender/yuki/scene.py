import bpy,numpy as np,math,sys; from mathutils import Vector,Matrix
import os; S=os.environ['YUKI_WORK'].rstrip('/')+'/'; A=lambda P: np.c_[P[:,0],-P[:,2],P[:,1]]
bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; h=np.load(S+'h5/yuki_head.npz')
def mat(n,**k):
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    for a,v in k.items(): b.inputs[a.replace('_',' ')].default_value=v
    return m,m.node_tree,b
def mesh(n,P,F,uv=None,mt=None,sm=True):
    me=bpy.data.meshes.new(n); me.from_pydata(A(P).tolist(),[],F.tolist())
    if uv is not None: u=me.uv_layers.new(); li=np.zeros(len(me.loops),int); me.loops.foreach_get('vertex_index',li); u.data.foreach_set('uv',uv[li].ravel())
    if sm: me.shade_smooth()
    o=bpy.data.objects.new(n,me); s.collection.objects.link(o); 
    if mt: me.materials.append(mt)
    return o
def tex(nt,p,inp,b):
    x=nt.nodes.new('ShaderNodeTexImage'); x.image=bpy.data.images.load(p); nt.links.new(x.outputs[0],b.inputs[inp]); return x
srgb=lambda c: tuple(((int(c[i:i+2],16)/255+.055)/1.055)**2.4 for i in(0,2,4))+(1,)
# 肌
m,nt,b=mat('肌',Roughness=.48,Subsurface_Weight=.12,Subsurface_Scale=.004,Specular_IOR_Level=.38,Coat_Weight=.08,Coat_Roughness=.3); b.inputs['Subsurface Radius'].default_value=(1,.35,.2); tex(nt,S+'h5/skin.png','Base Color',b); hd=mesh('頭',h['v'],h['f'],h['uv'],m); hd.modifiers.new('s','SUBSURF').levels=1; hd.modifiers['s'].render_levels=1
# 目：白目と瞳（奥まった円盤）、その上に透明な膜
def eye(c,g,r,i):
    n,k=96,128; th=np.linspace(0,np.pi,n+1); ph=np.arange(k)/k*2*np.pi; ai=math.asin(.0095/.0185); z=np.asarray(g); x=np.cross([0,1,0],z); x/=np.linalg.norm(x); y=np.cross(z,x); B=np.stack([x,y,z])
    def sph(fr): t=np.stack([np.sin(th)[:,None]*np.cos(ph),np.sin(th)[:,None]*np.sin(ph),np.cos(th)[:,None]*np.ones(k)],2); return (t*fr[:,None,None]).reshape(-1,3)
    ii=np.arange(n*k).reshape(n,k); j=np.roll(ii,-1,1); F=np.stack([ii,ii+k,j+k,j],2).reshape(-1,4)
    w=np.clip(th/ai,0,1); fr=np.where(th<ai,1-.16*(1-w**4),1.); a=mesh('目%d'%i,sph(fr)*r@B+c,F,mt=EM); at=a.data.attributes.new('q','FLOAT_VECTOR','POINT'); q=np.stack([np.repeat(th/ai,k),np.tile(np.cos(ph),n+1),np.tile(np.sin(ph),n+1)],1); at.data.foreach_set('vector',q.astype(np.float32).ravel())
    fr=1.004+.055*np.clip(1-(th/(ai*1.12))**2,0,1)**1.3; co=mesh('膜%d'%i,sph(fr)*r@B+c,F,mt=CM); co.visible_shadow=False
EM,nt,b=mat('瞳',Roughness=.25,Specular_IOR_Level=.3); N_=nt.nodes; L=nt.links.new
at=N_.new('ShaderNodeAttribute'); at.attribute_name='q'; sep=N_.new('ShaderNodeSeparateXYZ'); L(at.outputs['Vector'],sep.inputs[0])
cr=N_.new('ShaderNodeValToRGB'); L(sep.outputs[0],cr.inputs[0]); div=N_.new('ShaderNodeMath'); div.operation='MULTIPLY'; div.inputs[1].default_value=.5; L(sep.outputs[0],div.inputs[0]); L(div.outputs[0],cr.inputs[0])
e=cr.color_ramp.elements; e[0].position=0; e[0].color=srgb('0c0606'); e[1].position=1; e[1].color=srgb('eadedd')
for p,c in((.17,'0c0606'),(.20,'3c1d12'),(.32,'482313'),(.41,'2a130b'),(.485,'1d0f0d'),(.515,'2a1a18'),(.55,'b9a5a8'),(.75,'d6c8c8')): x=e.new(p); x.color=srgb(c)
# 虹彩のすじと、下がわの明るさ
nz=N_.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=9; nz.inputs['Detail'].default_value=3; cx=N_.new('ShaderNodeCombineXYZ'); sc=N_.new('ShaderNodeVectorMath'); sc.operation='MULTIPLY'; sc.inputs[1].default_value=(.12,1,1); L(at.outputs['Vector'],sc.inputs[0]); L(sc.outputs[0],nz.inputs['Vector'])
mr=N_.new('ShaderNodeMapRange'); L(sep.outputs[2],mr.inputs[0]); mr.inputs[1].default_value=-1; mr.inputs[2].default_value=1; mr.inputs[3].default_value=2.0; mr.inputs[4].default_value=.45
ad=N_.new('ShaderNodeMath'); ad.operation='MULTIPLY'; mr2=N_.new('ShaderNodeMapRange'); L(nz.outputs[0],mr2.inputs[0]); mr2.inputs[1].default_value=.3; mr2.inputs[2].default_value=.7; mr2.inputs[3].default_value=.65; mr2.inputs[4].default_value=1.45; L(mr2.outputs[0],ad.inputs[0]); L(mr.outputs[0],ad.inputs[1])
gt=N_.new('ShaderNodeMath'); gt.operation='GREATER_THAN'; gt.inputs[1].default_value=1.0; L(sep.outputs[0],gt.inputs[0]); mf=N_.new('ShaderNodeMix'); mf.data_type='FLOAT'; L(gt.outputs[0],mf.inputs[0]); L(ad.outputs[0],mf.inputs[2]); mf.inputs[3].default_value=1
vm=N_.new('ShaderNodeVectorMath'); vm.operation='SCALE'; L(cr.outputs[0],vm.inputs[0]); L(mf.outputs[0],vm.inputs['Scale']); L(vm.outputs[0],b.inputs['Base Color'])
CM=bpy.data.materials.new('膜'); CM.use_nodes=True; nt=CM.node_tree; nt.nodes.clear(); o_=nt.nodes.new('ShaderNodeOutputMaterial'); t_=nt.nodes.new('ShaderNodeBsdfTransparent'); g_=nt.nodes.new('ShaderNodeBsdfGlossy'); g_.inputs['Roughness'].default_value=.02; mx=nt.nodes.new('ShaderNodeMixShader'); fr=nt.nodes.new('ShaderNodeFresnel'); fr.inputs[0].default_value=1.45; nt.links.new(fr.outputs[0],mx.inputs[0]); nt.links.new(t_.outputs[0],mx.inputs[1]); nt.links.new(g_.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],o_.inputs[0])
for i in(0,1): eye(h['C'][i],h['g'][i],float(h['r']),i)
# 毛（まつ毛・まゆ・髪）
def curves(n,Ls,rad,mt,col=None): # Ls: (本数,点数,3)  rad:(本数,点数)
    c=bpy.data.hair_curves.new(n); K,J=Ls.shape[:2]; c.add_curves([J]*K); c.attributes['position'].data.foreach_set('vector',A(Ls.reshape(-1,3)).astype(np.float32).ravel()); a=c.attributes.new('radius','FLOAT','POINT') if 'radius' not in c.attributes else c.attributes['radius']; a.data.foreach_set('value',rad.astype(np.float32).ravel())
    if col is not None: a=c.attributes.new('col','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.c_[col.reshape(-1,3),np.ones(K*J)].astype(np.float32).ravel())
    o=bpy.data.objects.new(n,c); s.collection.objects.link(o); c.materials.append(mt); return o
rg=np.random.default_rng(3); LM,_,_=mat('まつ毛',Base_Color=srgb('1c0d0c'),Roughness=.45); BM,_,_=mat('まゆ',Base_Color=srgb('7f5748'),Roughness=.6)
cen=h['v'].mean(0); R=h['R']; UP=R@np.array([0,1.,0]); FW=R@np.array([0,0,1.]); k_=float(h['k'])
at_=lambda c,t: np.stack([np.interp(t,np.linspace(0,1,len(c)),c[:,d]) for d in range(3)],-1)
for i in(0,1):
    up,lo,c=h['up'][i],h['lo'][i],h['C'][i]; sd=R@np.array([1. if i==0 else -1.,0,0])
    Q=[];W=[]; n=95
    for t in np.sort(rg.uniform(.10,1.0,n)):
        p=at_(up,t); no=(p-c)/np.linalg.norm(p-c); ln=(.0022+.0060*t**1.8)*rg.uniform(.75,1.1)*k_/1.2265*1.2; d0=no*.75+sd*(.15+.75*t**2)-UP*.05; d0/=np.linalg.norm(d0); u=np.linspace(0,1,7)[:,None]; q=p+no*.0002+d0*ln*u*.85+UP*ln*(.25+.55*u)*u; Q.append(q); W.append(.00020*(1-u[:,0]**1.4*.92))
    for t in np.sort(rg.uniform(.45,.98,12)):
        p=at_(lo,t); no=(p-c)/np.linalg.norm(p-c); ln=(.0016+.0016*t)*rg.uniform(.7,1.1); d0=no*.7+sd*(.1+.4*t)-UP*.35; u=np.linspace(0,1,7)[:,None]; Q.append(p+d0*ln*u-UP*ln*.25*u**2); W.append(.00010*(1-u[:,0]*.9))
    curves('まつ毛%d'%i,np.array(Q),np.array(W),LM)
    # まぶたの太い線＋目じりのはね
    t=np.linspace(.03,1,60); p=at_(up,t); no=(p-c)/np.linalg.norm(p-c,axis=1,keepdims=True); e=p[-1]; wd=(p[-1]-p[-6]); wd/=np.linalg.norm(wd); wd=wd*.8+UP*.45+sd*.2; wd/=np.linalg.norm(wd); w=np.linspace(0,1,14)[1:,None]; tail=e+wd*.0075*w-FW*.0045*w**1.3; line=np.vstack([p+no*.0002,tail+no[-1]*.0003]); rr=np.r_[.0008+.0025*np.sin(t*np.pi*.62)**1.2,(.0008+.0025*np.sin(np.pi*.62)**1.2)*(1-w[:,0])**.8]; curves('線%d'%i,line[None],rr[None],LM)
    from mathutils.bvhtree import BVHTree
    if i==0:
        bv=BVHTree.FromPolygons(h['v'].tolist(),h['f'].tolist()); uu=1.72/2400; bp=[]
        for px_,py_ in((1007,171),(1018,166),(1030,161),(1042,158),(1053,157.5),(1063,160),(1072,165)): bp.append(np.array(bv.ray_cast(Vector(((px_-1000)*uu,1.72-py_*uu,1)),Vector((0,0,-1)))[0]))
        bp=np.array(bp); T_=h['T']
    bc=bp if i==0 else (((bp-T_)@R)*[-1,1,1])@R.T+T_; Q=[];W=[]
    for _ in range(620):
        t=rg.beta(1.1,1.0); th_=.0036*min(1,.45+t*2.6)*(1-.72*max(0,(t-.25)/.75)); tg=at_(bc,min(t+.05,1))-at_(bc,max(t-.05,0)); tg/=np.linalg.norm(tg); p=at_(bc,t)+UP*rg.uniform(-.5,.5)*th_; ln=rg.uniform(.0035,.006); d=tg+UP*(.35*(1-t)-.12); u=np.linspace(0,1,6)[:,None]; q=p+d*ln*(u-.3); o=[]
        for z in q: l_,nn,_,_=bv.find_nearest(Vector(z)); o.append(np.array(l_)+np.array(nn)*.00025)
        Q.append(o); W.append(.00009*(1-u[:,0]*.75))
    curves('まゆ%d'%i,np.array(Q),np.array(W),BM)
exec(open(S+'h5/more.py').read()) if '--more' in sys.argv else None
# 撮影
def light(at,pw,col,size,tg=(0,-.05,1.55),g=True):
    l=bpy.data.lights.new('l','AREA'); l.energy=pw; l.color=col; l.size=size; o=bpy.data.objects.new('l',l); o.location=at; o.visible_glossy=g; s.collection.objects.link(o); o.rotation_euler=(Vector(tg)-o.location).to_track_quat('-Z','Y').to_euler()
light((-.5,-1.7,2.2),46,(1,.95,.91),.9); light((1.0,-1.5,1.6),13,(.86,.9,1),1.2,g=False); light((1.0,1.0,1.9),9,(.35,.85,1),.45); light((-1.1,.9,1.8),8,(1,.55,.78),.45); light((0,-3.2,1.2),70,(1,.97,.95),2.2,tg=(0,0,.8),g=False)
LT=[o for o in s.objects if o.type=='LIGHT']; bpy.context.view_layer.update(); M0={o.name:o.matrix_world.copy() for o in LT}
w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.05,.055,.1,1); w.node_tree.nodes['Background'].inputs[1].default_value=1.2
n_=w.node_tree.nodes; l_=w.node_tree.links; b2=n_.new('ShaderNodeBackground'); b2.inputs[0].default_value=(.010,.013,.022,1); mx=n_.new('ShaderNodeMixShader'); lp=n_.new('ShaderNodeLightPath'); l_.new(lp.outputs['Is Camera Ray'],mx.inputs[0]); l_.new(n_['Background'].outputs[0],mx.inputs[1]); l_.new(b2.outputs[0],mx.inputs[2]); l_.new(mx.outputs[0],n_['World Output'].inputs[0]) # 見える背景だけ暗く
c=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',c); s.collection.objects.link(co); s.camera=co; r=s.render; r.engine='CYCLES'; s.cycles.samples=int(next((a[4:] for a in sys.argv if a[:4]=='spp='),24)); s.cycles.use_denoising=True; r.resolution_x,r.resolution_y=map(int,next((a[5:] for a in sys.argv if a[:5]=='size='),'600x700').split('x')); s.view_settings.view_transform='Khronos PBR Neutral'; r.use_persistent_data=True; s.cycles.debug_use_hair_bvh=False; s.cycles_curves.shape='RIBBONS'; s.cycles.max_bounces=8; s.cycles.transmission_bounces=6; r.threads_mode='FIXED'; r.threads=4; s.cycles.transparent_max_bounces=16
V={'1':(0,0,.86,9.,-1.95),'2':(-90,0,.86,9.,-1.95),'3':(180,0,.86,9.,-1.95),'4':(90,0,.86,9.,-1.95),'f':(0,0,1.565,.95,85),'q':(38,.0,1.565,.95,85),'s':(90,0,1.565,.95,85),'l':(-55,0,1.565,.95,85),'b':(180,0,1.565,1.2,85),'e':(0,0,1.555,.62,110),'F':(0,.0,1.35,2.2,70),'B':(180,0,1.3,2.2,70),'S':(90,0,1.3,2.2,70),'Q':(40,0,1.3,2.2,70)}
for v in next((a[2:] for a in sys.argv if a[:2]=='v='),'fqs'):
    d,_,z,ds,le=V[v]; d=math.radians(d); c.type='ORTHO' if le<0 else 'PERSP'; c.ortho_scale=abs(le); c.lens=max(le,50); T=Vector((0,-.02,z)); 
    if le<0: # 四方向：光もカメラといっしょに回す
        from mathutils import Matrix
        bpy.context.view_layer.update()
        for o in LT: o.matrix_world=Matrix.Rotation(d,4,'Z')@M0[o.name]
    co.location=T+Vector((math.sin(d),-math.cos(d),.03))*ds; co.rotation_euler=(T-co.location).to_track_quat('-Z','Y').to_euler(); r.filepath=S+f'ev/v_{v}.png'; bpy.ops.render.render(write_still=True)
