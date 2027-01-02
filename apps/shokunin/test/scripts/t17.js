const {chromium,devices}=require('playwright');const fs=require('fs');(async()=>{
async function toList(p){if(!(await p.locator('#sumList').isVisible())){await p.click('nav [data-v="inv"]');await p.waitForTimeout(120);if(!(await p.locator('#perBox').isVisible()))await p.click('#isPer');await p.evaluate(()=>{const d=document.getElementById('fList');if(d)d.open=true;});await p.waitForTimeout(120);}}

const SP=process.argv[2],U='file:///home/user/-/apps/shokunin/pwa/index.html',OLD='file://'+SP+'/v13.html';
const b=await chromium.launch();const errs=[];let ok=0,ng=0;
function chk(name,cond,extra){if(cond){ok++;console.log('OK ',name);}else{ng++;console.log('NG ',name,extra===undefined?'':JSON.stringify(extra));}}
const later=async p=>{if(await p.locator('#wizSheet').isVisible())await p.click('#wzLater');};
async function ctx(){return b.newContext({...devices['iPhone 13'],deviceScaleFactor:1,acceptDownloads:true});}
async function open(c,u){const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>{errs.push('native dialog: '+d.message());d.dismiss();});await p.goto(u||U);await p.waitForTimeout(300);return p;}
const S=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('dezura-proto-v1')||'null'));
const vis=(p,sel)=>p.locator(sel).first().isVisible();
const txt=(p,sel)=>p.textContent(sel);
const pad=n=>(n<10?'0':'')+n;const now=new Date();const ym=now.getFullYear()+'-'+pad(now.getMonth()+1);
const D1=ym+'-01',D2=ym+'-02',D3=ym+'-03',D4=ym+'-04';
async function setDate(p,d){await p.fill('#recDate',d);await p.dispatchEvent('#recDate','change');}
async function dl(p,sel){const [d]=await Promise.all([p.waitForEvent('download'),p.click(sel)]);const path=await d.path();return [d.suggestedFilename(),fs.readFileSync(path,'utf8')];}

// ===== M 旧版（v13）のデータがそのまま出る =====
let c=await ctx();let p=await open(c,OLD);
await p.click('#onbDemo');await p.waitForTimeout(200);if(await p.locator('#trX').isVisible())await p.click('#trX');
await later(p);await p.click('nav [data-v="sum"]').then(()=>p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true)));
await toList(p);const todoRow=p.locator('#sumList .row:has(.tag.todo)').first();await todoRow.locator('.l').click();await p.click('#sentBtn');
const old=await S(p);
const oldRec=await p.evaluate(()=>{document.querySelector('nav [data-v="rec"]').click();return document.querySelectorAll('#recList .row').length;});
await later(p);await p.click('nav [data-v="sum"]').then(()=>p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true)));await toList(p);const oldSum=await p.locator('#sumList .row').count();const oldEarn=await txt(p,'#dEarn');
await p.close();
p=await open(c,U);
let st=await S(p);
chk('M1 旧版のデータ（同じ保存場所）を新版で読める',st.days.length===old.days.length&&st.invoices.length===old.invoices.length&&st.days.length>0,[st.days.length,old.days.length]);
chk('M2 旧版の出面一覧の件数が同じ',(await p.locator('#recList .row').count())===oldRec,[oldRec]);
chk('M3 旧データには外注の項目がない（読むだけでは足さない）',old.workers===undefined);
await later(p);await p.click('nav [data-v="sum"]').then(()=>p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true)));
await toList(p);chk('M4 集計の請求一覧・今月の稼ぎが同じ',(await p.locator('#sumList .row').count())===oldSum&&(await txt(p,'#dEarn'))===oldEarn,[oldSum,oldEarn]);
await toList(p);chk('M5 請求済みの請求書が残っている',(await p.locator('#sumList .tag.sent').count())>=1);
chk('M6 外注がない人には支払い欄を出さない',!(await vis(p,'#wpSec')));
await toList(p);await p.locator('#sumList .row:has(.tag.sent)').first().locator('.l').click();
chk('M7 旧データの請求書が開ける',await vis(p,'#invView .inv')&&(await txt(p,'#invView')).includes('御請求書'));
await c.close();

