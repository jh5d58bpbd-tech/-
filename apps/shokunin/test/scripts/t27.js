// v21 直すと効く3つ＋完全体化（年・バックアップのお知らせ・二重記録・外注チップ・1タップ・抜け・現場の状態・声のメモ・はじめの設定・設定・復元の取り消し）
const {chromium,devices}=require('playwright');const fs=require('fs');(async()=>{
const SP=process.argv[2];let U=process.argv[3]||'file:///home/user/-/apps/shokunin/pwa/index.html';
// file:// だと、保存した直後の開き直しで古い中身が読まれることがある（ブラウザの都合）。本番と同じ https の形で開く（通信はせず、手元のファイルを返す）
const URL0=U,HO='https://dezura-sample.netlify.app';if(U.startsWith('file://'))U=HO+'/index.html';
const viaHttps=async c=>{if(!URL0.startsWith('file://'))return;const pt=require('path'),dir=pt.dirname(decodeURIComponent(URL0.slice(7))),f0=pt.basename(URL0);await c.route(HO+'/**',rt=>{let n=new URL(rt.request().url()).pathname.slice(1);if(!n||n==='index.html')n=f0;const f=pt.join(dir,n);if(!fs.existsSync(f))return rt.fulfill({status:404,body:''});
  rt.fulfill({status:200,body:fs.readFileSync(f),headers:{'content-type':{'.html':'text/html; charset=utf-8','.js':'text/javascript','.png':'image/png'}[pt.extname(f)]||'application/octet-stream'}});});};
const b=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']});const errs=[];const recGo=async p=>{await p.evaluate(()=>document.getElementById('recForm').scrollIntoView());await p.waitForTimeout(80);await p.click('#recBtn');};
let ok=0,ng=0;
function chk(n,c,x){if(c){ok++;console.log('OK ',n);}else{ng++;console.log('NG ',n,x===undefined?'':JSON.stringify(x).slice(0,400));}}
const K='dezura-proto-v1';
async function open(state,dev){const c=await b.newContext({...(dev||devices['iPhone 13']),deviceScaleFactor:1,serviceWorkers:'block'});await viaHttps(c);
  if(state)await c.addInitScript(s=>{if(!sessionStorage.getItem('__init')&&!localStorage.getItem('dezura-proto-v1')){localStorage.setItem('dezura-proto-v1',s);sessionStorage.setItem('__init','1');}},JSON.stringify(state));
  const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(U);await p.waitForTimeout(350);return [c,p];}
const vis=(p,s)=>p.locator(s).first().isVisible();const txt=async(p,s)=>(await p.locator(s).first().textContent())||'';
const S=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('dezura-proto-v1')||'null'));
const put=async(p,f,a)=>{await p.waitForTimeout(600);return p.evaluate(f,a);};
const pd=n=>String(n).padStart(2,'0');const ymd=d=>d.getFullYear()+'-'+pd(d.getMonth()+1)+'-'+pd(d.getDate());
const T0=new Date();const TODAY=ymd(T0);const ad=n=>{const d=new Date(T0);d.setDate(d.getDate()+n);return ymd(d);};
const Y=T0.getFullYear();
const over=p=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
const h48=async(p,s)=>{const bb=await p.locator(s).first().boundingBox();return bb&&bb.height>=47.5;};
const undo=async p=>{await p.click('#undoBtn');await p.waitForTimeout(150);};
function base(){return {me:{name:'テスト工業',reg:'',addr:'',tel:'',bank:''},
  clients:[{id:'c1',name:'テスト建設',unit:20000,close:31,pay:'m1end',otUnit:0,reg:''}],
  sites:[{id:'s1',name:'A邸 足場',clientId:'c1',addr:'',person:'',tel:'',memo:'',photos:[],used:3},{id:'s2',name:'B邸 解体',clientId:'c1',addr:'',person:'',tel:'',memo:'',photos:[],used:2}],
  days:[],invoices:[],expenses:[],workers:[{id:'w1',name:'田中',daily:15000,tel:'',memo:'',otRate:0,card:''},{id:'w2',name:'佐藤',daily:14000,tel:'',memo:'',otRate:0,card:''}],
  wdays:[],wpays:[],wclose:31,estimates:[],dueOv:{},wpay:'m1end',issueDays:5,tpls:[],fs:'l',wiz:1,a2hsOff:TODAY};}
