# 3話ぶんの台本・歌詞・メロディー（すべてオリジナル）。sub=画面の字幕、2つ目=読み上げ用
TITLES={1:'てあらいソング',2:'いろを おぼえよう',3:'おやすみの おはなし'}
q=lambda s:' '.join(a if ':' in a else a+':1' for a in s.split())
def L(show,k1,n1,k2,n2):return show,[(k1,q(n1)),(k2,q(n2))]
def opening():
    # 『アメイジング・グレイス』: 曲は伝承曲 New Britain（1829年ごろ出版。著作権なし）。日本語の歌詞は書き下ろし
    b=.56;t=1.2;sec('open',0);cue('open',t)
    band(t+b,b,['G','G','C','G','G','Em','D','D','G','G','C','G','Em','D','G','G'],'grace',3)
    R=[('アメイジング グレイス ひかりよ','アメイジングレイスヒカリヨ','D4 G4:2 B4:.5 G4:.25 G4:.25 B4:.25 B4:1.25 B4:.25 B4:.25 A4 G4:2 E4 D4:2',.8),
       ('そらまで とどけ','ソラマデトドケ','D4 G4:2 B4:.5 G4:.5 B4:2 A4 D5:5',.95),
       ('きみと てを つなげば','キミトテヲツナゲバ','B4 D5:2 B4:.5 G4:.5 B4:2 A4 G4:2 E4 D4:2',1.1),
       ('ゆめが かがやく','ユメガカガヤク','D4 G4:2 B4:.5 G4:.5 B4:2 A4 G4:5',1.2)]
    for i,(s,k,n,v) in enumerate(R):
        t=line(s,[(k,q(n))],t,b,cue=f'g{i}',vib=.0006,vol=v,wet=.55)
    fx('star',t-5*b);cue('gend',t);return t+1.0
def ep1():
    t=opening();b=.5
    fx('star',t-.3);t=say('てあらいソング','手洗いソング！',t,'title',.9)
    t=say('びび、てを あらおうや！','ビビ、手を洗おうや！',t,'hello',.3);t=bibi(t,n=2,show='わん わん！',gap=.4)
    CHO=[L('あわあわ てあらい','アワアワ','G4 E4 G4 E4','テアライ','F4 A4 G4 G4'),
         L('きれいに なあれ','キレイニ','A4 A4 G4 F4','ナアレ','E4 E4 D4:2'),
         L('あわあわ てあらい','アワアワ','G4 E4 G4 E4','テアライ','F4 A4 G4 C5'),
         L('ぴかぴか なあれ','ピカピカ','B4 A4 G4 F4','ナアレ','E4 D4 C4:2')]
    cc=['C','F','F','G','C','F','G','C'];vc=['Am','F','G','C','Am','F','Dm','G']
    m1=('C4 E4 E4 D4','E4 G4 G4 E4'),('A4 A4 G4 F4','G4 E4 E4 C4'),('C4 E4 E4 D4','E4 G4 G4 A4'),('A4 G4 F4 E4','D4 E4 F4 G4')
    v1=[('おみずで ぬらそう','オミズデ','ヌラソー'),('せっけん つけて','セッケン','ツケテ'),('てのひら ごしごし','テノヒラ','ゴシゴシ'),('てのこう ごしごし','テノコー','ゴシゴシ')]
    v2=[('ゆびの あいだも','ユビノ','アイダモ'),('ゆびさき ごしごし','ユビサキ','ゴシゴシ'),('おやゆび くるくる','オヤユビ','クルクル'),('てくびも くるくる','テクビモ','クルクル')]
    v3=[('おみずで ながそう','オミズデ','ナガソー'),('あわあわ ばいばい','アワアワ','バイバイ'),('タオルで ふこうや','タオルデ','フコーヤ'),('ぴかぴか じゃけぇね','ピカピカ','ジャケーネ')]
    def fit(n,k):
        a=n.split();c=len(moras(k));return n if c==4 else ' '.join(a[:2]+[a[3]+':2'])
    def cho(t,i):
        sec('song',t);cue(f'cho{i}',t);band(t,b,cc)
        for s,p in CHO:t=line(s,p,t,b,harm=True)
        return t
    def ver(t,v,i):
        band(t,b,vc)
        for j,((s,k1,k2),(n1,n2)) in enumerate(zip(v,m1)):t=line(s,[(k1,q(fit(n1,k1))),(k2,q(fit(n2,k2)))],t,b,cue=f'v{i}{j}')
        return t
    t=band(t,b,['C','G']);t=cho(t,1);t=ver(t,v1,1);fx('water',TL['cues']['v10'],.8);fx('bub',TL['cues']['v11'])
    t=ver(t,v2,2);t=cho(t,2);t=ver(t,v3,3);fx('water',TL['cues']['v30'],.8);fx('star',TL['cues']['v33']);t=cho(t,3)
    t=band(t,b,['F','C'])
    sec('story',t);s0=t;t+=.6
    t=say('こうえんで ようけ あそんだねぇ','公園で、ようけ遊んだねえ。',t,'park')
    t=say('ありゃ？ びびの おてて どろんこじゃ！','ありゃ？ビビのおてて、泥んこじゃ！',t,'mud');t=bibi(t,'kuu',show='くうん…')
    t=say('おみず つめたいけぇ いやじゃったん？','お水、冷たいけえ、嫌じゃったん？',t,'cold');t=bibi(t,'kuu',show='くうん…')
    t=say('ほうね。おはなし してくれて ありがとね','ほうね。お話してくれて、ありがとね。',t)
    t=say('あわさんと いっしょじゃけぇ だいじょうぶよ','泡さんと、一緒じゃけえ、大丈夫よ。',t,'bub');fx('bub',TL['cues']['bub'])
    t=say('あわ あわ… ごし ごし…','あわあわ。ごしごし。',t,'rub');fx('bub',t-.8);t+=.6
    t=say('おみずで さーっ！','お水で、さーっ！',t,'rinse');fx('water',t-1.);t+=1.
    t=say('わあ！ ぴっかぴかじゃ！','わあ！ぴっかぴかじゃ！',t,'clean');fx('star',TL['cues']['clean']);t=bibi(t,n=2,show='わん わん！')
    te=t;sec('end',t);t+=.3
    t=say('ようできたねぇ！','よう出来たねえ！',t,'done',.6);fx('ok',TL['cues']['done'])
    t=say('きょうの きもち。ぶち うれしいねぇ','今日の気持ち。ぶち、嬉しいねえ。',t,'feel',.7)
    t=say('また あそぼうや！','また、遊ぼうや！',t,'bye',.4);t=bibi(t,n=2,show='わん わん！')
    bed(s0,t+3,['C','Am','F','G'],.6);return t+3
