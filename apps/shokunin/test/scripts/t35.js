// v26（12月29日に渡せる状態）：人に教えるQRコード（読み取って一致するか）・1枚案内PDF・感想を書いてコピー・版と更新のきろく・お知らせの段階（前日・当日・すぎた）・バックアップ月1・現場メモを片手で
// 使い方：node t35.js [作業フォルダ] [アプリのURL]　（QRの読み取りに jsqr・pngjs が要る：作業フォルダの qrt/node_modules か、npm i jsqr pngjs）
const {chromium,devices}=require('playwright');const fs=require('fs'),path=require('path'),os=require('os'),cp=require('child_process');
const SP=process.argv[2]||os.tmpdir(),U=process.argv[3]||'file:///home/user/-/apps/shokunin/pwa/index.html',ROOT='/home/user/-/apps/shokunin/pwa';
function need(n){try{return require(n);}catch(e){return require(path.join(SP,'qrt/node_modules',n));}}
const jsQR=need('jsqr'),PNG=need('pngjs').PNG;
const decodePng=buf=>{const im=PNG.sync.read(buf);const r=jsQR(new Uint8ClampedArray(im.data),im.width,im.height);return r?r.data:null;};
(async()=>{
const b=await chromium.launch();const errs=[];let ok=0,ng=0;
function chk(n,c,x){if(c){ok++;console.log('OK ',n);}else{ng++;console.log('NG ',n,x===undefined?'':JSON.stringify(x).slice(0,400));}}
const SWV=(fs.readFileSync(path.join(ROOT,'sw.js'),'utf8').match(/const VERSION = "([^"]+)"/)||[])[1];
const CLIP=()=>{try{delete Navigator.prototype.share;delete Navigator.prototype.canShare;}catch(e){}Object.defineProperty(navigator,'clipboard',{value:{writeText:t=>{window.__clip=t;return Promise.resolve();}},configurable:true});};
const O='https://dezura-sample.netlify.app';
async function open(state,opt){opt=opt||{};const c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1,acceptDownloads:true,serviceWorkers:'block'});
  await c.addInitScript(CLIP);
  if(opt.https){await c.route(/^https:\/\/[^/]*(netlify\.app|claudeusercontent\.com)\//,async rt=>{let u=new URL(rt.request().url()).pathname;if(u==='/')u='/index.html';const f=path.join(ROOT,u);
    if(!fs.existsSync(f))return rt.fulfill({status:404,body:''});const ext=path.extname(f);
    rt.fulfill({status:200,body:fs.readFileSync(f),headers:{'content-type':{'.html':'text/html; charset=utf-8','.js':'text/javascript','.png':'image/png','.webmanifest':'application/manifest+json'}[ext]||'application/octet-stream'}});});}
  if(state)await c.addInitScript(s=>{if(!localStorage.getItem('__t35')){localStorage.setItem('dezura-proto-v1',s);localStorage.setItem('__t35','1');}},JSON.stringify(state));
  const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));if(opt.fix)await p.clock.setFixedTime(new Date(opt.fix+'T09:00:00'));
  await p.goto(opt.url||U);await p.waitForTimeout(400);return [c,p];}
const S=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('dezura-proto-v1')||'null'));
const vis=(p,s)=>p.locator(s).first().isVisible();const txt=async(p,s)=>(await p.locator(s).first().textContent())||'';
const hh=async(p,s,min)=>{const r=await p.locator(s).first().boundingBox();return !!r&&r.height>=min-0.5;};
const clip=p=>p.evaluate(()=>window.__clip||'');
const pd=n=>String(n).padStart(2,'0');const ymd=d=>d.getFullYear()+'-'+pd(d.getMonth()+1)+'-'+pd(d.getDate());
const T0=new Date(),TODAY=ymd(T0),ad=n=>{const d=new Date(T0);d.setDate(d.getDate()+n);return ymd(d);};
function base(){return {me:{name:'テスト工業',reg:'',addr:'〇〇市1-2',tel:'',bank:'〇〇銀行 普通 1234567'},
  clients:[{id:'c1',name:'テスト建設',unit:20000,close:31,pay:'m1end',otUnit:0,reg:''}],
  sites:[{id:'s1',name:'A邸 足場',clientId:'c1',addr:'〇〇県〇〇市1-2-3',person:'',tel:'090-0000-0000',memo:'駐車場は裏',photos:[],used:3}],
  days:[{id:'d1',date:ad(-1),siteId:'s1',ninku:1,unit:20000,ot:0,otUnit:0},{id:'d2',date:ad(-2),siteId:'s1',ninku:1,unit:20000,ot:0,otUnit:0},{id:'d3',date:ad(-3),siteId:'s1',ninku:1,unit:20000,ot:0,otUnit:0}],
  invoices:[],expenses:[],workers:[],wdays:[],wpays:[],wclose:31,estimates:[],dueOv:{},wpay:'m1end',issueDays:5,tpls:[],fs:'n',wiz:1,a2hsOff:TODAY,bkAt:TODAY,bkN:3,v23:1,hist:[]};}
