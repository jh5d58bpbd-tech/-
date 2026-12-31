"""VOICEVOX（手元で動かす無料のエンジン）で、台詞と歌を作る。先にエンジンを 127.0.0.1:50021 で起動しておく"""
import json,io,re,os,wave,hashlib,urllib.request as U,urllib.parse as Q,numpy as np
URL='http://127.0.0.1:50021';OP=U.build_opener(U.ProxyHandler({}));FPS=93.75
CACHE=os.environ.get('VV_CACHE','/tmp/vv-cache')
def api(p,body=None,**k):
    d=None if body is None else json.dumps(body).encode();os.makedirs(CACHE,exist_ok=True)
    f=os.path.join(CACHE,hashlib.sha256(repr((p,sorted(k.items()),d)).encode()).hexdigest())
    if os.path.exists(f):return open(f,'rb').read()          # 同じ声は作り直さない
    r=_post(p,d,k);open(f+f'.{os.getpid()}','wb').write(r);os.replace(f+f'.{os.getpid()}',f);return r
def _post(p,d,k):
    return OP.open(U.Request(f'{URL}/{p}?{Q.urlencode(k)}',data=d if d is not None else b'',headers={'Content-Type':'application/json'},method='POST')).read()
def pcm(b):
    w=wave.open(io.BytesIO(b));assert (w.getframerate(),w.getnchannels())==(48000,1),w.getparams()
    return np.frombuffer(w.readframes(w.getnframes()),'<i2')/32768.
# 役ごとの声。n=ふつう u=うれしい・おどろき s=しょんぼり q=そーっと c=しっとり（番号, 速さ, 高さ, 抑揚）
CAST={'sui':dict(name='満別花丸',sing=3069,n=(69,1.0,.0,1.15),u=(70,1.04,.02,1.2),s=(69,.92,-.02,1.0),q=(69,.88,-.03,.95),c=(69,.92,-.01,1.05)),
 'kim':dict(name='九州そら',sing=3016,n=(16,.92,.0,1.15),u=(16,.98,.02,1.25),s=(16,.88,-.01,1.),q=(16,.86,-.02,1.),c=(16,.86,-.01,1.1)),
 'mir':dict(name='四国めたん',sing=3002,n=(2,1.0,.0,1.15),u=(2,1.05,.02,1.25),s=(2,.94,-.02,1.),q=(2,.88,-.03,.95),c=(2,.92,-.01,1.05)),
 'ast':dict(name='白上虎太郎',sing=3012,n=(12,.96,.0,1.1),u=(32,1.0,.0,1.1),s=(12,.92,-.02,1.),q=(12,.88,-.03,1.),c=(12,.9,-.01,1.05)),
 'shz':dict(name='ずんだもん',sing=3003,n=(1,1.0,.04,1.15),u=(1,1.05,.06,1.25),s=(76,.94,.04,1.05),q=(1,.9,.03,1.),c=(1,.94,.03,1.05)),
 'bibi':dict(name='中国うさぎ'),'cat':dict(name='猫使ビィ',n=(58,1.0,.0,1.2),u=(58,1.05,.02,1.3),s=(58,.92,-.02,1.),q=(58,.9,-.02,1.),c=(58,.92,-.01,1.1))}
# 3とおり作る（速さ, 高さ, 抑揚, 間 の足し引き）
PAT=[(1.,0.,1.,1.),(.95,.01,1.15,1.15),(1.05,-.01,.9,.9)]
def mood(t):
    if re.search('^ええん|届かない|おらん！$|ぐらぐら',t):return 's'
    if 'そーっと' in t:return 'q'
    if re.search('大工さんじゃ|同じじゃね|おるんよ。$|お友達じゃね|旅をしてきた|あかりがつくねえ|おったんじゃ|今日も、?ありがとう',t):return 'c'
    return 'u' if t[-1]=='！' else 'n'
KEEP=re.compile('(はね|じゃあ|ほんま|細い|半分の|まん丸|しずく|ビビ|それが|四角は|三角は|丸は|わあ|あなたは|ぐらぐら)$')
def clean(t):
    """不自然に細かい読点だけ外す。読み間違える字はかなにする"""
    t=t.replace('わね、','はね、').replace('黄色','きいろ');out=[]
    for s in re.findall(r'[^。！？]+[。！？]?',t):
        P=s.split('、');r=P[0]
        for i,a in enumerate(P[1:],1):
            rest=''.join(P[i:]);seg=r.split('、')[-1]
            r+=('、' if KEEP.search(seg) or (re.search('(と|て|から|たら|でも|ても)$',seg) and len(seg)>=5 and len(rest)>=7) else '')+a
        out.append(r)
    return ''.join(out)
# 読みとアクセントの直し（「はね」を「わね」、「〜んじゃ」を1つづきに など）
FIX=[(r"'/ハネ'","ワ'ネ"),(r"/ハネ'","ワネ"),(r"'/ン'","'ン"),(r"/ン'","ン"),(r"オ'_ツキサマ","オツ'キサマ"),(r"オ'_ヒサマ","オヒ'サマ"),(r"オ'ミズモ","オミズモ'"),(r"オ'ミミガ","オミ'ミガ"),(r"オ'ソラニ","オソ'ラニ"),(r"オ'[ウオ]チ(ガ|オ|ニ)",r"オウチ\1'"),
 (r"ハンゲツ'","ハ'ンゲツ"),(r"モ'オ/イッ'カイ","モオイッカイ'"),(r"タベ'ラレト/?ラ'?ン/?カ'?ッタネ","タベラレトラ'ンカッタネ")]
