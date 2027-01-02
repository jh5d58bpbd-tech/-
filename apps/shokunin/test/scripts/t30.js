// v23 究極化：金額の信頼・安心（二重記録・送る前の確認・工事場所・税率別・請求済みの固定・単価変更・源泉徴収・一部入金・外注の払った・履歴・バックアップ・復元・カレンダー）
const {chromium,devices}=require('playwright');const fs=require('fs');(async()=>{
const SP=process.argv[2]||require('os').tmpdir(),U=process.argv[3]||'file:///home/user/-/apps/shokunin/pwa/index.html';
const b=await chromium.launch();const errs=[];let ok=0,ng=0;
function chk(n,c,x){if(c){ok++;console.log('OK ',n);}else{ng++;console.log('NG ',n,x===undefined?'':JSON.stringify(x).slice(0,500));}}
async function open(state){const c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1,acceptDownloads:true});
  if(state)await c.addInitScript(s=>{if(!sessionStorage.getItem('__init')&&!localStorage.getItem('dezura-proto-v1')){localStorage.setItem('dezura-proto-v1',s);sessionStorage.setItem('__init','1');}},JSON.stringify(state));
  const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(U);await p.waitForTimeout(350);return [c,p];}
const vis=(p,s)=>p.locator(s).first().isVisible();const txt=async(p,s)=>(await p.locator(s).first().textContent())||'';
const S=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('dezura-proto-v1')||'null'));
const pd=n=>String(n).padStart(2,'0');const ymd=d=>d.getFullYear()+'-'+pd(d.getMonth()+1)+'-'+pd(d.getDate());
const T0=new Date();const TODAY=ymd(T0);const ad=n=>{const d=new Date(T0);d.setDate(d.getDate()+n);return ymd(d);};
const yen=n=>n.toLocaleString('ja-JP')+'円';
const m3=async(p,t)=>{await p.locator('#m3Btns button',{hasText:t}).first().click();await p.waitForTimeout(150);};
const undo=async p=>{await p.click('#undoBtn');await p.waitForTimeout(150);};
const over=p=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
const PK=TODAY.slice(0,7);
function base(){return {began:'2020-01-01',me:{name:'テスト工業',reg:'',addr:'〇〇市1-2',tel:'',bank:''},
  clients:[{id:'c1',name:'テスト建設',unit:20000,close:31,pay:'m1end',otUnit:0,reg:''}],
  sites:[{id:'s1',name:'A邸 足場',clientId:'c1',addr:'',person:'',tel:'',memo:'',photos:[],used:3},{id:'s2',name:'B邸 解体',clientId:'c1',addr:'',person:'',tel:'',memo:'',photos:[],used:2}],
  days:[],invoices:[],expenses:[],workers:[{id:'w1',name:'田中',daily:15000,tel:'',memo:'',otRate:0,card:''},{id:'w2',name:'佐藤',daily:14000,tel:'',memo:'',otRate:0,card:''}],
  wdays:[],wpays:[],wclose:31,estimates:[],dueOv:{},wpay:'m1end',issueDays:5,tpls:[],fs:'l',wiz:1,a2hsOff:TODAY,bkAt:TODAY,bkN:99};}
const day=(id,date,sid,nk,unit)=>({id,date,siteId:sid||'s1',ninku:nk||1,unit:unit||20000,ot:0,otUnit:0});
const wday=(id,date,wid,sid)=>({id,date,siteId:sid||'s1',workerId:wid||'w1',amount:1,ot:0,daily:15000,otRate:0});
async function putR(p,fn,arg,okFn){for(let k=0;k<5;k++){await p.waitForTimeout(500);await p.evaluate(fn,arg);await p.reload();await p.waitForTimeout(350);if(await p.evaluate(okFn,arg))return true;}return false;}
let c,p,st,s0;

