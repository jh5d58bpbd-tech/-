const {chromium,devices}=require('playwright');(async()=>{
const SP=process.argv[2],U=process.argv[3]||'file:///home/user/-/apps/shokunin/pwa/index.html';
const b=await chromium.launch();const errs=[];let ok=0,ng=0;
function chk(name,cond,extra){if(cond){ok++;console.log('OK ',name);}else{ng++;console.log('NG ',name,extra===undefined?'':JSON.stringify(extra));}}
async function ctx(o){return b.newContext({...devices['iPhone 13'],deviceScaleFactor:1,...(o||{})});}
async function open(c,u){const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text());});p.on('dialog',d=>{errs.push('native dialog: '+d.message());d.dismiss();});await p.goto(u||U);await p.waitForTimeout(400);return p;}
const S=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('dezura-proto-v1')||'null'));
const put=(p,st)=>p.evaluate(s=>localStorage.setItem('dezura-proto-v1',JSON.stringify(s)),st);
const vis=(p,sel)=>p.locator(sel).first().isVisible();
const txt=async(p,sel)=>(await p.textContent(sel)||'').replace(/\s+/g,' ');
const num=s=>+String(s).replace(/[^0-9]/g,'');
const yen=n=>Math.round(n).toLocaleString('ja-JP')+'円';
const pad=n=>String(n).padStart(2,'0');
const now=new Date(),CY=String(now.getFullYear()),CM=now.getMonth()+1;
function wRate(st,r){const w=st.workers.find(x=>x.id===r.workerId);return r.daily>0?r.daily:(w&&w.daily>0?w.daily:0);}
function wOt(st,r){const w=st.workers.find(x=>x.id===r.workerId);return r.otRate>0?r.otRate:(w&&w.otRate>0?w.otRate:0);}
const wAmt=(st,r)=>wRate(st,r)*r.amount+(r.ot||0)*wOt(st,r);
const exOf=(st,pre)=>st.expenses.filter(x=>x.date.startsWith(pre)).reduce((t,x)=>t+x.amount,0);
const wOf=(st,pre)=>st.wdays.filter(r=>r.date.startsWith(pre)).reduce((t,r)=>t+wAmt(st,r),0);

