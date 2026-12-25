// v25 究極形態：お試しデータ→自分のデータ・混ざらない・バックアップを自分あてに送る・スマホでの確認表・最初の1週間のカレンダー案内・録音できないとき・さがして0件・最後の行まで見える
// 使い方：node t34.js [作業フォルダ] [アプリのURL]
const {chromium,devices}=require('playwright');(async()=>{
const fs=require('fs');let U=process.argv[3]||'file:///home/user/-/apps/shokunin/pwa/index.html';
// file:// だと、保存した直後の開き直しで古い中身が読まれることがある（ブラウザの都合）。本番と同じ https の形で開く（通信はせず、手元のファイルを返す）
const URL0=U,HO='https://dezura-sample.netlify.app';if(U.startsWith('file://'))U=HO+'/index.html';
const viaHttps=async c=>{if(!URL0.startsWith('file://'))return;const pt=require('path'),dir=pt.dirname(decodeURIComponent(URL0.slice(7))),f0=pt.basename(URL0);await c.route(HO+'/**',rt=>{let n=new URL(rt.request().url()).pathname.slice(1);if(!n||n==='index.html')n=f0;const f=pt.join(dir,n);if(!fs.existsSync(f))return rt.fulfill({status:404,body:''});
  rt.fulfill({status:200,body:fs.readFileSync(f),headers:{'content-type':{'.html':'text/html; charset=utf-8','.js':'text/javascript','.png':'image/png'}[pt.extname(f)]||'application/octet-stream'}});});};
const b=await chromium.launch();const errs=[];let ok=0,ng=0;
function chk(n,c,x){if(c){ok++;console.log('OK ',n);}else{ng++;console.log('NG ',n,x===undefined?'':JSON.stringify(x).slice(0,500));}}
const NOSHARE=()=>{try{delete Navigator.prototype.share;delete Navigator.prototype.canShare;}catch(e){}navigator.share=undefined;navigator.canShare=undefined;};
async function open(state,opt){opt=opt||{};const c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1,acceptDownloads:true,serviceWorkers:'block'});await viaHttps(c);
  await c.addInitScript(opt.init||NOSHARE);
  if(state)await c.addInitScript(a=>{if(!sessionStorage.getItem('__init')&&!localStorage.getItem('dezura-proto-v1')){localStorage.setItem('dezura-proto-v1',a.s);if(a.prev)localStorage.setItem('dezura-proto-v1-prev',a.prev);sessionStorage.setItem('__init','1');}},{s:JSON.stringify(state),prev:opt.prev?JSON.stringify(opt.prev):null});
  const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(U);await p.waitForTimeout(350);return [c,p];}
const vis=(p,s)=>p.locator(s).first().isVisible();const txt=async(p,s)=>(await p.locator(s).first().textContent())||'';
const S=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('dezura-proto-v1')||'null'));
const PV=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('dezura-proto-v1-prev')||'null'));
const h48=async(p,s)=>{const r=await p.locator(s).first().boundingBox();return !!r&&r.height>=47.5;};
const pd=n=>String(n).padStart(2,'0');const ymd=d=>d.getFullYear()+'-'+pd(d.getMonth()+1)+'-'+pd(d.getDate());
const T0=new Date();const TODAY=ymd(T0);const ad=n=>{const d=new Date(T0);d.setDate(d.getDate()+n);return ymd(d);};
const m3=async(p,t)=>{await p.locator('#m3Btns button',{hasText:t}).first().click();await p.waitForTimeout(200);};
const over=p=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
function base(){return {me:{name:'テスト工業',reg:'',addr:'〇〇市1-2',tel:'',bank:''},
  clients:[{id:'c1',name:'テスト建設',unit:20000,close:31,pay:'m1end',otUnit:0,reg:''}],
  sites:[{id:'s1',name:'A邸 足場',clientId:'c1',addr:'',person:'',tel:'',memo:'',photos:[],used:3},{id:'s2',name:'B邸 解体',clientId:'c1',addr:'',person:'',tel:'',memo:'',photos:[],used:2}],
  days:[{id:'d1',date:ad(-1),siteId:'s1',ninku:1,unit:20000,ot:0,otUnit:0},{id:'d2',date:ad(-2),siteId:'s2',ninku:1,unit:20000,ot:0,otUnit:0}],
  invoices:[],expenses:[{id:'e1',date:TODAY,cat:'材料',amount:1100,memo:'ビス',siteId:'s1',shop:'見本ホームセンター',pay:'現金',photo:''}],
  workers:[{id:'w1',name:'田中',daily:15000,tel:'',memo:'',otRate:0,card:''}],
  wdays:[],wpays:[],wclose:31,estimates:[],dueOv:{},wpay:'m1end',issueDays:5,tpls:[],fs:'l',wiz:1,a2hsOff:TODAY,bkAt:TODAY,bkN:99,calAt:TODAY};}
