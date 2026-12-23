"""広島市の3D都市モデル（Project PLATEAU 2024年度）から、必要な区画の建物だけを取り出す: python3 fetch_plateau.py 出力フォルダ"""
import zipfile,io,requests,sys,re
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
    if '/bldg/' in i.filename and any(m in i.filename.split('/')[-1][:8] for m in M) and i.filename.endswith('.gml'):
        print(i.filename,i.file_size,i.compress_size,flush=True);open(sys.argv[1]+'/'+i.filename.split('/')[-1],'wb').write(z.read(i))