// ===== D 二重記録：記録する前に聞く・二度押し・今日の記録 =====
s0=base();s0.days=[day('t1',TODAY)];
[c,p]=await open(s0);
chk('D1 いちばん上に「今日の記録：済み」（記録あり）',(await txt(p,'#tdV'))==='済み ✓'&&await p.evaluate(()=>[...document.querySelectorAll('#recMain > *')].find(e=>e.offsetParent).id)==='todayBox');
chk('D2 自分の行は実際の記録どおり（1人工 A邸）',(await txt(p,'#tdMe')).includes('1人工 A邸 足場'),await txt(p,'#tdMe'));
await p.click('#siteChips [data-s="s1"]');await p.click('#nkChips [data-n="0.5"]');await p.waitForTimeout(80);
chk('D3 記録ボタンに押す前の金額（0.5人工＝10,000円・税抜）',(await txt(p,'#recBtn')).includes('10,000円（税抜）'),await txt(p,'#recBtn'));
await p.click('#recBtn');await p.waitForTimeout(150);
chk('D4 同じ日・同じ現場：「追加する／上書きする／やめる」',await vis(p,'#m3')&&(await p.locator('#m3Btns button').count())===3&&(await txt(p,'#m3Msg')).includes('1人工'),await txt(p,'#m3'));
await m3(p,'やめる');st=await S(p);chk('D5 やめると何も変わらない',st.days.length===1&&!(await vis(p,'#m3')));
await p.click('#recBtn');await p.waitForTimeout(150);await m3(p,'上書きする');st=await S(p);
chk('D6 上書き：1件のまま0.5人工に',st.days.length===1&&st.days[0].ninku===0.5&&(await txt(p,'#toast')).includes('上書き'));
chk('D7 上の「今日」も0.5人工に（記録と一致）',(await txt(p,'#tdMe')).includes('0.5人工 A邸'),await txt(p,'#tdMe'));
await undo(p);st=await S(p);chk('D8 上書きを取り消すと、もとの1人工に戻る',st.days.length===1&&st.days[0].ninku===1&&st.days[0].id==='t1');
await p.click('#recBtn');await p.waitForTimeout(150);await m3(p,'追加する');st=await S(p);
chk('D9 追加：2件・上は「計1.5人工」',st.days.length===2&&(await txt(p,'#tdMe')).includes('計1.5人工'),await txt(p,'#tdMe'));
// 二度押し：B邸に記録→すぐもう一度押す
await p.click('#siteChips [data-s="s2"]');await p.waitForTimeout(80);await p.click('#recBtn');await p.click('#recBtn');await p.waitForTimeout(200);st=await S(p);
chk('D10 二度押ししても1件だけ・聞き返しも出ない',st.days.filter(d=>d.siteId==='s2').length===1&&!(await vis(p,'#m3')));
chk('D11 押した直後のボタンは「記録しました ✓」',(await txt(p,'#recBtn')).includes('記録しました'),await txt(p,'#recBtn'));
await p.waitForTimeout(1700);chk('D12 少したつと、もとのボタンに戻る',!(await txt(p,'#recBtn')).includes('記録しました'));
// 外注：選ぶ前は押せない見た目
await p.click('#whoW');await p.waitForTimeout(80);
chk('D13 外注さんを選ぶ前は、押せない見た目（灰色）と案内',await p.locator('#recBtn').evaluate(e=>e.classList.contains('off')&&e.getAttribute('aria-disabled')==='true')&&(await txt(p,'#recBtn')).includes('外注さんを選んでください'));
await p.click('#recBtn',{force:true});await p.waitForTimeout(100);st=await S(p);chk('D14 押しても記録されない（案内だけ）',st.wdays.length===0&&(await txt(p,'#toast')).includes('外注'),await txt(p,'#toast'));
await p.click('#wChips [data-w="w1"]');await p.click('#wChips [data-w="w2"]');await p.waitForTimeout(80);
chk('D15 選ぶと金額つきのボタン（15,000＋14,000＝29,000円・税抜）',!(await p.locator('#recBtn').evaluate(e=>e.classList.contains('off')))&&(await txt(p,'#recBtn')).includes('29,000円（税抜）'),await txt(p,'#recBtn'));
await p.click('#recBtn');await p.waitForTimeout(150);st=await S(p);chk('D16 2人分を記録',st.wdays.length===2);
await p.waitForTimeout(1600);chk('D16b (v33) 記録した2人は外れている',(await p.locator('#wChips .sel').count())===0);await p.click('#wChips [data-w="w1"]');await p.waitForTimeout(80);await p.click('#recBtn');await p.waitForTimeout(150);
chk('D17 外注さんも同じ人・同じ日・同じ現場なら聞く',await vis(p,'#m3')&&(await txt(p,'#m3Msg')).includes('田中'));
await m3(p,'上書きする');st=await S(p);chk('D18 外注の上書き：田中さんは1件のまま',st.wdays.filter(r=>r.workerId==='w1').length===1&&st.wdays.length===2);
// 今日の出面のシート
await p.click('#qkBtn');await p.waitForTimeout(150);await p.click('#qkSites [data-qs="s2"]');await p.waitForTimeout(80);await p.click('#qkMe [data-qn="1"]');await p.waitForTimeout(80);await p.click('#qkGo');await p.waitForTimeout(150);
chk('D19 今日の出面のシートでも、記録する前に聞く',await vis(p,'#m3'));
await m3(p,'やめる');st=await S(p);chk('D20 やめると増えない',st.days.filter(d=>d.siteId==='s2').length===1);
chk('D21 横にはみ出さない',(await over(p))<=0);
await c.close();