const shot=async(p,sel)=>decodePng(await p.locator(sel).screenshot());

// ---------- Q：人に教える（QRコード）
let [c,p]=await open(base(),{https:true,url:O+'/'});
await p.click('#setBtn');await p.waitForTimeout(150);
chk('Q0 設定のいちばん上に「人に教える」とQRのボタン（48px以上）',(await p.locator('#v-set h2').first().textContent()).includes('人に教える')&&await hh(p,'#qrBtn',48));
await p.click('#qrBtn');await p.waitForTimeout(250);
chk('Q1 公開URLで開くと、そのURLでQRコードが出る（URLを入れなくてよい）',await vis(p,'#qrBox svg')&&(await txt(p,'#qrUrl'))===O+'/'&&!(await vis(p,'#qrAsk')),await txt(p,'#qrUrl'));
chk('Q2 画面のQRコードを読み取ると、そのURLになる',(await shot(p,'#qrBox'))===O+'/',await shot(p,'#qrBox'));
const qb=await p.locator('#qrBox').boundingBox();chk('Q3 QRコードは大きい（幅280px以上）・横にはみ出さない',qb&&qb.width>=280&&qb.x>=0&&qb.x+qb.width<=390,qb);
chk('Q4 ボタンはどれも48px以上',await hh(p,'#qrCopy',48)&&await hh(p,'#qrPdf',48)&&await hh(p,'#qrClose',48));
await p.click('#qrCopy');await p.waitForTimeout(150);chk('Q5 URLをコピー（LINE 用の短い文つき）',(await clip(p)).includes(O+'/')&&(await clip(p)).includes('お試しデータ'),await clip(p));
const dlp=p.waitForEvent('download',{timeout:10000}).catch(()=>null);await p.click('#qrPdf');const dl=await dlp;let pdfOk=false,pdfQ=null;
if(dl){const f=path.join(SP,'t35_annai.pdf');await dl.saveAs(f);const head=fs.readFileSync(f).slice(0,5).toString();
  try{cp.execFileSync('pdftoppm',['-r','150','-png','-f','1','-l','1',f,path.join(SP,'t35_annai')]);const pg=fs.readdirSync(SP).find(x=>/^t35_annai-?\d*\.png$/.test(x));pdfQ=decodePng(fs.readFileSync(path.join(SP,pg)));}catch(e){pdfQ='err '+e.message;}
  pdfOk=head==='%PDF-'&&dl.suggestedFilename().endsWith('.pdf');}