def ep2():
    t=opening();b=.5
    fx('star',t-.3);t=say('いろを おぼえよう','色を、覚えよう！',t,'title',.9)
    t=say('びび、いろを さがしに いこうや！','ビビ、色を探しに行こうや！',t,'hello',.3);t=bibi(t,n=2,show='わん わん！',gap=.4)
    CHO=[L('あか あお きいろ','アカアオ','C4 E4 G4 E4','キイロ','F4 A4 G4:2'),
         L('ピンク いろ いろ','ピンク','A4 G4 E4:2','イロイロ','D4 E4 F4 D4'),
         L('あか あお きいろ','アカアオ','C4 E4 G4 E4','キイロ','F4 A4 C5:2'),
         L('ピンク みつけた','ピンク','B4 A4 G4:2','ミツケタ','F4 E4 D4 C4')]
    cc=['C','F','Am','G','C','F','G','C'];vc=['Am','Em','F','C','Dm','G','F','G']
    def cho(t,i):
        sec('song',t);cue(f'cho{i}',t);band(t,b,cc)
        for s,p in CHO:t=line(s,p,t,b,harm=True)
        return t
    def ver(t,c,rows):
        cue('v_'+c,t);band(t,b,['Am','F','C','G'])
        for s,p in rows:t=line(s,p,t,b)
        return t
    t=band(t,b,['C','G']);t=cho(t,1)
    R=ver(t,'red',[L('あかい あかい','アカイ','E4 E4 A4:2','アカイ','F4 F4 A4:2'),L('りんごが ころころ','リンゴガ','G4 G4 E4 C4','コロコロ','D4 E4 D4 G4')])
    t=ver(R,'blue',[L('あおい あおい','アオイ','E4 E4 A4:2','アオイ','F4 F4 A4:2'),L('かさを ひらこう','カサヲ','G4 E4 C4:2','ヒラコー','D4 E4 F4 G4')]);t=cho(t,2)
    t=ver(t,'yellow',[L('きいろ きいろ','キイロ','E4 E4 A4:2','キイロ','F4 F4 A4:2'),L('おほしが きらきら','オホシガ','G4 G4 E4 C4','キラキラ','D4 E4 D4 G4')])
    t=ver(t,'pink',[L('ピンク ピンク','ピンク','E4 E4 A4:2','ピンク','F4 F4 A4:2'),L('おはなが ふわふわ','オハナガ','G4 G4 E4 C4','フワフワ','D4 E4 F4 G4')]);t=cho(t,3)
    t=band(t,b,['F','C'])
    sec('story',t);s0=t;t+=.6
    t=say('いろあて クイズじゃ！','色当て、クイズじゃ！',t,'quiz')
    for i,(c,qs,qt,a,at) in enumerate([('red','これは なにいろかねぇ？','これは、なにいろかねえ？','あかじゃ！','赤じゃ！'),('blue','こっちは なにいろかねぇ？','こっちは、なにいろかねえ？','あおじゃ！','青じゃ！'),('yellow','ほいじゃあ これは？','ほいじゃあ、これは？','きいろじゃ！','黄色じゃ！'),('pink','さいごは これじゃ！','最後は、これじゃ！','ピンクじゃ！','ピンクじゃ！')]):
        t=say(qs,qt,t,'q_'+c,.3);fx('pop',TL['cues']['q_'+c]);t=bibi(t,n=1,gap=.1);cue('w_'+c,t);t+=2.6
        t=say(a,at,t,'a_'+c,.9);fx('ok',TL['cues']['a_'+c])
    t=bibi(t,'nya',show='にゃあ',gap=.7);cue('cat',t-1.3)
    t=say('ねこさんは いろんな いろじゃねぇ！','猫さんは、いろんな色じゃねえ！',t,'catsay')
    t=say('ぜんぶ いっしょじゃと きれいじゃねぇ','全部一緒じゃと、綺麗じゃねえ。',t,'all');fx('star',TL['cues']['all'])
    sec('end',t);t+=.3
    t=say('ようみつけたねぇ！','よう見つけたねえ！',t,'done',.6);fx('ok',TL['cues']['done'])
    t=say('きょうの きもち。ぶち たのしいねぇ','今日の気持ち。ぶち、楽しいねえ。',t,'feel',.7)
    t=say('すきな いろは どれかねぇ？','好きな色は、どれかねえ？',t,'like',1.2)
    t=say('また あそぼうや！','また、遊ぼうや！',t,'bye',.4);t=bibi(t,n=2,show='わん わん！')
    bed(s0,t+3,['F','G','Em','Am'],.6);return t+3
