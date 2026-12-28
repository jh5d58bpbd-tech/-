import cv2,numpy as np,onnxruntime as O,sys,time
S=__import__('os').environ['YUKI_WORK'].rstrip('/')+'/'; so=O.SessionOptions(); so.intra_op_num_threads=int(sys.argv[3]); s=O.InferenceSession('w/x4.onnx',so); v=int(sys.argv[1]); q=float(sys.argv[2])
a=cv2.imread(S+f'n9/R00_{v}.png'); m=a.max(2)>0; x=np.where(m.any(0))[0]; y=np.where(m.any(1))[0]; x0,x1=max(x[0],0),x[-1]+1; b=a[:,x0:x1]; h,w=b.shape[:2]; lo=cv2.resize(b,(int(w/q),int(h/q)),interpolation=cv2.INTER_AREA); H,W=lo.shape[:2]; out=np.zeros((H*4,W*4,3),np.float32); t=time.time(); P=12; B=200
for r in range(0,H,B):
    r0,r1=max(r-P,0),min(r+B+P,H); i=lo[r0:r1,:,::-1].transpose(2,0,1)[None].astype(np.float32)/255; o=s.run(None,{'x':i})[0][0].transpose(1,2,0)[...,::-1]; e=min(r+B,H); out[r*4:e*4]=o[(r-r0)*4:(e-r0)*4]
o=(out.clip(0,1)*255).round().astype(np.uint8); cv2.imwrite(f'hi_{v}.png',o); np.save(f'hi_{v}.npy',[x0,x1]); print(v,lo.shape,o.shape,'%.0fs'%(time.time()-t))
