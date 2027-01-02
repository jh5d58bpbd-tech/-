# 軽くする（QuadriFlow と Decimate をくらべ、輪郭のずれが小さいほう）→ 展開 → 高精細から法線・AO・色・粗さを焼く
import bpy,math,numpy as np,time
from mathutils.bvhtree import BVHTree
def sel(*o):
    bpy.ops.object.select_all(action='DESELECT'); [x.select_set(True) for x in o]; bpy.context.view_layer.objects.active=o[-1]
def copy(o,n): q=o.copy(); q.data=o.data.copy(); q.name=n; bpy.context.scene.collection.objects.link(q); return q
def tri(o): return sum(len(p.vertices)-2 for p in o.data.polygons)
def soto(o): # いちばん大きい、ひとつながりだけ残す
    import bmesh; b=bmesh.new(); b.from_mesh(o.data); b.verts.ensure_lookup_table(); seen=set(); best=[]
    for v in b.verts:
        if v.index in seen: continue
        st=[v]; seen.add(v.index); c=[]
        while st:
            a=st.pop(); c.append(a)
            for e in a.link_edges:
                w=e.other_vert(a)
                if w.index not in seen: seen.add(w.index); st.append(w)
        if len(c)>len(best): best=c
    k=set(best); bmesh.ops.delete(b,geom=[v for v in b.verts if v not in k],context='VERTS'); b.to_mesh(o.data); b.free()
def kiru(o,z): # 土の中の、見えない所を切る
    import bmesh; b=bmesh.new(); b.from_mesh(o.data); bmesh.ops.bisect_plane(b,geom=b.verts[:]+b.edges[:]+b.faces[:],plane_co=(0,0,z),plane_no=(0,0,-1),clear_outer=True); b.to_mesh(o.data); b.free()
def zure(hi,lo): # 高精細の表面から、軽い形までの遠さ（平均と、遠いほうの 1%）
    t=BVHTree.FromPolygons([v.co for v in lo.data.vertices],[tuple(p.vertices) for p in lo.data.polygons]); V=hi.data.vertices; d=np.array([t.find_nearest(V[i].co)[3] for i in range(0,len(V),max(1,len(V)//6000))]); return d.mean(),np.quantile(d,.99)
def dec(o,n):
    for _ in range(3):
        k=tri(o)
        if k<=n: break
        m=o.modifiers.new('減','DECIMATE'); m.ratio=n/k*.995; m.use_collapse_triangulate=True; sel(o); bpy.ops.object.modifier_apply(modifier=m.name)
def karuku(hi,n,name,zentai,z):
    a=copy(hi,name+'_dec'); dec(a,n); ra=zure(hi,a); best,how,r=a,'Decimate',ra; log=f'Decimate {tri(a)} 枚 ずれ {ra[0]*1000:.1f}/{ra[1]*1000:.1f} mm'
    try:
        b=copy(zentai,name+'_qf'); sel(b); res=bpy.ops.object.quadriflow_remesh(mode='FACES',target_faces=max(60,int(n*.62)),use_mesh_symmetry=False,use_preserve_boundary=False,smooth_normals=False,seed=1)
        if 'FINISHED' in res and len(b.data.polygons)>20:
            sel(b); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode='OBJECT'); kiru(b,z); dec(b,n); rb=zure(hi,b); log+=f' ／ QuadriFlow {tri(b)} 枚 ずれ {rb[0]*1000:.1f}/{rb[1]*1000:.1f} mm'
            if rb[0]*2+rb[1]<ra[0]*2+ra[1]: best,how=b,'QuadriFlow'
    except Exception as e: log+=' ／ QuadriFlow 不可 '+str(e)[:60]
    best.name=name; return best,f'{log} → {how}'
def tenkai(o,ang=66.):
    sel(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(ang),island_margin=.02,rotate_method='AXIS_ALIGNED'); bpy.ops.object.mode_set(mode='OBJECT'); o.data.shade_smooth()
def yaku(hi,lo,mat,px,cage,ao=48,kaku=None,nobasi=None):
    """三枚にまとめて返す：色(RGB)、法線XY＋AO、粗さ・金属・摩耗"""
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.use_denoising=False; sc.render.bake.use_selected_to_active=True; sc.render.bake.cage_extrusion=cage; sc.render.bake.max_ray_distance=cage*2.4; sc.render.bake.margin=6
    for x in bpy.data.objects: x.hide_render=x not in (hi,lo) # ほかの形が影を落とさないように
    ma,k=mat; hi.data.materials.clear(); hi.data.materials.append(ma); lm=bpy.data.materials.new('受け'); lt=lm.node_tree; tx=lt.nodes.new('ShaderNodeTexImage'); lt.nodes.active=tx; lo.data.materials.clear(); lo.data.materials.append(lm); R={}
    for what in ('base','orm','NORMAL','ao'):
        im=bpy.data.images.new(what,px,px,float_buffer=True,is_data=True); im.generated_color=(.5,.5,1,1) if what=='NORMAL' else (0,0,0,1); tx.image=im; sc.cycles.samples=max(4,ao//5) if what=='ao' else 3; sel(hi,lo)
        if what in('base','orm','ao'): kaku(k,what); bpy.ops.object.bake(type='EMIT')
        else: kaku(k,'pbr'); bpy.ops.object.bake(type=what)
        R[what]=np.array(im.pixels[:],np.float32).reshape(px,px,4)[::-1,:,:3].copy(); bpy.data.images.remove(im)
    nx=R['NORMAL'].copy(); nx[...,2]=R['ao'][...,0]; return np.clip(R['base'],0,1),np.clip(nx,0,1),np.clip(R['orm'],0,1)
