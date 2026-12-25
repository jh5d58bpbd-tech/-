// 電波なし：本物のサーバーは立てずに、ブラウザの中で https の仮のアドレスに pwa のファイルを返して、service worker の動きを確かめる
const {chromium,devices}=require('playwright');const fs=require('fs');const path=require('path');(async()=>{
const ROOT='/home/user/-/apps/shokunin/pwa',ORIGIN='https://demen.test';const recGo=async p=>{await p.evaluate(()=>document.getElementById('recForm').scrollIntoView());await p.waitForTimeout(80);await p.click('#recBtn');};
let ok=0,ng=0;const R=[];
function chk(n,c,x){R.push((c?'OK ':'NG ')+n);if(c){ok++;console.log('OK ',n);}else{ng++;console.log('NG ',n,x===undefined?'':JSON.stringify(x).slice(0,300));}}
const b=await chromium.launch();const c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1,serviceWorkers:'allow'});
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript','.webmanifest':'application/manifest+json','.png':'image/png'};let hits=0;
await c.route(ORIGIN+'/**',async rt=>{hits++;let u=new URL(rt.request().url()).pathname;if(u==='/')u='/index.html';const f=path.join(ROOT,u);
  if(!fs.existsSync(f))return rt.fulfill({status:404,body:'nf'});rt.fulfill({status:200,body:fs.readFileSync(f),headers:{'content-type':TYPES[path.extname(f)]||'application/octet-stream'}});});
await c.route(/fonts\.(googleapis|gstatic)\.com/,rt=>rt.abort());
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(ORIGIN+'/index.html');await p.waitForTimeout(500);
const reg=await p.evaluate(()=>navigator.serviceWorker.ready.then(r=>!!r.active).catch(()=>false));
chk('O1 service worker が入る',reg);
await p.reload();await p.waitForTimeout(600);
const ctl=await p.evaluate(()=>!!navigator.serviceWorker.controller);chk('O2 2回目からは service worker が画面を出す',ctl);
const ck=await p.evaluate(()=>caches.keys());chk('O3 画面を保存した（'+ck.join(',')+'）',ck.some(k=>/^dezura-v\d+/.test(k)),ck);
await p.click('#wzLater').catch(()=>{});await p.waitForTimeout(200);
await p.click('#setBtn');await p.waitForTimeout(500);const oc=await p.textContent('#offChk');
chk('O4 設定に「電波なしで開く準備：できています」',oc.includes('できています'),oc);
await c.setOffline(true);await p.waitForTimeout(200);
const h0=hits;let okLoad=true;try{await p.reload({timeout:8000});}catch(e){okLoad=false;}
await p.waitForTimeout(500);
chk('O5 電波なしで開き直しても画面が出る',okLoad&&await p.locator('#qkBtn, #onb').first().isVisible().catch(()=>false));
chk('O6 電波なしの表示',await p.locator('#offl').isVisible().catch(()=>false));
await p.evaluate(()=>{});
// 記録もできる（保存は端末の中）
await p.click('#setBtn');await p.evaluate(()=>{document.getElementById('setMore').open=true;});await p.click('#demoBtn');await p.waitForTimeout(200);if(await p.locator('#mYes').isVisible())await p.click('#mYes');await p.waitForTimeout(300);
const n0=await p.evaluate(()=>JSON.parse(localStorage.getItem('dezura-proto-v1')).days.length);
await p.click('nav [data-v="rec"]');if(await p.locator('#trX').isVisible())await p.click('#trX');await recGo(p);await p.waitForTimeout(200);if(await p.locator('#m3').isVisible()){await p.locator('#m3Btns button',{hasText:'追加する'}).click();await p.waitForTimeout(200);}
const n1=await p.evaluate(()=>JSON.parse(localStorage.getItem('dezura-proto-v1')).days.length);
chk('O7 電波なしでも記録できる',n1===n0+1);
await c.setOffline(false);
chk('O8 エラーなし',!errs.length,errs);
fs.writeFileSync(__dirname+'/t29_result.txt',R.join('\n')+'\n\n'+ok+' OK / '+ng+' NG\n');
console.log('\n'+ok+' OK / '+ng+' NG');await b.close();})();
