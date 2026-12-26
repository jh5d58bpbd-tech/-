# 街の部品づくり。単位はメートル。x右 z上 y奥
import bpy, math, random, os, mathutils
from math import pi, sin, cos
P='/tmp/claude-0/s/068880560709/scratchpad/ph/'
V=mathutils.Vector
R=random.Random(7)
S=None
def start():
    global S
    bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; _M.clear(); _A.clear()
_M={}
def rgb(h): 
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]; return [(x/12.92 if x<.04045 else ((x+.055)/1.055)**2.4) for x in c]+[1]
def mat(name,col='#333',rough=.6,metal=0,emit=0,noise=0,nscale=3,col2=None,bump=0,planks=0,alpha=1):
    k=(name,col,rough,metal,emit,noise,nscale,col2,bump,planks,alpha)
    if k in _M: return _M[k]
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree; b=n.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=rgb(col); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; b.inputs['Alpha'].default_value=alpha
    if emit: b.inputs['Emission Color'].default_value=rgb(col); b.inputs['Emission Strength'].default_value=emit
    if noise or bump:
        tc=n.nodes.new('ShaderNodeTexCoord'); gm=n.nodes.new('ShaderNodeNewGeometry'); mp=n.nodes.new('ShaderNodeMapping'); n.links.new(gm.outputs['Position'],mp.inputs[0]); mp.inputs['Scale'].default_value=(1,1,planks or .45)
        t=n.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=nscale; t.inputs['Detail'].default_value=8; t.inputs['Roughness'].default_value=.68; n.links.new(mp.outputs[0],t.inputs['Vector'])
        if noise:
            r=n.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.5-noise*.3; r.color_ramp.elements[1].position=.5+noise*.3; c=rgb(col); r.color_ramp.elements[0].color=[x*.35 for x in c[:3]]+[1]; r.color_ramp.elements[1].color=rgb(col2) if col2 else c; n.links.new(t.outputs[0],r.inputs[0]); n.links.new(r.outputs[0],b.inputs['Base Color'])
        if bump: u=n.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value=bump; u.inputs['Distance'].default_value=.03; n.links.new(t.outputs[0],u.inputs['Height']); n.links.new(u.outputs[0],b.inputs['Normal'])
    _M[k]=m; return m
def brick(col='#5a4a5e',mort='#2c2438',sc=3.4,rough=.55):
    k=('brick',col,mort,sc)
    if k in _M: return _M[k]
    m=bpy.data.materials.new('brick'); m.use_nodes=True; n=m.node_tree; b=n.nodes['Principled BSDF']; g=n.nodes.new('ShaderNodeNewGeometry'); sp=n.nodes.new('ShaderNodeSeparateXYZ'); cb=n.nodes.new('ShaderNodeCombineXYZ'); ad=n.nodes.new('ShaderNodeMath'); n.links.new(g.outputs['Position'],sp.inputs[0]); n.links.new(sp.outputs[0],ad.inputs[0]); n.links.new(sp.outputs[1],ad.inputs[1]); n.links.new(ad.outputs[0],cb.inputs[0]); n.links.new(sp.outputs[2],cb.inputs[1])
    t=n.nodes.new('ShaderNodeTexBrick'); t.inputs['Scale'].default_value=sc; c=rgb(col); t.inputs['Color1'].default_value=c; t.inputs['Color2'].default_value=[x*.55 for x in c[:3]]+[1]; t.inputs['Mortar'].default_value=rgb(mort); t.inputs['Mortar Size'].default_value=.018; n.links.new(cb.outputs[0],t.inputs['Vector']); n.links.new(t.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=rough
    u=n.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value=.5; u.inputs['Distance'].default_value=.02; u.invert=True; n.links.new(t.outputs[1],u.inputs['Height']); n.links.new(u.outputs[0],b.inputs['Normal']); _M[k]=m; return m
def add(me,name,m,lg=None):
    o=bpy.data.objects.new(name,me); S.collection.objects.link(o)
    if m: me.materials.append(m)
    if lg: o.lightgroup=lg
    return o
def box(x0,x1,y0,y1,z0,z1,m,bev=.012,lg=None):
    v=[(x,y,z) for x in(x0,x1) for y in(y0,y1) for z in(z0,z1)]; me=bpy.data.meshes.new('b'); me.from_pydata(v,[],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]); o=add(me,'b',m,lg)
    if bev and min(abs(x1-x0),abs(y1-y0),abs(z1-z0))>bev*2.2: b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=2
    return o
def poly(v,f,m,lg=None,smooth=False):
    me=bpy.data.meshes.new('p'); me.from_pydata(v,[],f); o=add(me,'p',m,lg)
    if smooth: me.shade_smooth()
    return o