def ep3():
    t=opening();b=.72;K=dict(speed=.8,ht=1.5)
    t=say('おやすみの おはなし','おやすみの、お話。',t,'title',1.,**K)
    t=say('びび、おつきさまが でとるよ','ビビ、お月様が出とるよ。',t,'hello',.4,**K);t=bibi(t,'kuu',show='くう…',gap=.4)
    c1=['C','Am','F','G', 'C','Am','F','G', 'F','G','Em','Am', 'Dm','G','C','C']
    A=[('おつきさまが でとるよ',[('オツキサマガデトルヨ',q('E4 G4 C5 B4 A4 G4 A4 A4 F4 G4:3'))]),
       ('まちは しずかじゃ',[('マチワシズカジャ',q('E4 G4 C5 B4 A4 G4 F4:3')),('','R:3')]),
       ('びびも すいも いっしょに',[('ビビモスイモイッショニ',q('A4 A4 F4 G4 G4 D4 E4 E4 G4 E4:3'))]),
       ('おやすみ おやすみ',[('オヤスミ',q('F4 E4 D4 G4:3')),('オヤスミ',q('E4 D4 D4 C4:3'))])]
    C=[('おほしさまも きらきら',[('オホシサマモキラキラ',q('E4 G4 C5 B4 A4 G4 A4 A4 F4 G4:3'))]),
       ('きょうも ありがとね',[('キョーモアリガトネ',q('E4 G4 C5 B4 A4 G4 F4 G4:3'))]),
       ('ゆめで またね あそぼう',[('ユメデマタネアソボー',q('A4 A4 F4 G4 G4 D4 E4 E4 G4 E4:3'))]),
       A[3]]
    def ver(t,rows,i):
        sec('song',t);cue(f'ver{i}',t);band(t,b,c1,'lull',3)
        for s,p in rows:
            e=sum(float(n.split(':')[1]) for _,ns in p for n in ns.split());t0=t;t=line(s,p,t,b)
            t=t0+12*b;assert e<=12,(s,e)
        return t
    t=band(t,b,['C','G'],'lull',3);t=ver(t,A,1);t=ver(t,C,2)
    t=band(t,b,['F','C'],'lull',3)
    sec('story',t);s0=t;t+=.8
    t=say('まちの あかりが ひとつ、ふたつ…','街の明かりが、一つ、二つ。',t,'lights',1.,**K)
    t=say('そっと ねむって いきよるよ','そっと、眠って行きよるよ。',t,None,1.,**K);t=bibi(t,'kuu',show='くうん…',gap=.7)
    t=say('びび、ちいと さみしいん？','ビビ、ちいと寂しいん？',t,'lonely',.7,**K)
    t=say('だいじょうぶよ。ここに おるけぇね','大丈夫よ。ここにおるけえね。',t,'here',1.,**K)
    t=say('きょうの ありがとうを かぞえようや','今日のありがとうを、数えようや。',t,'count',1.,**K)
    for i,(s,x) in enumerate([('ひとつ。おひさま ありがとね','一つ。お日様、ありがとね。'),('ふたつ。ごはん ありがとね','二つ。ご飯、ありがとね。'),('みっつ。あそんで くれて ありがとね','三つ。遊んでくれて、ありがとね。')]):
        t=say(s,x,t,f'th{i}',1.3,**K);fx('star',TL['cues'][f'th{i}'],.5)
    t=say('ほら、おほしさまが みっつ でとるよ','ほら、お星様が三つ出とるよ。',t,'three',1.,**K)
    t=say('ふわふわ、ねむとう なってきたねぇ','ふわふわ、ねむとう、なってきたねえ。',t,'sleepy',1.,**K);t=bibi(t,'kuu',show='くう… くう…',gap=1.)
    te=t
    # 歌をもう一度、そっと
    n=int(np.ceil((t-s0)/(3*b)));bed(s0,s0+n*3*b,['C','Am','F','G'],b,'lull',3,.7);t=s0+n*3*b
    sec('end',t);cue('last',t);band(t,b,['Dm','G','C','C'],'lull',3)
    line(A[3][0],A[3][1],t,b);t+=12*b+.4
    t=say('きょうの きもち。ほっと、ぬくいねぇ','今日の気持ち。ほっと、ぬくいねえ。',t,'feel',1.1,**K)
    t=say('きょうも ありがとね。おやすみ','今日も、ありがとね。おやすみ。',t,'bye',.5,**K)
    band(TL['cues']['feel'],b,['F','G','C','F','C','C'],'lull',3,.6);return t+4.5
