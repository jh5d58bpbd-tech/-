# 設定画の正面を切り出し、4倍にする: python tachi1.py id
import cv2,numpy as np,onnxruntime as O,sys,time
S='/tmp/claude-0/s/068880560709/scratchpad/'; D='/home/user/-/vasuto-tomori/docs/situ5/'
B=dict(rino=('10-rino',100,40,350,420),ena=('11-ena',90,85,340,420),ren=('12-ren',90,10,350,400),mori=('13-konoha',100,75,360,410),mayoi=('14-mayoi',75,20,390,420))
so=O.SessionOptions(); so.intra_op_num_threads=4; s=O.InferenceSession(S+'sr/w/x4.onnx',so); print([ (i.name,i.shape) for i in s.get_inputs()],[o.name for o in s.get_outputs()])
for id in sys.argv[1:]:
    f,x0,y0,x1,y1=B[id]; a=cv2.imread(D+f+'-fixed.jpg')[y0:y1,x0:x1]; h,w=a.shape[:2]; P=12; T=130; out=np.zeros((h*4,w*4,3),np.float32); pad=cv2.copyMakeBorder(a,P,P,P,P,cv2.BORDER_REFLECT); t=time.time()
    for y in range(0,h,T):
        for x in range(0,w,T):
            hh=min(T,h-y); ww=min(T,w-x); q=pad[y:y+hh+2*P,x:x+ww+2*P][...,::-1].astype(np.float32)/255; r=s.run(None,{s.get_inputs()[0].name:q.transpose(2,0,1)[None]})[0][0].transpose(1,2,0)[...,::-1]; out[y*4:(y+hh)*4,x*4:(x+ww)*4]=r[P*4:(P+hh)*4,P*4:(P+ww)*4]
    cv2.imwrite(S+f'ev/t4_{id}.png',np.clip(out*255,0,255).astype(np.uint8)); print(id,out.shape,round(time.time()-t,1),flush=True)
