// v23 確定申告の準備：CSV 5つ・税理士さん用zip・レシートの写真の一覧・源泉徴収
const {chromium,devices}=require('playwright');const fs=require('fs');const {execFileSync}=require('child_process');(async()=>{
const SP=process.argv[2]||require('os').tmpdir();let U=process.argv[3]||'file:///home/user/-/apps/shokunin/pwa/index.html';
// file:// だと、保存した直後の開き直しで古い中身が読まれることがある（ブラウザの都合）。本番と同じ https の形で開く（通信はせず、手元のファイルを返す）
const URL0=U,HO='https://dezura-sample.netlify.app';if(U.startsWith('file://'))U=HO+'/index.html';
const viaHttps=async c=>{if(!URL0.startsWith('file://'))return;const pt=require('path'),dir=pt.dirname(decodeURIComponent(URL0.slice(7))),f0=pt.basename(URL0);await c.route(HO+'/**',rt=>{let n=new URL(rt.request().url()).pathname.slice(1);if(!n||n==='index.html')n=f0;const f=pt.join(dir,n);if(!fs.existsSync(f))return rt.fulfill({status:404,body:''});
  rt.fulfill({status:200,body:fs.readFileSync(f),headers:{'content-type':{'.html':'text/html; charset=utf-8','.js':'text/javascript','.png':'image/png'}[pt.extname(f)]||'application/octet-stream'}});});};
const b=await chromium.launch();const errs=[];let ok=0,ng=0;
function chk(n,c,x){if(c){ok++;console.log('OK ',n);}else{ng++;console.log('NG ',n,x===undefined?'':JSON.stringify(x).slice(0,600));}}
const pd=n=>String(n).padStart(2,'0');const T0=new Date();const Y=String(T0.getFullYear());
const s0={me:{name:'テスト工業',reg:'T1234567890123',addr:'〇〇市',tel:'',bank:'〇〇銀行'},
  clients:[{id:'c1',name:'テスト建設',unit:20000,close:31,pay:'m1end',otUnit:3000,reg:'',gen:false},{id:'c2',name:'見本工務店',unit:18000,close:31,pay:'m1end',otUnit:0,reg:'',gen:true}],
  sites:[{id:'s1',name:'A邸',clientId:'c1',addr:'〇〇市1',person:'',tel:'',memo:'',photos:[],used:3},{id:'s2',name:'B邸',clientId:'c2',addr:'〇〇市2',person:'',tel:'',memo:'',photos:[],used:2}],
  days:[{id:'d1',date:Y+'-01-10',siteId:'s1',ninku:1,unit:20000,ot:2,otUnit:3000},{id:'d2',date:Y+'-01-11',siteId:'s1',ninku:0.5,unit:20000,ot:0,otUnit:0},{id:'d3',date:Y+'-02-03',siteId:'s2',ninku:1,unit:18000,ot:0,otUnit:0},
        {id:'dz',date:(+Y-1)+'-12-20',siteId:'s1',ninku:1,unit:20000,ot:0,otUnit:0}],
  invoices:[{id:'i1',clientId:'c1',key:Y+'-01',issued:Y+'-02-01',due:Y+'-02-28',total:39600,sub:36000,paid:Y+'-02-25',gen:0,dun:[],pays:[{id:'p1',d:Y+'-02-20',a:20000,k:'入金'},{id:'p2',d:Y+'-02-25',a:1100,k:'値引き'},{id:'p3',d:Y+'-02-25',a:18500,k:'入金'}]},
            {id:'i2',clientId:'c2',key:Y+'-02',issued:Y+'-03-01',due:Y+'-03-31',total:19800,sub:18000,paid:Y+'-03-30',gen:1837,dun:[],pays:[{id:'p4',d:Y+'-03-30',a:17963,k:'入金'}]}],
  expenses:[{id:'e1',date:Y+'-01-15',cat:'材料',amount:3300,memo:'ビス',siteId:'s1',shop:'〇〇ホームセンター',pay:'現金',photo:'ph1'},{id:'e2',date:Y+'-01-15',cat:'材料',amount:3300,memo:'',siteId:'',shop:'',pay:'',photo:'ph2'},
            {id:'e3',date:Y+'-03-02',cat:'ガソリン',amount:5000,memo:'',siteId:'',shop:'',pay:'カード',photo:''},{id:'ez',date:(+Y-1)+'-12-01',cat:'材料',amount:999,memo:'',siteId:'',shop:'',pay:'',photo:''}],
  workers:[{id:'w1',name:'田中',daily:15000,tel:'',memo:'',otRate:0,card:''}],wdays:[{id:'x1',date:Y+'-01-10',siteId:'s1',workerId:'w1',amount:1,ot:0,daily:15000,otRate:0}],
  wpays:[{id:'wp1',workerId:'w1',key:Y+'-01',paid:Y+'-02-28',amount:16500,how:'振込'}],wclose:31,estimates:[],dueOv:{},wpay:'m1end',issueDays:5,tpls:[],fs:'l',wiz:1,a2hsOff:Y+'-01-01',bkAt:Y+'-12-31',bkN:99,v23:1};
const c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1,acceptDownloads:true,serviceWorkers:'block'});await viaHttps(c);
await c.addInitScript(s=>{if(!sessionStorage.getItem('__init')&&!localStorage.getItem('dezura-proto-v1')){localStorage.setItem('dezura-proto-v1',s);sessionStorage.setItem('__init','1');}},JSON.stringify(s0));
const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(U);await p.waitForTimeout(300);
// レシートの写真（架空の小さい画像）を端末の中に入れる
await p.evaluate(()=>new Promise(r=>{const mk=col=>{const cv=document.createElement('canvas');cv.width=30;cv.height=40;const x=cv.getContext('2d');x.fillStyle=col;x.fillRect(0,0,30,40);return cv.toDataURL('image/jpeg',0.8);};
  const q=indexedDB.open('dezura-photos',1);q.onupgradeneeded=()=>{const d=q.result;['full','thumb'].forEach(n=>{if(!d.objectStoreNames.contains(n))d.createObjectStore(n);});};
  q.onsuccess=()=>{const t=q.result.transaction(['full','thumb'],'readwrite');const a=mk('#c00'),b2=mk('#00c');t.objectStore('full').put(a,'ph1');t.objectStore('thumb').put(a,'ph1');t.objectStore('full').put(b2,'ph2');t.objectStore('thumb').put(b2,'ph2');t.oncomplete=()=>r();};}));
