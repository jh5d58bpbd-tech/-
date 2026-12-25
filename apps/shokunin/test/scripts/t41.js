// v30：はじめの1画面で締め日を選ぶ・分からないときは請求書の前に聞く・締めの途中から使い始めた人に前の日の抜けを知らせる・v29 のデータ
// 使い方：node t41.js 作業フォルダ [URL]   作業フォルダ/v29.html に v29 を置くと、v29 のデータの確認もする（git show 47a212f:apps/shokunin/pwa/index.html）
const {chromium,devices}=require('playwright');const fs=require('fs'),path=require('path'),os=require('os');
const SP=process.argv[2]||os.tmpdir(),ROOT='/home/user/-/apps/shokunin/pwa',U=process.argv[3]||'',O='https://dezura-sample.netlify.app';
const HTML=U.startsWith('file://')?decodeURIComponent(U.slice(7)):ROOT+'/index.html',PROTO=HTML!==ROOT+'/index.html';
let ok=0,ng=0;const errs=[],LOG=[];
const chk=(n,c,x)=>{if(c)ok++;else ng++;LOG.push((c?'OK  ':'NG  ')+n+(c||x===undefined?'':' '+JSON.stringify(x).slice(0,600)));};
const fl=Math.floor,yen=n=>n.toLocaleString('ja-JP')+'円',AT='2026-12-29T20:05:00',TD='2026-12-29',num=t=>+String(t).replace(/[^\d-]/g,'');
(async()=>{const b=await chromium.launch();
async function open(o={}){const c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1,acceptDownloads:true,serviceWorkers:'block'});
  await c.addInitScript(m=>{if(m!=='share'){try{delete Navigator.prototype.share;delete Navigator.prototype.canShare;}catch(e){}}Object.defineProperty(navigator,'clipboard',{value:{writeText:t=>{window.__clip=t;return Promise.resolve();}},configurable:true});},o.share||'');
  await c.route(O+'/**',rt=>{let u=new URL(rt.request().url()).pathname;if(u==='/')u='/index.html';const f=u==='/index.html'?HTML:u==='/old.html'?SP+'/v29.html':path.join(ROOT,u);if(!fs.existsSync(f))return rt.fulfill({status:404,body:''});
    rt.fulfill({status:200,body:fs.readFileSync(f),headers:{'content-type':{'.html':'text/html; charset=utf-8','.js':'text/javascript','.png':'image/png'}[path.extname(f)]||'application/octet-stream'}});});
  const p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>errs.push(e.message));await p.clock.setFixedTime(new Date(o.at||AT));await p.goto(O+(o.old?'/old.html':'/'));await p.waitForTimeout(250);
  if(o.state){await p.evaluate(s=>localStorage.setItem('dezura-proto-v1',s),JSON.stringify(o.state));await p.goto(O+'/');await p.waitForTimeout(300);}
  return [c,p];}