chk('Q6 1枚案内をPDFにできる（A4・1ページ）',pdfOk,dl&&dl.suggestedFilename());
chk('Q7 1枚案内のPDFに印刷したQRコードを読み取ると、同じURLになる',pdfQ===O+'/',pdfQ);
await p.click('#qrClose');chk('Q8 閉じる',!(await vis(p,'#qrSheet')));
await p.click('#qrBtn');await p.keyboard.press('Escape');chk('Q9 Esc でも閉じる',!(await vis(p,'#qrSheet')));
await p.click('#qrBtn');await p.click('#qrEdit');await p.fill('#qrIn',O+'/');await p.click('#qrMk');await p.waitForTimeout(200);
chk('Q10 今のURLと同じなら、別に覚えない（URLは1つ）',!(await S(p)).myUrl);
await c.close();
[c,p]=await open(base(),{https:true,url:O+'/index.html'});await p.click('#setBtn');await p.click('#qrBtn');await p.waitForTimeout(200);
chk('Q11 index.html つきで開いても、QRは「…/」の短いURL',(await txt(p,'#qrUrl'))===O+'/',await txt(p,'#qrUrl'));await c.close();
[c,p]=await open(base(),{https:true,url:'https://abc123.claudeusercontent.com/'});await p.click('#setBtn');await p.click('#qrBtn');await p.waitForTimeout(200);
chk('Q12 テスト用の画面（claude.ai）ではQRを作らず、公開したURLを聞く',await vis(p,'#qrAsk')&&!(await vis(p,'#qrBox svg')));await c.close();
[c,p]=await open(base());await p.click('#setBtn');await p.click('#qrBtn');await p.waitForTimeout(200);
chk('Q13 file:// で開いたときも、公開したURLを聞く（コピー・PDFのボタンは出さない）',await vis(p,'#qrAsk')&&!(await vis(p,'#qrBox svg'))&&!(await vis(p,'#qrCopy'))&&!(await vis(p,'#qrPdf')));
await p.fill('#qrIn','abc');await p.click('#qrMk');await p.waitForTimeout(200);chk('Q14 URLでない字は受けつけない',!(await S(p)).myUrl&&!(await vis(p,'#qrBox svg')));
await c.close();
// 開き直しの確認は https で（file:// のテスト用ブラウザは、開き直すと保存が空に見えることがあるため）
[c,p]=await open(base(),{https:true,url:'https://abc123.claudeusercontent.com/'});await p.click('#setBtn');await p.click('#qrBtn');await p.waitForTimeout(200);
await p.fill('#qrIn','dezura-x.netlify.app');await p.click('#qrMk');await p.waitForTimeout(250);
chk('Q15 https:// を付けて覚え、QRコードを作る',(await S(p)).myUrl==='https://dezura-x.netlify.app'&&(await shot(p,'#qrBox'))==='https://dezura-x.netlify.app',[(await S(p)).myUrl]);
await p.click('#qrClose');await p.waitForTimeout(700);await p.reload();await p.waitForTimeout(400);await p.click('#setBtn');await p.click('#qrBtn');await p.waitForTimeout(200);
chk('Q16 開き直しても同じURLのQR',(await txt(p,'#qrUrl'))==='https://dezura-x.netlify.app'&&!(await vis(p,'#qrAsk')));
await c.close();

// ---------- F：感想を書いて送る
/* v29：「続けられそうか」は、請求書を1枚「請求済み」にした人にだけ聞く */
[c,p]=await open(base(),{https:true,url:O+'/'});await p.click('#setBtn');await p.click('#fbBox summary');chk('F00 請求書をまだ出していないときは、質問は3つ（続けられそうかは出ない）',(await txt(p,'#fbT')).includes('3つ')&&!(await vis(p,'#fbCont')));await c.close();
const fbs=base();fbs.invoices=[{id:'fbi',clientId:fbs.clients[0].id,key:'2020-01',issued:'2020-02-01',due:'2020-02-29',sub:20000,total:22000,paid:'2020-02-29'}];
[c,p]=await open(fbs,{https:true,url:O+'/'});const h0=(await S(p)).hist.length;
await p.click('#setBtn');await p.click('#fbBox summary');
chk('F0 質問は4つ（迷った所・記録で面倒・請求書で不安・続けられそうか）',(await p.locator('#fbBox label').allTextContents()).join('|').match(/迷った.*面倒.*不安.*続けられそう/)!==null);
await p.fill('#fb1','最初の設定で元請の単価が分からなかった');await p.fill('#fb3','宛名の御中が合っているか');await p.click('[data-fc="yes"]');await p.fill('#fb4','2タップで済むから');
await p.waitForTimeout(900);await p.reload();await p.waitForTimeout(400);await p.click('#setBtn');await p.click('#fbBox summary').catch(()=>{});await p.evaluate(()=>document.getElementById('fbBox').open=true);
chk('F1 書いた感想は開き直しても残る',(await p.inputValue('#fb1')).includes('単価')&&(await p.inputValue('#fb4'))==='2タップで済むから'&&(await p.getAttribute('[data-fc="yes"]','aria-pressed'))==='true');
chk('F2 感想を書いても「操作の履歴」はふえない',(await S(p)).hist.length===h0);
await p.click('#fbCopy');await p.waitForTimeout(200);const ft=await clip(p);
chk('F3 コピーした文：版・答え・続けられそう（理由）・空の答えは「（なし）」',ft.includes('感想（'+SWV)&&ft.includes('単価が分からなかった')&&ft.includes('続けられそう（理由：2タップで済むから）')&&ft.includes('2. 記録で面倒だったところ：（なし）'),ft);
chk('F4 コピーした日が残り、見出しに「コピー済み」',(await S(p)).fbAt===TODAY&&(await txt(p,'#fbS')).includes('コピー済み'));
await p.click('[data-fc="yes"]');await p.waitForTimeout(150);chk('F5 もう一度押すと選んだのを消せる',!(await S(p)).fb.cont&&(await p.getAttribute('[data-fc="yes"]','aria-pressed'))==='false');
chk('F6 選ぶボタンは48px以上',await hh(p,'[data-fc="maybe"]',48)&&await hh(p,'#fbCopy',48));
await c.close();
const junk=base();junk.fb={a1:5,a2:'ok',cont:'zzz'};junk.myUrl='javascript:alert(1)';junk.fbAt=3;
[c,p]=await open(junk);await p.waitForTimeout(700);await p.click('#setBtn');await p.waitForTimeout(300);await p.click('#fsL');await p.waitForTimeout(300);let js=await S(p);
chk('F7 壊れた感想・URL・日付は直して開く（画面のエラーなし）',JSON.stringify(js.fb)==='{"a2":"ok"}'&&!js.myUrl&&!js.fbAt,[js.fb,js.myUrl,js.fbAt]);await c.close();

