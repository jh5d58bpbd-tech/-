// v18 使いやすさ改善・デザインのテスト
const {chromium,devices}=require('playwright');const fs=require('fs');(async()=>{
async function toList(p){if(!(await p.locator('#sumList').isVisible())){await p.click('nav [data-v="inv"]');await p.waitForTimeout(120);if(!(await p.locator('#perBox').isVisible()))await p.click('#isPer');await p.evaluate(()=>{const d=document.getElementById('fList');if(d)d.open=true;});await p.waitForTimeout(120);}}

const SP=process.argv[2],U=process.argv[3]||'file:///home/user/-/apps/shokunin/pwa/index.html';
const b=await chromium.launch();const errs=[];let ok=0,ng=0;
function chk(name,cond,extra){if(cond){ok++;console.log('OK ',name);}else{ng++;console.log('NG ',name,extra===undefined?'':JSON.stringify(extra));}}
const pdfGo=async p=>{await p.click('#pdfBtn');await p.waitForTimeout(120);if(await p.locator('#chkSheet').isVisible())await p.click('#chkGo');};/* v23：送る前の確認が出たら「このまま」 */
async function ctx(o){return b.newContext({...devices['iPhone 13'],deviceScaleFactor:1,acceptDownloads:true,...(o||{})});}
async function open(c,u){const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/ERR_INTERNET_DISCONNECTED/.test(m.text()))errs.push('console: '+m.text());});
  p.on('dialog',d=>{errs.push('native dialog: '+d.message());d.dismiss();});await p.goto(u||U);await p.waitForTimeout(350);return p;}
