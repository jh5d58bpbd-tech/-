import sys; sys.path.insert(0,'/tmp/claude-0/s/068880560709/scratchpad/v2')
from kit import *; import kit
start(); W,H=1500,640; night((-8,30,20),7,amb=.9,moonp=5,fill=1.2)
q=random.Random(3)
# 上から垂れる藤と葉。左が厚く、右へほどける
for i,(a,b,n,L) in enumerate(((-5.2,-3.2,34,(1.2,2.7)),(-3.4,-1.2,24,(.6,1.7)),(-1.4,1.2,13,(.3,1.0)),(1.0,3.4,5,(.2,.5)))): wisteria(a,b,-.5,.4,4.25-.02*i,n,60+i,L,None if i%2==0 else PK)
leaves([(-5+k*.42,q.uniform(-.4,.4),4.2+q.uniform(-.1,.12)-max(0,-k*.0),.42-.018*k) for k in range(18)],2600,.13,GR,12)
tube([(-5.4,0,4.1),(-3,.05,4.22),(-.5,0,4.18),(2,.05,4.3),(4,0,4.42)],.045,mat('br','#2a1c30',.7))
lamp('AREA',2,-3,1,'#ff9a6a',160,3); lamp('AREA',-6,2,3,'#7a7aff',500,3)
camera(W,H,640,0); render(sys.argv[1],W,H,int(sys.argv[2]),int(sys.argv[3]))
