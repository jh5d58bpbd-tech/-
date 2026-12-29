const {chromium,devices}=require('playwright');const fs=require('fs');(async()=>{
async function toList(p){if(!(await p.locator('#sumList').isVisible())){await p.click('nav [data-v="inv"]');await p.waitForTimeout(120);if(!(await p.locator('#perBox').isVisible()))await p.click('#isPer');await p.evaluate(()=>{const d=document.getElementById('fList');if(d)d.open=true;});await p.waitForTimeout(120);}}

const SP=process.argv[2],U=process.argv[3]||'file:///home/user/-/apps/shokunin/pwa/index.html',OLD='file://'+SP+'/v16.html';
const b=await chromium.launch();const errs=[];let ok=0,ng=0;
function chk(name,cond,extra){if(cond){ok++;console.log('OK ',name);}else{ng++;console.log('NG ',name,extra===undefined?'':JSON.stringify(extra));}}
async function ctx(){return b.newContext({...devices['iPhone 13'],deviceScaleFactor:1,acceptDownloads:true});}
async function open(c,u){const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>{errs.push('native dialog: '+d.message());d.dismiss();});await p.goto(u||U);await p.waitForTimeout(350);return p;}
const S=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('dezura-proto-v1')||'null'));
const put=(p,st)=>p.evaluate(s=>localStorage.setItem('dezura-proto-v1',JSON.stringify(s)),st);
const vis=(p,sel)=>p.locator(sel).first().isVisible();
const txt=async(p,sel)=>((await p.textContent(sel))||'').replace(/\s+/g,' ');
const num=s=>+String(s).replace(/[^0-9]/g,'');
const yen=n=>Math.round(n).toLocaleString('ja-JP')+'円';
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const T=new Date();T.setHours(0,0,0,0);const TD=ymd(T);
const add=(s,n)=>{const d=new Date(s+'T00:00:00');d.setDate(d.getDate()+n);return ymd(d);};
const left=s=>Math.round((new Date(s+'T00:00:00')-T)/864e5);
const pm=new Date(T.getFullYear(),T.getMonth()-1,1),PK=pm.getFullYear()+'-'+pad(pm.getMonth()+1);
const pmEnd=ymd(new Date(T.getFullYear(),T.getMonth(),0));
const endNext=ymd(new Date(T.getFullYear(),T.getMonth()+1,0)); // 今月末（先月締め・翌月末払い）
const CK=TD.slice(0,7);
async function toast(p){return txt(p,'#toast');}
async function dl(p,sel){const [d]=await Promise.all([p.waitForEvent('download'),p.click(sel)]);return [d.suggestedFilename(),fs.readFileSync(await d.path(),'utf8')];}
function base(){return {began:'2020-01-01',me:{name:"テスト工業",reg:"T1234567890123",addr:"",tel:"",bank:"テスト銀行 本店 普通 1111111"},
  clients:[{id:"ca",name:"A建設",unit:20000,close:31,pay:"m1end",otUnit:0}],
  sites:[{id:"sa",name:"A邸",clientId:"ca",addr:"",person:"",tel:"",memo:"",photos:[]}],
  days:[{id:"d1",date:PK+"-03",siteId:"sa",ninku:1,unit:20000,ot:0,otUnit:0},{id:"d2",date:PK+"-04",siteId:"sa",ninku:1,unit:20000,ot:0,otUnit:0},{id:"d3",date:PK+"-05",siteId:"sa",ninku:1,unit:20000,ot:0,otUnit:0},
        {id:"d4",date:CK+"-01",siteId:"sa",ninku:1,unit:20000,ot:0,otUnit:0}],
  invoices:[],expenses:[{id:"x1",date:PK+"-08",cat:"材料費",amount:5000,pay:"現金",shop:"",siteId:"",memo:"",photo:""}],
  workers:[{id:"w1",name:"田中",daily:10000,tel:"",memo:"",otRate:0,card:""}],wdays:[{id:"r1",date:PK+"-10",siteId:"sa",workerId:"w1",amount:1,ot:0,daily:10000,otRate:0}],wpays:[],wclose:31};}

