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
VO=dict(sui=dict(alpha=.52,ht=2.5,speed=1.0),kim=dict(alpha=.565,ht=-1.,speed=1.0),mir=dict(alpha=.50,ht=1.,speed=1.06),ast=dict(alpha=.58,ht=.5,speed=1.03))
def ep4():
    W=TL['who']={k:[] for k in VO}
    def sp(w,text,t,cue=None,gap=.25,**k):
        n=len(TL['mouth']);e=say('',text,t,cue,gap,**{**VO[w],**k});W[w]+=TL['mouth'][n:];return e
    def allsay(text,t,cue,gap=.2):
        e=[sp(w,text,t+d,cue if w=='sui' else None,gap) for w,d in(('sui',0),('mir',.03),('ast',.05))];return max(e)
    def sg(k,n,t,b,cue=None,who=('sui',)):
        m=len(TL['mouth']);e=line('',[(a,q(c)) for a,c in zip(k,n)],t,b,cue=cue,harm=True)
        for w in who:W[w]+=TL['mouth'][m:]
        return e
    slack=[]
    # 1. 朝のあいさつと手洗い
    sec('s1',0);fx('star',.25);cue('shop',2.0)
    t=sp('kim','おはよう。今日は、お手伝いの日じゃよ。',2.3,'hello',.15);t=sp('sui','なにを、したらええ？',t,'what',.15)
    t=sp('kim','まずは、手を洗おうや。',t,'wash',.12);b=.34;cue('song1',t);band(t,b,['C','F','G','C']);fx('water',t+.1,.7);fx('bub',t+1.4)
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