def tube(pts,r,m,lg=None,closed=False,res=2):
    c=bpy.data.curves.new('t','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=res
    s=c.splines.new('POLY'); s.points.add(len(pts)-1); s.use_cyclic_u=closed
    for p,q in zip(s.points,pts): p.co=(*q,1)
    return add(c,'t',m,lg)
def cyl(x,y,z0,z1,r,m,r2=None,n=24,lg=None):
    r2=r if r2 is None else r2; v=[(x+cos(a)*q,y+sin(a)*q,z) for z,q in((z0,r),(z1,r2)) for a in [2*pi*i/n for i in range(n)]]; f=[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]+[tuple(range(n))[::-1],tuple(range(n,2*n))]; o=poly(v,f,m,lg); o.data.shade_smooth(); e=o.modifiers.new('e','EDGE_SPLIT'); return o
def ball(x,y,z,r,m,sz=1,lg=None,seg=20):
    import bmesh
    b=bmesh.new(); bmesh.ops.create_uvsphere(b,u_segments=seg,v_segments=seg//2,radius=r); me=bpy.data.meshes.new('s'); b.to_mesh(me); me.shade_smooth(); o=add(me,'s',m,lg); o.location=(x,y,z); o.scale=(1,1,sz); return o
_A={}
def asset(i,parts=None,tint=None):
    k=(i,tuple(parts) if parts else None)
    if k in _A: return _A[k]
    old=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=P+i+'/'+open(P+i+'/ok').read()); new=[o for o in bpy.data.objects if o not in old]; bpy.context.view_layer.update(); c=bpy.data.collections.new(str(k)); keep=[]
    for o in new:
        for q in list(o.users_collection): q.objects.unlink(o)
        if o.type=='MESH' and (not parts or any(p in o.name for p in parts)): keep.append(o)
    W=[o.matrix_world.copy() for o in keep]
    for o,w in zip(keep,W): o.parent=None; o.matrix_world=w; c.objects.link(o)
    pts=[w@V(b) for o,w in zip(keep,W) for b in o.bound_box]; lo=V([min(p[a] for p in pts) for a in range(3)]); hi=V([max(p[a] for p in pts) for a in range(3)])
    c.instance_offset=V(((lo.x+hi.x)/2,(lo.y+hi.y)/2,lo.z)); _A[k]=(c,hi-lo); return _A[k]
def put(i,x,y,z,h=None,rot=0,parts=None,w=None,s=None,tilt=0):
    c,d=asset(i,parts); e=bpy.data.objects.new('i',None); e.instance_type='COLLECTION'; e.instance_collection=c; S.collection.objects.link(e); k=s or (h/d.z if h else (w/d.x if w else 1)); e.scale=(k,k,k); e.location=(x,y,z); e.rotation_euler=(tilt,0,rot); return e
def neon(pts,col,r=.022,lg='lit',e=16,closed=False): 
    tube(pts,r,mat('neon',col,.4,emit=e),lg,closed); return tube([(p[0],p[1]+.05,p[2]) for p in pts],r*.5,mat('nb','#1a1626',.5),None,closed)
def arc(cx,cz,r,a0,a1,y,n=20,rz=None): return [(cx+cos(a0+(a1-a0)*i/n)*r,y,cz+sin(a0+(a1-a0)*i/n)*(rz or r)) for i in range(n+1)]
def glyph(cx,cz,w,h,y,col,seed,e=16,r=.02):
    """読めない印。丸と棒と弧だけで作る"""
    motif(cx,cz,w*.5,y,random.Random(seed).randrange(6),mat('neon',col,.4,emit=e),r=r); return
    q=random.Random(seed); x0,x1,z0,z1=cx-w/2,cx+w/2,cz-h/2,cz+h/2; k=q.randrange(6)
    if k==0: neon(arc(cx,cz+h*.12,w*.42,.3,5.6,y,18,h*.34),col,r,e=e); neon([(x0,y,z0),(x1,y,z0)],col,r,e=e)
    elif k==1: neon([(x0,y,z1),(x1,y,z1),(x1,y,cz),(x0,y,cz),(x0,y,z0)],col,r,e=e); neon(arc(x1-w*.2,z0+h*.14,w*.15,0,6.3,y,12),col,r,e=e)
    elif k==2: neon(arc(cx,z0+h*.3,w*.4,3.3,6.1,y,12,h*.3),col,r,e=e); neon([(cx,y,z1),(cx,y,cz)],col,r,e=e); neon([(x0,y,cz+h*.18),(x1,y,cz+h*.18)],col,r,e=e)
    elif k==3: neon([(x0,y,z0),(x0,y,z1),(x1,y,z1),(x1,y,z0)],col,r,e=e); neon(arc(cx,cz-h*.1,w*.18,0,6.3,y,12),col,r,e=e)
    elif k==4: neon([(x0,y,z1),(cx,y,cz),(x1,y,z1)],col,r,e=e); neon([(cx,y,cz),(cx,y,z0)],col,r,e=e); neon(arc(cx,z0+h*.16,w*.36,3.4,6.0,y,10,h*.12),col,r,e=e)
    else: neon(arc(cx,cz,w*.42,1.7,7.6,y,18,h*.45),col,r,e=e); neon([(cx-w*.1,y,cz),(cx+w*.2,y,cz)],col,r,e=e)
def lamp(kind,x,y,z,col,power,size=.3,lg='lit',rot=None,sy=None):
    l=bpy.data.lights.new('l',kind); l.color=rgb(col)[:3]; l.energy=power
    if kind=='AREA': l.size=size; l.shape='RECTANGLE'; l.size_y=sy or size
    elif kind=='SUN': l.angle=size
    else: l.shadow_soft_size=size
    o=bpy.data.objects.new('l',l); o.location=(x,y,z); o.lightgroup=lg; S.collection.objects.link(o)
    if rot: o.rotation_euler=rot
    o.visible_camera=False; return o
def lantern(x,y,z,col='#ff8fae',r=.14,e=1.9,p=5,drop=.3,h=1.35,lg='lit'):
    ball(x,y,z,r,mat('paper',col,.9,emit=e),h,lg)
    for s in(-1,1): cyl(x,y,z+s*r*h*.93-.02,z+s*r*h*.93+.02,r*.5,mat('cap','#20161f',.5))
    for i in range(-3,4): t=i/4; tube([(a,b,z+t*r*h) for a,b,_ in [(x+cos(q)*r*1.005*math.sqrt(1-t*t),y+sin(q)*r*1.005*math.sqrt(1-t*t),0) for q in [k*pi/10 for k in range(20)]]],.003,mat('rib','#5a2438',.7),closed=True,res=0)
    tube([(x,y,z+r*h),(x,y,z+r*h+drop)],.006,mat('wire','#0c0a14',.6),res=1); lamp('POINT',x,y-.25,z-.05,col,p,.12,lg)
def plant(x,y,h=.8,kind=0,z=0,rot=None):
    rot=R.random()*6 if rot is None else rot; k=kind%6
    if k==0: put('potted_plant_01',x,y,z,h*1.3,rot)
    elif k==1: put('potted_plant_02',x,y,z,h,rot)
    elif k==2: put('planter_box_01',x,y,z,h*.45,0); [put('periwinkle_plant',x+(i-1.5)*h*.2,y-.02,z+h*.36,h*(.5+R.random()*.25),R.random()*6,[f'_0{1+i%3}_LOD']) for i in range(4)]
    elif k==3: cyl(x,y,z,z+h*.45,h*.22,mat('pot','#3c5a6e',.35,noise=.8),h*.3); put('searsia_lucida',x,y,z+h*.4,h*.8,rot,['_e_LOD'])
    elif k==4: cyl(x,y,z,z+h*.4,h*.2,mat('pot2','#6a4a58',.4,noise=.8),h*.26); put('pachira_aquatica_01',x,y,z+h*.32,h,rot,['_a'])
    else: put('planter_box_02',x,y,z,h*.5,0); [put('flower_empodium',x+(i-1.5)*h*.24,y,z+h*.42,h*.6,R.random()*6,['_%s_LOD'%'abcd'[i]]) for i in range(4)]
def hang(x,y,z,s=.5):
    ball(x,y,z,s*.3,mat('bask','#3a2c30',.8),.7); [put('fern_02',x+R.uniform(-.1,.1),y+R.uniform(-.1,.1),z-.02+R.uniform(-.1,.05),s*.75,R.random()*6,['_b']) for _ in range(2)]; tube([(x,y,z+.1),(x,y,z+.8)],.006,mat('wire','#0c0a14',.6),res=1)
def shelfgoods(x0,x1,y,z,seed):
    q=random.Random(seed); x=x0+.1
    while x<x1-.12:
        k=q.randrange(9)
        if k==0: put('ceramic_vase_01',x,y,z,q.uniform(.22,.34)); x+=.24
        elif k==1: put('ceramic_vase_03',x,y,z,q.uniform(.22,.34)); x+=.24
        elif k==2: put('brass_vase_03',x,y,z,.26); x+=.2
        elif k in(3,4): put('book_encyclopedia_set_01',x+.22,y,z,.24,0); x+=.52
        elif k==5: put('mantel_clock_01',x+.1,y,z,.2,0); x+=.4
        elif k==6: put('wine_bottles_01',x+.02,y,z,.3,0,['_bordeaux']); put('wine_bottles_01',x+.14,y,z,.28,0,['_burgundy']); x+=.3
        elif k==7: put('potted_plant_04',x,y,z,.3); x+=.26
        else: put('Lantern_01',x,y,z,.3); x+=.24
def room(x0,x1,z0,z1,d,seed,warm='#ffa24a',power=60,wall='#8a5a3c'):
    w=mat('wallin',wall,.8,noise=.7); wd=mat('wood','#5a3420',.5,noise=1,nscale=6,planks=6)
    box(x0,x1,d,d+.1,z0,z1,w,0); box(x0-.1,x0,0.1,d,z0,z1,w,0); box(x1,x1+.1,.1,d,z0,z1,w,0); box(x0,x1,.1,d,z0-.02,z0+.02,wd,0); box(x0,x1,.1,d,z1,z1+.1,w,0)
    q=random.Random(seed); W=x1-x0; nz=max(2,int((z1-z0-.5)/.48))
    for i in range(nz):
        z=z0+.42+i*.48; box(x0+.1,x1-.1,d-.42,d-.02,z-.035,z,wd,.005); shelfgoods(x0+.15,x1-.15,d-.22,z,seed*31+i)
    for i in range(int(W/.9)+1): xx=x0+.1+i*(W-.2)/max(1,int(W/.9)); box(xx-.03,xx+.03,d-.44,d-.02,z0,z1-.1,wd,.005)
    for i in range(max(2,int(W/.8))):
        x=x0+(i+.5)*W/max(2,int(W/.8))+q.uniform(-.12,.12); y=d*q.uniform(.25,.6); z=z1-q.uniform(.3,.75); ball(x,y,z,.065,mat('bulb','#ffcf8a',.3,emit=42),1.1,'lit'); tube([(x,y,z),(x,y,z1)],.006,mat('wire','#0c0a14',.6),res=1); lamp('POINT',x,y,z-.1,warm,power*.35,.08)
    lamp('AREA',(x0+x1)/2,d*.45,z1-.06,warm,power*1.6,W*.8,sy=d*.6)
    n=int(W/1.1)
    for i in range(n):
        x=x0+(i+.5)*W/n; k=q.randrange(4)
        if k==0: put('round_wooden_table_01',x,d*.42,z0,.62); shelfgoods(x-.3,x+.3,d*.42,z0+.62,seed+i*7)
        elif k==1: put('wooden_display_shelves_01',x,d*.4,z0,1.1,pi/2)
        elif k==2: put('vintage_suitcase',x,d*.3,z0,.45,q.uniform(-.3,.3),['_01']); put('WoodenChair_01',x+.3,d*.45,z0,1.25,q.uniform(2.6,3.6))
        else: put('Television_01',x,d*.35,z0+.35,.42,q.uniform(-.3,.3)); box(x-.35,x+.35,d*.2,d*.5,z0,z0+.35,wd)
def front(x0,x1,z0,z1,n,frame='#2c1c22',lintel=.1,mid=True):
    f=mat('frame',frame,.35,noise=.6,nscale=8,planks=8); box(x0-.06,x1+.06,-.06,.1,z1-.05,z1+lintel,f); box(x0-.06,x1+.06,-.08,.12,z0-.1,z0+.03,f)
    for i in range(n+1): x=x0+(x1-x0)*i/n; box(x-.04,x+.04,-.06,.08,z0,z1,f)
    if mid: z=z0+(z1-z0)*.74; box(x0,x1,-.03,.05,z-.025,z+.025,f); [box(x0+(x1-x0)*(i+.5)/n-.015,x0+(x1-x0)*(i+.5)/n+.015,-.03,.05,z,z1,f) for i in range(n)]
def awning(x0,x1,z,d,drop,col,col2=None,n=None):
    n=n or max(4,int((x1-x0)/.28)); a=mat('awn',col,.55,noise=.7,nscale=5); b=mat('awn2',col2,.55,noise=.7,nscale=5) if col2 else a
    for i in range(n):
        xa,xb=x0+(x1-x0)*i/n,x0+(x1-x0)*(i+1)/n; sg=.04*sin(i*1.7); poly([(xa,0,z),(xb,0,z),(xb,-d,z-drop),(xa,-d,z-drop),(xb,-d-.01,z-drop-.16),((xa+xb)/2,-d-.01,z-drop-.21),(xa,-d-.01,z-drop-.16)],[(0,3,2,1),(3,6,5,4,2)],b if i%2 else a)
    for x in(x0,x1): tube([(x,0,z-drop*.9),(x,-d,z-drop)],.015,mat('iron','#15121c',.4,.8))
    tube([(x0,-d,z-drop),(x1,-d,z-drop)],.018,mat('iron','#15121c',.4,.8))
def windows(x0,x1,z0,z1,cols,rows,seed,lit=.35,frame='#1c1826',cool=.4):
    q=random.Random(seed); f=mat('frame2',frame,.4)
    for i in range(cols):
        for j in range(rows):
            w=(x1-x0)/cols; h=(z1-z0)/rows; a,b=x0+w*(i+.18),x0+w*(i+.82); c,d=z0+h*(j+.14),z0+h*(j+.86); on=q.random()<lit; col=('#6fb8ff' if q.random()<cool else '#ffb060')
            box(a,b,.12,.14,c,d,mat('pane',col,.3,emit=q.choice([1.2,2,3])) if on else mat('dark','#1a2448',.12,.1),0,'lit' if on else None)
            if on and q.random()<.6: box(a,a+(b-a)*q.uniform(.2,.45),.09,.11,c,d,mat('curt',q.choice(['#7a4a5a','#4a5a86','#8a6a4a']),.9),0)
            for s in((a-.05,a,c-.05,d+.05),(b,b+.05,c-.05,d+.05),((a+b)/2-.02,(a+b)/2+.02,c,d)): box(s[0],s[1],-.04,.12,s[2],s[3],f,.006)
            box(a-.05,b+.05,-.04,.12,d,d+.05,f,.006); box(a-.08,b+.08,-.12,.12,c-.07,c,f,.01); box(a,b,-.02,.1,(c+d)/2-.015,(c+d)/2+.015,f,0)
def wall(x0,x1,z0,z1,holes,m,y=0,t=.2):
    """穴のあいた壁。holes=(x0,x1,z0,z1)"""
    xs=sorted({x0,x1,*[h[0] for h in holes],*[h[1] for h in holes]}); zs=sorted({z0,z1,*[h[2] for h in holes],*[h[3] for h in holes]})
    for a,b in zip(xs,xs[1:]):
        for c,d in zip(zs,zs[1:]):
            mx,mz=(a+b)/2,(c+d)/2
            if a>=x0 and b<=x1 and c>=z0 and d<=z1 and not any(h[0]<mx<h[1] and h[2]<mz<h[3] for h in holes): box(a,b,y,y+t,c,d,m,0)
def winholes(x0,x1,z0,z1,cols,rows):
    w=(x1-x0)/cols; h=(z1-z0)/rows; return [(x0+w*(i+.18),x0+w*(i+.82),z0+h*(j+.14),z0+h*(j+.86)) for i in range(cols) for j in range(rows)]
def deco(x0,x1,y,z0,z1,seed):
    """壁の額、棚、つり下げ"""
    q=random.Random(seed); x=x0
    while x<x1-.3:
        w=q.uniform(.3,.62); h=q.uniform(.34,.75); z=q.uniform(z0+h/2,max(z0+h/2+.01,z1-h/2)); f=mat('frame','#3a2018',.35,noise=.6,nscale=8,planks=8); box(x,x+w,y-.04,y,z-h/2,z+h/2,f,.01); c=q.choice(['#3a7a8a','#c85a6a','#e0b070','#5a5aa8','#7a9a6a']); box(x+.04,x+w-.04,y-.05,y-.04,z-h/2+.04,z+h/2-.04,mat('art',c,.6,noise=1,nscale=5,col2='#f0d8b0'),0); motif(x+w/2,z,min(w,h)*.26,y-.055,q.randrange(6),mat('artink','#f8e8d0',.6),None); x+=w+q.uniform(.1,.3)
def sag(a,b,d,n=16): return [(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t-d*4*t*(1-t)) for t in [i/n for i in range(n+1)]]
def pole(x,y,h=8,arms=2):
    m=mat('pole','#2a2230',.7,noise=.8,nscale=9); cyl(x,y,0,h,.13,m,.1); i=mat('iron','#15121c',.4,.8); tops=[]
    for k in range(arms):
        z=h-.5-k*.7; box(x-.75,x+.75,y-.04,y+.04,z,z+.09,i)
        for q in(-.65,-.25,.25,.65): cyl(x+q,y,z+.09,z+.26,.035,mat('insul','#9a92b8',.25),.05,10); tops.append((x+q,y,z+.27))
    cyl(x+.28,y-.05,h-2.4,h-1.7,.17,mat('drum','#3a3a4a',.5,.5,noise=.6)); 
    for z in(1.2,1.9,2.6,3.3): box(x-.15,x+.15,y-.15,y-.1,z,z+.04,i)
    return tops
def wires(a,b,d=.35,r=.009):
    for p,q in zip(a,b): tube(sag(p,q,d*R.uniform(.7,1.3)),r,mat('wire','#0c0a14',.6),res=1)
def ground(river=None,x0=-40,x1=40,yfar=0.6,tile=1.15,col='#2c3046'):
    m=bpy.data.materials.new('wet'); m.use_nodes=True; n=m.node_tree; L=n.links.new; b=n.nodes['Principled BSDF']; g=n.nodes.new('ShaderNodeNewGeometry')
    br=n.nodes.new('ShaderNodeTexBrick'); br.inputs['Scale'].default_value=1; br.inputs['Brick Width'].default_value=tile*1.5; br.inputs['Row Height'].default_value=tile*.8; br.inputs['Mortar Size'].default_value=.024; br.inputs['Mortar Smooth'].default_value=.15; c=rgb(col); br.inputs['Color1'].default_value=c; br.inputs['Color2'].default_value=[c[0]*1.7,c[1]*1.35,c[2]*1.3,1]; br.inputs['Mortar'].default_value=[c[0]*.06,c[1]*.05,c[2]*.1,1]; L(g.outputs['Position'],br.inputs['Vector'])
    nz=n.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=.75; nz.inputs['Detail'].default_value=5; L(g.outputs['Position'],nz.inputs['Vector']); f2=n.nodes.new('ShaderNodeTexNoise'); f2.inputs['Scale'].default_value=9; f2.inputs['Detail'].default_value=6; L(g.outputs['Position'],f2.inputs['Vector'])
    r=n.nodes.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value=.42; r.inputs['From Max'].default_value=.62; r.inputs['To Min'].default_value=.04; r.inputs['To Max'].default_value=.34; L(nz.outputs[0],r.inputs['Value']); L(r.outputs[0],b.inputs['Roughness'])
    mx=n.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=.6; L(br.outputs[0],mx.inputs[6]); rr=n.nodes.new('ShaderNodeValToRGB'); rr.color_ramp.elements[0].position=.3; rr.color_ramp.elements[0].color=(.3,.3,.4,1); rr.color_ramp.elements[1].position=.7; L(f2.outputs[0],rr.inputs[0]); L(rr.outputs[0],mx.inputs[7]); L(mx.outputs[2],b.inputs['Base Color'])
    ad=n.nodes.new('ShaderNodeMath'); ad.operation='MULTIPLY_ADD'; ad.inputs[1].default_value=-1.2; L(br.outputs[1],ad.inputs[0]); L(f2.outputs[0],ad.inputs[2]); u=n.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value=.42; u.inputs['Distance'].default_value=.022; L(ad.outputs[0],u.inputs['Height']); L(u.outputs[0],b.inputs['Normal']); b.inputs['IOR'].default_value=1.7; iv=n.nodes.new('ShaderNodeMapRange'); iv.inputs['To Min'].default_value=.6; iv.inputs['To Max'].default_value=0; L(br.outputs[1],iv.inputs['Value']); L(iv.outputs[0],b.inputs['Coat Weight']); rm=n.nodes.new('ShaderNodeMix'); rm.data_type='FLOAT'; L(br.outputs[1],rm.inputs[0]); L(r.outputs[0],rm.inputs[2]); rm.inputs[3].default_value=.95; L(rm.outputs[0],b.inputs['Roughness']); sm=n.nodes.new('ShaderNodeMapRange'); sm.inputs['To Min'].default_value=.5; sm.inputs['To Max'].default_value=.05; L(br.outputs[1],sm.inputs['Value']); L(sm.outputs[0],b.inputs['Specular IOR Level']); b.inputs['Coat Roughness'].default_value=.04
    rx=river if river is not None else x1; poly([(x0,-12,0),(rx,-12,0),(rx,yfar,0),(x0,yfar,0)],[(0,1,2,3)],m)
    if river is not None: poly([(rx,-12,0),(x1,-12,0),(x1,-2.4,0),(rx,-2.4,0)],[(0,1,2,3)],m)
    return m
def water(x0,x1,y0,y1,z=-.7,sc=2.2):
    m=bpy.data.materials.new('water'); m.use_nodes=True; n=m.node_tree; b=n.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=rgb('#0a1236'); b.inputs['Roughness'].default_value=.05; b.inputs['IOR'].default_value=1.6; g=n.nodes.new('ShaderNodeNewGeometry'); mp=n.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(.5,1.6,1); t=n.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=sc; t.inputs['Detail'].default_value=4; u=n.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value=.32; u.inputs['Distance'].default_value=.1; n.links.new(g.outputs['Position'],mp.inputs[0]); n.links.new(mp.outputs[0],t.inputs['Vector']); n.links.new(t.outputs[0],u.inputs['Height']); n.links.new(u.outputs[0],b.inputs['Normal']); return poly([(x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z)],[(0,1,2,3)],m)
def night(moon=(14,60,26),mr=6,sky='#1a1f5e',low='#4a4aa8',amb=.55,moonp=2.2,fill=.8):
    """空の色。カメラには写さず、映りこみと光だけに使う"""
    w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; n=w.node_tree; w.lightgroup='base'; g=n.nodes.new('ShaderNodeTexCoord'); s=n.nodes.new('ShaderNodeSeparateXYZ'); r=n.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=0; r.color_ramp.elements[0].color=rgb(low); r.color_ramp.elements[1].position=.5; r.color_ramp.elements[1].color=rgb(sky); n.links.new(g.outputs['Generated'],s.inputs[0]); n.links.new(s.outputs[2],r.inputs[0]); n.links.new(r.outputs[0],n.nodes['Background'].inputs[0]); n.nodes['Background'].inputs[1].default_value=amb
    o=ball(*moon,mr,mat('moon','#fff0d8',.9,emit=2.2),1,'base',48); o.visible_camera=False
    d=(V((0,0,0))-V(moon)).normalized(); l=lamp('SUN',0,0,0,'#a9b8ff',moonp,.03,'base'); l.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
    lamp('AREA',0,-14,9,'#5a6cff',900*fill,26,'base',(math.radians(55),0,0),8)
def camera(W,H,above,cx,f=1800,d=12,ch=1.3,upm=150,w0=0):
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); S.collection.objects.link(o); S.camera=o; o.location=(cx,-d,ch); o.rotation_euler=(pi/2,0,0); c.sensor_width=36; c.sensor_fit='HORIZONTAL'; c.lens=f/W*36; c.shift_x=(w0-cx)*upm/W; hor=above-ch*f/d; c.shift_y=-(H/2-hor)/W; c.clip_end=2000
def render(name,W,H,pc=100,spp=48,box_=None):
    S.render.engine='CYCLES'; y=S.cycles; y.device='CPU'; y.samples=spp; y.use_adaptive_sampling=True; y.adaptive_threshold=.03; y.max_bounces=6; y.diffuse_bounces=3; y.glossy_bounces=3; y.transparent_max_bounces=12; y.sample_clamp_indirect=6; y.use_denoising=True; y.denoiser='OPENIMAGEDENOISE'; y.caustics_reflective=False; y.caustics_refractive=False; S.render.threads_mode='AUTO'
    S.render.resolution_x=W; S.render.resolution_y=H; S.render.resolution_percentage=pc; S.render.film_transparent=True; S.view_settings.view_transform='Standard'
    vl=S.view_layers[0]
    for g in('base','lit'): 
        if g not in [q.name for q in vl.lightgroups]: vl.lightgroups.add(name=g)
    vl.use_pass_normal=True; vl.cycles.denoising_store_passes=True
    S.render.image_settings.media_type='MULTI_LAYER_IMAGE' if hasattr(S.render.image_settings,'media_type') else None
    S.render.image_settings.file_format='OPEN_EXR_MULTILAYER'; S.render.image_settings.color_depth='16'; S.render.filepath=f'/tmp/claude-0/s/068880560709/scratchpad/v2/r/{name}.exr'
    if box_: S.render.use_border=True; S.render.use_crop_to_border=False; S.render.border_min_x,S.render.border_max_x,S.render.border_min_y,S.render.border_max_y=box_
    bpy.ops.render.render(write_still=True)