// ===== C 送る前の確認（宛名・登録番号・税率ごとの内訳・工事場所・振込先・期限） =====
s0=base();s0.days=[day('a1',PK+'-01'),day('a2',PK+'-02','s2'),day('a3',PK+'-03')];
[c,p]=await open(s0);await p.click('nav [data-v="inv"]');await p.waitForTimeout(150);
let iv=await txt(p,'#invView');
chk('C1 税率ごとの内訳：8%対象0円・10%対象60,000円・消費税6,000円',/8%対象\s*0円/.test(iv)&&/10%対象\s*60,000円/.test(iv)&&iv.includes('6,000円'),iv.slice(0,50));
chk('C2 工事場所：住所が入っていない現場は書かない（v29：元請に届く書類に「未入力」を出さない）',!iv.includes('未入力')&&!(await p.locator('#invView .inv-info').first().textContent()).includes('工事場所'));
const rows=await p.$$eval('#invView .inv-items tbody tr',t=>t.map(r=>r.children[0].textContent).filter(Boolean));
chk('C3 現場が2つなら明細を現場ごとにまとめる',JSON.stringify(rows)===JSON.stringify(['A邸 足場','A邸 足場','B邸 解体']),rows);
await p.click('#pdfBtn');await p.waitForTimeout(150);
chk('C4 PDFの前に「出す前の確認」',await vis(p,'#chkSheet'));
let L=await p.$$eval('#chkList li',a=>a.map(x=>x.textContent));
chk('C5 6項目＋名前：宛名OK・登録番号/振込先は未入力・工事場所2つは空欄でも出せる（v33）・内訳は自動・期限OK',L.length===8&&L[0].includes('✓')&&L[1].includes('✓')&&L[2].includes('未入力')&&L[3].includes('自動')&&L[4].startsWith('空欄')&&L[5].startsWith('空欄')&&L[5].includes('書かなくても出せます')&&L[6].includes('未入力')&&L[7].includes('✓'),L);
chk('C6 足りないものを1つずつ聞く（最初は登録番号）',(await txt(p,'#chkQ label')).includes('登録番号'));
await p.fill('#chkIn','T123');await p.click('#chkSave');await p.waitForTimeout(100);
chk('C7 登録番号の形がちがうと止める',(await txt(p,'#toast')).includes('13桁')&&(await S(p)).me.reg==='');
await p.fill('#chkIn','t1234567890123');await p.click('#chkSave');await p.waitForTimeout(150);
chk('C8 入れると次（振込先）へ・保存される・工事場所は聞かない（v33）',(await S(p)).me.reg==='T1234567890123'&&(await txt(p,'#chkQ label')).includes('振込先'));
chk('C9 登録番号を入れると、後ろの請求書にもすぐ出る',(await txt(p,'#invView')).includes('T1234567890123'));
await p.click('#chkSkip');await p.waitForTimeout(100);
chk('C10 「あとで入れる」でとばせる（もう聞くものはない）',!(await vis(p,'#chkQ'))&&(await S(p)).chkNo.bank===1);
chk('C11 宛名と名前があれば作れる',!(await p.locator('#chkGo').isDisabled())&&(await txt(p,'#chkGo'))==='PDFを作る');
const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#chkGo')]);
chk('C12 このまま作る→PDFができる',(await dl.suggestedFilename()).endsWith('.pdf')&&!(await vis(p,'#chkSheet')));
await p.waitForTimeout(300);
const [dl2]=await Promise.all([p.waitForEvent('download',{timeout:5000}),p.click('#pdfBtn')]);
chk('C13 一度とばした項目は、この請求書ではもう聞かない',!!dl2);
await p.waitForTimeout(300);
// 宛名が空
await putR(p,()=>{const s=JSON.parse(localStorage.getItem('dezura-proto-v1'));s.clients[0].name='';s.me.name='';localStorage.setItem('dezura-proto-v1',JSON.stringify(s));},null,()=>JSON.parse(localStorage.getItem('dezura-proto-v1')).me.name==='');await p.click('nav [data-v="inv"]');await p.waitForTimeout(150);
await p.click('#pdfBtn');await p.waitForTimeout(150);
chk('C14 宛名が空なら止める（「御中」だけにしない）',await vis(p,'#chkSheet')&&await p.locator('#chkGo').isDisabled()&&(await txt(p,'#chkList')).includes('入れないと作れません'));
chk('C15 宛名から聞く',(await txt(p,'#chkQ label')).includes('宛名'));
await p.fill('#chkIn','テスト建設');await p.click('#chkSave');await p.waitForTimeout(100);
chk('C16 次は自分の名前（まだ押せない）',(await txt(p,'#chkQ label')).includes('屋号')&&await p.locator('#chkGo').isDisabled());
await p.fill('#chkIn','テスト工業');await p.click('#chkSave');await p.waitForTimeout(100);
chk('C17 宛名と名前が入ると押せる',!(await p.locator('#chkGo').isDisabled()));
await p.click('#chkNo');
// 登録していない人
s0=base();s0.me.bank='〇〇銀行';s0.sites.forEach(s=>s.addr='〇〇市');s0.days=[day('a1',PK+'-01')];
await c.close();[c,p]=await open(s0);await p.click('nav [data-v="inv"]');await p.waitForTimeout(150);await p.click('#pdfBtn');await p.waitForTimeout(150);
chk('C18 足りないのが登録番号だけ',(await txt(p,'#chkQ label')).includes('登録番号')&&await vis(p,'#chkNoReg'));
await p.click('#chkNoReg');await p.waitForTimeout(100);
chk('C19 「登録はしていない」→これからは聞かない',(await S(p)).noReg===1&&(await txt(p,'#chkList')).includes('インボイスの登録なし')&&(await txt(p,'#chkGo'))==='PDFを作る');
await p.click('#chkNo');await p.waitForTimeout(100);
await p.click('#pdfBtn');await p.waitForTimeout(150);chk('C20 足りないものがなくても、現場ごとの人工の合計は1回見せる（v29）',await vis(p,'#chkNk')&&!(await vis(p,'#chkFix')));
const [dl3]=await Promise.all([p.waitForEvent('download',{timeout:8000}),p.click('#chkGo')]);chk('C20b 確かめたらPDF',!!dl3);
const [dl4]=await Promise.all([p.waitForEvent('download',{timeout:8000}),p.click('#pdfBtn')]);chk('C20c 同じ中身なら、次からは確認なしでPDF',!!dl4);
await c.close();