const day=(id,date,sid,nk)=>({id,date,siteId:sid||'s1',ninku:nk||1,unit:20000,ot:0,otUnit:0});
const wday=(id,date,wid,sid)=>({id,date,siteId:sid||'s1',workerId:wid||'w1',amount:1,ot:0,daily:15000,otRate:0});
let c,p,st,s0;

// ===== Y 年：初期は今年・前後の年に切り替え・年の未入金と未払い =====
s0=base();s0.bkAt=TODAY;s0.bkN=99;
s0.days=[day('d1',Y+'-03-10'),day('d2',(Y-1)+'-11-05')];
s0.invoices=[{id:'i1',clientId:'c1',key:(Y+1)+'-01',issued:(Y+1)+'-01-05',due:(Y+1)+'-02-28',total:22000,sub:20000,paid:null,dun:[]},
  {id:'i2',clientId:'c1',key:Y+'-03',issued:Y+'-04-02',due:Y+'-04-30',total:22000,sub:20000,paid:null,dun:[]}];
s0.wdays=[wday('wd1',Y+'-03-10'),wday('wd2',(Y+1)+'-01-02')];
[c,p]=await open(s0);await p.click('nav [data-v="sum"]').then(()=>p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true)));await p.waitForTimeout(200);
chk('Y1 年間集計は今年から（来年の日付の請求書があっても）',(await p.inputValue('#annYear'))===String(Y));
chk('Y2 外注費のCSVも今年から',(await p.inputValue('#wpYear'))===String(Y));
chk('Y3 年の未入金（その年に出した請求書）',(await txt(p,'#annOpen')).includes('22,000円')&&(await txt(p,'#annOpen')).includes(Y+'年に出した請求書の未入金'),await txt(p,'#annOpen'));
chk('Y4 年の外注さんへの未払い（日当15,000円の税抜＋消費税＝16,500円）',(await txt(p,'#annOpen')).includes(Y+'年の外注さんへの未払い')&&(await txt(p,'#annOpen')).match(/未払い[^円]*16,500円/)!==null,await txt(p,'#annOpen'));
await p.click('.yb[data-yr="annYear"][data-d="1"]');await p.waitForTimeout(100);
chk('Y5 ‹ で前の年',(await p.inputValue('#annYear'))===String(Y-1));
await p.click('.yb[data-yr="annYear"][data-d="-1"]');await p.click('.yb[data-yr="annYear"][data-d="-1"]');await p.waitForTimeout(100);
chk('Y6 › で次の年（いちばん新しい年で止まる）',(await p.inputValue('#annYear'))===String(Y+1)&&await p.locator('.yb[data-yr="annYear"][data-d="-1"]').isDisabled());
chk('Y7 年のボタンは48px以上',await h48(p,'.yb[data-yr="annYear"]'));
chk('Y8 1〜3月以外は「前の年に」の案内は出ない',T0.getMonth()<3||!(await vis(p,'#annHint')));
await p.click('nav [data-v="exp"]');await p.waitForTimeout(150);
chk('Y9 確定申告の準備のCSVも今年から',(await p.inputValue('#csvYear'))===String(Y));
chk('Y10 横にはみ出さない',(await over(p))<=0);
await c.close();

