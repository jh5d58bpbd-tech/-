// v32：単価を元請から切り離す・従業員の名前を選んで記録
// 使い方：node t42.js 作業フォルダ [URL]（作業フォルダ/v31.html に v31 を置く。なければ移行の確認を飛ばす）
const {chromium,devices}=require('playwright');const fs=require('fs');
(async()=>{const SP=process.argv[2],U=process.argv[3]||'file:///home/user/-/apps/shokunin/pwa/index.html';
// 中の計算（perDoc など）を直接呼べるように、最後に窓口を1行足した写しを作って開く（ほかは同じ）。名前の選択と見た目は、写しではない本物で確かめる
const hook=(src,name)=>{const t=fs.readFileSync(src,'utf8'),i=t.lastIndexOf('})();');if(i<0)throw new Error('窓口を足せない');fs.writeFileSync(SP+'/'+name,t.slice(0,i)+';window.__ev=function(c){return eval(c);};'+t.slice(i));return 'file://'+SP+'/'+name;};
const H=hook(U.replace('file://',''),'t42_new.html'),OLD=fs.existsSync(SP+'/v31.html')?hook(SP+'/v31.html','t42_old.html'):'';
const ev=(p,f,a)=>p.evaluate(([c,x])=>window.__ev('('+c+')')(x),[f.toString(),a]);
const b=await chromium.launch();const errs=[];let ok=0,ng=0;const KEY='dezura-proto-v1',AT='2027-01-08T19:00:00';
const chk=(n,c,x)=>{if(c){ok++;console.log('OK ',n);}else{ng++;console.log('NG ',n,x===undefined?'':JSON.stringify(x).slice(0,700));}};
const W=(p,n)=>p.waitForTimeout(n||120),T=(p,q)=>p.textContent(q),vis=(p,q)=>p.locator(q).first().isVisible(),S=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),KEY);
const open=async(url,st,o)=>{o=o||{};const c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1,acceptDownloads:true});
  if(st)await c.addInitScript(([k,x])=>{if(!sessionStorage.getItem('put')){localStorage.setItem(k,x);sessionStorage.setItem('put','1');}},[KEY,JSON.stringify(st)]);
  const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.clock.setFixedTime(new Date(o.at||AT));await p.goto(url);await W(p,300);return [c,p];};
const me0={name:'見本工業',reg:'T1234567890123',addr:'',tel:'',bank:'〇〇銀行 1'};
const common={me:me0,wiz:1,a2hsOff:'2027-01-08',calOff:'2027-01-08',bkAt:'2027-01-08',bkN:999,wclose:31,issueDays:5,began:'2026-01-01',v23:1,fs:'l'};
// v32 の形の土台：自分 25,000円／高橋 18,000円（B工務店だけ 17,000円）
const base=o=>Object.assign({},common,{clients:[{id:'c1',name:'A建設',close:31,pay:'m1end',otUnit:0},{id:'c2',name:'B工務店',close:20,pay:'m1end',otUnit:0}],
  sites:[{id:'s1',name:'A邸',clientId:'c1',addr:'〇〇市1',used:9},{id:'s2',name:'B邸',clientId:'c2',addr:'〇〇市2',used:5},{id:'s3',name:'Cビル',clientId:'c1',addr:'〇〇市3',used:1}],
  staff:[{id:'me',name:'自分',unit:25000,otUnit:3000,rates:[]},{id:'w1',name:'高橋',unit:18000,otUnit:2000,rates:[{k:'c',id:'c2',unit:17000,ot:null}]}],
  workers:[],days:[],wdays:[],invoices:[],expenses:[],wpays:[]},o||{});
const D=(id,date,siteId,who,ninku,unit,ot,otUnit)=>({id,date,siteId,ninku,unit,ot:ot||0,otUnit:otUnit||0,who});
const undo=async p=>{await p.click('#undoBtn');await W(p);};
const rows=p=>p.$$eval('#invView table.it tbody tr, #invView .doc tbody tr',t=>t.map(r=>[...r.children].map(x=>x.textContent.trim())));
const num=x=>+String(x).replace(/[^\d.-]/g,'');

