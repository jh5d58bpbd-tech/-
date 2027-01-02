// v28：お試し→自分のデータ（名前だけ）・3つの待ちと期限の4段階・バックアップの1つの流れ・今日の記録・v27 のデータ・公開用フォルダの中身
// 使い方：node t39.js 作業フォルダ [URL]   作業フォルダ/index.v27.html に v27 を置くと、v27 のデータの確認もする（git show aec7094:apps/shokunin/pwa/index.html）
const {chromium,devices}=require('playwright');const fs=require('fs'),path=require('path'),os=require('os');
const SP=process.argv[2]||os.tmpdir(),ROOT='/home/user/-/apps/shokunin/pwa',U=process.argv[3]||'',O='https://dezura-sample.netlify.app';
const HTML=U.startsWith('file://')?decodeURIComponent(U.slice(7)):ROOT+'/index.html',PROTO=HTML!==ROOT+'/index.html';
let ok=0,ng=0;const errs=[],LOG=[];
const chk=(n,c,x)=>{if(c)ok++;else ng++;LOG.push((c?'OK  ':'NG  ')+n+(c||x===undefined?'':' '+JSON.stringify(x).slice(0,500)));};
const yen=n=>n.toLocaleString('ja-JP')+'円',AT='2026-12-24T20:05:00',TD='2026-12-24';
const ad=(d,n)=>{const t=new Date(d+'T00:00:00Z');t.setUTCDate(t.getUTCDate()+n);return t.toISOString().slice(0,10);};
(async()=>{const b=await chromium.launch();
async function open(o={}){const c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1,acceptDownloads:true,serviceWorkers:'block',...(o.ctx||{})});
  await c.addInitScript(m=>{window.__shared=[];if(m==='none'){navigator.canShare=undefined;}else{navigator.canShare=d=>!!(d&&d.files);navigator.share=async d=>{const f=d.files[0];window.__shared.push({name:f.name,text:await f.text()});};}
    Object.defineProperty(navigator,'clipboard',{value:{writeText:t=>{window.__clip=t;return Promise.resolve();}},configurable:true});},o.share||'ok');
  await c.route(O+'/**',rt=>{let u=new URL(rt.request().url()).pathname;if(u==='/')u='/index.html';let f=u==='/index.html'?HTML:u==='/old.html'?SP+'/index.v27.html':path.join(ROOT,u);if(!fs.existsSync(f))return rt.fulfill({status:404,body:''});
    rt.fulfill({status:200,body:fs.readFileSync(f),headers:{'content-type':{'.html':'text/html; charset=utf-8','.js':'text/javascript','.png':'image/png'}[path.extname(f)]||'application/octet-stream'}});});
  const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.clock.setFixedTime(new Date(o.at||AT));await p.goto(O+'/');await p.waitForTimeout(250);
  if(o.state){await p.evaluate(s=>localStorage.setItem('dezura-proto-v1',s),JSON.stringify(o.state));await p.goto(O+'/');await p.waitForTimeout(350);}
  return [c,p];}