const S=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('dezura-proto-v1')));
const T=async(p,s)=>((await p.locator(s).first().textContent())||'').trim(),vis=(p,s)=>p.locator(s).first().isVisible(),W8=(p,n=150)=>p.waitForTimeout(n);
const over=p=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
const small=(p,s)=>p.evaluate(q=>[...document.querySelectorAll(q)].filter(e=>e.offsetParent&&(e.getBoundingClientRect().height<47.5||e.getBoundingClientRect().width<44)).map(e=>e.textContent.trim().slice(0,20)+' '+Math.round(e.getBoundingClientRect().height)),s);
const D=(id,date,siteId,ninku,unit,o)=>({id,date,siteId,ninku,unit,...o}),W=(id,date,siteId,workerId,amount,daily,o)=>({id,date,siteId,workerId,amount,daily,...o});
const base=x=>({me:{name:'見本工業',reg:'T1234567890123',bank:'見本銀行',addr:'見本市1',tel:'000'},wiz:1,wclose:31,issueDays:5,a2hsOff:'2026-12-29',clients:[{id:'c1',name:'見本建設',close:31,pay:'m1end',unit:20000}],sites:[{id:'s1',name:'A邸',clientId:'c1',addr:'見本市2'},{id:'s2',name:'Bビル',clientId:'c1'},{id:'s3',name:'C邸',clientId:'c1'}],workers:[{id:'w1',name:'田中',daily:15000},{id:'w2',name:'佐藤',daily:14000}],days:[],wdays:[],invoices:[],expenses:[],wpays:[],lastBackup:'2026-12-28',...x});
// 使い始める前の、日曜でない日を、アプリとは別に数える
const wdN=(a,b,skip=[])=>{let n=0;for(let d=new Date(a+'T12:00:00Z');d<=new Date(b+'T12:00:00Z');d=new Date(+d+864e5))if(d.getUTCDay()!==0&&!skip.includes(d.toISOString().slice(0,10)))n++;return n;};
const C20=x=>base({clients:[{id:'c1',name:'見本建設',close:20,pay:'m1end',unit:20000}],bkAt:'2027-01-20',bkOk:'2027-01-20',bkVia:'send',bkN:99,calOff:'2027-01-20',a2hsOff:'2027-01-20',...x});
const JAN=['2027-01-08','2027-01-09','2027-01-12','2027-01-13','2027-01-15','2027-01-18','2027-01-19','2027-01-20'].map((d,i)=>D('d'+i,d,'s1',1,20000));
const wiz=async p=>{await p.fill('#wzName','見本工業');await p.click('#wzNext');await W8(p);await p.click('#onbWiz');await W8(p);await p.fill('#wzCName','見本建設');await p.fill('#wzCUnit','20000');await p.fill('#wzSite','A邸');};
const cds=p=>p.evaluate(()=>[...document.querySelectorAll('#hmCd .cd')].map(e=>e.innerText.replace(/\s+/g,' ')));
const more=async p=>{const m=p.locator('#hmCd [data-cd="more"]');if(await m.count()&&!(await m.innerText()).includes('少なく')){await m.click();await W8(p,80);}};
const secs=[
// ===== A. はじめの1画面で締め日を選ぶ =====
async()=>{const [c,p]=await open();await wiz(p);
  chk('A1 締め日は必須で、最初は何も選ばれていない（末日・15日・20日・25日・分からない）',(await p.locator('#wzClose .chip').allTextContents()).join()==='末日,15日,20日,25日,分からない'&&await p.locator('#wzClose .sel').count()===0&&(await T(p,'#wzClL')).includes('必須'));
  chk('A2 押せるものは48px以上・横にはみ出さない',!(await small(p,'#wzClose .chip')).length&&await over(p)<=0&&await p.evaluate(()=>{const b=document.getElementById('wizBox');return b.scrollWidth<=b.clientWidth;}),await small(p,'#wzClose .chip'));
  await p.click('#wzNext');await W8(p);chk('A3 選ばないと進まない（理由が出る・元請は残らない）',await vis(p,'#wz2')&&(await T(p,'#toast')).includes('締め日を選んでください')&&!(await S(p)).clients.length);
  await p.click('[data-wc="0"]');chk('A4 「分からない」は、あとで聞くと書く',await vis(p,'#wzClN')&&(await T(p,'#wzClN')).includes('もう一度聞きます'));
  await p.click('[data-wc="20"]');chk('A5 選び直せる',await p.locator('#wzClose .sel').count()===1&&(await T(p,'#wzClose .sel'))==='20日'&&!(await vis(p,'#wzClN')));
  chk('A6 入れた字は消えない',await p.inputValue('#wzCName')==='見本建設'&&await p.inputValue('#wzSite')==='A邸');
  await p.click('#wzNext');await W8(p,250);const s=await S(p);chk('A7 20日締めで入り、そのまま今日の出面へ',s.clients[0].close===20&&!('closeAsk' in s.clients[0])&&await vis(p,'#qkSheet'));
  await p.click('#qkGo');await W8(p,200);const s2=await S(p);chk('A8 最初の1件が入り、使い始めた日を覚える',s2.days.length===1&&s2.days[0].unit===20000&&s2.began===TD);
  await more(p);const r=(await cds(p)).find(t=>t.includes('使い始める前の日'))||'',n=wdN('2026-12-21','2026-12-28');
  chk('A9 締めの途中なので、前の日も入れるように知らせる（日数は別に数えた数と同じ）',r.includes('12/21から '+n+'日分')&&n===7,[r,n]);
  await c.close();},
async()=>{for(const [v,w] of [[31,'末日'],[15,'15日'],[25,'25日']]){const [c,p]=await open();await wiz(p);await p.click('[data-wc="'+v+'"]');await p.click('#wzNext');await W8(p,200);const s=await S(p);chk('A10 '+w+'を選ぶと '+w+'締め',s.clients[0].close===v&&!s.clients[0].closeAsk,s.clients[0]);await c.close();}},
// ===== B. 締め日が分からない人 =====
async()=>{const [c,p]=await open({at:'2027-01-08T19:00:00'});await wiz(p);await p.click('[data-wc="0"]');await p.click('#wzNext');await W8(p,200);await p.click('#qkGo');await W8(p,200);
  let s=await S(p);chk('B1 末日で計算し、「まだ」の印が付く',s.clients[0].close===31&&s.clients[0].closeAsk===1);
  await more(p);let r=await cds(p);chk('B2 記録の画面に「締め日がまだです」',r.some(t=>t.includes('締め日がまだです')&&t.includes('見本建設')&&t.includes('選ぶ')),r);
  chk('B3 決まっていない締め日は、お知らせしない（締め日まで〜・前の日）',!r.some(t=>/もうすぐ締め日|締め日まで|今日は締め日|使い始める前の日/.test(t))&&!(await T(p,'#hmTodo')).includes('締め日'),[r,await T(p,'#hmTodo')]);
  await p.click('#setBtn');await W8(p);chk('B4 設定の元請にも「締め日まだ」',(await T(p,'#clientList')).includes('締め日まだ（末日で計算）'));
  await p.click('nav [data-v="rec"]');await more(p);await p.click('[data-cd="ask"]');await W8(p);
  chk('B5 押すと選ぶ画面（48px以上）',await vis(p,'#clSheet')&&(await T(p,'#clN')).includes('見本建設')&&!(await small(p,'#clSheet button')).length,await small(p,'#clSheet button'));
  await p.click('#clNo');chk('B6 「まだ分からない」で閉じ、変わらない',!(await vis(p,'#clSheet'))&&(await S(p)).clients[0].closeAsk===1);
  await more(p);await p.click('[data-cd="ask"]');await p.click('#clSheet [data-cl="20"]');await W8(p,200);s=await S(p);chk('B7 20日を選ぶと決まる',s.clients[0].close===20&&!s.clients[0].closeAsk&&!(await cds(p)).some(t=>t.includes('締め日がまだ')));
  await p.click('#undoBtn');await W8(p,200);s=await S(p);chk('B8 取り消すと「まだ」に戻る',s.clients[0].close===31&&s.clients[0].closeAsk===1);
  await c.close();},
async()=>{const st=C20({days:JAN.concat([D('e1','2027-01-25','s2',1,18333,{ot:1.5,otUnit:3333})])});st.clients[0].close=31;st.clients[0].closeAsk=1;const [c,p]=await open({state:st,at:'2027-02-01T19:00:00'});
  await p.click('#hmTodo');await W8(p,200);chk('B9 末日締めのまま請求書を開く（1/1〜1/31）',(await p.locator('#invPeriod option:checked').textContent()).includes('1/1〜1/31'));
  await p.click('#pdfBtn');await W8(p,200);chk('B10 請求書の前に必ず聞く（PDFのボタンは押せない）',await vis(p,'#chkSheet')&&(await T(p,'#chkQ')).includes('締め日')&&await p.locator('#chkGo').isDisabled());
  await p.click('#chkNo');await p.click('#sentBtn');await W8(p,200);chk('B11 「請求済み」も、締め日が決まるまでできない',await vis(p,'#chkSheet')&&await p.locator('#chkGo').isDisabled()&&!(await S(p)).invoices.length);
  await p.click('#chkQ [data-cl="20"]');await W8(p,300);const s=await S(p),t=await T(p,'#invPeriod option:checked').catch(()=>''),pt=await p.locator('#invPeriod option:checked').textContent();
  const sub=8*20000,tot=sub+fl(sub*0.1);
  chk('B12 20日を選ぶと、請求書の期間と額が変わる（1/25の分は次の締めへ。手計算と同じ）',s.clients[0].close===20&&!(await vis(p,'#chkSheet'))&&pt.includes('12/21〜1/20')&&(await p.locator('#invView').innerText()).includes(yen(tot)),[pt,tot]);
  await p.selectOption('#invPeriod','2027-02');await W8(p,200);const s2=fl(18333)+fl(1.5*3333),t2=s2+fl(s2*0.1);chk('B13 次の締めに、残りの1件が入る（端数も1円まで）',(await p.locator('#invView').innerText()).includes(yen(t2)),[t2]);
  await c.close();},
async()=>{const st=C20({days:JAN,began:'2026-01-05'});st.clients[0].close=31;st.clients[0].closeAsk=1;const [c,p]=await open({state:st,at:'2027-02-01T19:00:00'});await p.click('#hmTodo');await W8(p,200);await p.click('#pdfBtn');await W8(p,200);await p.click('#chkQ [data-cl="31"]');await W8(p,200);
  chk('B14 「末日」を選ぶと、そのまま確認が続く',!(await S(p)).clients[0].closeAsk&&await vis(p,'#chkSheet')&&!(await p.locator('#chkGo').isDisabled())&&!(await T(p,'#chkList')).includes('締め日'));
  const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#chkGo')]);chk('B15 PDFができる',!!dl);await c.close();},
// ===== C. ほかの入り口から元請を足したとき =====
async()=>{const [c,p]=await open({state:base({}),at:AT});await p.click('#setBtn');await p.fill('#cName','追加工務店');await p.fill('#cUnit','18000');await p.click('#cAdd');await W8(p,200);let s=await S(p),a=s.clients[1];
  chk('C1 設定で締め日を開かずに足すと「まだ」（だまって末日にしない）',a.close===31&&a.closeAsk===1&&s.clients[0].closeAsk===undefined);
  await p.fill('#cName','二十日建設');await p.fill('#cUnit','18000');await p.evaluate(()=>{document.getElementById('cMore').open=true;});await p.selectOption('#cClose','20');await p.click('#cAdd');await W8(p,200);s=await S(p);chk('C2 選んで足すと、その締め日',s.clients[2].close===20&&!s.clients[2].closeAsk);
  await p.locator('[data-ec="'+a.id+'"]').click();await W8(p);chk('C3 直すとき「まだ分からない」が選ばれている',await p.inputValue('#cClose')==='0');await p.selectOption('#cClose','15');await p.click('#cAdd');await W8(p,200);s=await S(p);chk('C4 設定で選んでも決まる',s.clients[1].close===15&&!s.clients[1].closeAsk);
  await p.locator('[data-ec="c1"]').click();await W8(p);await p.fill('#cName','見本建設（本店）');await p.click('#cAdd');await W8(p,200);s=await S(p);chk('C5 名前だけ直しても、締め日は変わらない',s.clients[0].name==='見本建設（本店）'&&s.clients[0].close===31&&!s.clients[0].closeAsk);
  await p.click('nav [data-v="rec"]');await W8(p);await p.locator('#siteChips .chip,#siteChips button',{hasText:'新しい現場'}).first().click();await W8(p);await p.fill('#nsName','D邸');await p.selectOption('#nsClient',{index:await p.locator('#nsClient option').count()-1});await W8(p);
  if(await vis(p,'#ncName')){chk('C6 現場を足す画面にも、あとで聞くと書く',(await T(p,'#nsNewClient')).includes('請求書を作る前に聞きます'));await p.fill('#ncName','新元請');await p.fill('#ncUnit','19000');await p.click('#nsSave');await W8(p,200);s=await S(p);const n=s.clients.find(x=>x.name==='新元請');chk('C7 現場といっしょに足した元請も「まだ」',!!n&&n.closeAsk===1&&n.close===31,n);}
  else chk('C6 新しい元請の欄が出る',false,await p.locator('#nsClient option').allTextContents());
  await c.close();},
async()=>{const st=base({days:[D('d1','2026-12-01','s1',1,20000)],began:'2026-01-01',clients:[{id:'c1',name:'見本建設',close:31,closeAsk:1,pay:'m1end',unit:20000},{id:'c2',name:'二十日建設',close:20,pay:'m1end',unit:20000}]});const [c,p]=await open({state:st});await p.click('nav [data-v="sum"]');await W8(p,200);await p.evaluate(()=>document.querySelectorAll('details').forEach(d=>d.open=true));await W8(p);
  const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#icsBtn')]);const x=fs.readFileSync(await dl.path(),'utf8').replace(/\r?\n /g,''),ev=x.split('BEGIN:VEVENT').slice(1).filter(e=>/SUMMARY[^\n]*締め日/.test(e)).map(e=>(e.match(/DTSTART[^:]*:(\d{8})/)||[])[1]);
  chk('C8 カレンダーに入る締め日は、決まっている元請の20日だけ（「まだ」の元請の末日は入れない）',ev.length>0&&ev.every(d=>d.slice(6)==='20'),ev);await c.close();},
// ===== D. 締めの途中から使い始めた人 =====
async()=>{const [c,p]=await open({state:C20({days:JAN,began:'2027-01-08'}),at:'2027-01-21T19:00:00'}),n=wdN('2026-12-21','2027-01-07');await more(p);let r=(await cds(p)).find(t=>t.includes('使い始める前の日'))||'';
  chk('D1 12/21〜1/7 の、日曜でない日の数（別に数えた数と同じ）',n===16&&r.includes('12/21から 16日分'),[n,r]);
  await p.click('#hmTodo');await W8(p,200);const bx=await T(p,'#preBox');chk('D2 請求書の画面に、締めの始まり・使い始めた日・抜けている日数',bx.includes('12/21（月） から')&&bx.includes('1/8（金）')&&bx.includes('16日'),bx);
  chk('D3 PDFのボタンより上に出て、印刷には出ない・48px以上',await p.evaluate(()=>{const a=document.getElementById('preBox'),b=document.getElementById('pdfBtn');return a.getBoundingClientRect().top<b.getBoundingClientRect().top&&a.classList.contains('noprint');})&&!(await small(p,'#preBox button')).length&&await over(p)<=0);
  chk('D4 請求書そのものには書かない',!/途中から|記録のない日/.test(await p.locator('#invView').innerText()));
  await p.click('#sentBtn');await W8(p,200);chk('D5 PDFを作らずに「請求済み」を押しても、先に知らせる',await vis(p,'#chkPre')&&!(await S(p)).invoices.length);await p.click('#chkNo');
  await p.click('#pdfBtn');await W8(p,200);chk('D6 送る前の確認のいちばん上にも出る',await vis(p,'#cpreBox')&&(await T(p,'#chkNk')).includes('8人工')&&await p.evaluate(()=>document.getElementById('chkPre').getBoundingClientRect().top<document.getElementById('chkNk').getBoundingClientRect().top));
  await p.click('#cpreGo');await W8(p,300);chk('D7 「前の日を入れる」で、12/21の週の表がその現場で開く',await vis(p,'#weekBox')&&(await T(p,'#wkTitle'))==='12/21〜12/27'&&await p.inputValue('#wkSite')==='s1'&&await vis(p,'#wkPre'));
  chk('D8 表が画面の中に見え、今日の分の「記録する」は引っ込む',await p.evaluate(()=>{const r=document.querySelector('[data-wd="2026-12-21"]').getBoundingClientRect();return r.top>0&&r.bottom<innerHeight-76&&document.getElementById('recBar').classList.contains('away');}));
  await p.click('[data-wd="2026-12-21"][data-wn="1"]');await W8(p);await p.click('[data-wd="2026-12-22"][data-wn="0.5"]');await W8(p);chk('D9 入れるたびに、のこりの日数がへる',(await T(p,'#wkPre')).includes('あと14日'),await T(p,'#wkPre'));
  await p.click('#wkNext');await W8(p);await p.click('[data-wd="2026-12-28"][data-wn="1.5"]');await W8(p);chk('D10 週を送っても、案内はそのまま',(await T(p,'#wkPre')).includes('あと13日')&&await vis(p,'#wkPreOk'));
  await p.click('#wkPreOk');await W8(p,300);const nk=8+1+0.5+1.5,sub=8*20000+20000+10000+30000,tot=sub+fl(sub*.1),iv=await p.locator('#invView').innerText();
  chk('D11 終えると元の請求書に戻り、前の日の分が入った額になる（手計算と同じ）',(await p.locator('#invPeriod option:checked').textContent()).includes('12/21〜1/20')&&iv.includes(yen(tot))&&tot===242000,[tot]);
  chk('D12 もう出ない（請求書の画面・記録の画面）',!(await p.locator('#preBox').count())&&(await S(p)).preOk['c1|2027-01']===1);
  await p.click('#pdfBtn');await W8(p,200);chk('D13 送る前の確認は、合計 '+nk+'人工。前の日のことは聞かない',!(await vis(p,'#chkPre'))&&(await T(p,'#chkNk')).includes(nk+'人工'),await T(p,'#chkNk'));
  const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#chkGo')]);await p.click('#sentBtn');await W8(p,300);const s=await S(p);chk('D14 請求済みの控えも同じ額',!!dl&&s.invoices.length===1&&s.invoices[0].total===tot&&s.invoices[0].sub===sub);
  await p.click('nav [data-v="rec"]');await more(p);r=await cds(p);chk('D15 記録の画面にも出ない',!r.some(t=>t.includes('使い始める前の日')));
  await p.click('#modeList');await W8(p);await p.fill('#recDate','2026-12-28');await p.dispatchEvent('#recDate','change');await W8(p,200);chk('D16 「記録のない日」のお知らせに、使い始める前の日を混ぜない',!(await vis(p,'#recGap')),await T(p,'#recGap'));
  await c.close();},
async()=>{const [c,p]=await open({state:C20({days:JAN,began:'2027-01-08'}),at:'2027-01-21T19:00:00'});await p.click('#hmTodo');await W8(p,200);await p.click('#preNo');await W8(p,200);chk('D17 「働いていない・入れなくてよい」で消える',!(await p.locator('#preBox').count())&&(await S(p)).preOk['c1|2027-01']===1);
  await p.click('#undoBtn');await W8(p,200);chk('D18 取り消すとまた出る',await vis(p,'#preBox')&&!(await S(p)).preOk['c1|2027-01']);
  await p.click('#pdfBtn');await W8(p,200);const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#chkGo')]);chk('D19 知らせたうえで、そのままでもPDFは作れる',!!dl);
  await p.click('#sentBtn');await W8(p,300);chk('D20 一度見たあとは、「請求済み」で二度は聞かない',(await S(p)).invoices.length===1);await W8(p);chk('D21 請求済みの請求書には出ない',!(await p.locator('#preBox').count()));await c.close();},
async()=>{const cases=[['前から使っている人（began が締めの前）',C20({days:JAN,began:'2026-06-01'})],['締めの初日から使い始めた人',C20({days:JAN.concat([D('z','2026-12-21','s1',1,20000)]),began:'2026-12-21'})],['お試しデータ',C20({days:JAN,began:'2027-01-08',demo:1,tour:9})],['休みにした日だけのとき',C20({days:JAN.concat([D('y','2027-01-07','s1',1,20000)]),began:'2027-01-08',offs:Array.from({length:18},(_,i)=>new Date(Date.UTC(2026,11,21+i)).toISOString().slice(0,10))})]];
  for(const [n,st] of cases){const [c,p]=await open({state:st,at:'2027-01-21T19:00:00'});await more(p);const r=await cds(p);await p.click('nav [data-v="inv"]');await W8(p,200);chk('D22 '+n+' には出ない',!r.some(t=>t.includes('使い始める前'))&&!(await p.locator('#preBox').count()),r);await c.close();}},
async()=>{const st=C20({days:JAN.concat([D('q','2027-01-06','s2',1,20000)]),wdays:[W('r1','2027-01-07','s1','w1',1,15000)],began:'2027-01-08'});const [c,p]=await open({state:st,at:'2027-01-21T19:00:00'});await p.click('#hmTodo');await W8(p,200);const n=wdN('2026-12-21','2027-01-07',['2027-01-06','2027-01-07']);chk('D23 ほかの現場・外注さんだけの記録がある日は、数えない',n===14&&(await T(p,'#preBox')).includes('14日'),await T(p,'#preBox'));
  await p.click('#preGo');await W8(p,200);chk('D24 外注さんがいる人には、入れ方も書く',(await T(p,'#wkPre')).includes('外注さんの分は'));await p.click('nav [data-v="exp"]');await p.click('nav [data-v="rec"]');await W8(p,200);chk('D25 ほかの画面へ行ったら、案内は消える',!(await vis(p,'#wkPre'))&&!(await vis(p,'#wkPreOk')));await c.close();},
async()=>{const [c,p]=await open({state:C20({days:[D('a','2026-12-21','s1',1,20000)]}),at:'2026-12-29T19:00:00'});let s=await S(p);await p.click('#qkBtn');await W8(p);await p.click('#qkGo');await W8(p,200);s=await S(p);chk('D26 v29 までのデータは、最初の記録の日を「使い始めた日」にする',s.began==='2026-12-21',s.began);await c.close();
  const [c2,p2]=await open({state:C20({began:undefined,days:[]}),at:'2026-12-29T19:00:00'});await p2.fill('#recDate','2026-12-24');await p2.dispatchEvent('#recDate','change');await W8(p2,200);await p2.click('#recBtn');await W8(p2,300);s=await S(p2);await more(p2);const r=(await cds(p2)).find(t=>t.includes('使い始める前の日'))||'',n=wdN('2026-12-21','2026-12-28',['2026-12-24']);chk('D27 前の日から入れ始めた人にも、ほかの抜けを知らせる',s.days.length===1&&s.began===TD&&r.includes(n+'日分')&&n===6,[s.days,s.began,r,n]);await c2.close();},
// ===== E. v29 のデータ =====
async()=>{if(!fs.existsSync(SP+'/v29.html')||PROTO)return;const [c,p]=await open({old:1});await p.click('#onbDemo');await W8(p,500);if(await p.locator('#mYes').isVisible())await p.click('#mYes');await W8(p,200);
  const m=async()=>{await p.click('nav [data-v="sum"]');await W8(p,200);const y=await T(p,'#dYear');await p.click('nav [data-v="rec"]');await W8(p);return [y,await T(p,'#hmTodoA'),await T(p,'#hmUnpaidA'),await T(p,'#hmWpA')];};
  const v0=await m(),a=await S(p);await p.goto(O+'/');await W8(p,500);const v1=await m(),n=await S(p);chk('E1 v29 のデータがそのまま開け、手残り・未請求・入金待ち・外注の額が変わらない',JSON.stringify(v0)===JSON.stringify(v1)&&/\d/.test(v0.join('')),[v0,v1]);
  chk('E2 記録・請求書・経費・支払い・元請・現場は、1文字も変わらない',['days','wdays','invoices','expenses','wpays','clients','sites','workers'].every(k=>JSON.stringify(a[k])===JSON.stringify(n[k])));
  chk('E3 前の版の元請を「締め日まだ」にしない',n.clients.every(x=>!x.closeAsk));
  const f=SP+'/t41_v29bk.json';fs.writeFileSync(f,JSON.stringify(a));await p.evaluate(()=>localStorage.clear());await p.goto(O+'/');await W8(p,300);await p.fill('#wzName','あ');await p.click('#wzNext');await W8(p);await p.click('#setBtn');await p.evaluate(()=>document.querySelectorAll('#v-set details').forEach(d=>d.open=true));await W8(p);
  await p.locator('input[type=file][accept*="json"]').first().setInputFiles(f);await W8(p,400);for(let i=0;i<3;i++){const y=p.locator('#mYes:visible,#m3Btns button:visible').first();if(await y.count()){await y.click();await W8(p,300);}}const r=await S(p);chk('E4 v29 のバックアップを復元でき、中身が同じ',['days','wdays','invoices','expenses','wpays','clients','sites'].every(k=>JSON.stringify(a[k])===JSON.stringify(r[k])),[a.days.length,r.days.length]);await c.close();},
async()=>{const st=C20({days:JAN,began:'2027-01-08',preOk:{'c1|2027-01':1,bad:2}});st.clients.push({id:'c9',name:'まだ組',close:31,closeAsk:1,pay:'m1end',unit:20000});const [c,p]=await open({state:st,at:'2027-01-21T19:00:00'});await p.click('#setBtn');await p.evaluate(()=>document.querySelectorAll('#v-set details').forEach(d=>d.open=true));await W8(p);
  await p.reload();await W8(p,300);await p.click('nav [data-v="rec"]');await more(p);const r=await cds(p);chk('E5 開き直しても、「まだ」と「入れなくてよい」を覚えている',r.some(t=>t.includes('締め日がまだ')&&t.includes('まだ組'))&&!r.some(t=>t.includes('使い始める前')),r);await c.close();}
];
const run=async i=>{for(;i<secs.length;i+=3){try{await secs[i]();}catch(e){chk('区分'+(i+1)+' 途中で止まらない',false,String(e.message||e).slice(0,400));}}};
await Promise.all([0,1,2].map(run));
chk('Z 画面のエラーなし',!errs.length,errs);LOG.sort((a,b)=>a.slice(4).localeCompare(b.slice(4),'en',{numeric:true}));LOG.forEach(l=>console.log(l));console.log(ok+' OK / '+ng+' NG');await b.close();})();