// ===== M 前の版（v31）のデータの移行 =====
const mig=async()=>{if(!fs.existsSync(SP+'/v31.html')){console.log('（v31.html がないので移行の確認は飛ばす）');return;}
  let sd=7;const rnd=n=>{sd=(sd*1103515245+12345)&0x7fffffff;return (sd>>>9)%n;};const UN=[18000,20000,22000,25000,19800];
  const make=q=>{const cl=[],si=[],da=[];for(let i=0;i<1+rnd(4);i++)cl.push({id:'c'+i,name:'元請'+i,unit:UN[rnd(5)],close:[31,15,20,25][rnd(4)],pay:'m1end',otUnit:[0,2500,3000][rnd(3)]});
    for(let i=0;i<1+rnd(6);i++){const s={id:'s'+i,name:'現場'+i,clientId:cl[rnd(cl.length)].id,used:i};if(rnd(3)===0)s.unit=UN[rnd(5)];si.push(s);}
    for(let i=0;i<rnd(40);i++){const s=si[rnd(si.length)],c=cl.find(x=>x.id===s.clientId),ot=rnd(4)===0?1+rnd(3):0;da.push({id:'d'+i,date:'2026-'+('0'+(9+rnd(4))).slice(-2)+'-'+('0'+(1+rnd(28))).slice(-2),siteId:s.id,ninku:[0.5,1,1.5,2][rnd(4)],unit:s.unit||c.unit,ot,otUnit:ot?c.otUnit:0});}
    return Object.assign({},common,{clients:cl,sites:si,days:da,workers:[],wdays:[],invoices:[],expenses:[],wpays:[]});};
  const L=[];for(let i=0;i<120;i++)L.push(make(i));
  const calc=([L,nw])=>L.map(x=>{S=fix(JSON.parse(JSON.stringify(x)));return {u:S.sites.map(s=>[s.id,unitOf(s),nw?otOf(s,'me'):client(s.clientId).otUnit]),p:allPeriods().map(q=>{const d=perDoc(client(q.clientId),q.key);return [q.clientId,q.key,d.total,d.sub,d.tax,d.items,d.nk];}),csv:buildDayCsv(2026).split('\r\n').map(l=>nw?l.replace(/,(名前|自分)$/,''):l).join('\n'),y:buildCsv(2026)};});
  const [c1,p1]=await open(OLD,base()),[c2,p2]=await open(H,base());const A=await ev(p1,calc,[L,0]),B=await ev(p2,calc,[L,1]);
  const bad=f=>A.map((a,i)=>JSON.stringify(f(a))===JSON.stringify(f(B[i]))?null:[i,f(a),f(B[i])]).filter(Boolean);
  const n=A.reduce((t,a)=>t+a.u.length,0),np=A.reduce((t,a)=>t+a.p.length,0);
  chk('M1 120通りのデータで、どの現場の単価・残業の単価も前の版と同じ（'+n+'現場）',!bad(a=>a.u).length&&n>300,bad(a=>a.u)[0]);
  chk('M2 締めごとの請求額・消費税・明細・人工が前の版と同じ（'+np+'締め）',!bad(a=>a.p).length&&np>300,bad(a=>a.p)[0]);
  chk('M3 出面のCSVの中身が前の版と同じ（名前の列が増えるだけ）',!bad(a=>a.csv).length,(bad(a=>a.csv)[0]||[]).map(x=>String(x).slice(0,300)));
  chk('M4 1年のまとめのCSVも同じ',!bad(a=>a.y).length);
  await c1.close();await c2.close();
  // 前の版で実際に操作して、履歴・バックアップごと新しい版で開く
  const st=Object.assign({},common,{clients:[{id:'c1',name:'A建設',unit:20000,close:31,pay:'m1end',otUnit:3000},{id:'c2',name:'B工務店',unit:18000,close:20,pay:'m1end',otUnit:0}],sites:[{id:'s1',name:'A邸',clientId:'c1',addr:'x',used:9},{id:'s2',name:'B邸',clientId:'c2',addr:'x',used:5},{id:'s3',name:'Cビル',clientId:'c1',unit:22000,addr:'x',used:1}],
    workers:[{id:'g1',name:'田中',daily:15000}],days:[{id:'d1',date:'2026-12-10',siteId:'s1',ninku:1,unit:20000,ot:2,otUnit:3000},{id:'d2',date:'2026-12-11',siteId:'s3',ninku:1,unit:22000,ot:0,otUnit:0},{id:'d3',date:'2026-12-12',siteId:'s1',ninku:1,unit:20000,ot:0,otUnit:0}],wdays:[{id:'x1',date:'2026-12-10',siteId:'s1',workerId:'g1',amount:1,daily:15000}],invoices:[],expenses:[],wpays:[]});
  const [c,p]=await open(OLD,st);await p.locator('#recList').scrollIntoViewIfNeeded();
  await ev(p,()=>{document.getElementById('recDate').value='2026-12-15';renderRec();});await p.click('#siteChips [data-s="s1"]');await p.click('#recBtn');await W(p);
  await ev(p,()=>document.querySelector('#recList [data-del="d3"]').click());await W(p);const o=await S(p);await c.close();
  const [c3,q]=await open(H,o);let s=await S(q);if(!s.staff){await ev(q,()=>save());s=await S(q);}
  chk('M5 出面・外注・元請・現場の件数と、出面の単価がそのまま',s.days.length===3&&s.wdays.length===1&&s.clients.length===2&&s.sites.length===3&&JSON.stringify(s.days.map(d=>[d.id,d.ninku,d.unit,d.ot,d.otUnit]))===JSON.stringify(o.days.map(d=>[d.id,d.ninku,d.unit,d.ot,d.otUnit])),s.days);
  chk('M6 出面は全部「自分」になり、元請・現場の単価は「自分」の単価とちがう所に移る',s.days.every(d=>d.who==='me')&&s.staff.length===1&&s.staff[0].unit===20000&&s.staff[0].otUnit===3000&&JSON.stringify(s.staff[0].rates)===JSON.stringify([{k:'c',id:'c2',unit:18000,ot:0},{k:'s',id:'s3',unit:22000,ot:null}]),s.staff);
  await q.click('#histGo');await W(q);const hb=await q.locator('#histList [data-hu]').first();await hb.click();await q.click('#mYes');await W(q,200);s=await S(q);
  chk('M7 前の版の「操作の履歴」から戻せる（消した出面が戻る）',s.days.length===4&&s.days.some(d=>d.id==='d3'&&d.unit===20000),[s.days.length,await T(q,'#toast')]);
  await q.click('#histClose');await ev(q,()=>{document.getElementById('recDate').value=today();renderRec();});
  chk('M8 従業員がいなければ、記録のボタンは前と同じ言葉',(await T(q,'#recBtn')).includes('記録する')&&!(await T(q,'#recBtn')).includes('自分')&&(await T(q,'#tdMe')).startsWith('自分'),await T(q,'#recBtn'));
  await q.click('#siteChips [data-s="s3"]');chk('M9 現場だけの単価（22,000円）がそのまま使われる',(await T(q,'#recBtn')).includes('22,000円')&&(await T(q,'#stChips')).includes('22,000円'),await T(q,'#recBtn'));
  await q.click('#siteChips [data-s="s2"]');chk('M10 元請だけの単価（18,000円）も使われる',(await T(q,'#recBtn')).includes('18,000円'));
  await c3.close();
  // 前の版のバックアップを、新しい版で戻す
  const f=SP+'/t42_v31bk.json';fs.writeFileSync(f,JSON.stringify(o));const [c4,r]=await open(H,base());await r.click('#setBtn');await ev(r,()=>document.querySelectorAll('#v-set details').forEach(d=>d.open=true));await r.setInputFiles('#impFile',f);await W(r,300);await r.locator('#m3Btns button').first().click();await W(r,300);s=await S(r);
  chk('M11 前の版のバックアップを戻せる（単価も移る）',s.days.length===3&&s.staff.length===1&&s.staff[0].unit===20000&&s.staff[0].rates.length===2,s.staff);await c4.close();};