QC={}
def query(t,style):
    if (t,style) in QC:return QC[t,style]
    q=json.loads(api('audio_query',text=t,speaker=style));k=q['kana']
    for a,b in FIX:k=re.sub(a,b,k)
    if k!=q['kana']:q['accent_phrases']=json.loads(api('accent_phrases',text=k,speaker=style,is_kana='true'));q['kana']=k
    QC[t,style]=q;return q
def shape(q):
    """口の動き用に、(開始秒, 音素) を並べる"""
    s=q['speedScale'];t=q['prePhonemeLength']/s;R=[(0,'pau')]
    for a in q['accent_phrases']:
        for m in a['moras']+([a['pause_mora']] if a['pause_mora'] else []):
            if m['consonant']:R.append((t,m['consonant']));t+=m['consonant_length']/s
            d=m['vowel_length']*(q['pauseLengthScale'] if m['vowel']=='pau' else 1);R.append((t,m['vowel']));t+=d/s
    return R,t
GOAL=dict(n=6.3,u=6.8,s=5.3,q=5.2,c=5.6)       # 1秒に話す音の数（場面の気持ちごと）
def talk(t,who,md=None,pat=None,parts=False):
    c=clean(t);md=md or mood(t);st,sp,pi,it=CAST[who][md];base=query(c,st);best=None;al=[]
    n=sum(len(a['moras']) for a in base['accent_phrases'])
    if n>4:v=sum((m['consonant_length'] or 0)+m['vowel_length'] for a in base['accent_phrases'] for m in a['moras']);sp=min(1.02,max(.76,GOAL[md]/(n/v)))
    for i,(a,b,e,g) in enumerate(PAT):
        q=dict(base,outputSamplingRate=48000,outputStereo=False,speedScale=sp*a,pitchScale=pi+b,intonationScale=it*e,pauseLengthScale=.85*g,prePhonemeLength=.04,postPhonemeLength=.08)
        x=pcm(api('synthesis',q,speaker=st));R,T=shape(q)
        pau=sum(m['pause_mora']['vowel_length']*q['pauseLengthScale']/q['speedScale'] for m in q['accent_phrases'] if m['pause_mora'])
        rate=n/max(.1,T-pau-.12);f=[m['pitch'] for p in q['accent_phrases'] for m in p['moras'] if m['pitch']>0]
        rng=(max(f)-min(f))*q['intonationScale'] if f else 0
        clip=np.mean(np.abs(x)>.98);score=abs(rate-GOAL[md])*.6+abs(rng-.75)+clip*50   # 子どもに聞き取りやすい速さと、平らでない抑揚に近いものを選ぶ
        al.append((x,R,rate,rng,score))
    k=pat if pat is not None else min(range(3),key=lambda i:al[i][4])
    return (al,k) if parts else al[k][:4]+(k,)
def cry(kind):
    """びびと猫の鳴き声（すいとは別の声）"""
    t,st,sp,pi=dict(wan=('ワン！',62,1.25,.06),kuu=('クゥーン',63,.95,.04),nya=('ニャア！',58,1.05,.08))[kind]
    q=query(t,st);q.update(outputSamplingRate=48000,outputStereo=False,speedScale=sp,pitchScale=pi,intonationScale=1.4,prePhonemeLength=.03,postPhonemeLength=.05);return pcm(api('synthesis',q,speaker=st))
VOW=dict(zip('アカサタナハマヤラワガザダバパァャ','ア'*17))
def vowel(k):
    for v,s in zip('アイウエオ',('アカサタナハマヤラワガザダバパァャ','イキシチニヒミリギジヂビピィ','ウクスツヌフムユルグズヅブプゥュ','エケセテネヘメレゲゼデベペェ','オコソトノホモヨロヲゴゾドボポォョ')):
        if k in s:return v
def song(M,notes,beat,midi,who):
    """M=1文字ずつの歌詞, notes=[(音名,拍)] → 歌う人ごとの波形, 先頭の空き, 音素の並び, 音の始まり"""
    M=[vowel(M[i-1][-1]) if m=='ー' else m for i,m in enumerate(M)];lead=.32;e=[lead]
    for _,b in notes:e.append(e[-1]+b*beat)
    fr=[round(v*FPS) for v in e];N=[dict(key=None,frame_length=fr[0],lyric='')]+[dict(key=midi(n),frame_length=fr[i+1]-fr[i],lyric=m) for i,((n,_),m) in enumerate(zip(notes,M))]+[dict(key=None,frame_length=30,lyric='')]
    q=json.loads(api('sing_frame_audio_query',dict(notes=N),speaker=6000));q.update(outputSamplingRate=48000,outputStereo=False);xs=[]
    for w in who:xs.append(pcm(api('frame_synthesis',q,speaker=CAST[w]['sing'])))
    R=[];t=0
    for p in q['phonemes']:R.append((t/FPS,p['phoneme']));t+=p['frame_length']
    return xs,fr[0]/FPS,R,[v/FPS for v in fr[:-1]]
