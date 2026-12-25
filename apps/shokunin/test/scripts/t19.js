const {chromium,devices}=require('playwright');const fs=require('fs');(async()=>{
async function toList(p){if(!(await p.locator('#sumList').isVisible())){await p.click('nav [data-v="inv"]');await p.waitForTimeout(120);if(!(await p.locator('#perBox').isVisible()))await p.click('#isPer');await p.evaluate(()=>{const d=document.getElementById('fList');if(d)d.open=true;});await p.waitForTimeout(120);}}

const SP=process.argv[2],U='file:///home/user/-/apps/shokunin/pwa/index.html',OLD='file://'+SP+'/v14.html',IMG=SP+'/img/';
const b=await chromium.launch();const errs=[];let ok=0,ng=0;
function chk(name,cond,extra){if(cond){ok++;console.log('OK ',name);}else{ng++;console.log('NG ',name,extra===undefined?'':JSON.stringify(extra));}}
const later=async p=>{if(await p.locator('#wizSheet').isVisible())await p.click('#wzLater');};
async function ctx(){return b.newContext({...devices['iPhone 13'],deviceScaleFactor:1,acceptDownloads:true});}
async function open(c,u){const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>{errs.push('native dialog: '+d.message());d.dismiss();});await p.goto(u||U);await p.waitForTimeout(400);return p;}
const S=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('dezura-proto-v1')||'null'));
const vis=(p,sel)=>p.locator(sel).first().isVisible();
const txt=(p,sel)=>p.textContent(sel);
async function pick(p,sel,files){const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click(sel)]);await fc.setFiles(files);await p.waitForTimeout(1500);}
const idbKeys=p=>p.evaluate(()=>new Promise(res=>{const r=indexedDB.open('dezura-photos');r.onsuccess=()=>{const t=r.result.transaction('full');const q=t.objectStore('full').getAllKeys();q.onsuccess=()=>res(q.result);};}));
async function viewerSize(p){await p.waitForFunction(()=>{const i=document.querySelector('#phImg');return i&&i.complete&&i.naturalWidth>300;},null,{timeout:5000}).catch(()=>{});
  return p.evaluate(()=>{const i=document.querySelector('#phImg');return [i.naturalWidth,i.naturalHeight,(i.src||'').length,!document.querySelector('#phView').hidden];});}

// ===== X v14 のデータがそのまま読める =====
let c=await ctx();let p=await open(c,OLD);
await p.click('#onbDemo');await p.waitForTimeout(200);if(await p.locator('#trX').isVisible())await p.click('#trX');
await later(p);await p.click('nav [data-v="sum"]').then(()=>p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true)));await toList(p);await p.locator('#sumList .row:has(.tag.todo)').first().locator('.l').click();await p.click('#sentBtn');
await later(p);await p.click('nav [data-v="exp"]');await p.fill('#eAmt','1234');await p.click('#eAdd');
const old=await S(p);await p.close();
p=await open(c,U);let st=await S(p);
chk('X1 v14のデータ：出面・請求書・外注・経費の件数が同じ',st.days.length===old.days.length&&st.invoices.length===old.invoices.length&&st.wdays.length===old.wdays.length&&st.workers.length===old.workers.length&&st.expenses.length===old.expenses.length&&st.days.length>0);
chk('X2 前の経費の項目名は書き換えない',st.expenses.some(x=>x.cat==='燃料・ガソリン')&&st.expenses.every((x,i)=>x.cat===old.expenses[i].cat));
await later(p);await p.click('nav [data-v="exp"]');
chk('X3 前の項目の経費も一覧に出る',(await txt(p,'#expList')).includes('燃料・ガソリン')||(await txt(p,'#expList')).includes('道具・工具')||(await txt(p,'#expList')).includes('交通費・駐車場'),(await txt(p,'#expList')).slice(0,200));
await later(p);await p.click('nav [data-v="sum"]').then(()=>p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true)));await toList(p);const x4=(await p.locator('#sumList .tag.sent').count())>=1;await p.click('nav [data-v="sum"]');await p.waitForTimeout(150);chk('X4 請求済みと外注の支払いが出る',x4&&await vis(p,'#wpSec'));
await c.close();

