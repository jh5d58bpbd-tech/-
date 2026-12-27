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
    t=say('モク、てを あらおう！','モク、手を洗おう！',t,'hello',.3);t=moku(t,n=2,show='わん わん！',gap=.4)
    CHO=[L('あわあわ てあらい','アワアワ','G4 E4 G4 E4','テアライ','F4 A4 G4 G4'),
         L('きれいに なあれ','キレイニ','A4 A4 G4 F4','ナアレ','E4 E4 D4:2'),
         L('あわあわ てあらい','アワアワ','G4 E4 G4 E4','テアライ','F4 A4 G4 C5'),
         L('ぴかぴか なあれ','ピカピカ','B4 A4 G4 F4','ナアレ','E4 D4 C4:2')]
    cc=['C','F','F','G','C','F','G','C'];vc=['Am','F','G','C','Am','F','Dm','G']
    m1=('C4 E4 E4 D4','E4 G4 G4 E4'),('A4 A4 G4 F4','G4 E4 E4 C4'),('C4 E4 E4 D4','E4 G4 G4 A4'),('A4 G4 F4 E4','D4 E4 F4 G4')
    v1=[('おみずで ぬらそう','オミズデ','ヌラソー'),('せっけん つけて','セッケン','ツケテ'),('てのひら ごしごし','テノヒラ','ゴシゴシ'),('てのこう ごしごし','テノコー','ゴシゴシ')]
    v2=[('ゆびの あいだも','ユビノ','アイダモ'),('ゆびさき ごしごし','ユビサキ','ゴシゴシ'),('おやゆび くるくる','オヤユビ','クルクル'),('てくびも くるくる','テクビモ','クルクル')]
    v3=[('おみずで ながそう','オミズデ','ナガソー'),('あわあわ ばいばい','アワアワ','バイバイ'),('タオルで ふいて','タオルデ','フイテ'),('さっぱり したね','サッパリ','シタネ')]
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
    t=say('こうえんで いっぱい あそんだね','公園で、いっぱい遊んだね。',t,'park')
    t=say('あれ？ モクの おてて どろんこ！','あれ？モクのおてて、どろんこ！',t,'mud');t=moku(t,'kuu',show='くうん…')
    t=say('おみず つめたいの いやだった？','お水、冷たいの、嫌だった？',t,'cold');t=moku(t,'kuu',show='くうん…')
    t=say('そっか。おはなし してくれて ありがとう','そっか。お話してくれて、ありがとう。',t)
    t=say('あわさんと いっしょなら だいじょうぶ','泡さんと、一緒なら大丈夫。',t,'bub');fx('bub',TL['cues']['bub'])
    t=say('あわ あわ… ごし ごし…','あわあわ。ごしごし。',t,'rub');fx('bub',t-.8);t+=.6
    t=say('おみずで さーっ！','お水で、さーっ！',t,'rinse');fx('water',t-1.);t+=1.
    t=say('わあ！ ぴっかぴか！','わあ！ぴっかぴか！',t,'clean');fx('star',TL['cues']['clean']);t=moku(t,n=2,show='わん わん！')
    te=t;sec('end',t);t+=.3
    t=say('できたね！','できたね！',t,'done',.6);fx('ok',TL['cues']['done'])
    t=say('きょうの きもち。すっきり、うれしいね','今日の気持ち。すっきり、嬉しいね。',t,'feel',.7)
    t=say('また あそぼうね！','また、遊ぼうね！',t,'bye',.4);t=moku(t,n=2,show='わん わん！')
    bed(s0,t+3,['C','Am','F','G'],.6);return t+3
