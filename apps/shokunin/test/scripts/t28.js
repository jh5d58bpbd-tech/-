// 通しテスト：1年分の架空データ（出面288・外注384・経費240・請求書38）を入れて、画面・CSV・請求書・支払明細書の数字を手計算と照合する
const {chromium,devices}=require('playwright');const fs=require('fs');(async()=>{
const SP=process.argv[2],U=process.argv[3]||'file:///home/user/-/apps/shokunin/pwa/index.html',SHOT=process.argv[4]||'';
const YR=2025,state=fs.readFileSync(SP+'/year.json','utf8'),H=JSON.parse(fs.readFileSync(SP+'/year_hand.json','utf8'));
const b=await chromium.launch();const errs=[];let ok=0,ng=0;const R=[];
function chk(n,c,x){R.push((c?'OK ':'NG ')+n+(c||x===undefined?'':' '+JSON.stringify(x).slice(0,300)));if(c){ok++;console.log('OK ',n);}else{ng++;console.log('NG ',n,x===undefined?'':JSON.stringify(x).slice(0,400));}}
const pdfGo=async p=>{await p.click('#pdfBtn');await p.waitForTimeout(120);if(await p.locator('#chkSheet').isVisible())await p.click('#chkGo');};/* v23：送る前の確認が出たら「このまま」 */
const yen=n=>Math.round(n).toLocaleString('ja-JP')+'円';const num=s=>{s=String(s).trim();const neg=/^[−-]/.test(s);const v=+s.replace(/[^\d]/g,'');return neg?-v:v;};
const c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1,acceptDownloads:true});
await c.addInitScript(s=>{if(!sessionStorage.getItem('__init')&&!localStorage.getItem('dezura-proto-v1')){localStorage.setItem('dezura-proto-v1',s);sessionStorage.setItem('__init','1');}},state);
const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
let t0=Date.now();await p.goto(U);await p.waitForSelector('#qkBtn');const tOpen=Date.now()-t0;await p.waitForTimeout(300);
const S=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('dezura-proto-v1')));
let st=await S();
chk('C1 件数：出面288・外注384・経費240・請求書38',st.days.length===288&&st.wdays.length===384&&st.expenses.length===240&&st.invoices.length===38,[st.days.length,st.wdays.length,st.expenses.length,st.invoices.length]);
chk('C2 1年分のデータでも開くのは2秒以内（'+tOpen+'ms）',tOpen<2000);
// ---- 記録の画面：未入金・遅れ ----
chk('H1 未入金の合計（税込）が手計算と一致 '+yen(H.homeUnpaid),(await p.textContent('#hmUnpaidA'))===yen(H.homeUnpaid),await p.textContent('#hmUnpaidA'));
chk('H2 入金予定日を過ぎた請求書の件数 '+H.late+'件',new RegExp('(うち'+H.late+'件 |全部で'+H.late+'件|すぎ[^件]*まで$)').test(await p.textContent('#hmUnpaidS'))&&(await p.textContent('#hmUnpaidS')).includes('⚠ 予定日を'),await p.textContent('#hmUnpaidS'));
// ---- 出面のタップ数（1年分のデータのまま） ----
chk('Q1 前回と同じで1タップ記録のボタン',await p.locator('#qk1').isVisible());
t0=Date.now();await p.click('#qk1');await p.waitForSelector('#toast.on');const tRec=Date.now()-t0;st=await S();
chk('Q2 1タップで記録（'+tRec+'ms）',st.days.length===289&&tRec<1500);
await p.click('#undoBtn');await p.waitForTimeout(150);
await p.click('#qkBtn');await p.click('#qkGo');await p.waitForTimeout(150);st=await S();chk('Q3 「今日の出面を記録」→「記録」の2タップでも記録',st.days.length===289);
await p.click('#undoBtn');await p.waitForTimeout(150);st=await S();chk('Q4 取り消して元の件数',st.days.length===288&&st.wdays.length===384);
// ---- 年間集計（請求した額で） ----
await p.click('nav [data-v="sum"]').then(()=>p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true)));await p.waitForTimeout(300);
chk('Y0 年間集計の初期の年は今年',(await p.inputValue('#annYear'))===String(new Date().getFullYear()));
await p.click('.yb[data-yr="annYear"][data-d="1"]');await p.waitForTimeout(300);
chk('Y1 ‹ で'+YR+'年に切り替え',(await p.inputValue('#annYear'))===String(YR));
const readAnn=()=>p.evaluate(()=>[...document.querySelectorAll('#annTbl tbody tr, #annTbl tfoot tr')].map(tr=>[...tr.children].map(td=>td.textContent)));
let A=await readAnn();let bad=[];
for(let m=0;m<12;m++){const r=A[m].slice(1).map(num),h=H.bill[m];if(r.join()!==h.join())bad.push([m+1,r,h]);}
chk('Y2 月ごとの売上・外注費・経費・利益（請求した額）が12か月すべて一致',!bad.length,bad);
chk('Y3 年の合計が一致 売上'+yen(H.billT[0])+'・利益'+yen(H.billT[3]),A[12].slice(1).map(num).join()===H.billT.join(),[A[12],H.billT]);
await p.click('#annPaid');await p.waitForTimeout(200);A=await readAnn();bad=[];
for(let m=0;m<12;m++){const r=A[m].slice(1).map(num),h=H.paid[m];if(r.join()!==h.join())bad.push([m+1,r,h]);}
chk('Y4 入金された額で集計も12か月すべて一致',!bad.length,bad);
chk('Y5 入金ベースの年合計',A[12].slice(1).map(num).join()===H.paidT.join(),[A[12],H.paidT]);
const ao=await p.textContent('#annOpen');
chk('Y6 その年に出した請求書の未入金 '+yen(H.yearUnpaid),ao.includes(yen(H.yearUnpaid)),ao);
chk('Y7 その年の外注さんへの未払い '+yen(H.yearWUnpaid),ao.includes(yen(H.yearWUnpaid)),ao);
await p.click('#annBill');await p.waitForTimeout(150);
// ---- CSV（確定申告の準備） ----
const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#annCsv')]);const csv=fs.readFileSync(await dl.path(),'utf8').replace(/^\uFEFF/,'');
const rows=csv.split(/\r?\n/).map(l=>l.split(',').map(x=>x.replace(/^"|"$/g,'')));
const mrows=rows.filter(r=>/^\d+月$/.test(r[0])).slice(0,12);bad=[];
mrows.forEach((r,i)=>{const v=r.slice(1,7).map(Number);if(v.join()!==H.csvBill[i].join())bad.push([i+1,v,H.csvBill[i]]);});
chk('V1 CSVの月ごとの収入・消費税・税込・経費・外注費・差し引きが一致（12か月）',mrows.length===12&&!bad.length,bad.length?bad:mrows.length);
const tr=rows.find(r=>r[0]==='合計');const tH=[0,1,2,3,4,5].map(k=>H.csvBill.reduce((t,r)=>t+r[k],0));
chk('V2 CSVの合計の行',tr&&tr.slice(1,7).map(Number).join()===tH.join(),[tr,tH]);
chk('V3 画面とCSVで売上（税抜）が同じ',tr&&+tr[1]===H.billT[0]);
// ---- 現場ごとの利益 ----
const sn=await p.textContent('#siteNet');bad=[];
H.sites.forEach(s=>{const i=sn.indexOf(s.name);const seg=i<0?'':sn.slice(i,i+220);if(!(seg.includes('売上 '+yen(s.e))&&seg.includes('外注費 '+yen(s.w))&&(s.x?seg.includes('経費 '+yen(s.x)):true)&&seg.includes((s.n<0?'−':'')+yen(Math.abs(s.n)))))bad.push([s.name,seg.slice(0,160),s]);});
chk('S1 現場12か所の売上・外注費・経費・利益が一致',!bad.length,bad);
// ---- 元請別の年間 ----
const yl=await p.textContent('#yearList');bad=[];H.clientsYear.forEach(x=>{if(!(yl.includes(x.name)&&yl.includes(yen(x.sub))))bad.push(x);});
chk('S2 元請別の年間（'+YR+'年・選んだ年に合わせる）',(await p.textContent('#yearTitle')).includes(YR+'年')&&!bad.length,bad.length?[bad,yl.slice(0,300)]:'');
// ---- 外注費のCSV ----
await p.selectOption('#wpYear',String(YR));
const [dl2]=await Promise.all([p.waitForEvent('download'),p.click('#wpCsv')]);const wcsv=fs.readFileSync(await dl2.path(),'utf8');bad=[];
H.workerYear.forEach(w=>{const line=wcsv.split(/\r?\n/).find(l=>l.includes(w.name)&&/\d/.test(l));if(!line||!line.split(',').map(x=>x.replace(/"/g,'')).includes(String(w.amt)))bad.push([w,line]);});
chk('V4 外注費のCSV：外注先ごとの年間合計が一致',!bad.length,bad);
// ---- 請求書（架空建設 3月締め） ----
await p.click('nav [data-v="inv"]');await p.waitForTimeout(200);await p.selectOption('#invClient','c1');await p.waitForTimeout(150);await p.selectOption('#invPeriod',H.inv3.key);await p.waitForTimeout(250);
const iv=await p.evaluate(()=>{const rs=[...document.querySelectorAll('#invView tr')].map(tr=>[...tr.children].map(td=>td.textContent.trim()));
  const items=rs.filter(r=>r.length===6&&(r[3]==='人工'||r[3]==='時間'));return {n:items.length,sum:items.reduce((t,r)=>t+(+r[5].replace(/[^\d]/g,'')),0),txt:document.getElementById('invView').textContent};});
chk('I1 請求書の明細の行数（出面'+H.inv3.lines+'行）',iv.n===H.inv3.lines,iv.n);
chk('I2 明細の金額の合計＝小計 '+yen(H.inv3.sub),iv.sum===H.inv3.sub,iv.sum);
chk('I3 小計・消費税（切り捨て）・合計が一致',iv.txt.includes(yen(H.inv3.sub))&&iv.txt.includes(yen(H.inv3.tax))&&iv.txt.includes(yen(H.inv3.total)));
chk('I4 登録番号の欄（元請に登録番号あり）／自分の振込先',iv.txt.includes('〇〇銀行'));
// PDF（ファイルの作成）
const pdfBtn=await p.locator('#pdfBtn').count();chk('I5 「PDFにして送る」ボタン',pdfBtn===1);
const [dl3]=await Promise.all([p.waitForEvent('download'),pdfGo(p)]);const pdf=fs.readFileSync(await dl3.path());fs.writeFileSync(SP+'/t28_invoice.pdf',pdf);
chk('I6 共有できない環境では、PDFファイルとして保存（'+Math.round(pdf.length/1024)+'KB）',pdf.slice(0,5).toString()==='%PDF-'&&pdf.length>10000,pdf.length);
await p.waitForTimeout(300);
await p.evaluate(()=>{window.__sh=null;Object.defineProperty(navigator,'canShare',{value:()=>true,configurable:true});Object.defineProperty(navigator,'share',{value:d=>{window.__sh={n:d.files&&d.files.length,t:d.files&&d.files[0].type,name:d.files&&d.files[0].name};return Promise.resolve();},configurable:true});});
await pdfGo(p);await p.waitForTimeout(1500);const sh=await p.evaluate(()=>window.__sh);
chk('I7 共有できるスマホでは、PDFファイルを共有メニュー（LINE・メールなど）へ渡す',sh&&sh.n===1&&sh.t==='application/pdf'&&/\.pdf$/.test(sh.name),sh);
// ---- 支払明細書（日当13,333円・半日あり） ----
await p.click('nav [data-v="sum"]').then(()=>p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true)));await p.waitForTimeout(200);
await p.evaluate(()=>{document.getElementById('wpAll').click();});await p.selectOption('#wpPeriod',H.pm.key);await p.waitForTimeout(200);
await p.click('[data-pm="w4|'+H.pm.key+'"]');await p.waitForTimeout(250);
const pm=await p.evaluate(()=>{const box=document.getElementById('pmSheet');const rs=[...box.querySelectorAll('tr')].map(tr=>[...tr.children].map(td=>td.textContent.trim()));
  const items=rs.filter(r=>r.length===6&&(r[3]==='日'||r[3]==='時間'));return {sum:items.reduce((t,r)=>t+(+r[5].replace(/[^\d]/g,'')),0),half:items.filter(r=>r[2]==='0.5').length,txt:box.textContent};});
chk('P1 支払明細書：明細の合計＝小計（税抜）'+yen(H.pm.X)+'（半日'+H.pm.half+'日の端数は1件ごとに切り捨て）',pm.sum===H.pm.X&&pm.half===H.pm.half&&pm.txt.includes(yen(H.pm.X)),pm);
chk('P2 消費税（税抜×10%・切り捨て）'+yen(H.pm.tax)+'・お支払金額 '+yen(H.pm.total),pm.txt.includes(yen(H.pm.tax))&&pm.txt.includes(yen(H.pm.total))&&pm.txt.includes('明細の金額は税抜'));
await p.keyboard.press('Escape');await p.evaluate(()=>{const s=document.getElementById('pmSheet');if(s)s.hidden=true;});
const wrow=await p.evaluate(k=>{const b=document.querySelector('#wpList [data-pm="w4|'+k+'"]');const r=b&&b.closest('.row');return r?r.textContent:'';},H.pm.key);
chk('P3 集計の外注さんへの支払い：お支払額 '+yen(H.pm.total)+'（日当の合計＋消費税）',wrow.includes(yen(H.pm.total))&&wrow.includes('日当の合計 '+yen(H.pm.X)+'＋消費税 '+yen(H.pm.tax)),wrow);
const pmOpen=async()=>{await p.click('nav [data-v="sum"]').then(()=>p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true)));await p.waitForTimeout(200);await p.evaluate(()=>{document.getElementById('wpAll').click();});await p.selectOption('#wpPeriod',H.pm.key);await p.waitForTimeout(200);
  await p.click('[data-pm="w4|'+H.pm.key+'"]');await p.waitForTimeout(250);const t=await p.evaluate(()=>document.getElementById('pmSheet').textContent);
  await p.keyboard.press('Escape');await p.evaluate(()=>{const s=document.getElementById('pmSheet');if(s)s.hidden=true;});return t;};
const setTax=async v=>{await p.click('#setBtn');await p.waitForTimeout(150);await p.evaluate(()=>{document.getElementById('setMore').open=true;});await p.selectOption('#wTax',v);await p.waitForTimeout(200);};
await setTax('in');const tin=await pmOpen();const tinTax=Math.floor(H.pm.X*10/110);
chk('P4 設定で「税込」にすると、日当のまま払う（お支払金額 '+yen(H.pm.X)+'・うち消費税 '+yen(tinTax)+'）',tin.includes(yen(H.pm.X))&&tin.includes(yen(tinTax))&&!tin.includes(yen(H.pm.total))&&tin.includes('消費税込み'),tin.slice(0,300));
await setTax('ex');const tex=await pmOpen();
chk('P5 「税抜」に戻すと元の金額',tex.includes(yen(H.pm.total)));
// ---- 経費の写真（OCRなし・端末の中） ----
await p.click('nav [data-v="exp"]');await p.waitForTimeout(200);
const img=SP+'/koi_test.png';if(!fs.existsSync(img))fs.copyFileSync('/home/user/-/apps/shokunin/pwa/assets/koitaro-base.png',img);
const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('#ePhBtn')]);await fc.setFiles(img);await p.waitForTimeout(800);
chk('F1 レシートの写真を付けられる（読み取りはしない）',await p.locator('#ePrev').isVisible());
await p.fill('#eAmt','1234');await p.click('#eAdd');await p.waitForTimeout(300);st=await S();
const ex=st.expenses[st.expenses.length-1];
chk('F2 写真つきの経費が保存される',st.expenses.length===241&&ex.amount===1234&&!!ex.photo,ex);
const inDb=await p.evaluate(id=>new Promise(r=>{const q=indexedDB.open('dezura-photos');q.onsuccess=()=>{const g=q.result.transaction('full').objectStore('full').get(id);g.onsuccess=()=>r(String(g.result||'').slice(0,15));};}),ex.photo);
chk('F3 写真はスマホの中（IndexedDB）に保存',inDb.startsWith('data:image/'),inDb);
await p.click('#undoBtn').catch(()=>{});await p.waitForTimeout(150);
// ---- バックアップ → 全部消す → 戻す で数字が同じ ----
await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('dezura-proto-v1'));s.expenses=s.expenses.filter(x=>!x.photo);localStorage.setItem('dezura-proto-v1',JSON.stringify(s));});
await p.reload();await p.waitForTimeout(400);
await p.click('#setBtn');await p.click('#expBtn');await p.waitForTimeout(300);const bk=await p.inputValue('#bkText');
chk('B1 バックアップ（1年分）が取れる（約'+Math.round(bk.length/1024)+'KB）',JSON.parse(bk).days.length===288);
await p.click('#setMore summary');await p.click('#resetBtn');await p.click('#mYes');await p.waitForTimeout(300);st=await S();chk('B2 すべて消す',st.days.length===0);
await p.click('#setBtn');await p.evaluate(()=>{document.getElementById('setMore').open=true;document.getElementById('bkBox').hidden=false;});
await p.evaluate(()=>{const d=document.getElementById('bkTxtBox');if(d)d.open=true;document.getElementById('bkBox').hidden=false;});await p.fill('#bkText',bk);await p.click('#pasteBtn');await p.locator('#m3Btns button').first().click();await p.waitForTimeout(500);st=await S();
chk('B3 戻すと件数が同じ',st.days.length===288&&st.wdays.length===384&&st.expenses.length===240&&st.invoices.length===38);
await p.click('nav [data-v="sum"]').then(()=>p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true)));await p.waitForTimeout(250);await p.selectOption('#annYear',String(YR));await p.waitForTimeout(250);A=await readAnn();
chk('B4 戻したあとの年間集計も手計算と一致',A[12].slice(1).map(num).join()===H.billT.join(),[A[12],H.billT]);
// ---- はみ出し・エラー ----
let ov=0;for(const v of ['rec','sum','inv','exp']){await p.click('nav [data-v="'+v+'"]');await p.waitForTimeout(200);ov=Math.max(ov,await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth));}
chk('Z1 どの画面も横にはみ出さない',ov<=0,ov);
chk('Z2 画面のエラーなし',!errs.length,errs);
fs.writeFileSync(SP+'/t28_result.txt',R.join('\n')+'\n\n'+ok+' OK / '+ng+' NG\n');
console.log('\n'+ok+' OK / '+ng+' NG');console.log('errors:',JSON.stringify(errs));await b.close();})();