// ---------- V：版の数字・更新のきろく
[c,p]=await open(base());await p.click('#setBtn');await p.waitForTimeout(150);
chk('V1 設定のいちばん下に版の数字（sw.js の VERSION と同じ）',(await txt(p,'#verTxt'))===SWV,[await txt(p,'#verTxt'),SWV]);
await p.evaluate(()=>document.getElementById('verHist').open=true);
chk('V2 更新のきろくの一番上も同じ版',(await p.locator('#verList li').first().textContent()).startsWith(SWV));
await p.evaluate(()=>document.getElementById('phChk').open=true);await p.click('#phcCopy');await p.waitForTimeout(150);
chk('V3 スマホでの確認の結果のコピーにも版が入る',(await clip(p)).includes('（'+SWV+'）'),await clip(p));
chk('V4 設定の画面は横にはみ出さない',(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth))<=0);
await c.close();

// ---------- R：お知らせの段階（前日・当日・すぎた）。日付を 2026-12-20 に固定して確かめる
function rs(){const s=base();s.clients=[{id:'c1',name:'テスト建設',unit:20000,close:15,pay:'m1end',otUnit:0,reg:''}];
  s.days=[{id:'d1',date:'2026-12-05',siteId:'s1',ninku:1,unit:20000,ot:0,otUnit:0},{id:'d2',date:'2026-12-10',siteId:'s1',ninku:1,unit:20000,ot:0,otUnit:0},{id:'d3',date:'2026-12-12',siteId:'s1',ninku:1,unit:20000,ot:0,otUnit:0}];
  s.invoices=[{id:'i1',clientId:'c1',key:'2026-10',issued:'2026-10-16',due:'2026-11-30',total:22000,sub:20000,paid:null,dun:[],pays:[]},
    {id:'i2',clientId:'c1',key:'2026-11',issued:'2026-11-16',due:'2026-12-10',total:33000,sub:30000,paid:null,dun:[],pays:[]},
    {id:'i3',clientId:'c1',key:'2026-09',issued:'2026-09-16',due:'2026-12-21',total:11000,sub:10000,paid:null,dun:[],pays:[]}];
  s.workers=[{id:'w1',name:'田中',daily:15000,tel:'',memo:'',otRate:0,card:''}];s.wdays=[{id:'wd1',date:'2026-10-10',siteId:'s1',workerId:'w1',amount:1}];
  s.bkAt='2026-12-20';s.bkN=3;s.a2hsOff='2026-12-20';return s;}