// ===== X 前のデータ（v16）がそのまま読める =====
let c=await ctx();let p=await open(c,OLD);
await put(p,base());await p.reload();await p.waitForTimeout(300);
await p.click('nav [data-v="inv"]');await p.click('#sentBtn').catch(()=>{});await p.waitForTimeout(150);
let old=await S(p);await p.close();
p=await open(c);let st=await S(p);
chk('X1 v16のデータ（請求済み）がそのまま',st.invoices.length===1&&old.invoices.length===1&&st.days.length===4&&(await txt(p,'#hmUnpaidA'))==='66,000円',[st.invoices.length,old.invoices.length,await txt(p,'#hmUnpaidA')]);
await p.click('nav [data-v="sum"]').then(()=>p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true)));await p.click('#annPaid');
chk('X2 v16の請求書（税抜の額なし）も集計できる・見積書の一覧も開ける',(await txt(p,'#annTbl tfoot')).includes('合計')&&await p.evaluate(()=>{document.querySelector('nav [data-v="inv"]').click();document.querySelector('#isDoc').click();return !!document.querySelector('#docList');}));
await p.click('#setBtn');await p.evaluate(()=>{const d=document.getElementById('setMore');if(d)d.open=true;});await p.click('#expBtn');const bk=JSON.parse(await p.inputValue('#bkText'));
chk('X3 バックアップに見積書・期日・設定が入る',Array.isArray(bk.estimates)&&bk.wpay==='m1end'&&bk.issueDays===5&&typeof bk.dueOv==='object');
await c.close();

