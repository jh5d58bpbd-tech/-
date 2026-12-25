import sys,os,json,re,unicodedata,xml.etree.ElementTree as T
D=os.path.dirname(os.path.abspath(__file__)); S=D+'/.cache/map.xml'; V=D+'/../viewer/'
n=lambda s:re.sub(r'[\s・　\-（）()「」]','',unicodedata.normalize('NFKC',s)).lower()
real={}; r=T.parse(S).getroot(); print(r.find('bounds').attrib if r.find('bounds') is not None else '')
for e in r:
    t={x.get('k'):x.get('v') for x in e.findall('tag')}
    if any(k in t for k in('amenity','shop','leisure','tourism','office','building')):
        for k,v in t.items():
            if k.startswith('name') or k=='alt_name': real.setdefault(n(v),v)
names=set()
def walk(o):
    if isinstance(o,dict):
        for k,v in o.items():
            if k in('name','n') and isinstance(v,str): names.add(v)
            walk(v)
    elif isinstance(o,list):
        for v in o: walk(v)
for f in('shops.json','tenants.json'): walk(json.load(open(V+f)))
print(len(real),'実在',len(names),'架空',sorted(names)[:8]); print('同じ',[(x,real[n(x)]) for x in names if n(x) in real]); print('含む',[(x,r) for x in names for k,r in real.items() if len(n(x))>=2 and n(x) in k and n(x)!=k or len(k)>=3 and k in n(x) and k!=n(x)])
