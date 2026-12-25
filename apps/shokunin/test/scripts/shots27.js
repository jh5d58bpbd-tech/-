// v27 で足した画面の見本（iPhone 13・2倍・架空データ）。使い方：node shots27.js（shots23・25・26 のあとに）
const {chromium,devices}=require('playwright');const fs=require('fs'),path=require('path');(async()=>{
const OUT=process.argv[2]||'/home/user/-/apps/shokunin/test/screens',ROOT='/home/user/-/apps/shokunin/pwa',O='https://dezura-sample.netlify.app',U='file://'+ROOT+'/index.html';
const b=await chromium.launch();const errs=[];
const pad=n=>String(n).padStart(2,'0'),day=n=>{const d=new Date();d.setDate(d.getDate()+n);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());};
async function open(state,https){const c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:2,serviceWorkers:'block'});
  if(https)await c.route(O+'/**',rt=>{let u=new URL(rt.request().url()).pathname;if(u==='/')u='/index.html';const f=path.join(ROOT,u);if(!fs.existsSync(f))return rt.fulfill({status:404,body:''});
    rt.fulfill({status:200,body:fs.readFileSync(f),headers:{'content-type':{'.html':'text/html; charset=utf-8','.js':'text/javascript','.png':'image/png'}[path.extname(f)]||'application/octet-stream'}});});
  const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(https?O+'/':U);await p.waitForTimeout(300);
  if(state){await p.evaluate(s=>localStorage.setItem('dezura-proto-v1',s),JSON.stringify(state));await p.waitForTimeout(700);await p.goto(https?O+'/':U);await p.waitForTimeout(400);}
  await p.addStyleTag({content:'#toast{display:none!important}'});return [c,p];}
const sh=async(p,n)=>{await p.waitForTimeout(250);await p.screenshot({path:OUT+'/'+n+'.png'});console.log('shot',n);};
const top=(p,sel,o=84)=>p.evaluate(([s,o])=>scrollTo(0,document.querySelector(s).getBoundingClientRect().top+scrollY-o),[sel,o]);
const st=x=>({me:{name:'見本工業'},wiz:1,a2hsOff:day(0),calOff:day(0),wclose:31,issueDays:5,clients:[{id:'c1',name:'見本建設',close:31,pay:'m1end',unit:20000}],sites:[{id:'s1',name:'A邸 内装',clientId:'c1',unit:20000},{id:'s2',name:'Bビル 改修',clientId:'c1',unit:22000}],
  workers:[{id:'w1',name:'田中 一郎',daily:15000},{id:'w2',name:'佐藤 健',daily:14000}],days:[{id:'d1',date:day(-1),siteId:'s1',ninku:1,unit:20000}],wdays:[{id:'r1',date:day(-1),siteId:'s1',workerId:'w1',amount:1,daily:15000},{id:'r2',date:day(-1),siteId:'s1',workerId:'w2',amount:0.5,daily:14000}],invoices:[],expenses:[],...x});
await Promise.all([
 (async()=>{const [c,p]=await open(st());await p.evaluate(()=>scrollTo(0,0));await sh(p,'37_same_as_yesterday');await c.close();})(),
 (async()=>{const iv=(id,due)=>({id,clientId:'c1',key:day(-40).slice(0,7),no:'INV-'+id,date:day(-30),issued:day(-30),due,total:220000,sent:true,status:'sent'});
   const s=st({invoices:[iv('1',day(-2)),{...iv('2',day(1)),key:day(-70).slice(0,7)},{...iv('3',day(3)),key:day(-100).slice(0,7)}]});const [c,p]=await open(s);await p.click('.cdmore');await p.waitForTimeout(100);await top(p,'#hmCd',150);await sh(p,'38_alert_3steps');await c.close();})(),
 (async()=>{const [c,p]=await open(st({phc:{off:'ok',pdf:'ng'}}));await p.click('#setBtn');await p.evaluate(()=>document.getElementById('phChk').open=true);await p.waitForTimeout(150);await top(p,'#phChk');await sh(p,'39_phone_check_top3');
   await p.click('[data-phc="pdf"][data-v="ok"]');await p.click('[data-phc="bk"][data-v="ok"]');await p.click('[data-phc="voice"][data-v="ng"]');await p.waitForTimeout(100);await p.evaluate(()=>scrollTo(0,document.getElementById('phcJudge').getBoundingClientRect().top+scrollY-460));await sh(p,'40_phone_check_judge');await c.close();})(),
 (async()=>{const [c,p]=await open(st(),true);await p.click('#setBtn');await p.click('#qrBtn');await p.waitForTimeout(250);await p.click('#qrChk summary');await p.waitForTimeout(100);await p.evaluate(()=>{const e=document.getElementById('qrSheet');e.scrollTop=e.scrollHeight;});await sh(p,'41_qr_check_steps');await p.click('#qrEdit');await p.waitForTimeout(150);await p.evaluate(()=>{const e=document.getElementById('qrSheet'),a=document.getElementById('qrAsk');e.scrollTop+=a.getBoundingClientRect().top-120;});await sh(p,'43_qr_url_edit');await c.close();})(),
 (async()=>{const [c,p]=await open(st({bkAt:day(-3),bkTm:'20:05',bkVia:'send'}));await p.click('#setBtn');await p.click('#expBtn');await p.waitForTimeout(400);await top(p,'#bkLast',110);await sh(p,'42_backup_time');await c.close();})()]);
console.log('errs',JSON.stringify(errs));await b.close();})();
