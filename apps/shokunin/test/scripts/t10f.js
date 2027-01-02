const {chromium,devices}=require('playwright');const fs=require('fs');(async()=>{
async function toList(p){if(!(await p.locator('#sumList').isVisible())){await p.click('nav [data-v="inv"]');await p.waitForTimeout(120);if(!(await p.locator('#perBox').isVisible()))await p.click('#isPer');await p.evaluate(()=>{const d=document.getElementById('fList');if(d)d.open=true;});await p.waitForTimeout(120);}}
const SP=process.argv[2],U='file:///home/user/-/apps/shokunin/pwa/index.html';
const b=await chromium.launch();const errs=[];let ok=0,ng=0;
function chk(name,cond,extra){if(cond){ok++;console.log('OK ',name);}else{ng++;console.log('NG ',name,extra===undefined?'':JSON.stringify(extra));}}
const later=async p=>{if(await p.locator('#wizSheet').isVisible())await p.click('#wzLater');};
async function page(){const c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1,acceptDownloads:true});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>{errs.push('native dialog: '+d.message());d.dismiss();});await p.goto(U);await p.waitForTimeout(300);return [c,p];}
const S=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('dezura-proto-v1')||'null'));
const vis=(p,sel)=>p.locator(sel).isVisible();
// A 初回案内
let [c,p]=await page();
chk('A1 空のとき案内が出る',await vis(p,'#onb'));
chk('A2 空のとき記録欄は隠れる',!(await vis(p,'#recMain'))&&!(await vis(p,'#recBtn')));
chk('A3 次にすることは2つだけ（屋号・名前／元請・単価・現場）',(await p.locator('#onb1').count())===1&&(await p.locator('#onb2').count())===1&&(await p.locator('#onb3').count())===0);
await p.click('#wzLater');await p.screenshot({path:SP+'/v8-onb.png'});
await p.click('#setBtn');await p.fill('#meName','テスト工業');await p.click('#meSave');await p.click('nav [data-v="rec"]');
chk('A5 屋号を入れると1が済み',await vis(p,'#v-rec')&&await p.locator('#onb1').evaluate(e=>e.classList.contains('done')));
await p.click('#setBtn');chk('A6 設定から元請を足せる・詳細は閉じている',!(await p.locator('#cMore').evaluate(e=>e.open)));
await p.fill('#cName','株式会社テスト');await p.click('#cAdd');await p.click('#staffList [data-est="me"]');await p.fill('#stUnit','20000');await p.click('#stAdd');
let st=await S(p);chk('A7 元請は既定 末日締め・翌月末',st.clients[0].close===31&&st.clients[0].pay==='m1end',st.clients[0]);
await p.click('nav [data-v="rec"]');await p.click('#onbWiz');await p.waitForTimeout(100);chk('A8 元請があれば、聞くのは現場の名前だけ',await vis(p,'#wzSite')&&!(await vis(p,'#wzCName'))&&!(await vis(p,'#wzCUnit')));
await p.fill('#wzSite','A邸');await p.click('#wzNext');await p.waitForTimeout(150);if(await vis(p,'#qkSheet'))await p.click('#qkNo');
chk('A9 3つそろうと案内が消え記録欄が出る',!(await vis(p,'#onb'))&&await vis(p,'#recMain')&&await p.locator('#recForm').scrollIntoViewIfNeeded().then(()=>p.waitForTimeout(80)).then(()=>vis(p,'#recBtn')));
// B 記録と取り消し
await p.click('#nkChips [data-n="0.5"]');
chk('B0 記録ボタンに内容が出る',(await p.textContent('#recBtn')).includes('A邸・0.5人工'),await p.textContent('#recBtn'));
const rb=await p.locator('#recBtn').boundingBox(),nb=await p.locator('nav').boundingBox();
chk('B1 記録ボタンが画面下に固定（ナビの上）',Math.abs(rb.y+rb.height+8+10-nb.y)<20||rb.y+rb.height<=nb.y,[rb,nb]);
await p.click('#recBtn');st=await S(p);
chk('B2 記録できた',st.days.length===1&&st.days[0].ninku===0.5);
chk('B3 取り消しトーストが出る',await vis(p,'#undoBtn')&&(await p.textContent('#toast')).includes('記録しました'));
const tb=await p.locator('#toast').boundingBox();chk('B4 トーストが記録ボタンに重ならない',tb.y+tb.height<=rb.y+2,[tb,rb]);
await p.screenshot({path:SP+'/v8-undo.png'});
await p.click('#undoBtn');st=await S(p);chk('B5 取り消すと消える',st.days.length===0);
await p.click('#recBtn');await p.waitForTimeout(5400);chk('B6 5秒で取り消しは消え記録は残る',!(await p.locator('#toast').evaluate(e=>e.classList.contains('on')||e.classList.contains('act')))&&(await S(p)).days.length===1);
await p.click('#recList [data-del]');chk('B7 削除は確認なし',!(await vis(p,'#modal'))&&(await S(p)).days.length===0);
await p.click('#undoBtn');chk('B8 削除を取り消すと戻る',(await S(p)).days.length===1);
// C 最近使った順
await later(p);await p.click('#setBtn');await p.evaluate(()=>{const d=document.getElementById('setMore');if(d)d.open=true;});await p.fill('#sName','B邸');await p.click('#sAdd');await later(p);await p.click('nav [data-v="rec"]');
let first=await p.locator('#siteChips [data-s]').first().textContent();chk('C1 追加した現場が先頭',first.startsWith('B邸'),first);
await p.locator('#siteChips [data-s]').nth(1).click();await p.click('#recBtn');await p.waitForTimeout(100);if(await p.locator('#m3').isVisible())await p.locator('#m3Btns button',{hasText:'追加する'}).click();/* v23：同じ日・同じ現場なら「追加する」 */
first=await p.locator('#siteChips [data-s]').first().textContent();chk('C2 記録した現場が先頭',first.startsWith('A邸'),first);
// 残業・昨日と同じ
await p.click('#recMoreS');await p.click('#otChips [data-o="2"]');if(await p.locator('#otSheet').isVisible())await p.click('#otNone');/* v33：初めての残業は付け方を聞く */
chk('F1 残業を選ぶと折りたたみ見出しに出る',(await p.textContent('#recMoreS')).includes('2時間'));
await p.click('#recBtn');await p.waitForTimeout(100);if(await p.locator('#m3').isVisible())await p.locator('#m3Btns button',{hasText:'追加する'}).click();st=await S(p);chk('F2 残業つきで記録',st.days.some(d=>d.ot===2));
const t=new Date();const y=new Date(t);y.setDate(t.getDate()+1);const ymd=d=>d.toISOString().slice(0,10);
await p.fill('#recDate',ymd(new Date(t.getFullYear(),t.getMonth(),t.getDate()+1,12)));await p.dispatchEvent('#recDate','change');
await p.click('#recMoreS');await p.click('#copyBtn');st=await S(p);
chk('F3 前日と同じ（確認なし）',!(await vis(p,'#modal'))&&st.days.length===6,st.days.length);
await p.click('#undoBtn');chk('F4 コピーの取り消し',(await S(p)).days.length===3);
await c.close();
// D 集計・未請求→請求書
[c,p]=await page();
await p.click('#onbDemo');await p.waitForTimeout(200);if(await p.locator('#trX').isVisible())await p.click('#trX');
chk('D0 お試しデータで案内が消える',!(await vis(p,'#onb')));
await p.screenshot({path:SP+'/v8-rec.png'});
await p.screenshot({path:SP+'/v8-rec-full.png',fullPage:true});
await later(p);await p.click('nav [data-v="sum"]').then(()=>p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true)));
chk('D1 集計の上に3つの数字',await vis(p,'#dEarn')&&await vis(p,'#dTodoAmt')&&await vis(p,'#dUnpaid'));
await p.screenshot({path:SP+'/v8-sum.png'});
await toList(p);const todoRow=p.locator('#sumList .row:has(.tag.todo)').first();
const key=await todoRow.getAttribute('data-go');
await todoRow.locator('.l').click();
chk('D2 未請求の行→その請求書',await vis(p,'#v-inv')&&(await p.inputValue('#invClient'))+'|'+(await p.inputValue('#invPeriod'))===key,key);
const pb=await p.locator('#pdfBtn').boundingBox(),sb=await p.locator('#shareBtn').boundingBox();
chk('D3 PDFボタンが一番大きく上',pb.height>sb.height&&pb.y<sb.y,[pb,sb]);
await p.screenshot({path:SP+'/v8-inv.png'});
await later(p);await p.click('nav [data-v="sum"]').then(()=>p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true)));await p.click('#dTodo');
chk('D4 未請求の数字→請求書',await vis(p,'#v-inv')&&(await p.inputValue('#invPeriod'))!=='');
// 入金済み undo
await p.click('#sentBtn');await later(p);await p.click('nav [data-v="sum"]').then(()=>p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true)));
await toList(p);const pid=await p.locator('#sumList [data-paid]').first().getAttribute('data-paid');
await toList(p);await p.locator('#sumList [data-paid]').first().click();await p.click('#payYes');chk('D5 入金済み（入金日を入れるシート→入金済みにする）',!!(await S(p)).invoices.find(i=>i.id===pid).paid);
await p.click('#undoBtn');chk('D6 入金済みの取り消し',!(await S(p)).invoices.find(i=>i.id===pid).paid);
// 経費
await later(p);await p.click('nav [data-v="exp"]');await p.fill('#eAmt','3000');await p.click('#eAdd');
let ne=(await S(p)).expenses.length;await p.click('#undoBtn');chk('E1 経費追加の取り消し',(await S(p)).expenses.length===ne-1);
await p.locator('#expList [data-dx]').first().click();chk('E2 経費削除は確認なし',!(await vis(p,'#modal'))&&(await S(p)).expenses.length===ne-2);
await p.click('#undoBtn');chk('E3 経費削除の取り消し',(await S(p)).expenses.length===ne-1);
const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#csvBtn')]);chk('E4 CSV',dl.suggestedFilename().startsWith('shinkoku-junbi-'));
// カレンダー・週・メモ
await later(p);await p.click('nav [data-v="rec"]');await p.click('#modeCal');chk('F5 カレンダー',(await p.locator('#calGrid [data-day]').count())>27);
await p.click('#modeWeek');const before=(await S(p)).days.length;
const wb=p.locator('#wkRows [data-wn="0"]:not([disabled])').first();await wb.click();
await p.click('#undoBtn');chk('F6 週まとめ＋取り消し',(await S(p)).days.length===before);
await p.click('#modeList');await p.click('#recMoreS');await p.click('#memoBtn');chk('F7 現場メモ',await vis(p,'#memoSheet'));await p.click('#memoClose');
// 44px
const small={};
for(const v of ['rec','sum','inv','exp','set']){await later(p);await p.click((v==='set'?'#setBtn':'nav [data-v="'+v+'"]'));
  if(v==='set'){await p.evaluate(()=>document.querySelectorAll('details').forEach(d=>d.open=true));}
  if(v==='rec'){await p.evaluate(()=>{document.querySelector('#recMore').open=true;});}
  const r=await p.evaluate(()=>[...document.querySelectorAll('section.on button,section.on input,section.on select,section.on summary,nav button')].filter(e=>e.getClientRects().length&&e.type!=='file').map(e=>[e.id||e.textContent.trim().slice(0,10),Math.round(e.getBoundingClientRect().height)]).filter(x=>x[1]<48));
  small[v]=r;}
