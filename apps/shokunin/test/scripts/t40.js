// v29：1画面で最初の1件・お試しの3手・3つの待ちの次の一手・2つの現場の日・元請の数字とくらべる・払う前の確認・未入力を出さない・CSVの登録番号・続けられそうか・v28 のデータ
// 使い方：node t40.js 作業フォルダ [URL]   作業フォルダ/v28.html に v28 を置くと、v28 のデータの確認もする（git show 7c0c512:apps/shokunin/pwa/index.html）
const {chromium,devices}=require('playwright');const fs=require('fs'),path=require('path'),os=require('os');
const SP=process.argv[2]||os.tmpdir(),ROOT='/home/user/-/apps/shokunin/pwa',U=process.argv[3]||'',O='https://dezura-sample.netlify.app';
const HTML=U.startsWith('file://')?decodeURIComponent(U.slice(7)):ROOT+'/index.html',PROTO=HTML!==ROOT+'/index.html';
let ok=0,ng=0;const errs=[],LOG=[];
const chk=(n,c,x)=>{if(c)ok++;else ng++;LOG.push((c?'OK  ':'NG  ')+n+(c||x===undefined?'':' '+JSON.stringify(x).slice(0,600)));};
const fl=Math.floor,yen=n=>n.toLocaleString('ja-JP')+'円',AT='2026-12-29T20:05:00',TD='2026-12-29',num=t=>+String(t).replace(/[^\d-]/g,'');
(async()=>{const b=await chromium.launch();
async function open(o={}){const c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1,acceptDownloads:true,serviceWorkers:'block'});
  await c.addInitScript(m=>{if(m!=='share'){try{delete Navigator.prototype.share;delete Navigator.prototype.canShare;}catch(e){}}Object.defineProperty(navigator,'clipboard',{value:{writeText:t=>{window.__clip=t;return Promise.resolve();}},configurable:true});},o.share||'');
  await c.route(O+'/**',rt=>{let u=new URL(rt.request().url()).pathname;if(u==='/')u='/index.html';const f=u==='/index.html'?HTML:u==='/old.html'?SP+'/v28.html':path.join(ROOT,u);if(!fs.existsSync(f))return rt.fulfill({status:404,body:''});
    rt.fulfill({status:200,body:fs.readFileSync(f),headers:{'content-type':{'.html':'text/html; charset=utf-8','.js':'text/javascript','.png':'image/png'}[path.extname(f)]||'application/octet-stream'}});});
  const p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>errs.push(e.message));await p.clock.setFixedTime(new Date(o.at||AT));await p.goto(O+(o.old?'/old.html':'/'));await p.waitForTimeout(250);
  if(o.state){await p.evaluate(s=>localStorage.setItem('dezura-proto-v1',s),JSON.stringify(o.state));await p.goto(O+'/');await p.waitForTimeout(300);}
  return [c,p];}
