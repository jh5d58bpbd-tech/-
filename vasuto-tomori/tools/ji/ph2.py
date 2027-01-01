import json,sys,urllib.request as u
from concurrent.futures import ThreadPoolExecutor as T
D=sys.argv[1]; H={'User-Agent':'texture-fetch'}; G=lambda x:u.urlopen(u.Request(x,headers=H),timeout=50).read()
def f(i):
    j=json.loads(G('https://api.polyhaven.com/files/'+i)); r=[]
    for k in('Diffuse','Displacement'):
        if k in j: e=j[k]['1k']['jpg']; open(f'{D}/{i}_{k}.jpg','wb').write(G(e['url'])); r.append(k)
    return i,r
for x in T(4).map(f,sys.argv[2:]): print(x)