// ===== G 経費のグラフ =====
let c=await ctx();let p=await open(c);
await p.click('#onbDemo');await p.waitForTimeout(200);if(await p.locator('#trX').isVisible())await p.click('#trX');
await p.click('nav [data-v="exp"]');await p.waitForTimeout(150);
let st=await S(p);
const tx=exOf(st,CY),tw=wOf(st,CY);
chk('G1 経費タブにグラフ・今年',await vis(p,'#gTitle')&&(await txt(p,'#gYear'))===CY+'年');
chk('G2 1年の経費の合計が正しい',num(await txt(p,'#gHero'))===tx&&tx>0,[await txt(p,'#gHero'),tx]);
chk('G3 外注費も合計に出る',(await txt(p,'#gHeroS')).includes('外注費 '+yen(tw))&&(await txt(p,'#gHeroS')).includes(yen(tx+tw)),await txt(p,'#gHeroS'));
chk('G4 月の棒は12本ぶんのタップ場所・月の数字1〜12',(await p.locator('#gPlot [data-gm]').count())===12&&(await p.locator('#gPlot text.gm').allTextContents()).join(',')==='1,2,3,4,5,6,7,8,9,10,11,12');
const mx=[];for(let m=1;m<=12;m++)mx.push(exOf(st,CY+'-'+pad(m)));
chk('G5 経費の棒の数＝経費がある月の数',(await p.locator('#gPlot .f-x').count())===mx.filter(v=>v>0).length,[await p.locator('#gPlot .f-x').count(),mx]);
chk('G6 外注費（青）を重ねて凡例も出る',(await p.locator('#gPlot .f-w').count())>=1&&await vis(p,'#gLg'));
// 高さの比が金額の比と合う（外注費のない月どうし）
const geo=await p.evaluate(()=>[...document.querySelectorAll('#gPlot .f-x')].map(e=>{const r=e.getBBox();return {x:r.x,w:r.width,h:r.height,y:r.y};}));
const nz=mx.map((v,i)=>({v,i})).filter(o=>o.v>0);
const a=geo[0],bq=geo[1];
chk('G7 棒の高さが金額に比例',Math.abs(a.h/bq.h-nz[0].v/nz[1].v)<0.05,[a.h,bq.h,nz[0].v,nz[1].v]);
chk('G8 棒は細い（24px以下）',geo.every(g=>g.w<=24&&g.w>=6),geo.map(g=>g.w));
const base=await p.evaluate(()=>{const l=document.querySelector('#gPlot line.gb');return +l.getAttribute('y1');});
chk('G9 棒の下は地面の線にそろう',geo.every(g=>Math.abs(g.y+g.h-(base-0.5))<0.6),[base,geo.map(g=>g.y+g.h)]);
const ticks=await p.locator('#gPlot text.gt').allTextContents();
chk('G10 目盛りはきりのいい数字（万・千）',ticks[0]==='0'&&ticks.length>=3&&ticks.slice(1).every(t=>/^[0-9.]+(万|千)?$/.test(t)),ticks);
chk('G11 数字は1か所だけ（一番多い月）',(await p.locator('#gPlot text.gv').count())===1);
// 月をタップ
await p.click('#gPlot [data-gm="'+CM+'"]');
const cm=CY+'-'+pad(CM);
let rd=await txt(p,'#gRead');
chk('G12 月をタップ：その月の経費・外注費・合計',rd.includes(CM+'月')&&rd.includes('経費 '+yen(exOf(st,cm)))&&rd.includes('外注費 '+yen(wOf(st,cm)))&&rd.includes('合計 '+yen(exOf(st,cm)+wOf(st,cm))),rd);
chk('G13 内わけがその月に切り替わる',(await txt(p,'#gCatT')).includes(CM+'月'));
let cats=await p.$$eval('#gCats .gbar',els=>els.map(e=>[e.querySelector('.nm').textContent,+e.querySelector('.v').firstChild.textContent.replace(/[^0-9]/g,'')]));
chk('G14 その月の内わけの合計＝経費＋外注費',cats.reduce((t,r)=>t+r[1],0)===exOf(st,cm)+wOf(st,cm),cats);
chk('G15 内わけは多い順',cats.every((r,i)=>i===0||cats[i-1][1]>=r[1]));
chk('G16 選んだ月は色の帯と太字',(await p.locator('#gPlot rect.gsel').count())===1&&(await p.locator('#gPlot text.gm.on').textContent())===String(CM)&&(await p.getAttribute('#gPlot [data-gm="'+CM+'"]','aria-pressed'))==='true');
chk('G17 表でも選んだ月に印',(await p.locator('#gTbl tr.on td').first().textContent())===CM+'月');
await p.click('#gPlot [data-gm="'+CM+'"]');
chk('G18 もう一度タップで1年に戻る',(await txt(p,'#gCatT')).includes(CY+'年')&&(await p.locator('#gPlot rect.gsel').count())===0);
await p.click('#gPlot [data-gm="1"]');await p.click('#gAll');
chk('G19 「1年ぜんぶに戻す」',(await txt(p,'#gCatT')).includes(CY+'年'));
cats=await p.$$eval('#gCats .gbar',els=>els.map(e=>[e.querySelector('.nm').textContent,+e.querySelector('.v').firstChild.textContent.replace(/[^0-9]/g,'')]));
chk('G20 1年の内わけ合計＝経費＋外注費',cats.reduce((t,r)=>t+r[1],0)===tx+tw,[cats,tx+tw]);
const ncat=[...new Set(st.expenses.filter(x=>x.date.startsWith(CY)).map(x=>x.cat))].length;
chk('G21 項目ごと＋外注費の行',cats.length===ncat+1&&cats.some(r=>r[0]==='外注費'),cats);
const bw=await p.$$eval('#gCats .in',els=>els.map(e=>e.getBoundingClientRect().width));
chk('G22 横棒の長さが金額に比例',Math.abs(bw[1]/bw[0]-cats[1][1]/cats[0][1])<0.03,[bw,cats]);
// 表
const rows=await p.$$eval('#gTbl tbody tr',trs=>trs.map(tr=>[...tr.children].map(td=>td.textContent)));
const foot=await p.$$eval('#gTbl tfoot td',tds=>tds.map(td=>td.textContent));
chk('G23 数字の表：12か月・各月の値が正しい',rows.length===12&&rows.every((r,i)=>num(r[1])===mx[i]&&num(r[2])===wOf(st,CY+'-'+pad(i+1))),rows.slice(-3));
chk('G24 表の合計',num(foot[1])===tx&&num(foot[2])===tw&&num(foot[3])===tx+tw,foot);
// キーボード
await p.focus('#gPlot [data-gm="'+CM+'"]');await p.keyboard.press('Enter');
chk('G25 キーボード（Enter）でも選べる・フォーカスが残る',(await txt(p,'#gCatT')).includes(CM+'月')&&await p.evaluate(()=>document.activeElement&&document.activeElement.dataset.gm)===String(CM));
await p.keyboard.press(' ');chk('G26 スペースで戻る',(await txt(p,'#gCatT')).includes(CY+'年'));
// 横にはみ出さない
chk('G27 画面が横にはみ出さない',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),await p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]));
const sw=await p.evaluate(()=>[document.querySelector('#gPlot svg').getBoundingClientRect().right,document.querySelector('#gCard').getBoundingClientRect().right]);
chk('G28 グラフはカードの中に収まる',sw[0]<=sw[1],sw);
chk('G29 年ごとの合計は1年分しかないので出さない',!(await vis(p,'#gYrs')));
chk('G30 前の年ボタンは押せない（データなし）',await p.isDisabled('#gPrev')&&await p.isDisabled('#gNext'));
// 集計からのリンク
await p.click('nav [data-v="sum"]').then(()=>p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true)));await p.click('#sumGoG');await p.waitForTimeout(200);
const gt=await p.evaluate(()=>document.querySelector('#gTitle').getBoundingClientRect().top);
chk('G31 集計の「グラフで見る」で経費のグラフへ',await p.evaluate(()=>document.querySelector('#v-exp').classList.contains('on'))&&gt>60&&gt<200,gt);
// 去年のデータを足す
st=await S(p);const LY=String(+CY-1);
st.expenses.push({id:'ly1',date:LY+'-03-10',cat:'材料費',amount:50000,pay:'現金',shop:'',siteId:'',memo:'',photo:''});
st.expenses.push({id:'ly2',date:LY+'-07-02',cat:'燃料・ガソリン',amount:7000,pay:'現金',shop:'',siteId:'',memo:'',photo:''});
await put(p,st);await p.reload();await p.waitForTimeout(300);await p.click('nav [data-v="exp"]');
chk('G32 去年があると前の年ボタンが押せる',!(await p.isDisabled('#gPrev'))&&await p.isDisabled('#gNext'));
chk('G33 年ごとの合計（2年）',await vis(p,'#gYrs')&&(await p.locator('#gYrList [data-gy]').count())===2);
await p.click('#gPrev');
chk('G34 去年に切り替え：合計57,000円（年ごとの行に外注費があるので凡例は出す）',(await txt(p,'#gYear'))===LY+'年'&&num(await txt(p,'#gHero'))===57000&&await vis(p,'#gLg'),[await txt(p,'#gHero')]);
chk('G35 外注費のない年は青い棒なし',(await p.locator('#gPlot .f-w').count())===0&&(await p.locator('#gPlot .f-x').count())===2);
chk('G36 前の項目名（燃料・ガソリン）もそのまま内わけに',(await txt(p,'#gCats')).includes('燃料・ガソリン'));
chk('G37 過去の年は12か月で割る',(await txt(p,'#gHeroS')).includes('12か月')&&(await txt(p,'#gHeroS')).includes(yen(Math.round(57000/12))),await txt(p,'#gHeroS'));
await p.click('#gYrList [data-gy="'+CY+'"]');
chk('G38 年ごとの行をタップで切り替え',(await txt(p,'#gYear'))===CY+'年'&&(await p.getAttribute('#gYrList [data-gy="'+CY+'"]','aria-pressed'))==='true');
await c.close();