const S=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('dezura-proto-v1')||'null'));
const vis=(p,sel)=>p.locator(sel).isVisible();
const txt=(p,sel)=>p.textContent(sel);
const TODAY=(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');})();
const undo=async p=>{await p.click('#undoBtn');await p.waitForTimeout(120);};
const later=async p=>{if(await p.locator('#wizSheet').isVisible())await p.click('#wzLater');};

// ===== W はじめの設定（v28：名前だけ → 元請・現場 → 外注さんは任意） =====
let c=await ctx(),p=await open(c);
chk('W1 データが空のとき、はじめの設定が自動で出る',await vis(p,'#wizSheet')&&(await txt(p,'#wizN')).trim()==='これだけ');
chk('W1b 「あとで変えられる」の説明がある',(await txt(p,'#wizSheet')).includes('あとから「設定」でいつでも変えられます'));
await p.click('#wzNext');
chk('W2 名前が空だと次へ進まない',await vis(p,'#wz1')&&(await txt(p,'#toast')).includes('名前'));
await p.fill('#wzName','テスト工業（山田 太郎）');await p.click('#wzNext');await p.waitForTimeout(120);
chk('W2b 名前だけで始まる（保存して閉じ、次にすることを出す）',!(await vis(p,'#wizSheet'))&&(await S(p)).me.name==='テスト工業（山田 太郎）'&&(await txt(p,'#onbT')).includes('あと1画面')&&await vis(p,'#onbWiz'));await p.click('#onbWiz');
chk('W3 次：元請・単価・締め日・現場が1画面（v30：締め日は最初から見えて、何も選ばれていない）',await vis(p,'#wz2')&&(await txt(p,'#wizN')).trim()==='この1画面だけ'&&await vis(p,'#wzSite')&&(await p.locator('#wzClose .chip').count())===5&&await vis(p,'#wzClose')&&!(await p.locator('#wzClose .sel').count()));
await p.fill('#wzCName','株式会社テスト建設');await p.click('#wzNext');
chk('W4 単価がないと進まない',await vis(p,'#wz2'));
await p.fill('#wzCUnit','20000');await p.click('#wzClose [data-wc="20"]');
chk('W4b 締め日を選べる',await p.locator('#wzClose [data-wc="20"]').evaluate(e=>e.classList.contains('sel')));
await p.click('#wzNext');
chk('W5 現場が空だと進まない',await vis(p,'#wz2')&&(await txt(p,'#toast')).includes('現場'),await txt(p,'#toast'));
chk('W5b 途中ではまだ保存しない',(await S(p))===null||!(await S(p)).clients.length);
await p.fill('#wzSite','A邸 足場');await p.click('#wzNext');await p.waitForTimeout(150);
chk('W4c 入れたら、そのまま今日の出面の確認が出る（外注さんは空のままでよい）',await vis(p,'#qkSheet'));await p.click('#qkNo');await p.waitForTimeout(120);
let st=await S(p);
chk('W6 3つ入れると保存して閉じる',!(await vis(p,'#wizSheet'))&&st.me.name==='テスト工業（山田 太郎）'&&st.clients.length===1&&st.clients[0].close===20&&st.clients[0].pay==='m1end'&&st.clients[0].unit===20000&&st.sites.length===1&&st.sites[0].clientId===st.clients[0].id&&st.wiz===1,st);
chk('W7 すぐ記録できる（案内は消え、今日の出面ボタンが出る）',!(await vis(p,'#onb'))&&await vis(p,'#qkBtn'));
// Q 今日の出面：アプリを開いてから3タップ以内
await p.reload();await p.waitForTimeout(300);
chk('W8 開き直しても、はじめの設定は出ない',!(await vis(p,'#wizSheet')));
let taps=0;await p.click('#qkBtn');taps++;
chk('Q1 1タップ目で今日の出面の画面',await vis(p,'#qkSheet')&&(await p.locator('#qkSites .chip.sel').count())===1);
await p.click('#qkGo');taps++;await p.waitForTimeout(150);st=await S(p);
chk('Q2 2タップで今日の出面を記録（3タップ以内）',taps<=3&&st.days.filter(d=>d.date===TODAY).length===1&&st.days[0].ninku===1,st.days);
chk('Q3 記録したことが分かる',(await txt(p,'#qkBtn')).includes('記録')&&(await txt(p,'#toast')).includes('今日の出面を記録しました'));
await undo(p);st=await S(p);chk('Q4 今日の出面も取り消せる',st.days.length===0);
await c.close();

// 「あとで」と、お試しデータ
c=await ctx();p=await open(c);
await p.click('#wzLater');st=await S(p);
chk('W9 あとで入れる：閉じて、次からは自動で出ない',!(await vis(p,'#wizSheet'))&&st.wiz===1);
await p.reload();await p.waitForTimeout(300);
chk('W10 開き直しても出ない・案内カードからもう一度開ける',!(await vis(p,'#wizSheet'))&&await vis(p,'#onb')&&await vis(p,'#onbWiz'));
await p.click('#onbWiz');chk('W11 案内カードのボタンで開く',await vis(p,'#wizSheet')&&await vis(p,'#wz1'));
await p.keyboard.press('Escape');chk('W12 Escで閉じる',!(await vis(p,'#wizSheet')));
await c.close();
c=await ctx();p=await open(c);await p.click('#onbDemo');await p.waitForTimeout(300);if(await p.locator('#trX').isVisible())await p.click('#trX');st=await S(p);
chk('W13 はじめの設定からお試しデータ',!(await vis(p,'#wizSheet'))&&st.days.length>10&&st.wiz===1);

// ===== D デザイン（白と黒＋オレンジ1色・警告の赤） =====
chk('D1 下のナビは4つ（設定なし）',(await p.locator('nav button').count())===4&&(await p.locator('nav [data-v="set"]').count())===0);
const gb=await p.locator('#setBtn').boundingBox();
chk('D2 設定は右上の歯車（48px以上）',gb.width>=48&&gb.height>=48&&gb.x>300&&gb.y<80,gb);
await p.click('#setBtn');await p.evaluate(()=>{const d=document.getElementById('setMore');if(d)d.open=true;});chk('D3 歯車で設定が開き、歯車が選ばれた色になる',await vis(p,'#v-set')&&await p.locator('#setBtn').evaluate(e=>e.classList.contains('on'))&&(await p.locator('nav button.on').count())===0);
// 色の検査：見えているものの色が、灰色・オレンジ・赤だけか
const hues=async()=>p.evaluate(()=>{const bad={};const hs=s=>{const m=s.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/);if(!m)return null;if(m[4]!==undefined&&+m[4]<0.15)return null;
    let r=m[1]/255,g=m[2]/255,b=m[3]/255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,d=mx-mn;if(d<0.06)return null;const sat=d/(1-Math.abs(2*l-1));if(sat<0.2||l>0.96)return null;
    let h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;h=(h*60+360)%360;return Math.round(h);};
  document.querySelectorAll('header *,section.on *,nav *').forEach(e=>{if(e.closest('.inv')||e.tagName==='IMG'||e.closest('.pdfwrap'))return;const r=e.getBoundingClientRect();if(!r.width||!r.height)return;
    const cs=getComputedStyle(e);['color','backgroundColor','borderTopColor','fill','stroke'].forEach(k=>{const v=cs[k];if(!v||v==='none')return;
      if(k==='borderTopColor'&&parseFloat(cs.borderTopWidth)===0)return;if((k==='fill'||k==='stroke')&&!(e instanceof SVGElement))return;
      const h=hs(v);if(h===null)return;if(h<=32||h>=350)return;bad[(e.id||e.className.baseVal||e.className||e.tagName)+':'+k+':'+v]=1;});});return Object.keys(bad);});
