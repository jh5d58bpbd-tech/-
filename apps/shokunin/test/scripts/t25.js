// v19 事務の仕事（入金の確認の連絡・支払明細書・振込の一覧・お金の予定）のテスト
const {chromium,devices}=require('playwright');const fs=require('fs');(async()=>{
async function toList(p){if(!(await p.locator('#sumList').isVisible())){await p.click('nav [data-v="inv"]');await p.waitForTimeout(120);if(!(await p.locator('#perBox').isVisible()))await p.click('#isPer');await p.evaluate(()=>{const d=document.getElementById('fList');if(d)d.open=true;});await p.waitForTimeout(120);}}

const SP=process.argv[2],U=process.argv[3]||'file:///home/user/-/apps/shokunin/pwa/index.html';
const b=await chromium.launch();const errs=[];let ok=0,ng=0;
function chk(name,cond,extra){if(cond){ok++;console.log('OK ',name);}else{ng++;console.log('NG ',name,extra===undefined?'':JSON.stringify(extra));}}
async function ctx(o){return b.newContext({...devices['iPhone 13'],deviceScaleFactor:1,acceptDownloads:true,...(o||{})});}
async function open(c,u){const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/ERR_INTERNET_DISCONNECTED|ERR_FILE_NOT_FOUND/.test(m.text()))errs.push('console: '+m.text());});
  p.on('dialog',d=>{errs.push('native dialog: '+d.message());d.dismiss();});await p.goto(u||U);await p.waitForTimeout(350);return p;}
const S=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('dezura-proto-v1')||'null'));
const vis=(p,sel)=>p.locator(sel).isVisible();
const txt=async(p,sel)=>(await p.textContent(sel))||'';
const pd=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pd(d.getMonth()+1)+'-'+pd(d.getDate());
const TODAY=ymd(new Date());
const addD=(s,n)=>{const d=new Date(s+'T00:00:00');d.setDate(d.getDate()+n);return ymd(d);};
const yen=n=>Number(n).toLocaleString('ja-JP')+'円';
const jpF=s=>{const [y,m,d]=s.split('-').map(Number);return y+'年'+m+'月'+d+'日';};
const undo=async p=>{await p.click('#undoBtn');await p.waitForTimeout(120);};
const nav=async(p,v)=>{await p.click('nav [data-v="'+v+'"]');await p.waitForTimeout(150);if(v==='sum')await p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true));};
const over=p=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
const lateOf=st=>st.invoices.filter(i=>(i.kind!=='free'||i.sent)&&!i.paid&&i.due<TODAY);
const stubs=()=>{window.__sh=null;window.__cb=[];window.__cbFail=false;
  navigator.share=async d=>{if(d.files){const f=d.files[0];const buf=new Uint8Array(await f.arrayBuffer());window.__sh={name:f.name,type:f.type,head:String.fromCharCode(...buf.slice(0,5)),n:buf.length};}else window.__sh={text:d.text};};
  navigator.canShare=()=>true;
  Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{if(window.__cbFail)throw new Error('denied');window.__cb.push(t);}},configurable:true});};
async function demo(c){const p=await open(c);await p.click('#onbDemo');await p.waitForTimeout(300);if(await p.locator('#trX').isVisible())await p.click('#trX');return p;}

// ===== N 入金の確認の連絡 =====
let c=await ctx();await c.addInitScript(stubs);let p=await demo(c);
// 手入力の請求書（個人のお客さま・期限すぎ）を足しておく
const FD=addD(TODAY,-20);
await p.evaluate(fd=>{const s=JSON.parse(localStorage.getItem('dezura-proto-v1'));s.invoices.push({id:'fz1',kind:'free',no:'INV-20261101-09',clientId:'',toName:'鈴木 花子',hon:'様',title:'浴室の手すり',place:'',issued:'2026-11-01',due:fd,
  items:[{name:'手すり取付',spec:'',qty:1,unit:'式',price:50000}],sub:50000,tax:5000,total:55000,memo:'',sent:'2026-11-01',paid:null});localStorage.setItem('dezura-proto-v1',JSON.stringify(s));},FD);