// 何もないとき・外注なし
c=await ctx();p=await open(c);
await put(p,{me:{name:"テスト",reg:"",addr:"",tel:"",bank:""},clients:[],sites:[],days:[],invoices:[],expenses:[],workers:[],wdays:[],wpays:[],wclose:31});
await p.reload();await p.waitForTimeout(300);await p.click('nav [data-v="exp"]');
chk('G39 経費がないとき：グラフの代わりに「まだありません」',await vis(p,'#gEmpty')&&!(await vis(p,'#gBody'))&&(await txt(p,'#gEmpty')).includes('まだありません'));
await p.fill('#eAmt','3200');await p.click('#eAdd');await p.waitForTimeout(150);
chk('G40 経費を足すとすぐグラフに出る',await vis(p,'#gBody')&&num(await txt(p,'#gHero'))===3200&&(await p.locator('#gPlot .f-x').count())===1);
chk('G41 外注がない人には凡例・外注の説明を出さない',!(await vis(p,'#gLg'))&&!(await vis(p,'#gNote'))&&!(await txt(p,'#gHeroS')).includes('外注'));
chk('G42 今年は今月までの月数で割る',(await txt(p,'#gHeroS')).includes(CM===12?'12か月':'1〜'+CM+'月'));
await c.close();

// 広い画面
c=await b.newContext({viewport:{width:900,height:900}});p=await open(c);
await p.click('#onbDemo');await p.waitForTimeout(200);if(await p.locator('#trX').isVisible())await p.click('#trX');await p.click('nav [data-v="exp"]');
const w1=await p.evaluate(()=>[document.querySelector('#gPlot svg').getAttribute('width'),document.querySelector('#gPlot').clientWidth]);
chk('G43 広い画面ではグラフも広がる',+w1[0]>=w1[1]-2&&+w1[0]>400,w1);
await p.setViewportSize({width:420,height:900});await p.waitForTimeout(400);
const w2=await p.evaluate(()=>[+document.querySelector('#gPlot svg').getAttribute('width'),document.querySelector('#gPlot').clientWidth]);
chk('G44 画面の幅を変えると描き直す',w2[0]<=w2[1]&&w2[0]>=w2[1]-2,w2);
await c.close();