let c,p,st,pv;

// ===== D お試しデータ → 自分のデータで始める（混ざらない） =====
[c,p]=await open(null);
chk('D1 はじめは、お試しの帯は出ない',!(await vis(p,'#demoBar')));
await p.click('#onbDemo');await p.waitForTimeout(500);if(await p.locator('#trX').isVisible())await p.click('#trX');
chk('D2 お試しデータを出すと、上に「お試しデータを表示中」',await vis(p,'#demoBar')&&(await txt(p,'#demoBar')).includes('お試しデータを表示中')&&(await txt(p,'#demoTxt')).includes('架空'));
chk('D3 「自分のデータで始める」ボタン（48px以上）',(await txt(p,'#demoEnd'))==='自分のデータで始める'&&await h48(p,'#demoEnd'));
for(const v of ['sum','inv','exp']){await p.click('nav [data-v="'+v+'"]');await p.waitForTimeout(200);}
chk('D4 どの画面でも帯が見える（経費の画面）',await vis(p,'#demoBar'));
await p.click('nav [data-v="inv"]');await p.waitForTimeout(300);
chk('D5 お試しデータの請求書に「お試しデータ（架空）・送らないでください」',(await txt(p,'#invView')).includes('お試しデータ（架空）・送らないでください'));
await p.click('nav [data-v="sum"]');await p.waitForTimeout(200);await p.click('#dWp');await p.waitForTimeout(300);
await p.locator('#wpList [data-pm]').first().click();await p.waitForTimeout(300);
chk('D6 支払明細書にも「お試しデータ（架空）」',(await txt(p,'#pmView')).includes('お試しデータ（架空）'));
await p.evaluate(()=>{const s=document.getElementById('pmSheet');if(s)s.hidden=true;});
st=await S(p);chk('D7 まだ記録していなければ「混ざっている」は出ない',st.demo===1&&!st.demoMix&&!(await p.locator('#demoBar.mixed').count()));
await p.click('nav [data-v="exp"]');await p.waitForTimeout(200);
await p.fill('#eAmt','2200');await p.locator('#eCats [data-cat]').first().click();await p.waitForTimeout(100);await p.click('#eAdd');await p.waitForTimeout(300);
st=await S(p);
chk('D8 お試しの中で記録すると、帯が「練習用・混ざっている」に変わる',st.demoMix===1&&await p.locator('#demoBar.mixed').count()===1&&(await txt(p,'#demoTxt')).includes('練習用'),await txt(p,'#demoTxt'));
await p.click('#demoEnd');await p.waitForTimeout(200);
chk('D9 押すと「お試しデータを消して始める／もう少しお試しを見る」',(await txt(p,'#m3Msg')).includes('お試しデータを消して')&&await p.locator('#m3Btns button').count()===2);
await m3(p,'もう少しお試しを見る');st=await S(p);
chk('D10 「もう少し見る」なら何も変わらない',st.demo===1&&st.days.length>0);
await p.click('#demoEnd');await p.waitForTimeout(200);await m3(p,'お試しデータを消して始める');await p.waitForTimeout(300);st=await S(p);
chk('D11 消して始めると、お試しの記録はひとつも残らない',!st.demo&&st.days.length===0&&st.clients.length===0&&st.expenses.length===0&&st.invoices.length===0&&st.wdays.length===0&&!st.me.name);
chk('D12 はじめの設定が開き、帯は消える',await vis(p,'#wizSheet')&&!(await vis(p,'#demoBar')));
chk('D13 横にはみ出さない',await over(p)<=1);
await c.close();