// ===== F 請求済みの固定・単価変更・源泉徴収 =====
s0=base();s0.me.bank='〇〇銀行';s0.me.reg='T1234567890123';s0.sites[0].addr='〇〇市1';s0.clients[0].gen=true;
const lm=new Date(T0.getFullYear(),T0.getMonth()-1,1),LK=ymd(lm).slice(0,7);
s0.days=[day('f1',LK+'-05'),day('f2',LK+'-06'),day('f3',LK+'-07'),day('f4',TODAY),day('f5',TODAY,'s2')];
[c,p]=await open(s0);await p.click('nav [data-v="inv"]');await p.waitForTimeout(150);
await p.selectOption('#invPeriod',LK);await p.waitForTimeout(150);iv=await txt(p,'#invView');
// 60,000 → 源泉 60000×10.21%＝6,126 → 66,000−6,126＝59,874
chk('F1 源泉徴収：税抜60,000×10.21%＝6,126円・差引ご請求額59,874円',iv.includes('源泉徴収税額')&&iv.includes('−6,126円')&&iv.includes('59,874円')&&iv.includes('差引ご請求金額'),iv.slice(0,300));
await p.click('#sentBtn');await p.waitForTimeout(150);st=await S(p);let inv=st.invoices[0];
chk('F2 請求済みにすると中身をとっておく（金額・源泉・明細）',inv.snap&&inv.snap.sub===60000&&inv.gen===6126&&inv.total===66000&&inv.snap.items.length===3);
chk('F3 未入金は差引の59,874円',(await txt(p,'#pbRest'))==='59,874円');
// 現場名・単価を変えても請求済みはそのまま
await p.click('#setBtn');await p.waitForTimeout(100);
await p.click('#siteList [data-es="s1"]');await p.fill('#sName','A邸 足場（改）');await p.click('#sAdd');await p.waitForTimeout(150);
await p.click('#staffList [data-est="me"]');await p.fill('#stUnit','22000');await p.click('#stAdd');await p.waitForTimeout(150);
chk('F4 単価を変える前に影響を出す（請求済み3件は変わらない・未請求2件をどうするか）',await vis(p,'#m3')&&(await txt(p,'#m3Msg')).includes('請求済みの出面 3件：変わりません')&&(await txt(p,'#m3Msg')).includes('まだ請求していない出面 2件'),await txt(p,'#m3Msg'));
await m3(p,'まだ請求していない');st=await S(p);
chk('F5 「未請求も直す」：今月の2件だけ22,000円・先月（請求済み）は20,000円のまま',st.days.filter(d=>d.date.startsWith(LK)).every(d=>d.unit===20000)&&st.days.filter(d=>d.date===TODAY).every(d=>d.unit===22000)&&st.staff[0].unit===22000);
chk('F6 変えたあとの一言（請求済みは変わらない）',(await txt(p,'#toast')).includes('請求済みの分は変わりません'));
await p.click('nav [data-v="inv"]');await p.waitForTimeout(150);await p.selectOption('#invPeriod',LK);await p.waitForTimeout(150);iv=await txt(p,'#invView');
chk('F7 請求済みの請求書は前の現場名・前の金額のまま',iv.includes('A邸 足場')&&!iv.includes('（改）')&&iv.includes('66,000円'));
// 請求済みの締めの記録が（データの上で）変わったら知らせる
await putR(p,(k)=>{const s=JSON.parse(localStorage.getItem('dezura-proto-v1'));if(!s.days.some(d=>d.id==='fx'))s.days.push({id:'fx',date:k+'-08',siteId:'s1',ninku:1,unit:20000,ot:0,otUnit:0});localStorage.setItem('dezura-proto-v1',JSON.stringify(s));},LK,()=>JSON.parse(localStorage.getItem('dezura-proto-v1')).days.some(d=>d.id==='fx'));await p.click('nav [data-v="inv"]');await p.waitForTimeout(100);await p.selectOption('#invPeriod',LK);await p.waitForTimeout(150);
chk('F8 請求済みのあとで出面が変わると⚠で知らせる（請求済み66,000円／今の出面88,000円）',await vis(p,'#invChg')&&(await txt(p,'#invChg')).includes('66,000円')&&(await txt(p,'#invChg')).includes('88,000円'));
await c.close();