chk('G1 タップ対象48px以上',Object.values(small).every(a=>a.length===0),small);
// 残す確認
await later(p);await p.click('#setBtn');await p.evaluate(()=>{const d=document.getElementById('setMore');if(d)d.open=true;});await p.click('#resetBtn');chk('G2 全削除は確認が出る',await vis(p,'#modal'));await p.click('#mNo');
await p.locator('#siteList [data-ds]').last().click();
chk('G3 現場削除（出面ありは不可のトースト or 確認）',await vis(p,'#modal')||(await p.textContent('#toast')).includes('消せません'));
await p.evaluate(()=>document.querySelectorAll('details').forEach(d=>d.open=false));
await p.screenshot({path:SP+'/v8-set.png'});
await c.close();
// 空の状態
[c,p]=await page();
await later(p);await p.click('nav [data-v="sum"]').then(()=>p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true)));chk('H1 集計の空→記録ボタン',await vis(p,'#sumGoRec'));await p.screenshot({path:SP+'/v8-sum-empty.png'});
await p.click('#sumGoRec');chk('H2 押すと記録へ',await vis(p,'#v-rec'));
await later(p);await p.click('nav [data-v="inv"]');chk('H3 請求書の空→元請を入れる',await vis(p,'#invGoC'));
await p.click('#invGoC');chk('H4 押すと元請欄',await p.evaluate(()=>document.activeElement.id)==='cName');
await later(p);await p.click('nav [data-v="exp"]');chk('H5 経費の空→ボタン',await vis(p,'#expGo'));
// E 古いバックアップ
const bk=fs.readFileSync(SP+'/bk.json','utf8');
await later(p);await p.click('#setBtn');await p.evaluate(()=>{const d=document.getElementById('setMore');if(d)d.open=true;});await p.click('#pasteBtn');await p.evaluate(()=>{const d=document.getElementById('bkTxtBox');if(d)d.open=true;document.getElementById('bkBox').hidden=false;});await p.fill('#bkText',bk);await p.click('#pasteBtn');await p.locator('#m3Btns button').first().click();
st=await S(p);const orig=JSON.parse(bk);
chk('I1 古いバックアップを読める',st.days.length===orig.days.length&&st.clients.length===orig.clients.length,[st.days.length,orig.days.length]);
chk('I2 読み込み後に記録欄が出る',await vis(p,'#v-rec')&&await p.evaluate(()=>document.getElementById('recForm').scrollIntoView()).then(()=>p.waitForTimeout(80)).then(()=>vis(p,'#recBtn'))&&!(await vis(p,'#onb')));
await later(p);await p.click('nav [data-v="sum"]').then(()=>p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true)));chk('I3 集計の数字',(await p.textContent('#dEarn'))!=='');
await c.close();
console.log('errors',JSON.stringify(errs));console.log('OK',ok,'NG',ng);await b.close();})();