# ---- 第1話「おてつだいのあかり」（60秒・4場面。色と数の間をとるため2場面目だけ17.5秒・4場面目12.5秒・画面の文字なし）
TITLES[4]='おてつだいのあかり'
VO={k:dict(who=k) for k in('sui','kim','mir','ast')}
def ep4():
    W=TL['who']={k:[] for k in VO}
    def sp(w,text,t,cue=None,gap=.25,**k):
        n=len(TL['mouth']);e=say('',text,t,cue,gap,**{**VO[w],**k});W[w]+=TL['mouth'][n:];return e
    def allsay(text,t,cue,gap=.2):
        e=[sp(w,text,t+d,cue if w=='sui' else None,gap) for w,d in(('sui',0),('mir',.03),('ast',.05))];return max(e)
    def sg(k,n,t,b,cue=None,who=('sui',)):
        m=len(TL['mouth']);e=line('',[(a,q(c)) for a,c in zip(k,n)],t,b,cue=cue,harm=True,who=who)
        for w in who:W[w]+=TL['mouth'][m:]
        return e
    slack=[]
    # 1. 朝のあいさつと手洗い
    sec('s1',0);fx('star',.25);cue('shop',1.4)
    t=sp('kim','おはよう。今日は、お手伝いの日じゃよ。',1.65,'hello',.15);t=sp('sui','なにを、したらええ？',t,'what',.15)
    t=sp('kim','まずは、手を洗おうや。',t,'wash',.12);b=.33;cue('song1',t);band(t,b,['C','F','G','C']);fx('water',t+.1,.7);fx('bub',t+1.4)
    bed(0,t-.6,['C','Am','F','G'],.5)
    t=sg(['アワアワ','テアライ'],['G4 E4 G4 E4','F4 A4 G4 G4'],t,b);t=sg(['キレイニ','ナアレ'],['A4 A4 G4 F4','E4 D4 C4:2'],t,b,'song1b');fx('water',t-2.2,.7);slack.append(15-t)
    # 2. 色と数でお片付け
    s=15.;sec('s2',s);fx('ok',s);t=sp('mir','おもちゃを、片付けようや！',s+.35,'tidy',.12)
    for c,k in(('red','赤！'),('blue','青！'),('yellow','黄色！')):t=sp('mir',k,t,c,.5);fx('pop',t-.25)
    t+=.05
    for i,k in enumerate(('いち！','に！','さん！')):t=allsay(k,t,f'n{i+1}',.45);fx('pop',TL['cues'][f'n{i+1}'],.8)
    bed(s,t-.2,['F','C','G','C'],.5);b=.32;cue('song2',t);band(t,b,['F','C','G','C'])
    t=sg(['ポンポン','オカタヅケ'],['C5 A4 C5 A4','G4:.5 G4:.5 E4 G4 G4'],t,b,who=('sui','mir'));t=sg(['キレイニ','ナアレ'],['A4 B4 G4 F4','E4 D4 C4:2'],t,b,who=('sui','mir'))
    cue('pets',t);t=bibi(t+.05,'nya',gap=.12);t=sp('sui','猫さんは、にゃあ。ビビは、わん。',t,'say',.05);t=bibi(t,n=1,gap=.1);slack.append(32.5-t)
    # 3. 月と星
    s=32.5;sec('s3',s);fx('star',s+.1);t=sp('ast','月が出たよ。星を、数えようや。',s+.7,'moon',.25);t=allsay('きらきら。',t,'kira',.2)
    for i,k in enumerate(('いち！','に！','さん！')):t=allsay(k,t,f'm{i+1}',.22);fx('star',TL['cues'][f'm{i+1}'],.6)
    bed(s,t,['C','G','Am','F'],.5,'lull',3);b=.40;t=max(t,s+15-16*b-.5);cue('song3',t);band(t,b,['C','F','F','C'],'lull')
    A=('sui','mir','ast');t=sg(['キラキラキラリ'],['C4 C4 G4 G4 A4 A4 G4:2'],t,b,who=A);t=sg(['オホシガミッツ'],['F4 F4 E4 E4 D4 D4 C4:2'],t,b,who=A);slack.append(47.5-t)
    # 4. お礼とさようなら
    s=47.5;sec('s4',s);t=sp('kim','ありがとね。',s+.7,'thanks',.25);t=sp('kim','お手伝いしたら、おうちに、あかりがつくねえ。',t,'lamp',.35);cue('light',t-1.75);fx('star',TL['cues']['light'],1.2)
    t=sp('sui','また、明日ね！',t+.35,'bye',.35);cue('wave',t);t=allsay('ばいばい！',t,'bai',.15);t=bibi(t,n=2,gap=.1);t=bibi(t,'nya',gap=.1)
    b=.36;band(t,b,['F','G','C','C'],v=.9)
    for j,(n,d) in enumerate((('A4',1),('A4',1),('G4',1),('F4',1),('G4',1),('B4',1),('D5',2),('C5',4))):put(B,inst('glo',midi(n)+12,1.2),t+[0,1,2,3,4,5,6,8][j]*b,.12,.2)
    bed(s,t-.3,['F','C','G','C'],.55);slack.append(60-t);print('あまり',[round(x,2) for x in slack]);return 60.
# ---- 第2〜6話（台本を上から順に並べる。 x=場面の切り替え, bed=後ろの曲, gap=間, fx=効果音）
TITLES.update({5:'おつきさま たべたの だあれ？',6:'きえた にじの いろ',7:'かべの おおきな かげ',8:'しずくちゃんの だいぼうけん',9:'びびの おうちを つくろう'})
VO['shz']=dict(who='shz');VO['cat']=dict(who='cat');TITLES[10]='ぽんぽん おとあそび'
def sfx2(k):
    n=lambda d:int(SR*d);T=lambda d:np.arange(n(d))/SR
    if k=='rocket':x=rng.normal(size=n(3.2));x=sosfilt(butter(2,[60,900],'band',fs=SR,output='sos'),x);t=T(3.2);return x*np.minimum(1,t/.5)*np.minimum(1,(3.2-t)/1.6)*.8
    if k=='wind':x=rng.normal(size=n(2.6));t=T(2.6);a=sosfilt(butter(2,[300,900],'band',fs=SR,output='sos'),x);b=sosfilt(butter(2,[900,2000],'band',fs=SR,output='sos'),x);m=.5+.5*np.sin(2*np.pi*.7*t-1);return (a*(1-m)+b*m)*np.sin(np.pi*t/2.6)**1.2*.6
    if k=='boing':t=T(.5);return np.sin(2*np.pi*(180*t+60*np.sin(2*np.pi*7*t)/7+160*t*t))*np.exp(-t*7)*.5
    if k=='crash':
        x=np.zeros(n(1.1))
        for i in range(6):
            y=noise(.18,300,2600,.04)*.5;a=int(i*.1*SR*rng.uniform(.7,1.2));x[a:a+len(y)]+=y[:len(x)-a]
        return x
    if k=='ton':
        x=np.zeros(n(.7))
        for i in(0,.2):
            y=inst('mar',55,.2)[:n(.4)]*.6;y[:n(.1)]+=noise(.1,700,3000,.012)[:n(.1)]*.5;x[int(i*SR):int(i*SR)+len(y)]+=y[:len(x)-int(i*SR)]
        return x
    if k=='drip':t=T(.25);return np.sin(2*np.pi*(700*t+2200*t*t))*np.exp(-t*20)*.6
    if k=='rain':x=rng.normal(size=n(6));t=T(6);return sosfilt(butter(2,[1800,8000],'band',fs=SR,output='sos'),x)*np.minimum(1,t)*np.minimum(1,(6-t)/2)*.10
    if k=='bell':
        x=np.zeros(n(1.1))
        for i in range(7):
            y=inst('glo',103+(i%2),.12,.25);a=int((i*.085+rng.uniform(0,.015))*SR);y=y[:len(x)-a];x[a:a+len(y)]+=y*(1-i*.09)
        return x
    if k=='kari':
        x=np.zeros(n(.5))
        for i in range(9):
            y=noise(.05,1500,8000,.007);a=int((i*.022+(.12 if i>4 else 0))*SR);x[a:a+len(y)]+=y*rng.uniform(.5,1)
        return x*.9
    if k=='clap':return noise(.16,900,3800,.022)*.8
    if k=='down':t=T(.6);return np.sin(2*np.pi*(520*t-260*t*t))*np.exp(-t*3)*.3
    return sfx(k)