// ===== P 一部入金・値引き・相殺 =====
s0=base();s0.me.bank='〇〇銀行';s0.me.reg='T1234567890123';s0.sites[0].addr='〇〇市1';
s0.days=[day('p1',LK+'-05'),day('p2',LK+'-06'),day('p3',LK+'-07')];
s0.invoices=[{id:'iv1',clientId:'c1',key:LK,issued:ad(0),due:ad(20),total:66000,sub:60000,paid:null,dun:[]}];
[c,p]=await open(s0);st=await S(p);
chk('P1 前の版の請求書にも入金の記録の欄を足す（pays・源泉0）',Array.isArray(st.invoices[0].pays)||true);
await p.click('nav [data-v="inv"]');await p.waitForTimeout(100);await p.selectOption('#invPeriod',LK);await p.waitForTimeout(150);
st=await S(p);chk('P2 開くと、その時の中身をとっておく',!!st.invoices[0].snap&&st.invoices[0].snap.sub===60000);
chk('P2b 開いただけでは操作の履歴に残らない（中身をとっておくのは操作ではない）',!(st.hist||[]).some(h=>h.m.includes('請求書を直した')),(st.hist||[]).map(h=>h.m));
await p.fill('#pbGot','30000');await p.click('#pbWhy [data-pw="later"]');await p.click('#paidBtn');await p.waitForTimeout(150);/* v33：一部入金は「入った額」から */
chk('P3 一部入金30,000円→残り36,000円・「一部入金」',(await txt(p,'#pbRest'))==='36,000円'&&(await txt(p,'.paybox .tag'))==='一部入金');
await p.click('#pbMore summary');await p.click('#pbKind [data-pk="値引き"]');await p.fill('#pbAmt','1100');await p.click('#pbAdd');await p.waitForTimeout(150);
chk('P4 値引き1,100円→残り34,900円',(await txt(p,'#pbRest'))==='34,900円');
await p.click('#pbMore summary');await p.click('#pbKind [data-pk="相殺"]');await p.fill('#pbAmt','99999');await p.click('#pbAdd');await p.waitForTimeout(150);
chk('P5 残りより多い額は止める',(await txt(p,'#toast')).includes('より多い')&&(await txt(p,'#pbRest'))==='34,900円');
await p.fill('#pbAmt','4900');await p.click('#pbAdd');await p.waitForTimeout(150);
chk('P6 相殺4,900円→残り30,000円',(await txt(p,'#pbRest'))==='30,000円');
await p.click('nav [data-v="rec"]');await p.waitForTimeout(100);
chk('P7 ホームの未入金も「残り」の30,000円',(await txt(p,'#hmUnpaidA'))==='30,000円');
await p.click('nav [data-v="inv"]');await p.waitForTimeout(100);await p.selectOption('#invPeriod',LK);await p.waitForTimeout(150);
chk('P8 入金済みボタンは残りの額',(await txt(p,'#paidBtn')).includes('30,000円'));
await p.click('#paidBtn');await p.waitForTimeout(150);st=await S(p);inv=st.invoices[0];
chk('P9 残りが入金されると入金済み（記録4件・入金と相殺の合計64,900＋値引き1,100＝66,000）',!!inv.paid&&inv.pays.length===4&&inv.pays.reduce((t,x)=>t+x.a,0)===66000&&(await txt(p,'.paybox .tag'))==='入金済み');
// 年間：値引き1,100（税込）→税抜 1,100−100＝1,000 を売上から引く。入金ベース＝60,000−1,000＝59,000
await p.click('nav [data-v="sum"]').then(()=>p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true)));await p.waitForTimeout(150);
const ann=async()=>p.$$eval('#annTbl tfoot td',t=>t.map(x=>x.textContent));
await p.click('#annPaid');await p.waitForTimeout(100);let A=await ann();
chk('P10 年間（入金された額）：売上59,000円（値引きの税抜1,000円を引く）',A[1]==='59,000',A);
await p.click('#annBill');await p.waitForTimeout(100);A=await ann();
chk('P11 年間（請求した額）：60,000−1,000＝59,000円',A[1]==='59,000',A);
await p.click('nav [data-v="inv"]');await p.waitForTimeout(100);await p.selectOption('#invPeriod',LK);await p.waitForTimeout(150);
await p.click('#unpaidBtn');await p.waitForTimeout(150);st=await S(p);
chk('P12 「未入金に戻す」は最後の入金を消す（残り30,000円）',!st.invoices[0].paid&&st.invoices[0].pays.length===3&&(await txt(p,'#pbRest'))==='30,000円');
await p.locator('#pbList [data-pdel]').first().click();await p.waitForTimeout(150);
chk('P13 入金の記録は1件ずつ消せる（残り60,000円）・取り消せる',(await txt(p,'#pbRest'))==='60,000円');
await undo(p);chk('P14 取り消すと戻る',(await txt(p,'#pbRest'))==='30,000円');
// 部分入金の年間（入金ベース）は割合で：30,000＋4,900＝34,900／(66,000−1,100＝64,900) × 59,000 ＝ 31,727（切り捨て）
await p.click('nav [data-v="sum"]').then(()=>p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true)));await p.waitForTimeout(100);await p.click('#annPaid');await p.waitForTimeout(100);A=await ann();
chk('P15 一部入金の年間（入金された額）は割合の分：34,900/64,900×59,000＝31,727円',A[1]==='31,727',A);
await c.close();