// ===== N 名前を選んで記録 =====
const names=async()=>{const [c,p]=await open(U,base({staff:[{id:'me',name:'自分',unit:25000,otUnit:3000,rates:[]}]}));let s;
  chk('N1 最初は自分が選ばれていて、単価が見える',await p.locator('#stChips [data-st="me"]').getAttribute('aria-pressed')==='true'&&(await T(p,'#stChips')).includes('25,000円/人工'));
  await p.click('#stChips [data-newst]');await p.click('#nstSave');chk('N2 名前がないと足せない',(await T(p,'#toast')).includes('名前を入れて'));
  await p.fill('#nstName','高橋');await p.click('#nstSave');chk('N3 単価がないと足せない',(await T(p,'#toast')).includes('単価を数字で'));
  await p.fill('#nstUnit','18000');await p.click('#nstSave');await W(p);s=await S(p);
  chk('N4 記録の画面で従業員を足すと、選んだ状態になる',s.staff.length===2&&s.staff[1].name==='高橋'&&s.staff[1].unit===18000&&await p.locator('#stChips [aria-pressed="true"]').count()===2,s.staff);
  chk('N5 ボタンに名前と合計（25,000＋18,000＝43,000円）',(await T(p,'#recBtn')).includes('自分・高橋を記録')&&(await T(p,'#recBtn')).includes('各1人工')&&(await T(p,'#recBtn')).includes('43,000円'),await T(p,'#recBtn'));
  await p.click('#recBtn');await W(p);s=await S(p);const hi=s.staff[1].id;
  chk('N6 1回で2人分。人ごとの単価で入る',s.days.length===2&&JSON.stringify(s.days.map(d=>[d.who,d.ninku,d.unit]))===JSON.stringify([['me',1,25000],[hi,1,18000]]),s.days);
  chk('N7 一覧に名前・今月の人ごとの人工',(await T(p,'#recList')).includes('高橋')&&(await T(p,'#recList')).includes('自分')&&(await T(p,'#recWho'))==='この月の人工：自分 1・高橋 1',await T(p,'#recWho'));
  chk('N8 今日の記録にも名前',(await T(p,'#tdMe')).includes('自分・高橋 各1人工 A邸'),await T(p,'#tdMe'));
  await undo(p);chk('N9 取り消すと2人分とも消える',(await S(p)).days.length===0);
  await p.click('#stChips [data-st="me"]');chk('N10 従業員だけでも記録できる',(await T(p,'#recBtn')).includes('高橋を記録')&&(await T(p,'#recBtn')).includes('18,000円'),await T(p,'#recBtn'));
  await p.click('#recBtn');await W(p);await p.click('#stChips [data-st="'+hi+'"]');chk('N11 だれも選ばないと、押しても入らない',(await T(p,'#recBtn')).includes('だれの出面か'));await p.click('#recBtn',{force:true});chk('N11b 件数はそのまま',(await S(p)).days.length===1);
  await p.click('#stChips [data-st="me"]');await W(p,1700);await p.click('#recBtn');await W(p);chk('N12 同じ日・同じ現場でも、人がちがえば二重とは言わない',(await S(p)).days.length===2&&!(await vis(p,'#m3')));
  await W(p,1700);chk('N13a v33：正しく記録した直後は、赤い注意を出さない',!(await vis(p,'#dupNote')));
  await p.click('#nkChips [data-n="0.5"]');await W(p);chk('N13 同じ人でもう1回選び直したら、押す前に知らせる',(await T(p,'#dupNote')).includes('自分は、この日・この現場は、もう記録があります'),await T(p,'#dupNote'));await p.click('#recBtn');await W(p);chk('N14 聞いてから入れる',await vis(p,'#m3')&&(await T(p,'#m3Msg')).includes('自分'));
  await p.locator('#m3Btns button',{hasText:'上書きする'}).click();await W(p);s=await S(p);chk('N15 上書きは、その人の分だけ（高橋の記録は残る）',s.days.length===2&&s.days.find(d=>d.who==='me').ninku===0.5&&s.days.find(d=>d.who===hi).ninku===1,s.days);
  // 次の日は、前回いた人を選んである
  await c.close();
  const [c2,q]=await open(U,base({days:[D('a','2027-01-06','s1','me',1,25000),D('b','2027-01-07','s1','me',1,25000),D('b2','2027-01-07','s1','w1',1,18000),D('e','2027-01-05','s2','w1',1,17000)]}));
  chk('N16 その現場で前回いた人が、最初から選ばれている',await q.locator('#stChips [aria-pressed="true"]').count()===2);
  await q.click('#siteChips [data-s="s2"]');chk('N17 現場を変えると、そこで前回いた人（高橋だけ・B工務店では17,000円）',await q.locator('#stChips [aria-pressed="true"]').count()===1&&(await T(q,'#recBtn')).includes('高橋を記録')&&(await T(q,'#recBtn')).includes('17,000円'),await T(q,'#recBtn'));
  // 残業
  await q.click('#siteChips [data-s="s1"]');await q.evaluate(()=>document.getElementById('recMore').open=true);await q.click('#otChips [data-o="2"]');chk('N18 残業も人ごとの単価（43,000＋2×3,000＋2×2,000＝53,000円）',(await T(q,'#recBtn')).includes('53,000円'),await T(q,'#recBtn'));
  await q.click('#recBtn');await W(q);s=await S(q);chk('N19 残業の単価も人ごとに残る',JSON.stringify(s.days.slice(-2).map(d=>[d.who,d.ot,d.otUnit]))===JSON.stringify([['me',2,3000],['w1',2,2000]]),s.days.slice(-2));await c2.close();};