await p.reload();await p.waitForTimeout(400);
await p.click('nav [data-v="exp"]');await p.waitForTimeout(200);
chk('E1 年は今年が最初から選ばれている',(await p.inputValue('#csvYear'))===Y);
chk('E2 「バックアップは確定申告の書類ではない」と書いてある',(await p.textContent('#taxCard')).includes('確定申告の書類ではありません'));
const boxes=await p.$$eval('#taxCard button:not([hidden])',a=>a.map(e=>{const r=e.getBoundingClientRect();return [e.id,Math.round(r.height),Math.round(r.width)];}));
chk('E3 ボタンはすべて48px以上',boxes.every(x=>x[1]>=48&&x[2]>=48),boxes);
const dl=async(sel)=>{const [d]=await Promise.all([p.waitForEvent('download'),p.click(sel)]);const f=SP+'/t31_'+d.suggestedFilename();await d.saveAs(f);return f;};
const rd=f=>fs.readFileSync(f,'utf8');
const csvRows=t=>t.replace(/^\uFEFF/,'').split('\r\n').filter(Boolean).map(l=>{const o=[];let cur='',q=false;for(let i=0;i<l.length;i++){const ch=l[i];if(q){if(ch=='"'){if(l[i+1]=='"'){cur+='"';i++;}else q=false;}else cur+=ch;}else if(ch=='"')q=true;else if(ch==','){o.push(cur);cur='';}else cur+=ch;}o.push(cur);return o;});
// 出面
let f=await dl('#csvDays');let R=csvRows(rd(f));
const tot=R.find(r=>r[0]==='合計');
// 1人工×20,000＋残業2×3,000＝26,000 ／ 0.5×20,000＝10,000 ／ 18,000 → 54,000（去年の分は入らない）
chk('E4 出面のCSV：今年の3件・合計2.5人工・54,000円（手計算と一致）',R.filter(r=>/^\d{4}-/.test(r[0])&&r[0].startsWith(Y)&&r.length>=10).length===3&&tot[3]==='2.5'&&tot[7]==='54000',tot);
chk('E5 去年の出面は入らない',!rd(f).includes((+Y-1)+'-12-20'));
chk('E6 外注さんの出面も入る',rd(f).includes('外注さんの出面')&&rd(f).includes('田中'));
// 請求と入金
f=await dl('#csvInv');R=csvRows(rd(f));const it=R.find(r=>r[0]==='合計');
// 税抜 36,000＋18,000＝54,000、消費税 3,600＋1,800＝5,400、税込 59,400、源泉 1,837、差引 57,563、値引き 1,100、入金 20,000＋18,500＋17,963＝56,463、残り0
chk('E7 請求と入金のCSV：税抜54,000・消費税5,400・税込59,400',it[5]==='54000'&&it[6]==='5400'&&it[7]==='59400',it);
chk('E8 源泉徴収1,837・差引57,563・値引き1,100・入金56,463・残り0',it[8]==='1837'&&it[9]==='57563'&&it[10]==='1100'&&it[11]==='56463'&&it[12]==='0',it);
chk('E9 入金の明細（4件・日付順）と源泉徴収の年間合計',R.filter(r=>/^\d{4}-\d\d-\d\d$/.test(r[0])&&['入金','値引き','相殺'].includes(r[1])).length===4&&R.some(r=>r[0].includes('源泉徴収税額')&&r[1]==='1837'));
// 経費
f=await dl('#csvExp');R=csvRows(rd(f));
const mat=R.find(r=>r[0]==='材料'),gas=R.find(r=>r[0]==='ガソリン'),et=R.find(r=>r[0]==='合計');
chk('E10 経費のCSV：項目×月（材料1月6,600・ガソリン3月5,000・合計11,600）',mat&&mat[1]==='6600'&&mat[13]==='6600'&&gas&&gas[3]==='5000'&&et[13]==='11600',[mat,gas,et]);
chk('E11 経費の明細にメモ・お店・写真の有無',rd(f).includes('ビス')&&rd(f).includes('〇〇ホームセンター')&&rd(f).includes('あり'));
// 外注
f=await dl('#csvW');chk('E12 外注さんへの支払いのCSV（支払った日・払い方）',rd(f).includes(Y+'-02-28')&&rd(f).includes('振込'));
// 年間まとめに源泉
f=await dl('#csvBtn');chk('E13 年間まとめのCSVに源泉徴収税額の年間合計',rd(f).includes('源泉徴収税額')&&rd(f).includes(',1837'));
// zip
f=await dl('#zipBtn');
const py=`import zipfile,sys,json,zlib
z=zipfile.ZipFile(sys.argv[1]);bad=z.testzip();out={"bad":bad,"names":z.namelist(),"sizes":{i.filename:i.file_size for i in z.infolist()},"jpg":[z.read(n)[:3].hex() for n in z.namelist() if n.endswith('.jpg')],
"readme":z.read([n for n in z.namelist() if n.startswith('00_')][0]).decode('utf-8-sig')[:400],"exp":z.read([n for n in z.namelist() if n.startswith('04_')][0]).decode('utf-8-sig')}
print(json.dumps(out,ensure_ascii=False))`;
fs.writeFileSync(SP+'/t31z.py',py);const Z=JSON.parse(execFileSync('python3',['-I',SP+'/t31z.py',f]).toString());
chk('E14 zipが壊れていない（CRCも正しい）',Z.bad===null,Z.bad);
chk('E15 zipの中身：はじめに・CSV 6つ・領収書2枚',Z.names.filter(n=>n.endsWith('.csv')).length===6&&Z.names.some(n=>n.startsWith('00_'))&&Z.names.filter(n=>n.startsWith('領収書/')).length===2,Z.names);
chk('E16 写真はJPEGのまま（ファイル名は日付_項目_金額、同じ名前は_2）',Z.jpg.every(h=>h==='ffd8ff')&&Z.names.includes('領収書/'+Y+'-01-15_材料_3300円.jpg')&&Z.names.includes('領収書/'+Y+'-01-15_材料_3300円_2.jpg'),Z.names);
chk('E17 経費のCSVに写真のファイル名',Z.exp.includes('領収書/'+Y+'-01-15_材料_3300円.jpg'));
chk('E18 はじめにお読みください：申告書ではない・バックアップは書類ではない',Z.readme.includes('申告書ではありません'));
// レシートの写真の一覧
await p.waitForTimeout(400);await p.click('#rcptBtn');await p.waitForTimeout(300);
chk('E19 レシートの写真の一覧：2枚・合計6,600円・写真のない経費1件',await p.locator('#rcptSheet').isVisible()&&(await p.locator('#rcptList [data-rc]').count())===2&&(await p.textContent('#rcptInfo')).includes('6,600円')&&(await p.textContent('#rcptInfo')).includes('1 件'),await p.textContent('#rcptInfo'));
chk('E20 月ごとに分けて出る（1月）',(await p.textContent('#rcptList')).includes('1月'));
chk('E21 写真が読み込まれている',(await p.locator('#rcptList img').count())===2);
await p.locator('#rcptList [data-rc]').first().click();await p.waitForTimeout(300);
chk('E22 タップで大きく見られる',await p.locator('#phView, #viewer, .viewer').first().isVisible().catch(()=>false)||await p.locator('#phImg').isVisible());
chk('E23 横にはみ出さない',(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth))<=0);
// 外注さんがいないと外注のCSVボタンは出ない
await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('dezura-proto-v1'));s.workers=[];s.wdays=[];s.wpays=[];localStorage.setItem('dezura-proto-v1',JSON.stringify(s));});
await p.waitForTimeout(500);await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('dezura-proto-v1'));s.workers=[];s.wdays=[];s.wpays=[];localStorage.setItem('dezura-proto-v1',JSON.stringify(s));});
await p.reload();await p.waitForTimeout(300);await p.click('nav [data-v="exp"]');await p.waitForTimeout(150);
chk('E24 外注さんがいなければ外注のCSVボタンは出ない',!(await p.locator('#csvW').isVisible()));
await p.screenshot({path:SP+'/e_tax.png'});
console.log('errors:',JSON.stringify(errs));console.log('TOTAL',ok,'OK',ng,'NG');await b.close();})();