// ===== W 外注先2人 → 出面 → 支払い集計・現場利益 =====
c=await ctx();p=await open(c);
await later(p);await p.click('#setBtn');await p.evaluate(()=>{const d=document.getElementById('setMore');if(d)d.open=true;});
await p.fill('#meName','テスト工業');await p.click('#meSave');
await p.fill('#cName','株式会社テスト');await p.click('#cAdd');await p.click('#staffList [data-est="me"]');await p.fill('#stUnit','20000');await p.click('#stAdd');
await p.fill('#sName','A邸');await p.click('#sAdd');await p.fill('#sName','B邸');await p.click('#sAdd');
// 外注先を設定から2人
await p.fill('#wName','田中 一郎');await p.fill('#wDaily','15000');await p.click('#wMore summary');await p.fill('#wTel','090-1234-5678');await p.fill('#wOt','2000');await p.click('#wAdd');
await p.fill('#wName','佐藤 健');await p.fill('#wDaily','12000');await p.click('#wAdd');
st=await S(p);
chk('W1 外注先を2人登録',st.workers.length===2&&st.workers[0].daily===15000&&st.workers[0].otRate===2000&&st.workers[0].tel==='090-1234-5678'&&st.workers[1].daily===12000,st.workers);
chk('W2 一覧に2人',(await p.locator('#workerList .row').count())===2);
// 編集
await p.locator('#workerList [data-ew]').nth(1).click();await p.click('#wMore summary');await p.fill('#wMemo','インボイスなし');await p.click('#wAdd');
st=await S(p);chk('W3 編集できる',st.workers[1].memo==='インボイスなし'&&st.workers.length===2);
// 記録：外注
await later(p);await p.click('nav [data-v="rec"]');
chk('W4 今日のカードが出る（外注の行と金額）',await vis(p,'#todayBox')&&await vis(p,'#tdW')&&await vis(p,'#tdMoney'));
await p.click('#whoW');
chk('W5 外注の画面：外注さんのボタンと1日/半日',await vis(p,'#wChips [data-w]')&&(await p.locator('#waChips [data-wa]').count())===2&&!(await vis(p,'#nkChips')));
// 12/01 A邸 田中＋佐藤 1日（タップ：田中・佐藤・記録）
await setDate(p,D1);
await p.locator('#siteChips [data-s]',{hasText:'A邸'}).click();
await p.locator('#wChips [data-w]',{hasText:'田中'}).click();await p.locator('#wChips [data-w]',{hasText:'佐藤'}).click();
chk('W6 記録ボタンに内容',(await txt(p,'#recBtn')).includes('田中 一郎、佐藤 健・1日'),await txt(p,'#recBtn'));
await p.click('#recBtn');st=await S(p);
chk('W7 2人分を1回で記録',st.wdays.length===2&&st.wdays.every(r=>r.date===D1&&r.amount===1),st.wdays);
chk('W8 取り消しトースト',await vis(p,'#undoBtn'));
await p.click('#undoBtn');chk('W9 取り消すと消える',(await S(p)).wdays.length===0);
await p.click('#recBtn');
// 12/02 A邸 田中 半日＋残業2時間
await setDate(p,D2);
await p.locator('#wChips [data-w]',{hasText:'佐藤'}).click();// 佐藤を外す
await p.click('#waChips [data-wa="0.5"]');await p.click('#recMoreS');await p.click('#otChips [data-o="2"]');await p.click('#recBtn');
// 12/03 B邸 佐藤 1日＋残業1時間（残業単価なし）
await setDate(p,D3);
await p.locator('#siteChips [data-s]',{hasText:'B邸'}).click();
await p.locator('#wChips [data-w]',{hasText:'田中'}).click();await p.locator('#wChips [data-w]',{hasText:'佐藤'}).click();
await p.click('#waChips [data-wa="1"]');await p.click('#recMoreS');await p.click('#otChips [data-o="1"]');await p.waitForTimeout(80);
chk('W9b (v33) 残業単価が空の佐藤さんだけ、残業代の付け方を聞く',(await txt(p,'#otS')).includes('佐藤 健さん'));await p.click('#otNone');await p.click('#recBtn');
st=await S(p);
chk('W10 外注の出面4件',st.wdays.length===4,st.wdays.map(r=>[r.date,r.amount,r.ot]));
// 自分の出面：12/01・12/02 A邸 1人工
await p.click('#whoMe');
await p.locator('#siteChips [data-s]',{hasText:'A邸'}).click();
await setDate(p,D1);await p.click('#nkChips [data-n="1"]');await p.click('#recBtn');
await setDate(p,D2);await p.click('#recBtn');
st=await S(p);chk('W11 自分の出面も今まで通り',st.days.length===2&&st.days.every(d=>d.unit===20000));
// 経費 A邸 3,000円
await later(p);await p.click('nav [data-v="exp"]');await p.fill('#eDate',D1);await p.fill('#eAmt','3000');
await p.selectOption('#eSite',{label:await p.locator('#eSite option',{hasText:'A邸'}).first().textContent()});await p.click('#eAdd');
st=await S(p);chk('W12 経費（A邸）',st.expenses.length===1&&st.expenses[0].siteId===st.sites.find(s=>s.name==='A邸').id);
// 一覧
await later(p);await p.click('nav [data-v="rec"]');await setDate(p,D1);
const rows=await p.locator('#recList .row').count();
chk('W13 月の一覧に自分2件＋外注4件',rows===6,rows);
chk('W14 外注の行に「外注」の印と金額',(await p.locator('#recList .row:has(.tag.gai)').count())===4&&(await txt(p,'#recList')).includes('11,500円'));
// 支払い集計
await later(p);await p.click('nav [data-v="sum"]').then(()=>p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true)));
chk('W15 外注の支払い欄が出る',await vis(p,'#wpSec'));
const wl=await txt(p,'#wpList');
const tanaka=await p.locator('#wpList .row',{hasText:'田中'}).textContent(),sato=await p.locator('#wpList .row',{hasText:'佐藤'}).textContent();
chk('W16 田中：1.5日・残業2時間・26,500円',tanaka.includes('出面日数 1.5日（1日×1・半日×1）')&&tanaka.includes('残業2時間')&&tanaka.includes('26,500円'),tanaka);
chk('W17 佐藤：2日・残業1時間・24,000円・「付けない」を選んだので注意は出さない（v33）',sato.includes('出面日数 2日')&&sato.includes('残業1時間')&&sato.includes('24,000円')&&!sato.includes('残業代が0円')&&!sato.includes('残業は時間だけ'),sato);
chk('W18 合計 55,550円・未払い 55,550円（税抜50,500円に外注さんごとの消費税を足した額）',(await txt(p,'#wpTotal')).includes('55,550円')&&(await txt(p,'#wpTotal')).includes('うち未払い 55,550円'),await txt(p,'#wpTotal'));
// 現場ごとの利益
const pa=await p.locator('#siteNet .row',{hasText:'A邸'}).textContent(),pb=await p.locator('#siteNet .row',{hasText:'B邸'}).textContent();
chk('W19 A邸：売上40,000 − 外注費38,500 − 経費3,000 ＝ −1,500',pa.includes('売上 40,000円')&&pa.includes('− 外注費 38,500円')&&pa.includes('− 経費 3,000円')&&pa.includes('−1,500円'),pa);
chk('W20 B邸：売上0（未入力）− 外注費12,000 − 経費0（未入力）＝ −12,000',pb.includes('売上 0円（未入力）')&&pb.includes('− 外注費 12,000円')&&pb.includes('− 経費 0円（未入力）')&&pb.includes('−12,000円'),pb);
chk('W21 今月の収支に外注費を含む',(await txt(p,'#sumNetL')).includes('外注費')&&(await txt(p,'#sumNet'))==='−13,500円',[await txt(p,'#sumNetL'),await txt(p,'#sumNet')]);
await p.screenshot({path:SP+'/v14-sum.png'});
await p.locator('#wpTitle').scrollIntoViewIfNeeded();await p.screenshot({path:SP+'/v14-sum-wp.png'});
// 今日のカード
await later(p);await p.click('nav [data-v="rec"]');
const money=await txt(p,'#tdMoney');
chk('W22 記録の画面：今月の外注費（税抜）50,500円・外注支払い待ち（税込）55,550円',money.includes('今月の外注費（税抜）50,500円')&&(await txt(p,'#hmWpA'))==='55,550円',[money,await txt(p,'#hmWpA')]);
// 支払い済み
await later(p);await p.click('nav [data-v="sum"]').then(()=>p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true)));
await p.locator('#wpList .row',{hasText:'田中'}).locator('[data-wp]').click();await p.waitForTimeout(80);if(await p.locator('#wpaySheet').isVisible())await p.click('#wpayGo');
st=await S(p);chk('W23 支払い済みにできる',st.wpays.length===1&&st.wpays[0].amount===29150);
chk('W24 未払いが26,400円に（税抜24,000円＋消費税）',(await txt(p,'#wpTotal')).includes('うち未払い 26,400円'));
await p.click('#undoBtn');chk('W25 支払い済みの取り消し',(await S(p)).wpays.length===0);
await p.locator('#wpList .row',{hasText:'田中'}).locator('[data-wp]').click();await p.waitForTimeout(80);if(await p.locator('#wpaySheet').isVisible())await p.click('#wpayGo');await p.waitForTimeout(100);
chk('W26 チェックの見た目',await p.locator('#wpList .row',{hasText:'田中'}).locator('.chk.on').count()===1);
// 支払い済みの締めは記録・削除できない
await later(p);await p.click('nav [data-v="rec"]');
chk('W27 今日のカードの未払いも26,400円',(await txt(p,'#hmWpA'))==='26,400円');
await p.click('#whoW');await setDate(p,D4);
await p.locator('#wChips [data-w]',{hasText:'佐藤'}).click();await p.locator('#wChips [data-w]',{hasText:'田中'}).click();// 田中だけ選ぶ
chk('W28 田中だけ選択中',(await txt(p,'#recBtn')).includes('田中 一郎・1日')&&!(await txt(p,'#recBtn')).includes('佐藤'),await txt(p,'#recBtn'));
let before=(await S(p)).wdays.length;await p.click('#recBtn');
chk('W29 支払い済みの人は記録できない',(await S(p)).wdays.length===before&&(await txt(p,'#toast')).includes('支払い済み'),await txt(p,'#toast'));
await setDate(p,D1);
const tRow=p.locator('#recList .row',{hasText:'田中'}).first();await tRow.locator('[data-delw]').click();
chk('W30 支払い済みの記録は消せない',(await S(p)).wdays.length===before&&(await txt(p,'#toast')).includes('消せません'));
// 佐藤の記録は消せる＋取り消し
await p.locator('#recList .row',{hasText:'佐藤'}).first().locator('[data-delw]').click();
chk('W31 未払いの外注記録は消せる',(await S(p)).wdays.length===before-1);
await p.click('#undoBtn');chk('W32 削除の取り消し',(await S(p)).wdays.length===before);
// 昨日と同じ：12/02 ← 12/01（自分1・田中（支払い済み）は除く・佐藤1）
await setDate(p,D2);const bd=(await S(p)).days.length,bw=(await S(p)).wdays.length;
await p.click('#recMoreS');await p.click('#copyBtn');st=await S(p);
const ct=await txt(p,'#toast');
chk('W33 昨日と同じ：足りない人だけコピー（支払い済みの人・もう記録がある人は除く＝v33）',st.days.length===bd&&st.wdays.length===bw+1&&ct.includes('外注1件')&&ct.includes('自分（もう記録あり）')&&ct.includes('田中 一郎さん（支払い済み）'),ct);
await p.click('#undoBtn');st=await S(p);chk('W34 コピーの取り消し',st.days.length===bd&&st.wdays.length===bw);
// カレンダー
await p.click('#modeCal');
chk('W35 カレンダーに外注の人数',(await p.locator('#calGrid [data-day="'+D1+'"] .kw').textContent())==='外注2人');
await p.click('#calGrid [data-day="'+D1+'"]');
chk('W36 日の一覧に外注の行',(await p.locator('#calDay .tag.gai').count())===2);
await p.click('#modeList');
// ===== CSV =====
await later(p);await p.click('nav [data-v="sum"]').then(()=>p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true)));
let [fn,csv]=await dl(p,'#wpCsv');
fs.writeFileSync(SP+'/gaichu.csv',csv);
const L=csv.split('\r\n');
chk('C1 外注費CSVのファイル名',fn==='gaichu-'+now.getFullYear()+'.csv',fn);
chk('C2 月の行：今月 50,500円・延べ3.5日',L.includes((now.getMonth()+1)+'月,50500,3.5'),L.slice(0,18));
chk('C3 外注先ごと：田中 1.5日・2時間・26500・未払い0／佐藤 2日・1時間・24000・未払い24000',L.includes('田中 一郎,1.5,2,26500,0,090-1234-5678,')&&L.includes('佐藤 健,2,1,24000,24000,,'),L.filter(l=>l.startsWith('田中')||l.startsWith('佐藤')));
chk('C4 締めごとの支払い状況（税抜・消費税・支払い額）',L.some(l=>l.includes(',田中 一郎,1.5,26500,2650,29150,支払い済み,'))&&L.some(l=>l.includes(',佐藤 健,2,24000,2400,26400,未払い,')),L.filter(l=>l.includes('月締め')));
chk('C5 明細4行',L.filter(l=>/^\d{4}-\d\d-\d\d,/.test(l)).length===4);
await later(p);await p.click('nav [data-v="exp"]');
[fn,csv]=await dl(p,'#csvBtn');const L2=csv.split('\r\n');
chk('C6 確定申告CSVに外注費の列（収入40,000−経費3,000−外注費50,500）',L2.some(l=>l.startsWith('月,')&&l.includes('外注費'))&&L2.includes((now.getMonth()+1)+'月,40000,4000,44000,3000,50500,-13500'),L2.slice(3,8));
chk('C7 確定申告CSVに外注先ごとの年間',L2.includes('田中 一郎,1.5,26500')&&L2.includes('佐藤 健,2,24000'));
// ===== 設定：ロック =====
await later(p);await p.click('#setBtn');await p.evaluate(()=>{const d=document.getElementById('setMore');if(d)d.open=true;});
chk('S1 支払い済みがあると外注の締め日は変えられない',await p.locator('#wClose').isDisabled());
await p.locator('#workerList [data-dw]').first().click();
chk('S2 記録がある外注先は消せない',(await txt(p,'#toast')).includes('消せません')&&!(await vis(p,'#modal')));
const bIdx=await p.locator('#siteList .row').evaluateAll(rs=>rs.findIndex(r=>r.textContent.includes('B邸')));
await p.locator('#siteList [data-ds]').nth(bIdx).click();
chk('S3 外注の記録だけがある現場も消せない',(await txt(p,'#toast')).includes('消せません')&&!(await vis(p,'#modal')));
await p.evaluate(()=>document.querySelectorAll('details').forEach(d=>d.open=false));
await p.screenshot({path:SP+'/v14-set.png',fullPage:true});
// ===== バックアップに外注を含む =====
await p.click('#expBtn');const bkText=await p.inputValue('#bkText');const bk=JSON.parse(bkText);
chk('B1 バックアップに外注データ',bk.workers.length===2&&bk.wdays.length===4&&bk.wpays.length===1&&bk.wclose===31);
await p.evaluate(()=>{const d=document.getElementById('setMore');if(d)d.open=true;});await p.click('#resetBtn');await p.click('#mYes');
chk('B2 全部消した',(await S(p)).wdays.length===0);
await p.evaluate(()=>{const d=document.getElementById('bkTxtBox');if(d)d.open=true;document.getElementById('bkBox').hidden=false;});await p.fill('#bkText',bkText);await p.click('#pasteBtn');await p.locator('#m3Btns button').first().click();
st=await S(p);
chk('B3 バックアップから外注も戻る',st.workers.length===2&&st.wdays.length===4&&st.wpays.length===1&&(await txt(p,'#toast')).includes('外注 4件'),await txt(p,'#toast'));
// ===== 44px（外注の画面・支払い欄・設定） =====
const small={};
for(const v of ['rec','sum','set']){await later(p);await p.click((v==='set'?'#setBtn':'nav [data-v="'+v+'"]'));
  if(v==='rec'){await p.click('#whoW');await p.click('#wChips [data-neww]');await p.evaluate(()=>{document.querySelector('#recMore').open=true;});}
  if(v==='set'){await p.evaluate(()=>document.querySelectorAll('details').forEach(d=>d.open=true));}
  small[v]=await p.evaluate(()=>[...document.querySelectorAll('section.on button,section.on input,section.on select,section.on summary,nav button')].filter(e=>e.getClientRects().length&&e.type!=='file').map(e=>[e.id||e.textContent.trim().slice(0,10),Math.round(e.getBoundingClientRect().height)]).filter(x=>x[1]<48));}