// ===== P 現場ごとの円グラフ =====
async function tapSeg(p,k){const pt=await p.evaluate(k=>{const e=document.querySelector('#pieBody path.f-'+k),n=e.getAttribute('d').match(/-?[0-9.]+/g).map(Number);
  let a0=Math.atan2(n[0]-110,-(n[1]-110)),a1=Math.atan2(n[7]-110,-(n[8]-110));if(a1<a0)a1+=Math.PI*2;const m=(a0+a1)/2,sv=e.ownerSVGElement.getBoundingClientRect();
  return [sv.left+110+81*Math.sin(m),sv.top+110-81*Math.cos(m)];},k);await p.mouse.click(pt[0],pt[1]);await p.waitForTimeout(80);}

c=await ctx();p=await open(c);
await p.click('#onbDemo');await p.waitForTimeout(200);if(await p.locator('#trX').isVisible())await p.click('#trX');
st=await S(p);
// 赤字の現場（経費だけ）と、売上だけの現場を足す
const cl=st.clients[0].id;
st.sites.push({id:'sl',name:'D邸 赤字テスト',clientId:cl,addr:'',person:'',tel:'',memo:'',photos:[]});
st.expenses.push({id:'xl',date:CY+'-'+pad(CM)+'-01',cat:'材料費',amount:30000,pay:'現金',shop:'',siteId:'sl',memo:'',photo:''});
st.sites.push({id:'so',name:'E邸 売上だけ',clientId:cl,addr:'',person:'',tel:'',memo:'',photos:[]});
st.days.push({id:'do',date:CY+'-'+pad(CM)+'-01',siteId:'so',ninku:1,unit:10000,ot:0,otUnit:0});
await put(p,st);await p.reload();await p.waitForTimeout(300);
await p.click('nav [data-v="sum"]').then(()=>p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true)));
const nrow=await p.locator('#siteNet .pierow').count();
chk('P1 現場の行に小さい円グラフと「円グラフ ›」',nrow>=5&&(await p.locator('#siteNet .pierow .mini svg').count())===nrow&&(await p.locator('#siteNet .pierow .go').count())===nrow);
chk('P2 説明に「タップすると円グラフ」',(await txt(p,'#siteNetNote')).includes('円グラフ'));
const row0=await p.locator('#siteNet .pierow').first();
const r0name=(await row0.locator('.t').textContent());
const r0pfx=(await row0.locator('.pfx').textContent());
await row0.click();
chk('P3 行をタップで円グラフが開く',await vis(p,'#pieSheet')&&(await txt(p,'.pie-t b'))===r0name);
const lg=await p.$$eval('.plg button',bs=>bs.map(b=>[b.dataset.pk,+b.querySelector('.v').textContent.replace(/[^0-9]/g,''),b.querySelector('.p').textContent]));
const sale=num(await p.textContent('.plg .ptot .v'));
chk('P4 利益・外注費・経費の3つ',lg.map(x=>x[0]).join()==='n,w,x',lg);
chk('P5 3つの合計＝売上',lg.reduce((t,x)=>t+x[1],0)===sale&&r0pfx.includes('売上 '+yen(sale)),[lg,sale,r0pfx]);
chk('P6 割合の合計がほぼ100%',Math.abs(lg.reduce((t,x)=>t+(parseInt(x[2])||0),0)-100)<=2,lg);
chk('P7 真ん中に売上',(await txt(p,'.pie-c')).includes('売上')&&(await txt(p,'.pie-c')).includes(yen(sale)));
chk('P8 扇形は金額のある数だけ・切れ目つき',(await p.locator('#pieBody path.seg').count())===lg.filter(x=>x[1]>0).length);
// 角度が割合と合う：利益の扇の端点から角度を出す
const ang=await p.evaluate(()=>{const d=document.querySelector('#pieBody path.f-n').getAttribute('d');const n=d.match(/-?[0-9.]+/g).map(Number);
  const a0=Math.atan2(n[0]-110,-(n[1]-110)),a1=Math.atan2(n[7]-110,-(n[8]-110));let da=a1-a0;if(da<0)da+=Math.PI*2;return da/(Math.PI*2);});