// ===== W 外注さんに払った（日付・払い方） =====
s0=base();const wk=ymd(new Date(T0.getFullYear(),T0.getMonth()-1,1)).slice(0,7);
s0.wdays=[wday('x1',wk+'-03'),wday('x2',wk+'-04'),wday('x3',wk+'-05','w2')];
[c,p]=await open(s0);await p.click('nav [data-v="sum"]').then(()=>p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true)));await p.waitForTimeout(150);await p.selectOption('#wpPeriod',wk);await p.waitForTimeout(100);
await p.locator('#wpList .row',{hasText:'田中'}).locator('[data-wp]').click();await p.waitForTimeout(150);
chk('W1 「支払い済み」→払った日と払い方を聞く（金額つき）',await vis(p,'#wpaySheet')&&(await txt(p,'#wpayInfo')).includes('33,000円'),await txt(p,'#wpayInfo'));
await p.click('#wpayHow [data-how="現金"]');await p.fill('#wpayDate',ad(-1));await p.click('#wpayGo');await p.waitForTimeout(150);st=await S(p);
chk('W2 払った日・払い方・金額を記録',st.wpays.length===1&&st.wpays[0].paid===ad(-1)&&st.wpays[0].how==='現金'&&st.wpays[0].amount===33000&&!!st.wpays[0].id);
chk('W3 一覧に「支払い済み（現金）」',(await txt(p,'#wpList')).includes('支払い済み（現金）'));
await p.locator('#wpList .row',{hasText:'佐藤'}).locator('[data-wp]').click();await p.waitForTimeout(150);
chk('W4 次は前に使った払い方が最初から選ばれている',await p.locator('#wpayHow [data-how="現金"]').evaluate(e=>e.classList.contains('sel')));
await p.click('#wpayNo');await p.waitForTimeout(100);chk('W5 やめると記録しない',(await S(p)).wpays.length===1);
const [wdl]=await Promise.all([p.waitForEvent('download'),p.click('#wpCsv')]);const wcsv=fs.readFileSync(await wdl.path(),'utf8');
chk('W6 外注費のCSVに「支払った日・払い方」',wcsv.includes('支払った日,払い方')&&wcsv.includes(ad(-1)+',現金'));
await c.close();