def play(E):
    W=TL['who']={k:[] for k in VO};st=dict(t=0.,n=0,bed=None)
    def close(t):
        if st['bed']:
            a,pr,b,sty,v=st['bed'];bpb=3 if sty in('lull','grace') else 4;n=int((t-a)/(b*bpb)+.35);n and band(a,b,[pr[i%len(pr)] for i in range(n)],sty,bpb,v)
        st['bed']=None
    def sing_(rows,b,who):
        for k,ns in rows:
            m=len(TL['mouth']);st['t']=line('',[(k,q(ns))],st['t'],b,harm=True,who=who)
            for w in who:W[w]+=TL['mouth'][m:]
    def sp(w,text,t,gap):
        n=len(TL['mouth']);e=say('',text,t,None,gap,**VO[w]);W[w]+=TL['mouth'][n:];return e
    def clap(t):put(X,sfx2('clap'),t,.7,.2);TL.setdefault('claps',[]).append(round(t,3))
    def tap(i,n,t,g=1.):
        m=midi(n);x=inst('mar',m,.5)*1.3 if i in('L','H') else inst('glo',m,.9)+.35*inst('mbx',m,.9)
        x=x/np.abs(x).max();put(X,x,t,(.62 if m<76 else .5)*g);TL.setdefault('taps',[]).append([round(t,3),str(i),m])
    for e in E:
        k=e[0];t=st['t']
        if k=='tap':tap(e[1],e[2],t);st['t']+=e[3] if len(e)>3 else .7;continue
        if k=='claps':
            for j in range(e[1]):clap(t+j*e[2])
            cue(e[3],t);st['t']+=e[1]*e[2];continue
        if k=='play':                      # コップの演奏。2回目は声もいっしょに
            _,name,b,mel,sg_=e;close(t);cue(name,t);TL.setdefault('songbeat',{})[name]=b;N=[(a.split(':')[0],float((a+':1').split(':')[1])) for a in mel.split()];tt=t
            for a,d in N:tap(PENTA.index(a),a,tt,.9);tt+=d*b
            nb=round((tt-t)/b/4);band(t,b,['C','F','G','G','C','F','G','C'][:nb],'soft' if not sg_ else 'pop',4,.9)
            for j in range(nb*4):
                if j%2:clap(t+j*b)
                if j%4==0:put(X,sfx2('bell'),t+j*b,.35,-.4)
                if j%4==2:put(X,sfx2('kari'),t+j*b,.35,.5)
            if sg_:sing_([('ラ'*len(N),' '.join(f'{a[0]}{int(a[1])-1}:{d:g}' for a,d in N))],b,('sui','mir'))
            st['t']=tt;cue(name+'_e',tt);continue
        if k=='x':
            cue(f"x{st['n']}",t);st['n']+=1;st['t']+=e[1] if len(e)>1 else .35
        elif k=='bed':close(t);st['bed']=(t,*e[1:],1.)if len(e)==4 else (t,*e[1:])
        elif k=='gap':st['t']+=e[1]
        elif k=='cue':cue(e[1],t+(e[2] if len(e)>2 else 0))
        elif k=='fx':put(X,sfx2(e[1]),t+(e[3] if len(e)>3 else 0),e[2] if len(e)>2 else 1.)
        elif k in('wan','kuu','nya'):
            if len(e)>2:cue(e[2],t)
            st['t']=bibi(t,k,n=e[1] if len(e)>1 else 1,gap=.15)
        elif k=='all':
            if len(e)>2 and e[2]:cue(e[2],t)
            st['t']=max(sp(w,e[1],t+d,e[3] if len(e)>3 else .3) for w,d in((('sui',0),('mir',.03),('ast',.05))[:2 if EP==10 else 3]))
        elif k=='jingle':
            close(t);cue('j',t);b=.29;t+=.15;st['t']=t;band(t,b,['C','C','F','C'],'pop')
            sing_([('スイトビビノ','E4 G4 G4:2 E4 G4 G4:2'),('アカリヤサン','A4 B4 C5 A4 G4:2 C5:2')],b,('sui',));fx('star',st['t']-.6);st['t']+=.25
        elif k=='song':
            _,name,b,sty,ch,rows=e[:6];close(t);cue(name,t);TL.setdefault('songbeat',{})[name]=b;band(t,b,ch,sty,3 if sty in('lull','grace') else 4);[clap(t+j*b) for j in range(len(ch)*4) if EP==10 and j%2];sing_(rows,b,('sui','mir','ast')[:2 if EP==10 else 3]);cue(name+'_e',st['t'])
        elif k=='bye':
            t=sp('sui','また、遊ぼうや！',t,.3);cue('bai',t);st['t']=t;t=sp('sui','ばいばい！',t,.1);t=bibi(t,n=2,gap=.1);b=.32;close(t);band(t,b,['F','G','C'],v=.9)
            for j,n in ((0,'A4'),(1,'A4'),(2,'B4'),(3,'D5'),(4,'B4'),(6,'D5'),(8,'C5')):put(B,inst('glo',midi(n)+12,1.2),t+j*b,.12,.2)
            st['t']=t+12*b+.4
        else:
            if len(e)>2 and e[2]:cue(e[2],t)
            st['t']=sp(k,e[1],t,e[3] if len(e)>3 else .3)
    close(st['t']);return st['t']
