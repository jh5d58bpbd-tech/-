// v26 で足した画面の見本（iPhone 13・2倍・架空データ）。使い方：node shots26.js（shots23.js・shots25.js のあとに）
// QRコードは、公開したときと同じ形（https のURL）で見せるため、テスト用の架空のURL（dezura-sample.netlify.app）でファイルを開く。ネットにはつながない。
const {chromium,devices}=require('playwright');const fs=require('fs'),path=require('path'),cp=require('child_process'),os=require('os');(async()=>{
const OUT='/home/user/-/apps/shokunin/test/screens',ROOT='/home/user/-/apps/shokunin/pwa',O='https://dezura-sample.netlify.app',TMP=process.argv[2]||os.tmpdir();
const b=await chromium.launch();const errs=[];
const c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:2,acceptDownloads:true,serviceWorkers:'block'});
await c.addInitScript(()=>{try{delete Navigator.prototype.share;delete Navigator.prototype.canShare;}catch(e){}});
await c.route(O+'/**',async rt=>{let u=new URL(rt.request().url()).pathname;if(u==='/')u='/index.html';const f=path.join(ROOT,u);if(!fs.existsSync(f))return rt.fulfill({status:404,body:''});
  const ext=path.extname(f);rt.fulfill({status:200,body:fs.readFileSync(f),headers:{'content-type':{'.html':'text/html; charset=utf-8','.js':'text/javascript','.png':'image/png','.webmanifest':'application/manifest+json'}[ext]||'application/octet-stream'}});});
const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
const sh=async n=>{await p.waitForTimeout(300);await p.addStyleTag({content:'#toast,.toast{display:none!important}'});await p.screenshot({path:OUT+'/'+n+'.png'});console.log('shot',n);};
const top=async sel=>{await p.evaluate(s=>{const e=document.querySelector(s);scrollTo(0,e.getBoundingClientRect().top+scrollY-84);},sel);await p.waitForTimeout(150);};
await p.goto(O+'/');await p.waitForTimeout(500);await p.click('#onbDemo');await p.waitForTimeout(600);if(await p.locator('#trX').isVisible())await p.click('#trX');
// 30 ホームのお知らせ（入金予定日をすぎた請求がある）
await top('#hmCd');await sh('30_home_late_alert');
// 31 設定のいちばん上「人に教える」
await p.click('#setBtn');await p.waitForTimeout(250);await sh('31_teach_card');
// 32 QRコードの画面
await p.click('#qrBtn');await p.waitForTimeout(300);await sh('32_qr_sheet');
// 33 1枚案内のPDF（1ページ目を画像に）
const dl=p.waitForEvent('download',{timeout:8000}).catch(()=>null);await p.click('#qrPdf');const d=await dl;
if(d){const f=path.join(TMP,'s26_annai.pdf');await d.saveAs(f);try{cp.execFileSync('pdftoppm',['-r','110','-png','-singlefile',f,OUT+'/33_handout_pdf']);console.log('shot 33_handout_pdf');}catch(e){console.log('pdftoppm',e.message);}}
await p.click('#qrClose');
// 34 感想を書いて送る
await p.click('#fbBox summary');await p.fill('#fb1','請求書の画面で、どこを押すか迷った');await p.fill('#fb2','外注さんを選ぶのが少し手間');
await top('#fbBox');await sh('34_feedback');
// 35 版と更新履歴
await p.evaluate(()=>{document.getElementById('verHist').open=true;scrollTo(0,document.documentElement.scrollHeight);});await sh('35_version_history');
// 36 現場のメモ（片手で：地図・住所のコピー・電話・メモのコピー）
await p.evaluate(()=>scrollTo(0,0));await p.evaluate(()=>document.querySelectorAll('#v-set details').forEach(x=>{if(x.querySelector('#siteList'))x.open=true;}));
await p.locator('#siteList [data-ms]').first().click();await p.waitForTimeout(400);await sh('36_site_memo_onehand');
await p.click('#memoClose');
console.log('errs',JSON.stringify(errs));await b.close();})();