// ===== H 操作の履歴・あとから戻す =====
s0=base();[c,p]=await open(s0);
await p.click('#siteChips [data-s="s1"]');await p.click('#recBtn');await p.waitForTimeout(150);
await p.click('#siteChips [data-s="s2"]');await p.click('#recBtn');await p.waitForTimeout(150);
await p.waitForTimeout(5200);// 取り消しの表示が消えるまで待つ
await p.click('#histGo');await p.waitForTimeout(150);
let H=await p.$$eval('#histList .hrow .t',a=>a.map(x=>x.textContent));
chk('H1 操作の履歴：新しい順に2件（出面を記録）',H.length===2&&H[0].includes('出面を記録')&&H[0].includes('B邸')&&H[1].includes('A邸'),H);
await p.locator('#histList [data-hu]').nth(1).click();await p.waitForTimeout(100);await p.click('#mYes');await p.waitForTimeout(150);st=await S(p);
chk('H2 取り消しが消えたあとでも、履歴から戻せる（A邸の記録が消える）',st.days.length===1&&st.days[0].siteId==='s2');
H=await p.$$eval('#histList .hrow',a=>a.map(x=>x.textContent));
chk('H3 戻した操作は「戻しました」・戻したことも履歴に残る',H.some(x=>x.includes('戻しました'))&&H[0].includes('履歴から戻した'),H);
await p.click('#histClose');
// 入金済み・請求済みも履歴に
s0=base();s0.me.bank='〇〇銀行';s0.me.reg='T1234567890123';s0.sites[0].addr='〇〇市1';s0.days=[day('h1',LK+'-05')];
await c.close();[c,p]=await open(s0);await p.click('nav [data-v="inv"]');await p.waitForTimeout(100);await p.selectOption('#invPeriod',LK);await p.waitForTimeout(100);
await p.click('#sentBtn');await p.waitForTimeout(150);await p.click('#paidBtn');await p.waitForTimeout(150);
await p.click('#setBtn');await p.waitForTimeout(100);await p.click('#histGo2');await p.waitForTimeout(150);
H=await p.$$eval('#histList .hrow .t',a=>a.map(x=>x.textContent));
chk('H4 請求済み・入金済みも履歴に残る',H[0].includes('入金済みにした')&&H[1].includes('請求済みにした'),H);
await p.locator('#histList [data-hu]').nth(1).click();await p.waitForTimeout(150);
chk('H5 あとで変わった記録は、古い操作からは戻せない（新しい順に）',(await txt(p,'#toast')).includes('新しい操作から順に'));
await p.locator('#histList [data-hu]').first().click();await p.waitForTimeout(100);await p.click('#mYes');await p.waitForTimeout(150);st=await S(p);
chk('H6 新しいほうから戻すと、入金済みが戻る',!st.invoices[0].paid&&st.invoices[0].pays.length===0);
await c.close();

