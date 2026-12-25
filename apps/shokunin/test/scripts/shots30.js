// v30 の画面（68〜71）を撮る。架空データ。使い方：node shots30.js [出す先]
const {chromium,devices}=require('playwright');
const OUT=process.argv[2]||'/home/user/-/apps/shokunin/test/screens',U='file:///home/user/-/apps/shokunin/pwa/index.html';
const st=x=>({me:{name:'見本工業',reg:'T1234567890123',bank:'見本銀行 本店 普通 1234567',addr:'見本市1-1',tel:'000-0000-0000'},wiz:1,a2hsOff:'2027-01-20',calOff:'2027-01-20',bkAt:'2027-01-20',bkTm:'18:20',bkVia:'send',bkOk:'2027-01-20',bkN:99,wclose:31,issueDays:5,clients:[{id:'c1',name:'株式会社見本建設',close:20,pay:'m1end',unit:20000}],sites:[{id:'s1',name:'A邸 内装',clientId:'c1',addr:'見本市2-2'}],workers:[],
  days:['08','09','12','13','15','18','19','20'].map((d,i)=>({id:'d'+i,date:'2027-01-'+d,siteId:'s1',ninku:1,unit:20000})),wdays:[],invoices:[],expenses:[],wpays:[],...x});
(async()=>{const b=await chromium.launch();const errs=[];
const open=async(at,s)=>{const c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:2,acceptDownloads:true});await c.addInitScript(()=>{try{delete Navigator.prototype.share;delete Navigator.prototype.canShare;}catch(e){}});await c.addInitScript(x=>{if(!localStorage.getItem('dezura-proto-v1'))localStorage.setItem('dezura-proto-v1',x);},JSON.stringify(s));
  const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.clock.setFixedTime(new Date(at));await p.goto(U);await p.waitForTimeout(350);await p.addStyleTag({content:'#toast{display:none!important}'});return p;};
const sh=async(p,n)=>{await p.waitForTimeout(200);await p.screenshot({path:OUT+'/'+n+'.png'});};
await Promise.all([
 (async()=>{const p=await open('2027-01-21T18:05:00',st());await p.evaluate(()=>{const e=document.querySelector('[data-cd="pre"]');scrollTo(0,Math.max(0,e.getBoundingClientRect().top+scrollY-420));});await sh(p,'68_before_start_home');await p.click('#hmTodo');await p.waitForTimeout(250);await p.click('#pdfBtn');await sh(p,'69_before_start_check');await p.click('#cpreGo');await p.waitForTimeout(250);await p.click('[data-wd="2026-12-21"][data-wn="1"]');await p.waitForTimeout(150);await sh(p,'70_before_start_week');})(),
 (async()=>{const s=st({});s.clients[0].close=31;s.clients[0].closeAsk=1;s.began='2026-01-01';const p=await open('2027-02-01T18:05:00',s);await p.click('#hmTodo');await p.waitForTimeout(250);await p.click('#pdfBtn');await p.waitForTimeout(200);await p.evaluate(()=>{const b=document.getElementById('chkBox');b.scrollTop=9999;});await sh(p,'71_close_ask');})()]);
console.log('errors',JSON.stringify(errs));await b.close();})();