// ===== I 請求書・集計・CSV =====
const inv=async()=>{const days=[D('a','2026-12-08','s1','me',1,25000),D('b','2026-12-08','s1','w1',1,18000),D('c','2026-12-09','s1','me',1,25000,2,3000),D('d','2026-12-09','s1','w1',0.5,18000),D('e','2026-12-10','s3','w1',1,18000),D('f','2026-12-10','s3','w2',1,18000)];
  const st=base({days});st.staff.push({id:'w2',name:'鈴木',unit:18000,otUnit:0,rates:[]});
  const [c,p]=await open(H,st);const d=await ev(p,()=>perDoc(client('c1'),'2026-12'));
  const hand=25000+18000+25000+6000+9000+18000+18000;
  chk('I1 同じ日・同じ現場でも、単価がちがえば行が分かれる',d.items.filter(r=>r[1].startsWith('12/8')).map(r=>r[4]).join()==='25,000円,18,000円',d.items);
  chk('I2 同じ単価の2人は、1行にまとまって2人工',d.items.some(r=>r[1].startsWith('12/10')&&r[2]===2&&r[5]==='36,000円'),d.items);
  chk('I3 小計・消費税・合計が手計算と同じ（119,000／11,900／130,900円）',hand===119000&&d.sub===hand&&d.tax===11900&&d.total===130900,[d.sub,d.tax,d.total]);
  chk('I4 明細の足し算＝小計',d.items.reduce((t,r)=>t+num(r[5]),0)===d.sub);
  await p.click('nav [data-v="inv"]');await W(p,200);await ev(p,()=>{invMode='per';invSel={clientId:'c1',key:'2026-12'};show('inv');});await W(p,200);const v=await T(p,'#v-inv');
  chk('I5 請求書の画面に従業員の名前は出ない・金額は出る',v.includes('130,900円')&&!v.includes('高橋')&&!v.includes('鈴木'));
  const csv=await ev(p,()=>buildDayCsv(2026)),L=csv.replace('\uFEFF','').trim().split('\r\n').map(x=>x.split(','));
  chk('I6 CSVに名前の列。人ごとに分けて見られる',L[1][10]==='名前'&&L.slice(2,8).map(x=>x[10]).join()==='自分,高橋,自分,高橋,高橋,鈴木'&&+L[8][7]===hand,L.slice(1,9).map(x=>x[10]));
  await c.close();
  // 端数の出る単価：2人が0.5人工ずつ（25,001円の半分は12,500.5円）→ 1件ずつ切り捨て
  const [c2,q]=await open(H,base({staff:[{id:'me',name:'自分',unit:25001,otUnit:0,rates:[]},{id:'w1',name:'高橋',unit:25001,otUnit:0,rates:[]}],days:[D('a','2026-12-08','s1','me',0.5,25001),D('b','2026-12-08','s1','w1',0.5,25001)]}));
  const e=await ev(q,()=>perDoc(client('c1'),'2026-12'));chk('I7 端数の出る単価でも、明細の足し算と小計が1円もずれない（12,500×2＝25,000円）',e.sub===25000&&e.items.reduce((t,r)=>t+num(r[5]),0)===25000&&e.items.length===2,e.items);
  // 画面・CSV・請求書を同じ数字に（1年分・3人・2社）
  let sd=3;const rnd=n=>{sd=(sd*1103515245+12345)&0x7fffffff;return (sd>>>9)%n;};const dy=[],UU={me:{c1:25001,c2:25001},w1:{c1:18000,c2:17000},w2:{c1:15555,c2:15555}},OO={me:3001,w1:2000,w2:0},ST={s1:'c1',s2:'c2',s3:'c1'};let T0=0;const by={};
  for(let m=1;m<=12;m++)for(let k=1;k<=24;k++){const si=['s1','s2','s3'][rnd(3)];['me','w1','w2'].forEach(w=>{if(rnd(3)===0)return;const nk=[0.5,1,1.5][rnd(3)],ot=rnd(5)===0?1.5:0,u=UU[w][ST[si]];dy.push(D('x'+m+'_'+k+w,'2026-'+('0'+m).slice(-2)+'-'+('0'+k).slice(-2),si,w,nk,u,ot,ot?OO[w]:0));const a=Math.floor(nk*u)+Math.floor(ot*(ot?OO[w]:0));T0+=a;
    const cid=ST[si],mm=cid==='c2'&&k>20?m+1:m,ky=cid+'|'+(mm>12?'2027-01':'2026-'+('0'+mm).slice(-2));by[ky]=(by[ky]||0)+a;});}
  await ev(q,([d])=>{S.days=d;S.staff.push({id:'w2',name:'鈴木',unit:15555,otUnit:0,rates:[]});save();},[dy]);
  const R=await ev(q,()=>{const o={};allPeriods().forEach(x=>{const d=perDoc(client(x.clientId),x.key);o[x.clientId+'|'+x.key]=[d.sub,d.items.reduce((t,r)=>t+ +String(r[5]).replace(/[^\d]/g,''),0),d.total,d.nk.reduce((t,s)=>t+s.a,0)];});const l=buildDayCsv(2026).split('\r\n').find(x=>x.startsWith('合計,')).split(',');return {o,csv:+l[7],all:amountOf(S.days)};});
  const ks=Object.keys(by);chk('I8 1年・3人・2社（'+dy.length+'件）：締めごとの小計・明細の足し算・現場ごとの合計が手計算と同じ（'+ks.length+'締め）',ks.length===Object.keys(R.o).length&&ks.every(k=>R.o[k]&&R.o[k][0]===by[k]&&R.o[k][1]===by[k]&&R.o[k][3]===by[k]&&R.o[k][2]===by[k]+Math.floor(by[k]*0.1+1e-9)),ks.filter(k=>!R.o[k]||R.o[k][0]!==by[k]||R.o[k][1]!==by[k]).map(k=>[k,by[k],R.o[k]]).slice(0,4));
  chk('I9 画面の合計・CSVの合計・手計算が同じ（'+T0.toLocaleString()+'円）',R.csv===T0&&R.all===T0,[R.csv,R.all,T0]);await c2.close();};

