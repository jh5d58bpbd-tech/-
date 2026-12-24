import sys, os, time, importlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
name, work, out = sys.argv[1:4]; size, spp = (int(v) for v in (sys.argv[4:6] or (2048, 160))); what = sys.argv[6] if len(sys.argv) > 6 else 'all'
r = importlib.import_module(name).build(work); r.join(); r.engine(spp); t = time.time()
if what in ('all', 'shot', 'shot2'):
    r.group(None)
    for k, m in r.mats.items():
        if m['G']: import kit; n = r.M[k].node_tree.nodes['Principled BSDF']; n.inputs['Emission Color'].default_value = (*kit.lin(r.info['col'][m['G'] - 1]), 1)
    for o, G, p in r.lights:
        if G: o.data.color = kit.lin(r.info['col'][G - 1])
    if os.environ.get('SIGN_FONT') and getattr(r, 'text', None): # 札の字：SIGN_FONT に字の形のファイルを渡すと、絵の札に書く
        import bpy, math
        ink = bpy.data.materials.new('ink'); ink.use_nodes = True; ink.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.02, .01, .006, 1); font = bpy.data.fonts.load(os.environ['SIGN_FONT'])
        for tx, x, y, z, a, L in r.text:
            z0 = min(.05 if L < .4 else .085, L / len(tx))
            for j, ch in enumerate(tx):
                c = bpy.data.curves.new('t', 'FONT'); c.body = '｜' if ch == 'ー' else ch; c.font = font; c.size = z0; c.align_x = c.align_y = 'CENTER'; c.materials.append(ink); o = bpy.data.objects.new('t', c); bpy.context.scene.collection.objects.link(o); o.location = (x, y, z + ((len(tx) - 1) / 2 - j) * z0); o.rotation_euler = (math.pi / 2, 0, math.radians(a))
    w, h, s = (1600, 1000, 90) if what != 'shot' else (720, 450, 40)
    for k, e, to, f in [q for q in r.shots if len(sys.argv) < 8 or q[0] in sys.argv[7]]: r.shot(f'{work}/{name}_{k}.png', e, to, f, w, h, s, r.info.get('ev', 0)); print('shot', k, round(time.time() - t), flush=True)
    for k, m in r.mats.items():
        if m['G']: r.M[k].node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value = (1, 1, 1, 1)
    for o, G, p in r.lights:
        if G: o.data.color = (1, 1, 1)
if what in ('all', 'bake', 'mesh'): # mesh＝色や形の番号だけ書き直す（焼き込みは前のまま）
    r.mesh(f'{out}/room-{name}.bin', r.info)
    import base64, json # 置き場所によっては .bin が見る人に届かないので、文字の並びにして渡す
    b = open(f'{out}/room-{name}.bin', 'rb').read(); os.remove(f'{out}/room-{name}.bin')
    open(f'{out}/room-{name}.json', 'w').write('[\n' + ',\n'.join(json.dumps(base64.b64encode(b[i:i + 49152]).decode()) for i in range(0, len(b), 49152)) + '\n]\n')
    for g in range(4 if what != 'mesh' else 0): r.bake(g, size, spp if g == 0 else spp // 2, f'{work}/{name}_l{g}.npy'); print('bake', g, round(time.time() - t), flush=True)