// ===== B バックアップのお知らせ =====
s0=base();s0.days=[1,2,3,4,5,6].map(i=>day('b'+i,ad(-i)));
[c,p]=await open(s0);
chk('B1 一度も取っていなくて記録5件以上なら、早めにお知らせ',await vis(p,'#bkRem')&&(await txt(p,'#bkRemT')).includes('バックアップを取りましょう'));
chk('B2 人に送らない注意',(await txt(p,'#bkRem')).includes('人には送らず'));
chk('B3 お知らせは「今日の出面を記録」の下',(await p.locator('#bkRem').boundingBox()).y>(await p.locator('#qkBtn').boundingBox()).y);
chk('B4 ボタンは48px以上',await h48(p,'#bkRemGo')&&await h48(p,'#bkRemLater'));
chk('B4b 恋太郎（困った顔）',await p.locator('#bkRem img.koi').count()===1);
await p.click('#bkRemLater');await p.waitForTimeout(100);st=await S(p);
chk('B5 あとで：消えて3日はでない',!(await vis(p,'#bkRem'))&&st.bkOff===TODAY);
await put(p,(d)=>{const s=JSON.parse(localStorage.getItem('dezura-proto-v1'));s.bkOff=d;localStorage.setItem('dezura-proto-v1',JSON.stringify(s));},ad(-4));
await p.reload();await p.waitForTimeout(300);chk('B6 3日すぎたら、もう一度',await vis(p,'#bkRem'));
await p.click('#bkRemGo');await p.waitForTimeout(400);await p.click('#bkSave');await p.waitForTimeout(300);st=await S(p);
chk('B7 押すと設定のバックアップへ・取った日を残す',await p.locator('#v-set').evaluate(e=>e.classList.contains('on'))&&await vis(p,'#bkBox')&&st.bkAt===TODAY&&st.bkN===6);
chk('B8 前回のバックアップの日が出る',(await txt(p,'#bkLast')).includes('今日'));
chk('B9 設定にも「人には送らない」',(await txt(p,'#v-set')).includes('人には送らないでください'));
await p.click('nav [data-v="rec"]');await p.waitForTimeout(100);chk('B10 取ったら消える',!(await vis(p,'#bkRem')));
await p.waitForTimeout(800);await put(p,(d)=>{const s=JSON.parse(localStorage.getItem('dezura-proto-v1'));s.bkAt=d;s.days.push({id:'nb',date:d,siteId:'s1',ninku:1,unit:20000,ot:0,otUnit:0});localStorage.setItem('dezura-proto-v1',JSON.stringify(s));},ad(-15));
await p.reload();await p.waitForTimeout(300);
chk('B11 14日すぎて記録がふえていたら「取り直し」',await vis(p,'#bkRem')&&(await txt(p,'#bkRemT')).includes('取り直し')&&(await txt(p,'#bkRemN')).includes('15日間バックアップしていません'),await txt(p,'#bkRem'));
await c.close();
s0=base();s0.days=[day('x1',ad(-1)),day('x2',TODAY)];[c,p]=await open(s0);
chk('B12 記録が少なく日も浅いうちは出さない',!(await vis(p,'#bkRem')));await c.close();
[c,p]=await open();await p.click('#onbDemo');await p.waitForTimeout(300);if(await p.locator('#trX').isVisible())await p.click('#trX');
chk('B13 お試しデータでは出さない',!(await vis(p,'#bkRem')));await c.close();