// ===== E 経費：レシート写真＋選択＋金額 =====
c=await ctx();p=await open(c);
await p.click('#onbDemo');await p.waitForTimeout(200);if(await p.locator('#trX').isVisible())await p.click('#trX');
await later(p);await p.click('nav [data-v="exp"]');
chk('E1 項目6つ・払い方3つがボタン',(await p.locator('#eCats [data-cat]').count())===6&&(await p.locator('#ePays [data-pay]').count())===3);
chk('E2 日付は今日・金額は数字キー',(await p.inputValue('#eDate'))===await p.evaluate(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');})&&(await p.getAttribute('#eAmt','inputmode'))==='numeric');
await pick(p,'#ePhBtn',IMG+'receipt.jpg');
chk('E3 写真を選ぶと小さい画像が出る',await vis(p,'#ePrev')&&await p.locator('#ePrevView img').count()===1&&!(await vis(p,'#ePhBtn')));
await p.click('#eCats [data-cat="道具"]');await p.fill('#eAmt','2980');await p.click('#ePays [data-pay="カード"]');
await p.fill('#eShop','ホームセンター〇');
chk('E4 お店の候補（前の入力から）',(await p.locator('#eShopC [data-cand]').count())>=1&&(await txt(p,'#eShopC')).includes('ホームセンター〇〇'),await txt(p,'#eShopC'));
await p.locator('#eShopC [data-cand]',{hasText:'ホームセンター〇〇'}).click();
chk('E5 候補を押すと入る',(await p.inputValue('#eShop'))==='ホームセンター〇〇');
await p.click('#eAdd');st=await S(p);
const ex=st.expenses[st.expenses.length-1];
chk('E6 写真つきで保存（項目・金額・払い方・お店）',ex.cat==='道具'&&ex.amount===2980&&ex.pay==='カード'&&ex.shop==='ホームセンター〇〇'&&/^p/.test(ex.photo),ex);
chk('E7 localStorage には写真の番号だけ（データが小さい）',JSON.stringify(st).length<60000&&!JSON.stringify(st).includes('data:image'),JSON.stringify(st).length);
let keys=await idbKeys(p);chk('E8 写真はIndexedDBに',keys.includes(ex.photo));
await p.locator('#expList [data-vx="'+ex.id+'"]').click();
let vs=await viewerSize(p);chk('E9 一覧の写真をタップで拡大・長い辺1280px',vs[3]&&Math.max(vs[0],vs[1])===1280&&vs[1]>vs[0],vs);
await p.screenshot({path:SP+'/v15-viewer.png'});
// 差し替え
await pick(p,'#phRe',IMG+'card.jpg');st=await S(p);
const ex2=st.expenses.find(x=>x.id===ex.id);
chk('E10 差し替え',ex2.photo!==ex.photo&&/^p/.test(ex2.photo));
chk('E11a 差し替えると拡大画面は閉じて取り消しが出る',!(await vis(p,'#phView'))&&await vis(p,'#undoBtn'));
await p.click('#undoBtn');st=await S(p);chk('E12 差し替えの取り消し',st.expenses.find(x=>x.id===ex.id).photo===ex.photo);
await p.locator('#expList [data-vx="'+ex.id+'"]').click();vs=await viewerSize(p);chk('E11 拡大画面を開くと、前のお知らせは消える',vs[3]&&!(await p.locator('#toast').evaluate(e=>e.classList.contains('on'))),vs);await p.click('#phClose');
// 消す
await p.locator('#expList [data-vx="'+ex.id+'"]').click();await p.click('#phDel');st=await S(p);
chk('E13 写真を消す',st.expenses.find(x=>x.id===ex.id).photo===''&&(await p.locator('#expList [data-vx="'+ex.id+'"]').count())===0);
await p.click('#undoBtn');chk('E14 消すの取り消し',(await S(p)).expenses.find(x=>x.id===ex.id).photo===ex.photo);
// メモの候補
await p.fill('#eMemo','');chk('E15 メモの候補',(await p.locator('#eMemoC [data-cand]').count())>=1);
// 写真なしでも今まで通り
await p.fill('#eAmt','500');await p.click('#eCats [data-cat="食事"]');await p.click('#eAdd');st=await S(p);
chk('E16 写真なしでも追加できる',st.expenses[st.expenses.length-1].cat==='食事'&&st.expenses[st.expenses.length-1].photo==='');
await p.locator('#expList').scrollIntoViewIfNeeded();await p.screenshot({path:SP+'/v15-exp-list.png'});
await p.evaluate(()=>window.scrollTo(0,0));await p.screenshot({path:SP+'/v15-exp.png'});
// CSV
const [d1]=await Promise.all([p.waitForEvent('download'),p.click('#csvBtn')]);const csv=fs.readFileSync(await d1.path(),'utf8');
chk('E17 CSVに払い方・お店・写真あり',csv.includes('日付,項目,金額,払い方,お店,現場,メモ,レシートの写真')&&csv.includes(',道具,2980,カード,ホームセンター〇〇,'),csv.split('\r\n').filter(l=>l.includes('2980')));

// ===== W 名刺写真で外注先 =====
await later(p);await p.click('#setBtn');await p.evaluate(()=>{const d=document.getElementById('setMore');if(d)d.open=true;});
await pick(p,'#wCardBtn',IMG+'card.jpg');
chk('W1 名刺の写真が付く',await vis(p,'#wCardPrev')&&(await p.locator('#wCardView img').count())===1);
await p.fill('#wName','鈴木 次郎');await p.fill('#wDaily','16000');await p.fill('#wTel','09011112222');
chk('W2 電話は数字キー（tel）',(await p.getAttribute('#wTel','inputmode'))==='tel');
await p.click('#wAdd');st=await S(p);
const wk=st.workers.find(w=>w.name==='鈴木 次郎');
chk('W3 名刺つきで外注先を登録',wk&&/^p/.test(wk.card)&&wk.daily===16000&&wk.tel==='09011112222'&&!(await vis(p,'#wCardPrev')),wk);
await p.locator('#workerList [data-vc="'+wk.id+'"]').click();
vs=await viewerSize(p);chk('W4 一覧の名刺をタップで拡大',vs[3]&&vs[0]===1280,vs);
await p.screenshot({path:SP+'/v15-card.png'});
await p.click('#phClose');
// 編集で名刺が出る
await p.locator('#workerList [data-ew="'+wk.id+'"]').click();
chk('W5 編集すると名刺も出る',await vis(p,'#wCardPrev'));
await p.click('#wCardDel');await p.click('#wAdd');st=await S(p);chk('W6 名刺を外して更新',st.workers.find(w=>w.id===wk.id).card==='');
await p.locator('#workerList [data-ew="'+wk.id+'"]').click();await pick(p,'#wCardBtn',IMG+'card.jpg');await p.click('#wAdd');
st=await S(p);chk('W7 名刺を付け直して更新',/^p/.test(st.workers.find(w=>w.id===wk.id).card));

// ===== S 現場写真2枚以上 =====
await later(p);await p.click('nav [data-v="rec"]');await p.click('#recMoreS');await p.click('#memoBtn');
chk('S1 現場のメモ・写真の画面',await vis(p,'#memoSheet')&&(await txt(p,'#memoBody')).includes('現場の写真（0枚）'));
await p.click('#memoBody [data-pl="施工前"]');
await pick(p,'#memoBody [data-addsp]',[IMG+'site1.jpg',IMG+'site2.jpg']);
st=await S(p);let sid=st.sites.find(s=>s.photos.length);
chk('S2 写真2枚を一度に付ける（施工前）',sid&&sid.photos.length===2&&sid.photos.every(x=>x.label==='施工前'),st.sites.map(s=>s.photos));
await p.click('#memoBody [data-pl="施工後"]');await pick(p,'#memoBody [data-addsp]',[IMG+'site2.jpg']);
st=await S(p);sid=st.sites.find(s=>s.id===sid.id);
chk('S3 3枚目（施工後）',sid.photos.length===3&&sid.photos[2].label==='施工後');
chk('S4 一覧に3枚・種類と日付',(await p.locator('#memoBody .phgrid .thumb img').count())===3&&(await txt(p,'#memoBody .phgrid')).includes('施工後'));
await p.screenshot({path:SP+'/v15-site.png'});
await p.locator('#memoBody [data-sp="1"]').click();vs=await viewerSize(p);
chk('S5 タップで拡大（横長1280px）',vs[3]&&vs[0]===1280,vs);
await p.click('#phDel');st=await S(p);chk('S6 1枚消す',st.sites.find(s=>s.id===sid.id).photos.length===2&&(await p.locator('#memoBody .phgrid .thumb').count())===2);
await p.click('#undoBtn');chk('S7 消すの取り消し',(await S(p)).sites.find(s=>s.id===sid.id).photos.length===3&&(await p.locator('#memoBody .phgrid .thumb').count())===3);
await p.click('#memoClose');
// 設定の現場一覧から
await later(p);await p.click('#setBtn');await p.evaluate(()=>{const d=document.getElementById('setMore');if(d)d.open=true;});
chk('S8 設定の現場一覧に写真の枚数',(await txt(p,'#siteList')).includes('写真3枚'));
await p.locator('#siteList [data-ms="'+sid.id+'"]').click();chk('S9 設定からメモ・写真を開ける',await vis(p,'#memoSheet')&&(await p.locator('#memoBody .phgrid .thumb').count())===3);
await p.click('#memoClose');

// ===== G 44px =====
const small={};
for(const v of ['rec','exp','set']){await later(p);await p.click((v==='set'?'#setBtn':'nav [data-v="'+v+'"]'));
  if(v==='set'){await p.evaluate(()=>document.querySelectorAll('details').forEach(d=>d.open=true));}
  if(v==='exp'){await pick(p,'#ePhBtn',IMG+'receipt.jpg');}
  small[v]=await p.evaluate(()=>[...document.querySelectorAll('section.on button,section.on input,section.on select,section.on summary,nav button,#memoSheet button,#phView button')].filter(e=>e.getClientRects().length&&e.type!=='file').map(e=>[e.id||e.textContent.trim().slice(0,10),Math.round(e.getBoundingClientRect().height)]).filter(x=>x[1]<48));}
await later(p);await p.click('nav [data-v="rec"]');await p.evaluate(()=>{document.querySelector('#recMore').open=true;});await p.click('#memoBtn');
small.sheet=await p.evaluate(()=>[...document.querySelectorAll('#memoSheet button')].filter(e=>e.getClientRects().length).map(e=>[e.textContent.trim().slice(0,10),Math.round(e.getBoundingClientRect().height)]).filter(x=>x[1]<48));
await p.click('#memoClose');
chk('G1 タップ対象48px以上（経費・設定・現場写真）',Object.values(small).every(a=>a.length===0),small);

// ===== B バックアップ（写真つき）→全部消す→戻す =====
await later(p);await p.click('#setBtn');await p.evaluate(()=>{const d=document.getElementById('setMore');if(d)d.open=true;});
const nIds=await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('dezura-proto-v1'));const ids=new Set();s.expenses.forEach(x=>x.photo&&ids.add(x.photo));s.workers.forEach(w=>w.card&&ids.add(w.card));s.sites.forEach(t=>t.photos.forEach(q=>ids.add(q.id)));return ids.size;});
await p.click('#expBtn');await p.waitForSelector('#bkFlow:not([hidden])',{timeout:5000});
chk('B1 写真の枚数と大きさを出す',(await txt(p,'#bkSave')).includes('写真'+nIds+'枚')&&(await txt(p,'#bkSave')).includes('MB'),await txt(p,'#bkSave'));
chk('B2 文字のバックアップには写真を入れない（注意書き）',!(await p.inputValue('#bkText')).includes('data:image')&&(await txt(p,'#bkInfo')).includes('写真は入りません'));
const [d2]=await Promise.all([p.waitForEvent('download'),p.click('#bkSave')]);const bkPath=SP+'/bk15.json';fs.copyFileSync(await d2.path(),bkPath);
const bk=JSON.parse(fs.readFileSync(bkPath,'utf8'));
chk('B3 ファイルに写真が入っている',Object.keys(bk.photos).length===nIds&&Object.values(bk.photos).every(x=>x.f.startsWith('data:image/jpeg')),Object.keys(bk.photos).length);
await p.click('#resetBtn');await p.click('#mYes');await p.waitForTimeout(300);
chk('B4 全部消すと写真も消える',(await idbKeys(p)).length===0);
await later(p);await p.click('#setBtn');await p.evaluate(()=>{const d=document.getElementById('setMore');if(d)d.open=true;});
const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('#impBtn')]);await fc.setFiles(bkPath);await p.locator('#m3Btns button').first().click();await p.waitForTimeout(1500);
st=await S(p);keys=await idbKeys(p);
chk('B5 戻すと写真も戻る',keys.length===nIds&&st.expenses.some(x=>x.photo)&&(await txt(p,'#toast')).includes('写真 '+nIds+'枚'),[keys.length,await txt(p,'#toast')]);
await later(p);await p.click('nav [data-v="exp"]');const vx=st.expenses.find(x=>x.photo);
await p.evaluate(()=>document.querySelector('#expList').scrollIntoView());
await p.locator('#expList [data-vx="'+vx.id+'"]').click();vs=await viewerSize(p);chk('B6 戻した写真を拡大できる',vs[3]&&vs[0]>300,vs);
await p.click('#phClose');
// 大きいときの警告（20枚相当を入れて確認）
await p.evaluate(async()=>{const big='data:image/jpeg;base64,'+'A'.repeat(400000);const s=JSON.parse(localStorage.getItem('dezura-proto-v1'));
  const site=s.sites[0];await new Promise(res=>{const r=indexedDB.open('dezura-photos');r.onsuccess=()=>{const t=r.result.transaction(['full','thumb'],'readwrite');for(let i=0;i<15;i++){t.objectStore('full').put(big,'pbig'+i);t.objectStore('thumb').put('','pbig'+i);site.photos.push({id:'pbig'+i,label:'その他',date:'2026-12-01'});}t.oncomplete=res;};});
  localStorage.setItem('dezura-proto-v1',JSON.stringify(s));});