// 自分のデータがあるときにお試しを見る → とっておいて、あとで戻る
[c,p]=await open(base());
await p.click('#setBtn');await p.evaluate(()=>{document.getElementById('setMore').open=true;});await p.click('#demoBtn');await p.waitForTimeout(150);
chk('D14 自分のデータがあると「とっておいて、お試しデータを表示しますか？」',await vis(p,'#modal')&&(await txt(p,'#mMsg')).includes('とっておいて')&&(await txt(p,'#mMsg')).includes('出面 2件'));
await p.click('#mYes');await p.waitForTimeout(400);st=await S(p);pv=await PV(p);
chk('D15 お試しを出し、自分のデータは別にとっておく',st.demo===1&&pv&&pv.why==='demo'&&pv.s.days.length===2&&pv.s.me.name==='テスト工業');
chk('D16 帯のボタンは「自分のデータに戻る」',(await txt(p,'#demoEnd'))==='自分のデータに戻る');
// お試しのあいだにバックアップから戻しても、とっておいた自分のデータは消えない
const F=base();F.days=[F.days[0]];F.me.name='ファイル工業';
await p.click('#setBtn');await p.evaluate(()=>{document.getElementById('bkTxtBox').open=true;document.getElementById('bkBox').hidden=false;});await p.fill('#bkText',JSON.stringify(F));await p.click('#pasteBtn');await p.waitForTimeout(150);
chk('D17 お試しのときの「戻す前の確認」は「お試しデータは消えます」',(await txt(p,'#m3Msg')).includes('お試しデータなので'));
await m3(p,'やめる');
await c.close();
// 30日たっても、お試しの前にとっておいた自分のデータは消えない
{const demo=base();demo.demo=1;demo.me.name='山田足場（お試し）';demo.days=[demo.days[0]];
 const real=base();real.days.push({id:'d3',date:ad(-3),siteId:'s1',ninku:1,unit:20000,ot:0,otUnit:0});
 [c,p]=await open(demo,{prev:{at:new Date(Date.now()-30*864e5).toISOString(),s:real,why:'demo'}});
 chk('D18 30日前にとっておいた分も「自分のデータに戻る」',(await txt(p,'#demoEnd'))==='自分のデータに戻る');
 await p.click('#demoEnd');await p.waitForTimeout(200);
 chk('D19 戻る前に件数を見せる（出面 3件）',(await txt(p,'#m3Msg')).includes('出面 3件'));
 await m3(p,'自分のデータに戻る');await p.waitForTimeout(400);st=await S(p);pv=await PV(p);
 chk('D20 自分のデータに戻る（お試しは残らない・とっておいた分は片づく）',st.demo===0&&st.days.length===3&&st.me.name==='テスト工業'&&!pv&&!(await vis(p,'#demoBar')));
 await c.close();}

