import bpy,sys,numpy as np; S=__import__('os').environ['YUKI_WORK'].rstrip('/')+'/'
bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene
src=open(S+'h5/more.py').read(); exec(src[src.index('def ms('):])
dg=bpy.context.evaluated_depsgraph_get(); V=[];F=[];C=[];n=0
for o in s.objects:
    if not o.name.startswith(('肩ひも','留め具')): continue
    m=o.evaluated_get(dg).to_mesh(); m.calc_loop_triangles(); v=np.empty(len(m.vertices)*3,np.float32); m.vertices.foreach_get('co',v); v=v.reshape(-1,3); f=np.empty(len(m.loop_triangles)*3,np.int32); m.loop_triangles.foreach_get('vertices',f); c=list(o.data.materials[0].node_tree.nodes['Hue/Saturation/Value'].inputs['Color'].default_value)[:3] if 'Hue/Saturation/Value' in o.data.materials[0].node_tree.nodes else (.1,.1,.15)
    V.append(np.c_[v[:,0],v[:,2],-v[:,1]]); F.append(f.reshape(-1,3)+n); C.append(np.tile(np.array(c)**(1/2.2),(len(v),1))); n+=len(v)
np.savez(S+'f1/himo.npz',v=np.vstack(V),f=np.vstack(F),c=np.vstack(C)); print('ひも',n,sum(map(len,F)))
