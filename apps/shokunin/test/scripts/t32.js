// 前の版（v22）のデータが v23 でそのまま開けるか：件数・金額・入金・外注の支払い・バックアップの復元
const {chromium,devices}=require('playwright');(async()=>{
const SP=process.argv[2]||require('os').tmpdir(),OLD='file://'+SP+'/v22.html',NEW='file:///home/user/-/apps/shokunin/pwa/index.html';
const b=await chromium.launch();const errs=[];let ok=0,ng=0;
function chk(n,c,x){if(c){ok++;console.log('OK ',n);}else{ng++;console.log('NG ',n,x===undefined?'':JSON.stringify(x).slice(0,600));}}
// 1) v22 でお試しデータ＋請求済み・入金済み・外注の支払いを作る
let c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1});let p=await c.newPage();p.on('pageerror',e=>errs.push('old:'+e.message));
await p.goto(OLD);await p.waitForTimeout(300);
if(await p.locator('#onbDemo').isVisible())await p.click('#onbDemo');await p.waitForTimeout(500);if(await p.locator('#trX').isVisible())await p.click('#trX');if(await p.locator('#mYes').isVisible())await p.click('#mYes');await p.waitForTimeout(300);
await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('dezura-proto-v1'));
  s.estimates=s.estimates||[];s.invoices.push({id:'fr1',kind:'free',to:'架空商事',title:'手入力の請求書',no:'F-1',issued:'2026-03-05',due:'2026-04-30',items:[{name:'作業',qty:3,unit:'式',price:3333,rate:10}],total:10999,sub:9999,paid:'2026-04-10',sent:true});
  localStorage.setItem('dezura-proto-v1',JSON.stringify(s));});
