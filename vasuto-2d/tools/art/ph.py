import json,os,sys,urllib.request,concurrent.futures as cf
D='/tmp/claude-0/s/068880560709/scratchpad/ph/'
def get(u): return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'generic-client'}),timeout=40).read()
def one(i):
    try:
        if os.path.exists(D+i+'/ok'): return i+' have'
        f=json.loads(get('https://api.polyhaven.com/files/'+i))['gltf']; r='1k' if '1k' in f else sorted(f)[0]; g=f[r]['gltf']; os.makedirs(D+i,exist_ok=True); n=0
        for p,x in [(os.path.basename(g['url']),g)]+list(g['include'].items()):
            if '..' in p or p.startswith('/'): raise ValueError(p)
            q=D+i+'/'+p; os.makedirs(os.path.dirname(q),exist_ok=True); b=get(x['url']); n+=len(b); open(q,'wb').write(b)
        open(D+i+'/ok','w').write(os.path.basename(g['url'])); return f'{i} {n/1e6:.1f}MB'
    except Exception as e: return f'{i} ERR {e}'
with cf.ThreadPoolExecutor(12) as ex: print('\n'.join(ex.map(one,sys.argv[1:])))