// ===== D 同じ日・同じ現場の二重記録 =====
s0=base();s0.bkAt=TODAY;s0.bkN=99;s0.days=[day('t1',TODAY)];s0.wdays=[wday('tw1',TODAY)];
[c,p]=await open(s0);
chk('D1 記録する前に一言（自分）',await vis(p,'#dupNote')&&(await txt(p,'#dupNote')).includes('もう記録があります（1人工）'),await txt(p,'#dupNote'));
await recGo(p);await p.waitForTimeout(150);st=await S(p);
chk('D2 (v23) 記録する前に「追加する／上書きする／やめる」を聞く',await vis(p,'#m3')&&st.days.length===1&&(await txt(p,'#m3Btns')).includes('追加する')&&(await txt(p,'#m3Btns')).includes('上書きする')&&(await txt(p,'#m3Btns')).includes('やめる'),await txt(p,'#m3'));
await p.locator('#m3Btns button',{hasText:'追加する'}).click();await p.waitForTimeout(150);st=await S(p);
chk('D3 (v23) 「追加する」で2件・取り消せる',st.days.length===2&&(await txt(p,'#toast')).includes('記録しました')&&await vis(p,'#undoBtn'));
chk('D4 一覧に「同じ記録が2件」',(await txt(p,'#recList')).includes('同じ記録が2件'));
await undo(p);st=await S(p);chk('D5 取り消すと1件に戻る',st.days.length===1&&!(await txt(p,'#recList')).includes('同じ記録が'));
await p.click('#siteChips [data-s="s2"]');await p.waitForTimeout(100);chk('D6 ほかの現場なら何も出ない',!(await vis(p,'#dupNote')));
await p.click('#siteChips [data-s="s1"]');await p.click('#whoW');await p.waitForTimeout(100);
await p.click('#wChips [data-w="w1"]');await p.waitForTimeout(100);
chk('D7 外注さん：同じ人・同じ日・同じ現場で一言',await vis(p,'#dupNote')&&(await txt(p,'#dupNote')).includes('田中さん'));
await recGo(p);await p.waitForTimeout(150);
chk('D8a (v23) 外注さんも記録する前に聞く',await vis(p,'#m3')&&(await txt(p,'#m3Msg')).includes('田中'));
await p.locator('#m3Btns button',{hasText:'追加する'}).click();await p.waitForTimeout(150);st=await S(p);
chk('D8 外注さんも「追加する」で2件',st.wdays.length===2&&(await txt(p,'#toast')).includes('記録しました'));
await undo(p);
await p.click('#qkBtn');await p.waitForTimeout(150);
chk('D9a (v33) もう記録した人は外してある',(await txt(p,'#qkNote')).includes('もう記録した人は外してあります')&&!(await p.locator('#qkHad').evaluate(e=>e.classList.contains('dupq'))));await p.click('#qkMe [data-qn="1"]');await p.waitForTimeout(80);
chk('D9 今日の出面の画面でも、同じ現場なら一言',await p.locator('#qkHad').evaluate(e=>e.classList.contains('dupq'))&&(await txt(p,'#qkHad')).includes('上書きする／追加する'),await txt(p,'#qkHad'));
await p.click('#qkSites [data-qs="s2"]');await p.waitForTimeout(100);
chk('D10 現場を変えると普通の案内に戻る',!(await p.locator('#qkHad').evaluate(e=>e.classList.contains('dupq'))));
await p.click('#qkNo');
// ===== W 外注さんのチップ =====
chk('W1 外注さんのチップにチェックの四角',(await p.locator('#wChips .chip.wk .cb').count())===2);
chk('W1b (v33) もう記録した人は外れて「記録済み」と出る',(await txt(p,'#wChips [data-w="w1"]')).includes('記録済み 1日')&&(await p.locator('#wChips .sel').count())===0);await p.click('#wChips [data-w="w1"]');await p.waitForTimeout(80);
const wsel=await p.locator('#wChips [data-w="w1"]').evaluate(e=>({sel:e.classList.contains('sel'),ap:e.getAttribute('aria-pressed'),t:e.textContent}));
chk('W2 選んだ人は塗りつぶし・✓の文字は使わない',wsel.sel&&wsel.ap==='true'&&!wsel.t.includes('✓'),wsel);
chk('W3 何人選んでいるか出る',(await txt(p,'#wSelN')).includes('1人を選んでいます'));
await p.click('#wChips [data-w="w2"]');await p.waitForTimeout(80);chk('W4 2人',(await txt(p,'#wSelN')).includes('2人を選んでいます'));
const cbBox=await p.locator('#wChips [data-w="w2"] .cb').boundingBox();chk('W5 四角は24px',cbBox.width>=23&&cbBox.height>=23);
chk('W6 横にはみ出さない',(await over(p))<=0);
await c.close();

// ===== Q 1タップで記録（前回と同じ） =====
s0=base();s0.bkAt=TODAY;s0.bkN=99;s0.days=[day('y1',ad(-1),'s2')];s0.wdays=[wday('yw1',ad(-1),'w2','s2')];
[c,p]=await open(s0);
chk('Q1 今日の記録がないとき「前回と同じで、すぐ記録」',await vis(p,'#qk1')&&(await txt(p,'#qk1')).includes('B邸 解体')&&(await txt(p,'#qk1')).includes('佐藤'));
chk('Q2 48px以上',await h48(p,'#qk1'));
await p.click('#qk1');await p.waitForTimeout(200);st=await S(p);
chk('Q3 1タップで自分と外注さんを記録',st.days.filter(d=>d.date===TODAY&&d.siteId==='s2').length===1&&st.wdays.filter(r=>r.date===TODAY&&r.workerId==='w2').length===1&&!(await vis(p,'#qkSheet')));
chk('Q4 記録したら隠れる',!(await vis(p,'#qk1'))&&(await txt(p,'#toast')).includes('今日の出面を記録しました'));
await undo(p);st=await S(p);chk('Q5 トーストから取り消せる',st.days.length===1&&st.wdays.length===1&&await vis(p,'#qk1'));
await c.close();

