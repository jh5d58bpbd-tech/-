// 疲れた夜に3タップ以内で終わるか（実際に押した回数を数える）
const {chromium,devices}=require('playwright');(async()=>{
const U='file:///home/user/-/apps/shokunin/pwa/index.html';const b=await chromium.launch();const errs=[];let ok=0,ng=0;
function chk(n,c,x){if(c){ok++;console.log('OK ',n);}else{ng++;console.log('NG ',n,x===undefined?'':JSON.stringify(x).slice(0,400));}}
const pd=n=>String(n).padStart(2,'0'),ymd=d=>d.getFullYear()+'-'+pd(d.getMonth()+1)+'-'+pd(d.getDate());const T=new Date(),TODAY=ymd(T),Y1=ymd(new Date(T.getTime()-864e5));
const s0={me:{name:'テスト工業',reg:'',addr:'',tel:'',bank:''},clients:[{id:'c1',name:'テスト建設',unit:20000,close:31,pay:'m1end',otUnit:0,reg:''}],
  sites:[{id:'s1',name:'A邸',clientId:'c1',addr:'',person:'',tel:'',memo:'',photos:[],used:3},{id:'s2',name:'B邸',clientId:'c1',addr:'',person:'',tel:'',memo:'',photos:[],used:2}],
  days:[{id:'y1',date:Y1,siteId:'s1',ninku:1,unit:20000,ot:0,otUnit:0}],invoices:[],expenses:[],workers:[{id:'w1',name:'田中',daily:15000,tel:'',memo:'',otRate:0,card:''}],
  wdays:[{id:'yw',date:Y1,siteId:'s1',workerId:'w1',amount:1,ot:0,daily:15000,otRate:0}],wpays:[],wclose:31,estimates:[],dueOv:{},wpay:'m1end',issueDays:5,tpls:[],fs:'l',wiz:1,a2hsOff:TODAY,bkAt:TODAY,bkN:99,v23:1};
async function open(){const c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1});await c.addInitScript(s=>{if(!sessionStorage.getItem('__init')&&!localStorage.getItem('dezura-proto-v1')){localStorage.setItem('dezura-proto-v1',s);sessionStorage.setItem('__init','1');}},JSON.stringify(s0));
  const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(U);await p.waitForTimeout(300);let taps=0;const tap=async(sel,o)=>{await p.click(sel,o);taps++;await p.waitForTimeout(150);};return {c,p,tap,n:()=>taps};}
const S=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('dezura-proto-v1')));
// A 昨日と同じ（自分＋外注さん）
let o=await open();
chk('T1 開いた画面のいちばん上で「今日の記録：まだ」が分かる',(await o.p.textContent('#tdV'))==='まだ');
chk('T2 「前回と同じで、すぐ記録」に中身が出ている',await o.p.locator('#qk1').isVisible()&&(await o.p.textContent('#qk1S')).includes('A邸'),await o.p.textContent('#qk1S'));
await o.tap('#qk1');let st=await S(o.p);
chk('T3 昨日と同じなら1タップで、自分と外注さんの両方が記録される（'+o.n()+'タップ）',o.n()===1&&st.days.filter(d=>d.date===TODAY).length===1&&st.wdays.filter(d=>d.date===TODAY).length===1);
chk('T4 押したあと「今日の記録：済み」',(await o.p.textContent('#tdV')).includes('済み'));
await o.c.close();
// B 現場だけ変える
o=await open();await o.tap('#qkBtn');await o.tap('#qkSites [data-qs="s2"]');await o.tap('#qkGo');st=await S(o.p);
chk('T5 現場を変えても3タップ（今日の出面→現場→記録）',o.n()===3&&st.days.some(d=>d.date===TODAY&&d.siteId==='s2'));
await o.c.close();
// C 経費（金額を入れて追加）
o=await open();await o.tap('nav [data-v="exp"]');await o.p.fill('#eAmt','1200');await o.tap('#eAdd');st=await S(o.p);
chk('T6 経費は2タップ＋金額の入力だけ（項目は前回のまま）',o.n()===2&&st.expenses.length===1&&st.expenses[0].amount===1200);
await o.c.close();
// D 外注さんだけ（記録の画面から）
o=await open();await o.tap('#whoW');const pre=await o.p.locator('#wChips [data-w="w1"]').evaluate(e=>e.classList.contains('sel'));if(!pre)await o.tap('#wChips [data-w="w1"]');await o.tap('#recBtn');st=await S(o.p);
chk('T7 外注さんだけでも3タップ以内（前回の人が選ばれていれば 外注さん→記録 の2タップ。'+o.n()+'タップ）',o.n()<=3&&st.wdays.filter(d=>d.date===TODAY).length===1);
await o.c.close();
console.log('errors:',JSON.stringify(errs));console.log('TOTAL',ok,'OK',ng,'NG');await b.close();})();