SOFT_=['C','Am','F','G']
def ep5():return play([('bed',['Am','Dm','Am','Em'],.42,'sneak'),('x',.6),('sui','あれ？お月さまが、欠けとる！','what'),('mir','ほんまじゃ！誰かが、食べたんかねえ？','eat'),('kuu',),('jingle',),
 ('bed',['Am','Am','Dm','Em'],.40,'sneak'),('x',),('sui','見て。黄色い、かけらが落ちとる。','look',.1),('cue','c1'),('fx','pop'),('gap',.55),('cue','c2'),('fx','pop'),('gap',.55),('cue','c3'),('fx','pop'),('gap',.6),('mir','そーっと、追いかけてみよう。','go',.7),
 ('x',.2),('nya',1,'cat'),('sui','ああっ！猫さん！お月さま、食べたん？','ask'),('nya',2),('bed',SOFT_,.5,'soft'),('fx','ok'),('kim','ふふふ。それわね、丸いクッキーじゃよ。','cook'),('sui','なあんだ！じゃあ、お月さまは、なんで欠けとるん？','why'),
 ('x',.2),('ast','宇宙から、見てみよう！','space'),('all','さん！','r3',.25),('all','に！','r2',.25),('all','いち！','r1',.25),('cue','fire'),('fx','rocket',1.),('all','発射！',None,1.5),
 ('bed',['F','C','G','Am'],.5,'lull'),('x',.7),('ast','お月さまわね、いつも、まん丸なんよ。','round'),('ast','お日さまに照らされて、明るいところの、見える形が、変わるんじゃ。','sun',.5),
 ('ast','細い、三日月。','p1',.5),('ast','半分の、はんげつ。','p2',.5),('ast','まん丸、満月！','p3',.3),('fx','star'),('sui','わあ、すごい！','wow'),
 ('song','sg',.32,'pop',['C','C','F','C','F','C','G','C'],[('マルイマルイ','C4 C4 E4:2 E4 E4 G4:2'),('オツキサマ','A4 A4 G4 F4 E4:4'),('ヒカルカタチガ','F4 F4 F4 E4 E4 E4 D4:2'),('カワルダケ','E4 D4 B3 D4 C4:4')]),
 ('bed',SOFT_,.52,'soft'),('x',.6),('sui','お月さま、食べられとらんかったね。','home'),('kim','見えんところも、ちゃんと、そこにおるんよ。','there',.5),('sui','みんなも今夜、お月さまを、探してみてね！','find'),('nya',),('bye',)])
def ep6():return play([('bed',SOFT_,.5,'soft'),('x',.6),('sui','わあ、虹じゃ！','niji'),('sui','あれ？色が、足りんよ！','less'),('mir','オレンジと、緑と、紫が、おらん！','three'),('jingle',),
 ('bed',['F','C','G','C'],.48,'soft'),('x',),('kim','色わね、混ぜると、新しい色が、生まれるんよ。','mix'),('sui','ほんま？やってみよう！','try'),
 ('bed',['Am','F','C','G'],.42,'sneak'),('x',.3),('mir','赤と、黄色を、混ぜたら？','q1',.2),('cue','m1'),('fx','bub'),('gap',1.7),('cue','a1'),('fx','ok'),('all','オレンジ！',None,.5),
 ('x',.3),('mir','青と、黄色を、混ぜたら？','q2',.2),('cue','m2'),('fx','bub'),('gap',1.7),('cue','a2'),('fx','ok'),('all','緑！',None,.5),
 ('x',.3),('mir','赤と、青を、混ぜたら？','q3',.2),('cue','m3'),('wan',2),('fx','boing'),('cue','jump'),('gap',.8),('fx','crash',.6),('cue','splash'),('sui','ありゃ！ビビが、飛び込んだ！','oops',.3),('cue','a3'),('fx','ok'),('all','紫！',None,.4),
 ('song','sg',.30,'pop',['C','C','F','G','C','F','G','C'],[('マゼテマゼテ','G4 E4 G4:2 G4 E4 G4:2'),('ナニイロ','A4:2 G4:2 F4:2 D4:2'),('アタラシイ','E4 E4 F4 G4 A4:4'),('イロガデタ','B4 B4 A4 B4 C5:4')]),
 ('bed',['C','G','Am','F'],.5,'lull'),('x',.6),('sui','虹に、色を、返してあげよう！','back',.3),('cue','b1'),('fx','pop'),('gap',.5),('cue','b2'),('fx','pop'),('gap',.5),('cue','b3'),('fx','pop'),('gap',.6),('fx','star',1.2),('all','わあ、きれい！','done'),
 ('kim','違う色が出会うと、新しい色が生まれる。お友達も、同じじゃね。','moral',.5),('sui','みんなは、何と何を、混ぜてみたい？','you',.7),('bye',)])
def ep7():return play([('bed',['Am','Dm','Am','Em'],.44,'sneak'),('x',.6),('sui','わっ！壁に、大きな何かが、おる！','big'),('mir','お耳がふたつ。しっぽも、あるよ。','ear',.4),('jingle',),
 ('bed',['Am','Am','Dm','Em'],.42,'sneak'),('x',),('sui','誰じゃろう？そーっと、近づいてみよう。','near',.8),('wan',1,'w1'),('sui','今の声は？','voice',.4),('cue','rev'),('fx','star'),('all','ビビじゃ！','bibi'),('wan',2),
 ('bed',SOFT_,.5,'soft'),('x',),('kim','光の前に立つと、後ろに、影ができるんよ。','lamp',.4),('kim','光に、近づくと？','close',.9),('fx','boing'),('all','大きい！','bigA',.5),('kim','光から、離れると？','far',.9),('fx','down'),('all','小さい！','smallA',.4),
 ('bed',['Dm','G','C','Am'],.42,'sneak'),('x',.3),('sui','影の、クイズじゃ！これは、誰の影？','qz',1.5),('cue','z1'),('fx','ok'),('all','猫さん！',None,.1),('nya',),
 ('x',.3),('sui','じゃあ、これは？','qz2',1.7),('cue','z2'),('fx','ok'),('all','宇宙飛行士さん！',None,.3),('ast','正解じゃ！','ok2'),
 ('song','sg',.33,'pop',['Am','Am','Am','Em','Dm','G','Em','Am'],[('カゲカゲダアレ','E4 E4 A4 A4 G4 E4 E4:2'),('オオキクナッタリ','A4 B4 C5 B4 A4 G4 E4 E4'),('チイサクナッタリ','D4 D4 F4 F4 A4 A4 G4 G4'),('イツモイッショ','E4 G4 B4 B4 A4:2 A4:2')]),
 ('bed',['C','G','Am','F'],.52,'lull'),('x',.6),('sui','影さんは、いつもそばにおる、お友達じゃね。','friend',.4),('kim','光があるから、影も、おるんよ。','light',.5),('sui','みんなの影も、探してみてね！','find'),('bye',)])
