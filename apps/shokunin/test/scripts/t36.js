// 本物のスマホでの確認 8つの「パソコンでの代わり」：本物のスマホでしか分からないこと（LINE の画面・Excel・カレンダーのアプリ・カメラ・マイク・日差し）の手前まで、
// アプリが作るファイルや保存の中身を確かめる。電波なしは t29off.js。使い方：node t36.js [作業フォルダ]
const {chromium,devices}=require('playwright');const fs=require('fs'),path=require('path'),os=require('os'),cp=require('child_process'),zlib=require('zlib');
const SP=process.argv[2]||os.tmpdir(),ROOT='/home/user/-/apps/shokunin/pwa',O='https://dezura-sample.netlify.app';
(async()=>{
const b=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']});const errs=[];let ok=0,ng=0;const R={};
function chk(k,n,c,x){if(c){ok++;console.log('OK ',n);}else{ng++;console.log('NG ',n,x===undefined?'':JSON.stringify(x).slice(0,400));}(R[k]=R[k]||[]).push(!!c);}
async function open(){const c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1,acceptDownloads:true,permissions:['microphone'],serviceWorkers:'block'});
  await c.addInitScript(()=>{window.__shared=[];navigator.canShare=function(d){return !!(d&&d.files);};navigator.share=function(d){window.__shared.push(d);return Promise.resolve();};
    Object.defineProperty(navigator,'clipboard',{value:{writeText:t=>{window.__clip=t;return Promise.resolve();}},configurable:true});});
  await c.route(O+'/**',async rt=>{let u=new URL(rt.request().url()).pathname;if(u==='/')u='/index.html';const f=path.join(ROOT,u);if(!fs.existsSync(f))return rt.fulfill({status:404,body:''});
    const ext=path.extname(f);rt.fulfill({status:200,body:fs.readFileSync(f),headers:{'content-type':{'.html':'text/html; charset=utf-8','.js':'text/javascript','.png':'image/png','.webmanifest':'application/manifest+json'}[ext]||'application/octet-stream'}});});
  const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(O+'/');await p.waitForTimeout(400);return [c,p];}
/* 共有の画面に渡したファイル（1つ目）を取り出す */
const lastShared=p=>p.evaluate(async()=>{const d=window.__shared[window.__shared.length-1];if(!d||!d.files)return null;const f=d.files[0],buf=new Uint8Array(await f.arrayBuffer());
  let s='';for(let i=0;i<buf.length;i+=8192)s+=String.fromCharCode.apply(null,buf.subarray(i,i+8192));return {name:f.name,type:f.type,size:f.size,b64:btoa(s)};});
const save=(x,fn)=>{const f=path.join(SP,fn);fs.writeFileSync(f,Buffer.from(x.b64,'base64'));return f;};
let [c,p]=await open();
await p.click('#onbDemo');await p.waitForTimeout(600);if(await p.locator('#trX').isVisible())await p.click('#trX');

// ---- pdf：請求書のPDFを LINE で送る（共有の画面に渡すファイル）
await p.click('nav [data-v="inv"]');await p.waitForTimeout(300);
const n0=await p.evaluate(()=>window.__shared.length);await p.locator('#pdfBtn:visible').first().click();await p.waitForTimeout(1500);
/* 送る前の確認が出たら、足りないものは「あとで入れる」→「このまま」 */
for(let i=0;i<10;i++){if(!(await p.locator('#chkSheet').isVisible()))break;const bt=p.locator('#chkSheet button',{hasText:'このまま'});if(await bt.count()){await bt.first().click();break;}
  const sk=p.locator('#chkSheet button',{hasText:'あとで入れる'});if(await sk.count())await sk.first().click();await p.waitForTimeout(300);}
await p.waitForTimeout(1500);
let x=await lastShared(p);let pdfF=null,pages=0;
if(x&&(await p.evaluate(()=>window.__shared.length))>n0){pdfF=save(x,'t36_invoice.pdf');try{pages=+(cp.execFileSync('pdfinfo',[pdfF]).toString().match(/Pages:\s+(\d+)/)||[])[1];}catch(e){}}
chk('pdf','pdf-1 「PDFにして送る」で、共有の画面（LINE など）に PDF のファイルを1つ渡す',x&&x.type==='application/pdf'&&/\.pdf$/.test(x.name),x&&[x.name,x.type]);
chk('pdf','pdf-2 中身は PDF（A4・1ページ以上・ファイルの大きさは LINE で送れる 10MB 未満）',pdfF&&fs.readFileSync(pdfF).slice(0,5).toString()==='%PDF-'&&pages>=1&&x.size<10*1024*1024,[pages,x&&x.size]);
if(pdfF){let sz='';try{sz=(cp.execFileSync('pdfinfo',[pdfF]).toString().match(/Page size:\s+([\d.]+ x [\d.]+)/)||[])[1];}catch(e){}chk('pdf','pdf-3 用紙は A4（595 x 842 pt）',/^595\.\d* x 841\.\d*|^595\.\d* x 842/.test(sz),sz);}

