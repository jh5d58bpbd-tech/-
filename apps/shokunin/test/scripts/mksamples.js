// 見本（お試しデータ）：請求書PDF・支払明細書PDF・税理士さんに渡すデータの zip を作る。使い方：node mksamples.js [出力フォルダ]
const {chromium,devices}=require('playwright');const fs=require('fs');(async()=>{
const OUT=process.argv[2]||'/home/user/-/apps/shokunin/samples',U='file:///home/user/-/apps/shokunin/pwa/index.html';
const b=await chromium.launch();const c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1,acceptDownloads:true});
await c.addInitScript(()=>{try{delete Navigator.prototype.share;delete Navigator.prototype.canShare;}catch(e){}navigator.share=undefined;navigator.canShare=undefined;});
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.clock.setFixedTime(new Date('2026-12-24T09:00:00')); // お試しデータは「今日」から作る。書類の数字（5,081,000円ほか）と合うように日付を固定する
await p.goto(U);await p.waitForTimeout(400);await p.click('#onbDemo');await p.waitForTimeout(500);if(await p.locator('#trX').isVisible())await p.click('#trX');if(await p.locator('#mYes').isVisible())await p.click('#mYes');await p.waitForTimeout(300);
const skipChk=async()=>{for(let i=0;i<8;i++){await p.waitForTimeout(250);if(!(await p.locator('#chkSheet').isVisible()))return;const bt=p.locator('#chkSheet button',{hasText:'このまま'});if(await bt.count()){await bt.first().click();return;}const sk=p.locator('#chkSheet button',{hasText:'あとで入れる'});if(await sk.count())await sk.first().click();}};
const save=async(clk,name)=>{const pr=p.waitForEvent('download',{timeout:15000});await clk();await skipChk();const d=await pr;await d.saveAs(OUT+'/'+name);console.log(name,d.suggestedFilename(),fs.statSync(OUT+'/'+name).size);};
await p.click('nav [data-v="inv"]');await p.waitForTimeout(300);
await save(()=>p.click('#pdfBtn'),'invoice_sample.pdf');
await p.click('nav [data-v="sum"]');await p.waitForTimeout(300);await p.click('#dWp');await p.waitForTimeout(300);
await p.click('#wpUn').catch(()=>{});await p.waitForTimeout(200);
await p.locator('#wpList [data-pm]').first().click();await p.waitForTimeout(300);
await save(()=>p.click('#pmSend'),'payment_statement_sample.pdf');
await p.evaluate(()=>{const s=document.getElementById('pmSheet');if(s)s.hidden=true;});
await p.click('nav [data-v="exp"]');await p.waitForTimeout(300);
await save(()=>p.click('#zipBtn'),'zeirishi.zip');
console.log('errors',JSON.stringify(errs));await b.close();})();