// ===== B バックアップ：作る → 自分あてに送る／保存する =====
{const s=base();s.bkAt=ad(-3);s.bkN=1;
 [c,p]=await open(s);await p.click('#setBtn');await p.waitForTimeout(150);
 chk('B1 ボタンは「バックアップを取って、自分あてに送る」',(await txt(p,'#expBtn')).includes('自分あてに送る')&&await h48(p,'#expBtn'));
 chk('B2 設定に「3日間バックアップしていません」',(await txt(p,'#bkLast')).includes('3日間バックアップしていません'));
 await p.click('#expBtn');await p.waitForTimeout(200);st=await S(p);
 chk('B3 押すとファイルを作り「自分あてに送る」「このスマホに保存する」が出る（48px以上）',await vis(p,'#bkSend')&&await vis(p,'#bkSave')&&await h48(p,'#bkSend')&&await h48(p,'#bkSave'));
 chk('B4 中身の件数を見せる',(await txt(p,'#bkInfo2')).includes('出面 2件')&&(await txt(p,'#bkInfo2')).includes('経費 1件'));
 chk('B5 作っただけでは「バックアップした」にしない',st.bkAt===ad(-3));
 chk('B6 「人には送らないでください」と送り方（自分のメール・LINE の Keepメモ）',(await txt(p,'#bkBox')).includes('人には送らないでください')&&(await txt(p,'#bkHow')).includes('Keepメモ')&&(await txt(p,'#bkHow')).includes('自分の'));
 const [d]=await Promise.all([p.waitForEvent('download',{timeout:5000}),p.click('#bkSend')]);await p.waitForTimeout(300);st=await S(p);
 chk('B7 送り先を選べないスマホでは、保存して送り方を開く',/^dezura-backup-\d{4}-\d{2}-\d{2}\.json$/.test(d.suggestedFilename())&&st.bkAt===TODAY&&st.bkVia==='save'&&await p.evaluate(()=>document.getElementById('bkHow').open),d.suggestedFilename());
 chk('B8 保存したと出る・自分あてにも送ると安心',(await txt(p,'#bkDone')).includes('保存しました')&&(await txt(p,'#bkDone')).includes('自分あて'));
 chk('B9 前回のバックアップに「このスマホに保存」',(await txt(p,'#bkLast')).includes('今日バックアップしました')&&(await txt(p,'#bkLast')).includes('このスマホに保存'));
 await c.close();}
{const s=base();s.bkAt=ad(-3);
 [c,p]=await open(s,{init:()=>{navigator.canShare=d=>!!(d&&d.files&&d.files.length);navigator.share=async d=>{const f=d.files[0];window.__sh={n:f.name,t:f.type,title:d.title,j:await f.text()};};}});
 await p.click('#setBtn');await p.click('#expBtn');await p.waitForTimeout(200);await p.click('#bkSend');await p.waitForTimeout(500);
 const sh=await p.evaluate(()=>window.__sh);st=await S(p);let bj=null;try{bj=JSON.parse(sh.j);}catch(e){}
 chk('B10 送れるスマホでは、共有の画面にバックアップのファイルを渡す',!!sh&&/^dezura-backup-.*\.json$/.test(sh.n)&&sh.t==='application/json'&&sh.title.includes('自分あて'),sh&&{n:sh.n,t:sh.t});
 chk('B11 渡したファイルで戻せる中身（出面2件・経費1件）',!!bj&&bj.days.length===2&&bj.expenses.length===1);
 chk('B12 送ったら「自分あてに送りました」・前回に「自分あてに送った」',st.bkVia==='send'&&st.bkAt===TODAY&&(await txt(p,'#bkDone')).includes('自分あてに送りました')&&(await txt(p,'#bkLast')).includes('自分あてに送った'));
 await c.close();}
{const s=base();s.bkAt=ad(-3);
 [c,p]=await open(s,{init:()=>{navigator.canShare=()=>true;navigator.share=()=>Promise.reject(new DOMException('やめた','AbortError'));}});
 let dl=0;p.on('download',()=>dl++);
 await p.click('#setBtn');await p.click('#expBtn');await p.waitForTimeout(200);await p.click('#bkSend');await p.waitForTimeout(700);st=await S(p);
 chk('B13 送る画面で「やめた」ときは、バックアップしたことにしない',st.bkAt===ad(-3)&&!st.bkVia&&dl===0&&!(await vis(p,'#bkDone')));
 await c.close();}