// ===== M 入金管理 =====
c=await ctx();p=await open(c);await put(p,base());await p.reload();await p.waitForTimeout(300);
chk('M1 ホームに未入金・期日超過のタイル',await vis(p,'#hmUnpaid')&&(await txt(p,'#hmUnpaidA'))==='0円'&&await vis(p,'#hmTodo')&&!(await p.evaluate(()=>document.querySelector('#hmUnpaid').classList.contains('late'))));
await p.click('nav [data-v="inv"]');
chk('M2 先月の締めの請求書：お支払期限の初期値は元請の設定（翌月末）',(await p.inputValue('#invPeriod'))===PK&&(await p.inputValue('#pbDue'))===endNext,[await p.inputValue('#invPeriod'),await p.inputValue('#pbDue'),endNext]);
const newDue=add(TD,20);
await p.fill('#pbDue',newDue);await p.dispatchEvent('#pbDue','change');await p.waitForTimeout(100);
st=await S(p);
chk('M3 請求済みの前でも期日を変えられる（請求書にも反映）',st.dueOv['ca|'+PK]===newDue&&(await txt(p,'#invView')).includes(newDue.replace(/-0?/g,'/').replace(/^(\d+)\//,'$1/')),[st.dueOv,newDue]);
await p.click('#sentBtn');st=await S(p);
const inv=st.invoices[0];
chk('M4 請求済み：変えた期日・税抜の額も入る',st.invoices.length===1&&inv.due===newDue&&inv.sub===60000&&inv.total===66000,inv);
await p.click('#undoBtn');chk('M5 請求済みの取り消し',(await S(p)).invoices.length===0);
await p.click('#sentBtn');
await p.click('nav [data-v="rec"]');
chk('M6 ホームの未入金に出る',(await txt(p,'#hmUnpaidA'))==='66,000円'&&(await txt(p,'#hmUnpaidN'))==='1件');
// 期日を過ぎた形にする
await p.click('nav [data-v="inv"]');await p.fill('#pbDue',add(TD,-2));await p.dispatchEvent('#pbDue','change');await p.waitForTimeout(100);
chk('M7 期日を過ぎると「⚠ 遅延」（色だけでなく印と文字）',(await txt(p,'.paybox .tag'))==='⚠ 遅延');
await p.click('nav [data-v="rec"]');
chk('M8 ホームに「入金予定日を過ぎた請求書」1件・金額',(await txt(p,'#hmUnpaidA'))==='66,000円'&&(await txt(p,'#hmUnpaidS')).includes('⚠ 予定日を2日すぎ')&&await p.evaluate(()=>document.querySelector('#hmUnpaid').classList.contains('late')));
await p.click('#hmUnpaid');
await p.waitForTimeout(150);chk('M9 入金待ちが1つなら、その請求書の「入金の管理」へ（v29）',await p.evaluate(()=>{const e=document.querySelector('#invActions .paybox');return document.querySelector('#v-inv').classList.contains('on')&&!!e&&e.getBoundingClientRect().top<400;}));
await toList(p);chk('M10 集計の一覧も遅延・変えた支払日',(await txt(p,'#sumList')).includes('遅延')&&(await txt(p,'#sumList')).includes('支払日 '+(+add(TD,-2).slice(5,7))+'/'+(+add(TD,-2).slice(8))));
// 入金日を入れて入金済み（集計の一覧から）
await toList(p);await p.click('#sumList [data-paid]');
chk('M11 入金日を入れるシート（最初は今日）',await vis(p,'#paySheet')&&(await p.inputValue('#payDate'))===TD&&(await txt(p,'#payMsg')).includes('66,000円'));
const pd=add(TD,-1);await p.fill('#payDate',pd);await p.click('#payYes');
st=await S(p);chk('M12 入金日が入る',st.invoices[0].paid===pd&&(await toast(p)).includes('入金日'));
await p.click('#undoBtn');chk('M13 取り消し',(await S(p)).invoices[0].paid===null);
await toList(p);await p.click('#sumList [data-paid]');await p.click('#payNo');chk('M14 やめる',!(await vis(p,'#paySheet'))&&(await S(p)).invoices[0].paid===null);
// 請求書の画面から
await p.click('nav [data-v="inv"]');
chk('M15 請求書の下に入金日の欄',await vis(p,'#pbPaid')&&(await p.inputValue('#pbPaid'))===TD);
await p.fill('#pbPaid',add(TD,-3));await p.click('#paidBtn');
st=await S(p);chk('M16 請求書の画面から入金済み（入金日つき）',st.invoices[0].paid===add(TD,-3)&&(await txt(p,'.paybox .tag'))==='入金済み');
await p.fill('#pbPaidE',add(TD,-4));await p.dispatchEvent('#pbPaidE','change');await p.waitForTimeout(100);
chk('M17 入金日を直せる',(await S(p)).invoices[0].paid===add(TD,-4));
await p.click('#unpaidBtn');chk('M18 未入金に戻す',(await S(p)).invoices[0].paid===null);
await p.click('#undoBtn');chk('M19 戻すの取り消し',(await S(p)).invoices[0].paid===add(TD,-4));
await p.click('nav [data-v="rec"]');chk('M20 入金済みでホームの未入金0円',(await txt(p,'#hmUnpaidA'))==='0円'&&(await txt(p,'#hmUnpaidN'))==='なし');
await c.close();

// ===== C 残り日数 =====
c=await ctx();p=await open(c);await put(p,base());await p.reload();await p.waitForTimeout(300);
const cds=async()=>{const m=p.locator('#hmCd [data-cd="more"]');if(await m.count()&&!(await m.textContent()).includes('少なく')){await m.click();await p.waitForTimeout(80);}
  return p.$$eval('#hmCd .cd',bs=>bs.map(b=>{const k=b.querySelector('.k').textContent.replace(/^⚠ /,'');return {k:/請求書を出す期限/.test(k)?'請求書を出す期限':/外注/.test(k)&&/支払/.test(k)?'外注の支払日':/締め日/.test(k)?'締め日':k,k0:k,w:b.querySelector('.w').textContent,r:b.querySelector('.r').textContent,hot:b.classList.contains('soon')||b.classList.contains('hot')||b.classList.contains('late'),go:b.dataset.cd};}));};
let cd=await cds();
const endM=ymd(new Date(T.getFullYear(),T.getMonth()+1,0)),lt=n=>n<0?(-n)+'日すぎ':n===0?'今日':n===1?'明日':'あと'+n+'日';
const cl=cd.find(x=>x.k==='締め日');
chk('C1 締め日（末日締め）の残り日数',cl&&cl.r===lt(left(endM))&&cl.w.includes('A建設'),cd);
const is=cd.find(x=>x.k==='請求書を出す期限');
chk('C2 請求書を出す期限＝締め日の5日後（先月の締め・未請求）',is&&is.r===lt(left(add(pmEnd,5))),[is,add(pmEnd,5)]);
chk('C3 3日以内・過ぎたものは目立つ',is.hot===(left(add(pmEnd,5))<=3)&&cl.hot===(left(endM)<=3));
const wp=cd.find(x=>x.k==='外注の支払日');
chk('C4 外注の支払日（翌月末）と未払いの額（税抜10,000円＋消費税＝11,000円）',wp&&wp.r===lt(left(endNext))&&wp.w.includes('11,000円'),wp);
await p.click('#setBtn');await p.evaluate(()=>{const d=document.getElementById('setMore');if(d)d.open=true;});await p.selectOption('#wPay','m1d15');await p.selectOption('#issueDays','10');
st=await S(p);chk('C5 設定：外注の支払日・請求書を出す期限',st.wpay==='m1d15'&&st.issueDays===10);
await p.click('nav [data-v="rec"]');cd=await cds();
const d15=ymd(new Date(T.getFullYear(),T.getMonth(),15));
chk('C6 設定を変えると残り日数も変わる',cd.find(x=>x.k==='外注の支払日').r===lt(left(d15))&&cd.find(x=>x.k==='請求書を出す期限').r===lt(left(add(pmEnd,10))),cd);
await p.locator('#hmCd [data-cd="issue"]').first().click();
chk('C7 請求書を出す期限をタップ→その締めの請求書',await vis(p,'#v-inv')&&(await p.inputValue('#invPeriod'))===PK);
await p.click('#sentBtn');await p.click('nav [data-v="rec"]');cd=await cds();
const is2=cd.find(x=>x.k==='請求書を出す期限');
chk('C8 請求済みにすると次の締めの期限に',is2&&is2.r===lt(left(add(endM,10))),is2);
await p.click('nav [data-v="sum"]').then(()=>p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true)));await p.selectOption('#wpPeriod',PK);await p.locator('#wpList [data-wp]').first().click();await p.waitForTimeout(80);if(await p.locator('#wpaySheet').isVisible())await p.click('#wpayGo');await p.click('nav [data-v="rec"]');
chk('C9 外注を払い終えたら支払日の行は消える',!(await cds()).some(x=>x.k==='外注の支払日'));
await c.close();

// ===== E 見積書 =====
c=await ctx();p=await open(c);await put(p,base());await p.reload();await p.waitForTimeout(300);
await p.click('nav [data-v="inv"]');await p.click('#isDoc');
chk('E1 見積書・手入力の一覧（空）',await vis(p,'#newEst')&&(await txt(p,'#docList')).includes('まだありません'));
await p.click('#newEst');
chk('E2 新しい見積書：番号・日付・有効期限（30日後）',(await p.inputValue('#dfNo'))==='EST-'+TD.replace(/-/g,'')+'-01'&&(await p.inputValue('#dfDate'))===TD&&(await p.inputValue('#dfLimit'))===add(TD,30));
chk('E3 元請が1つなら最初から選ばれる',(await p.inputValue('#dfClient'))==='ca'&&!(await vis(p,'#dfTo')));
await p.fill('#dfTitle','B邸 内装工事');
await p.locator('#dfItems [data-k="name"]').nth(0).fill('クロス張替え');await p.locator('#dfItems [data-k="spec"]').nth(0).fill('量産品');
await p.locator('#dfItems [data-k="qty"]').nth(0).fill('35');await p.locator('#dfItems [data-k="unit"]').nth(0).fill('㎡');await p.locator('#dfItems [data-k="price"]').nth(0).fill('1200');
chk('E4 金額がその場で計算される',(await txt(p,'#ia0'))==='42,000円'&&(await txt(p,'#dfSum')).includes('46,200円'));
await p.click('#itAdd');
chk('E5 明細を1行足す（単位は前の行と同じ）',(await p.locator('#dfItems .it').count())===2&&(await p.locator('#dfItems [data-k="unit"]').nth(1).inputValue())==='㎡'&&await p.evaluate(()=>document.activeElement.dataset.k==='name'));
await p.locator('#dfItems [data-k="price"]').nth(1).fill('8000');
await p.click('#docSave');
chk('E6 品名が空ならしからない（保存しない）',(await toast(p)).includes('品名が空')&&((await S(p)).estimates||[]).length===0);
await p.locator('#dfItems [data-k="name"]').nth(1).fill('下地処理');await p.locator('#dfItems [data-k="unit"]').nth(1).fill('式');
await p.click('#docSave');st=await S(p);let e=st.estimates[0];
chk('E7 見積書を保存（合計・税）',st.estimates.length===1&&e.sub===50000&&e.tax===5000&&e.total===55000&&e.items.length===2&&e.valid===add(TD,30),e);
let iv=await txt(p,'#invView');
chk('E8 請求書と同じ書式の「御見積書」',iv.includes('御見積書')&&iv.includes('御見積金額（税込）55,000円')&&iv.includes('有効期限')&&iv.includes('仕様')&&iv.includes('A建設御中')&&iv.includes('EST-'));
chk('E9 自分の登録番号が見積書にも載る',iv.includes('登録番号：T1234567890123'));
chk('E10 見積書には振込先は載せない',!iv.includes('お振込先'));
await p.click('#docEditBtn');await p.locator('#dfItems [data-k="price"]').nth(1).fill('10000');await p.click('#docSave');
chk('E11 直す→保存で合計が変わる',(await S(p)).estimates[0].total===57200);
await p.click('#toInv');st=await S(p);const fi=st.invoices.find(i=>i.kind==='free');
chk('E12 ワンタップで請求書に（明細を引き継ぐ）',fi&&fi.items.length===2&&fi.items[0].name==='クロス張替え'&&fi.total===57200&&fi.estId===st.estimates[0].id&&st.estimates[0].invId===fi.id&&fi.no==='INV-'+TD.replace(/-/g,'')+'-01',fi);
iv=await txt(p,'#invView');
chk('E13 請求書の書式（御請求書・お支払期限・振込先・仕様・日付の列）',iv.includes('御請求書')&&iv.includes('お支払期限')&&iv.includes('お振込先：テスト銀行')&&iv.includes('仕様・日付'));
chk('E14 請求書のお支払期限は元請の支払日の設定から',fi.due===ymd(new Date(T.getFullYear(),T.getMonth()+2,0)),fi.due);
await p.click('#undoBtn');st=await S(p);
chk('E15 請求書にするのを取り消せる',!st.invoices.some(i=>i.kind==='free')&&!st.estimates[0].invId);
await p.click('#toInv');
chk('E16 送るまでは「未請求」',(await txt(p,'.paybox .tag'))==='未請求');
await p.click('#goEst');chk('E17 見積書から作った請求書へ・戻れる',(await txt(p,'#invView')).includes('御見積書')&&await vis(p,'#goInv'));
await p.click('#goInv');await p.click('#sentBtn');
chk('E18 請求済みにできる',(await txt(p,'.paybox .tag'))==='請求済み'&&(await S(p)).invoices.find(i=>i.kind==='free').sent===TD);
await p.click('nav [data-v="rec"]');chk('E19 ホームの未入金に手入力の請求書も入る',(await txt(p,'#hmUnpaidA'))==='57,200円');
await p.click('nav [data-v="sum"]').then(()=>p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true)));
await toList(p);chk('E20 集計の一覧に手入力の請求書も並ぶ',(await txt(p,'#sumList')).includes('B邸 内装工事')&&(await p.locator('#sumList [data-doc]').count())===1);
await toList(p);await p.locator('#sumList [data-doc] [data-paid]').click();await p.click('#payYes');
chk('E21 一覧から入金済み',!!(await S(p)).invoices.find(i=>i.kind==='free').paid);
await toList(p);await p.locator('#sumList [data-doc]').click();
chk('E22 一覧の行→その請求書',await vis(p,'#v-inv')&&(await txt(p,'#invView')).includes('B邸 内装工事'));
// 元請以外の宛先
await p.click('#docBack');await p.click('#newEst');await p.selectOption('#dfClient','');
chk('E23 元請以外を選ぶと名前の欄',await vis(p,'#dfTo'));
await p.fill('#dfTo','山田 花子');await p.click('#dfHon [data-hon="様"]');
await p.locator('#dfItems [data-k="name"]').first().fill('洗面所 床張替え');await p.locator('#dfItems [data-k="price"]').first().fill('68000');
await p.click('#docSave');
chk('E24 個人あて（様）',(await txt(p,'#invView')).includes('山田 花子様')&&(await S(p)).estimates.length===2);
await p.click('#docBack');
chk('E25 一覧に見積書2つ・請求書1つ（新しい順）',(await p.locator('#docList [data-doc]').count())===3&&(await txt(p,'#docList')).includes('請求書にした'));
// 印刷の見た目
await p.locator('#docList [data-doc]').first().click();
await p.emulateMedia({media:'print'});
chk('E26 印刷では書類だけ（ボタンは出ない）',await vis(p,'#invView .inv')&&!(await vis(p,'#printBtn'))&&!(await vis(p,'#invActions'))&&!(await vis(p,'nav')));
await p.emulateMedia({media:'screen'});
// 入れ替えて出面の請求書に戻る
await p.click('#isPer');chk('E27 「出面から請求書」に戻れる',await vis(p,'#invClient')&&(await txt(p,'#invView')).includes('御請求書'));
await c.close();