// ===== G 記録の抜け・休み =====
s0=base();s0.bkAt=TODAY;s0.bkN=99;
const ym=TODAY.slice(0,7),fr=ad(-12),recd=[];for(let i=12;i>=1;i--){const d=ad(-i);recd.push(d);}
const holes=recd.filter(d=>d.slice(0,7)===ym&&new Date(d+'T00:00').getDay()!==0).slice(-3,-1);// 今月の日曜以外から2日を抜く
s0.days=recd.filter(d=>holes.indexOf(d)<0).map((d,i)=>day('g'+i,d));
const expGaps=[];{const y=+ym.slice(0,4),m=+ym.slice(5,7);const n=new Date(y,m,0).getDate();for(let d=1;d<=n;d++){const ds=ym+'-'+pd(d);if(ds<fr||ds>=TODAY)continue;if(new Date(ds+'T00:00').getDay()===0)continue;if(s0.days.some(x=>x.date===ds))continue;expGaps.push(ds);}}
[c,p]=await open(s0);
if(expGaps.length){
chk('G1 一覧の上に「記録のない日」',await vis(p,'#recGap')&&(await txt(p,'#recGap')).includes('記録のない日が'+expGaps.length+'日'),[await txt(p,'#recGap'),expGaps]);
chk('G2 48px以上',await h48(p,'#recGap'));
await p.click('#recGap');await p.waitForTimeout(200);
chk('G3 押すとカレンダーで点線の日',await vis(p,'#calBox')&&(await p.locator('#calGrid .d.gap').count())===expGaps.length);
chk('G4 カレンダーの下にも日数',(await txt(p,'#calSum')).includes('記録のない日 '+expGaps.length+'日'));
chk('G5 抜けの日を選んで「休み」にできる',await vis(p,'#calDay [data-off]')&&await h48(p,'#calDay [data-off]'));
await p.click('#calDay [data-off]');await p.waitForTimeout(150);st=await S(p);
chk('G6 休みにすると数えない',st.offs.length===1&&(await p.locator('#calGrid .d.gap').count())===expGaps.length-1&&(await p.locator('#calGrid .d.off').count())===1&&(await txt(p,'#calGrid .d.off')).includes('休み'));
await p.click('#calDay [data-off]');await p.waitForTimeout(150);st=await S(p);chk('G7 休みは取り消せる',st.offs.length===0);
}else{chk('G1-7 （今月の抜けを作れない日付のため省略）',true);}
chk('G8 日曜は数えない',!(await p.locator('#calGrid .d.sun.gap').count()));
await c.close();