const badAll={};
for(const v of ['rec','sum','inv','exp','set']){await p.click(v==='set'?'#setBtn':'nav [data-v="'+v+'"]');await p.waitForTimeout(150);const r=await hues();if(r.length)badAll[v]=r.slice(0,6);}
await p.click('nav [data-v="exp"]');
chk('D4 色はオレンジ1色＋警告の赤だけ（ほかは白・黒・灰色）',Object.keys(badAll).length===0,badAll);
// 押せるものの大きさ・横はみ出し（文字の大きさ 両方）
const small=async()=>p.evaluate(()=>{const out=[];document.querySelectorAll('button,input,select,summary,textarea,a[href],[role=button],.chip').forEach(e=>{
  if(e.closest('.inv')||e.closest('.pdfwrap')||e.type==='file'||e.classList.contains('ghit'))return;const r=e.getBoundingClientRect();if(!r.width||!r.height)return;
  if(r.height<48||r.width<44)out.push((e.id||e.className||e.tagName)+' '+Math.round(r.width)+'x'+Math.round(r.height));});return out;});
const over=()=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
for(const fsz of ['l','n']){const sm={},ov={};
  await p.click('#setBtn');await p.evaluate(()=>{const d=document.getElementById('setMore');if(d)d.open=true;});await p.click(fsz==='l'?'#fsL':'#fsN');
  for(const v of ['rec','sum','inv','exp','set']){await p.click(v==='set'?'#setBtn':'nav [data-v="'+v+'"]');await p.waitForTimeout(120);
    await p.evaluate(()=>document.querySelectorAll('section.on details').forEach(d=>d.open=true));
    const s=await small();if(s.length)sm[v]=s;const o=await over();if(o>0)ov[v]=o;
    if(v==='rec'){for(const m of ['#modeCal','#modeWeek']){await p.click(m);const s2=await small();if(s2.length)sm[v+m]=s2;const o2=await over();if(o2>0)ov[v+m]=o2;}await p.click('#modeList');}
    if(v==='inv'){await p.click('#isDoc');const s2=await small();if(s2.length)sm.doc=s2;if(await over()>0)ov.doc=await over();await p.click('#newEst');const s3=await small();if(s3.length)sm.docEdit=s3;if(await over()>0)ov.docEdit=await over();await p.click('#docCancel');await p.click('#isPer');}}
  await p.click('nav [data-v="rec"]');await p.click('#qkBtn');const sq=await small();if(sq.length)sm.qk=sq;await p.click('#qkNo');
  chk('D5 押せるものは48px以上（文字 '+(fsz==='l'?'大きめ':'標準')+'）',Object.keys(sm).length===0,sm);
  chk('D6 どの画面も横にはみ出さない（文字 '+(fsz==='l'?'大きめ':'標準')+'）',Object.keys(ov).length===0,ov);}

