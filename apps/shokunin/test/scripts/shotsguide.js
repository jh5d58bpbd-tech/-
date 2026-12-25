// モニター向けの使い方（monitor/guide.html・one_page.html）に貼る画面を、今の版で撮る。架空データ。使い方：node shotsguide.js
const {chromium,devices}=require('playwright');(async()=>{
const O=process.argv[2]||'/home/user/-/apps/shokunin/monitor/img',U='file:///home/user/-/apps/shokunin/pwa/index.html';const b=await chromium.launch();const errs=[];
const ctx=async()=>{const c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:2});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(U);await p.waitForTimeout(400);return p;};
const box=async(p,a,z,o={})=>{const r=await p.locator(a).first().boundingBox(),q=z?await p.locator(z).first().boundingBox():r;const y=Math.max(0,r.y-(o.t??12));return {x:0,y,width:390,height:Math.min(844-y,q.y+q.height-y+(o.b??12))};};
const to=(p,s,o=92)=>p.evaluate(([s,o])=>scrollTo(0,document.querySelector(s).getBoundingClientRect().top+scrollY-o),[s,o]);
const hide=(p,x='')=>p.addStyleTag({content:'#toast,#a2hs,#calTip,#demoBar{display:none!important}'+x});
// はじめの設定・ホーム画面に追加
let p=await ctx();await p.fill('#wzName','山田足場（山田 太郎）');await p.waitForTimeout(150);await p.screenshot({path:O+'/g2_wizard.png',clip:await box(p,'#wizBox',null,{t:14,b:0})});
await p.click('#onbDemo');await p.waitForTimeout(500);if(await p.locator('#trX').isVisible())await p.click('#trX');await p.addStyleTag({content:'#toast,#demoBar{display:none!important}'});await to(p,'#a2hs');await p.waitForTimeout(100);await p.screenshot({path:O+'/g1_add.png',clip:await box(p,'#a2hs')});
// お試しデータを土台に、「昨日＝A邸 1人工・田中さん」「今日はまだ」の形にそろえる（帯・注意書きは出さない）
const st=await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('dezura-proto-v1')),f=n=>{const d=new Date();d.setDate(d.getDate()+n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');},t=f(0),y=f(-1);
  const keep=x=>x.date<y;const w=s.workers[0],si=s.sites[0];s.days=s.days.filter(keep);s.wdays=s.wdays.filter(keep);
  s.days.push({id:'gd',date:y,siteId:si.id,ninku:1,unit:si.unit||20000,ot:0,otUnit:0});s.wdays.push({id:'gw',date:y,siteId:si.id,workerId:w.id,amount:1,daily:w.daily,ot:0,otRate:0});
  s.me.reg='T1234567890123';delete s.demo;s.wiz=1;s.a2hsOff=t;s.calOff=t;return s;});
await p.context().close();
p=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:2}).then(async c=>{await c.addInitScript(s=>localStorage.setItem('dezura-proto-v1',s),JSON.stringify(st));const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(U);await p.waitForTimeout(500);await hide(p,'#bkRem{display:none!important}');return p;});
await p.waitForTimeout(150);await p.screenshot({path:O+'/o1_home.png',clip:await box(p,'#todayBox','#qkBtn')});await p.screenshot({path:O+'/g3_today.png',clip:{x:0,y:88,width:390,height:(await box(p,'#qkBtn')).y+(await box(p,'#qkBtn')).height-88}});
await p.click('nav [data-v="inv"]');await p.waitForTimeout(300);await to(p,'#pdfBtn',84);await p.waitForTimeout(150);await p.screenshot({path:O+'/g4_invoice.png',clip:{x:0,y:76,width:390,height:330}});
const inv=await p.evaluate(()=>{const e=[...document.querySelectorAll('#v-inv *')].find(x=>x.children.length===0&&/御請求書/.test(x.textContent)&&x.offsetParent);if(!e)return null;scrollTo(0,e.getBoundingClientRect().top+scrollY-130);return 1;});await p.waitForTimeout(150);await p.screenshot({path:O+'/o2_invoice.png',clip:{x:0,y:80,width:390,height:475}});
await p.click('nav [data-v="sum"]');await p.waitForTimeout(150);await p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true));await p.waitForTimeout(150);
await p.click('#wpUn').catch(()=>{});await p.waitForTimeout(150);await to(p,'#wpTitle',88);await p.waitForTimeout(150);await p.screenshot({path:O+'/g5_pay.png',clip:{x:0,y:76,width:390,height:360}});
await to(p,'#cfTitle',88);await p.waitForTimeout(150);await p.screenshot({path:O+'/g6_money.png',clip:{x:0,y:76,width:390,height:330}});
await p.click('#setBtn');await p.waitForTimeout(200);await to(p,'#bkLast',100);await p.waitForTimeout(150);await p.screenshot({path:O+'/g7_backup.png',clip:{x:0,y:80,width:390,height:300}});
await p.click('#expBtn');await p.waitForTimeout(500);await to(p,'#bks2',100);await p.waitForTimeout(150);await p.screenshot({path:O+'/o3_backup.png',clip:await p.evaluate(()=>{const r=document.getElementById('bks2').getBoundingClientRect(),s=document.getElementById('bkSend').getBoundingClientRect();return {x:0,y:r.top-6,width:390,height:s.bottom-r.top+18};})});
console.log('errs',JSON.stringify(errs),'inv',inv);await b.close();})();
