# 顔だけを、顔の向きの真正面から、光なしの色で描く → kao.png（ゲームの顔へ写す）
import bpy,sys; S=__import__('os').environ['YUKI_WORK'].rstrip('/')+'/'; sys.argv=['x','spp=48','size=1600x1600','v=']
src=open(S+'h5/scene.py').read(); i=src.index("for v in next((a[2:]"); exec(src[:i])
for o in s.objects:
    if o.name.startswith('膜'): o.hide_render=True
    if o.type=='LIGHT': o.hide_render=True
R=h['R']; T_=(h['C'][0]+h['C'][1])/2+R@np.array([0,-.03,0]); AX=lambda p: Vector((p[0],-p[2],p[1])); f_=AX(R@np.array([0,0,1.])); u_=AX(R@np.array([0,1.,0])); r_=u_.cross(f_)
co.matrix_world=Matrix.Translation(AX(T_)+f_*2)@Matrix((r_,u_,f_)).transposed().to_4x4(); c.type='ORTHO'; c.ortho_scale=.24
s.view_layers[0].use_pass_diffuse_color=True; s.use_nodes=True if hasattr(s,'use_nodes') else None
r.image_settings.file_format='OPEN_EXR_MULTILAYER' if 0 else 'PNG'
# 材質を光る色に置きかえる（合成の仕組みに頼らない）
for m_ in bpy.data.materials:
    if not m_.node_tree: continue
    nt=m_.node_tree; b_=nt.nodes.get('Principled BSDF'); o_=next((n for n in nt.nodes if n.type=='OUTPUT_MATERIAL'),None)
    if not b_ or not o_: continue
    e_=nt.nodes.new('ShaderNodeEmission'); k=b_.inputs['Base Color']
    if k.is_linked: nt.links.new(k.links[0].from_socket,e_.inputs[0])
    else: e_.inputs[0].default_value=k.default_value
    nt.links.new(e_.outputs[0],o_.inputs[0])
s.view_settings.view_transform='Standard'; r.film_transparent=True; r.image_settings.color_mode='RGBA'; r.filepath=S+'g3/kao.png'; s.cycles.use_denoising=False; bpy.ops.render.render(write_still=True); np.savez(S+'g3/kao.npz',T=T_,R=R)