def ep2():
    t=opening();b=.5
    fx('star',t-.3);t=say('いろを おぼえよう','色を、覚えよう！',t,'title',.9)
    t=say('モク、いろを さがしに いこう！','モク、色を探しに行こう！',t,'hello',.3);t=moku(t,n=2,show='わん わん！',gap=.4)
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
    t=say('いろあて クイズ！','色当て、クイズ！',t,'quiz')
    for i,(c,qs,qt,a,at) in enumerate([('red','これは なにいろ？','これは、何色？','あか！','赤！'),('blue','これは なにいろ？','これは、何色？','あお！','青！'),('yellow','じゃあ これは？','じゃあ、これは？','きいろ！','黄色！'),('pink','さいごは これ！','最後は、これ！','ピンク！','ピンク！')]):
        t=say(qs,qt,t,'q_'+c,.3);fx('pop',TL['cues']['q_'+c]);t=moku(t,n=1,gap=.1);cue('w_'+c,t);t+=2.6
        t=say(a,at,t,'a_'+c,.9);fx('ok',TL['cues']['a_'+c])
    t=moku(t,'nya',show='にゃあ',gap=.7);cue('cat',t-1.3)
    t=say('ねこさんは いろんな いろだね！','猫さんは、いろんな色だね！',t,'catsay')
    t=say('ぜんぶ いっしょだと きれいだね','全部一緒だと、綺麗だね。',t,'all');fx('star',TL['cues']['all'])
    sec('end',t);t+=.3
    t=say('みつけたね！','見つけたね！',t,'done',.6);fx('ok',TL['cues']['done'])
    t=say('きょうの きもち。わくわく、たのしいね','今日の気持ち。わくわく、楽しいね。',t,'feel',.7)
    t=say('きみの すきな いろは なあに？','きみの好きな色は、なあに？',t,'like',1.2)
    t=say('また あそぼうね！','また、遊ぼうね！',t,'bye',.4);t=moku(t,n=2,show='わん わん！')
    bed(s0,t+3,['F','G','Em','Am'],.6);return t+3
def ep3():
    t=opening();b=.72;K=dict(speed=.8,ht=1.5)
    t=say('おやすみの おはなし','おやすみの、お話。',t,'title',1.,**K)
    t=say('モク、おつきさまが でたね','モク、お月様が出たね。',t,'hello',.4,**K);t=moku(t,'kuu',show='くう…',gap=.4)
    c1=['C','Am','F','G', 'C','Am','F','G', 'F','G','Em','Am', 'Dm','G','C','C']
    A=[('おつきさまが でたよ',[('オツキサマガデタヨ',q('E4 G4 C5 B4 A4 G4 A4:2 F4 G4:3'))]),
       ('まちは しずか',[('マチワシズカ',q('E4 G4 C5 B4:2 A4 F4:3')),('','R:3')]),
       ('モクも ユキも いっしょに',[('モクモユキモイッショニ',q('A4 A4 F4 G4 G4 D4 E4 E4 G4 E4:3'))]),
       ('おやすみ おやすみ',[('オヤスミ',q('F4 E4 D4 G4:3')),('オヤスミ',q('E4 D4 D4 C4:3'))])]
    C=[('おほしさまも きらきら',[('オホシサマモキラキラ',q('E4 G4 C5 B4 A4 G4 A4 A4 F4 G4:3'))]),
       ('きょうも ありがとう',[('キョーモアリガトー',q('E4 G4 C5 B4 A4 G4 F4 G4:3'))]),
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
    t=say('そっと ねむって いくよ','そっと、眠っていくよ。',t,None,1.,**K);t=moku(t,'kuu',show='くうん…',gap=.7)
    t=say('モク、ちょっと さみしい？','モク、ちょっと寂しい？',t,'lonely',.7,**K)
    t=say('だいじょうぶ。ここに いるよ','大丈夫。ここにいるよ。',t,'here',1.,**K)
    t=say('きょうの ありがとうを かぞえよう','今日のありがとうを、数えよう。',t,'count',1.,**K)
    for i,(s,x) in enumerate([('ひとつ。おひさま ありがとう','一つ。お日様、ありがとう。'),('ふたつ。ごはん ありがとう','二つ。ご飯、ありがとう。'),('みっつ。あそんで くれて ありがとう','三つ。遊んでくれて、ありがとう。')]):
        t=say(s,x,t,f'th{i}',1.3,**K);fx('star',TL['cues'][f'th{i}'],.5)
    t=say('ほら、おほしさまが みっつ','ほら、お星様が三つ。',t,'three',1.,**K)
    t=say('ふわふわ、ねむく なってきたね','ふわふわ、眠くなってきたね。',t,'sleepy',1.,**K);t=moku(t,'kuu',show='くう… くう…',gap=1.)
    te=t
    # 歌をもう一度、そっと
    n=int(np.ceil((t-s0)/(3*b)));bed(s0,s0+n*3*b,['C','Am','F','G'],b,'lull',3,.7);t=s0+n*3*b
    sec('end',t);cue('last',t);band(t,b,['Dm','G','C','C'],'lull',3)
    line(A[3][0],A[3][1],t,b);t+=12*b+.4
    t=say('きょうの きもち。ほっと、あったかいね','今日の気持ち。ほっと、あったかいね。',t,'feel',1.1,**K)
    t=say('きょうも ありがとう。おやすみ','今日も、ありがとう。おやすみ。',t,'bye',.5,**K)
    band(TL['cues']['feel'],b,['F','G','C','F','C','C'],'lull',3,.6);return t+4.5
