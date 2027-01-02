# 式を書くと、そのまま Blender のノードになる道具。Geometry Nodes と質感（シェーダー）の両方で使う
import bpy
M='ShaderNodeMath'; VM='ShaderNodeVectorMath'
class S:
    """ノードの出口ひとつ。v なら向きのある値"""
    def __init__(s,g,o,v=False): s.g=g; s.o=o; s.v=v
    def _b(a,b,op):
        if isinstance(b,S) and b.v!=a.v and op=='MULTIPLY': v,k=(a,b) if a.v else (b,a); return a.g.n(VM,[v,None,None,k],operation='SCALE',v=True)
        if isinstance(b,tuple) and not a.v: return a.g.n(VM,[b,None,None,a],operation='SCALE',v=True)
        return a.g.n(VM if a.v else M,[a,(b,)*3 if a.v and not isinstance(b,S) and not isinstance(b,tuple) else b],operation=op,v=a.v)
    def __add__(a,b): return a._b(b,'ADD')
    def __radd__(a,b): return a._b(b,'ADD')
    def __sub__(a,b): return a._b(b,'SUBTRACT')
    def __rsub__(a,b): return (a*-1)+b
    def __mul__(a,b): return a._b(b,'MULTIPLY')
    def __rmul__(a,b): return a._b(b,'MULTIPLY')
    def __truediv__(a,b): return a._b(b,'DIVIDE')
    def __neg__(a): return a*-1
    def __pow__(a,b): return a.g.n(M,[a,b],operation='POWER')
    def _c(a,i):
        if not hasattr(a,'_x'): q=a.g.raw('ShaderNodeSeparateXYZ',[a]); a._x=[S(a.g,o) for o in q.outputs]
        return a._x[i]
    x=property(lambda a:a._c(0)); y=property(lambda a:a._c(1)); z=property(lambda a:a._c(2))