// ===== F 文字の大きさ =====
await p.click('#setBtn');await p.evaluate(()=>{const d=document.getElementById('setMore');if(d)d.open=true;});await p.click('#fsL');
const fsOf=sel=>p.locator(sel).first().evaluate(e=>parseFloat(getComputedStyle(e).fontSize));
st=await S(p);
chk('F1 はじめは「大きめ」',st.fs==='l'&&await p.evaluate(()=>document.documentElement.classList.contains('fsl')));
const nL=await fsOf('#v-set .note'),inpL=await fsOf('#meName');
await p.click('nav [data-v="inv"]');const invL=await fsOf('#invView .inv');await p.click('#setBtn');await p.evaluate(()=>{const d=document.getElementById('setMore');if(d)d.open=true;});
await p.click('#fsN');st=await S(p);
const nN=await fsOf('#v-set .note'),inpN=await fsOf('#meName');
await p.click('nav [data-v="inv"]');const invN=await fsOf('#invView .inv');
chk('F2 標準にすると小さくなり、保存される',st.fs==='n'&&nL>nN&&inpL>inpN&&!(await p.evaluate(()=>document.documentElement.classList.contains('fsl'))),[nL,nN,inpL,inpN]);
chk('F3 請求書の書式は文字の大きさで変わらない',invL===invN,[invL,invN]);
await p.reload();await p.waitForTimeout(300);
chk('F4 開き直しても標準のまま',!(await p.evaluate(()=>document.documentElement.classList.contains('fsl'))));
await p.click('#setBtn');await p.evaluate(()=>{const d=document.getElementById('setMore');if(d)d.open=true;});await p.click('#fsL');
chk('F5 設定のボタンに今の大きさが出る',await p.locator('#fsL').evaluate(e=>e.classList.contains('on'))&&!(await p.locator('#fsN').evaluate(e=>e.classList.contains('on'))));
await c.close();

// ===== P PDFにして送る（共有／保存） =====
c=await ctx();
await c.addInitScript(()=>{window.__sh=null;navigator.canShare=()=>true;navigator.share=async(d)=>{const f=d.files[0];const buf=new Uint8Array(await f.arrayBuffer());window.__sh={name:f.name,type:f.type,head:String.fromCharCode(...buf.slice(0,5)),n:buf.length};};});
p=await open(c);await p.click('#onbDemo');await p.waitForTimeout(300);if(await p.locator('#trX').isVisible())await p.click('#trX');
await p.click('nav [data-v="inv"]');await pdfGo(p);await p.waitForFunction(()=>window.__sh,null,{timeout:8000});
let sh=await p.evaluate(()=>window.__sh);
chk('P1 共有できる機種：PDFのファイルを「送る」画面へ渡す',sh.type==='application/pdf'&&sh.head==='%PDF-'&&/^請求書_.+\.pdf$/.test(sh.name)&&sh.n>20000,sh);
const n1=sh.n;await p.evaluate(()=>{window.__sh=null;document.documentElement.classList.remove('fsl');});
await pdfGo(p);await p.waitForFunction(()=>window.__sh,null,{timeout:8000});sh=await p.evaluate(()=>window.__sh);
chk('P2 文字の大きさを変えてもPDFは同じ',sh.n===n1,[n1,sh.n]);
await c.close();
c=await ctx();await c.addInitScript(()=>{try{delete Navigator.prototype.share;delete Navigator.prototype.canShare;}catch(e){}navigator.share=undefined;navigator.canShare=undefined;});
p=await open(c);await p.click('#onbDemo');await p.waitForTimeout(300);if(await p.locator('#trX').isVisible())await p.click('#trX');
await p.click('nav [data-v="inv"]');
const [dl]=await Promise.all([p.waitForEvent('download',{timeout:8000}),pdfGo(p)]);
const dlp=await dl.path();const head=fs.readFileSync(dlp).slice(0,5).toString();
chk('P3 共有できない機種：PDFのファイルとして保存',/^seikyusho_.+\.pdf$/.test(dl.suggestedFilename())&&head==='%PDF-'&&(await txt(p,'#toast')).includes('PDFを保存しました'),[dl.suggestedFilename(),head]);
await c.close();
c=await ctx();await c.addInitScript(()=>{navigator.canShare=()=>true;navigator.share=()=>Promise.reject(new DOMException('cancel','AbortError'));});
p=await open(c);await p.click('#onbDemo');await p.waitForTimeout(300);if(await p.locator('#trX').isVisible())await p.click('#trX');await p.click('nav [data-v="inv"]');
let gotDl=false;p.on('download',()=>{gotDl=true;});await pdfGo(p);await p.waitForTimeout(800);
chk('P4 「送る」画面でやめたときは、何も保存しない',!gotDl);
await c.close();

