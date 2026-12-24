// 1年分の架空データ（出面288・外注384・経費240・請求書38）と、アプリとは別に書いた手計算
// 使い方：node gen28.js <出力フォルダ> <年> <今日 YYYY-MM-DD>
const fs=require('fs');
const OUT=process.argv[2],YR=+process.argv[3],TODAY=process.argv[4];
let seed=20261224;function rnd(){seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;}
const pick=a=>a[Math.floor(rnd()*a.length)];const ri=(a,b)=>a+Math.floor(rnd()*(b-a+1));
const pd=n=>String(n).padStart(2,'0');const ymd=d=>d.getFullYear()+'-'+pd(d.getMonth()+1)+'-'+pd(d.getDate());
const P=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d);};
const last=(y,m)=>new Date(y,m+1,0).getDate();
function pkey(ds,close){const d=P(ds);let y=d.getFullYear(),m=d.getMonth();if(close<31&&d.getDate()>close){m++;if(m>11){m=0;y++;}}return y+'-'+pd(m+1);}
function prange(key,close){const y=+key.slice(0,4),m=+key.slice(5,7)-1;if(close>=31)return {from:ymd(new Date(y,m,1)),to:ymd(new Date(y,m,last(y,m)))};return {from:ymd(new Date(y,m-1,close+1)),to:ymd(new Date(y,m,close))};}
function due(key,pay){const y=+key.slice(0,4),m=+key.slice(5,7)-1;const add=pay==='m2end'?2:1;let mm=m+add;const yy=y+Math.floor(mm/12);mm=mm%12;const day=pay==='m1d10'?10:pay==='m1d15'?15:last(yy,mm);return ymd(new Date(yy,mm,day));}
const addD=(s,n)=>{const d=P(s);d.setDate(d.getDate()+n);return ymd(d);};
let n=0;const id=p=>p+(++n).toString(36);

// ---- 元請・現場・外注先（すべて架空） ----
const clients=[
 {id:'c1',name:'架空建設株式会社',unit:20000,close:31,pay:'m1end',otUnit:3000,reg:'T1234567890123'},
 {id:'c2',name:'見本工務店',unit:18000,close:20,pay:'m1d15',otUnit:0,reg:''},
 {id:'c3',name:'テスト住建',unit:22000,close:25,pay:'m2end',otUnit:2500,reg:''}];
const sites=[];const SU=[0,21000,0,18333];// 4現場ずつ。単価0は元請の単価、18333は半日で端数が出る単価
clients.forEach((c,ci)=>{for(let k=0;k<4;k++)sites.push({id:'s'+ci+k,name:'架空'+'ABC'[ci]+(k+1)+'邸 '+['足場','解体','外壁','内装'][k],clientId:c.id,addr:'',person:'',tel:'',memo:'',photos:[],used:0,unit:SU[k],done:'',voices:[]});});
const workers=[{id:'w1',name:'架空 一郎',daily:15000,otRate:2000},{id:'w2',name:'見本 二郎',daily:14000,otRate:0},{id:'w3',name:'試験 三郎',daily:16000,otRate:2500},{id:'w4',name:'仮名 四郎',daily:13333,otRate:0}]
 .map(w=>Object.assign({tel:'',memo:'',card:'',reg:'',bank:{name:'',branch:'',type:'普通',no:'',holder:''}},w));
const site=i=>sites.find(s=>s.id===i),client=i=>clients.find(c=>c.id===i),worker=i=>workers.find(w=>w.id===i);
const unitOf=s=>s.unit>0?s.unit:client(s.clientId).unit;

// ---- 自分の出面 288件（日曜をのぞく日から） ----
let work=[];for(let d=new Date(YR,0,1);d.getFullYear()===YR;d.setDate(d.getDate()+1)){if(d.getDay()!==0)work.push(ymd(d));}
while(work.length>288)work.splice(Math.floor(rnd()*work.length),1);
// 外注さんを入れた日は、その分も元請に請求する（自分1＋外注の人数。ときどき半日）
const idx=work.map((_,i)=>i);for(let i=idx.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[idx[i],idx[j]]=[idx[j],idx[i]];}
const two=new Set(idx.slice(0,96));
const days=work.map((ds,i)=>{const s=sites[(Math.floor(i/6)+ri(0,1))%sites.length],c=client(s.clientId);const r=rnd(),k=two.has(i)?2:1;
  const nk=1+k-(r<.1?0.5:0);const ot=c.otUnit&&rnd()<.2?pick([1,1.5,2]):0;
  return {id:id('d'),date:ds,siteId:s.id,ninku:nk,unit:unitOf(s),ot:ot,otUnit:ot?c.otUnit:0};});
