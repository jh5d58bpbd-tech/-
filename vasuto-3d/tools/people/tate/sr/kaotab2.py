# 作り直した人の、目と口の場所を people.ts へ書く: kaotab2.py id:tile …
import sys; av=sys.argv[1:]; sys.argv=['x']; exec(open('kaoza.py').read().split("if __name__")[0]); import json,re
D=dict(ame=(((215,308,42),(380,305,42)),(298,434,34,0)),tsuki=(((213,290,40),(362,290,40)),(286,428,44,0)),nami=(((148,274,44),(325,268,44)),(242,410,58,0)),yoi=(((214,226,40),(360,226,40)),(286,364,30,0)),mori=(((208,282,42),(370,270,42)),(303,410,42,0)),ena=(((227,270,58),(420,262,58)),(324,400,30,0)),ren=(((200,307,48),(348,307,48)),(276,432,34,0)))
p='/home/user/-/vasuto-3d/src/actors/people.ts'; t=open(p).read()
for i in av:
    E,M=D[i]; h,P,F,T,hc=load(i); s=2400; y0=h['bind']['head'][1]+.10; Z=np.load(f'ev/Z_{i}.npy'); q=lambda x,y:[round((x-280)/s,4),round(y0-(y-280)/s,4),round(float(np.median(Z[int(y)-3:int(y)+4,int(x)-3:int(x)+4])),4)]
    im=cv2.imread('ev/kz3.jpg'); o=dict(ame=0,tsuki=560,nami=1120,yoi=1680,ena=0,ren=560,mori=0)[i]; im=im[:560,o:o+560]; L=[]
    for x,y,w in E: v=im[int(y+w*.75):int(y+w)+2,int(x-w*.5):int(x+w*.5)].reshape(-1,3); v=v[v.sum(1)>np.percentile(v.sum(1),45)]; L.append([round(float(c)/255,3) for c in np.median(v,0)[::-1]]+[0])
    r=f"{i}: {{ eye: {json.dumps([q(x,y) for x,y,_ in E])}, er: {E[0][2]/s:.4f}, lid: {json.dumps(L)}, mouth: {json.dumps([*q(M[0],M[1]),round(M[2]/s,4),M[3]])} }}"; print(r)
    t=re.sub(r", "+i+r": \{ eye:.*? \}(?=[ ,])","",t,1); t=t.replace("const KAO: Record<string, Kao> = { ","const KAO: Record<string, Kao> = { "+r+", ",1)
open(p,'w').write(t)