// ===== P 現場の状態 =====
s0=base();s0.bkAt=TODAY;s0.bkN=99;const pk=TODAY.slice(0,7);
s0.days=[day('p1',TODAY,'s1'),day('p2',TODAY,'s2')];
[c,p]=await open(s0);
await p.click('#setBtn');await p.waitForTimeout(100);
chk('P1 現場の一覧に状態（工事中）',(await txt(p,'#siteList')).includes('工事中'));
await p.click('#siteList [data-ms="s1"]');await p.waitForTimeout(150);
chk('P2 現場のメモに「この現場は終わった」',await vis(p,'#memoBody [data-done]')&&await h48(p,'#memoBody [data-done]'));
await p.click('#memoBody [data-done]');await p.waitForTimeout(150);st=await S(p);
chk('P3 終わったにする・未請求があると分かる',st.sites[0].done===TODAY&&(await txt(p,'#memoBody')).includes('未請求あり')&&(await txt(p,'#toast')).includes('終わった'));
await p.click('#memoClose');await p.click('nav [data-v="rec"]');await p.waitForTimeout(150);
chk('P4 記録の画面の現場から外れる',(await p.locator('#siteChips [data-s="s1"]').count())===0&&await vis(p,'#siteChips [data-showdone]'));
await p.click('#siteChips [data-showdone]');await p.waitForTimeout(100);chk('P5 「終わった現場も出す」で出る',(await p.locator('#siteChips [data-s="s1"]').count())===1);
await p.click('#qkBtn');await p.waitForTimeout(100);chk('P6 今日の出面の画面にも出さない',(await p.locator('#qkSites [data-qs="s1"]').count())===0);await p.click('#qkNo');
await put(p,(k)=>{const s=JSON.parse(localStorage.getItem('dezura-proto-v1'));s.invoices=[{id:'pi',clientId:'c1',key:k,issued:s.days[0].date,due:'2999-12-31',total:22000,sub:20000,paid:null,dun:[]}];localStorage.setItem('dezura-proto-v1',JSON.stringify(s));},pk);
await p.waitForTimeout(700);await p.reload();await p.waitForTimeout(300);await p.click('nav [data-v="sum"]').then(()=>p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true)));await p.waitForTimeout(150);
chk('P7 請求すると「請求済み・入金待ち」',(await txt(p,'#siteNet')).includes('請求済み・入金待ち'),await txt(p,'#siteNet'));
await put(p,()=>{const s=JSON.parse(localStorage.getItem('dezura-proto-v1'));s.invoices[0].paid=s.days[0].date;localStorage.setItem('dezura-proto-v1',JSON.stringify(s));});
await p.waitForTimeout(700);await p.reload();await p.waitForTimeout(300);await p.click('nav [data-v="sum"]').then(()=>p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true)));await p.waitForTimeout(150);
chk('P8 入金すると「入金済み」・工事中の現場はそのまま',(await txt(p,'#siteNet')).includes('入金済み')&&(await txt(p,'#siteNet')).includes('工事中'));
await p.click('#setBtn');await p.click('#siteList [data-ms="s1"]');await p.click('#memoBody [data-done]');await p.waitForTimeout(100);st=await S(p);
chk('P9 工事中に戻せる',st.sites[0].done==='');
await c.close();

// ===== V 声のメモ（録音だけ・端末の中） =====
s0=base();s0.bkAt=TODAY;s0.bkN=99;[c,p]=await open(s0);
await p.click('#setBtn');await p.click('#siteList [data-ms="s1"]');await p.waitForTimeout(150);
chk('V1 声のメモ：外に送らない・文字にしない説明',(await txt(p,'#memoBody')).includes('このスマホの中だけ')&&(await txt(p,'#memoBody')).includes('文字にはしません'));
const canRec=await vis(p,'#memoBody [data-vr]');chk('V2 録音のボタン（48px以上）',canRec&&await h48(p,'#memoBody [data-vr]'));
if(canRec){await p.click('#memoBody [data-vr]');await p.waitForTimeout(2300);
  chk('V3 録音中は「止めて残す」と秒数',await vis(p,'#memoBody [data-vs]')&&+(await txt(p,'#vSec'))>=1);
  await p.click('#memoBody [data-vs]');await p.waitForTimeout(1200);st=await S(p);
  chk('V4 止めると残る',st.sites[0].voices.length===1&&st.sites[0].voices[0].sec>=1&&(await txt(p,'#toast')).includes('声のメモ'),st.sites[0].voices);
  const inDb=await p.evaluate(id=>new Promise(r=>{const q=indexedDB.open('dezura-photos');q.onsuccess=()=>{const g=q.result.transaction('full').objectStore('full').get(id);g.onsuccess=()=>r(String(g.result||'').slice(0,11));};}),st.sites[0].voices[0].id);
  chk('V5 声は端末の中（IndexedDB）に保存',inDb.startsWith('data:audio'),inDb);
  const e0=errs.length;await p.click('#memoBody [data-vp]');await p.waitForTimeout(300);chk('V6 聞くを押してもエラーにならない',errs.length===e0,errs);
  await p.click('#memoBody [data-vd]');await p.waitForTimeout(100);st=await S(p);chk('V7 消せる',st.sites[0].voices.length===0);
  await undo(p);st=await S(p);chk('V8 消したのを取り消せる',st.sites[0].voices.length===1);
  await p.click('#memoClose');await p.click('#expBtn');await p.waitForTimeout(800);
  chk('V9 バックアップのファイルに声も入る',await vis(p,'#bkSave')&&(await txt(p,'#bkSave')).includes('1'),await txt(p,'#bkSave'));
}
await c.close();