chk('P9 利益の扇の大きさが割合と合う',Math.abs(ang-lg[0][1]/sale)<0.01,[ang,lg[0][1]/sale]);
chk('P10 本文の色ではなく文字で数字（式）',(await txt(p,'.pform')).includes('＝ 利益 '+yen(lg[0][1])));
await p.click('.plg button[data-pk="w"]');
chk('P11 凡例をタップ：真ん中が外注費に',(await txt(p,'.pie-c')).includes('外注費')&&(await txt(p,'.pie-c')).includes(yen(lg[1][1]))&&(await p.getAttribute('.plg button[data-pk="w"]','aria-pressed'))==='true');
const big=await p.evaluate(()=>{const b=document.querySelector('#pieBody path.f-w').getBBox(),c=document.querySelector('#pieBody path.f-n').getBBox();return [b,c];});
chk('P12 選んだ扇が少し大きくなる',await p.evaluate(()=>/A105 105/.test(document.querySelector('#pieBody path.f-w').getAttribute('d'))&&/A100 100/.test(document.querySelector('#pieBody path.f-n').getAttribute('d'))));
await tapSeg(p,'n');
chk('P13 扇をタップでも切り替わる',(await txt(p,'.pie-c')).includes('利益'));
await tapSeg(p,'n');
chk('P14 もう一度で売上に戻る',(await txt(p,'.pie-c')).includes('売上'));
chk('P15 最初の現場では「前」は押せない',await p.isDisabled('.pie-hd [data-pnav]:first-child')&&!(await p.isDisabled('.pie-hd [data-pnav]:last-child')));
await p.click('.pie-hd [data-pnav]:last-child');
const r1name=await p.locator('#siteNet .pierow').nth(1).locator('.t').textContent();
chk('P16 「次」で次の現場',(await txt(p,'.pie-t b'))===r1name&&(await txt(p,'.pie-t small')).includes('2/'+nrow));
// 最後まで
for(let i=2;i<nrow;i++)await p.click('.pie-hd [data-pnav]:last-child');
chk('P17 最後の現場では「次」は押せない',await p.isDisabled('.pie-hd [data-pnav]:last-child'));
await p.click('#pieClose');chk('P18 閉じる',!(await vis(p,'#pieSheet')));
// 赤字
await p.locator('#siteNet .pierow',{hasText:'D邸 赤字テスト'}).click();
chk('P19 赤字：支出の内わけと赤字の表示',(await txt(p,'.pie-cap')).includes('支出')&&(await txt(p,'.ploss')).includes('赤字 −30,000円'),await txt(p,'#pieBody'));
chk('P20 赤字：利益の扇・凡例はない',(await p.locator('#pieBody [data-pk="n"]').count())===0);
chk('P21 赤字：真ん中は支出の合計',(await txt(p,'.pie-c')).includes('支出')&&(await txt(p,'.pie-c')).includes('30,000円'));
chk('P22 赤字：経費だけなら輪っか1つ',(await p.locator('#pieBody path[fill-rule="evenodd"]').count())===1);
chk('P23 赤字：外注費0円は押せない・未入力',(await p.getAttribute('.plg button[data-pk="w"]','aria-disabled'))==='true'&&(await txt(p,'.plg button[data-pk="w"]')).includes('未入力'));
await p.$eval('.plg button[data-pk="w"]',b=>b.click());chk('P24 0円の行を押しても何も起きない',(await txt(p,'.pie-c')).includes('支出'));
chk('P25 赤字：売上（未入力）の行',(await txt(p,'.plg')).includes('売上（税抜）（未入力）'));
await p.mouse.click(5,5);chk('P26 外側をタップで閉じる',!(await vis(p,'#pieSheet')));
// 売上だけ
await p.locator('#siteNet .pierow',{hasText:'E邸 売上だけ'}).click();
chk('P27 売上だけ：利益100%の輪っか',(await p.locator('#pieBody path.f-n[fill-rule="evenodd"]').count())===1&&(await txt(p,'.plg button[data-pk="n"] .p'))==='100%');
chk('P28 売上だけ：経費は未入力と出す',(await txt(p,'.plg button[data-pk="x"]')).includes('未入力'));
await p.click('#pieClose');
// キーボード
await p.focus('#siteNet .pierow');await p.keyboard.press('Enter');
chk('P29 キーボード（Enter）でも開く',await vis(p,'#pieSheet'));
await p.keyboard.press('Tab');
chk('P30 シートの中はボタンで移動できる',await p.evaluate(()=>document.activeElement&&document.activeElement.closest('#pieSheet')!==null));
await p.keyboard.press('Escape');
chk('P32 Escで閉じて、フォーカスは元の行へ',!(await vis(p,'#pieSheet'))&&await p.evaluate(()=>document.activeElement&&document.activeElement.classList.contains('pierow')));
// 見た目のはみ出し
await p.locator('#siteNet .pierow').first().click();
const box=await p.evaluate(()=>{const m=document.querySelector('#pieSheet .mbox').getBoundingClientRect();return [m.left,m.right,innerWidth,document.querySelector('#pieSheet .mbox').scrollWidth<=document.querySelector('#pieSheet .mbox').clientWidth];});
chk('P31 シートが横にはみ出さない',box[0]>=0&&box[1]<=box[2]&&box[3],box);
await p.screenshot({path:SP+'/g-pie.png'});
await p.click('#pieClose');
await p.click('nav [data-v="exp"]');await p.locator('#gTitle').scrollIntoViewIfNeeded();
await c.close();

console.log('errors',JSON.stringify(errs));
console.log('TOTAL',ok,'OK',ng,'NG');
await b.close();})();