await p.reload();await p.waitForTimeout(500);await later(p);await p.click('#setBtn');await p.evaluate(()=>{const d=document.getElementById('setMore');if(d)d.open=true;});await p.click('#expBtn');await p.waitForSelector('#bkFlow:not([hidden])',{timeout:8000});
chk('B7 大きいときは警告',(await p.locator('#bkInfo.bkwarn').count())===1&&(await txt(p,'#bkInfo')).includes('大きく'),await txt(p,'#bkInfo'));
await p.screenshot({path:SP+'/v15-bk.png'});
// ===== C 使わなくなった写真は次に開いたときに消える =====
await later(p);await p.click('nav [data-v="exp"]');const before=(await idbKeys(p)).length;
const delId=(await S(p)).expenses.find(x=>x.photo);
await p.evaluate(id=>{const s=JSON.parse(localStorage.getItem('dezura-proto-v1'));s.expenses=s.expenses.filter(x=>x.id!==id);localStorage.setItem('dezura-proto-v1',JSON.stringify(s));},delId.id);
await p.reload();await p.waitForTimeout(800);
keys=await idbKeys(p);chk('C1 使っていない写真は次に開いたとき消える',!keys.includes(delId.photo)&&keys.length===before-1,[before,keys.length]);
await c.close();

// ===== O 古いバックアップ（写真なし） =====
c=await ctx();p=await open(c);
const obk=fs.readFileSync(SP+'/bk.json','utf8');
await later(p);await p.click('#setBtn');await p.evaluate(()=>{const d=document.getElementById('setMore');if(d)d.open=true;});await p.click('#pasteBtn');await p.evaluate(()=>{const d=document.getElementById('bkTxtBox');if(d)d.open=true;document.getElementById('bkBox').hidden=false;});await p.fill('#bkText',obk);await p.click('#pasteBtn');await p.locator('#m3Btns button').first().click();
st=await S(p);const o=JSON.parse(obk);
chk('O1 古いバックアップも読める',st.days.length===o.days.length&&st.expenses.every(x=>x.photo==='')&&st.sites.every(s=>Array.isArray(s.photos)));
await c.close();
console.log('errors',JSON.stringify(errs));console.log('OK',ok,'NG',ng);await b.close();})();