// ===== Z はじめの設定（外注さんの手順） =====
[c,p]=await open();
chk('Z1 はじめは屋号・名前だけ',(await txt(p,'#wizN')).trim()==='これだけ');
await p.fill('#wzName','テスト工業');await p.click('#wzNext');await p.waitForTimeout(100);await p.click('#onbWiz');await p.fill('#wzCName','テスト建設');await p.fill('#wzCUnit','20000');await p.fill('#wzSite','A邸');await p.click('[data-wc="31"]');
chk('Z2 外注さん（日当）は「任意」の中',!(await vis(p,'#wzWName'))&&(await txt(p,'#wzOpt')).includes('日当')&&(await txt(p,'#wzOpt summary')).includes('任意'));
await p.click('#wzOpt summary');await p.fill('#wzWDaily','15000');await p.click('#wzNext');await p.waitForTimeout(100);st=await S(p);chk('Z3 名前なしで日当だけは進まない（まだ保存しない）',await vis(p,'#wz2')&&(await txt(p,'#toast')).includes('名前')&&!st.clients.length);
await p.fill('#wzWName','田中 一郎');await p.click('#wzNext');await p.waitForTimeout(150);st=await S(p);
chk('Z4 元請・現場も1回で入る',st.clients.length===1&&st.sites.length===1);
chk('Z5 外注さんも登録される',st.workers.length===1&&st.workers[0].name==='田中 一郎'&&st.workers[0].daily===15000&&st.sites.length===1&&st.sites[0].done==='');
await c.close();
[c,p]=await open();await p.fill('#wzName','テスト');await p.click('#wzNext');await p.waitForTimeout(100);await p.click('#onbWiz');await p.fill('#wzCName','A');await p.fill('#wzCUnit','1');await p.fill('#wzSite','X');await p.click('[data-wc="31"]');await p.click('#wzNext');await p.waitForTimeout(150);st=await S(p);
chk('Z6 外注さんがいなければ空のまま終わる',!(await vis(p,'#wizSheet'))&&st.workers.length===0&&st.sites.length===1);await c.close();

// ===== T 設定（普段はシンプル） =====
s0=base();s0.bkAt=TODAY;s0.bkN=99;[c,p]=await open(s0);await p.click('#setBtn');await p.waitForTimeout(150);
chk('T1 細かい設定は「詳しく設定する」に折りたたみ',await vis(p,'#setMore summary')&&!(await p.locator('#setMore').evaluate(e=>e.open))&&!(await vis(p,'#resetBtn'))&&!(await vis(p,'#demoBtn'))&&!(await vis(p,'#issueDays'))&&!(await vis(p,'#wClose')));
chk('T2 バックアップは普段から見える',await vis(p,'#expBtn')&&await vis(p,'#impBtn'));
await p.click('#moveHow summary');chk('T3 スマホを変えるときの移し方',(await txt(p,'#moveHow')).includes('新しいスマホ')&&(await txt(p,'#moveHow')).includes('人には送らない'));
chk('T4 データが端末だけにあることを正直に',(await txt(p,'#honest')).includes('外のサーバーには送っていません')&&(await txt(p,'#honest')).includes('だれにも戻せません'));
chk('T5 電波なしの準備の確かめ（この画面では確かめられない）',(await txt(p,'#offChk')).includes('電波なしで開く準備'));
chk('T6 見出しに「試作品」を出さない',!(await txt(p,'header')).includes('試作品'));
await p.click('#setMore summary');chk('T7 開くと出る',await vis(p,'#resetBtn')&&await vis(p,'#wClose')&&await vis(p,'#issueDays'));
chk('T8 横にはみ出さない',(await over(p))<=0);
await c.close();

