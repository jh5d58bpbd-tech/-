# tsukuru.py の結果を、ゲーム用にまとめる。python dasu.py 作業場所 出力先  → kit.glb（形・葉の場所）, kit_iro / kit_hou / kit_ara.png（質感の層をたてに並べた絵）
import sys,os,json; H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H)
import bpy,numpy as np
W,O=sys.argv[1:3]; A=json.load(open(H+'/atai.json')); SO=['kawara','ita','ishizumi','shikkui','tetsu','kaya','hashira','ha','juhi','iwahada']+list(A['iwa'])+list(A['ki'])
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; n=512
def umeru(a,m): # 展開図の外を、近くの色でうめる（遠くでにじんでも黒くならない）
    a=a.copy(); m=m.copy()
    for _ in range(40):
        if m.all(): break
        s=np.zeros_like(a); c=np.zeros(m.shape,np.float32)
        for dy,dx in((0,1),(0,-1),(1,0),(-1,0),(1,1),(-1,-1),(1,-1),(-1,1)):
            r=np.roll(m,(dy,dx),(0,1)); s+=np.roll(a,(dy,dx),(0,1))*r[...,None]; c+=r
        k=(~m)&(c>0); a[k]=s[k]/c[k][:,None]; m|=k
    a[~m]=a[m].mean(0); return a
def save(name,L):
    a=np.concatenate(L,0); h,w=a.shape[:2]; im=bpy.data.images.new(name,w,h,is_data=True); im.colorspace_settings.name='Non-Color'; im.pixels[:]=np.concatenate([a,np.ones((h,w,1))],2)[::-1].astype(np.float32).ravel(); im.filepath_raw=f'{O}/{name}.png'; im.file_format='PNG'; im.save()
I,N,R=[],[],[]; kiroku=dict(atai=A,so=SO,sankaku={})
for s in SO:
    d=np.load(f'{W}/{s}.npz'); b,x,o=(d[k].astype(np.float32)/65535 for k in('base','nao','orm')); m=b.sum(2)>.002
    if s in SO[:10]: m[:]=True
    b=umeru(b,m); mean=b[m].mean(0); b=np.clip(b/mean*.25,0,1)**(1/2.2) # 平均で割る。色はゲームの側（国の色）が決め、ここは「むら」だけを持つ
    x=umeru(x,m); o=umeru(o,m); q=lambda a: a[::-1] # 層の中は、下の行から（WebGL の並び）
    I.append(q(b)); N.append(q(x)); o=o.reshape(256,2,256,2,3).mean((1,3)); R.append(q(o))
FAR={}
for nm,G in(('iwa_far',list(A['iwa'])),('ki_far',list(A['ki']))): # 粗い形の絵は、四つで一枚
    im=[np.zeros((n,n,3),np.float32)+.5 for _ in range(3)]; h=n//2
    for i,s in enumerate(G):
        d=np.load(f'{W}/{s}.npz'); b,x,o=(d[k+'1'].astype(np.float32)/65535 for k in('base','nao','orm')); m=b.sum(2)>.002; b=umeru(b,m); b=np.clip(b/b[m].mean(0)*.25,0,1)**(1/2.2); X,Y=(i%2)*h,(i//2)*h; FAR[s]=(X/n,Y/n,len(SO))
        for a,v in zip(im,(b,umeru(x,m),umeru(o,m))): a[Y:Y+h,X:X+h]=v[::-1]
    SO.append(nm); I.append(im[0]); N.append(im[1]); R.append(im[2].reshape(256,2,256,2,3).mean((1,3)))
save('kit_iro',I); save('kit_hou',N); save('kit_ara',R)
def mesh(name,p,nn,uv):
    me=bpy.data.meshes.new(name); k,inv=np.unique(np.c_[p,nn,uv].round(4),axis=0,return_inverse=True); inv=inv.ravel(); me.from_pydata(k[:,:3].tolist(),[],inv.reshape(-1,3).tolist()); u=me.uv_layers.new(name='uv'); u.data.foreach_set('uv',k[inv][:,6:8].ravel()) if len(me.loops)==len(inv) else None; me.normals_split_custom_set_from_vertices(k[:,3:6].tolist()); o=bpy.data.objects.new(name,me); sc.collection.objects.link(o); kiroku['sankaku'][name]=len(inv)//3
for s in list(A['iwa'])+list(A['ki'])+list(A['kusa'])+list(A['ie']):
    d=np.load(f'{W}/{s}.npz')
    for i in(0,1): mesh(s+('_far' if i else ''),d[f'p{i}'],d[f'n{i}'],d[f'uv{i}'] if not(i and s in FAR) else d['uv1']*.5+np.array(FAR[s][:2]))
    if 'ha' in d:
        h=d['ha']; h=h[h[:,3]>.42]; rg=np.random.default_rng(7); h=h[rg.permutation(len(h))]; z=h[:,2].mean(); c=np.r_[h[:,:2].mean(0),z-.4]; keep=[]
        for q in h: # 近すぎる葉は間引く
            if all(np.linalg.norm(q[:3]-k[:3])>.27 for k in keep): keep.append(q)
        kiroku[s+'_葉']=[[round(float(v),3) for v in(q[0],q[2],-q[1],*((q[:3]-c)/np.linalg.norm(q[:3]-c))[[0,2,1]]*np.array([1,1,-1]))] for q in keep[:96]]; print(s,'葉',len(h),'→',len(keep))
json.dump(dict(so=SO,far={k:v[2] for k,v in FAR.items()},men={k:SO.index(v['面']) for k,v in A['ie'].items()},ha={k[:-2]:v for k,v in kiroku.items() if k.endswith('_葉')}),open(f'{O}/kit.json','w'),separators=(',',':')); json.dump(dict(sankaku=kiroku['sankaku'],jougen=A['jougen']),open(f'{O}/kit_kiroku.json','w'),ensure_ascii=False,indent=1)
bpy.ops.export_scene.gltf(filepath=f'{O}/kit_moto.glb',export_format='GLB',export_materials='NONE',export_yup=True,export_normals=True,export_texcoords=True); print(kiroku['sankaku'])
# 上限の検査：超えた物があれば、ここで止める
J=A['jougen']; G={n:v['上限'] for k in('iwa','ki','kusa','ie') for n,v in A[k].items()}; over=[(n,kiroku['sankaku'][n+f],J[u][i]) for n,u in G.items() for i,f in enumerate(('','_far')) if kiroku['sankaku'][n+f]>J[u][i]]; print('上限の検査:',over or '全部よし'); sys.exit(1 if over else 0)
