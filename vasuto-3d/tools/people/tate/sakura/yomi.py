import sys,json,struct,zlib,numpy as np,cv2; sys.path.insert(0,'/tmp/claude-0/s/068880560709/scratchpad/n9'); from ko import raster,vnorm
DT=np.dtype([('p','<i2',3),('n','i1',3),('s','u1'),('k','u1',4),('w','u1',4),('a','u1'),('z','u1')]); PP='/home/user/-/vasuto-3d/src/people/'
def yomu(f):
    b=open(f,'rb').read(); n=struct.unpack('<I',b[:4])[0]; h=json.loads(b[4:4+n]); d=zlib.decompress(b[4+n:]); V,I=h['v'],h['i']; q=np.frombuffer(d,DT,V).copy(); F=np.frombuffer(d,'<u2',I,V*20).reshape(-1,3).astype(int); o=V*20+I*2; o+=-o%4; uv=np.frombuffer(d,'<u2',V*2,o).reshape(-1,2)/65535.; return h,q,F,uv
def kaku(f,h,q,F,uv):
    h=dict(h,v=len(q),i=int(F.size)); hj=json.dumps(h).encode(); hj+=b' '*(-len(hj)%4); ix=F.astype('<u2').tobytes(); ix+=b'\0'*(-len(ix)%4); open(f,'wb').write(np.uint32(len(hj)).tobytes()+hj+zlib.compress(q.tobytes()+ix+np.round(uv.clip(0,1)*65535).astype('<u2').tobytes(),9))