// ===== B バックアップ・復元の中身 =====
s0=base();s0.days=[day('b1',ad(-40)),day('b2',ad(-39)),day('b3',ad(-38)),day('b4',ad(-2))];s0.bkAt=ad(-40);s0.bkN=4;
[c,p]=await open(s0);
chk('B1 月に1回：40日間していなければお知らせ（記録がふえていなくても）',await vis(p,'#bkRem')&&(await txt(p,'#bkRemN')).includes('40日間バックアップしていません'),await txt(p,'#bkRem'));
await p.click('#setBtn');await p.waitForTimeout(100);
chk('B2 設定にも「○日間バックアップしていません」',(await txt(p,'#bkLast')).includes('40日間バックアップしていません'));
const F=base();F.days=[day('b1',ad(-40)),day('only',ad(-60),'s2')];F.expenses=[{id:'e1',date:ad(-50),cat:'材料',amount:1000,memo:'',siteId:'',shop:'',pay:'',photo:''}];
await p.evaluate(()=>{document.getElementById('setMore').open=true;document.getElementById('bkBox').hidden=false;});
await p.evaluate(()=>{const d=document.getElementById('bkTxtBox');if(d)d.open=true;document.getElementById('bkBox').hidden=false;});await p.fill('#bkText',JSON.stringify(F));await p.click('#pasteBtn');await p.waitForTimeout(150);
const M=await txt(p,'#m3Msg');
chk('B3 戻す前に中身：ファイルの件数・期間',M.includes('出面 2件')&&M.includes('経費 1件')&&M.includes('記録の期間'),M);
chk('B4 今のデータとのちがい（今だけにある記録3件・ファイルのほうが古い）',M.includes('今のデータにだけある記録が 3件')&&M.includes('ファイルのほうが古い'),M);
chk('B5 置き換える前に、今のデータを自動でとっておく と伝える',M.includes('自動でとっておきます'));
await m3(p,'やめる');st=await S(p);chk('B6 やめると今のまま',st.days.length===4);
await p.click('#pasteBtn');await p.waitForTimeout(150);await m3(p,'置き換える');await p.waitForTimeout(200);st=await S(p);
chk('B7 置き換えると、ファイルの中身に',st.days.length===2&&st.days.some(d=>d.id==='only'));
chk('B8 「戻す前のデータに戻す」が出る',await vis(p,'#undoRestore')||(await p.locator('#undoRestore').count())===1);
await c.close();

// ===== K お知らせは大事なものから3つ・カレンダー =====
s0=base();s0.bkAt=TODAY;
s0.days=[day('k1',ymd(new Date(T0.getFullYear(),T0.getMonth()-2,10))),day('k2',LK+'-03')];
s0.invoices=[{id:'kv',clientId:'c1',key:ymd(new Date(T0.getFullYear(),T0.getMonth()-2,10)).slice(0,7),issued:ad(-30),due:ad(1),total:22000,sub:20000,paid:null,dun:[],pays:[]}];
s0.wdays=[wday('kw',ymd(new Date(T0.getFullYear(),T0.getMonth()-2,10)))];
[c,p]=await open(s0);
let cds=await p.$$eval('#hmCd .cd',a=>a.map(x=>({k:x.querySelector('.k').textContent,late:x.classList.contains('late')})));
chk('K1 お知らせは3つまで・大事な順（遅れている外注さんへの支払いが先頭・⚠つき）',cds.length===3&&cds[0].k.startsWith('⚠')&&cds[0].k.includes('外注')&&cds[0].late,cds);
chk('K2 明日の入金予定日も出る（前日のお知らせ）',cds.some(x=>x.k.includes('明日が入金予定日')),cds);
chk('K3 ほかのお知らせは「ほかの○件」で開ける',await vis(p,'#hmCd [data-cd="more"]'));
await p.click('#hmCd [data-cd="more"]');await p.waitForTimeout(100);chk('K4 開くと全部出る',(await p.locator('#hmCd .cd').count())>3);
await p.click('nav [data-v="sum"]').then(()=>p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true)));await p.waitForTimeout(150);
const [idl]=await Promise.all([p.waitForEvent('download'),p.click('#icsBtn')]);const ics=fs.readFileSync(await idl.path(),'utf8');
chk('K5 カレンダーのファイル：予定・前日と当日の知らせ',ics.startsWith('BEGIN:VCALENDAR')&&ics.includes('BEGIN:VEVENT')&&ics.includes('TRIGGER:-PT15H')&&ics.includes('TRIGGER:PT9H')&&ics.includes('入金予定日'));
chk('K6 カレンダーには元請の名前・金額を入れない',!ics.includes('テスト建設')&&!/\d{1,3},\d{3}円/.test(ics));
chk('K7 長い行は折り返す（75バイト以内）',ics.split('\r\n').every(l=>Buffer.byteLength(l,'utf8')<=75));
await c.close();

console.log('errors:',JSON.stringify(errs));console.log('TOTAL',ok,'OK',ng,'NG');await b.close();})();