// ===== R 単価を変える =====
const rate=async()=>{let [c,p]=await open(H,base());let s;const two=async()=>{for(const i of ['me','w1'])if(await p.locator('#stChips [data-st="'+i+'"]').getAttribute('aria-pressed')!=='true')await p.click('#stChips [data-st="'+i+'"]');};await two();
  await p.click('#rtOpen');chk('R1 選んだ人の単価が、今の数字で出る',await p.inputValue('#rt_me')==='25000'&&await p.inputValue('#rt_w1')==='18000');
  await p.fill('#rt_w1','0');await p.click('#rtOnce');chk('R2 0円にはできない',await vis(p,'#rtSheet')&&(await T(p,'#toast')).includes('0より大きい'));
  await p.fill('#rt_w1','20000');await p.click('#rtOnce');await W(p);chk('R3 今回だけ：その回の金額だけ変わる（45,000円）',(await T(p,'#recBtn')).includes('45,000円')&&(await T(p,'#stChips')).includes('今回だけ'));
  await p.click('#recBtn');await W(p,1700);s=await S(p);chk('R4 記録は20,000円、いつもの単価は18,000円のまま',s.days[1].unit===20000&&s.staff[1].unit===18000&&s.staff[1].rates.length===1&&(await T(p,'#stChips')).includes('18,000円'),[s.days,s.staff]);
  await p.click('#rtOpen');await p.fill('#rt_w1','19000');await p.click('#rtCl');await W(p);s=await S(p);chk('R5 この元請ではいつも：A建設の別の現場でも19,000円',s.staff[1].rates.some(r=>r.k==='c'&&r.id==='c1'&&r.unit===19000)&&s.staff[0].rates.length===0,s.staff);
  await p.click('#siteChips [data-s="s3"]');await two();chk('R6 別の現場（同じ元請）で使われる',(await T(p,'#stChips [data-st="w1"]')).includes('19,000円'));
  await p.click('#rtOpen');await p.fill('#rt_w1','21000');await p.click('#rtSt');await W(p);s=await S(p);chk('R7 この現場ではいつも：現場だけに付く',s.staff[1].rates.some(r=>r.k==='s'&&r.id==='s3'&&r.unit===21000));
  await p.click('#siteChips [data-s="s1"]');await two();chk('R8 ほかの現場は19,000円のまま',(await T(p,'#stChips [data-st="w1"]')).includes('19,000円'));
  await p.click('#rtOpen');await p.fill('#rt_w1','18000');await p.click('#rtCl');await W(p);s=await S(p);chk('R9 いつもの単価にもどすと、ちがう単価の登録は消える',!s.staff[1].rates.some(r=>r.k==='c'&&r.id==='c1'),s.staff[1].rates);
  await undo(p);s=await S(p);chk('R10 取り消せる',s.staff[1].rates.some(r=>r.k==='c'&&r.id==='c1'&&r.unit===19000));await c.close();
  // 設定で直す：請求済みは変えない・今回だけの分はさわらない
  const days=[D('a','2026-11-10','s1','w1',1,18000),D('b','2026-12-10','s1','w1',1,18000),D('c','2026-12-11','s1','w1',1,20000),D('d','2026-12-12','s2','w1',1,17000),D('e','2026-12-12','s1','me',1,25000)];
  [c,p]=await open(H,base({days,invoices:[{id:'i1',clientId:'c1',key:'2026-11',issued:'2026-12-01',due:'2026-12-31',sub:18000,total:19800,paid:'2026-12-28'}]}));await p.click('#setBtn');
  chk('R11 設定に「従業員と単価」。元請・現場の欄には単価がない',(await T(p,'#staffList')).includes('18,000円/人工')&&(await T(p,'#staffList')).includes('B工務店：17,000円')&&!(await T(p,'#clientList')).includes('/人工')&&!(await T(p,'#siteList')).includes('円')&&!(await p.locator('#cUnit,#sUnit').count()),await T(p,'#staffList'));
  await p.click('#staffList [data-est="w1"]');await p.fill('#stUnit','19000');await p.click('#stAdd');await W(p);const m=await T(p,'#m3Msg');
  chk('R12 変える前に、影響を見せる（請求済み1件・まだ1件）',m.includes('18,000円 → 19,000円')&&m.includes('請求済みの出面 1件')&&m.includes('まだ請求していない出面 1件'),m);
  await p.locator('#m3Btns button').nth(1).click();await W(p);s=await S(p);const u=Object.fromEntries(s.days.map(d=>[d.id,d.unit]));
  chk('R13 まだの分だけ直る（請求済み18,000・今回だけ20,000・B工務店17,000・自分25,000は変わらない）',u.a===18000&&u.b===19000&&u.c===20000&&u.d===17000&&u.e===25000&&s.staff[1].unit===19000&&s.staff[1].rates.length===1,u);
  // ちがう単価を設定で足す・消す
  await p.click('#staffList [data-est="w1"]');await p.selectOption('#stRtTo','s|s3');await p.fill('#stRtU','23000');await p.click('#stRtAdd');await p.click('#stAdd');await W(p);s=await S(p);chk('R14 設定からも、現場だけの単価を足せる',s.staff[1].rates.some(r=>r.k==='s'&&r.id==='s3'&&r.unit===23000),s.staff[1].rates);
  await p.click('#staffList [data-est="w1"]');await p.locator('#stRates [data-drt]').first().click();await p.click('#stAdd');await W(p);if(await vis(p,'#m3'))await p.locator('#m3Btns button').first().click();await W(p);s=await S(p);chk('R15 消すと、いつもの単価に戻る（もう記録した17,000円は変わらない）',!s.staff[1].rates.some(r=>r.id==='c2')&&s.days.find(d=>d.id==='d').unit===17000,s.staff[1]);
  await p.click('#staffList [data-est="w1"]');await p.selectOption('#stRtTo','c|c2');await p.fill('#stRtU','16500');await p.click('#stAdd');await W(p);if(await vis(p,'#m3'))await p.locator('#m3Btns button').first().click();await W(p);s=await S(p);chk('R16 「足す」を押し忘れても、更新でいっしょに入る',s.staff[1].rates.some(r=>r.id==='c2'&&r.unit===16500));
  await p.click('#staffList [data-est="me"]');chk('R17 自分の名前の欄は変えられない・単価は変えられる',await p.locator('#stName').isDisabled()&&await p.inputValue('#stUnit')==='25000');await p.click('#stCancel');
  // やめた人
  await p.click('#staffList [data-dst="w1"]');await W(p);s=await S(p);chk('R18 記録がある人を消すと、選ぶ欄から外すだけ',s.staff.length===2&&s.staff[1].gone===1&&s.days.length===5&&(await T(p,'#staffList')).includes('やめた人'));
  await p.click('nav [data-v="rec"]');chk('R19 記録の画面には出ない・名前は一覧に残る',await p.locator('#stChips [data-st]').count()===1);
  await ev(p,()=>{document.getElementById('recDate').value='2026-12-15';renderRec();});chk('R19b 前の記録の名前',(await T(p,'#recList')).includes('高橋'));
  await p.click('#setBtn');await p.click('#staffList [data-bst="w1"]');await W(p);chk('R20 「戻す」でまた選べる',!(await S(p)).staff[1].gone);
  await p.fill('#stName','高橋');await p.fill('#stUnit','1000');await p.click('#stAdd');chk('R21 同じ名前は2人入らない',(await S(p)).staff.length===2&&(await T(p,'#toast')).includes('もう登録'));
  await p.fill('#stName','伊藤');await p.fill('#stUnit','17500');await p.click('#stAdd');await W(p);chk('R22 設定から従業員を足せる',(await S(p)).staff[2].name==='伊藤');
  await ev(p,()=>document.querySelectorAll('#staffList [data-dst]')[1].click());await W(p);chk('R23 記録がない人は消える・取り消せる',(await S(p)).staff.length===2);await undo(p);chk('R23b',(await S(p)).staff.length===3);await c.close();
  // 元請は名前だけで足せる
  [c,p]=await open(H,base());await p.click('#setBtn');await p.fill('#cName','C組');await p.click('#cAdd');await W(p);s=await S(p);chk('R24 元請は名前だけで足せる（締め日はあとで聞く）',s.clients[2].name==='C組'&&s.clients[2].closeAsk===1&&!('unit' in s.clients[2]),s.clients[2]);
  await p.click('nav [data-v="rec"]');await p.click('#nsOpen');await p.fill('#nsName','D邸');await p.selectOption('#nsClient','__new');await p.fill('#ncName','D組');await p.click('#nsSave');await W(p);chk('R25 新しい元請・現場でも、人の単価がそのまま使われる',(await T(p,'#recBtn')).includes('D邸')&&(await T(p,'#recBtn')).includes('25,000円'),await T(p,'#recBtn'));await c.close();
  // 単価がまだの人
  [c,p]=await open(H,base({staff:[{id:'me',name:'自分',unit:0,otUnit:0,rates:[]}],days:[D('z','2027-01-07','s1','me',1,0)]}));await p.locator('#nkChips').scrollIntoViewIfNeeded();await W(p,200);await p.click('#recBtn');await W(p);chk('R26 単価がまだなら、記録の前に聞く',await vis(p,'#unSheet')&&(await T(p,'#unN')).includes('あなたの単価')&&(await T(p,'#unN')).includes('1件'),await T(p,'#unN'));
  await p.fill('#unIn','24000');await p.click('#unGo');await W(p);s=await S(p);chk('R27 入れると、そのまま記録・0円だった分も直る',s.staff[0].unit===24000&&s.days.length===2&&s.days.every(d=>d.unit===24000),s.days);await c.close();};