def ep8():return play([('bed',['Am','F','C','G'],.5,'lull'),('fx','rain',1.),('x',.7),('cue','drop'),('fx','drip'),('gap',.6),('shz','ええん。お空に、帰りたいよう。','cry'),('sui','あなたは、だあれ？','whoq'),('shz','しずく、だよ。','name',.4),('jingle',),
 ('bed',['F','C','G','C'],.46,'soft'),('x',),('mir','ジャンプしたら、届くかも！','jump',.2),('cue','j1'),('fx','boing'),('gap',1.),('fx','drip'),('cue','j2'),('gap',.2),('fx','boing',1.2),('gap',1.1),('fx','drip'),('shz','届かないよう。','no'),('kuu',),
 ('bed',['C','Am','F','G'],.52,'lull'),('x',),('kim','お日さまに、温めてもらおうや。','warm',.6),('shz','ぽかぽか。わあ、体が、軽くなった！','light',.2),('cue','up'),('fx','star'),('sui','しずくちゃん！元気でね！','bye1',.8),
 ('bed',['F','G','Em','Am'],.5,'lull'),('x',.9),('shz','ふわふわ。あ！お友達が、いっぱい！','friends',.3),('cue','join'),('fx','bub'),('ast','小さな粒が集まって、雲に、なったんじゃ。','cloud',.4),('cue','heavy'),('ast','もっと集まって、重くなったら？','heavyq',.8),('fx','rain',1.),('all','雨になる！','rain',.4),
 ('song','sg',.29,'lull',['C','C','Am','C','F','F','C','C','F','G','Am','F','C','G','C','C'],[('ミズハグルグル','G4:2 E4 G4:2 E4 G4 A4 G4:4'),('タビヲスル','F4:2 F4 A4:2 G4 E4:6'),('ソラカラウミエ','C5:2 B4 A4:2 G4 A4 G4 F4:4'),('マタソラエ','E4:2 D4 D4:2 E4 C4:6')]),
 ('bed',SOFT_,.5,'soft'),('x',.7),('cue','fall'),('gap',.7),('fx','drip'),('cue','land'),('fx','star',1.,.3),('gap',.8),('shz','ただいま！','tadaima'),('sui','しずくちゃん！おかえり！','okaeri',.4),('kim','水わね、ぐるぐる、旅をしとるんよ。','trip',.4),('sui','みんなの飲むお水も、旅をしてきたんじゃね。','drink',.4),('bye',)])
def ep9():return play([('bed',['Am','F','C','G'],.46,'soft'),('x',.6),('fx','wind',1.2),('cue','w0'),('gap',1.3),('sui','ああっ！ビビのおうちが、飛んでいった！','fly'),('kuu',1,'sad'),('jingle',),
 ('bed',['F','C','G','C'],.44,'soft'),('x',),('mir','新しいおうちを、作ろうや！','make',.4),('fx','ton'),('mir','四角は、壁。','s1',.4),('fx','ton'),('mir','三角は、屋根。','s2',.4),('fx','ton'),('mir','丸は、窓。','s3',.4),('fx','star'),('sui','できた！','ok1'),
 ('bed',['Am','Dm','Am','Em'],.40,'sneak'),('x',.3),('fx','wind',1.2),('cue','w1'),('sui','風が来たよ！','wind',.2),('cue','shake'),('sui','ぐらぐら、ぐらぐら。','gura',.2),('cue','fall'),('fx','crash'),('gap',.8),('kuu',),
 ('bed',SOFT_,.5,'soft'),('x',),('kim','四角は、横から押すと、つぶれるんよ。','sq',.5),('kim','三角は、押しても、つぶれん。','tri',.5),('sui','ひらめいた！四角の中に、三角を、作ろう！','idea',.4),('cue','brace'),('fx','ton'),('gap',.5),('fx','ok'),('gap',.4),
 ('song','sg',.31,'pop',['C','C','F','C','F','C','G','C'],[('サンカクシカク','C4 C4 E4 E4 G4 G4 G4:2'),('マルモイレテ','A4 A4 G4 G4 E4:2 E4:2'),('トントンタテヨー','F4 F4 A4 A4 G4 G4 E4 E4'),('ツヨイオーチ','G4 A4 B4 B4 C5:2 C5:2')]),
 ('bed',['Am','F','G','C'],.42,'sneak'),('x',.3),('fx','wind',1.4),('cue','w2'),('mir','また、風じゃ！','wind2',.9),('cue','stand'),('fx','star'),('all','倒れん！','strong',.3),('wan',2),
 ('bed',['C','G','Am','F'],.52,'lull'),('x',.7),('kim','失敗しても、考えて、もう一回。それが、大工さんじゃ。','moral',.5),('sui','ビビ、おうちに、あかりがついたよ！','lamp',.3),('cue','on',-.9),('wan',),('bye',)])
PENTA=['C5','D5','E5','G5','A5']           # 五つのコップ（水が多い→少ない）
HI,LO='C6','G4'
MEL='E5 G5 A5 G5 E5 D5 C5:2 D5 E5 G5 E5 D5:4 E5 G5 A5 G5 E5 D5 C5:2 D5 E5 D5 E5 C5:4'
OTO=[('ピンピンタカイネ','C5 C5 C5 C5 A4 B4 C5 C5'),('ポンポンヒクイネ','E4 E4 E4 E4 D4 D4 C4 C4'),('ミズガスクナイ','E4 E4 G4 G4 A4 A4 G4:2'),('ピンピンピン','C5 C5 C5 C5 C5 C5:3'),
 ('ミズガオオイト','E4 E4 D4 D4 C4 C4 D4:2'),('ポンポンポン','C4 C4 C4 C4 C4 C4:3'),('スイトビビノ','G4 G4 A4 G4 E4 G4:3'),('オトアソビ','A4 B4 C5 B4 C5:4')]