const S=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('dezura-proto-v1')));
const T=async(p,s)=>((await p.locator(s).first().textContent())||'').trim(),vis=(p,s)=>p.locator(s).first().isVisible();
const box=(p,s)=>p.locator(s).first().boundingBox(),over=p=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
const D=(id,date,siteId,ninku,unit,o)=>({id,date,siteId,ninku,unit,...o}),W=(id,date,siteId,workerId,amount,daily)=>({id,date,siteId,workerId,amount,daily});
const base=x=>({me:{name:'見本工業'},wiz:1,wclose:31,issueDays:5,clients:[{id:'c1',name:'見本建設',close:31,pay:'m1end',unit:20000}],sites:[{id:'s1',name:'A邸',clientId:'c1',unit:20000}],workers:[{id:'w1',name:'田中',daily:15000}],days:[],wdays:[],invoices:[],expenses:[],...x});
const inv=(id,due,total,o)=>({id,kind:'free',sent:1,clientId:'c1',due,date:'2026-11-01',sub:Math.round(total/1.1),tax:total-Math.round(total/1.1),total,items:[],...o});
const m3=(p,t)=>p.locator('#m3Btns button',{hasText:t}).first().click();
const secs=[
// ===== A お試し → 自分のデータ =====
async()=>{const [c,p]=await open();
  chk('A1 はじめて開くと、入れるのは屋号・名前だけ（入力の欄が1つ）',await vis(p,'#wizSheet')&&(await p.locator('#wizBox input:visible').count())===1&&(await T(p,'#wizN'))==='これだけ');
  const nd=await T(p,'.wz-need');chk('A2 「必須・記録の前に・任意」を分けて出す',nd.includes('必須')&&nd.includes('記録の前に')&&nd.includes('任意')&&nd.includes('なくても使えます'),nd);
  chk('A3 「あとから設定で変えられる」と書いてある',(await T(p,'#wz1')).includes('あとから「設定」でいつでも変えられます'));
  await p.click('#onbDemo');await p.waitForTimeout(500);
  const v=['rec','sum','inv','exp'],bad=[];
  for(const x of v){await p.click('nav [data-v="'+x+'"]');await p.waitForTimeout(120);await p.evaluate(()=>scrollTo(0,99999));await p.waitForTimeout(120);const r=await box(p,'#demoEnd'),hd=await box(p,'header');if(!r||r.y<hd.y+hd.height-1||r.y>200||r.height<48)bad.push([x,r]);}
  await p.click('#setBtn');await p.waitForTimeout(120);await p.evaluate(()=>scrollTo(0,99999));await p.waitForTimeout(120);const r=await box(p,'#demoEnd');if(r.y>200)bad.push(['set',r]);
  chk('A4 5つの画面のどこまでスクロールしても「自分のデータで始める」が上に出たまま（48px以上）',!bad.length,bad);
  chk('A5 帯に「お試しデータを表示中・すべて架空」',(await T(p,'#demoBar')).replace(/\s/g,'').includes('お試しデータを表示中すべて架空です'),await T(p,'#demoBar'));
  await p.click('nav [data-v="sum"]');await p.waitForTimeout(100);await p.click('#dWp');await p.waitForTimeout(250);const h=await box(p,'#wpTitle'),db=await box(p,'#demoBar');chk('A6 とび先の見出しが、帯の下に隠れない',h.y>=db.y+db.height-2,[h,db]);
  await p.click('#demoEnd');await p.waitForTimeout(150);chk('A7 消す前に確かめる・次は屋号・名前だけと書く',(await T(p,'#m3Msg')).includes('次に入れるのは、屋号・名前だけです'),await T(p,'#m3Msg'));
  await m3(p,'お試しデータを消して始める');await p.waitForTimeout(300);let s=await S(p);chk('A8 お試しの記録は残らず、名前だけの画面になる',!s.demo&&!s.days.length&&!s.clients.length&&await vis(p,'#wz1')&&!(await vis(p,'#wz2')));
  await p.fill('#wzName','見本工業');await p.click('#wzNext');await p.waitForTimeout(200);s=await S(p);
  chk('A9 名前を入れて1回押すだけで始まる（2操作）',s.me.name==='見本工業'&&!(await vis(p,'#wizSheet'))&&!(await vis(p,'#demoBar')));
  chk('A10 次にすること（v29：あと1画面）と、任意のものを分けて出す',(await T(p,'#onbT'))==='あと1画面で、今日の出面を記録できます'&&(await T(p,'.onb-op')).includes('任意')&&(await T(p,'.onb-op')).includes('あとから'),await T(p,'#onbT'));
  await p.click('#onbWiz');await p.fill('#wzCName','見本建設');await p.fill('#wzCUnit','20000');await p.fill('#wzSite','A邸');await p.click('[data-wc="31"]');await p.click('#wzNext');await p.waitForTimeout(200);s=await S(p);
  chk('A11 必須（元請・単価・締め日・現場）がそろったら保存し、そのまま今日の出面の確認へ（v29）',s.clients.length===1&&s.sites.length===1&&await vis(p,'#qkSheet'));
  await p.click('#qkNo');await p.waitForTimeout(150);chk('A12 「やめる」で記録の画面へ',await vis(p,'#todayBox')&&!(await vis(p,'#onb')));
  await p.click('#setBtn');await p.waitForTimeout(150);await p.fill('#meName','見本工業2');await p.click('#meSave');await p.waitForTimeout(150);chk('A13 名前は、あとから設定で変えられる',(await S(p)).me.name==='見本工業2');
  chk('A14 横にはみ出さない',await over(p)<=1);await c.close();},
// ===== B 今日の記録・1タップ =====
async()=>{let [c,p]=await open({state:base({days:[D('d1','2026-12-23','s1',1,20000)],wdays:[W('r1','2026-12-23','s1','w1',1,15000)]})});
  const t=await box(p,'#todayBox'),q=await box(p,'#qk1'),k=await box(p,'#qkBtn'),h=await box(p,'#homeBox'),nv=await box(p,'nav'),fz=await p.evaluate(()=>[parseFloat(getComputedStyle(document.getElementById('tdV')).fontSize),parseFloat(getComputedStyle(document.getElementById('tdDate')).fontSize)]);
  chk('B1 上から 今日の記録 → 昨日と同じ（1タップ）→ 直して記録 → 3つの待ち の順',t.y<q.y&&q.y<k.y&&k.y<h.y,[t.y,q.y,k.y,h.y]);
  chk('B2 「まだ」がいちばん上に大きく（26px以上）',(await T(p,'#tdV'))==='まだ'&&fz[0]>=26,fz);
  const rs=[];for(const id of ['#hmTodo','#hmUnpaid','#hmWp']){const r=await box(p,id);rs.push(r.y+34);}chk('B3 開いてすぐの画面に、3つの待ちの名前と金額が全部見える（下のナビに隠れない）',rs.every(y=>y<nv.y),[rs,nv.y]);
  chk('B4 開いたばかりのとき、下の「記録する」は出ていない（上のボタンで足りる）',!(await vis(p,'#recBtn')));
  await p.evaluate(()=>document.getElementById('recForm').scrollIntoView());await p.waitForTimeout(120);chk('B5 入力の欄まで動かすと「記録する」が出る',await vis(p,'#recBtn'));
  await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(100);await p.click('#qk1');await p.waitForTimeout(250);const s=await S(p);
  chk('B6 1タップで自分と外注さんを記録し「済み ✓」に',s.days.filter(d=>d.date===TD).length===1&&s.wdays.filter(d=>d.date===TD).length===1&&(await T(p,'#tdV')).includes('済み')&&!(await vis(p,'#qk1')));
  const bg=await p.evaluate(()=>getComputedStyle(document.querySelector('.today .td-d')).backgroundColor);chk('B7 「済み」は地の色も文字も変わる（黒地に白）',bg==='rgb(26, 26, 26)'||bg==='rgb(17, 17, 17)'||/^rgb\((\d|[1-3]\d), /.test(bg),bg);await c.close();},
// ===== C 3つの待ち：手計算と同じ金額・集計と同じ数字 =====
async()=>{const st=base({days:[D('d1','2026-11-10','s1',3,20000),D('d2','2026-11-11','s1',0.5,20001),D('d3','2026-12-01','s1',1,20000)],wdays:[W('r1','2026-10-05','s1','w1',1,15000),W('r2','2026-12-05','s1','w1',0.5,15001)],
    invoices:[inv('i1','2026-12-20',99000),inv('i2','2026-12-31',55555),inv('i3','2026-12-10',11000,{paid:'2026-12-10'}),inv('i4','2026-12-30',22000,{sent:0})]});
  const [c,p]=await open({state:st});const fl=Math.floor;
  const todo=fl((60000+fl(0.5*20001))*1.1)+22000,wait=99000+55555,out=(15000+fl(15000*0.1))+(fl(0.5*15001)+fl(fl(0.5*15001)*0.1));
  const g=[await T(p,'#hmTodoA'),await T(p,'#hmUnpaidA'),await T(p,'#hmWpA')];
  chk('C1 未請求・入金待ち・外注支払い待ち が手計算と1円単位で同じ（'+[todo,wait,out].map(yen).join('／')+'）',JSON.stringify(g)===JSON.stringify([todo,wait,out].map(yen)),g);
  chk('C2 件数（2件・2件・2件）',(await T(p,'#hmTodoN'))==='2件'&&(await T(p,'#hmUnpaidN'))==='2件'&&(await T(p,'#hmWpN'))==='2件',[await T(p,'#hmTodoN'),await T(p,'#hmUnpaidN'),await T(p,'#hmWpN')]);
  chk('C3 すぎた分だけの件数と金額も出す（うち1件 99,000円）',(await T(p,'#hmUnpaidS')).includes('⚠ 予定日を4日すぎ')&&(await T(p,'#hmUnpaidS')).includes('うち1件 99,000円'),await T(p,'#hmUnpaidS'));
  await p.click('nav [data-v="sum"]');await p.waitForTimeout(150);const d=[await T(p,'#dTodoAmt'),await T(p,'#dUnpaid'),await T(p,'#dWpA')];chk('C4 集計の画面の3つと同じ数字',JSON.stringify(d)===JSON.stringify(g),[d,g]);
  await p.click('nav [data-v="rec"]');await p.waitForTimeout(120);await p.click('#hmTodo');await p.waitForTimeout(150);chk('C5 未請求を押すと、その請求書へ',await vis(p,'#v-inv')&&(await p.inputValue('#invPeriod'))==='2026-11');
  await p.click('nav [data-v="rec"]');await p.waitForTimeout(100);await p.click('#hmWp');await p.waitForTimeout(200);chk('C6 外注支払い待ちを押すと、振込の一覧へ',await vis(p,'#v-sum')&&await p.evaluate(()=>document.getElementById('wpTitle').closest('details').open));
  await p.click('nav [data-v="rec"]');await p.waitForTimeout(100);await p.click('#hmUnpaid');await p.waitForTimeout(200);chk('C7 入金待ちを押すと、請求書の一覧へ',await vis(p,'#v-inv')&&await p.evaluate(()=>document.getElementById('fList').open));await c.close();
  const st2=base({workers:[],wdays:[],days:[D('d1','2026-12-23','s1',1,20000)]});const [c2,p2]=await open({state:st2});
  chk('C8 外注さんがいない人には、外注の行を出さない・未請求がなければ「なし」と、今の締めの分（v33）',!(await vis(p2,'#hmWp'))&&(await T(p2,'#hmTodoN'))==='なし'&&(await T(p2,'#hmTodoS')).includes('今の締めの分 22,000円（1日）')&&(await T(p2,'#hmTodoS')).includes('締め日 12/31'),await T(p2,'#hmTodoS'));await c2.close();},
// ===== D お知らせの4段階（3日前・前日・当日・超過）× 4つの期限 =====
async()=>{const K={
  '入金予定日':[n=>base({invoices:[inv('i1',ad(TD,n),99000)]}),/入金予定日/,{3:'もうすぐ入金予定日',1:'明日が入金予定日',0:'今日が入金予定日','-1':'入金予定日をすぎています'},'#hmUnpaidS',{3:'予定日まであと3日',1:'！明日が予定日',0:'！今日が予定日','-1':'⚠ 予定日を1日すぎ'}],
  '請求書を出す期限':[n=>base({issueDays:5,clients:[{id:'c1',name:'見本建設',close:20,pay:'m1end',unit:20000}],days:[D('d1','2026-12-18','s1',1,20000)]}),/請求書を出す期限/,{3:'もうすぐ請求書を出す期限',1:'明日が請求書を出す期限',0:'今日が請求書を出す期限','-1':'請求書を出す期限をすぎています'},'#hmTodoS',{3:'期限まであと3日',1:'！明日が期限',0:'！今日が期限','-1':'⚠ 期限を1日すぎ'},'2026-12-25'],
  '外注の支払日':[n=>base({wpay:'m1end',wdays:[W('r1','2026-11-10','s1','w1',1,15000)]}),/外注/,{3:'もうすぐ外注の支払日',1:'明日は外注の支払日',0:'今日は外注の支払日','-1':'外注さんへの支払いが遅れています'},'#hmWpS',{3:'支払日まであと3日',1:'！明日が支払日',0:'！今日が支払日','-1':'⚠ 支払日を1日すぎ'},'2026-12-31'],
  '締め日':[n=>base({clients:[{id:'c1',name:'見本建設',close:20,pay:'m1end',unit:20000}],days:[D('d1','2026-12-10','s1',1,20000)]}),/締め日/,{3:'もうすぐ締め日',1:'明日は締め日',0:'今日は締め日','-1':'締め日をすぎました'},'#hmTodoS',{3:'締め日まであと3日',1:'！明日が締め日',0:'！今日が締め日','-1':'期限'},'2026-12-20']};
  const res=await Promise.all(Object.entries(K).map(async([nm,[mk,re,want,sid,stg,due]])=>{const out={};for(const n of [3,1,0,-1]){const at=(due?ad(due,-n):TD)+'T08:00:00';const [c,p]=await open({state:mk(n),at});
      out[n]=await p.evaluate(([src,sid])=>{const e=[...document.querySelectorAll('#hmCd .cd')].find(x=>new RegExp(src).test(x.querySelector('.k').textContent));const s=document.querySelector(sid).textContent;if(!e)return {k:'',cls:'',r:'',s};const cs=getComputedStyle(e);return {k:e.querySelector('.k').textContent,r:e.querySelector('.r').textContent,cls:e.className,s,bw:cs.borderLeftWidth};},[re.source,sid]);await c.close();}return [nm,want,stg,out];}));
  res.forEach(([nm,want,stg,out],i)=>{chk('D'+(i+1)+' '+nm+'：3日前・前日・当日・超過で、文字がちがう',[3,1,0,-1].every(n=>out[n].k.includes(want[n]))&&new Set([3,1,0,-1].map(n=>out[n].k)).size===4,out);
    chk('D'+(i+1)+'b '+nm+'：3つの待ちの行にも同じ段階を文字で',[3,1,0,-1].every(n=>out[n].s.includes(stg[n])),out);
    if(nm!=='締め日')chk('D'+(i+1)+'c '+nm+'：右に あと3日／明日／今日／1日すぎ、形（左の線の太さ）もちがう',out[3].r==='あと3日'&&out[1].r==='明日'&&out[0].r==='今日'&&out[-1].r==='1日すぎ'&&out[-1].bw==='8px'&&out[1].bw==='5px'&&/late/.test(out[-1].cls)&&/hot/.test(out[0].cls)&&/soon/.test(out[3].cls),out);});
  const [c,p]=await open({state:base({wdays:[W('r1','2026-09-10','s1','w1',1,15000),W('r2','2026-10-10','s1','w1',1,10000),W('r3','2026-12-10','s1','w1',1,20000)]})});
  const l=await p.locator('#hmCd .cd').filter({hasText:'遅れています'}).innerText();chk('D5 遅れが2回分あるときは、合計（27,500円）と回数を出す',l.includes('2回分')&&l.includes('27,500円'),l);
  await p.click('#hmCd .cdmore');await p.waitForTimeout(80);chk('D6 先の予定は「これからの予定」で開く',(await p.locator('#hmCd .cd').count())>=3);
  await p.click('nav [data-v="sum"]');await p.waitForTimeout(100);await p.evaluate(()=>{document.querySelectorAll('details.fold').forEach(d=>d.open=true);});const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#icsBtn')]);const ics=fs.readFileSync(await dl.path(),'utf8');
  chk('D7 カレンダーのファイルに 前日・当日・3日前の知らせ、4つの予定、金額と元請名なし',['TRIGGER:-PT15H','TRIGGER:PT9H','TRIGGER:-P2DT15H','締め日','請求書を出す期限','外注さんへの支払日'].every(x=>ics.includes(x))&&!/見本建設|円/.test(ics));await c.close();},
// ===== E バックアップの1つの流れ =====
async()=>{const st=base({days:[D('d1','2026-12-23','s1',1,20000)],bkAt:'2026-11-20',bkTm:'9:05',bkVia:'send',bkN:1});let [c,p]=await open({state:st});await p.click('#setBtn');await p.waitForTimeout(120);
  let t=await T(p,'#bkLast');chk('E1 最後のバックアップの日時・次の目安・何日たったか',t.includes('34日間バックアップしていません')&&t.includes('11/20（金） 9:05')&&t.includes('次は 12/20'),t);
  await p.click('#expBtn');await p.waitForTimeout(300);chk('E2 1. ファイルができた → 2. 自分あてに送る。件数も出す',(await T(p,'#bkFlow')).includes('1. ファイルができました')&&(await T(p,'#bkFlow')).includes('2. 自分あてに送る')&&(await T(p,'#bkInfo2')).includes('出面 1件'));
  t=await T(p,'#bks2');chk('E3 送るボタンのすぐ上に「人には送らないで」・メールがおすすめ・LINE は Keepメモ',t.indexOf('人には送らないでください')<t.indexOf('自分のメール・LINE')&&t.includes('おすすめは、自分のメール')&&t.includes('しばらくすると開けなくなります')&&t.includes('Keepメモ')&&!/Keep(?!メモ)/.test(t));
  await p.click('#bkSend');await p.waitForTimeout(400);let s=await S(p);const sh=await p.evaluate(()=>window.__shared);
  chk('E4 共有の画面に、中身の入ったファイルを1つ渡す',sh.length===1&&sh[0].name==='dezura-backup-2026-12-24.json'&&JSON.parse(sh[0].text).days.length===1);
  chk('E5 3. 届いたか確かめる が出る・まだ「未確認」',await vis(p,'#bkChk')&&(await T(p,'#bkChk')).includes('3. 届いたか確かめる')&&s.bkAt===TD&&!s.bkOk&&(await T(p,'#bkLast')).includes('届いたかは未確認'));
  const o=await p.evaluate(()=>document.getElementById('bks2').compareDocumentPosition(document.getElementById('bkChk'))&4);chk('E6 並びは 1 → 2 → 3',!!o);
  await p.goto(O+'/');await p.waitForTimeout(350);await p.click('#setBtn');await p.waitForTimeout(120);chk('E7 メールを見に行って戻っても（開き直しても）「届いたか確かめる」が残る',await vis(p,'#bkChk'));
  await p.click('#bkOkN');await p.waitForTimeout(200);s=await S(p);chk('E8 「届いていない」なら、バックアップしたことにしない（前回の日付に戻る）',s.bkAt==='2026-11-20'&&s.bkTm==='9:05'&&!s.bkOk&&!s.bkPv&&await vis(p,'#bkSend')&&!(await vis(p,'#bkChk')),[s.bkAt,s.bkTm]);
  await p.click('#bkSend');await p.waitForTimeout(400);await p.click('#bkOkY');await p.waitForTimeout(200);s=await S(p);t=await T(p,'#bkLast');
  chk('E9 「届いていた」で終わり。日時と「届いたのを確認ずみ」・次は1か月後',s.bkOk===TD&&!s.bkPv&&t.includes('12/24（木） 20:05')&&t.includes('届いたのを確認ずみ')&&t.includes('次は 1/23')&&!(await vis(p,'#bkChk'))&&!(await vis(p,'#bkFlow')),t);
  const N=structuredClone(s);await c.close();
  [c,p]=await open({state:st,share:'none'});await p.click('#setBtn');await p.click('#expBtn');await p.waitForTimeout(250);const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#bkSend')]);await p.waitForTimeout(300);const href=await p.getAttribute('#bkMail','href');
  chk('E10 送り先を選べないスマホ：保存 → 自分あてのメールを開く（宛先は空・件名と「人には送らない」入り）',dl.suggestedFilename()==='dezura-backup-2026-12-24.json'&&await vis(p,'#bkMail')&&href.startsWith('mailto:?subject=')&&decodeURIComponent(href).includes('人には送らないでください'),href);
  chk('E11 保存だけのときも「自分あてに送って、届いたか」を確かめる',await vis(p,'#bkChk')&&(await T(p,'#bkChkN')).includes('自分あてに送って'));
  const fl=SP+'/t39_bk.json';await dl.saveAs(fl);await p.setInputFiles('#impFile',fl);await p.waitForTimeout(300);chk('E12 戻す前の確認（ファイルと今のデータの件数）が出る',(await T(p,'#m3Msg')).includes('戻す前に、中身を確かめてください')&&(await T(p,'#m3Msg')).includes('出面 1件'));
  await m3(p,'置き換える');await p.waitForTimeout(300);chk('E13 戻したあとも出面・金額が同じ',(await S(p)).days.length===1&&(await S(p)).days[0].unit===20000);
  await p.click('#setBtn');await p.waitForTimeout(100);await p.click('#moveHow summary');t=await T(p,'#moveHow');chk('E14 機種変更は「今のスマホで」「新しいスマホで」に分けて案内',t.includes('今のスマホで')&&t.includes('新しいスマホで')&&t.includes('同じURL')&&t.includes('古いスマホのデータは消さないで')&&!/Keep(?!メモ)/.test(t));await c.close();
  const st3={...N,bkAt:ad(TD,-31),bkOk:ad(TD,-31),days:[1,2,3,4].map(i=>D('d'+i,'2026-11-0'+i,'s1',1,20000)),bkN:4};[c,p]=await open({state:st3});chk('E15 30日たつと記録の画面で知らせる（記録が増えていなくても）',await vis(p,'#bkRem')&&(await T(p,'#bkRemN')).includes('31日間'),await T(p,'#bkRemN'));await c.close();
  const app=fs.readFileSync(HTML,'utf8');chk('E16 アプリのどこにも、終わったサービス「Keep」の案内が残っていない',!/Keep(?!メモ|-|A)/.test(app.replace(/data:image[^"]+/g,'')));},
// ===== F 文字の大きさ・コントラスト・はみ出し =====
async()=>{const st=base({days:[D('d1','2026-11-10','s1',30,20000),D('d2','2026-12-23','s1',1,20000)],wdays:[W('r1','2026-10-05','s1','w1',1,15000)],invoices:[inv('i1','2026-12-20',1254000),inv('i2','2026-12-25',12345678)]});
  const lum=c=>{const a=c.map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4;});return .2126*a[0]+.7152*a[1]+.0722*a[2];};
  for(const [fs1,w] of [['l',390],['l',320],['n',360]]){const [c,p]=await open({state:{...st,fs:fs1},ctx:{viewport:{width:w,height:700}}});const n=fs1==='l'?'大きめ':'標準';
    chk('F1 文字'+n+'・幅'+w+'：横にはみ出さない',await over(p)<=1,await over(p));
    const r=await p.evaluate(()=>{const P=s=>(s.match(/[\d.]+/g)||[]).map(Number);const out=[];document.querySelectorAll('#todayBox *,#qk1,#qk1 *,#homeBox *').forEach(e=>{if(!e.offsetParent||![...e.childNodes].some(x=>x.nodeType===3&&x.textContent.trim()))return;let b=e,bg=null;while(b){const q=P(getComputedStyle(b).backgroundColor);if(q.length===3||q[3]===1){bg=q;break;}b=b.parentElement;}const cs=getComputedStyle(e);out.push({t:e.textContent.trim().slice(0,14),fg:P(cs.color).slice(0,3),bg:(bg||[255,255,255]).slice(0,3),fs:parseFloat(cs.fontSize),clip:e.scrollWidth>e.clientWidth+1&&cs.overflow==='visible'&&cs.display!=='inline'});});return out;});
    const low=r.map(x=>{const a=lum(x.fg),b2=lum(x.bg);return {t:x.t,cr:(Math.max(a,b2)+.05)/(Math.min(a,b2)+.05)};}).filter(x=>x.cr<4.5);
    chk('F2 文字'+n+'・幅'+w+'：今日の記録と3つの待ちの文字は、背景との差が4.5以上',!low.length,low);chk('F3 文字'+n+'・幅'+w+'：文字は12px以上',r.every(x=>x.fs>=12),r.filter(x=>x.fs<12));
    const sm=await p.evaluate(()=>[...document.querySelectorAll('#todayBox,#qk1,#qkBtn,#homeBox button')].filter(e=>e.offsetParent&&e.getBoundingClientRect().height<48).map(e=>e.id||e.className));chk('F4 文字'+n+'・幅'+w+'：押すところは48px以上',!sm.length,sm);await c.close();}},
// ===== V v27 のデータ・公開用フォルダ・感想 =====
async()=>{if(fs.existsSync(SP+'/index.v27.html')&&!PROTO){const [c,p]=await open();await p.goto(O+'/old.html');await p.waitForTimeout(300);await p.evaluate(()=>localStorage.clear());await p.goto(O+'/old.html');await p.waitForTimeout(300);await p.click('#onbDemo');await p.waitForTimeout(500);await p.click('#setBtn');await p.click('#expBtn');await p.waitForTimeout(400);await p.click('#bkSend');await p.waitForTimeout(500);
    const a=await S(p);await p.goto(O+'/');await p.waitForTimeout(400);await p.click('#qkBtn');await p.waitForTimeout(150);await p.click('#qkNo');const z=await S(p);const ks=['me','clients','sites','workers','days','wdays','invoices','expenses','estimates','wpays'],df=ks.filter(k=>JSON.stringify(a[k])!==JSON.stringify(z[k]));
    chk('V1 v27 で入れたデータが、そのまま開ける（10種類とも同じ）',!df.length&&z.days.length>200,df);await p.click('nav [data-v="sum"]');await p.waitForTimeout(150);chk('V2 金額も同じ（手残り 3,385,700円）',(await T(p,'#dYear'))==='3,385,700円',await T(p,'#dYear'));
    const bk=await p.evaluate(()=>window.__shared.length);await c.close();
    const [c2,p2]=await open({state:base({days:[D('d1','2026-12-23','s1',1,20000)]})});await p2.click('#setBtn');const f=SP+'/t39_v27.json';fs.writeFileSync(f,JSON.stringify(a));await p2.setInputFiles('#impFile',f);await p2.waitForTimeout(300);await m3(p2,'置き換える');await p2.waitForTimeout(400);const y=await S(p2);chk('V3 v27 のバックアップを戻せる（件数も同じ）',y.days.length===a.days.length&&y.invoices.length===a.invoices.length&&y.wdays.length===a.wdays.length);await c2.close();}
  const [c,p]=await open({state:base({bkAt:TD,bkOk:'2026-12-01',bkPv:'x',days:[D('d1',TD,'s1',1,20000)]})});await p.click('#setBtn');const e=await p.evaluate(()=>1);chk('V4 おかしな確認日が入っていても、こわれずに開く',e===1&&!(await T(p,'#bkLast')).includes('確認ずみ'));
  await p.evaluate(()=>{document.getElementById('fbBox').open=true;});await p.fill('#fb1','テスト');await p.click('#fbCopy');await p.waitForTimeout(150);const cl=await p.evaluate(()=>window.__clip),ver=fs.readFileSync(ROOT+'/sw.js','utf8').match(/VERSION = "(v\d+)"/)[1];
  chk('V5 感想のコピーに、版（'+ver+'）と機種が入る',cl.includes('（'+ver+'・iPhone（iOS'),cl.slice(0,60));chk('V6 画面の版と sw.js の版が同じ',(await T(p,'#verTxt'))===ver);await c.close();
  const ls=(d,r='')=>fs.readdirSync(d,{withFileTypes:true}).flatMap(x=>x.isDirectory()?ls(d+'/'+x.name,r+x.name+'/'):[r+x.name]).sort(),fsL=ls(ROOT);chk('V7 公開用フォルダは index.html・sw.js・manifest.webmanifest・_headers・icons/・assets/ だけ',fsL.every(x=>/^(index\.html|sw\.js|manifest\.webmanifest|_headers|icons\/icon-\d+\.png|assets\/koitaro-\w+\.png)$/.test(x))&&fsL.includes('index.html')&&fsL.includes('_headers'),fsL);
  const sw=fs.readFileSync(ROOT+'/sw.js','utf8'),miss=(sw.match(/"\.\/[^"]*"/g)||[]).map(x=>x.slice(3,-1)).filter(x=>x&&!fs.existsSync(path.join(ROOT,x)));chk('V8 電波なし用に覚えるファイルが、全部フォルダにある',!miss.length,miss);}
];
await Promise.all(secs.map(async(f,i)=>{try{await f();}catch(e){ng++;LOG.push('NG  途中で止まった（'+i+'） '+String(e.stack||e).slice(0,500));}}));
chk('Z0 画面のエラーなし',!errs.length,errs);LOG.sort((a,b)=>a.slice(4).localeCompare(b.slice(4),'ja',{numeric:true}));console.log(LOG.join('\n'));console.log('OK '+ok+' / NG '+ng);await b.close();process.exit(ng?1:0);})();