// ---- zip：税理士さんに渡すデータ
await p.click('nav [data-v="exp"]');await p.waitForTimeout(300);await p.evaluate(()=>document.querySelectorAll('#v-exp details').forEach(d=>d.open=true));
const zn0=await p.evaluate(()=>window.__shared.length);const dz=p.waitForEvent('download',{timeout:15000}).catch(()=>null);await p.click('#zipBtn');let zf=null;
for(let i=0;i<30&&!zf;i++){await p.waitForTimeout(500);if((await p.evaluate(()=>window.__shared.length))>zn0){x=await lastShared(p);zf=save(x,'t36_zei.zip');}}
if(!zf){const d=await dz;if(d){zf=path.join(SP,'t36_zei.zip');await d.saveAs(zf);}}
let zipOk=false,bom=0,csvN=0,utf8flag=true,names=[],crlf=true;
if(zf){const buf=fs.readFileSync(zf);let i=0;while(i+30<buf.length&&buf.readUInt32LE(i)===0x04034b50){const flag=buf.readUInt16LE(i+6),meth=buf.readUInt16LE(i+8),cs=buf.readUInt32LE(i+18),nl=buf.readUInt16LE(i+26),el=buf.readUInt16LE(i+28);
    const nm=buf.slice(i+30,i+30+nl).toString('utf8');names.push(nm);if(/[^\x00-\x7f]/.test(nm)&&!(flag&0x800))utf8flag=false;
    const data=buf.slice(i+30+nl+el,i+30+nl+el+cs);if(/\.csv$/.test(nm)){csvN++;const raw=meth===8?zlib.inflateRawSync(data):data;if(raw[0]===0xEF&&raw[1]===0xBB&&raw[2]===0xBF)bom++;
      const t=raw.toString('utf8');if(/[^\r]\n/.test(t))crlf=false;}
    i+=30+nl+el+cs;}
  zipOk=buf.readUInt32LE(0)===0x04034b50&&names.length>0;}
chk('zip','zip-1 zip のファイルができる（共有の画面か、保存）',zipOk,names);
chk('zip','zip-2 CSV はどれも頭に BOM（Excel で開いても文字化けしにくい）',csvN>=5&&bom===csvN,[csvN,bom]);
chk('zip','zip-3 日本語のファイル名に「UTF-8」の印（Windows で名前が化けにくい）',utf8flag,names);
chk('zip','zip-4 CSV の行の終わりは CRLF（Windows の Excel 向け）',crlf);

// ---- ics：カレンダーに入れるファイル
await p.click('nav [data-v="sum"]');await p.waitForTimeout(300);await p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true));
const in0=await p.evaluate(()=>window.__shared.length);const di=p.waitForEvent('download',{timeout:8000}).catch(()=>null);await p.click('#icsBtn');await p.waitForTimeout(1200);
let ics=null;if((await p.evaluate(()=>window.__shared.length))>in0){x=await lastShared(p);ics=Buffer.from(x.b64,'base64').toString('utf8');}else{const d=await di;if(d){const f=path.join(SP,'t36.ics');await d.saveAs(f);ics=fs.readFileSync(f,'utf8');}}
const ev=ics?(ics.match(/BEGIN:VEVENT/g)||[]).length:0,al=ics?(ics.match(/BEGIN:VALARM/g)||[]).length:0;
chk('ics','ics-1 カレンダーのファイル（VCALENDAR・予定 1つ以上）',ics&&ics.startsWith('BEGIN:VCALENDAR')&&/END:VCALENDAR\s*$/.test(ics)&&ev>0,[ev]);
chk('ics','ics-2 予定ごとに知らせ（前の日と当日）が付く',ev>0&&al>=ev*2,[ev,al]);
chk('ics','ics-3 行の終わりは CRLF・1行75バイトまで（iPhone・Android のカレンダーの決まり）',ics&&!/[^\r]\n/.test(ics)&&ics.split('\r\n').every(l=>Buffer.byteLength(l,'utf8')<=75));
const dm=await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('dezura-proto-v1'));return {cl:s.clients.map(c=>c.name),amt:s.invoices.map(i=>String(i.total))};});
chk('ics','ics-4 元請名・金額はカレンダーに入れない',ics&&!dm.cl.some(n=>ics.includes(n))&&!dm.amt.some(a=>a.length>=5&&ics.includes(a)));

