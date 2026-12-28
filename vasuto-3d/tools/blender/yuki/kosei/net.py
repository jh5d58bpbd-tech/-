# RealESRGAN_x4plus の重み（pth）を、実行できる危険のない形だけで読み、ONNX の計算図へ組み直す
import zipfile,pickle,io,sys,collections,numpy as np,onnx; from onnx import helper as H,TensorProto as T,numpy_helper as N
z=zipfile.ZipFile('w/x4plus.pth'); nm=z.namelist(); root=[n for n in nm if n.endswith('data.pkl')][0][:-8]
class ST: pass
def reb(st,off,size,stride,*a):
    dt,key,_=st; b=np.frombuffer(z.read(root+'data/'+key),dt); n=int(np.prod(size)); 
    exp=[int(np.prod(size[i+1:])) for i in range(len(size))]; assert list(stride)==exp,(size,stride); return b[off:off+n].reshape(size).astype(np.float32)
class U(pickle.Unpickler):
    def find_class(s,m,n):
        if (m,n)==('torch._utils','_rebuild_tensor_v2'): return reb
        if (m,n)==('collections','OrderedDict'): return collections.OrderedDict
        if m=='torch' and n in('FloatStorage','HalfStorage'): return {'FloatStorage':np.float32,'HalfStorage':np.float16}[n]
        raise pickle.UnpicklingError((m,n))
    def persistent_load(s,p): return (p[1],p[2],p[4])
d=U(io.BytesIO(z.read(root+'data.pkl'))).load(); d=d.get('params_ema',d); print(len(d),list(d)[:3])
nodes=[];ini=[N.from_array(v,k) for k,v in d.items()]+[N.from_array(np.float32(.2),'k2'),N.from_array(np.array([1,1,2,2],np.float32),'sc')]; c=[0]
def op(t,i,**a): c[0]+=1; o=f't{c[0]}'; nodes.append(H.make_node(t,i,[o],**a)); return o
conv=lambda n,x: op('Conv',[x,n+'.weight',n+'.bias'],pads=[1,1,1,1],kernel_shape=[3,3]); lr=lambda x: op('LeakyRelu',[x],alpha=.2); up=lambda x: op('Resize',[x,'','sc'],mode='nearest',coordinate_transformation_mode='asymmetric',nearest_mode='floor')
f=conv('conv_first','x'); b=f
for i in range(23):
    r0=b
    for j in(1,2,3):
        p=f'body.{i}.rdb{j}.conv'; xs=[b]
        for k in range(1,5): xs.append(lr(conv(p+str(k),op('Concat',xs,axis=1) if len(xs)>1 else xs[0])))
        b=op('Add',[b,op('Mul',[conv(p+'5',op('Concat',xs,axis=1)),'k2'])])
    b=op('Add',[r0,op('Mul',[b,'k2'])])
f=op('Add',[f,conv('conv_body',b)]); f=lr(conv('conv_up1',up(f))); f=lr(conv('conv_up2',up(f))); o=conv('conv_last',lr(conv('conv_hr',f)))
g=H.make_graph(nodes,'g',[H.make_tensor_value_info('x',T.FLOAT,[1,3,None,None])],[H.make_tensor_value_info(o,T.FLOAT,[1,3,None,None])],ini); m=H.make_model(g,opset_imports=[H.make_opsetid('',17)]); m.ir_version=9; onnx.save(m,'w/x4.onnx'); print('ok')