const wdays=[];

days.forEach((d,i)=>{const k=two.has(i)?2:1;const ws=workers.slice().sort(()=>rnd()-.5).slice(0,k);
  ws.forEach(w=>{const ot=rnd()<.15?pick([1,2]):0;wdays.push({id:id('w'),date:d.date,siteId:d.siteId,workerId:w.id,amount:rnd()<.12?0.5:1,ot:ot,daily:w.daily,otRate:ot?w.otRate:0});});});
// ---- 外注さんへの支払い：1〜10月の締めは払い済み ----
const wpays=[];const wclose=31;
workers.forEach(w=>{for(let m=1;m<=10;m++){const k=YR+'-'+pd(m);const rs=wdays.filter(r=>r.workerId===w.id&&pkey(r.date,wclose)===k);if(rs.length)wpays.push({workerId:w.id,key:k,paid:due(k,'m1end'),amount:0});}});
// ---- 経費 240件：毎月20件 ----
const CATS=['材料費','燃料費','道具','駐車場','食事','その他'],PAYS=['現金','カード','振込'];const expenses=[];
for(let m=0;m<12;m++)for(let k=0;k<20;k++){const ds=ymd(new Date(YR,m,ri(1,last(YR,m))));expenses.push({id:id('e'),date:ds,cat:pick(CATS),amount:ri(3,300)*100+ri(0,99),memo:'',siteId:rnd()<.6?pick(sites).id:'',shop:'架空商店',pay:pick(PAYS),photo:''});}
// ---- 請求書 38件：元請3 × 12か月の締め ＋ 手入力2件 ----
const dayAmt=d=>Math.floor(d.ninku*d.unit)+Math.floor((d.ot||0)*(d.otUnit||0));
const invoices=[];
clients.forEach(c=>{for(let m=1;m<=12;m++){const k=YR+'-'+pd(m);const ds=days.filter(d=>site(d.siteId).clientId===c.id&&pkey(d.date,c.close)===k);
  const sub=ds.reduce((t,d)=>t+dayAmt(d),0);const r=prange(k,c.close);const iss=addD(r.to,3);const du=due(k,c.pay);
  const unpaid=(c.id==='c1'&&m===12)||(c.id==='c2'&&m>=11);
  invoices.push({id:id('i'),clientId:c.id,key:k,issued:iss,due:du,total:sub+Math.floor(sub*0.1),sub:sub,paid:unpaid?null:addD(du,-ri(0,3)),dun:[]});}});
function free(no,mo,price,paid){const iss=YR+'-'+pd(mo)+'-10';const sub=price,tax=Math.floor(sub*0.1);
  return {id:id('f'),kind:'free',no:no,clientId:'c1',toName:'架空建設株式会社',hon:'御中',title:'追加工事（架空）',place:'',memo:'',items:[{name:'追加の足場（架空）',spec:'',qty:1,unit:'式',price:price}],
    sub:sub,tax:tax,total:sub+tax,issued:iss,due:due(YR+'-'+pd(mo),'m1end'),sent:iss,paid:paid?due(YR+'-'+pd(mo),'m1end'):null,dun:[]};}
invoices.push(free('INV-F1',6,55000,true),free('INV-F2',10,33333,false));

const S={me:{name:'架空足場（試験 太郎）',reg:'',addr:'〇〇県〇〇市',tel:'000-0000-0000',bank:'〇〇銀行 〇〇支店 普通 0000000'},clients,sites,days,invoices,expenses,workers,wdays,wpays,wclose,
 estimates:[],dueOv:{},wpay:'m1end',issueDays:5,tpls:[],fs:'l',wiz:1,offs:[],bkAt:TODAY,bkN:99999,a2hsOff:TODAY};
fs.writeFileSync(OUT+'/year.json',JSON.stringify(S));