// ===== A 年間集計 =====
c=await ctx();p=await open(c);const sA=base();
sA.invoices.push({id:"i1",clientId:"ca",key:PK,issued:TD,due:endNext,total:66000,paid:CK+"-02"});            // 古い形（sub なし）
sA.invoices.push({id:"f1",kind:"free",no:"INV-1",clientId:"",toName:"X",hon:"様",title:"t",place:"",issued:PK+"-20",due:endNext,items:[{name:"a",spec:"",qty:1,unit:"式",price:30000}],memo:"",sub:30000,tax:3000,total:33000,sent:PK+"-20",paid:null});
await put(p,sA);await p.reload();await p.waitForTimeout(300);
await p.click('nav [data-v="sum"]').then(()=>p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true)));
const rowsOf=async()=>p.$$eval('#annTbl tbody tr',trs=>trs.map(tr=>[...tr.children].map(td=>td.textContent)));
let ar=await rowsOf();const pmI=pm.getMonth(),cmI=T.getMonth();
const sameYear=pm.getFullYear()===T.getFullYear();
chk('A1 12か月・外注費の列',ar.length===12&&(await txt(p,'#annTbl thead')).includes('外注費'));
if(sameYear){
chk('A2 請求した額：先月＝出面60,000＋手入力の請求書30,000',num(ar[pmI][1])===90000&&num(ar[pmI][2])===10000&&num(ar[pmI][3])===5000&&num(ar[pmI][4])===75000,ar[pmI]);
chk('A3 今月＝出面20,000',num(ar[cmI][1])===20000,ar[cmI]);}
await p.click('#annPaid');ar=await rowsOf();
if(sameYear){
chk('A4 入金された額：入金日の月に税抜60,000（古い請求書も出面から計算）',num(ar[cmI][1])===60000&&num(ar[pmI][1])===0,[ar[pmI],ar[cmI]]);
chk('A5 赤字の月は赤',await p.evaluate(i=>document.querySelectorAll('#annTbl tbody tr')[i].lastElementChild.classList.contains('neg'),pmI));}
chk('A6 説明が切り替わる',(await txt(p,'#annNote')).includes('入金・相殺を記録した日'));
let [fn,csv]=await dl(p,'#annCsv');
chk('A7 CSV（入金された額）',fn==='shinkoku-junbi-'+T.getFullYear()+'-nyukin.csv'&&csv.includes('入金された額で集計')&&csv.split('\r\n').some(l=>l.startsWith(String(cmI+1)+'月,60000,6000,66000')),fn);
await p.click('#annBill');[fn,csv]=await dl(p,'#annCsv');
chk('A8 CSV（請求した額）',fn==='shinkoku-junbi-'+T.getFullYear()+'.csv'&&csv.includes('請求した額で集計')&&(!sameYear||csv.split('\r\n').some(l=>l.startsWith(String(pmI+1)+'月,90000,9000,99000,5000,10000,75000'))),csv.split('\r\n').slice(0,8));
await c.close();

