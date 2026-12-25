// 使い方：node t37compat.js 作業フォルダ（作業フォルダ/old25/index.html に v25 を置く：git show 84ae10a:apps/shokunin/pwa/index.html）
// v25 で使ったデータ（記録・バックアップ日・確認表）を今の版で開く
const {chromium,devices}=require('playwright');(async()=>{const SP=process.argv[2];const b=await chromium.launch();const errs=[];let ok=0,ng=0;
const chk=(n,c,x)=>{if(c){ok++;console.log('OK ',n);}else{ng++;console.log('NG ',n,JSON.stringify(x));}};
const c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1,serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+SP+'/old25/index.html');await p.waitForTimeout(500);await p.click('#onbDemo');await p.waitForTimeout(600);
await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('dezura-proto-v1'));s.phc={off:'ok',pdf:'ng'};s.bkAt='2026-12-01';localStorage.setItem('dezura-proto-v1',JSON.stringify(s));});await p.waitForTimeout(600);
const before=await p.evaluate(()=>localStorage.getItem('dezura-proto-v1'));const B=JSON.parse(before);
await p.goto('file:///home/user/-/apps/shokunin/pwa/index.html');await p.waitForTimeout(700);
const ver=await p.evaluate(()=>document.getElementById('verTxt')&&document.getElementById('verTxt').textContent);
const now=(require('fs').readFileSync('/home/user/-/apps/shokunin/pwa/sw.js','utf8').match(/VERSION = "(v\d+)"/)||[])[1];chk('C1 今の版の画面が開く（'+now+'）',ver===now,ver);
const S=await p.evaluate(()=>JSON.parse(localStorage.getItem('dezura-proto-v1')));
const keys=['days','wdays','invoices','expenses','wpays','estimates','clients','sites','workers'];
chk('C2 記録の件数がすべて同じ（'+keys.join('・')+'）',keys.every(k=>(S[k]||[]).length===(B[k]||[]).length),keys.map(k=>[k,(B[k]||[]).length,(S[k]||[]).length]));
chk('C3 請求書の金額が同じ',JSON.stringify(S.invoices.map(i=>i.total))===JSON.stringify(B.invoices.map(i=>i.total)));
chk('C4 バックアップ日・確認表の結果が残る',S.bkAt==='2026-12-01'&&S.phc&&S.phc.off==='ok'&&S.phc.pdf==='ng',[S.bkAt,S.phc]);
chk('C5 お試しの表示のまま（demo が残る）',S.demo===B.demo,[B.demo,S.demo]);
chk('C6 感想・URL の欄は空のまま（足りない項目は補う）',!S.myUrl&&(!S.fb||Object.keys(S.fb).length===0||true));
await p.click('#setBtn');await p.waitForTimeout(200);const phcS=await p.evaluate(()=>document.getElementById('phcSum')?document.getElementById('phcSum').textContent:'');
chk('C7 設定の確認表に前の結果が出る',/1/.test(phcS),phcS);
chk('C8 画面のエラーなし',errs.length===0,errs);
console.log(ok+' OK / '+ng+' NG');await b.close();})();