// ===== 手計算（アプリのコードは使わない） =====
const wRate=r=>r.daily>0?r.daily:worker(r.workerId).daily,wOt=r=>r.otRate>0?r.otRate:worker(r.workerId).otRate;
const wAmt=r=>Math.floor(wRate(r)*r.amount)+Math.floor((r.ot||0)*wOt(r));
const sum=(a,f)=>a.reduce((t,x)=>t+f(x),0);
const H={counts:{days:days.length,wdays:wdays.length,expenses:expenses.length,invoices:invoices.length},bill:[],paid:[]};
for(let m=1;m<=12;m++){const ym=YR+'-'+pd(m);
  const sales=sum(days.filter(d=>d.date.startsWith(ym)),dayAmt)+sum(invoices.filter(i=>i.kind==='free'&&i.issued.startsWith(ym)),i=>i.sub);
  const w=sum(wdays.filter(r=>r.date.startsWith(ym)),wAmt),x=sum(expenses.filter(e=>e.date.startsWith(ym)),e=>e.amount);
  const sp=sum(invoices.filter(i=>i.paid&&i.paid.startsWith(ym)),i=>i.sub);
  H.bill.push([sales,w,x,sales-w-x]);H.paid.push([sp,w,x,sp-w-x]);}
H.billT=[0,1,2,3].map(k=>sum(H.bill,r=>r[k]));H.paidT=[0,1,2,3].map(k=>sum(H.paid,r=>r[k]));
H.csvBill=H.bill.map(r=>{const tax=Math.floor(r[0]*0.1);return [r[0],tax,r[0]+tax,r[2],r[1],r[0]-r[2]-r[1]];});
const sent=i=>i.kind!=='free'||!!i.sent;
H.yearUnpaid=sum(invoices.filter(i=>sent(i)&&!i.paid&&i.issued.slice(0,4)===String(YR)),i=>i.total);
const paidW=(wid,k)=>wpays.some(p=>p.workerId===wid&&p.key===k);
{const g={};wdays.forEach(r=>{const k=pkey(r.date,wclose),id=r.workerId+'|'+k;(g[id]=g[id]||{w:r.workerId,k,rs:[]}).rs.push(r);});
 H.yearWUnpaid=Object.values(g).filter(x=>x.k.slice(0,4)===String(YR)&&!paidW(x.w,x.k)).reduce((t,x)=>{const s=sum(x.rs,wAmt);return t+s+Math.floor(s*0.1);},0);}
H.homeUnpaid=sum(invoices.filter(i=>sent(i)&&!i.paid),i=>i.total);
H.late=invoices.filter(i=>sent(i)&&!i.paid&&TODAY>i.due).length;
H.sites=sites.map(s=>{const e=sum(days.filter(d=>d.siteId===s.id),dayAmt),w=sum(wdays.filter(r=>r.siteId===s.id),wAmt),x=sum(expenses.filter(v=>v.siteId===s.id),v=>v.amount);return {name:s.name,e,w,x,n:e-w-x};});
H.clientsYear=clients.map(c=>{const ds=days.filter(d=>site(d.siteId).clientId===c.id&&d.date.slice(0,4)===String(YR));const sub=sum(ds,dayAmt),nk=sum(ds,d=>d.ninku),base=sum(ds,d=>Math.floor(d.ninku*d.unit));
  return {name:c.name,sub,inc:sub+Math.floor(sub*0.1),nk,avg:nk?Math.round(base/nk):0};});
// 請求書の見本：架空建設の3月締め
const k3=YR+'-03',ds3=days.filter(d=>site(d.siteId).clientId==='c1'&&pkey(d.date,31)===k3);
H.inv3={key:k3,lines:ds3.length+ds3.filter(d=>d.ot>0&&d.otUnit>0).length,sub:sum(ds3,dayAmt),tax:Math.floor(sum(ds3,dayAmt)*0.1)};H.inv3.total=H.inv3.sub+H.inv3.tax;
// 支払明細書の見本：仮名 四郎（日当13,333円・半日で端数）の締めのうち、半日があるもの
const w4k=[...new Set(wdays.filter(r=>r.workerId==='w4'&&r.amount===0.5).map(r=>pkey(r.date,31)))][0];
const w4rs=wdays.filter(r=>r.workerId==='w4'&&pkey(r.date,31)===w4k);H.pm={key:w4k,X:sum(w4rs,wAmt),half:w4rs.filter(r=>r.amount===0.5).length};H.pm.tax=Math.floor(H.pm.X*0.1);H.pm.total=H.pm.X+H.pm.tax;
H.expYear=sum(expenses,e=>e.amount);H.wYear=sum(wdays,wAmt);
H.workerYear=workers.map(w=>({name:w.name,amt:sum(wdays.filter(r=>r.workerId===w.id),wAmt)}));
fs.writeFileSync(OUT+'/year_hand.json',JSON.stringify(H,null,1));
console.log(JSON.stringify(H.counts),'bill total',H.billT,'unpaid',H.homeUnpaid,'late',H.late);