// ===== P 本物のスマホでの確認（できた／できなかった／分からない） =====
{const s=base();s.phc={off:'yes',sun:'ok'};
 [c,p]=await open(s,{init:()=>{try{delete Navigator.prototype.share;}catch(e){}Object.defineProperty(navigator,'clipboard',{value:{writeText:t=>{window.__clip=t;return Promise.resolve();}},configurable:true});}});
 await p.click('#setBtn');await p.waitForTimeout(150);
 chk('P1 設定に「本物のスマホでの確認（8つ・5分）」',(await txt(p,'#phChk summary')).includes('本物のスマホでの確認（8つ・5分）'));
 chk('P2 前の結果の変な値は読み捨てる（できた 1／8）',(await txt(p,'#phcS')).includes('できた 1／8'),await txt(p,'#phcS'));
 await p.click('#phChk summary');await p.waitForTimeout(150);
 const n=await p.locator('#phcList .phc-i').count(),nb=await p.locator('#phcList [data-phc]').count();
 const minH=await p.evaluate(()=>Math.min(...[...document.querySelectorAll('#phcList [data-phc]')].map(e=>e.getBoundingClientRect().height)));
 chk('P3 8つ・それぞれ3つのボタン（48px以上）',n===8&&nb===24&&minH>=47.5,{n,nb,minH});
 const all=await txt(p,'#phcList');
 chk('P4 指示の8項目がそろう（電波なし・PDF・zip・カレンダー・写真・声・屋外・バックアップ）',['電波なし','LINE','Excel','前の日と当日','開き直しても','iOS の版','晴れた日の外','戻す前の確認'].every(w=>all.includes(w)));
 await p.click('[data-phc="off"][data-v="ok"]');await p.click('[data-phc="pdf"][data-v="ng"]');await p.click('[data-phc="voice"][data-v="un"]');await p.waitForTimeout(150);st=await S(p);
 chk('P5 押した結果を残す',st.phc.off==='ok'&&st.phc.pdf==='ng'&&st.phc.voice==='un'&&st.phc.sun==='ok'&&!('yes' in st.phc));
 chk('P6 まとめ「できた 2・できなかった 1・分からない 1・まだ 4」',(await txt(p,'#phcSum'))==='できた 2・できなかった 1・分からない 1・まだ 4',await txt(p,'#phcSum'));
 chk('P7 押したボタンが分かる（aria-pressed）',(await p.getAttribute('[data-phc="pdf"][data-v="ng"]','aria-pressed'))==='true'&&(await p.getAttribute('[data-phc="pdf"][data-v="ok"]','aria-pressed'))==='false');
 chk('P8 閉じていても「⚠ できなかった 1」が見える',(await txt(p,'#phcS')).includes('⚠ できなかった 1'));
 await p.click('[data-phc="off"][data-v="ok"]');await p.waitForTimeout(100);st=await S(p);
 chk('P9 もう一度押すと消せる',!('off' in st.phc));
 await p.click('#phcCopy');await p.waitForTimeout(150);const clip=await p.evaluate(()=>window.__clip||'');
 chk('P10 結果をコピー（LINE で知らせる用）',clip.includes('スマホでの確認')&&clip.includes('機種：')&&clip.includes('1. 電波なしで開く：まだ')&&clip.includes('2. 請求書のPDFを LINE で送る：できなかった')&&clip.includes('8. 晴れた外での見やすさ：できた'),clip);
 chk('P11 コピーに元請・金額・名前は入らない',!/テスト建設|テスト工業|円/.test(clip));
 await p.reload();await p.waitForTimeout(350);st=await S(p);
 chk('P12 開き直しても残る',st.phc.pdf==='ng'&&st.phc.voice==='un');
 await c.close();}

// ===== C 最初の1週間：カレンダーに入れる案内 =====
{const s=base();delete s.calAt;s.days=[{id:'d1',date:TODAY,siteId:'s1',ninku:1,unit:20000,ot:0,otUnit:0}];
 [c,p]=await open(s);
 chk('C1 はじめの1週間は、記録の画面に「カレンダーに入れましょう」',await vis(p,'#calTip')&&(await txt(p,'#calTip')).includes('閉じているあいだはお知らせできません')&&await h48(p,'#calTipGo'));
 await p.click('#calTipLater');await p.waitForTimeout(200);st=await S(p);
 chk('C2 「あとで」で消える（3日後にもう一度）',!(await vis(p,'#calTip'))&&st.calOff===TODAY&&(await txt(p,'#toast')).includes('3日後'));
 await c.close();
 const s2=base();delete s2.calAt;s2.calOff=ad(-4);s2.days=[{id:'d1',date:ad(-2),siteId:'s1',ninku:1,unit:20000,ot:0,otUnit:0}];
 [c,p]=await open(s2);
 chk('C3 3日たつと、もう一度出る',await vis(p,'#calTip'));
 const [d]=await Promise.all([p.waitForEvent('download',{timeout:5000}),p.click('#calTipGo')]);await p.waitForTimeout(200);st=await S(p);
 chk('C4 押すとカレンダーのファイルを作り、もう出ない',d.suggestedFilename()==='dezura-yotei.ics'&&st.calAt===TODAY&&!(await vis(p,'#calTip')));
 await c.close();
 const s3=base();delete s3.calAt;s3.days=[{id:'d1',date:ad(-10),siteId:'s1',ninku:1,unit:20000,ot:0,otUnit:0}];
 [c,p]=await open(s3);chk('C5 最初の記録から1週間をすぎたら出さない',!(await vis(p,'#calTip')));await c.close();
 const s4=base();delete s4.calAt;s4.demo=1;s4.days=[{id:'d1',date:TODAY,siteId:'s1',ninku:1,unit:20000,ot:0,otUnit:0}];
 [c,p]=await open(s4);chk('C6 お試しデータのときは出さない',!(await vis(p,'#calTip')));await c.close();
 const s5=base();delete s5.calAt;delete s5.bkAt;s5.bkN=0;s5.days=[0,1,2,3,4].map(i=>({id:'k'+i,date:ad(-i),siteId:'s1',ninku:1,unit:20000,ot:0,otUnit:0}));
 [c,p]=await open(s5);chk('C7 バックアップのお知らせが出ているときは、そちらを先に（1つずつ）',await vis(p,'#bkRem')&&!(await vis(p,'#calTip')));await c.close();}