chk('G1 タップ対象48px以上',Object.values(small).every(a=>a.length===0),small);
await c.close();

// ===== 古いバックアップ（外注の項目なし） =====
c=await ctx();p=await open(c);
const obk=fs.readFileSync(SP+'/bk.json','utf8');
await later(p);await p.click('#setBtn');await p.evaluate(()=>{const d=document.getElementById('setMore');if(d)d.open=true;});await p.evaluate(()=>{const d=document.getElementById('setMore');if(d)d.open=true;});await p.click('#pasteBtn');await p.evaluate(()=>{const d=document.getElementById('bkTxtBox');if(d)d.open=true;document.getElementById('bkBox').hidden=false;});await p.fill('#bkText',obk);await p.click('#pasteBtn');await p.locator('#m3Btns button').first().click();
st=await S(p);const o=JSON.parse(obk);
chk('O1 古いバックアップ：出面・請求書そのまま＋外注は空',st.days.length===o.days.length&&st.invoices.length===o.invoices.length&&Array.isArray(st.workers)&&st.workers.length===0&&st.wclose===31);
chk('O2 外注を使っていないと今日のカードは1行',await vis(p,'#todayBox')&&!(await vis(p,'#tdW'))&&!(await vis(p,'#tdMoney')));
await later(p);await p.click('nav [data-v="sum"]').then(()=>p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true)));chk('O3 集計：支払い欄なし・利益に外注費の項目なし',!(await vis(p,'#wpSec'))&&!(await txt(p,'#siteNet')).includes('外注費'));
await c.close();