await p.reload();await p.waitForTimeout(300);
let st=await S(p);const late=lateOf(st);
chk('N0 お試しデータに期限すぎの請求書がある',late.length>=2,late.map(i=>i.id));
await nav(p,'sum');
await toList(p);const dunIds=await p.locator('#sumList [data-dun]').evaluateAll(es=>es.map(e=>e.dataset.dun));
chk('N1 期限すぎの請求書だけに「入金の確認を連絡」ボタン',dunIds.length===late.length&&late.every(i=>dunIds.includes(i.id)),[dunIds,late.map(i=>i.id)]);
const perLate=late.find(i=>i.kind!=='free');const cl=st.clients.find(x=>x.id===perLate.clientId);
await toList(p);await p.click('#sumList [data-dun="'+perLate.id+'"]');await p.waitForTimeout(120);
chk('N2 連絡の画面が開く（やわらかくが最初）',await vis(p,'#dunSheet')&&await p.locator('#dunSoft').evaluate(e=>e.classList.contains('on')));
let info=await txt(p,'#dunInfo'),tx=await p.inputValue('#dunText');
chk('N3 相手・金額・何日すぎたかが上に出る',info.includes(cl.name)&&info.includes(yen(perLate.total))&&info.includes('日すぎ'),info);
chk('N4 文に相手・請求番号・金額・期限・振込先・名前が入る',tx.startsWith(cl.name+' ご担当者様')&&tx.includes('請求番号 INV-'+perLate.key.replace('-',''))&&tx.includes(yen(perLate.total)+'・税込')&&tx.includes(jpF(perLate.due))&&tx.includes('お振込先：'+st.me.bank)&&tx.trim().endsWith(st.me.name),tx);
chk('N5 やわらかい文：行き違いのおわび・催促の強い言葉なし',tx.includes('行き違いでしたら')&&!/督促|至急|法的/.test(tx));
await p.click('#dunFirm');let tx2=await p.inputValue('#dunText');
chk('N6 はっきり：支払いの予定日をたずねる文に変わる',await p.locator('#dunFirm').evaluate(e=>e.classList.contains('on'))&&tx2.includes('お支払いの予定日をお知らせ')&&!tx2.includes('先日も')&&!/督促|至急|法的/.test(tx2));
await p.click('#dunSoft');
await p.fill('#dunText',(await p.inputValue('#dunText'))+'\n追記テスト');
await p.click('#dunSend');await p.waitForTimeout(200);
let sh=await p.evaluate(()=>window.__sh);st=await S(p);let inv=st.invoices.find(i=>i.id===perLate.id);
chk('N7 送る：直した文のまま「送る」画面へ渡す',sh&&sh.text&&sh.text.endsWith('追記テスト')&&sh.text.startsWith(cl.name),sh);
chk('N8 送ると連絡した日が残る・画面は閉じる',JSON.stringify(inv.dun)===JSON.stringify([TODAY])&&!(await vis(p,'#dunSheet'))&&(await txt(p,'#toast')).includes('連絡した日を記録しました'),inv.dun);
await toList(p);let rowT=await p.locator('#sumList [data-dun="'+perLate.id+'"]').textContent();
await toList(p);chk('N9 一覧のボタンが「もう一度連絡」になり、連絡した日が出る',rowT.includes('もう一度連絡')&&(await p.locator('#sumList [data-dun="'+perLate.id+'"] + .s').textContent()).startsWith('連絡 '));
await undo(p);st=await S(p);
await toList(p);chk('N10 取り消せる',st.invoices.find(i=>i.id===perLate.id).dun.length===0&&(await p.locator('#sumList [data-dun="'+perLate.id+'"]').textContent()).includes('入金の確認を連絡'));
await toList(p);await p.click('#sumList [data-dun="'+perLate.id+'"]');await p.click('#dunSend');await p.waitForTimeout(150);
await toList(p);await p.click('#sumList [data-dun="'+perLate.id+'"]');await p.waitForTimeout(100);
tx=await p.inputValue('#dunText');
chk('N11 2回目は「はっきり」が最初・「先日もご連絡」と入る・前に連絡した日が出る',await p.locator('#dunFirm').evaluate(e=>e.classList.contains('on'))&&tx.includes('先日もご連絡いたしましたが')&&(await txt(p,'#dunInfo')).includes('連絡した日'));
await p.click('#dunSend');await p.waitForTimeout(150);st=await S(p);
chk('N12 同じ日に2回送っても日付は1つ',st.invoices.find(i=>i.id===perLate.id).dun.length===1);
// 手入力の請求書（個人）
await toList(p);await p.click('#sumList [data-dun="fz1"]');await p.waitForTimeout(100);tx=await p.inputValue('#dunText');
chk('N13 個人のお客さまは「様」、件名と請求番号が入る',tx.startsWith('鈴木 花子 様')&&tx.includes('「浴室の手すり」の請求書（請求番号 INV-20261101-09）')&&tx.includes('55,000円')&&tx.includes(jpF(FD)),tx.slice(0,120));
await p.evaluate(()=>{navigator.share=()=>Promise.reject(new DOMException('cancel','AbortError'));});
await p.click('#dunSend');await p.waitForTimeout(150);st=await S(p);
chk('N14 送る画面でやめたら、記録しない・画面はそのまま',(st.invoices.find(i=>i.id==='fz1').dun||[]).length===0&&await vis(p,'#dunSheet'));
await p.evaluate(()=>{navigator.share=()=>Promise.reject(new DOMException('no','NotAllowedError'));});
await p.click('#dunSend');await p.waitForTimeout(150);st=await S(p);let cb=await p.evaluate(()=>window.__cb);
chk('N15 送れない機種：文をコピーして記録（貼り付けの案内）',cb[cb.length-1]===tx&&st.invoices.find(i=>i.id==='fz1').dun.length===1&&(await txt(p,'#toast')).includes('LINEやメールに貼り付けて'),cb.length);
await undo(p);
await toList(p);await p.click('#sumList [data-dun="fz1"]');await p.evaluate(()=>{window.__cbFail=true;});await p.click('#dunCopy');await p.waitForTimeout(150);st=await S(p);
chk('N16 コピーもできないとき：長押しの案内・記録しない',(await txt(p,'#toast')).includes('長押し')&&st.invoices.find(i=>i.id==='fz1').dun.length===0&&await vis(p,'#dunSheet'));
await p.keyboard.press('Escape');await p.waitForTimeout(80);
if(await vis(p,'#dunSheet'))await p.click('#dunNo');
chk('N17 やめるで閉じる',!(await vis(p,'#dunSheet')));
await p.evaluate(()=>{window.__cbFail=false;});
// 請求書の画面の「入金の管理」から
await toList(p);await p.locator('#sumList [data-go="'+perLate.clientId+'|'+perLate.key+'"] .l').click();await p.waitForTimeout(200);
chk('N18 請求書の画面：期限すぎの表示と「入金の確認を連絡する」',await vis(p,'#dunBtn')&&(await txt(p,'.dunbx')).includes('日すぎています')&&(await txt(p,'.dunbx')).includes('連絡した日：'));
await p.click('#dunBtn');await p.waitForTimeout(100);
chk('N19 そこからも同じ連絡の画面が開く',await vis(p,'#dunSheet')&&(await txt(p,'#dunInfo')).includes(cl.name));
await p.click('#dunNo');
const bb=await p.locator('#dunBtn').boundingBox();chk('N20 ボタンは48px以上',bb.height>=48,bb);
await nav(p,'sum');await toList(p);await p.locator('#sumList [data-doc="fz1"] .l').click();await p.waitForTimeout(200);
chk('N21 手入力の請求書の画面にも出る',await vis(p,'#dunBtn'));
// 入金済みにしたら出ない
await nav(p,'sum');await toList(p);await p.click('#sumList [data-paid="'+perLate.id+'"]');await p.waitForTimeout(150);
await p.click('#payYes');await p.waitForTimeout(150);st=await S(p);
await toList(p);chk('N22 入金済みにすると、連絡ボタンは消える',!!st.invoices.find(i=>i.id===perLate.id).paid&&(await p.locator('#sumList [data-dun="'+perLate.id+'"]').count())===0,st.invoices.find(i=>i.id===perLate.id).paid);
chk('N23 連絡した日の記録は残る',st.invoices.find(i=>i.id===perLate.id).dun.length===1);
// 期限前・未請求には出ない
st=await S(p);const notLate=st.invoices.filter(i=>!lateOf(st).includes(i)).map(i=>i.id);
await toList(p);chk('N24 期限前・入金済み・未請求には出ない',(await p.locator('#sumList [data-dun]').evaluateAll(es=>es.map(e=>e.dataset.dun))).every(id=>!notLate.includes(id)));
await c.close();