# ---- 二の巻：葉、花、光る看板、車
def leaves(cs,n,size,cols,seed,flat=.6,lg=None,emit=0):
    """cs=[(x,y,z,r)] の雲に葉を散らす"""
    q=random.Random(seed); bys={i:([],[]) for i in range(len(cols))}; tot=sum(c[3]**2 for c in cs)
    for x,y,z,r in cs:
        for _ in range(int(n*r*r/tot)):
            a=q.uniform(0,2*pi); u=q.uniform(-1,1); k=r*(q.random()**.35); s=math.sqrt(1-u*u); p=V((x+cos(a)*s*k,y+sin(a)*s*k,z+u*k*flat*1.25)); e=mathutils.Euler((q.uniform(-1.1,1.1),q.uniform(-1.1,1.1),q.uniform(0,6.3))).to_matrix(); w=size*q.uniform(.6,1.4); v,f=bys[min(len(cols)-1,int(q.random()**1.3*len(cols)))]; b=len(v); v+=[p+e@V(c) for c in((-w,0,0),(0,-w*.45,w*.12),(w,0,0),(0,w*.45,w*.12))]; f.append((b,b+1,b+2,b+3))
    for i,(v,f) in bys.items():
        if f:
            m=mat('leaf',cols[i],.45,emit=emit); m.node_tree.nodes['Principled BSDF'].inputs['Transmission Weight'].default_value=0; poly(v,f,m,lg)