// ===== T 複製・よく使う明細・現場のコピー =====
c=await ctx();p=await open(c);await p.click('#onbDemo');await p.waitForTimeout(300);if(await p.locator('#trX').isVisible())await p.click('#trX');
await p.click('nav [data-v="inv"]');await p.click('#isDoc');await p.click('#newEst');
await p.selectOption('#dfClient',{index:1});
await p.fill('#dfItems [data-i="0"] [data-k="name"]','クロス張替え');await p.fill('#dfItems [data-i="0"] [data-k="qty"]','30');await p.fill('#dfItems [data-i="0"] [data-k="unit"]','㎡');await p.fill('#dfItems [data-i="0"] [data-k="price"]','1200');
await p.click('#dfItems [data-itpl="0"]');st=await S(p);
chk('T1 ☆でよく使う明細に入る',st.tpls.length===1&&st.tpls[0].name==='クロス張替え'&&st.tpls[0].price===1200,st.tpls);
await p.click('#docSave');await p.waitForTimeout(150);st=await S(p);const est0=st.estimates[st.estimates.length-1];
await p.click('#dupBtn');await p.waitForTimeout(150);
chk('T2 コピーすると入力画面（番号は新しく）',await vis(p,'#docSave')&&(await p.inputValue('#dfNo'))!==est0.no&&(await txt(p,'#invTop')).includes('コピーしました'));
await p.click('#docSave');await p.waitForTimeout(150);st=await S(p);const est1=st.estimates[st.estimates.length-1];
chk('T3 コピーした見積書が保存される（明細も同じ）',st.estimates.length>=2&&est1.id!==est0.id&&est1.items[0].name==='クロス張替え'&&est1.clientId===est0.clientId);
await p.click('#docDel');await p.waitForTimeout(120);st=await S(p);const nE=st.estimates.length;
chk('U1 見積書を消せる',!st.estimates.some(x=>x.id===est1.id));
await undo(p);st=await S(p);chk('U2 取り消すと見積書が戻る',st.estimates.some(x=>x.id===est1.id)&&st.estimates.length===nE+1);
await p.click('nav [data-v="inv"]');await p.click('#isDoc');await p.click('#newEst');
await p.click('#dfTpl [data-tpl]');
chk('T4 よく使う明細をタップすると明細に入る',(await p.inputValue('#dfItems [data-i="0"] [data-k="name"]'))==='クロス張替え'&&(await p.inputValue('#dfItems [data-i="0"] [data-k="price"]'))==='1200');
await p.click('#docCancel');
await p.click('#setBtn');await p.evaluate(()=>{const d=document.getElementById('setMore');if(d)d.open=true;});const nS=(await S(p)).sites.length;const src=(await S(p)).sites[0];
await p.locator('#siteList [data-cs]').first().click();
chk('T5 現場のコピー：内容が入った状態になる',(await p.inputValue('#sName'))===src.name+'（コピー）'&&(await p.inputValue('#sClient'))===src.clientId);
await p.fill('#sName','コピー現場');await p.click('#sAdd');st=await S(p);
chk('T6 コピーした現場を追加',st.sites.length===nS+1&&st.sites[st.sites.length-1].clientId===src.clientId);
// 削除の取り消し：現場・元請・外注先・よく使う明細
const cs=st.sites[st.sites.length-1];
await p.locator('#siteList [data-ds="'+cs.id+'"]').click();await p.waitForTimeout(100);
chk('U3 現場を消すと、すぐ消えて取り消しが出る',!(await S(p)).sites.some(s=>s.id===cs.id)&&await vis(p,'#undoBtn'));
await undo(p);st=await S(p);chk('U4 取り消すと現場が同じ場所に戻る',st.sites[st.sites.length-1].id===cs.id);
await p.fill('#cName','消すテスト');await p.fill('#cUnit','10000');await p.click('#cAdd');st=await S(p);const nc=st.clients[st.clients.length-1];
await p.locator('#clientList [data-dc="'+nc.id+'"]').click();await p.waitForTimeout(100);
chk('U5 元請を消せる',!(await S(p)).clients.some(x=>x.id===nc.id));
await undo(p);chk('U6 元請が戻る',(await S(p)).clients.some(x=>x.id===nc.id));
const wUsed=(await S(p)).workers[0];await p.locator('#workerList [data-dw="'+wUsed.id+'"]').click();
chk('U7a 出面のある外注先は消さない（案内が出る）',(await S(p)).workers.some(x=>x.id===wUsed.id)&&(await txt(p,'#toast')).includes('消せません'));
await p.fill('#wName','消すテスト');await p.fill('#wDaily','15000');await p.click('#wAdd');await p.waitForTimeout(100);
st=await S(p);const w0=st.workers[st.workers.length-1],wi=st.workers.length-1;await p.locator('#workerList [data-dw="'+w0.id+'"]').click();await p.waitForTimeout(100);
chk('U7 外注先を消せる',!(await S(p)).workers.some(x=>x.id===w0.id));
await undo(p);st=await S(p);chk('U8 外注先が同じ場所に戻る',st.workers[wi]&&st.workers[wi].id===w0.id);
await p.locator('#tplList [data-dtpl]').first().click();await p.waitForTimeout(100);
chk('U9 よく使う明細を消せる',(await S(p)).tpls.length===0);
await undo(p);chk('U10 よく使う明細が戻る',(await S(p)).tpls.length===1);
// 出面・外注・経費
await p.click('nav [data-v="rec"]');let nD=(await S(p)).days.length;
await p.locator('#recList [data-del]').first().click();await p.waitForTimeout(100);
chk('U11 出面を消せる',(await S(p)).days.length===nD-1);await undo(p);chk('U12 出面が戻る',(await S(p)).days.length===nD);
let nW=(await S(p)).wdays.length;await p.locator('#recList [data-delw]').first().click();await p.waitForTimeout(100);
chk('U13 外注さんの出面を消せる',(await S(p)).wdays.length===nW-1);await undo(p);chk('U14 外注さんの出面が戻る',(await S(p)).wdays.length===nW);
await p.click('nav [data-v="exp"]');let nX=(await S(p)).expenses.length;await p.locator('#expList [data-dx]').first().click();await p.waitForTimeout(100);
chk('U15 経費を消せる',(await S(p)).expenses.length===nX-1);await undo(p);chk('U16 経費が戻る',(await S(p)).expenses.length===nX);
// 請求済みの取り消し
await p.click('nav [data-v="sum"]').then(()=>p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true)));
await toList(p);const sentRow=p.locator('#sumList .row:has(.tag.late)').first();await sentRow.locator('.l').click();await p.waitForTimeout(150);
let nI=(await S(p)).invoices.length;
chk('U17 請求済みを取り消すボタンがある',await vis(p,'#unsentBtn'));
await p.click('#unsentBtn');await p.waitForTimeout(100);
chk('U18 請求済みを取り消せる',(await S(p)).invoices.length===nI-1);await undo(p);chk('U19 取り消すと請求済みに戻る',(await S(p)).invoices.length===nI);