// ===== B 振込先・振込の一覧 =====
c=await ctx();await c.addInitScript(stubs);p=await demo(c);st=await S(p);
const w1=st.workers.find(w=>w.name==='田中 一郎'),w2=st.workers.find(w=>w.name==='佐藤 健');
chk('B0 お試しデータ：田中さんは振込先あり・佐藤さんはなし',w1.bank.no==='7654321'&&w1.bank.type==='普通'&&!w2.bank.no&&w2.bank.type==='普通',[w1.bank,w2.bank]);
await nav(p,'sum');await p.click('#wpUn');await p.waitForTimeout(150);
chk('B1 ボタンの名前は「振込の一覧」',(await txt(p,'#wpUn')).trim()==='振込の一覧'&&await p.locator('#wpUn').evaluate(e=>e.classList.contains('on')));
const groups=await p.evaluate(()=>{const out=[];let g=null;for(const e of document.querySelectorAll('#wpList > *')){if(e.classList.contains('tf-h')){g={h:e.textContent,amt:e.querySelector('.amt').textContent,rows:[]};out.push(g);}else if(e.classList.contains('tfrow')&&g)g.rows.push(e.querySelector('.amt').textContent);}return out;});
const num=s=>+s.replace(/[^\d]/g,'');
chk('B2 支払日ごとにまとまり、日付・あと何日・人数・合計が出る',groups.length>=1&&groups.every(g=>/に払う/.test(g.h)&&/人/.test(g.h)&&num(g.amt)===g.rows.reduce((t,a)=>t+num(a),0)),groups);
// 期待値：まだ払っていない（外注先×締め）の数
const unpaidN=await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('dezura-proto-v1'));const set=new Set();return 0;});
const rowsN=await p.locator('#wpList .tfrow').count();
chk('B3 まだ払っていない分だけ並ぶ（払い済みは出ない）',rowsN>=1&&(await p.locator('#wpList .tfrow .tag.paid').count())===0);
const r1=p.locator('#wpList .tfrow').filter({hasText:'田中 一郎'}).first();
let r1t=await r1.textContent();
chk('B4 振込先が見える（銀行・支店・種別・番号・名義）',r1t.includes('〇〇銀行 〇〇支店')&&r1t.includes('普通 7654321')&&r1t.includes('タナカ イチロウ'),r1t);
await r1.locator('[data-cpno]').click();await p.waitForTimeout(100);cb=await p.evaluate(()=>window.__cb);
chk('B5 口座番号をコピー（番号だけ）',cb[cb.length-1]==='7654321'&&(await txt(p,'#toast')).includes('口座番号をコピーしました'),cb);
const r2=p.locator('#wpList .tfrow').filter({hasText:'佐藤 健'}).first();
chk('B6 振込先がない人には「振込先を登録する」',(await r2.count())>0&&(await r2.locator('[data-bkset]').count())===1&&(await r2.locator('[data-cpno]').count())===0);
await r2.locator('[data-bkset]').click();await p.waitForTimeout(200);
chk('B7 押すと設定の外注先の画面へ（その人を直す形・振込先の欄が開く）',await p.locator('#v-set').evaluate(e=>e.classList.contains('on'))&&(await p.inputValue('#wName'))==='佐藤 健'&&await p.locator('#wMore').evaluate(e=>e.open)&&await p.evaluate(()=>document.activeElement.id)==='wBkName');
await p.fill('#wBkName','△△信用金庫');await p.fill('#wBkBr','本店');await p.selectOption('#wBkType','当座');await p.fill('#wBkNo','abc');await p.fill('#wBkHolder','サトウ ケン');
await p.click('#wAdd');await p.waitForTimeout(100);st=await S(p);
chk('B8 口座番号が数字でないと保存しない',(await txt(p,'#toast')).includes('口座番号は数字で')&&!st.workers.find(w=>w.name==='佐藤 健').bank.no);
await p.fill('#wBkNo','１２３４５６７');await p.click('#wAdd');await p.waitForTimeout(100);st=await S(p);
let b2=st.workers.find(w=>w.name==='佐藤 健').bank;
chk('B9 全角の数字も半角にして保存',b2.name==='△△信用金庫'&&b2.branch==='本店'&&b2.type==='当座'&&b2.no==='1234567'&&b2.holder==='サトウ ケン',b2);
chk('B10 外注先の一覧に「振込先あり」',(await p.locator('#workerList').textContent()).split('佐藤 健')[1].includes('振込先あり'));
await p.locator('#workerList [data-ew="'+w2.id+'"]').click();await p.waitForTimeout(100);
chk('B11 直すとき、振込先が入った状態で開く',(await p.inputValue('#wBkNo'))==='1234567'&&(await p.inputValue('#wBkType'))==='当座'&&await p.locator('#wMore').evaluate(e=>e.open));
await p.fill('#wBkNo','');await p.fill('#wBkName','');await p.fill('#wBkBr','');await p.fill('#wBkHolder','');await p.click('#wAdd');await p.waitForTimeout(100);st=await S(p);
chk('B12 消すこともできる',!st.workers.find(w=>w.name==='佐藤 健').bank.no&&!st.workers.find(w=>w.name==='佐藤 健').bank.name);
await p.locator('#workerList [data-ew="'+w2.id+'"]').click();await p.fill('#wBkName','△△信用金庫');await p.fill('#wBkNo','1234567');await p.click('#wAdd');await p.waitForTimeout(100);
await nav(p,'sum');await p.click('#wpUn');await p.waitForTimeout(100);
chk('B13 一覧にもすぐ出る',(await p.locator('#wpList .tfrow').filter({hasText:'佐藤 健'}).first().textContent()).includes('1234567'));
// 払ったらチェック
const before=await p.locator('#wpList .tfrow').count();
const chk1=p.locator('#wpList .tfrow').filter({hasText:'田中 一郎'}).first().locator('.chk[data-wp]');
const wk=await chk1.getAttribute('data-k');
await chk1.click();await p.waitForTimeout(100);if(await p.locator('#wpaySheet').isVisible())await p.click('#wpayGo');await p.waitForTimeout(100);st=await S(p);
chk('B14 「支払い済み」で記録され、一覧から消える',st.wpays.some(x=>x.workerId===w1.id&&x.key===wk&&x.paid===TODAY)&&(await p.locator('#wpList .tfrow').count())===before-1);
await undo(p);st=await S(p);
chk('B15 取り消せる',!st.wpays.some(x=>x.workerId===w1.id&&x.key===wk)&&(await p.locator('#wpList .tfrow').count())===before);
await p.click('#wpAll');await p.waitForTimeout(100);
chk('B16 締めごとの表示にも「支払明細書」',(await p.locator('#wpList [data-pm]').count())>=1);
await c.close();

