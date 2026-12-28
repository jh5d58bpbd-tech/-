# 髪と体
z=np.load(S+'h5/kami.npz'); HM=bpy.data.materials.new('髪'); HM.use_nodes=True; nt=HM.node_tree; nt.nodes.clear(); o_=nt.nodes.new('ShaderNodeOutputMaterial'); hb=nt.nodes.new('ShaderNodeBsdfHairPrincipled'); hb.parametrization='COLOR'; hb.inputs['Roughness'].default_value=.28; hb.inputs['Radial Roughness'].default_value=.45; hb.inputs['Coat'].default_value=.25; a=nt.nodes.new('ShaderNodeAttribute'); a.attribute_name='col'; nt.links.new(a.outputs[0],hb.inputs['Color']); em=nt.nodes.new('ShaderNodeEmission'); em.inputs[1].default_value=.02; nt.links.new(a.outputs[0],em.inputs[0]); ads=nt.nodes.new('ShaderNodeAddShader'); nt.links.new(hb.outputs[0],ads.inputs[0]); nt.links.new(em.outputs[0],ads.inputs[1]); nt.links.new(ads.outputs[0],o_.inputs[0])
curves('髪',z['H'],z['w']*(1.5 if '--thick' in sys.argv else 1),HM,z['col'])
# 服・鞄・脚・手
def ms(n,P,F,mt):
    me=bpy.data.meshes.new(n); me.vertices.add(len(P)); me.vertices.foreach_set('co',np.c_[P[:,0],-P[:,2],P[:,1]].astype(np.float32).ravel()); me.loops.add(3*len(F)); me.loops.foreach_set('vertex_index',np.asarray(F,np.int32).ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',np.arange(len(F))*3); me.polygons.foreach_set('use_smooth',[True]*len(F)); me.update(); o=bpy.data.objects.new(n,me); s.collection.objects.link(o); me.materials.append(mt); return o
exec(open(S+'f1/fuku.py').read())