// ===== お試しデータ・画面の見た目 =====
c=await ctx();p=await open(c);
await p.click('#onbDemo');await p.waitForTimeout(200);if(await p.locator('#trX').isVisible())await p.click('#trX');
st=await S(p);
chk('D1 お試しデータに外注2人と記録',st.workers.length===2&&st.wdays.length>10&&st.wpays.length>=1);
chk('D2 今日のカード',await vis(p,'#tdW')&&(await txt(p,'#tdW')).length>3,await txt(p,'#tdW'));
await p.screenshot({path:SP+'/v14-rec.png'});
await p.click('#whoW');await p.screenshot({path:SP+'/v14-rec-w.png'});
const wbox=await p.locator('#waChips').boundingBox(),rbar=await p.locator('#recBar').boundingBox();
console.log('waChips bottom',wbox.y+wbox.height,'recBar top',rbar.y);
await p.click('#todayBox');await p.waitForTimeout(300);
const wt=await p.locator('#wpTitle').boundingBox();
chk('D3 今日のカード→集計の支払い欄へ',await vis(p,'#v-sum')&&wt.y>=0&&wt.y<300,wt);
await p.screenshot({path:SP+'/v14-today-jump.png'});
await later(p);await p.click('nav [data-v="rec"]');await p.click('#modeCal');await p.screenshot({path:SP+'/v14-cal.png'});
await c.close();
console.log('errors',JSON.stringify(errs));console.log('OK',ok,'NG',ng);await b.close();})();