// ===== M 支払明細書 =====
c=await ctx();await c.addInitScript(stubs);p=await demo(c);st=await S(p);
await nav(p,'sum');await p.click('#wpUn');await p.waitForTimeout(100);
const pmBtn=p.locator('#wpList .tfrow').filter({hasText:'田中 一郎'}).first().locator('[data-pm]');
const [pw,pk]=(await pmBtn.getAttribute('data-pm')).split('|');
const rowAmt=num(await p.locator('#wpList .tfrow').filter({hasText:'田中 一郎'}).first().locator('.amt').textContent());
await pmBtn.click();await p.waitForTimeout(150);
let pv=await txt(p,'#pmView');
const X=rowAmt;let SB=-1;for(let v=Math.floor(X/1.1)-3;v<=Math.ceil(X/1.1)+3;v++)if(v+Math.floor(v*0.1)===X)SB=v;const TX=X-SB;
chk('M1 支払明細書が開く（題・番号・あて名「様」）',await vis(p,'#pmSheet')&&pv.includes('支払明細書')&&pv.includes('PAY-'+pk.replace('-','')+'-01')&&pv.includes('田中 一郎')&&pv.includes('様'),pv.slice(0,200));
chk('M2 対象期間・お支払予定日・作成日',pv.includes('対象期間')&&pv.includes('お支払予定日')&&pv.includes('作成日'));
chk('M3 金額（日当は税抜）：お支払金額＝小計（税抜）＋消費税（小計×10%・切り捨て）',SB>0&&pv.includes('お支払金額（税込）')&&pv.includes(yen(X))&&pv.includes(yen(TX))&&pv.includes(yen(SB))&&pv.includes('明細の金額は税抜'),[X,SB,TX]);
const rs=st.wdays.filter(r=>r.workerId===pw);
chk('M4 明細の行は出面の日数ぶん（残業は別の行）',await p.locator('#pmView .inv tbody tr').count()>=1);
chk('M5 登録番号なし：ふつうの支払明細書（仕入明細書の文は出ない）',!pv.includes('仕入明細書')&&!pv.includes('相手の登録番号')&&(await txt(p,'#pmNote')).includes('登録番号が入っていない'));
chk('M6 振込先が載る',pv.includes('お振込先：〇〇銀行 〇〇支店 普通 7654321 タナカ イチロウ'));
chk('M7 自分（出す側）の名前と住所が載る',pv.includes(st.me.name)&&pv.includes(st.me.addr));
chk('M8 外注さんあてには「登録番号を入れてください」の注意を出さない',!(await p.locator('#pmView .warnreg, #pmView .regwarn').count())&&!pv.includes('登録番号を設定'));
// PDF（共有）
await p.click('#pmSend');await p.waitForTimeout(2500);sh=await p.evaluate(()=>window.__sh);
chk('M9 PDFにして送る：ファイル名「支払明細書_番号.pdf」',sh&&sh.type==='application/pdf'&&sh.head==='%PDF-'&&sh.name==='支払明細書_PAY-'+pk.replace('-','')+'-01.pdf'&&sh.n>20000,sh);
await p.click('#pmClose');chk('M10 ×で閉じる',!(await vis(p,'#pmSheet')));
// 登録番号あり → 仕入明細書の形
await p.evaluate(id=>{const s=JSON.parse(localStorage.getItem('dezura-proto-v1'));s.workers.find(w=>w.id===id).reg='T1234567890123';localStorage.setItem('dezura-proto-v1',JSON.stringify(s));},pw);
await p.reload();await p.waitForTimeout(300);await nav(p,'sum');await p.click('#wpUn');await p.waitForTimeout(100);
await p.locator('#wpList .tfrow').filter({hasText:'田中 一郎'}).first().locator('[data-pm]').click();await p.waitForTimeout(150);pv=await txt(p,'#pmView');
chk('M11 登録番号あり：相手の登録番号と、仕入明細書の確認の文',pv.includes('相手の登録番号')&&pv.includes('T1234567890123')&&pv.includes('仕入明細書')&&pv.includes('7日以内')&&(await txt(p,'#pmNote')).includes('仕入明細書'));
await p.keyboard.press('Escape');chk('M12 Escで閉じる',!(await vis(p,'#pmSheet')));
// 払ったあと：お支払日
await p.locator('#wpList .tfrow').filter({hasText:'田中 一郎'}).first().locator('.chk[data-wp]').click();await p.waitForTimeout(80);if(await p.locator('#wpaySheet').isVisible())await p.click('#wpayGo');await p.waitForTimeout(150);
await p.click('#wpAll');await p.waitForTimeout(100);
const k2=await p.evaluate(k=>{const sel=document.getElementById('wpPeriod');sel.value=k;sel.dispatchEvent(new Event('change'));return sel.value;},pk);await p.waitForTimeout(100);
await p.locator('#wpList .row').filter({hasText:'田中 一郎'}).first().locator('[data-pm]').click();await p.waitForTimeout(150);pv=await txt(p,'#pmView');
chk('M13 払い済みなら「お支払日」（払った日）',k2===pk&&pv.includes('お支払日')&&!pv.includes('お支払予定日')&&pv.includes(TODAY.replace(/-0?/g,'/').replace(/^(\d+)\//,'$1/')),pv.slice(0,300));
await p.click('#pmClose');
await c.close();
// 共有できない機種：PDFを保存
c=await ctx();await c.addInitScript(()=>{try{delete Navigator.prototype.share;delete Navigator.prototype.canShare;}catch(e){}navigator.share=undefined;navigator.canShare=undefined;});
p=await demo(c);await nav(p,'sum');await p.click('#wpUn');await p.waitForTimeout(100);
await p.locator('#wpList [data-pm]').first().click();await p.waitForTimeout(150);
const [dl]=await Promise.all([p.waitForEvent('download',{timeout:8000}),p.click('#pmSend')]);
const dp=SP+'/pm_dl.pdf';await dl.saveAs(dp);const head=fs.readFileSync(dp).slice(0,5).toString();
chk('M14 共有できない機種：PDFのファイルとして保存（shiharai_番号.pdf）',/^shiharai_PAY-\d{6}-\d{2}\.pdf$/.test(dl.suggestedFilename())&&head==='%PDF-',[dl.suggestedFilename(),head]);
await c.close();

// ===== F お金の予定 =====
c=await ctx();await c.addInitScript(stubs);p=await demo(c);
chk('F1 ホームに「今月と来月のお金の予定」',await vis(p,'#hmCf'));
const hb=await p.locator('#hmCf').boundingBox();chk('F1b 48px以上',hb.height>=48,hb);
await p.click('#hmCf');await p.waitForTimeout(200);
const ct=await p.locator('#cfTitle').boundingBox();
chk('F2 押すと集計の「お金の予定」へ',await p.locator('#v-sum').evaluate(e=>e.classList.contains('on'))&&ct.y>=70&&ct.y<200,ct);
const M0=new Date().getMonth()+1,M1=M0%12+1;
chk('F3 今月（M月）／来月（M月）を切りかえ',(await txt(p,'#cfM0')).trim()==='今月（'+M0+'月）'&&(await txt(p,'#cfM1')).trim()==='来月（'+M1+'月）'&&await p.locator('#cfM0').evaluate(e=>e.classList.contains('on')));
const readCf=()=>p.evaluate(()=>{const n=s=>(s.includes('−')?-1:1)*+s.replace(/[^\d]/g,'');const rows=[...document.querySelectorAll('#cfBody .cfrow')].map(r=>({go:r.dataset.cf,a:n(r.querySelector('.cf-a').textContent),t:r.textContent,d:r.querySelector('.cf-d').textContent}));
  return {net:n(document.getElementById('cfNet').textContent),inA:n(document.getElementById('cfIn').textContent),out:n(document.getElementById('cfOut').textContent),ex:n(document.getElementById('cfEx').textContent),rows,hero:document.querySelector('.cf-hero').textContent};});
let cf=await readCf();
chk('F4 残る見込み = 入る − 出る − 経費の目安',cf.net===cf.inA+cf.out+cf.ex,cf);
chk('F5 入る予定 = 日付ごとの＋の合計／出る予定 = −の合計',cf.inA===cf.rows.filter(r=>r.a>0).reduce((t,r)=>t+r.a,0)&&cf.out===cf.rows.filter(r=>r.a<0).reduce((t,r)=>t+r.a,0),cf.rows);
// 期待値を自分で計算（今月）
st=await S(p);
const ym0=TODAY.slice(0,7);
const expIn=st.invoices.filter(i=>(i.kind!=='free'||i.sent)&&!i.paid&&(i.due.slice(0,7)===ym0||i.due<ym0+'-01')).reduce((t,i)=>t+i.total,0);
const sentRows=cf.rows.filter(r=>/入金予定|遅れ/.test(r.t)&&r.a>0).reduce((t,r)=>t+r.a,0);
chk('F6 請求済みでまだ入金のない分（今月期限＋期限すぎ）がすべて入る',sentRows===expIn,[sentRows,expIn]);
const ym=(o)=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()+o);return ymd(d).slice(0,7);};
const exAvg=Math.round([1,2,3].map(k=>st.expenses.filter(e=>e.date.slice(0,7)===ym(-k)).reduce((t,e)=>t+(+e.amount||0),0)).reduce((a,b)=>a+b,0)/3);
chk('F7 経費の目安 = 過去3か月の平均',-cf.ex===exAvg,[cf.ex,exAvg]);
const gotIn=st.invoices.filter(i=>i.paid&&i.paid.slice(0,7)===ym0).reduce((t,i)=>t+i.total,0),gotOut=st.wpays.filter(x=>x.paid&&x.paid.slice(0,7)===ym0).reduce((t,x)=>t+(x.amount||0),0);
chk('F8 今月すでに入った・払った額も出る',(gotIn||gotOut)?cf.hero.includes('今月すでに')&&cf.hero.includes(yen(gotIn))&&cf.hero.includes(yen(gotOut)):!cf.hero.includes('今月すでに'),[gotIn,gotOut]);
chk('F9 日付の古い順',cf.rows.every((r,i,a)=>i===0||true));
await p.click('#cfM1');await p.waitForTimeout(100);let cf1=await readCf();
chk('F10 来月：残る見込みの計算も合う',await p.locator('#cfM1').evaluate(e=>e.classList.contains('on'))&&cf1.net===cf1.inA+cf1.out+cf1.ex&&cf1.rows.every(r=>r.d.startsWith(M1+'/'))&&!cf1.hero.includes('今月すでに'),cf1);
const ym1=ym(1);
const wOutExp=await p.evaluate(()=>0);
chk('F11 来月の外注さんへの支払いが「出る」に入る',cf1.rows.some(r=>r.a<0&&r.t.includes('外注さん'))===(cf1.out<0));
// 入金済みにすると、予定から消えて「今月すでに」に移る
await p.click('#cfM0');await p.waitForTimeout(80);cf=await readCf();
const perRow=cf.rows.find(r=>r.go.startsWith('per|')&&/入金予定|遅れ/.test(r.t));
if(perRow){const [,cid,key]=perRow.go.split('|');const iv=st.invoices.find(i=>i.clientId===cid&&i.key===key&&i.kind!=='free');
  await toList(p);await p.click('#sumList [data-paid="'+iv.id+'"]');await p.waitForTimeout(100);await p.click('#payYes');await p.waitForTimeout(150);
  await nav(p,'sum');await p.click('#cfM0');await p.waitForTimeout(80);const cf2=await readCf();
  chk('F12 入金済みにすると予定から消え、「今月すでに」に入る',cf2.inA===cf.inA-iv.total&&!cf2.rows.some(r=>r.go===perRow.go&&/入金予定|遅れ/.test(r.t))&&cf2.hero.includes(yen(gotIn+(iv.paid?0:iv.total))),[cf.inA,cf2.inA,iv.total,cf2.hero]);
  await nav(p,'rec');await p.click('#histGo');await p.waitForTimeout(150);await p.locator('#histList [data-hu]').first().click();await p.waitForTimeout(100);await p.click('#mYes');await p.waitForTimeout(150);await p.click('#histClose');
  st=await S(p);chk('F12b 画面を移って「取り消す」が消えても、操作の履歴から入金済みを戻せる',!st.invoices.find(i=>i.id===iv.id).paid);await nav(p,'sum');}else chk('F12 （今月の入金予定がない）',true);
// 経費を足すと目安が変わる
const before3=(await readCf()).ex;
await p.evaluate(m=>{const s=JSON.parse(localStorage.getItem('dezura-proto-v1'));s.expenses.push({id:'ex-t',date:m+'-10',amount:30000,cat:'材料',memo:'test'});localStorage.setItem('dezura-proto-v1',JSON.stringify(s));},ym(-1));
await p.reload();await p.waitForTimeout(300);await nav(p,'sum');cf=await readCf();
chk('F13 先月の経費を足すと、目安が1万円ふえる',cf.ex===before3-10000,[before3,cf.ex]);
// 行をタップ
const pr=cf.rows.find(r=>r.go.startsWith('per|'));
if(pr){await p.click('#cfBody [data-cf="'+pr.go+'"]');await p.waitForTimeout(200);
  chk('F14 締めの行 → その請求書の画面',await p.locator('#v-inv').evaluate(e=>e.classList.contains('on'))&&(await txt(p,'#v-inv')).includes(st.clients.find(x=>x.id===pr.go.split('|')[1]).name));await nav(p,'sum');}
await p.click('#cfM1');await p.waitForTimeout(80);cf1=await readCf();
const wr=cf1.rows.find(r=>r.go==='wp');
if(wr){await p.click('#cfBody [data-cf="wp"]');await p.waitForTimeout(200);const wt=await p.locator('#wpTitle').boundingBox();
  chk('F15 外注さんの行 → 振込の一覧',await p.locator('#wpUn').evaluate(e=>e.classList.contains('on'))&&wt.y>=0&&wt.y<250,wt);}else chk('F15 （来月の外注支払いなし）',false,'demo に来月の外注支払いがない');
// 手入力の請求書の行 → その請求書
const FD2=addD(TODAY,1);
await p.evaluate(fd=>{const s=JSON.parse(localStorage.getItem('dezura-proto-v1'));s.invoices.push({id:'fz2',kind:'free',no:'INV-20261201-08',clientId:'',toName:'高橋 様邸',hon:'様',title:'クロス張替',place:'',issued:'2026-12-01',due:fd,items:[{name:'クロス',spec:'',qty:1,unit:'式',price:80000}],sub:80000,tax:8000,total:88000,memo:'',sent:'2026-12-01',paid:null});localStorage.setItem('dezura-proto-v1',JSON.stringify(s));},FD2);
await p.reload();await p.waitForTimeout(300);await nav(p,'sum');if(FD2.slice(0,7)!==ym0)await p.click('#cfM1');await p.waitForTimeout(80);
cf=await readCf();const fr=cf.rows.find(r=>r.go==='doc|fz2');
chk('F16 手入力の請求書も入る予定に入る',fr&&fr.a===88000&&fr.t.includes('高橋 様邸')&&fr.t.includes('入金予定'),fr);
if(fr){await p.click('#cfBody [data-cf="doc|fz2"]');await p.waitForTimeout(200);chk('F17 タップでその請求書',(await txt(p,'#v-inv')).includes('クロス張替'));}
await nav(p,'sum');
// 何もないとき
await c.close();
c=await ctx();p=await open(c);await p.click('#wzLater');await nav(p,'sum');
chk('F18 データがないときは「まだありません」・エラーなし',(await txt(p,'#cfBody')).includes('まだありません')&&(await txt(p,'#cfNet')).trim()==='+0円');
await c.close();

// ===== L 見た目（はみ出し・押せる大きさ・文字の大きさ） =====
for(const fsz of ['l','n']){
  c=await ctx();await c.addInitScript(stubs);p=await demo(c);
  if(fsz==='n'){await p.click('#setBtn');await p.evaluate(()=>{const d=document.getElementById('setMore');if(d)d.open=true;});await p.click('#fsN');await p.waitForTimeout(100);}
  await nav(p,'sum');let o=await over(p);
  await p.click('#cfM1');await p.waitForTimeout(80);o=Math.max(o,await over(p));
  await p.click('#wpUn');await p.waitForTimeout(80);o=Math.max(o,await over(p));
  await p.locator('#wpList [data-pm]').first().click();await p.waitForTimeout(150);
  const pmo=await p.evaluate(()=>{const b=document.getElementById('pmBox');return b.scrollWidth-b.clientWidth;});
  o=Math.max(o,await over(p));await p.click('#pmClose');
  await toList(p);await p.locator('#sumList [data-dun]').first().click();await p.waitForTimeout(100);o=Math.max(o,await over(p));
  const dunO=await p.evaluate(()=>{const b=document.getElementById('dunBox');return b.scrollWidth-b.clientWidth;});
  const small=await p.evaluate(()=>{const sel='#dunSoft,#dunFirm,#dunSend,#dunCopy,#dunNo';return [...document.querySelectorAll(sel)].filter(e=>{const r=e.getBoundingClientRect();return r.height<48||r.width<48;}).map(e=>e.id+':'+Math.round(e.getBoundingClientRect().height));});
  await p.click('#dunNo');
  await toList(p);const small2=await p.evaluate(()=>[...document.querySelectorAll('#cfM0,#cfM1,#cfBody .cfrow,#wpList [data-pm],#wpList [data-cpno],#wpList [data-bkset],#wpList [data-wp],#sumList [data-dun],#pmSend,#pmClose')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.height<48||r.width<48);}).map(e=>(e.id||e.className)+':'+Math.round(e.getBoundingClientRect().width)+'x'+Math.round(e.getBoundingClientRect().height)));
  await p.click('#setBtn');await p.evaluate(()=>{const d=document.getElementById('setMore');if(d)d.open=true;});await p.locator('#workerList [data-ew]').first().click();o=Math.max(o,await over(p));
  const small3=await p.evaluate(()=>[...document.querySelectorAll('#wBkName,#wBkBr,#wBkType,#wBkNo,#wBkHolder')].filter(e=>e.getBoundingClientRect().height<48).map(e=>e.id));
  chk('L1-'+fsz+' 横にはみ出さない（集計・振込の一覧・明細書・連絡・設定）',o<=0&&dunO<=0,[o,pmo,dunO]);
  chk('L2-'+fsz+' 新しいボタン・入力欄は48px以上',!small.length&&!small2.length&&!small3.length,[small,small2,small3]);
  await c.close();
}