// ---- photo：レシートの写真（閉じて開き直しても残る）
const jpg=path.join(SP,'t36_rcpt.jpg');if(!fs.existsSync(jpg)){const pg=await c.newPage();await pg.setContent('<canvas id=c width=320 height=480></canvas>');
  const d=await pg.evaluate(()=>{const c=document.getElementById('c'),g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,320,480);g.fillStyle='#000';g.font='24px sans-serif';g.fillText('見本レシート 1,100円',20,60);return c.toDataURL('image/jpeg',0.9);});
  fs.writeFileSync(jpg,Buffer.from(d.split(',')[1],'base64'));await pg.close();}
await p.click('nav [data-v="exp"]');await p.waitForTimeout(300);await p.evaluate(()=>scrollTo(0,0));
await p.setInputFiles('#phFile',jpg).catch(()=>{});
const fcp=p.waitForEvent('filechooser',{timeout:4000}).catch(()=>null);await p.click('#ePhBtn');const fc=await fcp;if(fc)await fc.setFiles(jpg);await p.waitForTimeout(800);
await p.fill('#eAmt','1100');await p.locator('#eCats [data-cat]').first().click();await p.click('#eAdd');await p.waitForTimeout(800);
const ph1=await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('dezura-proto-v1'));const e=s.expenses.filter(x=>x.photo);return e.length?e[e.length-1].photo:null;});
await p.waitForTimeout(1500);await p.reload();await p.waitForTimeout(800);
const ph2=await p.evaluate(id=>new Promise(res=>{const rq=indexedDB.open('dezura-photos');rq.onsuccess=()=>{const db=rq.result;const st=db.objectStoreNames[0];if(!st)return res(null);
  const g=db.transaction(st).objectStore(st).get(id);g.onsuccess=()=>{const v=g.result;res(v?(v.size||v.length||(v.blob&&v.blob.size)||1):null);};g.onerror=()=>res(null);};rq.onerror=()=>res(null);}),ph1);
chk('photo','photo-1 写真を付けて経費を記録すると、写真がこのスマホの中（IndexedDB）に入る',!!ph1&&!!ph2,[ph1,ph2]);
await p.click('nav [data-v="exp"]');await p.waitForTimeout(300);await p.evaluate(()=>document.querySelectorAll('#v-exp details').forEach(d=>d.open=true));
await p.click('#rcptBtn').catch(()=>{});await p.waitForTimeout(700);
const rc=await p.evaluate(()=>[...document.querySelectorAll('#rcptList img')].filter(i=>i.naturalWidth>0).length);
chk('photo','photo-2 開き直しても、レシートの写真の一覧に写真が出る',rc>0,rc);
await p.keyboard.press('Escape');await p.evaluate(()=>document.querySelectorAll('.modal').forEach(m=>{if(!m.hidden&&m.id!=='memoSheet')m.hidden=true;}));

// ---- voice：声のメモ（パソコンの「にせのマイク」で録音・再生）
await p.click('#setBtn');await p.waitForTimeout(200);await p.evaluate(()=>document.querySelectorAll('#v-set details').forEach(d=>d.open=true));
await p.locator('#siteList [data-ms]').first().click();await p.waitForTimeout(300);
const v0=await p.evaluate(()=>JSON.parse(localStorage.getItem('dezura-proto-v1')).sites.reduce((t,s)=>t+((s.voices||[]).length),0));
let vok=false;if(await p.locator('[data-vr]').count()){await p.click('[data-vr]');await p.waitForTimeout(2600);if(await p.locator('[data-vs]').count())await p.click('[data-vs]');await p.waitForTimeout(1500);
  const v1=await p.evaluate(()=>JSON.parse(localStorage.getItem('dezura-proto-v1')).sites.reduce((t,s)=>t+((s.voices||[]).length),0));vok=v1===v0+1;}
chk('voice','voice-1 「声で残す」→「止めて残す」で、声のメモが1件ふえる（パソコンのにせのマイク）',vok);
chk('voice','voice-2 「▶ 聞く」のボタンが出る（52px以上）',vok&&(await p.locator('[data-vp]').count())>0&&((await p.locator('[data-vp]').last().boundingBox())||{height:0}).height>=51.5);
await p.click('#memoClose');

