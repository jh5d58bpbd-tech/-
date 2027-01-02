// v27：昨日と同じ（1タップ）が正しいか・金額の整合（手計算／画面／CSV／請求書）・スマホでの確認の判定・QRの注意・バックアップの時刻・お知らせの3段階・v26 のデータ
// 使い方：node t38.js 作業フォルダ [URL]   作業フォルダ/index.v26.html に v26 を置くと、v26 のデータの確認もする（git show ba9441a:apps/shokunin/pwa/index.html）
const {chromium,devices}=require('playwright');const fs=require('fs'),path=require('path'),os=require('os'),zlib=require('zlib');
const SP=process.argv[2]||os.tmpdir(),ROOT='/home/user/-/apps/shokunin/pwa',U=process.argv[3]||'file://'+ROOT+'/index.html',O='https://dezura-sample.netlify.app';
const VER=fs.readFileSync(ROOT+'/sw.js','utf8').match(/VERSION = "(v\d+)"/)[1];
let ok=0,ng=0;const errs=[],LOG=[];
const chk=(n,c,x)=>{if(c)ok++;else ng++;LOG.push((c?'OK  ':'NG  ')+n+(c||x===undefined?'':' '+JSON.stringify(x).slice(0,400)));};
const yen=n=>n.toLocaleString('ja-JP')+'円';
(async()=>{const b=await chromium.launch();
async function open(o={}){const c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1,acceptDownloads:true,serviceWorkers:'block'});
  await c.addInitScript(()=>{window.__shared=[];navigator.canShare=d=>!!(d&&d.files);navigator.share=d=>{window.__shared.push(d);return Promise.resolve();};
    Object.defineProperty(navigator,'clipboard',{value:{writeText:t=>{window.__clip=t;return Promise.resolve();}},configurable:true});});
  if(o.https)await c.route(O+'/**',rt=>{let u=new URL(rt.request().url()).pathname;if(u==='/')u='/index.html';const f=path.join(ROOT,u);if(!fs.existsSync(f))return rt.fulfill({status:404,body:''});
    rt.fulfill({status:200,body:fs.readFileSync(f),headers:{'content-type':{'.html':'text/html; charset=utf-8','.js':'text/javascript','.png':'image/png'}[path.extname(f)]||'application/octet-stream'}});});
  const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));if(o.at)await p.clock.setFixedTime(new Date(o.at));
  await p.goto(o.url||U);await p.waitForTimeout(300);
  if(o.state){await p.evaluate(s=>localStorage.setItem('dezura-proto-v1',s),JSON.stringify(o.state));await p.waitForTimeout(700);await p.goto(o.url||U);await p.waitForTimeout(400);}
  return [c,p];}
const S=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('dezura-proto-v1')));
const T=(p,s)=>p.locator(s).first().innerText();
const base=x=>({me:{name:'見本工業'},wiz:1,wclose:31,issueDays:5,clients:[{id:'c1',name:'見本建設',close:31,pay:'m1end',unit:20000}],
  sites:[{id:'s1',name:'A邸',clientId:'c1',unit:20000},{id:'s2',name:'Bビル',clientId:'c1',unit:22000}],
  workers:[{id:'w1',name:'田中',daily:15000},{id:'w2',name:'佐藤',daily:14000}],days:[],wdays:[],invoices:[],expenses:[],...x});