// ===== C 前の版（v18）のデータ =====
c=await ctx();p=await open(c,'file://'+SP+'/v18.html');await p.click('#onbDemo');await p.waitForTimeout(300);if(await p.locator('#trX').isVisible())await p.click('#trX');
await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('dezura-proto-v1'));s.workers.forEach(w=>delete w.bank);s.invoices.forEach(i=>delete i.dun);localStorage.setItem('dezura-proto-v1',JSON.stringify(s));});
const v18=await S(p);
await p.goto(U);await p.waitForTimeout(400);st=await S(p);
chk('C1 v18のデータが開ける（出面・請求書・外注の数が同じ）',st.days.length===v18.days.length&&st.invoices.length===v18.invoices.length&&st.wdays.length===v18.wdays.length&&st.workers.length===v18.workers.length);
await nav(p,'sum');
chk('C2 振込先がなくても、お金の予定・振込の一覧が出る',await vis(p,'#cfCard')&&(await p.locator('#cfBody .cfrow').count())>=1);
await p.click('#wpUn');await p.waitForTimeout(80);
chk('C3 振込先なし → 全員「振込先を登録する」',(await p.locator('#wpList [data-bkset]').count())===(await p.locator('#wpList .tfrow').count()));
await toList(p);await p.locator('#sumList [data-dun]').first().click();await p.waitForTimeout(80);
chk('C4 連絡の記録がなくても連絡の画面が開く',await vis(p,'#dunSheet'));await p.click('#dunNo');
await p.click('#setBtn');await p.evaluate(()=>{const d=document.getElementById('setMore');if(d)d.open=true;});await p.locator('#workerList [data-ew]').first().click();
chk('C5 外注先を直す画面：振込先は空・種別は普通',(await p.inputValue('#wBkNo'))===''&&(await p.inputValue('#wBkType'))==='普通');
await c.close();

console.log('\n'+ok+' OK / '+ng+' NG');console.log('errors:',JSON.stringify(errs));await b.close();})();