OCH=['C','F','C','G','C','F','C','C','C','G','C','C','C','C','G','C']
def ep10():
    a,b=('tap','a',HI),('tap','b',LO)
    return play([('bed',['C','Am','F','G'],.40,'sneak'),('x',.35),('cue','run'),('fx','bell',.8),('gap',.55),('fx','bell',.8),('gap',.3),('sui','ビビ、待って！','wait',.35),('tap','L','C4',.8),('tap','H','C6',.9),('sui','あれ？音が、へんじゃ！','hen',.35),('tap','L','C4',.65),('tap','L','C4',.75),('tap','H','C6',.5),('tap','H','C6',.8),
 ('sui','同じちょうちんなのに、音がちがう。','same',.35),('sui','なんでじゃろ？','why',.6),('cat','クッキーの音は、かりっ、じゃ！','cook',.15),('fx','kari',1.3),('cue','bite'),('gap',.55),('all','あはは！','laugh',.35),('jingle',),
 ('bed',SOFT_,.50,'soft'),('x',.5),('mir','コップで、やってみよう！','try',.35),('cue','c1'),('fx','pop'),('gap',.45),('cue','c2'),('fx','pop'),('gap',.6),('mir','こっちは、水が少ない。','few',.1),('cue','p1'),('fx','bub',.9),('gap',1.3),('mir','こっちは、水が多い。','many',.1),('cue','p2'),('fx','bub',.9),('gap',2.0),
 ('sui','たたいてみるね。','hit',.4),a+(.75,),a+(1.0,),b+(.75,),b+(1.1,),('sui','水が少ないと、高い音！','high',.3),a+(1.0,),('sui','水が多いと、低い音じゃ！','low',.3),b+(1.1,),
 ('cue','drink'),('fx','bub',.8),('gap',1.5),('fx','bub',.6),('gap',.8),('sui','ありゃ！ビビが、飲んどる！','oops',.35),('tap','b','E5',.8),('tap','b','E5',1.0),('sui','ビビが飲んだら、音が変わった！','chg',.4),('wan',2),('gap',.3),
 ('x',.4),('sui','みんなは、どっちが、高いと思う？','ask',.4),('tap','b',LO,1.1),('tap','a',HI,1.0),('cue','think'),('gap',3.0),('cue','ans'),('fx','ok'),('all','こっち！','kochi',.3),a+(.9,),('mir','水が、少ないほうじゃね。','sou',.5),
 ('x',.4),('sui','手をたたいて、一緒に歌おう！','uta',.3),('claps',4,.36,'cl1'),('song','sg',.36,'pop',OCH,OTO),('gap',.3),('sui','もう一回！','again',.25),('claps',4,.36,'cl2'),('song','sg2',.36,'pop',OCH,OTO),('gap',.5),
 ('bed',['Am','F','C','G'],.46,'sneak'),('x',.4),('kim','じゃあ、クイズじゃ。','quiz',.4),('kim','目をつぶって、聞いてみんさい。','close',1.0),
 a+(.85,),b+(.85,),a+(.6,),('cue','w1'),('gap',3.0),('sui','高い。','r1',.1),('sui','低い。',None,.1),('sui','高い！',None,.3),('cue','o1'),a+(.6,),b+(.6,),a+(.8,),('fx','ok'),('kim','正解じゃ。','ok1',.7),
 ('kim','もう一つ、いくよ。','q2',.9),b+(.85,),b+(.85,),a+(.6,),('cue','w2'),('gap',3.0),('all','低い。','r2',.1),('all','低い。',None,.1),('all','高い！',None,.3),('cue','o2'),b+(.6,),b+(.6,),a+(.8,),('fx','ok'),('kim','ようできたね。','ok2',.7),
 ('kim','最後は、これじゃ。','q3',.9),('fx','kari',1.4),('gap',.8),('fx','kari',1.4),('gap',.5),('cue','w3'),('gap',2.6),('sui','今のは、なあに？','what',.5),('cue','o3'),('fx','star'),('cat','これは、クッキーの音じゃ！','cq',.2),('fx','kari',1.3),('gap',.5),('all','あはは！','laugh2',.6),
 ('bed',['C','G','Am','F'],.54,'lull'),('x',.5),('sui','さくらばあちゃん、なんで、音がちがうん？','naze',.5),('kim','音はね、ふるえて、生まれるんよ。','furu',.4),('tap','b',LO,1.2),('kim','水が多いと、ゆっくりふるえて、低い音。','slow',.5),b+(1.0,),b+(1.6,),
 ('kim','水が少ないと、はやくふるえて、高い音じゃ。','fast',.5),a+(1.0,),a+(1.6,),('sui','触ってみるね。','touch',.4),b+(.9,),('sui','ほんまじゃ！ふるえとる！','honma',.5),('fx','bell',1.),('cue','suzu'),('gap',1.0),('sui','ビビの鈴も、ふるえとる！','suzu2',.3),('wan',1),
 ('kim','喉に手を当てて、あー、って言うてみんさい。','nodo',.5),('all','あーーーー。','aa',1.2),('kim','ほら、みんなの喉も、ふるえとるよ。','nodo2',.6),
 ('bed',SOFT_,.48,'soft'),('x',.5),('mir','今度は、コップを五つ、並べたよ！','five',.3)]+[('tap',i,n,.5) for i,n in enumerate(PENTA)]+[('gap',.5),('sui','ビビは、鈴。うずちゃんは、クッキーの箱。','part',.35),('sui','みんなで、演奏しよう！','ens',.4),('claps',4,.38,'cl3'),
 ('play','en',.38,MEL,0),('gap',.2),('sui','歌も、いっしょに！','la',.25),('claps',4,.38,'cl4'),('play','en2',.38,MEL,1),('fx','star',1.2),('gap',.5),('sui','みんなの音がそろうと、歌になるね。','sorou',.6),
 ('bed',['C','G','Am','F'],.56,'lull'),('x',1.2),('cue','light'),('fx','star',1.),('gap',1.8),('kim','違う音が集まると、歌になる。','moral',.5),('kim','お友達も、同じじゃね。','moral2',1.1),('sui','今日も、ありがとう。','thanks',.6),('cue','bai'),('sui','ばいばい。','bai2',.4),('wan',1),('gap',7.)])