// ===== V 録音できないスマホ =====
{[c,p]=await open(base(),{init:()=>{try{delete Navigator.prototype.share;}catch(e){}try{delete window.MediaRecorder;}catch(e){}window.MediaRecorder=undefined;}});
 await p.click('#setBtn');await p.waitForTimeout(100);await p.click('#siteList [data-ms="s1"]');await p.waitForTimeout(200);
 chk('V1 録音できないときは、iPhone の版のことと文字のメモを案内',(await txt(p,'#memoBody')).includes('iOS の版によって録音できない')&&(await txt(p,'#memoBody')).includes('文字のメモ'));
 await c.close();}

// ===== Q さがして0件のとき・L 最後の行まで見える =====
{const s=base();s.days.push({id:'d9',date:ad(-40),siteId:'s1',ninku:1,unit:20000,ot:0,otUnit:0});
 [c,p]=await open(s);
 await p.click('nav [data-v="inv"]');await p.waitForTimeout(200);await p.evaluate(()=>{document.getElementById('fList').open=true;});await p.fill('#sumQ','zzzz');await p.waitForTimeout(200);
 chk('Q1 請求書の一覧で0件：恋太郎と「字を短く…」',await vis(p,'#sumList .qnone')&&await p.locator('#sumList .qnone img.koi').count()===1&&(await txt(p,'#sumList .qnone')).includes('見つかりませんでした')&&(await txt(p,'#sumList .qnone')).includes('字を短く'));
 await p.click('nav [data-v="exp"]');await p.waitForTimeout(200);await p.fill('#expQ','zzzz');await p.waitForTimeout(250);
 chk('Q2 経費で0件：恋太郎と次にすること',await p.locator('#expList .qnone img.koi').count()===1&&(await txt(p,'#expList')).includes('さがす枠の文字を消す'));
 await p.fill('#expQ','');await p.waitForTimeout(150);
 const css=await p.evaluate(()=>[...document.querySelectorAll('style')].map(s=>s.textContent).join(''));
 chk('L1 下のナビと本体の下に safe-area（iPhone の下の線）の余白',css.includes('padding-bottom:env(safe-area-inset-bottom)')&&css.includes('calc(76px + env(safe-area-inset-bottom))'));
 const bad=[];
 for(const v of ['rec','sum','inv','exp','set']){
   if(v==='set')await p.click('#setBtn');else await p.click('nav [data-v="'+v+'"]');await p.waitForTimeout(250);
   if(v==='sum')await p.evaluate(()=>document.querySelectorAll('#v-sum details.fold').forEach(d=>d.open=true));
   await p.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));await p.waitForTimeout(250);
   const r=await p.evaluate(v=>{const sec=document.getElementById('v-'+v);let maxB=0;sec.querySelectorAll('*').forEach(e=>{if(!e.offsetParent)return;const dd=e.closest('details');if(dd&&!dd.open&&!e.closest('summary'))return;const b=e.getBoundingClientRect();if(b.height>0)maxB=Math.max(maxB,b.bottom);});
     const nav=document.querySelector('nav').getBoundingClientRect().top,rb=document.getElementById('recBar'),rt=rb&&rb.offsetParent&&v==='rec'?rb.getBoundingClientRect().top:1e9;return {maxB:Math.round(maxB),lim:Math.round(Math.min(nav,rt))};},v);
   if(r.maxB>r.lim+1)bad.push([v,r]);}
 chk('L2 どの画面も、いちばん下までスクロールすると最後の行が下のボタンに隠れない（記録・集計・請求書・経費・設定）',bad.length===0,bad);
 await c.close();}

chk('E1 画面のエラーなし',errs.length===0,errs);
console.log('\n'+ok+' OK / '+ng+' NG');await b.close();})();