await p.reload();await p.waitForTimeout(300);
const oldS=await p.evaluate(()=>localStorage.getItem('dezura-proto-v1'));
await p.click('nav [data-v="sum"]');await p.waitForTimeout(250);await p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true));
const oldAnn=await p.$$eval('#annTbl tfoot td',t=>t.map(x=>x.textContent));
await p.click('#annPaid');await p.waitForTimeout(150);const oldAnnP=await p.$$eval('#annTbl tfoot td',t=>t.map(x=>x.textContent));
const oldEarn=await p.textContent('#dEarn'),oldUnpaid=await p.textContent('#dUnpaid');
// バックアップ（文字）を v22 で作る
await p.click('#setBtn');await p.waitForTimeout(150);
const oldBk=oldS;
await c.close();
const O=JSON.parse(oldS);
// 2) v23 で開く
c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1});
await c.addInitScript(s=>{if(!sessionStorage.getItem('__init')&&!localStorage.getItem('dezura-proto-v1')){localStorage.setItem('dezura-proto-v1',s);sessionStorage.setItem('__init','1');}},oldS);
p=await c.newPage();p.on('pageerror',e=>errs.push('new:'+e.message));await p.goto(NEW);await p.waitForTimeout(400);
const N0=await p.evaluate(()=>localStorage.getItem('dezura-proto-v1'));chk('C0 開いただけでは保存の中身を書き換えない（何か操作して保存したときに新しい形になる）',N0===oldS);
await p.click('nav [data-v="sum"]');await p.waitForTimeout(200);await p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true));await p.waitForTimeout(300);
const N=await p.evaluate(()=>JSON.parse(localStorage.getItem('dezura-proto-v1')));
const K=['days','wdays','expenses','invoices','clients','sites','workers','wpays','estimates'];
chk('C1 件数がすべて同じ（'+K.map(k=>k+' '+(O[k]||[]).length).join('・')+'）',K.every(k=>(O[k]||[]).length===(N[k]||[]).length),K.map(k=>[k,(O[k]||[]).length,(N[k]||[]).length]));
chk('C2 出面の中身は1件も変わらない',JSON.stringify(O.days)===JSON.stringify(N.days).replace(/,"who":"me"/g,''));
chk('C3 経費・外注さんの出面も変わらない',JSON.stringify(O.expenses)===JSON.stringify(N.expenses)&&JSON.stringify(O.wdays)===JSON.stringify(N.wdays));
const paidOld=O.invoices.filter(i=>i.paid);
chk('C4 入金済みの請求書には「入金」が1件ずつ足され、額は請求額と同じ',paidOld.every(i=>{const n=N.invoices.find(x=>x.id===i.id);return n.paid===i.paid&&n.pays.length===1&&n.pays[0].a===i.total&&n.pays[0].d===i.paid&&n.pays[0].k==='入金';}),paidOld.length);
chk('C5 未入金の請求書は入金の記録なし（残り＝請求額）',O.invoices.filter(i=>!i.paid&&i.total).every(i=>{const n=N.invoices.find(x=>x.id===i.id);return n.pays.length===0;}));
chk('C6 外注さんの支払いに id が付き、払い方は空のまま（勝手に決めない）',N.wpays.every(x=>x.id&&(x.how===''||x.how==='振込'||x.how==='現金'||x.how==='その他')));
chk('C7 前の版の手入力の請求書は、前の丸め方のまま（金額が変わらない）',N.invoices.find(x=>x.id==='fr1').total===10999);
await p.click('nav [data-v="sum"]');await p.waitForTimeout(250);await p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true));
const newAnn=await p.$$eval('#annTbl tfoot td',t=>t.map(x=>x.textContent));
await p.click('#annPaid');await p.waitForTimeout(150);const newAnnP=await p.$$eval('#annTbl tfoot td',t=>t.map(x=>x.textContent));
chk('C8 年間集計（請求した額で）の合計が前の版と同じ',JSON.stringify(oldAnn)===JSON.stringify(newAnn),[oldAnn,newAnn]);
chk('C9 年間集計（入金された額で）の合計が前の版と同じ',JSON.stringify(oldAnnP)===JSON.stringify(newAnnP),[oldAnnP,newAnnP]);
chk('C10 今月の稼ぎ・未入金も同じ',(await p.textContent('#dEarn'))===oldEarn&&(await p.textContent('#dUnpaid'))===oldUnpaid,[oldEarn,oldUnpaid,await p.textContent('#dEarn'),await p.textContent('#dUnpaid')]);
// 3) v22 のバックアップを v23 に戻す（中身の確認→置き換え）
await p.evaluate(()=>{localStorage.setItem('dezura-proto-v1',JSON.stringify({}));});
await c.close();
c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1});p=await c.newPage();p.on('pageerror',e=>errs.push('new2:'+e.message));await p.goto(NEW);await p.waitForTimeout(300);
if(await p.locator('#wzLater').isVisible())await p.click('#wzLater');
await p.click('#setBtn');await p.evaluate(()=>{document.getElementById('setMore').open=true;document.getElementById('bkBox').hidden=false;});
await p.evaluate(()=>{const d=document.getElementById('bkTxtBox');if(d)d.open=true;document.getElementById('bkBox').hidden=false;});await p.fill('#bkText',oldBk);await p.click('#pasteBtn');await p.waitForTimeout(200);
const M=await p.textContent('#m3Msg');
chk('C11 v22のバックアップ：戻す前に件数と期間が出る',M.includes('出面 '+O.days.length+'件')&&M.includes('請求書 '+O.invoices.length+'件')&&M.includes('記録の期間'),M.slice(0,300));
await p.locator('#m3Btns button').first().click();await p.waitForTimeout(400);
const R=await p.evaluate(()=>JSON.parse(localStorage.getItem('dezura-proto-v1')));
chk('C12 戻したあと件数が同じ',K.every(k=>(O[k]||[]).length===(R[k]||[]).length));
chk('C13 画面のエラーなし',errs.length===0,errs);
console.log('TOTAL',ok,'OK',ng,'NG');await b.close();})();
