// v23 の画面の見本（iPhone 13・2倍・架空データ）。使い方：node shots23.js
const {chromium,devices}=require('playwright');(async()=>{
const OUT='/home/user/-/apps/shokunin/test/screens',U='file:///home/user/-/apps/shokunin/pwa/index.html';
const b=await chromium.launch();const c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:2,acceptDownloads:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
const sh=async(n,full)=>{await p.waitForTimeout(300);await p.screenshot({path:OUT+'/'+n+'.png',fullPage:!!full});console.log('shot',n);};
const top=async sel=>{await p.evaluate(s=>{const e=document.querySelector(s);const y=e.getBoundingClientRect().top+scrollY-84;scrollTo(0,y);},sel);await p.waitForTimeout(150);};
await p.goto(U);await p.waitForTimeout(300);
await sh('14_setup_wizard');
await p.click('#onbDemo');await p.waitForTimeout(500);if(await p.locator('#trX').isVisible())await p.click('#trX');if(await p.locator('#mYes').isVisible())await p.click('#mYes');await p.waitForTimeout(300);
await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('dezura-proto-v1'));s.a2hsOff=new Date().toISOString().slice(0,10);localStorage.setItem('dezura-proto-v1',JSON.stringify(s));});
await p.waitForTimeout(400);await p.reload();await p.waitForTimeout(400);
await sh('01_home');
await p.click('#qkBtn');await sh('02_today_sheet');await p.click('#qkNo');
// 二重記録の確認
await p.click('#siteChips [data-s]');await p.waitForTimeout(100);
const n0=await p.evaluate(()=>JSON.parse(localStorage.getItem('dezura-proto-v1')).days.length);
await p.evaluate(()=>document.getElementById('recForm').scrollIntoView());await p.waitForTimeout(100);await p.click('#recBtn');await p.waitForTimeout(200);if(!(await p.locator('#m3').isVisible())){await p.waitForTimeout(1700);await p.evaluate(()=>document.getElementById('recForm').scrollIntoView());await p.waitForTimeout(100);await p.click('#recBtn');await p.waitForTimeout(200);}
await sh('15_duplicate_ask');if(await p.locator('#m3').isVisible())await p.locator('#m3Btns button',{hasText:'やめる'}).click();
await p.click('#whoW');await p.waitForTimeout(150);await p.evaluate(()=>document.querySelectorAll('#wChips .chip.sel').forEach(e=>e.click()));await p.waitForTimeout(150);await top('#wChips');await sh('04_worker_chips');await p.click('#whoMe');
// 集計
await p.click('nav [data-v="sum"]');await p.waitForTimeout(300);await sh('05_summary_top');
await p.evaluate(()=>scrollTo(0,document.querySelector('.fold-h').getBoundingClientRect().top+scrollY-84));await sh('05c_summary_folds');
await p.click('#fCf summary');await top('#fCf');await sh('05b_money_plan');await p.click('#fCf summary');
await p.click('#fAnn summary');await top('#fAnn');await sh('06_annual');await p.click('#fAnn summary');
await p.click('#fSite summary');await top('#fSite');await sh('07_site_profit');await p.click('#fSite summary');
await p.click('#dWp');await p.waitForTimeout(300);await sh('09_worker_pay');
await p.locator('#wpList [data-wp]').first().click().catch(()=>{});await p.waitForTimeout(250);if(await p.locator('#wpaySheet').isVisible()){await sh('16_worker_paid_sheet');await p.click('#wpayNo');}
await p.click('#wpSec summary');
// 請求書
await p.click('nav [data-v="inv"]');await p.waitForTimeout(300);await p.click('#fList summary');await p.waitForTimeout(200);await sh('17_invoice_list');await p.click('#fList summary');
await top('#invView');await sh('08_invoice');
await p.click('#pdfBtn');await p.waitForTimeout(300);if(await p.locator('#chkSheet').isVisible()){await sh('18_check_before_send');await p.click('#chkNo');}
// 入金の管理（一部入金）
await p.click('#fList summary');await p.waitForTimeout(150);
const late=p.locator('#sumList .row:has(.tag.late), #sumList .row:has(.tag.sent)').first();
if(await late.count()){await late.locator('.l').click();await p.waitForTimeout(300);
  await p.click('#pbMore summary');await p.fill('#pbAmt','50000');await p.click('#pbAdd');await p.waitForTimeout(300);await top('.paybox');await sh('19_partial_payment');}
// 履歴
await p.click('nav [data-v="rec"]');await p.waitForTimeout(200);await p.click('#histGo');await p.waitForTimeout(250);await sh('20_history');await p.click('#histClose');
// 経費・確定申告
await p.click('nav [data-v="exp"]');await p.waitForTimeout(250);await sh('10_expense');
await top('#taxCard');await sh('21_tax_prep');
await p.click('#rcptBtn');await p.waitForTimeout(300);await sh('22_receipts');await p.click('#rcptClose');
// 設定
await p.click('#setBtn');await p.waitForTimeout(250);await top('#sName');await sh('11_settings_site_form');
await p.evaluate(()=>{document.getElementById('setMore').open=true;});await top('#bkLast');await sh('11b_settings_backup');
// 復元の前の確認
const bk=await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('dezura-proto-v1'));s.days=s.days.slice(0,40);return JSON.stringify(s);});
await p.evaluate(()=>{document.getElementById('bkBox').hidden=false;});await p.evaluate(()=>{const d=document.getElementById('bkTxtBox');if(d)d.open=true;document.getElementById('bkBox').hidden=false;});await p.fill('#bkText',bk);await p.click('#pasteBtn');await p.waitForTimeout(300);await sh('23_restore_preview');
await p.locator('#m3Btns button',{hasText:'やめる'}).click();
console.log('errors',JSON.stringify(errs));await b.close();})();