// ===== R さがす・絞り込み =====
await p.click('nav [data-v="sum"]').then(()=>p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true)));await toList(p);await p.fill('#sumQ','見本');await p.waitForTimeout(120);
await toList(p);const sv=await p.locator('#sumList [data-q]:visible').allTextContents(),sa=await p.locator('#sumList [data-q]').count();
chk('R1 請求書を元請の名前でさがせる',sv.length>0&&sv.length<sa&&sv.every(t=>t.includes('見本')),[sv.length,sa]);
await toList(p);await p.fill('#sumQ','');await p.click('#sumUn');await p.waitForTimeout(100);
await toList(p);const un=await p.locator('#sumList [data-q]:visible').allTextContents();
await toList(p);chk('R2 未入金だけ',un.length>0&&(await p.locator('#sumList [data-q]:visible .tag.paid').count())===0&&(await p.locator('#sumList [data-q]:visible:has(.tag.late), #sumList [data-q]:visible:has(.tag.sent)').count())===un.length,un.map(t=>t.slice(0,30)));
await toList(p);await p.fill('#sumQ','zzzz');await p.waitForTimeout(100);chk('R3 見つからないときは、その旨が出る',(await p.locator('#sumList [data-q]:visible').count())===0&&(await txt(p,'#v-inv')).includes('見つかりません'));
await toList(p);await p.fill('#sumQ','');await p.click('#sumUn');
await p.click('nav [data-v="sum"]').then(()=>p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true)));await p.waitForTimeout(150);await p.click('#wpUn');await p.waitForTimeout(100);
chk('R4 外注さんへの支払い：未払いだけ',(await p.locator('#wpList .row').count())>0&&(await txt(p,'#wpList')).includes('未払い'));
await p.click('nav [data-v="exp"]');await p.fill('#expQ','石油');await p.waitForTimeout(120);
const ex=await p.locator('#expList .row.erow').allTextContents();
chk('R5 経費をお店の名前でさがせる（全部の月から）',ex.length>0&&ex.every(t=>t.includes('石油'))&&(await txt(p,'#expListTitle')).includes('石油'),[ex.length]);
await p.click('#setBtn');await p.evaluate(()=>{const d=document.getElementById('setMore');if(d)d.open=true;});await p.fill('#wQ','佐藤');await p.waitForTimeout(100);
chk('R6 外注先を名前でさがせる',(await p.locator('#workerList [data-q]:visible').count())===1);
await p.fill('#sQ','邸');await p.waitForTimeout(100);
chk('R7 現場を名前でさがせる',(await p.locator('#siteList [data-q]:visible').allTextContents()).every(t=>t.includes('邸')));
await c.close();