// ---- sun：晴れた外での見やすさ（文字と背景の明るさの差。4.5 以上が目安）
const con=await p.evaluate(()=>{function rgb(s){const m=s.match(/[\d.]+/g);return m?m.slice(0,4).map(Number):[0,0,0,1];}
  function lum(c){const a=c.slice(0,3).map(v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);});return 0.2126*a[0]+0.7152*a[1]+0.0722*a[2];}
  function bg(e){while(e){const c=rgb(getComputedStyle(e).backgroundColor);if(c[3]===undefined||c[3]>0.5)return c;e=e.parentElement;}return [255,255,255];}
  const out=[];const sel={'オレンジのボタン':'#v-set .btn:not(.ghost)','白いボタン':'#v-set .btn.ghost','小さい説明の文字':'#v-set .note','見出し':'#v-set h2','下のナビ':'nav button','お知らせ（すぎた）':'.cd.late .k','お試しの帯':'#demoTxt'};
  for(const k in sel){const e=[...document.querySelectorAll(sel[k])].find(x=>x.getClientRects().length);if(!e)continue;const f=rgb(getComputedStyle(e).color),g=bg(e);const L1=lum(f),L2=lum(g);
    out.push([k,Math.round(((Math.max(L1,L2)+0.05)/(Math.min(L1,L2)+0.05))*10)/10]);}return out;});
chk('sun','sun-1 主な文字と背景の明るさの差が 4.5 以上（オレンジのボタン・説明の文字・見出し・ナビ など）',con.length>=5&&con.every(x=>x[1]>=4.5),con);
await p.click('#fsL');await p.waitForTimeout(200);const fz=await p.evaluate(()=>parseFloat(getComputedStyle(document.querySelector('#v-set .note')).fontSize));
await p.click('#fsN');await p.waitForTimeout(200);const fz2=await p.evaluate(()=>parseFloat(getComputedStyle(document.querySelector('#v-set .note')).fontSize));
chk('sun','sun-2 文字の大きさ「大きめ」で、説明の文字が大きくなる',fz>fz2,[fz2,fz]);
console.log('contrast',JSON.stringify(con));

// ---- bk：バックアップを自分あてに送る → 届いたファイルから戻す
await p.click('#fsL');const cnt=await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('dezura-proto-v1'));return [s.days.length,s.invoices.length,s.expenses.length];});
const bn0=await p.evaluate(()=>window.__shared.length);await p.click('#expBtn');await p.waitForTimeout(1500);await p.click('#bkSend');await p.waitForTimeout(1500);
let bf=null;if((await p.evaluate(()=>window.__shared.length))>bn0){x=await lastShared(p);bf=save(x,'t36_backup.json');}
let bj=null;try{bj=JSON.parse(fs.readFileSync(bf,'utf8'));}catch(e){}
chk('bk','bk-1 「自分あてに送る」で、共有の画面にバックアップのファイル（.json）を渡す',bf&&/\.json$/.test(x.name)&&bj&&bj.days.length===cnt[0],bf&&[x.name,cnt]);
await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('dezura-proto-v1'));s.days=s.days.slice(0,3);localStorage.setItem('dezura-proto-v1',JSON.stringify(s));});await p.waitForTimeout(800);await p.reload();await p.waitForTimeout(600);
await p.click('#setBtn');await p.waitForTimeout(200);await p.setInputFiles('#impFile',bf);await p.waitForTimeout(800);
const pvT=await p.locator('#m3').textContent().catch(()=>'');chk('bk','bk-2 戻す前に、ファイルと今のデータの件数を見せる',pvT.includes('バックアップのファイル')&&pvT.includes('今のスマホのデータ'),pvT.slice(0,200));
await p.locator('#m3Btns button').first().click();await p.waitForTimeout(800);
const after=await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('dezura-proto-v1'));return [s.days.length,s.invoices.length,s.expenses.length];});
const pv=await p.evaluate(()=>!!localStorage.getItem('dezura-proto-v1-prev'));
chk('bk','bk-3 戻すと件数が元どおり（お試しデータのときは、戻す前のデータはとっておかない決まり。自分のデータのときにとっておくのは t30・t34 で確認）',JSON.stringify(after)===JSON.stringify(cnt)&&!pv,[after,cnt,pv]);
await c.close();

chk('err','E1 画面のエラーなし',errs.length===0,errs);
console.log('SUMMARY '+JSON.stringify(Object.fromEntries(Object.entries(R).map(([k,v])=>[k,v.filter(Boolean).length+'/'+v.length]))));
console.log(ok+' OK / '+ng+' NG');await b.close();})();
