# 環境の部品を全部作る。python tsukuru.py 作業場所 [品の名…]（名を分けて、並べて回せる）→ まとめは dasu.py
import sys,os,json,time,math; H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H)
import bpy,numpy as np
from fushi import *; import katachi as K,hyomen as Y,zaishitsu as Z,yaku as B
W=sys.argv[1]; NA=sys.argv[2:]; A=json.load(open(H+'/atai.json')); ZN=A['zentai']; PX=512 if ZN['こまかさ']>=1 else 256
bpy.ops.wm.read_factory_settings(use_empty=True); t0=time.time(); MEMO={}
def out(n,lods,pics,extra={}):
    d=dict(extra)
    for i,o in enumerate(lods):
        me=o.data; me.calc_loop_triangles(); L=me.loop_triangles; uv=me.uv_layers[0].data if me.uv_layers else None; li=np.array([l for t in L for l in t.loops]); d[f'p{i}']=np.array([me.vertices[me.loops[l].vertex_index].co for l in li],np.float32); d[f'n{i}']=np.array([me.corner_normals[l].vector for l in li],np.float32); d[f'uv{i}']=np.array([uv[l].uv for l in li],np.float32)
    if pics: d.update(base=(pics[0]*65535).astype(np.uint16),nao=(pics[1]*65535).astype(np.uint16),orm=(pics[2]*65535).astype(np.uint16))
    np.savez_compressed(f'{W}/{n}.npz',**d)
def vals(v): return {k:(int(b) if k in('枝の数','葉の数') else float(b)) for k,b in v.items() if k!='上限'}
for n in NA:
    t=time.time(); memo=''
    if n in A['hyomen'] and n not in('iwa','ki'):
        o=obj(n,Y.men(n,int(420*min(1,ZN['こまかさ'])))); hi=katamaru(o,n+'_高'); hi.data.shade_smooth(); o.hide_render=True; bpy.ops.mesh.primitive_plane_add(size=1); lo=bpy.context.object; lo.name=n+'_面'; pics=B.yaku(hi,lo,Z.tukuru(n,A['hyomen'][n],ZN,True),PX,.14,20,Z.kaku); out(n,[],pics)
    elif n in A['iwa'] or n in A['ki']:
        ki=n in A['ki']; v=A['ki' if ki else 'iwa'][n]; v2=vals(v)
        if not ki: v2['荒さ']*=ZN['荒さ']
        o=obj(n,(K.ki() if ki else K.iwa(int(112*min(1,ZN['こまかさ']))))  ,v2); hi=katamaru(o,n+'_高'); o.hide_render=True; B.soto(hi); cut=copy=B.copy(hi,n+'_切'); B.kiru(cut,-.10 if ki else -.34); hi.data.shade_smooth(); J=A['jougen'][v['上限']]
        lo,memo=B.karuku(cut,J[0],n,hi,-.10 if ki else -.34); 
        if ki: B.tenkai(lo,72)
        else: B.tenkai(lo,60)
        lo1=B.copy(lo,n+'_遠'); B.dec(lo1,J[1]); B.tenkai(lo1,72 if ki else 60); pics=B.yaku(hi,lo,Z.tukuru(n,A['hyomen']['ki' if ki else 'iwa'],ZN),PX,.07 if ki else .09,24,Z.kaku); p1=B.yaku(hi,lo1,Z.tukuru(n+'遠',A['hyomen']['ki' if ki else 'iwa'],ZN),PX//2,.12,24,Z.kaku); ex=dict(zip(('base1','nao1','orm1'),[(x*65535).astype(np.uint16) for x in p1]))
        if ki:
            q=obj(n+'_葉',K.ki(ha=True),v2); dg=bpy.context.evaluated_depsgraph_get(); eg=q.evaluated_get(dg).evaluated_geometry(); pc=eg.pointcloud; P=np.array([a.vector for a in pc.attributes['position'].data]); s=np.array([a.value for a in pc.attributes['saki'].data]); ex['ha']=np.c_[P,s].astype(np.float32)
        out(n,[lo,lo1],pics,ex); memo+=f' ／ 遠く {B.tri(lo1)} 枚'
    elif n in A['kusa']:
        v=A['kusa'][n]; o=obj(n,K.kusa(v['葉のはば']>.1),vals(v)); lo=katamaru(o,n+'_形'); o.hide_render=True; at=lo.data.attributes; u=[a.value for a in at['u'].data]; tt=[a.value for a in at['t'].data]; uv=lo.data.uv_layers.new(name='uv')
        for l in lo.data.loops: uv.data[l.index].uv=(u[l.vertex_index],tt[l.vertex_index])
        lo.data.shade_smooth(); l1=B.copy(lo,n+'_遠'); B.dec(l1,A['jougen'][v['上限']][1]); out(n,[lo,l1],None); memo=f'{B.tri(lo)} 枚 ／ 遠く {B.tri(l1)} 枚'
    elif n in A['ie']:
        v={k:x for k,x in A['ie'][n].items() if k not in('上限','面')}; J=A['jougen'][A['ie'][n]['上限']]; L=[]
        for far in(False,True):
            if n=='oni' and far: lo=B.copy(L[0],n+'_遠')
            else: o=obj(n+str(far),K.oni() if n=='oni' else K.ie(n,far),v); lo=katamaru(o,n+'_形'+str(far)); o.hide_render=True
            B.dec(lo,J[1] if far else 200 if n=='oni' else J[0]); me=lo.data; uv=me.uv_layers[0] if me.uv_layers else me.uv_layers.new(name='uv')
            for p in me.polygons: # 長い辺を木目の向きに
                V=[me.vertices[i].co for i in p.vertices]; e=max(((V[i]-V[i-1]) for i in range(len(V))),key=lambda q:q.length).normalized(); f=p.normal.cross(e)
                for i in p.loop_indices: c=me.vertices[me.loops[i].vertex_index].co; uv.data[i].uv=(c.dot(f)*.5+p.index%5*.2,c.dot(e)*.5)
            if n=='oni': me.shade_smooth()
            else: me.shade_flat()
            L.append(lo)
        out(n,L,None); memo=f'{B.tri(L[0])} 枚 ／ 遠く {B.tri(L[1])} 枚'
    MEMO[n]=memo; print(n,memo,f'{time.time()-t:.0f}秒',flush=True)
open(f'{W}/memo_{NA[0]}.json','w').write(json.dumps(MEMO,ensure_ascii=False)); bpy.ops.wm.save_as_mainfile(filepath=f'{W}/{NA[0]}.blend',compress=True)