// ===== R 復元の前に今のデータをとっておく =====
s0=base();s0.bkAt=TODAY;s0.bkN=99;s0.days=[day('r1',ad(-1)),day('r2',ad(-2)),day('r3',ad(-3))];s0.expenses=[{id:'e1',date:ad(-1),cat:'材料',amount:1000,memo:'',siteId:'',shop:'',pay:'',photo:'pkeep'}];
[c,p]=await open(s0);
await p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('dezura-photos',1);q.onupgradeneeded=()=>{const d=q.result;['full','thumb'].forEach(n=>{if(!d.objectStoreNames.contains(n))d.createObjectStore(n);});};q.onsuccess=()=>{const t=q.result.transaction(['full','thumb'],'readwrite');t.objectStore('full').put('data:image/jpeg;base64,AAAA','pkeep');t.objectStore('thumb').put('data:image/jpeg;base64,AAAA','pkeep');t.oncomplete=()=>r();};}));
const B=base();B.days=[day('only',ad(-5),'s2')];
await p.click('#setBtn');await p.click('#setMore summary');await p.click('#pasteBtn');await p.evaluate(()=>{const d=document.getElementById('bkTxtBox');if(d)d.open=true;document.getElementById('bkBox').hidden=false;});await p.fill('#bkText',JSON.stringify(B));await p.click('#pasteBtn');
chk('R1 戻す前に中身（件数・期間・今のデータとのちがい）と「14日間とっておく」を見せる',(await txt(p,'#m3Msg')).includes('14日間')&&(await txt(p,'#m3Msg')).includes('出面 1件')&&(await txt(p,'#m3Msg')).includes('今のデータにだけある記録'),await txt(p,'#m3Msg'));
await p.locator('#m3Btns button').first().click();await p.waitForTimeout(300);st=await S(p);
const prev=await p.evaluate(()=>JSON.parse(localStorage.getItem('dezura-proto-v1-prev')||'null'));
chk('R2 戻した・前のデータをとっておいた',st.days.length===1&&prev&&prev.s.days.length===3);
chk('R3 トーストから取り消せる',(await txt(p,'#toast')).includes('バックアップから戻しました')&&await vis(p,'#undoBtn'));
await undo(p);st=await S(p);
chk('R4 取り消すと前のデータに戻る',st.days.length===3&&st.expenses.length===1&&!(await p.evaluate(()=>localStorage.getItem('dezura-proto-v1-prev'))));
await p.click('#setBtn');await p.evaluate(()=>{document.getElementById('setMore').open=true;document.getElementById('bkBox').hidden=false;});await p.evaluate(()=>{const d=document.getElementById('bkTxtBox');if(d)d.open=true;document.getElementById('bkBox').hidden=false;});await p.fill('#bkText',JSON.stringify(B));await p.click('#pasteBtn');await p.locator('#m3Btns button').first().click();await p.waitForTimeout(300);
await p.reload();await p.waitForTimeout(400);await p.click('#setBtn');await p.waitForTimeout(150);
chk('R5 開き直しても「戻す前のデータに戻す」ボタン',await vis(p,'#undoRestore')&&(await txt(p,'#undoRestore')).includes('とっておいた分'));
await p.click('#undoRestore');await p.click('#mYes');await p.waitForTimeout(300);st=await S(p);
chk('R6 ボタンからも戻せる',st.days.length===3);
const kept=await p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('dezura-photos');q.onsuccess=()=>{const g=q.result.transaction('full').objectStore('full').get('pkeep');g.onsuccess=()=>r(!!g.result);};}));
chk('R7 前のデータの写真も消えていない',kept);
await c.close();

// ===== O 前の版のデータ =====
const old=base();delete old.a2hsOff;old.days=[day('o1',ad(-1))];old.sites.forEach(s=>{delete s.done;delete s.voices;});
[c,p]=await open(old);await recGo(p);await p.waitForTimeout(150);st=await S(p);
chk('O1 前の版のデータを開ける・足りない項目を補う',Array.isArray(st.offs)&&st.sites.every(s=>s.done===''&&Array.isArray(s.voices))&&st.days.length===2);
for(const v of ['sum','inv','exp']){await p.click('nav [data-v="'+v+'"]');await p.waitForTimeout(150);}
chk('O2 どの画面もはみ出さない',(await over(p))<=0);
await c.close();
// 文字「標準」でもはみ出さない
s0=base();s0.fs='n';s0.days=[1,2,3,4,5,6].map(i=>day('n'+i,ad(-i)));[c,p]=await open(s0,devices['iPhone SE']);
chk('O3 小さい画面・文字 標準でも、お知らせがはみ出さない',await vis(p,'#bkRem')&&(await over(p))<=0);await c.close();

console.log('\n'+ok+' OK / '+ng+' NG');console.log('errors:',JSON.stringify(errs));await b.close();})();