class G:
    """ノードの木ひとつ。引数（あとから変えられる数字）は p で宣言する"""
    def __init__(s,name,kind='GeometryNodeTree',tree=None):
        s.t=tree or bpy.data.node_groups.new(name,kind); s.col=0; s.P={}; s.gi=None
        if not tree: s.gi=s.t.nodes.new('NodeGroupInput'); s.go=s.t.nodes.new('NodeGroupOutput')
    def raw(s,typ,ins=(),**pr):
        q=s.t.nodes.new(typ); s.col+=1; q.location=((s.col%40)*180,-(s.col//40)*260)
        for k,v in pr.items(): setattr(q,k,v)
        for i,a in (ins.items() if isinstance(ins,dict) else enumerate(ins)):
            if a is None: continue
            k=q.inputs[i]
            if isinstance(a,S): s.t.links.new(a.o,k)
            else: k.default_value=a
        return q
    def n(s,typ,ins=(),v=False,out=0,**pr): q=s.raw(typ,ins,**pr); return S(s,(q.outputs['Value'] if pr.get('operation') in('LENGTH','DOT_PRODUCT','DISTANCE') and typ==VM else q.outputs[out]),v)
    def p(s,name,d,lo=None,hi=None,kind='Float'):
        q=s.t.interface.new_socket(name,in_out='INPUT',socket_type='NodeSocket'+kind); q.default_value=d
        if lo is not None: q.min_value=lo; q.max_value=hi
        o=next(x for x in s.gi.outputs if x.identifier==q.identifier); s.P[name]=S(s,o,kind=='Vector'); return s.P[name]
    def geo_in(s): q=s.t.interface.new_socket('Geometry',in_out='INPUT',socket_type='NodeSocketGeometry'); return S(s,s.gi.outputs[0])
    def out(s,g): s.t.interface.new_socket('Geometry',in_out='OUTPUT',socket_type='NodeSocketGeometry'); s.t.links.new(g.o,s.go.inputs[0])
    # よく使う式
    def m(s,op,*a): return s.n(M,a,operation=op)
    def vec(s,x,y,z): return s.n('ShaderNodeCombineXYZ',[x,y,z],v=True)
    def len(s,a): return s.n(VM,[a],operation='LENGTH')
    def dot(s,a,b): return s.n(VM,[a,b],operation='DOT_PRODUCT')
    def nrm(s,a): return s.n(VM,[a],operation='NORMALIZE',v=True)
    def min(s,a,b): return s.m('MINIMUM',a,b)
    def max(s,a,b): return s.m('MAXIMUM',a,b)
    def smin(s,a,b,k): return s.m('SMOOTH_MIN',a,b,k)
    def smax(s,a,b,k): return s.m('SMOOTH_MAX',a,b,k)
    def abs(s,a): return s.m('ABSOLUTE',a)
    def sin(s,a): return s.m('SINE',a)
    def cos(s,a): return s.m('COSINE',a)
    def fl(s,a): return s.m('FLOOR',a)
    def fr(s,a): return s.m('FRACT',a)
    def ss(s,a,b,x): return s.n('ShaderNodeMapRange',{0:x,1:a,2:b,3:0.,4:1.},interpolation_type='SMOOTHSTEP')
    def mix(s,a,b,t): return a*(1-t)+b*t if isinstance(a,S) else b*t+(1-t)*a
    def noise(s,p,sc=1.,det=3.,ro=.5,w=None,dist=0.,kind='FBM'):
        q=s.raw('ShaderNodeTexNoise',noise_dimensions='4D' if w is not None else '3D'); I=q.inputs
        for k,v in dict(Vector=p,W=w,Scale=sc,Detail=det,Roughness=ro,Distortion=dist).items():
            if v is None: continue
            if isinstance(v,S): s.t.links.new(v.o,I[k])
            else: I[k].default_value=v
        return S(s,q.outputs[0]) # 0〜1、まん中 .5
    def voro(s,p,sc=1.,w=None,feature='F1',rnd=1.):
        q=s.raw('ShaderNodeTexVoronoi',voronoi_dimensions='4D' if w is not None else '3D',feature=feature); I=q.inputs
        for k,v in dict(Vector=p,W=w,Scale=sc,Randomness=rnd).items():
            if v is None: continue
            if isinstance(v,S): s.t.links.new(v.o,I[k])
            else: I[k].default_value=v
        return S(s,q.outputs['Distance'])
    def white(s,a,v=False): q=s.raw('ShaderNodeTexWhiteNoise',noise_dimensions='1D'); s.t.links.new(a.o,q.inputs['W']); return S(s,q.outputs['Color' if v else 'Value'],v)
    # 符号付き距離場（SDF）→ 網
    def topo(s,lo,hi,n): return s.n('GeometryNodeCubeGridTopology',[lo,hi,*n])
    def grid(s,topo,f):
        q=s.raw('GeometryNodeFieldToGrid',[topo]); q.grid_items.new('FLOAT','d'); s.t.links.new(f.o,q.inputs[1]); return S(s,q.outputs[0])
    def mesh(s,grid,th=0.,ad=0.): return s.n('GeometryNodeGridToMesh',[grid,th,ad])
    def pos(s): return s.n('GeometryNodeInputPosition',v=True)
    def store(s,g,name,val,dom='POINT',typ='FLOAT'): return s.n('GeometryNodeStoreNamedAttribute',{0:g,2:name,3:val},data_type=typ,domain=dom)
def obj(name,g,vals={}):
    """ノードの木を載せた物。vals は引数の上書き（モディファイアに残るので、あとで Blender でも変えられる）"""
    me=bpy.data.meshes.new(name); o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o); m=o.modifiers.new('作り方','NODES'); m.node_group=g.t
    for q in g.t.interface.items_tree:
        if q.item_type=='SOCKET' and q.in_out=='INPUT' and q.name in vals: kaeru(m,q.identifier,vals[q.name])
    o.update_tag(); bpy.context.view_layer.update(); return o
def kaeru(m,ident,v):
    """モディファイアの引数を書きかえる（版によって入れ方が違う）"""
    try: m[ident]=v
    except Exception: getattr(m.properties.inputs,ident).value=v
def katamaru(o,name):
    """いまの姿を、ふつうの網に写す"""
    dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg),depsgraph=dg); q=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(q); return q