// ===== R 登録番号 =====
c=await ctx();p=await open(c);await put(p,base());await p.reload();await p.waitForTimeout(300);
await p.click('#setBtn');await p.evaluate(()=>{const d=document.getElementById('setMore');if(d)d.open=true;});
await p.locator('#clientList [data-ec]').click();await p.fill('#cReg','T123');await p.click('#cAdd');
chk('R1 元請の登録番号：形がちがうと保存しない',(await toast(p)).includes('T＋13桁')&&!(await S(p)).clients[0].reg);
await p.fill('#cReg','t9876543210987');await p.click('#cAdd');
chk('R2 元請の登録番号を保存（小文字のtも直す）・一覧に出る',(await S(p)).clients[0].reg==='T9876543210987'&&(await txt(p,'#clientList')).includes('登録番号 T9876543210987'));
await p.locator('#workerList [data-ew]').click();chk('R3a 外注先の詳しく設定は閉じたまま（空なら）',!(await p.evaluate(()=>document.querySelector('#wMore').open)));await p.click('#wMore summary');await p.fill('#wReg','T1111111111111');await p.click('#wAdd');
chk('R3 外注先の登録番号',(await S(p)).workers[0].reg==='T1111111111111'&&(await txt(p,'#workerList')).includes('登録番号あり'));
await p.locator('#workerList [data-ew]').click();
chk('R4 編集で登録番号が出る（詳しく設定が開く）',(await p.inputValue('#wReg'))==='T1111111111111'&&await p.evaluate(()=>document.querySelector('#wMore').open));
await c.close();

