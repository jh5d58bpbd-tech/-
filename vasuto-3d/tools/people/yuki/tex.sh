S=/tmp/claude-0/s/068880560709/scratchpad; cd $S
timeout 100 cvv/bin/python y4/bake.py 2048 2>&1 | grep -v near | tail -5
cvv/bin/python - <<'P'
import json,numpy as np
S='/tmp/claude-0/s/068880560709/scratchpad/y3/'; k=json.load(open(S.replace('y3','y4')+'k.json')); b=np.fromfile(S.replace('y3','y4')+'k.bin',np.uint8); M=np.frombuffer(b[:k['nv']*k['st']*4].tobytes(),np.float32).reshape(-1,k['st']); lock=((M[:,12]>.5)&(M[:,1]>1.40)&(M[:,2]>.03)).astype(int).tolist(); w=[.02]*3+[1.5,1.5]+[.01,.01,.05]+[.02]+[.35]; json.dump(dict(nv=k['nv'],st=k['st'],ni=k['ni'],w=w,flags=[],err=.05,lock=lock),open(S+'kk.json','w')); open(S+'kk.bin','wb').write(open(S.replace('y3','y4')+'k.bin','rb').read())
P
node y3/simp.mjs y3/kk y3/kk 40000 && cp y3/kk_40000.bin y4/k_small.bin && cvv/bin/python /home/user/-/vasuto-3d/tools/people/tripo.py y4 hull/out; ls -la hull/out/yuki.*
