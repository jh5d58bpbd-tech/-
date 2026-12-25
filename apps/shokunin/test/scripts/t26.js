// v20 ホーム画面に追加のおすすめ
const {chromium,devices}=require('playwright');const fs=require('fs');(async()=>{
const SP=process.argv[2],U=process.argv[3]||'file:///home/user/-/apps/shokunin/pwa/index.html';
const b=await chromium.launch();const errs=[];let ok=0,ng=0;
function chk(n,c,x){if(c){ok++;console.log('OK ',n);}else{ng++;console.log('NG ',n,x===undefined?'':JSON.stringify(x));}}
async function open(dev,init,u){const c=await b.newContext({...dev,deviceScaleFactor:1});if(init)await c.addInitScript(init);const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(u||U);await p.waitForTimeout(350);return [c,p];}
const vis=(p,s)=>p.locator(s).isVisible();const S=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('dezura-proto-v1')||'null'));
const pd=n=>String(n).padStart(2,'0');const ymd=d=>d.getFullYear()+'-'+pd(d.getMonth()+1)+'-'+pd(d.getDate());const TODAY=ymd(new Date());
let [c,p]=await open(devices['iPhone 13']);
chk('A1 はじめの設定の間は出ない',await vis(p,'#wizSheet')&&!(await vis(p,'#a2hs')));
await p.click('#wzLater');await p.waitForTimeout(150);
chk('A2 iPhoneのブラウザ：記録の画面の上に出る',await vis(p,'#a2hs'));
chk('A3 iPhoneの手順（Safariの共有ボタン→ホーム画面に追加）',(await p.textContent('#a2hsHow')).includes('Safari')&&(await p.textContent('#a2hsHow')).includes('ホーム画面に追加'));
chk('A4 iPhoneでは「追加する」ボタンは出ない（手順だけ）',!(await vis(p,'#a2hsGo')));
const bb=await p.locator('#a2hsLater').boundingBox();chk('A5 「あとで」は48px以上',bb.height>=48&&bb.width>=48,bb);
chk('A6 横にはみ出さない',(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth))<=0);
const cols=await p.evaluate(()=>{const ok=new Set();const bad=[];for(const e of document.querySelectorAll('#a2hs, #a2hs *')){const cs=getComputedStyle(e);for(const k of ['color','backgroundColor','borderTopColor']){const v=cs[k];const m=v.match(/\d+(\.\d+)?/g);if(!m)continue;const [r,g,bl,a]=m.map(Number);if(a===0)continue;const gray=Math.max(r,g,bl)-Math.min(r,g,bl)<=12;const orange=r>=150&&g>=40&&g<=241&&bl<=232&&r>g&&g>=bl;if(!gray&&!orange)bad.push(k+':'+v);}}return bad;});
chk('A7 色はオレンジと白黒灰色だけ',!cols.length,cols);
await p.click('#a2hsLater');await p.waitForTimeout(100);let st=await S(p);
chk('A8 「あとで」で消える・日付を残す',!(await vis(p,'#a2hs'))&&st.a2hsOff===TODAY);
await p.reload();await p.waitForTimeout(300);chk('A9 開き直しても2週間は出ない',!(await vis(p,'#a2hs')));
await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('dezura-proto-v1'));const d=new Date();d.setDate(d.getDate()-15);s.a2hsOff=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');localStorage.setItem('dezura-proto-v1',JSON.stringify(s));});
await p.reload();await p.waitForTimeout(300);chk('A10 2週間すぎたら、もう一度出る',await vis(p,'#a2hs'));
await c.close();
// ホーム画面から開いたとき
[c,p]=await open(devices['iPhone 13'],()=>{Object.defineProperty(navigator,'standalone',{value:true,configurable:true});});
await p.click('#wzLater');await p.waitForTimeout(100);chk('A11 ホーム画面から開いたら出ない（iPhone）',!(await vis(p,'#a2hs')));await c.close();
[c,p]=await open(devices['Pixel 5'],()=>{const mm=window.matchMedia.bind(window);window.matchMedia=q=>/standalone/.test(q)?{matches:true,media:q,addListener(){},removeListener(){},addEventListener(){},removeEventListener(){}}:mm(q);});
await p.click('#wzLater');await p.waitForTimeout(100);chk('A12 ホーム画面から開いたら出ない（Android）',!(await vis(p,'#a2hs')));await c.close();
// Android のブラウザ
[c,p]=await open(devices['Pixel 5']);await p.click('#wzLater');await p.waitForTimeout(100);
chk('A13 Android：Chromeの手順',await vis(p,'#a2hs')&&(await p.textContent('#a2hsHow')).includes('Chrome'));
await p.evaluate(()=>{window.__pr=0;const e=new Event('beforeinstallprompt',{cancelable:true});e.prompt=()=>{window.__pr=1;return Promise.resolve();};e.userChoice=Promise.resolve({outcome:'accepted'});window.dispatchEvent(e);});await p.waitForTimeout(100);
chk('A14 追加できる機種では「ホーム画面に追加する」ボタン',await vis(p,'#a2hsGo'));
const gb=await p.locator('#a2hsGo').boundingBox();chk('A14b ボタンは48px以上',gb.height>=48,gb);
await p.click('#a2hsGo');await p.waitForTimeout(100);
chk('A15 押すとスマホの「追加」の画面を出す',await p.evaluate(()=>window.__pr)===1&&!(await vis(p,'#a2hsGo')));
await p.evaluate(()=>window.dispatchEvent(new Event('appinstalled')));await c.close();
// パソコン・テスト用URL（枠の中）
[c,p]=await open({viewport:{width:1280,height:800}});await p.click('#wzLater');await p.waitForTimeout(100);
chk('A16 パソコンでは出ない',!(await vis(p,'#a2hs')));await c.close();
fs.writeFileSync(SP+'/frame.html','<!doctype html><html><body style="margin:0"><iframe id="f" src="'+U+'" style="width:390px;height:800px;border:0"></iframe></body></html>');
[c,p]=await open(devices['iPhone 13'],null,'file://'+SP+'/frame.html');await p.waitForTimeout(400);
const fr=p.frames().find(f=>f.url().endsWith('index.html'));await fr.click('#wzLater');await fr.waitForTimeout(150);
chk('A17 テスト用URLのように枠の中で開いたときは出ない',!(await fr.locator('#a2hs').isVisible()));await c.close();
// お試しデータ・文字の大きさ標準
[c,p]=await open(devices['iPhone 13']);await p.click('#onbDemo');await p.waitForTimeout(300);if(await p.locator('#trX').isVisible())await p.click('#trX');
chk('A18 お試しデータでも出る（v28：今日の記録と3つの待ちの下）',await vis(p,'#a2hs')&&(await p.locator('#a2hs').boundingBox()).y>(await p.locator('#homeBox').boundingBox()).y);
await p.click('#setBtn');await p.evaluate(()=>{const d=document.getElementById('setMore');if(d)d.open=true;});await p.click('#fsN');await p.click('nav [data-v="rec"]');await p.waitForTimeout(100);
chk('A19 文字 標準でも、はみ出さない',(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth))<=0&&await vis(p,'#a2hs'));
await c.close();
console.log('\n'+ok+' OK / '+ng+' NG');console.log('errors:',JSON.stringify(errs));await b.close();})();