// ===== Q 今日の出面・1タップ・まとめて入力・カレンダー =====
const quick=async()=>{const yd=[D('a','2027-01-07','s1','me',1,25000),D('b','2027-01-07','s1','w1',0.5,18000)];let [c,p]=await open(H,base({days:yd}));let s;
  chk('Q1 1タップの言葉に、人ごとの人工',(await T(p,'#qk1S')).replace(/\s/g,'').includes('自分1人工・高橋0.5人工'),await T(p,'#qk1S'));
  await p.click('#qk1');await W(p);s=await S(p);chk('Q2 1タップで2人分。単価も人ごと',JSON.stringify(s.days.slice(2).map(d=>[d.date,d.who,d.ninku,d.unit]))===JSON.stringify([['2027-01-08','me',1,25000],['2027-01-08','w1',0.5,18000]]),s.days);await undo(p);
  await p.click('#qkBtn');await W(p);chk('Q3 今日の出面で、だれを選べる（前回の人工のまま）',await p.locator('#qkPs [aria-pressed="true"]').count()===2&&(await T(p,'#qkGoS')).includes('自分 1人工・高橋 0.5人工'),await T(p,'#qkGoS'));
  await p.click('#qkMe [data-qn="1"]');chk('Q4 人工を押すと、選んだ人みんなに入る',(await T(p,'#qkGoS')).includes('自分・高橋 各1人工'),await T(p,'#qkGoS'));
  await p.click('#qkPs [data-qp="me"]');await p.click('#qkGo');await W(p);s=await S(p);chk('Q5 自分を外して、高橋だけ記録',s.days.length===3&&s.days[2].who==='w1'&&s.days[2].ninku===1&&s.days[2].unit===18000,s.days);
  await p.click('#qkBtn');await W(p);if(await p.locator('#qkPs [data-qp="w1"]').getAttribute('aria-pressed')!=='true')await p.click('#qkPs [data-qp="w1"]');chk('Q6 もう記録がある人だけ知らせる',(await T(p,'#qkHad')).includes('高橋さん')&&!(await T(p,'#qkHad')).includes('自分'),await T(p,'#qkHad'));await p.click('#qkNo');
  await p.click('#modeWeek');await W(p);chk('Q7 まとめて入力：だれの出面かを選べる',await vis(p,'#wkWho'));await p.selectOption('#wkWho','w1');await p.click('#wkRows [data-wd="2027-01-06"][data-wn="1"]');await W(p);s=await S(p);chk('Q8 その人の分だけ入る・合計もその人の分',s.days.some(d=>d.date==='2027-01-06'&&d.who==='w1'&&d.unit===18000)&&(await T(p,'#wkSum')).includes('高橋')&&(await T(p,'#wkSum')).includes('2.5人工')&&(await T(p,'#wkSum')).includes('45,000円'),await T(p,'#wkSum'));
  await p.selectOption('#wkWho','me');await p.click('#wkRows [data-wd="2027-01-07"][data-wn="0"]');await W(p);s=await S(p);chk('Q9 自分を「休」にしても、高橋の記録は残る',!s.days.some(d=>d.date==='2027-01-07'&&d.who==='me')&&s.days.some(d=>d.date==='2027-01-07'&&d.who==='w1'),s.days);await undo(p);chk('Q10 取り消し',(await S(p)).days.some(d=>d.date==='2027-01-07'&&d.who==='me'));
  await p.click('#modeCal');await W(p);await p.click('#calGrid [data-day="2027-01-07"]');await W(p);chk('Q11 カレンダーの日の中身に名前・合計（34,000円）',(await T(p,'#calDay')).includes('高橋｜0.5人工')&&(await T(p,'#calDay')).includes('34,000円'),await T(p,'#calDay'));
  await ev(p,()=>{document.getElementById('recMore').open=true;const r=document.getElementById('recDate');r.value='2027-01-09';renderRec();});await ev(p,()=>document.getElementById('copyBtn').click());await W(p);s=await S(p);chk('Q12 前日と同じ：人も写す',s.days.filter(d=>d.date==='2027-01-09').map(d=>d.who).join()==='w1',s.days.filter(d=>d.date==='2027-01-09'));await c.close();
  // 2つの現場の日
  [c,p]=await open(H,base({days:[D('a','2027-01-07','s1','me',1,25000),D('b','2027-01-07','s3','w1',1,18000)]}));await p.click('#qkBtn');await W(p);chk('Q13 2つの現場の日は、現場ごとに人が分かれる',(await T(p,'#qkRows')).includes('自分 1人工')&&(await T(p,'#qkRows')).includes('高橋 1人工')&&(await T(p,'#qkTot')).includes('自分・高橋 各1人工'),[await T(p,'#qkRows'),await T(p,'#qkTot')]);
  await p.click('#qkGo');await W(p);s=await S(p);chk('Q14 まとめて記録',s.days.length===4&&s.days[2].siteId==='s1'&&s.days[2].who==='me'&&s.days[3].siteId==='s3'&&s.days[3].who==='w1',s.days);await c.close();
  // 請求済みの締めには入らない
  [c,p]=await open(H,base({days:[D('a','2026-12-28','s1','me',1,25000),D('b','2026-12-28','s1','w1',1,18000)],invoices:[{id:'i1',clientId:'c1',key:'2026-12',issued:'2026-12-29',due:'2027-01-31',sub:43000,total:47300,paid:null}]}),{at:'2026-12-30T19:00:00'});await p.click('#qk1');await W(p);chk('Q15 請求済みの締めには、だまって入れない（v33：どこに入れるか聞く）',(await S(p)).days.length===2&&(await vis(p,'#m3'))&&(await T(p,'#m3')).includes('次の締めに入れる'),await T(p,'#m3'));await c.close();};

