# 線をくっきりさせて四倍に。小さなます目に分けて計算する
import ncnn,cv2,numpy as np,os
N={}
def net(model):
    if model not in N:
        n=ncnn.Net(); o=n.opt; o.use_vulkan_compute=False; o.num_threads=int(os.environ.get('TH',4)); o.use_fp16_packed=o.use_fp16_storage=o.use_fp16_arithmetic=o.use_bf16_storage=o.use_winograd_convolution=o.use_sgemm_convolution=False; d=os.path.dirname(os.path.abspath(__file__)); n.load_param(f'{d}/m/{model}.param'); n.load_model(f'{d}/m/{model}.bin'); N[model]=n
    return N[model]
def up(im,model='realesrgan-x4plus-anime',T=160,P=14):
    n=net(model); h,w=im.shape[:2]; o=np.zeros((h*4,w*4,3),np.uint8); q=cv2.copyMakeBorder(im,P,P,P,P,cv2.BORDER_REFLECT)
    for y in range(0,h,T):
        for x in range(0,w,T):
            a,b=min(T,h-y),min(T,w-x); c=q[y:y+a+2*P,x:x+b+2*P]
            if c.std()<1.2: o[y*4:(y+a)*4,x*4:(x+b)*4]=cv2.resize(im[y:y+a,x:x+b],None,fx=4,fy=4); continue
            z=np.ascontiguousarray((c[...,::-1].astype(np.float32)/255).transpose(2,0,1)).copy(); m=ncnn.Mat(z); e=n.create_extractor(); e.input('data',m); r,t=e.extract('output'); t=np.array(t).transpose(1,2,0)[...,::-1]; assert np.isfinite(t).all(); o[y*4:(y+a)*4,x*4:(x+b)*4]=(t[P*4:(P+a)*4,P*4:(P+b)*4]*255).clip(0,255)
    return o
