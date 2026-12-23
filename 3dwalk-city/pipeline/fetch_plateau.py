"""広島市の3D都市モデル（Project PLATEAU 2024年度）から、必要な区画の建物だけを取り出す: python3 fetch_plateau.py 出力フォルダ [写真の出力フォルダ]
写真は壁の色を測るためだけに使い、ページには載せない"""
import zipfile,io,requests,sys,re,struct,zlib,os
from concurrent.futures import ThreadPoolExecutor
U='https://assets.cms.plateau.reearth.io/assets/cc/d28a0b-63c2-4da8-a8e2-2dc20fc263dc/34100_hiroshima-shi_city_2024_citygml_1_op.zip'
s=requests.Session()
class F(io.RawIOBase):
    def __init__(f):
        r=s.get(U,headers={'Range':'bytes=0-0'},timeout=30,stream=True);print(r.status_code,r.headers.get('Content-Range'));f.n=int(r.headers['Content-Range'].split('/')[1]);r.close();f.p=0
    def seekable(f):return True
    def readable(f):return True
    def tell(f):return f.p
    def seek(f,o,w=0):f.p=o if w==0 else f.p+o if w==1 else f.n+o;return f.p
    def readinto(f,b):
        if f.p>=f.n:return 0
        e=min(f.n,f.p+len(b))-1;d=s.get(U,headers={'Range':f'bytes={f.p}-{e}'},timeout=100).content;b[:len(d)]=d;f.p+=len(d);return len(d)
z=zipfile.ZipFile(io.BufferedReader(F(),4<<20))
def mesh(la,lo):
    a=la*1.5;p=int(a);r=(a-p)*8;q=int(r);t=int((r-q)*10);u=int(lo-100);v=(lo-100-u)*8;w=int(v);x=int((v-w)*10);return f'{p}{u}{q}{w}{t}{x}'
M={mesh(a,b) for a in(34.388,34.3914,34.3951) for b in(132.4592,132.4634,132.4675)};print(M)
for i in z.infolist():
    if '/bldg/' in i.filename and any(m in i.filename.split('/')[-1][:8] for m in M) and i.filename.endswith('.gml') and not os.path.exists(sys.argv[1]+'/'+i.filename.split('/')[-1]):
        print(i.filename,i.file_size,i.compress_size,flush=True);open(sys.argv[1]+'/'+i.filename.split('/')[-1],'wb').write(z.read(i))

if len(sys.argv)>2:
    want=set()
    for n in os.listdir(sys.argv[1]):
        if n.endswith('.gml'):want|={(n[:8],u.split('/')[-1]) for u in re.findall(r'imageURI>([^<]+)',open(sys.argv[1]+'/'+n,encoding='utf-8').read())}
    if os.path.exists('only.json'):import json;want&={tuple(x) for x in json.load(open('only.json'))}   # 範囲を絞るとき
    L=[(i.filename.split('/')[-2][:8]+'_'+i.filename.split('/')[-1],i) for i in z.infolist() if '_appearance/' in i.filename and '/bldg/' in i.filename and (i.filename.split('/')[-2][:8],i.filename.split('/')[-1]) in want]
    def one(a):
        o=sys.argv[2]+'/'+a[0];i=a[1]
        if os.path.exists(o):return
        d=s.get(U,headers={'Range':f'bytes={i.header_offset}-{i.header_offset+i.compress_size+600}'},timeout=60).content
        n,e=struct.unpack('<HH',d[26:30]);b=d[30+n+e:30+n+e+i.compress_size];open(o,'wb').write(zlib.decompress(b,-15) if i.compress_type==8 else b)
    with ThreadPoolExecutor(12) as p:list(p.map(one,L))
    print('写真',len(L))