// ===== O 電波なし =====
c=await ctx();p=await open(c);await p.click('#onbDemo');await p.waitForTimeout(300);if(await p.locator('#trX').isVisible())await p.click('#trX');
chk('O1 電波があるときは何も出ない',!(await vis(p,'#offl')));
await c.setOffline(true);await p.waitForTimeout(150);
chk('O2 電波がないと小さく「電波なし」と出る',await vis(p,'#offl')&&(await txt(p,'#offl')).includes('電波なし')&&!(await vis(p,'#hdSub')));
const hh=await p.locator('header').boundingBox();chk('O3 上の帯の高さは大きく変わらない',hh.height<110,hh);
await p.evaluate(t=>{const s=JSON.parse(localStorage.getItem('dezura-proto-v1'));s.days=s.days.filter(x=>x.date!==t);s.wdays=s.wdays.filter(x=>x.date!==t);localStorage.setItem('dezura-proto-v1',JSON.stringify(s));},TODAY);
await p.reload().catch(()=>{});await p.waitForTimeout(300);
if(await p.locator('#qkBtn').count()){await p.click('#qkBtn');await p.click('#qkGo');await p.waitForTimeout(120);}
st=await S(p);chk('O4 電波なしでも記録できる',st&&st.days.some(d=>d.date===TODAY));
await p.click('nav [data-v="sum"]').then(()=>p.evaluate(()=>document.querySelectorAll('details.fold').forEach(d=>d.open=true)));chk('O5 電波なしでも集計が見られる',await vis(p,'#dEarn')&&(await txt(p,'#dEarn')).includes('円'));
await c.setOffline(false);await p.waitForTimeout(150);chk('O6 電波が戻ると消える',!(await vis(p,'#offl'))&&await vis(p,'#hdSub'));
await c.close();

// ===== V 前の版のデータ =====
if(fs.existsSync(SP+'/v17.html')){
  c=await ctx();p=await open(c,'file://'+SP+'/v17.html');await p.click('#onbDemo');await p.waitForTimeout(300);if(await p.locator('#trX').isVisible())await p.click('#trX');const old=await S(p);await p.close();
  p=await open(c);st=await S(p);
  chk('V1 v17のデータがそのまま開ける（文字は大きめ・はじめの設定は出ない）',!(await vis(p,'#wizSheet'))&&await p.evaluate(()=>document.documentElement.classList.contains('fsl'))&&await vis(p,'#qkBtn')&&old.days.length===st.days.length);
  for(const v of ['sum','inv','exp']){await p.click('nav [data-v="'+v+'"]');}await p.click('#setBtn');await p.evaluate(()=>{const d=document.getElementById('setMore');if(d)d.open=true;});
  chk('V2 v17のデータで全部の画面がエラーなく開く',errs.length===0,errs);
  await c.close();}

// 横幅の狭いスマホ（375・360）
for(const w of [375,360]){c=await ctx({viewport:{width:w,height:740}});p=await open(c);await p.click('#onbDemo');await p.waitForTimeout(300);if(await p.locator('#trX').isVisible())await p.click('#trX');const ov={};
  for(const v of ['rec','sum','inv','exp','set']){await p.click(v==='set'?'#setBtn':'nav [data-v="'+v+'"]');await p.waitForTimeout(100);const o=await over();if(o>0)ov[v]=o;}
  chk('N'+w+' 幅'+w+'pxでも横にはみ出さない',Object.keys(ov).length===0,ov);await c.close();}

console.log('errors',JSON.stringify(errs));
console.log('TOTAL',ok,'OK',ng,'NG');
await b.close();})();