// ===== 見た目 =====
c=await ctx();p=await open(c);await p.click('#onbDemo');await p.waitForTimeout(300);if(await p.locator('#trX').isVisible())await p.click('#trX');
chk('V1 お試しデータに見積書が1つ',(await S(p)).estimates.length===1);
{const sd=await S(p),mi=T.getMonth();
 if(mi>=2){await p.click('nav [data-v="sum"]').then(()=>p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true)));const ar=await p.$$eval('#annTbl tbody tr',trs=>trs.map(tr=>+tr.children[1].textContent.replace(/[^0-9]/g,'')));
  chk('V1b お試しデータ：今年の1月から売上がある（赤字の月だらけにならない）',ar.slice(0,mi+1).every(v=>v>0),ar);
  chk('V1c お試しデータ：入金予定日を過ぎた請求書が1件・ほかの前の月は入金済み',sd.invoices.filter(i=>!i.paid&&i.due<TD).length===1&&sd.invoices.filter(i=>i.paid).length>=2&&sd.invoices.every(i=>!i.paid||i.paid<=TD));
  await p.click('nav [data-v="rec"]');chk('V1e お試しデータ：記録の現場は今月の現場（前の月の現場ではない）',/^(A邸|Bビル|C邸)/.test(await txt(p,'#siteChips .chip.sel')),await txt(p,'#siteChips .chip.sel'));
  chk('V1d ホームに期日超過が出る',await p.evaluate(()=>document.querySelector('#hmUnpaid').classList.contains('late')));}}
for(const v of ['rec','sum','inv','exp','set']){await p.click((v==='set'?'#setBtn':'nav [data-v="'+v+'"]'));await p.waitForTimeout(120);
  const w=await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);if(!w)chk('V2 横にはみ出さない '+v,false);}
await p.click('nav [data-v="inv"]');await p.click('#isDoc');await p.click('#newEst');
chk('V3 見積書の入力画面も横にはみ出さない',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
const small=await p.evaluate(()=>[...document.querySelectorAll('#v-inv button, #v-rec .cd, #v-rec .hm-t')].filter(b=>b.offsetParent&&b.getBoundingClientRect().height<48).map(b=>b.id||b.className||b.textContent.slice(0,10)));
chk('V4 押せるものは高さ48px以上',small.length===0,small);
await c.close();

console.log('errors',JSON.stringify(errs));
console.log('TOTAL',ok,'OK',ng,'NG');
await b.close();})();
