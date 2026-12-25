// v25 で足した画面の見本（iPhone 13・2倍・架空データ）。使い方：node shots25.js（shots23.js のあとに）
const {chromium,devices}=require('playwright');(async()=>{
const OUT='/home/user/-/apps/shokunin/test/screens',U='file:///home/user/-/apps/shokunin/pwa/index.html';
const b=await chromium.launch();const errs=[];
const pd=n=>String(n).padStart(2,'0');const ymd=d=>d.getFullYear()+'-'+pd(d.getMonth()+1)+'-'+pd(d.getDate());const T=new Date(),TODAY=ymd(T);
async function ctx(state){const c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:2,acceptDownloads:true});
  await c.addInitScript(()=>{try{delete Navigator.prototype.share;delete Navigator.prototype.canShare;}catch(e){}});
  if(state)await c.addInitScript(s=>{if(!sessionStorage.getItem('__i')&&!localStorage.getItem('dezura-proto-v1')){localStorage.setItem('dezura-proto-v1',s);sessionStorage.setItem('__i','1');}},JSON.stringify(state));
  const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(U);await p.waitForTimeout(400);return [c,p];}
const sh=async(p,n)=>{await p.waitForTimeout(300);await p.screenshot({path:OUT+'/'+n+'.png'});console.log('shot',n);};
const top=async(p,sel)=>{await p.evaluate(s=>{const e=document.querySelector(s);scrollTo(0,e.getBoundingClientRect().top+scrollY-84);},sel);await p.waitForTimeout(150);};
// お試しデータの帯
let [c,p]=await ctx(null);
await p.click('#onbDemo');await p.waitForTimeout(500);if(await p.locator('#trX').isVisible())await p.click('#trX');
await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('dezura-proto-v1'));s.a2hsOff=new Date().toISOString().slice(0,10);localStorage.setItem('dezura-proto-v1',JSON.stringify(s));});await p.waitForTimeout(500);await p.reload();await p.waitForTimeout(400);
await sh(p,'24_demo_bar');
await p.click('#demoEnd');await p.waitForTimeout(250);await sh(p,'25_demo_start_own');await p.locator('#m3Btns button',{hasText:'もう少し'}).click();
// バックアップを自分あてに送る
await p.click('#setBtn');await p.waitForTimeout(200);await p.click('#expBtn');await p.waitForTimeout(250);await p.evaluate(()=>{document.getElementById('bkHow').open=true;});await top(p,'#bkLast');await sh(p,'26_backup_send');
// スマホでの確認
await p.click('#phChk summary');await p.click('[data-phc="off"][data-v="ok"]');await p.click('[data-phc="pdf"][data-v="ok"]');await p.click('[data-phc="voice"][data-v="ng"]');await p.click('[data-phc="sun"][data-v="un"]');
await top(p,'#phChk');await sh(p,'27_phone_check');
await c.close();
// 最初の1週間：カレンダーに入れる案内
const st={me:{name:'見本内装（見本 次郎）',reg:'',addr:'〇〇県〇〇市1-2',tel:'',bank:''},clients:[{id:'c1',name:'株式会社サンプル建設',unit:20000,close:20,pay:'m1end',otUnit:0,reg:''}],
  sites:[{id:'s1',name:'C邸 内装',clientId:'c1',addr:'',person:'',tel:'',memo:'',photos:[],used:1}],days:[{id:'d1',date:TODAY,siteId:'s1',ninku:1,unit:20000,ot:0,otUnit:0}],
  invoices:[],expenses:[],workers:[],wdays:[],wpays:[],wclose:31,estimates:[],dueOv:{},wpay:'m1end',issueDays:5,tpls:[],fs:'l',wiz:1,a2hsOff:TODAY,bkAt:TODAY,bkN:9};
[c,p]=await ctx(st);await sh(p,'28_calendar_tip');
// さがして0件
await p.click('nav [data-v="exp"]');await p.waitForTimeout(200);await p.fill('#eAmt','3300');await p.locator('#eCats [data-cat]').first().click();await p.click('#eAdd');await p.waitForTimeout(400);
await p.fill('#expQ','ペンキ');await p.waitForTimeout(250);await top(p,'#expQ');await sh(p,'29_search_empty');
await c.close();
console.log('errors',JSON.stringify(errs));await b.close();})();
