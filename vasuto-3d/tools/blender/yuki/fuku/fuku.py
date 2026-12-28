# 新しい上着を Blender に置く（miru2/scene から exec）。ms(名前,点,面,材) を用意しておく
Kz=np.load(S+'f1/katachi.npz'); Iz=np.load(S+'f1/iro.npz'); U_=1.72/2400
def put(o,c,w=None): # 設定画から写した色を点に持たせる
    lin=np.where(c<.04045,c/12.92,((c+.055)/1.055)**2.4); at=o.data.attributes.new('iro','FLOAT_COLOR','POINT'); at.data.foreach_set('color',np.c_[lin,np.ones(len(c))].astype(np.float32).ravel())
    if w is not None: at=o.data.attributes.new('cf','FLOAT','POINT'); at.data.foreach_set('value',w.astype(np.float32))
    return o
def shin(n,rough=.55,gain=1.,bump=.10): # 写した塗りそのままの布
    m=bpy.data.materials.new(n); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; L=nt.links.new; a_=nt.nodes.new('ShaderNodeAttribute'); a_.attribute_name='iro'; g_=nt.nodes.new('ShaderNodeVectorMath'); g_.operation='SCALE'; g_.inputs['Scale'].default_value=gain; L(a_.outputs['Color'],g_.inputs[0]); L(g_.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=rough
    tc=nt.nodes.new('ShaderNodeTexCoord'); nz=nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=380; nz.inputs['Detail'].default_value=4; L(tc.outputs['Object'],nz.inputs['Vector']); b0=nt.nodes.new('ShaderNodeBump'); b0.inputs['Strength'].default_value=.25; b0.inputs['Distance'].default_value=.001; L(nz.outputs[0],b0.inputs['Height']); bw=nt.nodes.new('ShaderNodeRGBToBW'); L(a_.outputs['Color'],bw.inputs[0]); b1=nt.nodes.new('ShaderNodeBump'); b1.inputs['Strength'].default_value=bump; b1.inputs['Distance'].default_value=.02; L(bw.outputs[0],b1.inputs['Height']); L(b0.outputs[0],b1.inputs['Normal']); L(b1.outputs[0],b.inputs['Normal']); return m
def cloth(n,view): # 描き起こした柄を貼る布
    m=bpy.data.materials.new(n); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; L=nt.links.new; I=lambda k,cs: (lambda t:(setattr(t,'image',bpy.data.images.load(S+f'f1/{k}_{view}.png')),setattr(t.image.colorspace_settings,'name',cs),setattr(t,'extension','REPEAT' if view=='s' else 'EXTEND'),t)[-1])(nt.nodes.new('ShaderNodeTexImage'))
    c=I('c','sRGB'); h=I('h','Non-Color'); r=I('r','Non-Color'); L(r.outputs[0],b.inputs['Roughness']); bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.85; bp.inputs['Distance'].default_value=.0045; tc=nt.nodes.new('ShaderNodeTexCoord'); nz=nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=380; nz.inputs['Detail'].default_value=4; L(tc.outputs['Object'],nz.inputs['Vector']); b0=nt.nodes.new('ShaderNodeBump'); b0.inputs['Strength'].default_value=.30; b0.inputs['Distance'].default_value=.001; L(nz.outputs[0],b0.inputs['Height']); L(b0.outputs[0],bp.inputs['Normal']); L(h.outputs[0],bp.inputs['Height']); L(bp.outputs[0],b.inputs['Normal']); b.inputs['Sheen Weight'].default_value=.12; b.inputs['Coat Weight'].default_value=.10; b.inputs['Coat Roughness'].default_value=.4
    a=nt.nodes.new('ShaderNodeAttribute'); a.attribute_name='pip'; mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; a.attribute_name='iro'; w_=nt.nodes.new('ShaderNodeAttribute'); w_.attribute_name='cf'
    ma=lambda op,x,y: (lambda t:(setattr(t,'operation',op),[L(v,t.inputs[i_]) if hasattr(v,'node') else setattr(t.inputs[i_],'default_value',v) for i_,v in enumerate((x,y))],t.outputs[0])[-1])(nt.nodes.new('ShaderNodeMath'))
    dt=ma('MINIMUM',ma('MULTIPLY',ma('MAXIMUM',ma('SUBTRACT',ma('ABSOLUTE',ma('SUBTRACT',h.outputs[0],.5),0.),.05),0.),6.),.75) # 縫い目・ファスナーだけ描いた線を出す
    L(ma('MULTIPLY',w_.outputs['Fac'],ma('SUBTRACT',1.,dt)),mx.inputs[0]); L(c.outputs[0],mx.inputs[6]); L(a.outputs['Color'],mx.inputs[7]); L(mx.outputs[2],b.inputs['Base Color']); return m
PIP=(.28,.055,.032,1)
def plain(n,col,rough=.5,view='f'):
    m=bpy.data.materials.new(n); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; tc=nt.nodes.new('ShaderNodeTexCoord'); nz=nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=420; nz.inputs['Detail'].default_value=3; n2=nt.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=22; nt.links.new(tc.outputs['Object'],nz.inputs['Vector']); nt.links.new(tc.outputs['Object'],n2.inputs['Vector']); bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.25; bp.inputs['Distance'].default_value=.001; nt.links.new(nz.outputs[0],bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal']); hv=nt.nodes.new('ShaderNodeHueSaturation'); hv.inputs['Color'].default_value=(*col,1); mr=nt.nodes.new('ShaderNodeMapRange'); mr.inputs[3].default_value=.7; mr.inputs[4].default_value=1.3; nt.links.new(n2.outputs[0],mr.inputs[0]); nt.links.new(mr.outputs[0],hv.inputs['Value']); nt.links.new(hv.outputs[0],b.inputs['Base Color']); b.inputs['Sheen Weight'].default_value=.12; return m
def uvset(o,uv): F=np.empty(len(o.data.loops),np.int32); o.data.loops.foreach_get('vertex_index',F); l=o.data.uv_layers.new(); l.data.foreach_set('uv',uv[F].astype(np.float32).ravel())
V,F,lb=Kz['body_v'],Kz['body_f'],Kz['lab']; px=np.c_[V[:,0]/U_+1000,(1.72-V[:,1])/U_,V[:,2]/U_]; pp=np.exp(-(Kz['pip']/3.2)**4)*np.clip((1000-px[:,1])/200,0,1)*np.clip((px[:,1]-440)/40,0,1)
fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); fl=(lb[F]>0).sum(1)>1
def part(n,sel,uvx,w,mat):
    f=F[sel]; i,j=np.unique(f,return_inverse=True); o=ms(n,V[i],j.reshape(-1,3),mat); uvset(o,np.c_[uvx(px[i])/w,1-(px[i,1]-320)/950]); return put(o,Iz['body_c'][i],Iz['body_w'][i])
tf=fn[:,2]>0
part('胴前',~fl&tf,lambda p:p[:,0]-640,820,cloth('布前','f')); part('胴後',~fl&~tf,lambda p:p[:,0]-640,820,cloth('布後','b')); 
# 袖：腕の中心から見た角度で巻く
sg=np.where(lb==2,-1.,1.); cx_=np.where(sg>0,np.interp(px[:,1],Kz['cy'],Kz['cL'][:,0]),np.interp(px[:,1],Kz['cy'],Kz['cR'][:,0])); cz_=np.where(sg>0,np.interp(px[:,1],Kz['cy'],Kz['cL'][:,1]),np.interp(px[:,1],Kz['cy'],Kz['cR'][:,1]))
# 腕の太さが前後と左右で違うので、丸に直してから角度を取る
fs=F[fl]; sF=sg[fs]; s1=np.where(sF.sum(1)>0,1.,-1.)[:,None]; th=np.arctan2(px[fs,2]-cz_[fs],(px[fs,0]-cx_[fs])*s1); th=np.where((th.max(1)-th.min(1)>3.2)[:,None]&(th<0),th+2*np.pi,th); wt=np.clip((px[fs,1]-960)/45,0,1); vv=px[fs,1]+.092*px[fs,2]*wt
i,j=np.unique(fs,return_inverse=True); o=put(ms('袖',V[i],j.reshape(-1,3),shin('布袖')),Iz['body_c'][i]); l=o.data.uv_layers.new(); l.data.foreach_set('uv',np.stack([(th*85+267)/534,1-(vv-320)/950],-1).astype(np.float32).ravel()); a_t=o.data.attributes.new('pip','FLOAT','POINT'); a_t.data.foreach_set('value',pp[i].astype(np.float32))
put(ms('フード',Kz['hood_v'],Kz['hood_f'],shin('フード布',.7)),Iz['hood_c']); put(ms('襟',Kz['collar_v'],Kz['collar_f'],shin('襟布')),Iz['collar_c'])
for n_,t_,r_ in(('pack','鞄',.5),('legs','脚',.42),('hands','手',.55)): put(ms(t_,Iz[n_+'_v'],Iz[n_+'_f'],shin(t_+'材',r_,1.,.0 if n_=='hands' else .08)),Iz[n_+'_c'])
# 肩ひも：体の前の面に沿わせた帯
from mathutils.bvhtree import BVHTree; from mathutils import Vector as Ve
al=np.vstack([V,Kz['hood_v']]); bv=BVHTree.FromPolygons(V.tolist(),F.tolist())
def ribbon(n,P,w,th,mat,lift=.0): # P: 前の絵の点（画素）
    P=np.array(P,float); t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; m=max(int(t[-1]/3),8); q=np.linspace(0,t[-1],m); P=np.stack([np.interp(q,t,P[:,k]) for k in(0,1)],1)
    for _ in range(12): P[1:-1]=(P[:-2]+2*P[1:-1]+P[2:])/4
    d=np.gradient(P,axis=0); no=np.stack([-d[:,1],d[:,0]],1); no/=np.linalg.norm(no,axis=1,keepdims=True); C=np.linspace(-1,1,9); top=[]
    for c in C: top.append(P+no*c*w/2)
    top=np.stack(top,1); Z=np.zeros(top.shape[:2]); 
    for i in range(m):
        for k in range(9): h=bv.ray_cast(Ve(((top[i,k,0]-1000)*U_,1.72-top[i,k,1]*U_,1)),Ve((0,0,-1)))[0]; Z[i,k]=h[2] if h else np.nan
    for i in range(m): z=Z[i]; ok=~np.isnan(z); Z[i]=np.interp(C,C[ok],z[ok]) if ok.any() else np.nan
    g=~np.isnan(Z).any(1); Z,top=Z[g],top[g]; m=len(Z); Z=Z*.35+Z.max(1,keepdims=True)*.65
    for _ in range(6): Z[1:-1]=(Z[:-2]+2*Z[1:-1]+Z[2:])/4
    edge=1-np.abs(C)**8*.5; A_=np.stack([(top[...,0]-1000)*U_,1.72-top[...,1]*U_,Z+lift+th*edge],-1); B_=A_.copy(); B_[...,2]=Z+lift-.004; R=np.concatenate([A_,B_[:,::-1]],1); k=R.shape[1]; q=np.arange(m*k).reshape(m,k); a,b,c,d=q[:-1],np.roll(q,-1,1)[:-1],np.roll(q,-1,1)[1:],q[1:]; f=np.concatenate([np.stack([a,b,c],-1).reshape(-1,3),np.stack([a,c,d],-1).reshape(-1,3)]); caps=[[r[0],r[j],r[j+1]][::s_] for r,s_ in((q[0],-1),(q[-1],1)) for j in range(1,k-1)]; return ms(n,R.reshape(-1,3),np.vstack([f,caps]).astype(np.int32),mat)
def slab(n,c,w,h,th,mat,hole=None,tilt=0.): # 金具：四角い枠
    c=np.array(c,float); h_=bv.ray_cast(Ve(((c[0]-1000)*U_,1.72-c[1]*U_,1)),Ve((0,0,-1)))[0]; z=h_[2]+.010; ct,st=np.cos(tilt),np.sin(tilt); o=np.array([(-1,-1),(1,-1),(1,1),(-1,1)],float); ou=o*[w/2,h/2]; inn=o*[w/2-hole,h/2-hole] if hole else o*0; r=lambda a: a@np.array([[ct,st],[-st,ct]])+c; P=[]
    for zz in(z+th,z-.002):
        for a in(r(ou),r(inn)): P+=[((x-1000)*U_,1.72-y*U_,zz) for x,y in a]
    f=[]
    for i in range(4): j=(i+1)%4; f+=[[i,4+i,4+j],[i,4+j,j],[8+i,i,j],[8+i,j,8+j]]+([[4+i,12+i,12+j],[4+i,12+j,4+j]] if hole else [])
    f=np.array(f)[:,::-1]; o_=ms(n,np.array(P),f.astype(np.int32),mat); o_.data.polygons.foreach_set('use_smooth',[False]*len(f)); bvv=o_.modifiers.new('b','BEVEL'); bvv.width=.0012; bvv.segments=2; return o_
SN,SO,SK,MT=plain('ひも紺',(.030,.038,.085),.6),plain('ひも橙',(.50,.085,.045),.55),plain('ひも黒',(.012,.014,.028),.6),plain('金具',(.05,.055,.075),.3); MT.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value=.7
for sx in(1,-1):
    X_=lambda x: x if sx>0 else 2028-x
    ribbon('肩ひも',[(X_(1212),424),(X_(1196),455),(X_(1184),505),(X_(1181),560),(X_(1183),612)],46,.009,SN); ribbon('肩ひも橙',[(X_(1183),600),(X_(1187),660),(X_(1194),752)],31,.0065,SO); ribbon('肩ひも下',[(X_(1193),740),(X_(1197),800),(X_(1206),880)],22,.005,SK)
    for y,w,h in((478,56,15),(574,56,22),(604,46,13)): slab('留め具',(X_(1187 if y<500 else 1182),y),w,h,.006,MT,hole=5 if h>14 else None)