// ===== V 見た目・はじめの設定・バックアップ =====
const view=async()=>{let [c,p]=await open(U,null);let s;await p.fill('#wzName','見本工業');await p.click('#wzNext');await W(p);await p.click('#onbWiz');await W(p);
  await p.fill('#wzCName','A建設');await p.click('[data-wc="31"]');await p.fill('#wzSite','A邸');await p.click('#wzNext');chk('V1 単価がないと進まない',await vis(p,'#wizSheet')&&(await T(p,'#toast')).includes('単価'));await p.fill('#wzCUnit','25000');await p.click('#wzNext');await W(p);s=await S(p);
  chk('V2 はじめの設定の単価は、自分の単価に入る（元請には付けない）',s.staff[0].unit===25000&&!('unit' in s.clients[0]),[s.staff,s.clients]);await p.click('#qkGo');await W(p);s=await S(p);chk('V3 そのまま今日の出面を記録（25,000円）',s.days.length===1&&s.days[0].unit===25000&&s.days[0].who==='me',s.days);await c.close();
  const long=base({days:[D('a','2027-01-07','s1','me',1,25000),D('b','2027-01-07','s1','w1',1,18000)]});long.staff[1].name='長い名前の従業員 山田川 太郎左衛門';long.staff[1].rates.push({k:'s',id:'s1',unit:19500,ot:2500});for(let i=0;i<5;i++)long.staff.push({id:'y'+i,name:'従業員'+i,unit:15000+i*500,otUnit:0,rates:[]});
  for(const w of [390,320]){const cx=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1,viewport:{width:w,height:664}});await cx.addInitScript(([k,x])=>localStorage.setItem(k,x),[KEY,JSON.stringify(long)]);const q=await cx.newPage();q.on('pageerror',e=>errs.push(e.message));await q.clock.setFixedTime(new Date(AT));await q.goto(U);await W(q,300);
    const bad=[],see=async(n,sel)=>{const r=await q.evaluate(s=>{const o={w:document.documentElement.scrollWidth-innerWidth,sm:[],out:[]};document.querySelectorAll(s).forEach(e=>{if(!e.getClientRects().length)return;const r=e.getBoundingClientRect();if(r.height<47.5)o.sm.push((e.id||e.textContent).slice(0,20)+' '+Math.round(r.height));if(r.right>innerWidth+1||r.left<-1)o.out.push((e.id||e.textContent).slice(0,20));});return o;},sel);if(r.w>0||r.sm.length||r.out.length)bad.push([n,r]);};
    await see('記録','#stChips button,#rtOpen,#nkChips button');await q.click('#stChips [data-newst]');await see('従業員を足す','#nstBox button,#nstBox input');await q.click('#nstCancel');await q.click('#rtOpen');await see('単価を変える','#rtSheet button,#rtSheet input');await q.click('#rtNo');
    await q.click('#qkBtn');await see('今日の出面','#qkPs button,#qkMe button');await q.click('#qkNo');await q.click('#modeWeek');await see('まとめて入力','#wkWho');await q.click('#setBtn');await q.click('#staffList [data-est="w1"]');await see('設定','#staffList .btn,#staffList .x,#stAdd,#stCancel,#stRtAdd,#stRtTo,#stUnit');
    chk('V4 幅'+w+'px：はみ出さない・押せるものは48px以上（7人・長い名前）',!bad.length,bad);await cx.close();}
  [c,p]=await open(H,base({days:[D('a','2027-01-07','s1','w1',1,18000)]}));const s0=await S(p);await p.click('#setBtn');await p.evaluate(()=>document.querySelectorAll('#v-set details').forEach(d=>d.open=true));const txt=await ev(p,()=>JSON.stringify(S));
  const f=SP+'/t42_bk.json';fs.writeFileSync(f,txt);await ev(p,()=>{S=blank();save();renderSet();});await p.setInputFiles('#impFile',f);await W(p,300);if(await vis(p,'#m3Btns'))await p.locator('#m3Btns button').first().click();await W(p,300);s=await S(p);chk('V5 バックアップから、従業員・単価・だれの出面かが戻る',JSON.stringify(s.staff)===JSON.stringify(s0.staff||base().staff)&&s.days[0].who==='w1',s.staff);
  const bad=await ev(p,()=>{const o=[{},{staff:null},{staff:[{id:'me',unit:'x',rates:'z'}]},{staff:[{id:'q'}],days:[{id:'1',date:'2026-12-01',siteId:'zz',ninku:1,unit:1}]},{staff:[null,{id:'me',unit:5,rates:[{k:'c',id:'none',unit:3}]}]}];return o.map(x=>{try{const f=fix(x);return f.staff[0].id==='me'&&f.staff.every(w=>Array.isArray(w.rates)&&typeof w.unit==='number')&&f.days.every(d=>d.who);}catch(e){return String(e);}});});chk('V6 こわれたデータでも開ける',bad.every(x=>x===true),bad);
  await c.close();
  [c,p]=await open(H,null);await p.click('#onbDemo');await W(p,400);chk('V7 お試しデータに従業員の見本が1人（架空）',(await T(p,'#stChips')).includes('高橋 翔太'));s=await S(p);chk('V8 お試しの請求書は、明細の足し算と合計が合う',await ev(p,()=>allPeriods().every(x=>{const d=perDoc(client(x.clientId),x.key);return d.items.reduce((t,r)=>t+ +String(r[5]).replace(/[^\d]/g,''),0)===d.sub;})));
  await p.evaluate(()=>document.querySelectorAll('details').forEach(d=>d.open=true));await c.close();};
await Promise.all([mig(),names(),inv(),rate(),quick(),view()].map((x,i)=>x.catch(e=>{ng++;console.log('NG  途中で止まった',i,String(e.stack||e).slice(0,500));})));
chk('E0 画面のエラーなし',!errs.length,errs.slice(0,5));console.log('OK',ok,'NG',ng);await b.close();})();
