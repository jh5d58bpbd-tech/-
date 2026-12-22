import pyarrow.fs as fs, pyarrow.parquet as pq, pyarrow as pa, sys, os, time
from concurrent.futures import ThreadPoolExecutor as T
W,Sx,E,N=132.4575,34.3880,132.4675,34.3950
kw=dict(anonymous=True,region='us-west-2',tls_ca_file_path='/root/.ccr/ca-bundle.crt') if 'tls_ca_file_path' in (fs.S3FileSystem.__init__.__doc__ or '')+(fs.S3FileSystem.__doc__ or '') else dict(anonymous=True,region='us-west-2')
if not 'tls_ca_file_path' in kw: fs.initialize_s3  # noqa
px=os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy')
s3=fs.S3FileSystem(proxy_options=px,**kw)
base='overturemaps-us-west-2/release/2026-12-16.0/'
def one(f):
    for a in range(4):
        try:
            p=pq.ParquetFile(s3.open_input_file(f.path));m=p.metadata;break
        except Exception as e:
            if a==3: print('FAIL',f.path[-60:],str(e)[:200]);return None
            time.sleep(1)
    idx={m.schema.column(i).path:i for i in range(len(m.schema))}
    hit=[]
    for g in range(m.num_row_groups):
        r=m.row_group(g);s=lambda k:r.column(idx['bbox.'+k]).statistics
        if s('xmin').min<=E and s('xmax').max>=W and s('ymin').min<=N and s('ymax').max>=Sx: hit.append(g)
    if not hit:return None
    t=p.read_row_groups(hit);b=t['bbox'].combine_chunks()
    import pyarrow.compute as pc
    q=lambda k:pc.struct_field(b,k)
    return t.filter(pc.and_(pc.and_(pc.less_equal(q('xmin'),E),pc.greater_equal(q('xmax'),W)),pc.and_(pc.less_equal(q('ymin'),N),pc.greater_equal(q('ymax'),Sx))))
for th in sys.argv[1:]:
    fl=[f for f in s3.get_file_info(fs.FileSelector(base+th)) if f.size]
    with T(24) as ex: r=[t for t in ex.map(one,fl) if t is not None and len(t)]
    if r:
        t=pa.concat_tables(r,promote_options='permissive');pq.write_table(t,th.split('type=')[1]+'.parquet');print(th,len(t),flush=True)
    else: print(th,0,flush=True)