const D=(id,date,siteId,ninku,unit,o)=>({id,date,siteId,ninku,unit,...o}),W=(id,date,siteId,workerId,amount,daily,o)=>({id,date,siteId,workerId,amount,daily,...o});
const today=s=>({me:s.days.filter(d=>d.date==='2026-12-24').map(d=>[d.siteId,d.ninku,d.unit,d.ot||0]),w:s.wdays.filter(d=>d.date==='2026-12-24').map(d=>[d.siteId,d.workerId,d.amount,d.daily,d.ot||0])});
const AT='2026-12-24T20:05:00';
const secs=[
// ===== S 昨日と同じ（1タップ） =====
async()=>{const cases=[
  ['S1 昨日は自分だけ：10日以上前に来た外注さんを記録しない',base({days:[D('d1','2026-12-23','s1',1,20000)],wdays:[W('r1','2026-12-10','s2','w1',1,15000)]}),{me:[['s1',1,20000,0]],w:[]}],
  ['S2 昨日2つの現場：2つとも記録する',base({days:[D('d1','2026-12-23','s1',0.5,20000),D('d2','2026-12-23','s2',0.5,22000)]}),{me:[['s1',0.5,20000,0],['s2',0.5,22000,0]],w:[]}],
  ['S3 外注さんの1日と半日を取りちがえない',base({days:[D('d1','2026-12-23','s1',1,20000)],wdays:[W('r1','2026-12-23','s1','w1',1,15000),W('r2','2026-12-23','s1','w2',0.5,14000)]}),{me:[['s1',1,20000,0]],w:[['s1','w1',1,15000,0],['s1','w2',0.5,14000,0]]}],
  ['S4 外注さんの現場が自分とちがう：外注さんの現場のまま',base({days:[D('d1','2026-12-23','s1',1,20000)],wdays:[W('r1','2026-12-23','s2','w1',1,15000)]}),{me:[['s1',1,20000,0]],w:[['s2','w1',1,15000,0]]}],
  ['S5 昨日は外注さんだけ：自分の出面を足さない',base({days:[D('d1','2026-12-10','s1',1,20000)],wdays:[W('r1','2026-12-23','s2','w1',1,15000)]}),{me:[],w:[['s2','w1',1,15000,0]]}],
  ['S6 残業は写さない（v33）',base({days:[D('d1','2026-12-23','s1',1,20000,{ot:2,otUnit:3000})]}),{me:[['s1',1,20000,0]],w:[]}],
  ['S7 単価・日当を変えたあとは、今の単価で',base({days:[D('d1','2026-12-23','s1',1,18000)],wdays:[W('r1','2026-12-23','s1','w1',1,12000)]}),{me:[['s1',1,20000,0]],w:[['s1','w1',1,15000,0]]}]];
  for(const [n,st,want] of cases){const [c,p]=await open({at:AT,state:st});const lab=await T(p,'#qk1');await p.click('#qk1');await p.waitForTimeout(250);const got=today(await S(p));
    chk(n,JSON.stringify(got)===JSON.stringify(want)&&lab.includes('昨日と同じ'),[lab,got]);
    if(n.startsWith('S3'))chk('S3b ボタンに「田中（1日）・佐藤（半日）」',lab.includes('田中（1日）・佐藤（半日）'),lab);
    if(n.startsWith('S6'))chk('S6b ボタンにも残業を出さない（v33）',!lab.includes('残業'),lab);
    if(n.startsWith('S3')){await p.click('#undoBtn');await p.waitForTimeout(200);const g=today(await S(p));chk('S3c 取り消すと、今日の分だけ全部消える',g.me.length===0&&g.w.length===0&&(await S(p)).days.length===1,g);}
    await c.close();}},
async()=>{let [c,p]=await open({at:AT,state:base({days:[D('d1','2026-12-19','s1',1,20000)]})});let lab=await T(p,'#qk1');
  chk('S8 昨日でないときは「前回（12/19）と同じ」と日付を出す',lab.includes('前回（12/19）と同じ'),lab);
  await p.evaluate(()=>{const e=document.getElementById('qk1');e.click();e.click();});await p.waitForTimeout(300);chk('S9 続けて2回押しても1件',today(await S(p)).me.length===1,today(await S(p)));
  chk('S10 いちばん上が「済み ✓」になる',(await T(p,'#tdV')).includes('済み'));await c.close();
  const dn=base({days:[D('d1','2026-12-23','s1',1,20000)]});dn.sites[0].done='2026-12-23';[c,p]=await open({at:AT,state:dn});
  chk('S11 前回の現場が「終わった」：1タップを出さない（別の現場に記録しない）',!(await p.locator('#qk1').isVisible()));
  await p.click('#qkBtn');await p.waitForTimeout(250);chk('S12 そのときは確かめる画面で「前回の現場は終わっている」と知らせる',(await T(p,'#qkNote')).includes('前回の現場は終わっている'),await T(p,'#qkNote'));await c.close();
  const lk=base({days:[D('d1','2026-12-23','s1',1,20000)],wdays:[W('r1','2026-12-23','s1','w1',1,15000)]});lk.wpays=[{id:'p1',workerId:'w1',key:'2026-12',date:'2026-12-23'}];[c,p]=await open({at:AT,state:lk});await p.click('#qk1');await p.waitForTimeout(250);
  const g=today(await S(p)),t=await T(p,'#toast');chk('S13 支払い済みの締めの外注さんは入れず、そう知らせる',g.me.length===1&&g.w.length===0&&t.includes('田中さん（支払い済みの締め）'),[g,t]);await c.close();
  [c,p]=await open({at:AT,state:base({days:[D('d1','2026-12-23','s1',1,20000)],wdays:[W('r1','2026-12-23','s1','w1',1,15000),W('r2','2026-12-23','s1','w2',0.5,14000)]})});await p.click('#qkBtn');await p.waitForTimeout(250);
  const gs=await T(p,'#qkGoS');chk('S14 確かめて記録（2タップ）でも 田中 1日・佐藤 半日',gs.includes('田中 1日・佐藤 半日'),gs);await p.click('#qkGo');await p.waitForTimeout(250);
  chk('S15 2タップで記録した中身も同じ',JSON.stringify(today(await S(p)).w)===JSON.stringify([['s1','w1',1,15000,0],['s1','w2',0.5,14000,0]]),today(await S(p)));await c.close();},
// ===== K 金額の整合（お試しデータ・12/24 に固定）：手計算＝画面＝CSV =====
async()=>{const [c,p]=await open({at:'2026-12-24T09:00:00'});await p.click('#onbDemo');await p.waitForTimeout(500);const s=await S(p),y='2026',wk={};s.workers.forEach(w=>wk[w.id]=w);
  const fl=Math.floor,dA=d=>fl(d.ninku*d.unit)+fl((d.ot||0)*(d.otUnit||0)),wA=r=>{const w=wk[r.workerId]||{};return fl((r.daily>0?r.daily:w.daily||0)*r.amount)+fl((r.ot||0)*(r.otRate>0?r.otRate:w.otRate||0));};
  const mon=(a,f)=>{const m=Array(12).fill(0);a.forEach(x=>{if(x.date.slice(0,4)===y)m[+x.date.slice(5,7)-1]+=f(x);});return m;},sum=a=>a.reduce((t,v)=>t+v,0);
  const mS=mon(s.days,dA),mW=mon(s.wdays,wA),mE=mon(s.expenses,e=>e.amount),H={s:sum(mS),w:sum(mW),e:sum(mE)};H.n=H.s-H.w-H.e;
  chk('K1 手計算：売上 5,059,000・外注費 1,233,000・経費 448,300・手残り 3,377,700（v29：お試しは今日の分を入れない）',H.s===5059000&&H.w===1233000&&H.e===448300&&H.n===3377700,H);
  await p.click('nav [data-v="sum"]');await p.waitForTimeout(250);chk('K2 集計のいちばん上「今年の手残り」が同じ',(await T(p,'#dYear')).trim()===yen(H.n),await T(p,'#dYear'));
  await p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true));await p.waitForTimeout(250);
  const rows=await p.evaluate(()=>[...document.querySelectorAll('#annTbl tr')].map(r=>[...r.children].map(x=>x.textContent.trim())));const num=t=>+String(t).replace(/[^\d-]/g,'');
  const tot=rows.find(r=>/計/.test(r[0]))||[];chk('K3 年間集計の表の合計が同じ（売上・外注費・経費・利益）',[H.s,H.w,H.e,H.n].every(v=>tot.slice(1).map(num).includes(v)),tot);
  const mr=rows.filter(r=>/^\d+月/.test(r[0]));chk('K4 年間集計の12か月が、月ごとの手計算と同じ',mr.length===12&&mr.every((r,i)=>[mS[i],mW[i],mE[i],mS[i]-mW[i]-mE[i]].every(v=>r.slice(1).map(num).includes(v))),mr.slice(0,2));
  await p.click('nav [data-v="exp"]');await p.waitForTimeout(200);await p.evaluate(()=>document.querySelectorAll('#v-exp details').forEach(d=>d.open=true));const dw=p.waitForEvent('download',{timeout:10000});await p.click('#zipBtn');const zf=path.join(SP,'t38_zei.zip');await (await dw).saveAs(zf);
  const buf=fs.readFileSync(zf),F={};let i=0;while(i+30<buf.length&&buf.readUInt32LE(i)===0x04034b50){const me=buf.readUInt16LE(i+8),cs=buf.readUInt32LE(i+18),nl=buf.readUInt16LE(i+26),el=buf.readUInt16LE(i+28),o=i+30+nl+el,d=buf.slice(o,o+cs);F[buf.slice(i+30,i+30+nl).toString()]=(me===8?zlib.inflateRawSync(d):d).toString('utf8');i=o+cs;}
  const csv=k=>F[Object.keys(F).find(n=>n.startsWith(k))].split(/\r\n/).map(l=>l.split(','));
  const c1=csv('01_'),r1=c1.find(r=>r[0]==='合計');chk('K5 CSV「年間まとめ」の合計が同じ',+r1[1]===H.s&&+r1[4]===H.e&&+r1[5]===H.w&&+r1[6]===H.n,r1);
  const m1=c1.filter(r=>/^\d+月$/.test(r[0]));chk('K6 CSV「年間まとめ」：月ごとの額も、消費税（10%・切り捨て）も手計算と同じ',m1.length===12&&m1.every((r,k)=>+r[1]===mS[k]&&+r[2]===fl(mS[k]*0.1)&&+r[3]===mS[k]+fl(mS[k]*0.1)&&+r[4]===mE[k]&&+r[5]===mW[k]),m1[0]);
  const c2=csv('02_'),wi=c2.findIndex(r=>r[0]==='外注さんの出面'),dr=a=>a.filter(r=>/^\d{4}-/.test(r[0])),cm=dr(c2.slice(0,wi)),cw=dr(c2.slice(wi));
  chk('K7 CSV「出面」：自分 '+cm.length+'件・外注さん '+cw.length+'件を1件ずつ足すと、売上・外注費と同じ',sum(cm.map(r=>+r[7]))===H.s&&sum(cw.map(r=>+r[5]))===H.w&&cm.length===s.days.filter(d=>d.date.slice(0,4)===y).length&&cw.length===s.wdays.filter(d=>d.date.slice(0,4)===y).length,[sum(cm.map(r=>+r[7])),sum(cw.map(r=>+r[5]))]);
  const c4=csv('04_').find(r=>/合計/.test(r[0]));chk('K8 CSV「経費」の合計が同じ',c4&&+c4[c4.length-1]===H.e,c4);
  chk('K9 CSV「外注費」に年間の合計 1,233,000 がある',csv('05_').some(r=>r.map(Number).includes(H.w)));
  // 請求書：1枚ずつ、その締めの出面から計算し直す
  const pk=(d,cl)=>{const [Y,M,DD]=d.split('-').map(Number);const c0=cl==='末'||cl===31?99:+cl;let m=M,yy=Y;if(DD>c0){m++;if(m>12){m=1;yy++;}}return yy+'-'+String(m).padStart(2,'0');};const cl={};s.clients.forEach(x=>cl[x.id]=x);const st={};s.sites.forEach(x=>st[x.id]=x);
  const bad=s.invoices.filter(v=>v.kind!=='free').filter(v=>{const sb=sum(s.days.filter(d=>st[d.siteId].clientId===v.clientId&&pk(d.date,cl[v.clientId].close)===v.key).map(dA));return v.total!==sb+fl(sb*0.1);});
  chk('K10 請求書 '+s.invoices.length+'枚：税込の額＝その締めの出面の合計＋消費税（切り捨て）',bad.length===0,bad.slice(0,2));
  await c.close();},