const S=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('dezura-proto-v1')));
const T=async(p,s)=>((await p.locator(s).first().textContent())||'').trim(),vis=(p,s)=>p.locator(s).first().isVisible(),W8=(p,n=150)=>p.waitForTimeout(n);
const over=p=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
const small=(p,s)=>p.evaluate(q=>[...document.querySelectorAll(q)].filter(e=>e.offsetParent&&(e.getBoundingClientRect().height<47.5||e.getBoundingClientRect().width<44)).map(e=>e.textContent.trim().slice(0,20)+' '+Math.round(e.getBoundingClientRect().height)),s);
const D=(id,date,siteId,ninku,unit,o)=>({id,date,siteId,ninku,unit,...o}),W=(id,date,siteId,workerId,amount,daily,o)=>({id,date,siteId,workerId,amount,daily,...o});
const base=x=>({began:'2020-01-01',me:{name:'見本工業',reg:'T1234567890123',bank:'見本銀行',addr:'見本市1',tel:'000'},wiz:1,wclose:31,issueDays:5,a2hsOff:'2026-12-29',clients:[{id:'c1',name:'見本建設',close:31,pay:'m1end',unit:20000}],sites:[{id:'s1',name:'A邸',clientId:'c1',addr:'見本市2'},{id:'s2',name:'Bビル',clientId:'c1'},{id:'s3',name:'C邸',clientId:'c1'}],workers:[{id:'w1',name:'田中',daily:15000},{id:'w2',name:'佐藤',daily:14000}],days:[],wdays:[],invoices:[],expenses:[],wpays:[],lastBackup:'2026-12-28',...x});
const secs=[
// ===== 1. 最初の1件まで止まらない =====
async()=>{const [c,p]=await open();await p.fill('#wzName','見本工業');await p.click('#wzNext');await W8(p);await p.click('#onbWiz');await W8(p);
  chk('A1 元請・単価・現場名が1つの画面にそろっている',await vis(p,'#wzCName')&&await vis(p,'#wzCUnit')&&await vis(p,'#wzSite')&&(await p.locator('#wizBox input:visible').count())===3);
  chk('A2 元請・単価・締め日・現場が「必須」、外注さんは「任意」でたたんである（v30）',(await p.locator('#wz2 .rq:visible,#wz2 .need:visible').count())===4,await T(p,'#wz2'));
  chk('A3 任意の欄は、開くまで見えない',!(await vis(p,'#wzWName'))&&(await T(p,'#wzOpt summary')).includes('任意'));
  await p.click('#wzNext');await W8(p);chk('A4 何も入れないと進まない（元請から聞く）',await vis(p,'#wz2')&&(await T(p,'#toast')).length>0&&!(await S(p)).clients.length);
  await p.fill('#wzCName','見本建設');await p.fill('#wzSite','A邸');await p.click('#wzNext');await W8(p);chk('A5 単価が空だと進まない（単価なしの記録を作らない）',await vis(p,'#wz2')&&!(await S(p)).clients.length,await T(p,'#toast'));
  await p.fill('#wzCUnit','0');await p.click('#wzNext');await W8(p);chk('A6 単価0円でも進まない',await vis(p,'#wz2')&&!(await S(p)).clients.length);
  await p.fill('#wzCUnit','20000');chk('A7 横にはみ出さない・押せるものは48px以上',await over(p)<=1&&!(await small(p,'#wizBox button,#wizBox input')).length,await small(p,'#wizBox button,#wizBox input'));
  await p.click('[data-wc="31"]');await p.click('#wzNext');await W8(p,250);let s=await S(p);chk('A8 1回で元請・単価・現場が入る',s.clients.length===1&&s.staff[0].unit===20000&&s.sites.length===1&&s.sites[0].name==='A邸');
  chk('A9 そのまま「今日の出面」の確認が出て、あとは1回押すだけ',await vis(p,'#qkSheet'));await p.click('#qkGo');await W8(p,250);s=await S(p);
  chk('A10 最初の1件が単価つきで入る（1人工・20,000円）',s.days.length===1&&s.days[0].unit===20000&&s.days[0].ninku===1&&s.days[0].date===TD,s.days);await c.close();},
async()=>{const [c,p]=await open({state:base({clients:[{id:'c1',name:'見本建設',close:31,pay:'m1end',unit:0}],days:[D('d1','2026-12-28','s1',1,0)]})});
  await p.click('#qk1');await W8(p);chk('A11 単価のない元請：1タップでも先に単価を聞く（記録はまだ入らない）',await vis(p,'#unSheet')&&(await S(p)).days.length===1);
  await p.fill('#unIn','21000');await p.locator('#unSheet .btn:not(.ghost)').first().click();await W8(p,250);let s=await S(p);
  chk('A12 単価を入れると記録でき、前の0円の日にも入る',s.days.length===2&&s.days.every(d=>d.unit===21000)&&s.staff[0].unit===21000,s.days);await c.close();},
async()=>{for(const [n,x,need] of [['宛名なし',{clients:[{id:'c1',name:'',close:20,pay:'m1end',unit:20000}],days:[D('d1','2026-12-10','s1',1,20000)]},'宛名'],['単価なし',{clients:[{id:'c1',name:'見本建設',close:20,pay:'m1end',unit:0}],days:[D('d1','2026-12-10','s1',1,0),D('d2','2026-12-11','s1',1,0)]},'単価']]){
    const [c,p]=await open({state:base(x)});await p.click('#hmTodo');await W8(p,250);await p.click('#sentBtn');await W8(p,250);const L=await T(p,'#chkList');
    chk('A13 '+n+'の請求書は「請求済み」にできない（先に入れる欄が出る）',await vis(p,'#chkSheet')&&!(await S(p)).invoices.length&&L.includes(need),L);
    if(n==='単価なし'){await p.fill('#chkIn','20000');await p.locator('#chkSheet .btn:not(.ghost)').first().click();await W8(p,250);const s=await S(p);chk('A14 その場で単価を入れると、0円の日にも入る',s.days.every(d=>d.unit===20000)&&s.staff[0].unit===20000,s.days);}
    await c.close();}},
// ===== 2. お試しの3手 =====
async()=>{const [c,p]=await open();await p.click('#onbDemo');await W8(p,400);let s=await S(p);
  chk('B1 お試しは「今日はまだ」から（今日の記録は0件）',(await T(p,'#tdV'))==='まだ'&&!s.days.some(d=>d.date===TD)&&!s.wdays.some(d=>d.date===TD));
  chk('B2 見せるのは3手だけ：1タップで記録 → 未請求を押す → 請求書ができる',(await T(p,'.tr-l')).replace(/\s/g,'')==='11タップで記録2未請求を押す3請求書ができる',await T(p,'.tr-l'));
  chk('B3 案内のあいだは、細かい入力・ほかのお知らせ・ホーム画面の案内を出さない',!(await vis(p,'#recForm'))&&!(await vis(p,'#hmCd'))&&!(await vis(p,'#qkBtn'))&&!(await vis(p,'#a2hs'))&&!(await vis(p,'#recBtn')));
  chk('B4 押すボタンと3つの待ちは見える',await vis(p,'#qk1')&&await vis(p,'#hmTodo'));
  chk('B5 期限切れの見本は1件だけ',(await p.locator('.wt-r .late').count())===1);
  await p.click('#qk1');await W8(p,250);s=await S(p);chk('B6 1手目：1タップで「済み」になり、案内が2へ進む',(await T(p,'#tdV')).includes('済み')&&(await p.locator('#tr2.on').count())===1&&s.days.filter(d=>d.date===TD).length===1);
  await p.click('#hmTodo');await W8(p,300);chk('B7 2手目：未請求を押すと、請求書ができている（3手目）',await vis(p,'#tourEnd')&&await vis(p,'#invDoc, .inv')&&(await T(p,'.inv')).includes('御請求書'));
  chk('B8 お試しの請求書には「送らないでください」',(await T(p,'.inv')).includes('お試しデータ'));chk('B9 横にはみ出さない',await over(p)<=1);
  await p.click('#trMore');await W8(p);chk('B10 「もう少し見る」で、ふつうの請求書の画面になる',!(await vis(p,'#tourEnd'))&&(await S(p)).tour===9);
  await p.click('nav [data-v="rec"]');await W8(p);chk('B11 案内が終わると、ふつうの記録の画面（お知らせ・細かい入力）に戻る',!(await vis(p,'#tour'))&&await vis(p,'#hmCd')&&await vis(p,'#recForm'));
  chk('B12 期限切れのお知らせも1件だけ',(await p.locator('#hmCd .cd.late').count())===1);await c.close();},
async()=>{const [c,p]=await open();await p.click('#onbDemo');await W8(p,300);await p.click('#trX');await W8(p);chk('B13 「案内を消す」で、すぐふつうの画面に',!(await vis(p,'#tour'))&&await vis(p,'#recForm'));await c.close();},
// ===== 3. 3つの待ちと、お知らせ =====
async()=>{const iv=(id,due,o)=>({id,clientId:'c1',key:'2026-'+o,issued:'2026-'+o+'-28',due,sub:100000,total:110000,paid:null});
  let [c,p]=await open({state:base({days:[D('d1','2026-11-10','s1',1,20000),D('d0','2026-10-05','s1',5,20000)],wdays:[W('r1','2026-11-10','s1','w1',1,15000)],invoices:[iv('i1','2026-12-31','10')]})});
  chk('C1 3つの待ちが並び、次に押すことが書いてある',(await T(p,'#hmTodo')).includes('請求書を作る ›')&&(await T(p,'#hmUnpaid')).includes('入金を記録する ›')&&(await T(p,'#hmWp')).includes('払う前の確認 ›'));
  chk('C2 金額は手計算と同じ：未請求 22,000・入金待ち 110,000・外注 16,500',(await T(p,'#hmTodo')).includes('22,000円')&&(await T(p,'#hmUnpaid')).includes('110,000円')&&(await T(p,'#hmWp')).includes('16,500円'));
  await p.click('#hmUnpaid');await W8(p,250);const y=await p.evaluate(()=>{const e=document.querySelector('#invActions .paybox');return e&&e.getBoundingClientRect().top;});chk('C3 入金待ちが1つなら、その請求書の「入金の管理」が目の前に出る',y!==null&&y>=0&&y<400,y);
  await p.click('nav [data-v="rec"]');await p.click('#hmWp');await W8(p,250);chk('C4 外注は「払う前の確認」のボタンが見える',await p.locator('#v-sum [data-wp]:visible').count()>=1&&(await T(p,'#v-sum [data-wp]')).includes('払う前の確認'));await c.close();
  [c,p]=await open({state:base({days:[D('d0','2026-10-05','s1',5,20000),D('d9','2026-09-05','s1',5,20000)],invoices:[iv('i1','2026-12-15','10'),iv('i2','2026-12-31','09')]})});await p.click('#hmUnpaid');await W8(p,250);chk('C5 入金待ちが2つ以上なら、一覧（未入金だけ・2件）へ',(await p.locator('#sumList .row:visible').count())===2&&await vis(p,'#v-inv'));await c.close();},
async()=>{for(const [at,close,rec,re] of [['2026-12-24',31,0,/締め日まで1週間/],['2026-12-28',31,0,/もうすぐ締め日/],['2026-12-30',31,0,/明日は締め日/],['2026-12-31',31,0,/今日は締め日。今日の出面を記録しましょう/],['2026-12-31',31,1,/今日は締め日。明日から請求書を作れます/]]){
    const [c,p]=await open({at:at+'T19:00:00',state:base({days:[D('d1','2026-12-02','s1',1,20000)].concat(rec?[D('d2',at,'s1',1,20000)]:[]),lastBackup:at})});const t=await T(p,'#hmCd');chk('C6 締め日のお知らせ '+at.slice(5)+(rec?'（記録ずみ）':'')+'：'+re.source,re.test(t),t);await c.close();}},
async()=>{for(const [at,re] of [['2026-12-24',/入金予定日まで1週間/],['2026-12-28',/もうすぐ入金予定日/],['2026-12-30',/明日が入金予定日/],['2026-12-31',/今日が入金予定日。通帳を確かめましょう/],['2027-01-03',/入金予定日をすぎています。通帳を確かめましょう/],['2027-01-08',/入金予定日を1週間以上すぎています。連絡しましょう/]]){
    const [c,p]=await open({at:at+'T19:00:00',state:base({lastBackup:at,days:[D('d0','2026-10-05','s1',5,20000)],invoices:[{id:'i1',clientId:'c1',key:'2026-10',issued:'2026-11-02',due:'2026-12-31',sub:100000,total:110000,paid:null}]})});const t=await T(p,'#hmCd');chk('C7 入金のお知らせ '+at+'：'+re.source,re.test(t),t);
    if(at==='2026-12-31'){await p.locator('#hmCd [data-g],#hmCd button,#hmCd .cd').first().click();await W8(p,250);chk('C8 押すと、その請求書の入金の欄へ',await vis(p,'#invActions .paybox'));}await c.close();}},
// ===== 4. 2つの現場の日 =====
async()=>{const st=()=>base({days:[D('d1','2026-12-28','s1',0.5,20000),D('d2','2026-12-28','s2',0.5,20000)],wdays:[W('r1','2026-12-28','s1','w1',1,15000),W('r2','2026-12-28','s2','w2',0.5,14000)]});
  let [c,p]=await open({state:st()});chk('D1 前の日が2つの現場なら、1タップではなく、入れる前の画面へ',!(await vis(p,'#qk1'))||(await T(p,'#qkBtn')).includes('入れる前'));
  await p.click('#qkBtn');await W8(p);chk('D2 記録する前に、現場ごとの行が2つ出る（まだ記録は増えない）',(await p.locator('#qkRows .qkr').count())===2&&(await S(p)).days.length===2);
  const r=await T(p,'#qkRows');chk('D3 行に、自分の人工と外注さんの日数が出る',r.includes('A邸')&&r.includes('0.5人工')&&r.includes('田中（1日）')&&r.includes('佐藤（半日）'),r);
  chk('D4 1日の合計が出る：自分1人工・田中1日・佐藤半日',(await T(p,'#qkTot')).includes('自分 1人工・田中 1日・佐藤 半日'),await T(p,'#qkTot'));
  await p.click('[data-qr="1"]');await W8(p);await p.click('#qkMe [data-qn="1"]');await W8(p);chk('D5 押した現場だけ直せる（もう片方は変わらない）',(await T(p,'[data-qr="1"]')).includes('自分 1人工')&&(await T(p,'[data-qr="0"]')).includes('0.5人工'));
  await p.click('#qkWs [data-qw="w1"]');await W8(p);chk('D6 同じ外注さんが1日をこえたら、記録する前に知らせる',(await T(p,'#qkTot')).includes('1日をこえています'),await T(p,'#qkTot'));await p.click('#qkWs [data-qw="w1"]');
  chk('D7 横にはみ出さない・押せるものは48px以上',await over(p)<=1&&!(await small(p,'#qkBox button')).length,await small(p,'#qkBox button'));
  await p.click('#qkGo');await W8(p,300);let s=await S(p),d=s.days.filter(x=>x.date===TD),w=s.wdays.filter(x=>x.date===TD);
  chk('D8 1回で2つの現場がまとめて入る（A邸0.5・Bビル1／田中1日・佐藤半日）',d.length===2&&d.find(x=>x.siteId==='s1').ninku===0.5&&d.find(x=>x.siteId==='s2').ninku===1&&w.length===2&&w.find(x=>x.workerId==='w1').amount===1&&w.find(x=>x.workerId==='w2').amount===0.5,[d,w]);
  await p.locator('#toast button').first().click();await W8(p,250);s=await S(p);chk('D9 「取り消す」で2つとも消える',s.days.length===2&&s.wdays.length===2);await c.close();
  [c,p]=await open({state:st()});await p.click('#qkBtn');await W8(p);await p.click('[data-qx="0"]');await W8(p);await p.click('#qkGo');await W8(p,300);s=await S(p);d=s.days.filter(x=>x.date===TD);chk('D10 「行かない」の現場は記録しない',d.length===1&&d[0].siteId==='s2',d);await c.close();
  [c,p]=await open({state:base({days:[D('d1','2026-12-28','s1',1,20000)]})});await p.click('#qkBtn');await W8(p);await p.click('#qkAdd');await W8(p);chk('D11 1つの現場の日も「もう1つ別の現場」を足せる・同じ現場は選べない',(await p.locator('#qkRows .qkr').count())===2&&(await p.locator('#qkSites [data-qs="s1"]').count())===0);
  await p.click('#qkGo');await W8(p);chk('D12 足した行に何も入っていないと、記録せず知らせる',(await S(p)).days.length===1&&(await T(p,'#toast')).includes('選んでください'));
  await p.click('#qkMe [data-qn="0.5"]');await p.click('#qkGo');await W8(p,300);chk('D13 選べば2つ入る',(await S(p)).days.filter(x=>x.date===TD).length===2);await c.close();},
// ===== 5. 送る前の人工合計・元請の数字・払う前の確認（手計算と同じ） =====
async()=>{const days=[D('d1','2026-12-01','s1',1,20000),D('d2','2026-12-02','s1',0.5,18333),D('d3','2026-12-03','s1',1,20000,{ot:1.5,otUnit:3333}),D('d4','2026-12-04','s2',1.5,20000),D('d5','2026-12-05','s2',1,20001)];
  const wd=[W('r1','2026-12-01','s1','w1',1,15000),W('r2','2026-12-02','s1','w1',0.5,13333),W('r3','2026-12-04','s2','w1',1,15000,{ot:1.5,otRate:1999}),W('r4','2026-12-04','s1','w1',0.5,15000)];
  const cl=[{id:'c1',name:'見本建設',close:20,pay:'m1end',unit:20000}];const [c,p]=await open({state:base({clients:cl,wclose:20,days,wdays:wd,workers:[{id:'w1',name:'田中',daily:15000,otRate:0,reg:'T9876543210987',bank:{name:'見本銀行',branch:'本店',type:'普通',no:'1234567',holder:'タナカ'}}]})});
  const A=20000+fl(0.5*18333)+20000+fl(1.5*3333),B=30000+20001,sub=A+B,tot=sub+fl(sub*0.1);chk('E0 手計算：A邸 54,165・Bビル 50,001・税抜 104,166・税込 114,582',A===54165&&B===50001&&tot===114582,[A,B,tot]);
  await p.click('#hmTodo');await W8(p,300);const doc=await T(p,'.inv');chk('E1 請求書の画面の額が手計算と同じ',doc.includes('114,582')&&doc.includes('104,166'),doc.slice(0,300));
  chk('E2 元請に届く書類に「未入力」「住所未入力」「設定」が出ない（Bビルは住所なし）',!/未入力|を設定/.test(doc)&&doc.includes('見本市2'),doc);
  await p.click('#pdfBtn');await W8(p,300);const nk=await T(p,'#chkNk');chk('E3 送る前に、現場ごとの人工合計が出る（A邸2.5＋残業1.5時間・Bビル2.5・合計5）',/A邸2\.5人工＋残業1\.5時間/.test(nk)&&/Bビル2\.5人工/.test(nk)&&/合計5人工＋残業1\.5時間/.test(nk)&&nk.includes('114,582円'),nk);
  await p.click('#chkCmp');await W8(p,300);chk('E4 「元請の数字とくらべる」へとぶ',!(await vis(p,'#chkSheet'))&&await p.evaluate(()=>{const r=document.getElementById('cmpBox').getBoundingClientRect();return r.top>=0&&r.top<300;}));
  await p.fill('[data-cmp="s1"]','2.5');await p.fill('[data-cmp="s2"]','2');await p.fill('[data-cmp="n"]','4.5');await p.fill('[data-cmp="a"]','94166');await W8(p,450);const cm=await T(p,'#cmpBox');
  chk('E5 同じ所は「同じ」、ちがう所は差を出す（Bビル0.5人工・金額10,000円 少ない）',cm.includes('✓ 同じ')&&cm.includes('元請のほうが 0.5人工 少ない')&&cm.includes('元請のほうが 10,000円 少ない'),cm);
  chk('E6 ちがう現場の日が並ぶ（12/4 1.5・12/5 1）',cm.includes('12/4 1.5')&&cm.includes('12/5 1'),cm);const s1=await S(p);chk('E7 入れた数字は残る・請求書の額は変わらない・請求書には載らない',s1.cmp['c1|2026-12'].a===94166&&(await T(p,'.inv')).includes('114,582')&&!(await T(p,'.inv')).includes('94,166'),s1.cmp);
  await p.click('#pdfBtn');await W8(p,300);chk('E8 送る前の確認にも「ちがう所があります」',(await T(p,'#chkNk')).includes('ちがう所があります'));const dl=p.waitForEvent('download',{timeout:15000});await p.click('#chkGo');const f=await dl;chk('E9 確かめたあとにPDFができる',/INV-202612/.test(f.suggestedFilename()),f.suggestedFilename());await W8(p,400);
  chk('E10 PDFのあと、次にすること（「請求済み」にする）が出る',await vis(p,'#nxSent'));const dl2=p.waitForEvent('download',{timeout:15000});await p.click('#pdfBtn');await dl2;chk('E11 同じ中身なら、2回目は聞かずにできる',!(await vis(p,'#chkSheet')));
  await W8(p,200);await p.click('#nxGo');await W8(p,300);const s2=await S(p);chk('E12 「請求済み」で、同じ額のまま入金待ちに入る',s2.invoices.length===1&&s2.invoices[0].total===114582&&s2.invoices[0].sub===104166,s2.invoices);
  // CSV（年間・外注費）と同じ額
  const csv=await p.evaluate(()=>window.__csv||null);await p.click('nav [data-v="rec"]');await W8(p);const W1=15000+fl(6666.5)+15000+fl(1.5*1999)+7500,Wt=W1+fl(W1*0.1);chk('E13 手計算：外注費 税抜 47,164・税込 51,880',W1===47164&&Wt===51880,[W1,Wt]);
  chk('E14 外注の支払い待ちの額が同じ',(await T(p,'#hmWp')).includes('51,880円'),await T(p,'#hmWp'));await p.click('#hmWp');await W8(p,300);await p.locator('#v-sum [data-wp]:visible').first().click();await W8(p,250);const wc=await T(p,'#wpayBox');
  chk('E15 払う前の確認：現場ごと（A邸2日 29,166円・Bビル1日＋残業1.5時間 17,998円）',/A邸2日29,166円/.test(wc)&&/Bビル1日＋残業1\.5時間17,998円/.test(wc),wc);chk('E16 日当 44,166・残業 2,998・消費税 4,716・払う額 51,880',wc.includes('44,166円')&&wc.includes('2,998円')&&wc.includes('4,716円')&&wc.includes('51,880円'),wc);
  chk('E17 同じ日に1日をこえた日を、払う前に知らせる（12/4 1.5日）',wc.includes('12/4（1.5日）'),wc);chk('E18 振込先・登録番号・日ごとの記録・支払明細書へのリンクがある',wc.includes('1234567')&&wc.includes('T9876543210987')&&wc.includes('日ごとの記録（4件）')&&wc.includes('支払明細書'),wc);
  chk('E19 横にはみ出さない・押せるものは48px以上',await over(p)<=1&&!(await small(p,'#wpayBox button')).length,await small(p,'#wpayBox button'));await p.click('#wpayChk [data-wa="no"]');await W8(p);chk('E20 口座番号をコピーできる',await p.evaluate(()=>window.__clip)==='1234567');
  await p.locator('#wpayBox .btn:not(.ghost)').last().click();await W8(p,250);const s3=await S(p);chk('E21 「払った」で、同じ額を記録する',s3.wpays.length===1&&s3.wpays[0].amount===51880,s3.wpays);
  // ===== 7. 外注費CSV =====
  await p.click('nav [data-v="sum"]');await p.evaluate(()=>document.querySelectorAll('#v-sum details').forEach(d=>d.open=true));await W8(p);const dw=p.waitForEvent('download',{timeout:10000}).catch(()=>null);await p.click('#wpCsv');const fp=SP+'/t40_w.csv';await (await dw).saveAs(fp);const L=fs.readFileSync(fp,'utf8').split(/\r\n/).map(l=>l.split(','));
  const hi=L.findIndex(r=>r[0]==='外注先'),r1=L[hi+1];chk('G1 外注費CSV：外注先の表に「登録番号（インボイス）」の欄と番号',L[hi].includes('登録番号（インボイス）')&&r1[L[hi].indexOf('登録番号（インボイス）')]==='T9876543210987',[L[hi],r1]);
  const kh=L.findIndex(r=>r[0]==='締め'),k1=L[kh+1];chk('G2 締めごとの表にも登録番号。額は手計算と同じ（47,164・4,716・51,880）',k1[L[kh].indexOf('登録番号（インボイス）')]==='T9876543210987'&&+k1[4]===47164&&+k1[5]===4716&&+k1[6]===51880,k1);await c.close();},
async()=>{const st=base({workers:[{id:'w1',name:'田中',daily:0}],days:[],wdays:[W('r1','2026-12-05','s1','w1',1,0)]});const [c,p]=await open({state:st});await p.click('#hmWp');await W8(p,250);const b1=p.locator('#v-sum [data-wp]:visible').first();
  if(await b1.count()){await b1.click();await W8(p,250);const t=await T(p,'#wpayChk');chk('E22 日当がない日・振込先なし・締めの途中を、払う前に知らせる',t.includes('日当が入っていない日が 1日')&&t.includes('振込先が入っていません')&&t.includes('まで続きます'),t);}else chk('E22 日当なしの支払いが一覧に出る',false);await c.close();},
// ===== 7. 前の版で請求済みにした請求書の「（住所未入力）」 =====
async()=>{const snap={title:'御請求書',no:'INV-1',to:'見本建設',hon:'御中',rows:[['工事名','A邸、Bビル'],['工事場所','A邸：見本市2\nBビル：（住所未入力）'],['お支払期限','2026/12/31']],items:[{a:'A邸',b:'11/2',n:1,u:'人工',p:20000,m:20000}],sub:20000,tax:2000,total:22000,note:'',sum:[]};
  const [c,p]=await open({state:base({days:[D('d1','2026-11-02','s1',1,20000)],invoices:[{id:'i1',clientId:'c1',key:'2026-11',issued:'2026-12-01',due:'2026-12-31',sub:20000,total:22000,paid:null,snap}]})});await p.click('#hmUnpaid');await W8(p,300);const t=await p.locator('.inv').first().textContent().catch(()=>'');chk('G3 前の版で「請求済み」にした請求書からも「（住所未入力）」が消える',!t.includes('住所未入力'),t.slice(0,300));await c.close();},
// ===== 8. 続けられそうかは、請求書を1枚出したあとにだけ =====
async()=>{let [c,p]=await open({state:base({days:[D('d1','2026-12-28','s1',1,20000)]})});chk('F1 請求書を出す前は聞かない',!(await vis(p,'#contTip')));await p.click('#setBtn');await p.evaluate(()=>document.getElementById('fbBox').open=true);await W8(p);
  chk('F2 感想の「続けられそうか」も出ない（3つだけ）',!(await vis(p,'#fbCont'))&&(await T(p,'#fbT')).includes('3つ')&&await vis(p,'#fb4N'));await c.close();
  const iv={id:'i1',clientId:'c1',key:'2026-11',issued:'2026-12-01',due:'2027-01-31',sub:20000,total:22000,paid:null};
  [c,p]=await open({state:base({days:[D('d1','2026-11-28','s1',1,20000)],invoices:[iv]})});chk('F3 1枚「請求済み」にしたあとに、1回だけ聞く',await vis(p,'#contTip')&&!(await vis(p,'#calTip')));const t=await T(p,'#contTip');chk('F4 値段や売り込みの言葉は出さない',!/円|料金|契約|申し込|5,000|5000/.test(t),t);
  chk('F5 押せるものは48px以上',!(await small(p,'#contTip button')).length,await small(p,'#contTip button'));await p.click('#contLater');await W8(p);chk('F6 「あとで」で消える（2週間後にもう一度）',!(await vis(p,'#contTip'))&&(await S(p)).contOff===TD);
  await p.clock.setFixedTime(new Date('2027-01-12T09:00:00'));await p.reload();await W8(p,300);await p.evaluate(()=>0);const bk=await vis(p,'#bkRem');chk('F7 2週間たつと、もう一度聞く（バックアップのお知らせがあるときは、そちらが先）',bk||await vis(p,'#contTip'));await c.close();
  [c,p]=await open({state:base({days:[D('d1','2026-11-28','s1',1,20000)],invoices:[iv]})});await p.click('[data-ct="yes"]');await W8(p,250);chk('F8 答えると感想の画面が開き、答えが入っている（4つ）',(await S(p)).fb.cont==='yes'&&await vis(p,'#fbCont')&&(await T(p,'#fbT')).includes('4つ'));await p.click('nav [data-v="rec"]');await W8(p);chk('F9 答えたあとは出ない',!(await vis(p,'#contTip')));await c.close();
  [c,p]=await open();await p.click('#onbDemo');await W8(p,300);await p.click('#trX');await W8(p);chk('F10 お試しのあいだは聞かない（見本の請求済みは数えない）',!(await vis(p,'#contTip')));await c.close();},
// ===== 9. 公開用フォルダ・版 =====
async()=>{const L=fs.readdirSync(ROOT).sort();chk('H1 公開フォルダは6つだけ',JSON.stringify(L)===JSON.stringify(['_headers','assets','icons','index.html','manifest.webmanifest','sw.js']),L);const h=fs.readFileSync(HTML,'utf8'),v=(h.match(/APPV="(v\d+)"/)||[])[1];
  chk('H2 版がそろっている（画面・sw.js ともに同じ版）',/^v\d+$/.test(v)&&fs.readFileSync(ROOT+'/sw.js','utf8').includes('const VERSION = "'+v+'"'),v);chk('H3 外のサービス・音声入力・ログインは入っていない',!/SpeechRecognition|webkitSpeech|https?:\/\/(?!www\.w3\.org)[^"'\s]*\.(js|css)|fetch\(["']https?:/.test(h));},
// ===== v28 のデータ =====
async()=>{if(!fs.existsSync(SP+'/v28.html')||PROTO)return;const [c,p]=await open({old:1});await p.click('#onbDemo');await W8(p,500);if(await p.locator('#mYes').isVisible())await p.click('#mYes');await W8(p,200);const a=await S(p);const tx=async()=>{await p.click('nav [data-v="sum"]');await W8(p,200);const y=await T(p,'#dYear');await p.click('nav [data-v="rec"]');await W8(p);return [y,await T(p,'#hmTodoV'),await T(p,'#hmUnpaidV'),await T(p,'#hmWpV')];};
  const m=async()=>{await p.click('nav [data-v="sum"]');await W8(p,200);const y=await T(p,'#dYear');await p.click('nav [data-v="rec"]');await W8(p);return [y].concat(await p.evaluate(()=>['hmTodo','hmUnpaid','hmWp'].map(i=>(document.getElementById(i).textContent.match(/[\d,]+円/g)||[]).sort((x,y)=>parseInt(y.replace(/,/g,''))-parseInt(x.replace(/,/g,'')))[0])));};const v0=await m();
  await p.goto(O+'/');await W8(p,500);const v1=await m(),n=await S(p);chk('V1 v28 のデータがそのまま開け、手残り・未請求・入金待ち・外注の額が変わらない',JSON.stringify(v0)===JSON.stringify(v1),[v0,v1]);
  chk('V2 記録・請求書・経費・支払いの中身が1つも変わらない',['days','wdays','invoices','expenses','wpays','clients','sites','workers'].every(k=>JSON.stringify(a[k])===JSON.stringify(n[k])),['days','wdays','invoices','expenses','wpays','clients','sites','workers'].filter(k=>JSON.stringify(a[k])!==JSON.stringify(n[k])));
  chk('V3 前の版で開いていたお試しに、3手の案内は出さない（とちゅうから始めない）',!(await vis(p,'#tour')));
  // v28 のバックアップを v29 で復元
  const f=SP+'/t40_v28bk.json';fs.writeFileSync(f,JSON.stringify(a));await p.evaluate(()=>localStorage.clear());await p.goto(O+'/');await W8(p,300);await p.fill('#wzName','あ');await p.click('#wzNext');await W8(p);await p.click('#setBtn');await p.evaluate(()=>document.querySelectorAll('#v-set details').forEach(d=>d.open=true));await W8(p);
  await p.locator('input[type=file][accept*="json"]').first().setInputFiles(f);await W8(p,400);for(let i=0;i<3;i++){const y=p.locator('#mYes:visible,#m3Btns button:visible').first();if(await y.count()){await y.click();await W8(p,300);}}const r=await S(p);chk('V4 v28 のバックアップを v29 で復元でき、件数と額が同じ',['days','wdays','invoices','expenses','wpays'].every(k=>JSON.stringify(a[k])===JSON.stringify(r[k]).replace(/,"who":"me"/g,'')),[a.days.length,r.days.length]);
  const v2=await m();chk('V5 復元したあとの画面の額も同じ',JSON.stringify(v0)===JSON.stringify(v2),[v0,v2]);await c.close();}
];
const run=async i=>{for(;i<secs.length;i+=3){try{await secs[i]();}catch(e){chk('区分'+(i+1)+' 途中で止まらない',false,String(e.message||e).slice(0,400));}}};
await Promise.all([0,1,2].map(run));
chk('Z 画面のエラーなし',!errs.length,errs);LOG.sort((a,b)=>a.slice(4).localeCompare(b.slice(4),'en',{numeric:true}));LOG.forEach(l=>console.log(l));console.log(ok+' OK / '+ng+' NG');await b.close();})();