GR=['#1d5a4a','#2a7a58','#164a52','#4a9a5a']; PK=['#ff8fc0','#ffb8d8','#e060a8','#ffd8ea']; WI=['#8a5ae0','#b48aff','#6a3ac8','#d8b8ff']
def bush(x,y,z,r,fl=None,seed=0,n=420,pot=None):
    if pot: cyl(x,y,z,z+pot,r*.55,mat('pot',['#3c6a7e','#7a4a62','#5a4a8a','#8a5a3c'][seed%4],.3,noise=.8),r*.72); z+=pot
    leaves([(x,y,z+r*.55,r),(x+r*.45,y-.05,z+r*.35,r*.6),(x-r*.45,y-.05,z+r*.35,r*.6)],n,r*.2,GR,seed)
    if fl: leaves([(x,y-r*.25,z+r*.75,r*.95),(x+r*.4,y-.15,z+r*.45,r*.6),(x-r*.4,y-.15,z+r*.45,r*.6)],int(n*.35),r*.13,fl,seed+1)
def tree(x,y,h,cs,cols,seed,n=9000,size=.07,trunk=.16,emit=0):
    m=mat('trunk','#3a2836',.9,noise=.9,bump=.8,nscale=6); top=(x+.1,y,h*.55); q=random.Random(seed)
    tube([(x,y,-.1),(x-.06,y,h*.2),(x+.05,y,h*.4),top],trunk,m)
    for c in cs: mid=((top[0]+c[0])/2+q.uniform(-.2,.2),(top[1]+c[1])/2,(top[2]+c[2])/2+.15); tube([(x+.03,y,h*.36),top,mid,(c[0],c[1],c[2])],trunk*.42,m)
    leaves(cs,n,size,cols,seed,.65,None,emit)