async()=>{const [c,p]=await open({at:AT,state:base({days:[D('d1','2026-12-23','s1',0.5,18333),D('d0','2026-12-22','s1',1,20000)],wdays:[W('r1','2026-12-23','s1','w1',0.5,13333)]})});
  await p.click('nav [data-v="sum"]');await p.waitForTimeout(150);const n0=await T(p,'#dYear');await p.click('nav [data-v="rec"]');await p.click('#qk1');await p.waitForTimeout(250);await p.click('nav [data-v="sum"]');await p.waitForTimeout(150);const n1=await T(p,'#dYear');const v=t=>+t.replace(/[^\d-]/g,'');
  chk('K11 1タップのあと、手残りが 半日 10,000円 − 田中さん半日 7,500円 ＝ 2,500円 だけふえる',v(n1)-v(n0)===2500,[n0,n1]);await c.close();},
// ===== C スマホでの確認 =====
async()=>{const [c,p]=await open({at:AT,state:base({days:[D('d1','2026-12-23','s1',1,20000)]})});await p.click('#setBtn');await p.evaluate(()=>document.getElementById('phChk').open=true);await p.waitForTimeout(150);
  const it=await p.evaluate(()=>[...document.querySelectorAll('#phcList .phc-i')].map(e=>[e.querySelector('[data-phc]').dataset.phc,!!e.querySelector('.pri')]));
  chk('C1 最優先の3つ（電波なし・PDF・バックアップ）が先頭に並び、「最優先」の印',JSON.stringify(it.slice(0,3))==='[["off",true],["pdf",true],["bk",true]]'&&it.slice(3).every(x=>!x[1])&&it.length===8,it);
  chk('C2 押す前は「あと 3つ」',(await T(p,'#phcJudge')).includes('あと 3つ'),await T(p,'#phcJudge'));chk('C3 押す前は代わりのやり方を出さない',await p.locator('.phc-alt').count()===0);
  for(const k of ['off','pdf','bk','zip','ics','photo','voice','sun'])await p.click(`[data-phc="${k}"][data-v="ng"]`);await p.waitForTimeout(100);
  chk('C4 「できなかった」で、8つとも代わりのやり方が出る',await p.locator('.phc-alt').count()===8);let j=await T(p,'#phcJudge');chk('C5 最優先ができていない：「まだ渡さないでください」',j.includes('まだ渡さないで')&&j.includes('電波なし')&&j.includes('バックアップ'),j);
  for(const k of ['off','pdf','bk'])await p.click(`[data-phc="${k}"][data-v="ok"]`);await p.waitForTimeout(100);j=await T(p,'#phcJudge');chk('C6 最優先の3つができた：「渡して大丈夫」＋できていないものは一言そえる',j.includes('渡して大丈夫')&&j.includes('声のメモ')&&j.includes('一言そえて'),j);
  await p.click('[data-phc="off"][data-v="un"]');await p.waitForTimeout(100);j=await T(p,'#phcJudge');chk('C7 「分からない」は「できた」に数えない',!j.includes('渡して大丈夫')&&j.includes('あと 1つ'),j);
  await p.click('#phcCopy');await p.waitForTimeout(100);const cl=await p.evaluate(()=>window.__clip);chk('C8 コピーした結果に版と判定が入る',cl.includes(VER)&&cl.includes('あと 1つ'),cl);
  chk('C9 横にはみ出さない',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await c.close();},
// ===== Q QRの画面 =====
async()=>{let [c,p]=await open({https:true,url:O+'/'});await p.click('#onbDemo');await p.waitForTimeout(400);await p.click('#setBtn');await p.click('#qrBtn');await p.waitForTimeout(250);
  chk('Q1 相手に見せるQRの画面には、自分向けの赤い注意を出さない',!(await p.locator('#qrWarn').isVisible())&&await p.locator('#qrBox svg').isVisible());
  await p.click('#qrChk summary');await p.waitForTimeout(100);const t=await T(p,'#qrChk');chk('Q2 別のスマホで読み取る確かめ方（4つ）',await p.locator('#qrChk li').count()===4&&t.includes('別のスマホ')&&t.includes('印刷'),t);
  chk('Q3 横にはみ出さない',await p.evaluate(()=>{const e=document.getElementById('qrSheet');return e.scrollWidth<=e.clientWidth;}));
  await p.click('#qrEdit');await p.waitForTimeout(100);chk('Q1b URLを入れ直すときは「配ったあとは変えないで」を大きく出す',await p.locator('#qrWarn').isVisible()&&(await T(p,'#qrWarn')).includes('配ったあとは変えないで'));await p.fill('#qrIn','dezura-final.netlify.app');await p.click('#qrMk');await p.waitForTimeout(250);chk('Q4 最終URLを入れると、QRとURLが作り直される',(await T(p,'#qrUrl')).includes('https://dezura-final.netlify.app'),await T(p,'#qrUrl'));
  await p.click('#qrPdf');await p.waitForFunction(()=>window.__shared.length>0,null,{timeout:8000}).catch(()=>{});const f=await p.evaluate(()=>{const d=window.__shared[0];return d&&[d.files[0].type,d.files[0].size];});chk('Q5 A4の1枚案内（PDF）も作り直せる',f&&f[0]==='application/pdf'&&f[1]>20000,f);await c.close();
  [c,p]=await open({});await p.click('#onbDemo');await p.waitForTimeout(400);await p.click('#setBtn');await p.click('#qrBtn');await p.waitForTimeout(200);chk('Q6 URLがまだないときは、注意といっしょにURLを聞く（確かめ方はまだ出さない）',await p.locator('#qrWarn').isVisible()&&!(await p.locator('#qrChk').isVisible())&&await p.locator('#qrIn').isVisible());await c.close();},
// ===== B バックアップ =====
async()=>{let [c,p]=await open({at:AT,state:base({days:[D('d1','2026-12-23','s1',1,20000)],bkAt:'2026-12-20',bkVia:'send'})});await p.click('#setBtn');let t=await T(p,'#bkLast');
  chk('B1 前の版のバックアップ日（時刻なし）は、日付だけ出す',t.includes('4日間バックアップしていません（前回：12/20（日）・自分あてに送った・届いたかは未確認）'),t);
  await p.click('#expBtn');await p.waitForTimeout(400);await p.click('#bkSend');await p.waitForTimeout(400);t=await T(p,'#bkLast');chk('B2 送ると、日時と次の目安が出る',t.includes('12/24（木） 20:05・自分あてに送った')&&t.includes('次は 1/23'),t);
  await p.click('#bkMove');await p.waitForTimeout(200);const m=await T(p,'#moveHow');chk('B3 「スマホを変えるときの手順」が開く（同じURL・人に送らない）',await p.evaluate(()=>document.getElementById('moveHow').open)&&m.includes('今までと同じURL')&&m.includes('人には送らないで'),m);
  const bk=await p.evaluate(async()=>await window.__shared[0].files[0].text());await c.close();
  const j=JSON.parse(bk);j.bkTm='99:99';[c,p]=await open({at:AT,state:j});await p.click('#setBtn');await p.click('#fsN');await p.click('#fsL');await p.waitForTimeout(400);chk('B4 おかしな時刻は読み捨てる',(await S(p)).bkTm===undefined,(await S(p)).bkTm);await c.close();},
// ===== R お知らせの3段階 =====
async()=>{const iv=due=>base({days:[],invoices:[{id:'i3',clientId:'c1',key:'2026-10',no:'INV-1',date:'2026-11-05',issued:'2026-11-05',due,total:22000,sent:true,status:'sent'}]});const out={};
  for(const [k,due] of [['3日前','2026-12-27'],['前日','2026-12-25'],['当日','2026-12-24'],['超過','2026-12-22'],['4日前','2026-12-28']]){const [c,p]=await open({at:AT,state:iv(due)});out[k]=await p.evaluate(()=>{const e=[...document.querySelectorAll('#hmCd .cd')].find(x=>/入金予定日/.test(x.textContent));if(!e)return null;const c=getComputedStyle(e),r=e.querySelector('.r');return {cls:e.className,bg:c.backgroundColor,t:e.innerText.replace(/\n/g,' '),b:getComputedStyle(r,'::before').content};});await c.close();}
  chk('R1 4日前：「1週間」のお知らせ（v29。3日前からの強い知らせはまだ）',out['4日前']&&!/soon|hot|late/.test(out['4日前'].cls)&&out['4日前'].t.includes('入金予定日まで1週間'),out['4日前']);chk('R2 3日前：文字だけ（もうすぐ・あと3日）',out['3日前']&&/soon/.test(out['3日前'].cls)&&out['3日前'].t.includes('もうすぐ入金予定日')&&out['3日前'].t.includes('あと3日'),out['3日前']);
  chk('R3 前日・当日：オレンジの地と「！」',['前日','当日'].every(k=>out[k]&&/hot/.test(out[k].cls)&&out[k].b.includes('！'))&&out['前日'].t.includes('明日が入金予定日')&&out['当日'].t.includes('今日が入金予定日'),out);
  chk('R4 すぎた：赤の地と「⚠」「2日すぎ」（色だけに頼らない）',out['超過']&&/late/.test(out['超過'].cls)&&out['超過'].t.includes('⚠')&&out['超過'].t.includes('2日すぎ'),out['超過']);
  chk('R5 3つの段階で地の色がちがう',new Set(['3日前','前日','超過'].map(k=>out[k]&&out[k].bg)).size===3,out);},
// ===== V 前の版（v26）のデータ =====
async()=>{const old=path.join(SP,'index.v26.html');if(!fs.existsSync(old)){LOG.push('--  V は飛ばした（index.v26.html がない）');return;}
  const [c,p]=await open({url:'file://'+old,at:AT});await p.click('#onbDemo');await p.waitForTimeout(500);const a=await S(p);await p.waitForTimeout(500);await p.goto(U);await p.waitForTimeout(500);await p.click('#setBtn');await p.click('#fsL');await p.waitForTimeout(500);const z=await S(p);
  chk('V1 v26 のデータがそのまま開ける（件数が全部同じ）',['days','wdays','invoices','expenses','wpays','estimates','clients','sites','workers'].every(k=>(a[k]||[]).length===(z[k]||[]).length));
  chk('V2 出面・外注・請求書・経費の中身が1文字も変わらない',['days','wdays','invoices','expenses'].every(k=>JSON.stringify(a[k])===JSON.stringify(z[k])));
  chk('V3 版の表示が sw.js と同じ（'+VER+'）',(await T(p,'#verTxt'))===VER);await c.close();}];
let k=0;await Promise.all([0,1,2,3].map(async()=>{while(k<secs.length){const f=secs[k++];try{await f();}catch(e){ng++;LOG.push('NG  止まった '+e.message.slice(0,300));}}}));
chk('E1 画面のエラーなし',errs.length===0,errs);LOG.sort((a,b)=>a.slice(4).localeCompare(b.slice(4),'ja',{numeric:true}));console.log(LOG.join('\n'));console.log(ok+' OK / '+ng+' NG');await b.close();})();