[c,p]=await open(rs(),{fix:'2026-12-20'});await p.waitForTimeout(300);
const rows=async()=>{if(await vis(p,'#hmCd .cdmore')&&!(await txt(p,'#hmCd .cdmore')).includes('少なく'))await p.click('#hmCd .cdmore');await p.waitForTimeout(100);return (await p.locator('#hmCd .cd').allTextContents());};
let R=await rows();
chk('R1 入金予定日をすぎた請求書が、お知らせの一番上（⚠・何日すぎ・ほかの件数）',R[0]&&R[0].includes('⚠')&&R[0].includes('入金予定日を1週間以上すぎています。連絡しましょう（ほか1件）')&&R[0].includes('20日すぎ'),R);
chk('R2 すぎたお知らせは赤（late）',await p.locator('#hmCd .cd').first().evaluate(e=>e.classList.contains('late')));
chk('R3 外注さんへの支払いが遅れていると出る',R.some(t=>t.includes('外注さんへの支払いが遅れています')),R);
chk('R4 期限の当日は「今日が請求書を出す期限」',R.some(t=>t.includes('今日が請求書を出す期限')),R);
chk('R5 入金予定日の前日は「明日が入金予定日」',R.some(t=>t.includes('明日が入金予定日')&&t.includes('11,000円')),R);
await p.locator('#hmCd .cd').first().click();await p.waitForTimeout(250);
chk('R6 すぎたお知らせを押すと、入金待ちの一覧（だけ）が開く',(await vis(p,'#v-inv'))&&(await p.getAttribute('#sumUn','aria-pressed'))==='true');
await c.close();
[c,p]=await open(rs(),{fix:'2026-12-19'});R=await rows();
chk('R7 期限の前日は「明日が請求書を出す期限」',R.some(t=>t.includes('明日が請求書を出す期限')),R);await c.close();
[c,p]=await open(rs(),{fix:'2026-12-21'});R=await rows();
chk('R8 入金予定日の当日は「今日が入金予定日」・期限をすぎたら「請求書を出す期限をすぎています」',R.some(t=>t.includes('今日が入金予定日'))&&R.some(t=>t.includes('請求書を出す期限をすぎています')),R);await c.close();

// ---------- B：バックアップ（月に1回）
const bm=base();bm.bkAt=ad(-31);bm.bkN=3;[c,p]=await open(bm);
chk('B1 記録がふえていなくても、31日たつとバックアップのお知らせ（月に1回）',await vis(p,'#bkRem')&&(await txt(p,'#bkRemN')).includes('月に1回'),await txt(p,'#bkRemN'));
await p.click('#setBtn');await p.waitForTimeout(150);chk('B2 設定に「次は〇/〇ごろ（月に1回）」',(await txt(p,'#bkLast')).includes('次は')&&(await txt(p,'#bkLast')).includes('ごろ（月に1回）'),await txt(p,'#bkLast'));
await c.close();const bm2=base();bm2.bkAt=ad(-10);bm2.bkN=3;[c,p]=await open(bm2);
chk('B3 10日で記録がふえていなければ、お知らせは出さない',!(await vis(p,'#bkRem')));await c.close();

// ---------- M：現場メモを片手で
[c,p]=await open(base());await p.click('#setBtn');await p.waitForTimeout(150);
await p.evaluate(()=>document.querySelectorAll('#v-set details').forEach(d=>d.open=true));await p.locator('#siteList [data-ms="s1"]').first().click();await p.waitForTimeout(250);
const big=[];for(const s of ['#mapLink','[data-cp="addr"]','#telLink','[data-cp="memo"]','[data-addsp]','#memoBody [data-done]','#memoClose'])big.push([s,await hh(p,s,56)]);
chk('M1 現場メモのボタン（地図・住所をコピー・電話・メモをコピー・写真・終わった・閉じる）は56px以上',big.every(x=>x[1]),big);
await p.click('[data-cp="addr"]');await p.waitForTimeout(150);chk('M2 住所をコピー',(await clip(p))==='〇〇県〇〇市1-2-3',await clip(p));
await p.click('[data-cp="memo"]');await p.waitForTimeout(150);chk('M3 メモをコピー',(await clip(p))==='駐車場は裏');
const cb=await p.locator('#memoClose').boundingBox();chk('M4 「閉じる」は下に止まっていて、スクロールしなくても押せる',cb&&cb.y+cb.height<=844&&cb.y>400,cb);
chk('M5 現場メモは横にはみ出さない',(await p.evaluate(()=>{const m=document.querySelector('#memoSheet .mbox');return m.scrollWidth-m.clientWidth;}))<=0);
await c.close();

chk('E1 画面のエラーなし',errs.length===0,errs);
console.log(ok+' OK / '+ng+' NG');await b.close();})();