def wisteria(x0,x1,y0,y1,z,n,seed,L=(.5,1.3),cols=None):
    q=random.Random(seed); cs=[]
    for _ in range(n):
        x,y=q.uniform(x0,x1),q.uniform(y0,y1); l=q.uniform(*L); k=int(l/.09)
        cs+=[(x+q.uniform(-.02,.02),y,z-i*.09,.085*(1-i/k*.75)) for i in range(k)]
    leaves(cs,len(cs)*13,.034,cols or WI,seed,1)
def rrect(cx,cz,w,h,r,n=6):
    p=[]
    for sx,sz,a in((1,1,0),(-1,1,pi/2),(-1,-1,pi),(1,-1,3*pi/2)): p+=[(cx+sx*(w/2-r)+cos(a+pi/2*i/n)*r,cz+sz*(h/2-r)+sin(a+pi/2*i/n)*r) for i in range(n+1)]
    return p
def panel(cx,cz,w,h,y,c1,c2,seed,e=3.4,r=.16,d=.22,frame='#2a2648',ink='#ffffff',side=None):
    """角の丸い、中から光る看板。読めない走り書きだけを入れる"""
    q=random.Random(seed); p=rrect(cx,cz,w,h,r); n=len(p); o=rrect(cx,cz,w+.16,h+.16,r+.08); f=mat('sframe',frame,.3,.4,noise=.4)
    v=[(a,y+d,b) for a,b in o]+[(a,y-.03,b) for a,b in o]+[(a,y-.03,b) for a,b in p]+[(a,y+.02,b) for a,b in p]
    poly(v,[(k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i) for k in range(3) for i in range(n)]+[tuple(range(n))],f)
    k=('panel',c1,c2,e)
    if k not in _M:
        m=bpy.data.materials.new('panel'); m.use_nodes=True; t=m.node_tree; b=t.nodes['Principled BSDF']; g=t.nodes.new('ShaderNodeNewGeometry'); mp=t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(.8,1,1.3); no=t.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=1.1; no.inputs['Detail'].default_value=3; r_=t.nodes.new('ShaderNodeValToRGB'); r_.color_ramp.elements[0].position=.36; r_.color_ramp.elements[1].position=.64; r_.color_ramp.elements[0].color=rgb(c1); r_.color_ramp.elements[1].color=rgb(c2); t.links.new(g.outputs['Position'],mp.inputs[0]); t.links.new(mp.outputs[0],no.inputs['Vector']); t.links.new(no.outputs[0],r_.inputs[0]); t.links.new(r_.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=e*.30; b.inputs['Base Color'].default_value=(0,0,0,1); b.inputs['Roughness'].default_value=.25; _M[k]=m
    poly([(a,y+.018,b) for a,b in p],[tuple(range(n))],_M[k],'lit'); m=mat('ink',ink,.4,emit=3)
    vert=h>w; L=(h if vert else w)-.4; u=(w if vert else h)*.52; k=max(1,int(L/(u*1.05)))
    for i in range(k):
        t=-L/2+(i+.5)*L/k; gx,gz=(cx,cz-t) if vert else (cx+t,cz); motif(gx,gz,u*.42,y-.005,q.randrange(6),m)
    lamp('AREA',cx,y-.25,cz,c1,18*w*h*e/3,w,'lit',(-pi/2,0,0),h)
def car(x,y,col='#e0903a',dirn=1,s=1):
    prof=[(-2.0,.35),(-2.05,.75),(-1.75,.92),(-1.15,1.0),(-.7,1.42),(.45,1.45),(1.0,1.02),(1.8,.9),(2.05,.7),(2.05,.35)]; W=.82; body=mat('car',col,.18,.3); gl=mat('glass','#1a3a5a',.05,.2); dk=mat('tire','#0c0a14',.6)
    X=lambda a:x+a*dirn*s; n=len(prof); v=[(X(a),y+k*W*s*(.82 if b>1.1 else 1),b*s) for k in(-1,1) for a,b in prof]; o=poly(v,[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],body); b=o.modifiers.new('b','BEVEL'); b.width=.09*s; b.segments=4; o.data.shade_smooth()
    for q in([(-1.02,1.03),(-.66,1.36),(-.18,1.38),(-.18,1.03)],[(-.1,1.03),(-.1,1.38),(.4,1.38),(.84,1.03)]): poly([(X(a),y-W*s*(.90 if b>1.1 else 1.0)-.012,b*s) for a,b in q],[(0,1,2,3)],gl)
    for a in(-1.25,1.25):
        for k,c in((-.86,dk),(-.89,mat('hub','#8a88a8',.25,.9))): z=cyl(0,0,0,.18 if c is dk else .16,.35*s if c is dk else .2*s,c); z.rotation_euler=(pi/2,0,0); z.location=(X(a),y+k*s+.17,.35*s)
    for a,c in((2.03,'#ffe9a8'),(-2.05,'#ff4a5a')): ball(X(a),y-.55*s,.68*s,.1*s,mat('hl',c,.3,emit=20),.8,'lit'); lamp('POINT',X(a+.35*(1 if a>0 else -1)),y-.6,.6,c,30,.1)
    tube([(X(-1.95),y-W*s-.02,.62*s),(X(1.95),y-W*s-.02,.62*s)],.018,mat('trimc','#d8c8e8',.2,.9))

def motif(x,z,s,y,k,m,lg='lit',r=None):
    r=r or min(.022,s*.13); T=lambda g,c=False: tube(g,r,m,lg,c,1)
    if k==0: T(arc(x,z,s*.8,.7,5.6,y,16)+arc(x+s*.32,z+s*.02,s*.62,5.3,1.0,y,12))            # 三日月
    elif k==1: [T([(x-s+2*s*i/12,y,z+o*s+sin(i/12*2*pi)*s*.22) for i in range(13)]) for o in(.45,0,-.45)]   # 波
    elif k==2: T([(x+sin(a)*s*.55*(1-cos(a))*.62,y,z+s*.75-(1-cos(a))*s*.75) for a in [2*pi*i/20 for i in range(20)]],True)  # 雫
    elif k==3: T([(x-s*.6,y,z-s*.7),(x-s*.5,y,z+s*.1),(x+s*.1,y,z+s*.6),(x+s*.7,y,z+s*.7),(x+s*.6,y,z+s*.1),(x+s*.1,y,z-s*.45)],True); T([(x-s*.75,y,z-s*.85),(x+s*.35,y,z+s*.35)])  # 葉
    elif k==4: [T(arc(x+cos(a)*s*.45,z+sin(a)*s*.45,s*.27,0,2*pi,y,10),True) for a in [pi/2+2*pi*i/5 for i in range(5)]]   # 花
    else: T(arc(x,z,s*.38,0,2*pi,y,12),True); [T([(x+cos(a)*s*.6,y,z+sin(a)*s*.6),(x+cos(a)*s*.95,y,z+sin(a)*s*.95)]) for a in [2*pi*i/8 for i in range(8)]]  # 灯
def umbrella(x,y,z,r,col,rot=(0,0,0),lit=False):
    n=8; v=[(0,0,r*.55)]; f=[]
    for j in(1,2,3):
        for i in range(n*2): a=pi*i/n; k=r*j/3*(1 if i%2==0 else .93); v.append((cos(a)*k,sin(a)*k,r*.55*(1-(j/3)**2)-(0 if i%2==0 or j<3 else -.04*r)))
    N=n*2; f=[(0,1+i,1+(i+1)%N) for i in range(N)]+[(1+j*N+i,1+(j+1)*N+i,1+(j+1)*N+(i+1)%N,1+j*N+(i+1)%N) for j in(0,1) for i in range(N)]
    o=poly(v,f,mat('umb',col,.5,noise=.5,nscale=4,emit=1.6 if lit else .12),'lit' if lit else None); o.location=(x,y,z); o.rotation_euler=rot; e=mathutils.Euler(rot).to_matrix(); d=mat('iron','#15121c',.4,.8)
    P_=lambda *q: tuple(V((x,y,z))+e@V(q)); tube([P_(0,0,r*.62),P_(0,0,-r*.75)]+[P_(r*.08*(1-cos(a)),0,-r*.75-r*.08*sin(a)) for a in(1,2,3)],.014,d)
def door(x,y,z,h=2.1,w=1.0,col='#ffb868',e=5,ang=0,frame='#5a3a4a',lg='lit',ajar=.5):
    """ひとりで立っている扉。すきまから光"""
    c0=len(bpy.data.objects); f=mat('dframe',frame,.4,noise=.6,nscale=8,planks=8); before=set(bpy.data.objects)
    box(-w/2-.1,-w/2,-.1,.1,0,h,f); box(w/2,w/2+.1,-.1,.1,0,h,f); box(-w/2-.14,w/2+.14,-.12,.12,h,h+.12,f); box(-w/2-.2,w/2+.2,-.3,.2,-.1,0,f)
    if e: box(-w/2,w/2,.02,.04,0,h,mat('dlight',col,.6,emit=e),0,lg)
    d=box(0,w*.98,-.03,.03,.02,h-.02,f); d.location=(-w/2,-.04,0); d.rotation_euler=(0,0,-ajar*2.2)
    new=[o for o in bpy.data.objects if o not in before]; p=bpy.data.objects.new('d',None); S.collection.objects.link(p); [setattr(o,'parent',p) for o in new]; p.location=(x,y,z); p.rotation_euler=(0,0,ang)
    if e: lamp('AREA',x+sin(ang)*.1,y-.2,z+h/2,col,30*e/5*w,w,lg,(-pi/2,0,ang),h)
    return p
def stairs(x,y,z,n,w=1.4,dx=.3,dz=.18,col='#6a5a88'):
    m=mat('stone',col,.4,noise=.6,bump=.3); [box(x+i*dx,x+(i+1.15)*dx,y,y+w,z+i*dz,z+(i+1)*dz,m) for i in range(n)]
def isle(x,y,r,z=0,col='#4a4470',seed=1,th=.5):
    q=random.Random(seed); n=26; v=[]; pr=[q.uniform(.82,1.12) for _ in range(n)]
    for zz,k in((z,1),(z-.06,1.03),(z-th*.5,.8),(z-th,.35)): v+=[(x+cos(2*pi*i/n)*r*k*pr[i],y+sin(2*pi*i/n)*r*k*.62*pr[i],zz) for i in range(n)]
    poly(v,[tuple(range(n))]+[(j*n+i,(j+1)*n+i,(j+1)*n+(i+1)%n,j*n+(i+1)%n) for j in range(3) for i in range(n)],mat('isle',col,.45,noise=.8,bump=.6,nscale=2.5))
def paper(n,x0,x1,y0,y1,z0,z1,seed,lit=.3):
    q=random.Random(seed)
    for i in range(n):
        e=mathutils.Euler((q.uniform(-1,1)+1.2,q.uniform(-.7,.7),q.uniform(0,6))).to_matrix(); p=V((q.uniform(x0,x1),q.uniform(y0,y1),q.uniform(z0,z1))); w=q.uniform(.1,.2); L=q.random()<lit; poly([tuple(p+e@V((a*w,b*w*.66,.03*w*abs(a)))) for a,b in((-1,-1),(0,-1),(1,-1),(1,1),(0,1),(-1,1))],[(0,1,4,5),(1,2,3,4)],mat('paper2','#ffe0b0' if L else '#cfd0f0',.8,emit=2.5 if L else .25),'lit' if L else None)
