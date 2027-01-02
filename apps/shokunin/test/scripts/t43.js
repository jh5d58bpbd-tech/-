// v33：残業代の付け方・取り消しの重なり・新しい現場・請求後の忘れた1日・入った額・今の締めの分・聞くことの増減
// 使い方：node t43.js 作業フォルダ [URL]（作業フォルダ/v32.html に v32 を置く。なければ v32 のデータの確認を飛ばす）
const {chromium,devices}=require('playwright');const fs=require('fs');
(async()=>{const SP=process.argv[2],U=process.argv[3]||'file:///home/user/-/apps/shokunin/pwa/index.html',SH=process.env.SHOT;
const hook=(src,name)=>{const t=fs.readFileSync(src,'utf8'),i=t.lastIndexOf('})();');if(i<0)throw new Error('窓口を足せない');fs.writeFileSync(SP+'/'+name,t.slice(0,i)+';window.__ev=function(c){return eval(c);};'+t.slice(i));return 'file://'+SP+'/'+name;};
const tag=U.includes('prototype')?'p':'n',H=hook(U.replace('file://',''),'t43_'+tag+'.html'),OLD=fs.existsSync(SP+'/v32.html')?hook(SP+'/v32.html','t43_'+tag+'old.html'):'';
const ev=(p,f,a)=>p.evaluate(([c,x])=>window.__ev('('+c+')')(x),[f.toString(),a]);
const b=await chromium.launch();const errs=[];let ok=0,ng=0;const KEY='dezura-proto-v1',AT='2027-01-08T19:00:00';
const chk=(n,c,x)=>{if(c){ok++;console.log('OK ',n);}else{ng++;console.log('NG ',n,x===undefined?'':JSON.stringify(x).slice(0,700));}};
const W=(p,n)=>p.waitForTimeout(n||120),T=async(p,q)=>(await p.locator(q).first().textContent()).replace(/\s+/g,' ').trim(),vis=(p,q)=>p.locator(q).first().isVisible(),S=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),KEY);
const open=async(st,o)=>{o=o||{};const c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:SH?2:1,acceptDownloads:true});
  if(st)await c.addInitScript(([k,x])=>{if(!sessionStorage.getItem('put')){localStorage.setItem(k,x);sessionStorage.setItem('put','1');}},[KEY,JSON.stringify(st)]);
  const p=await c.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>errs.push(e.message));await p.clock.setFixedTime(new Date(o.at||AT));await p.goto(o.url||H);await W(p,300);return [c,p];};
// 閉じて開き直す。file:// の読み直しは、テスト用のブラウザが保存領域ごと空にすることがある（前の版でも同じ）ので、保存された中身を取り出して新しく開く
const again=async(c,p)=>{const st=await S(p);await c.close();return open(st);};
const shot=async(p,n)=>{if(SH)await p.screenshot({path:SH+'/'+n+'.png'});};
const common={me:{name:'見本工業',reg:'T1234567890123',addr:'',tel:'',bank:'〇〇銀行 1'},wiz:1,a2hsOff:'2027-01-08',calOff:'2027-01-08',bkAt:'2027-01-08',bkN:999,wclose:31,issueDays:5,began:'2026-01-01',v23:1,fs:'l'};
const base=o=>Object.assign({},common,{clients:[{id:'c1',name:'A建設',close:31,pay:'m1end',otUnit:0},{id:'c2',name:'B工務店',close:20,pay:'m1end',otUnit:0}],
  sites:[{id:'s1',name:'A邸',clientId:'c1',addr:'〇〇市1',used:9},{id:'s2',name:'B邸',clientId:'c2',addr:'〇〇市2',used:5},{id:'s3',name:'Cビル',clientId:'c1',addr:'〇〇市3',used:1}],
  staff:[{id:'me',name:'自分',unit:25000,otUnit:0,rates:[]}],workers:[],days:[],wdays:[],invoices:[],expenses:[],wpays:[],v33:1},o||{});
const WK=[{id:'g1',name:'田中',daily:18500,otRate:0},{id:'g2',name:'佐藤',daily:16000,otRate:0}];
const D=(id,date,siteId,ninku,unit,ot,x)=>Object.assign({id,date,siteId,ninku,unit,ot:ot||0,otUnit:0,who:'me'},x||{});
const R=(id,date,siteId,workerId,amount,daily,ot,x)=>Object.assign({id,date,siteId,workerId,amount,daily,ot:ot||0,otRate:0},x||{});
const INV=(c,key,sub,o)=>Object.assign({id:'i'+c+key,clientId:c,key,issued:key+'-28',due:'2027-01-31',sub,total:sub+Math.floor(sub/10),gen:0,paid:null,pays:[],dun:[]},o||{});
const m3=p=>p.$$eval('#m3Btns button',a=>a.map(x=>[x.firstChild.textContent,x.classList.contains('ghost')]));
const more=p=>ev(p,()=>{document.getElementById('recMore').open=true;});
const otTap=async(p,v)=>{await more(p);await p.click('#otChips [data-o="'+v+'"]');await W(p);};
const date=async(p,d)=>{await ev(p,d=>{const e=document.getElementById('recDate');e.value=d;e.dispatchEvent(new Event('change'));},d);await p.locator('#recList').scrollIntoViewIfNeeded();await W(p,60);};
const goInv=async(p,c,k)=>{await ev(p,([c,k])=>{invMode="per";invSel={clientId:c,key:k};show("inv");},[c,k]);await W(p);};
const items=p=>p.$$eval('#invView .inv-items tbody tr',t=>t.map(r=>[...r.children].map(x=>x.textContent.trim())).filter(r=>r[0]));
const G={};

G.A=async()=>{// ① 残業の単価
  let [c,p]=await open(base());await otTap(p,2);
  chk('A1 初めて残業を押すと、残業代の付け方を聞く',await vis(p,'#otSheet')&&(await T(p,'#otS')).includes('はじめの1回だけ'));await shot(p,'ot_h');
  chk('A2 時間・人工・付けない の3つが選べる',(await T(p,'#otMs')).includes('時間で数える')&&(await T(p,'#otMs')).includes('人工で数える')&&(await T(p,'#otNone')).includes('付けない'));
  chk('A3 空のまま進めない',await (async()=>{await p.click('#otGo');await W(p);return await vis(p,'#otSheet');})());
  await p.click('#otNo');await W(p);chk('A4 やめると残業は「なし」のまま',(await p.locator('#otChips .sel').getAttribute('data-o'))==='0'&&!(await T(p,'#recBtn')).includes('残業'));
  await otTap(p,2);await p.fill('#otIn','3000');chk('A5 例が出る',(await T(p,'#otEx')).includes('6,000円'));await p.click('#otGo');await W(p);
  chk('A6 決めたら残業2時間が選ばれ、ボタンの額に入る（31,000円）',(await T(p,'#recBtn')).includes('残業2時間')&&(await T(p,'#recBtn')).includes('31,000円'),await T(p,'#recBtn'));
  await p.click('#recBtn');await W(p);let s=await S(p);chk('A7 記録に残業の額が入る',s.days[0].ot===2&&s.days[0].otUnit===3000&&s.staff[0].otUnit===3000,s.days);
  await date(p,'2027-01-07');await otTap(p,1);chk('A8 2回目からは聞かない',!(await vis(p,'#otSheet'))&&(await T(p,'#recBtn')).includes('28,000円'));await c.close();

  [c,p]=await open(base({staff:[{id:'me',name:'自分',unit:24750,otUnit:0,rates:[]}]}));await otTap(p,2);await p.click('#otMs [data-om="n"]');await W(p);await shot(p,'ot_n');
  chk('A9 人工で数える：例が出る（24,750円÷8時間×2時間＝6,187円・切り捨て）',(await T(p,'#otEx')).includes('6,187円'),await T(p,'#otEx'));await p.click('#otGo');await W(p);
  chk('A10 ボタンの額 30,937円',(await T(p,'#recBtn')).includes('30,937円'),await T(p,'#recBtn'));await p.click('#recBtn');await W(p);s=await S(p);chk('A11 記録は「8時間で1人工」',s.days[0].otN===8&&s.days[0].otUnit===0,s.days[0]);
  await goInv(p,'c1','2027-01');let it=await items(p);chk('A12 請求書の明細：0.25人工 × 24,750円 ＝ 6,187円',JSON.stringify(it[1].slice(2))==='["0.25","人工","24,750円","6,187円"]'&&it[1][0].includes('残業2時間'),it);
  chk('A13 請求額（税込 34,030円）',(await ev(p,()=>perDoc(client('c1'),'2027-01').total))===30937+3093);await shot(p,'inv_n');await c.close();

  [c,p]=await open(base({staff:[{id:'me',name:'自分',unit:20000,otN:6,otUnit:0,rates:[]}],days:[D('a','2027-01-05','s1',1,20000,2,{otN:6}),D('b','2027-01-06','s1',1,20000,1.5,{otN:6}),D('e','2027-01-07','s1',1,20000,2,{otNo:1})]}));
  await goInv(p,'c1','2027-01');it=await items(p);chk('A14 割り切れない時間は「1人工÷6」で出す（6,666円）。付けない残業は明細に出さない',it.some(r=>r[4]==='1人工÷6'&&r[5]==='6,666円')&&it.some(r=>r[2]==='0.25'&&r[5]==='5,000円')&&it.length===5,it);
  chk('A15 明細を足すと小計',(await ev(p,()=>perDoc(client('c1'),'2027-01').sub))===71666);
  const csv=await ev(p,()=>buildDayCsv(2027));chk('A16 CSVも同じ額・数え方',csv.includes('2,1人工÷6,26666')&&csv.includes('1.5,1人工÷6,25000')&&csv.includes('2,付けない,20000')&&csv.includes('71666'),csv);await c.close();

  [c,p]=await open(base());await otTap(p,2);await p.click('#otNone');await W(p);await p.click('#recBtn');await W(p);s=await S(p);chk('A17 付けない：時間だけ残り、額は0円',s.days[0].ot===2&&s.days[0].otNo===1&&s.staff[0].otNo===1&&(await ev(p,()=>dayAmt(S.days[0])))===25000);
  await goInv(p,'c1','2027-01');await p.click('#sentBtn');await W(p,200);chk('A18 付けないときは、送る前に止めない',(await S(p)).invoices.length===1,await vis(p,'#chkSheet'));await c.close();

  [c,p]=await open(base({staff:[{id:'me',name:'自分',unit:25000,otUnit:0,rates:[]},{id:'w1',name:'高橋',unit:18000,otUnit:0,rates:[]}]}));await p.click('#stChips [data-st="w1"]');await otTap(p,1);
  const w1=await T(p,'#otS');await p.fill('#otIn','3000');await p.click('#otGo');await W(p);const w2=await T(p,'#otS'),pre=await p.inputValue('#otIn');await p.fill('#otIn','2000');await p.click('#otGo');await W(p);
  chk('A19 2人なら、人ごとに1回ずつ聞く（2人目は前の額が入っている）',w1.includes('自分')&&w2.includes('高橋')&&pre==='3000');chk('A20 2人分の額（25,000＋3,000＋18,000＋2,000）',(await T(p,'#recBtn')).includes('48,000円'),await T(p,'#recBtn'));await c.close();

  [c,p]=await open(base({staff:[{id:'me',name:'自分',unit:25000,otUnit:3000,rates:[{k:'c',id:'c2',unit:0,ot:0}]}]}));await p.click('#siteChips [data-s="s2"]');await otTap(p,1);
  chk('A21 元請ごとの残業が空（前の版の0円）なら、その元請の分だけ聞く',await vis(p,'#otSheet')&&(await T(p,'#otS')).includes('B工務店'));await p.fill('#otIn','2500');await p.click('#otGo');await W(p);s=await S(p);
  chk('A22 いつもの残業（3,000円）は変わらない',s.staff[0].otUnit===3000&&s.staff[0].rates[0].ot===2500&&(await T(p,'#recBtn')).includes('27,500円'),s.staff);await c.close();

  [c,p]=await open(base({workers:WK}));await p.click('#whoW');await p.click('#wChips [data-w="g1"]');await otTap(p,2);chk('A23 外注さんも、初めての残業で聞く',await vis(p,'#otSheet')&&(await T(p,'#otS')).includes('田中さん'));
  await p.click('#otMs [data-om="n"]');await p.click('#otGo');await W(p);chk('A24 日当18,500円÷8時間×2時間＝4,625円',(await T(p,'#recBtn')).includes('23,125円'),await T(p,'#recBtn'));await p.click('#recBtn');await W(p);s=await S(p);
  chk('A25 外注さんの記録',s.wdays[0].otN===8&&s.wdays[0].otRate===0&&(await ev(p,()=>wAmt(S.wdays[0])))===23125,s.wdays);await c.close();
  // 計算の正しさ：人工で数える残業を、分数のまま（BigInt）の計算と全部くらべる
  [c,p]=await open(base());const bad=await ev(p,()=>{const o=[];let n=0;for(let u=15000;u<=32000;u+=7)for(const h of [8,6,5,4])for(const t of [0.5,1,1.5,2,3]){n++;const a=otCalc(t,u,h,0),e=Number(BigInt(t*2)*BigInt(u)/BigInt(h*2));if(a!==e)o.push([u,h,t,a,e]);}return [n,o];});
  chk('A26 人工で数える残業 '+bad[0]+'通りが、分数のままの計算と1円まで同じ',!bad[1].length&&bad[0]>40000,bad[1].slice(0,3));await c.close();};

G.B=async()=>{// ① あとから入れる・送る前に止める
  const ds=[D('a','2026-12-03','s1',1,25000,2),D('b','2026-12-04','s1',1,25000,1),D('e','2026-12-05','s1',1,25000,3,{otUnit:2800}),D('f','2026-11-05','s1',1,25000,2),D('g','2026-12-25','s2',1,25000,1)];
  let [c,p]=await open(base({days:ds,invoices:[INV('c1','2026-11',25000)]}));await goInv(p,'c1','2026-12');await p.click('#pdfBtn');await W(p,200);
  chk('B1 残業代が0円の日があると、PDFを作る前に赤で止まる',await vis(p,'#chkSheet')&&(await T(p,'#chkList')).includes('⚠ 0円')&&(await p.locator('#chkGo').isDisabled())&&(await T(p,'#chkQ')).includes('12/3'),await T(p,'#chkList'));await shot(p,'chk_ot');
  await p.click('#chkNo');await p.click('#sentBtn');await W(p,200);chk('B2 「請求済み」も止まる',await vis(p,'#chkSheet')&&(await S(p)).invoices.length===1);
  await p.click('#chkOt');await W(p);chk('B3 その場で決められる（2日分）',await vis(p,'#otSheet')&&(await T(p,'#otS')).includes('2日分'));await shot(p,'chk_ot2');await p.fill('#otIn','3000');await p.click('#otGo');await W(p,200);let s=await S(p);
  chk('B4 0円の2日だけに入り、額があった日（2,800円）と請求済みの日は変わらない',s.days.find(d=>d.id==='a').otUnit===3000&&s.days.find(d=>d.id==='b').otUnit===3000&&s.days.find(d=>d.id==='e').otUnit===2800&&s.days.find(d=>d.id==='f').otUnit===0,s.days);
  chk('B5 赤が消えて進める',!(await T(p,'#chkList')).includes('⚠ 0円')&&!(await p.locator('#chkGo').isDisabled()),await T(p,'#chkGo'));await p.click('#chkGo');await W(p,200);s=await S(p);
  chk('B6 請求額は 75,000＋6,000＋3,000＋8,400＝92,400円（税込101,640円）',s.invoices.length===2&&s.invoices[1].sub===92400&&s.invoices[1].total===101640,s.invoices[1]&&s.invoices[1].total);await c.close();

  [c,p]=await open(base({days:ds,invoices:[INV('c1','2026-11',25000)]}));await otTap(p,1);await p.fill('#otIn','3000');await p.click('#otGo');await W(p,200);
  chk('B7 あとから単価を決めたら「3日分に入れますか」と聞く',await vis(p,'#m3')&&(await T(p,'#m3')).includes('3日分')&&(await T(p,'#m3')).includes('12,000円'),await T(p,'#m3'));await shot(p,'ot_fill');
  await p.click('#m3Btns [data-m3="0"]');await W(p,200);s=await S(p);chk('B8 入れる：0円だった3日だけ（請求済みの11月と、2,800円の日は変えない）',['a','b','g'].every(i=>s.days.find(d=>d.id===i).otUnit===3000)&&s.days.find(d=>d.id==='f').otUnit===0&&s.days.find(d=>d.id==='e').otUnit===2800);
  chk('B9 そのまま残業1時間が選ばれている',(await T(p,'#recBtn')).includes('残業1時間'));await c.close();

  [c,p]=await open(base({days:ds}));await otTap(p,1);await p.fill('#otIn','3000');await p.click('#otGo');await W(p,200);await p.click('#m3Btns [data-m3="1"]');await W(p);s=await S(p);chk('B10 入れない：0円のまま。次の残業では、もう聞かない',s.days.find(d=>d.id==='a').otUnit===0&&(await T(p,'#recBtn')).includes('28,000円'));
  await goInv(p,'c1','2026-12');await p.click('#sentBtn');await W(p,200);chk('B11 入れないを選んでも、請求の前に止まる',await vis(p,'#chkOt'));await p.click('#chkOt');await W(p);chk('B12 決めてある額がはじめから入っている',(await p.inputValue('#otIn'))==='3000');
  await p.click('#otNone');await W(p,200);s=await S(p);chk('B13 この分だけ「付けない」にできる（いつもの決め方は変わらない）',s.days.find(d=>d.id==='a').otNo===1&&s.staff[0].otUnit===3000&&!s.staff[0].otNo,s.staff);await c.close();

  [c,p]=await open(base({days:ds.slice(0,2)}));await ev(p,()=>show('set'));await p.click('#staffList [data-est="me"]');await ev(p,()=>{document.getElementById('stMore').open=true;});await p.fill('#stOt','3000');await p.click('#stAdd');await W(p,200);chk('B14 設定で入れたときも聞く',await vis(p,'#m3')&&(await T(p,'#m3')).includes('2日分'));
  await p.click('#m3Btns [data-m3="0"]');await W(p);s=await S(p);chk('B15 2日分に入る',s.days.every(d=>d.otUnit===3000)&&s.staff[0].otUnit===3000);
  await p.click('#staffList [data-est="me"]');chk('B16 設定の欄に「時間で数える」が出る',(await p.inputValue('#stOtM'))==='h'&&(await p.inputValue('#stOt'))==='3000');await p.selectOption('#stOtM','n8');chk('B17 人工で数えるを選ぶと、額の欄は隠れる',!(await vis(p,'#stOt')));await p.click('#stAdd');await W(p,200);s=await S(p);
  chk('B18 人工に変えても、額が入っている記録は黙って変えない',s.staff[0].otN===8&&s.staff[0].otUnit===0&&s.days.every(d=>d.otUnit===3000&&!d.otN)&&!(await vis(p,'#m3')),s.staff);chk('B19 一覧に「8時間で1人工」',(await T(p,'#staffList')).includes('残業 8時間で1人工'));await c.close();

  // 外注さん：払う前に止まる
  [c,p]=await open(base({workers:WK,wdays:[R('x','2026-12-03','s1','g1',1,18500,2),R('y','2026-12-04','s1','g1',1,18500,0),R('z','2026-12-05','s1','g1',1,18500,1,{otRate:2000})]}));
  await ev(p,()=>{wpUn=true;show('sum');foldTo('wpTitle');});await W(p);chk('B20 一覧にも「残業代が0円の日があります」',(await T(p,'#wpList')).includes('残業代が0円の日があります'));await ev(p,()=>openWpay('g1','2026-12'));await W(p);
  chk('B21 払う前の確認：赤で止まり「払った」を押せない',await vis(p,'#wpOt0')&&(await p.locator('#wpayGo').isDisabled()));await p.locator('#wpOt0').scrollIntoViewIfNeeded();await shot(p,'wpay_ot');
  await p.click('#wpOt0 [data-wa="ot"]');await W(p);await p.fill('#otIn','2750');await p.click('#otGo');await W(p,200);chk('B22 決めると押せるようになり、額が直る（55,500＋5,500＋2,000＝63,000 → 税込69,300円）',!(await vis(p,'#wpOt0'))&&!(await p.locator('#wpayGo').isDisabled())&&(await T(p,'#wpayInfo')).includes('69,300円'),await T(p,'#wpayInfo'));
  await p.click('#wpayGo');await W(p);s=await S(p);chk('B23 払った額も同じ',s.wpays.length===1&&s.wpays[0].amount===69300&&s.workers[0].otRate===2750,s.wpays);await c.close();
  [c,p]=await open(base({workers:WK,wdays:[R('x','2026-12-03','s1','g1',1,18500,2)]}));await ev(p,()=>openPm('g1','2026-12'));await W(p);await p.click('#pmSend');await W(p);chk('B24 支払明細書を送る前にも止まる',await vis(p,'#otSheet'));await p.click('#otNone');await W(p,200);chk('B25 付けないにすると、明細書に戻る',await vis(p,'#pmSheet')&&!(await vis(p,'#otSheet')));await c.close();};

G.C=async()=>{// ② 取り消すの重なり
  const st=base({clients:[{id:'c1',name:'A建設',close:31,closeAsk:1,pay:'m1end',otUnit:0}],sites:[{id:'s1',name:'A邸',clientId:'c1',addr:'x',used:9}],days:[D('a','2027-01-07','s1',1,25000)]});
  let [c,p]=await open(st);await p.click('#qk1');await W(p);chk('C1 記録したら「取り消す」が出る',await vis(p,'#undoBtn')&&(await S(p)).days.length===2);
  await p.click('#hmCd [data-cd="ask"]');await W(p);chk('C2 締め日を選ぶ画面を開くと「取り消す」は閉じる',await vis(p,'#clSheet')&&!(await p.locator('#toast').evaluate(e=>e.classList.contains('act'))));
  const hit=await p.evaluate(()=>{const b=document.querySelector('#clC [data-cl="25"]').getBoundingClientRect();const e=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return e.closest('[data-cl]')?e.closest('[data-cl]').dataset.cl:e.id;});chk('C3 25日を押すと25日になり、今日の出面は消えない',hit==='25');await p.click('#clC [data-cl="25"]');await W(p);let s=await S(p);chk('C4 出面はそのまま2件',s.days.length===2&&s.clients[0].close===25);await c.close();
  [c,p]=await open(st);await p.click('#qk1');await W(p);const d0=(await S(p)).days[1];await p.click('#undoBtn');await W(p);chk('C5 取り消すと「元に戻す」が出る',(await T(p,'#undoBtn'))==='元に戻す'&&(await S(p)).days.length===1&&(await T(p,'#toast')).includes('1/8'),await T(p,'#toast'));await shot(p,'redo');
  await p.click('#undoBtn');await W(p);s=await S(p);chk('C6 押しまちがいで消えた出面が、そのまま戻る',s.days.length===2&&JSON.stringify(s.days[1])===JSON.stringify(d0));await p.click('#histGo');await W(p);chk('C7 履歴にも残る（あとからでも戻せる）',(await T(p,'#histList')).includes('元に戻した'));await p.click('#histClose');await c.close();
  // どの画面を開いても閉じる
  [c,p]=await open(st);const all=await p.$$eval('.modal',a=>a.map(x=>x.id));let bad=[];for(const id of all){await ev(p,()=>{undoToast('テスト',function(){});});await ev(p,i=>{document.getElementById(i).hidden=false;},id);await W(p,30);if(await p.locator('#toast').evaluate(e=>e.classList.contains('act')))bad.push(id);await ev(p,i=>{document.getElementById(i).hidden=true;},id);await W(p,10);}
  chk('C8 下から出る画面 '+all.length+'枚のどれを開いても「取り消す」は残らない',!bad.length&&all.length>=17,bad);
  await ev(p,()=>{document.getElementById('chkSheet').hidden=false;undoToast('テスト',function(){});});await W(p,250);const pos=await p.evaluate(()=>{const t=document.getElementById('toast').getBoundingClientRect();return [t.top,t.bottom];});chk('C9 画面を開いたままの操作のあとは、上に出る（下の選択肢と離れる）',pos[0]<40&&pos[1]<120,pos);
  await ev(p,()=>{hideToast();document.getElementById('chkSheet').hidden=true;});await W(p);await ev(p,()=>undoToast('テスト',function(){}));await W(p,250);chk('C10 画面がないときは、今までどおり下に出る',(await p.evaluate(()=>document.getElementById('toast').getBoundingClientRect().top))>400);await c.close();
  // 上書きの取り消し → 元に戻す
  [c,p]=await open(base({days:[D('a','2027-01-08','s1',1,25000)]}));await p.click('#nkChips [data-n="0.5"]');await p.click('#recBtn');await W(p);chk('C11 2件目は「上書きする」が先で目立ち、「追加する」は目立たせない',JSON.stringify(await m3(p))===JSON.stringify([['上書きする',false],['追加する',true],['やめる',true]]),await m3(p));
  await p.click('#m3Btns [data-m3="0"]');await W(p);await p.click('#undoBtn');await W(p);s=await S(p);chk('C12 上書きを取り消すと、前の記録に戻る',s.days.length===1&&s.days[0].id==='a'&&(await T(p,'#toast')).includes('前の記録に戻しました'));await p.click('#undoBtn');await W(p);s=await S(p);chk('C13 元に戻すと、上書きした0.5人工になる',s.days.length===1&&s.days[0].ninku===0.5);
  await ev(p,()=>document.querySelector('#recList [data-del]').click());await W(p);await p.click('#undoBtn');await W(p);chk('C14 ×で消した分も、取り消すで戻る',(await S(p)).days.length===1);await c.close();};

G.D=async()=>{// ③ 新しい現場 ⑤ 新しい元請の単価
  let [c,p]=await open(base({staff:[{id:'me',name:'自分',unit:23500,otUnit:3000,rates:[]}]}));await p.click('#nsOpen');await W(p);
  chk('D1 名前が空のうちは、前の現場に記録できない',(await T(p,'#recBtn')).includes('現場の名前を入れてください')&&(await p.locator('#recBtn').getAttribute('aria-disabled'))==='true',await T(p,'#recBtn'));await p.click('#recBtn',{force:true});await W(p);chk('D2 押しても記録されない',(await S(p)||{days:[]}).days.length===0);
  await p.fill('#nsName','D邸');chk('D3 ボタンが「現場を追加して記録する」になり、新しい現場の名前が出る',(await T(p,'#recBtn')).startsWith('現場を追加して記録する')&&(await T(p,'#recBtn')).includes('D邸'),await T(p,'#recBtn'));await p.locator('#nsBox').scrollIntoViewIfNeeded();await shot(p,'ns');
  await p.click('#recBtn');await W(p);let s=await S(p);chk('D4 その名前の現場に記録される',s.sites.length===4&&s.sites[3].name==='D邸'&&s.days.length===1&&s.days[0].siteId===s.sites[3].id&&(await T(p,'#toast')).includes('「D邸」を追加して'),s.days);
  await p.click('#recBtn');await W(p);chk('D5 続けて押しても二重に入らない',(await S(p)).days.length===1);
  await p.click('#undoBtn').catch(()=>{});await c.close();
  [c,p]=await open(base({staff:[{id:'me',name:'自分',unit:23500,otUnit:3000,rates:[]},{id:'w1',name:'高橋',unit:18000,otUnit:0,rates:[]}]}));await p.click('#nsOpen');await p.fill('#nsName','E邸');await p.selectOption('#nsClient','__new');await W(p);
  chk('D6 新しい元請：人ごとの単価（いつもと同じ）と「変える」が1行出る',(await T(p,'#ncRate')).includes('自分 23,500円')&&(await T(p,'#ncRate')).includes('高橋 18,000円')&&(await T(p,'#ncRate')).includes('いつもと同じ')&&(await T(p,'#ncRate')).includes('変える'),await T(p,'#ncRate'));await p.locator('#ncRate').scrollIntoViewIfNeeded();await shot(p,'nc');
  chk('D7 元請の名前が空なら止まる',(await T(p,'#recBtn')).includes('元請の名前を入れてください'));await p.fill('#ncName','E建設');chk('D8 変えなければ、いつもの単価',(await T(p,'#recBtn')).includes('23,500円'),await T(p,'#recBtn'));
  await p.click('#ncRate [data-nr]');await p.fill('#ncRate_me','24750');await W(p);chk('D9 変えると、ボタンの額も変わる',(await T(p,'#recBtn')).includes('24,750円'));await shot(p,'nc2');await p.click('#recBtn');await W(p);s=await S(p);
  const nc=s.clients[2];chk('D10 単価は人ごと・その元請だけに入る（いつもの単価は変わらない）',nc.name==='E建設'&&s.days[0].unit===24750&&s.staff[0].unit===23500&&JSON.stringify(s.staff[0].rates)===JSON.stringify([{k:'c',id:nc.id,unit:24750,ot:null}])&&s.staff[1].rates.length===0,s.staff);
  await ev(p,()=>show('set'));chk('D11 設定の元請の一覧に、人ごとの単価が見える',(await T(p,'#clientList')).includes('自分 24,750円・高橋 18,000円'),await T(p,'#clientList'));
  chk('D12 設定で元請を足すときも1行出る',(await T(p,'#cRate')).includes('いつもと同じ'));await p.fill('#cName','F組');await p.click('#cRate [data-nr]');await p.fill('#cRate_w1','19000');await p.click('#cAdd');await W(p);s=await S(p);chk('D13 設定から足した元請も、人ごとに入る',s.clients[3].name==='F組'&&s.staff[1].rates[0].unit===19000&&s.staff[1].rates[0].id===s.clients[3].id&&!s.staff[0].rates.some(r=>r.id===s.clients[3].id));await c.close();
  [c,p]=await open(base({staff:[{id:'me',name:'自分',unit:23500,otUnit:0,rates:[]}]}));await p.click('#nsOpen');await p.selectOption('#nsClient','__new');await W(p);chk('D14 1人のときは「単価 23,500円（いつもと同じ）・変える」',(await T(p,'#ncRate')).replace(/\s/g,'')==='単価23,500円（いつもと同じ）変える',await T(p,'#ncRate'));
  await p.click('#nsCancel');await W(p);chk('D15 やめると、いつものボタンに戻る',(await T(p,'#recBtn')).startsWith('記録する'));await p.click('#nsOpen');await p.fill('#nsName','G邸');await p.click('#siteChips [data-s="s3"]');await W(p);chk('D16 途中で別の現場を選んだら、新しい現場の枠は閉じる',!(await vis(p,'#nsBox'))&&(await T(p,'#recBtn')).includes('Cビル'));
  await p.click('#nsOpen');await p.fill('#nsName','A邸');await p.selectOption('#nsClient','c1');await p.click('#recBtn');await W(p);s=await S(p);chk('D17 同じ名前がもうあれば、増やさずにその現場へ',s.sites.length===3&&s.days[0].siteId==='s1');
  await p.click('#nsOpen');await p.fill('#nsName','H邸');await p.click('#nsSave');await W(p);chk('D18 「追加して選ぶ」は今までどおり',(await S(p)).sites.length===4&&(await T(p,'#recBtn')).includes('H邸')&&(await S(p)).days.length===1);await c.close();
  [c,p]=await open(base({workers:WK}));await p.click('#whoW');await p.click('#wChips [data-w="g1"]');await p.click('#nsOpen');await p.fill('#nsName','J邸');chk('D19 外注さんの出面でも同じ',(await T(p,'#recBtn')).startsWith('現場を追加して記録する')&&(await T(p,'#recBtn')).includes('J邸'));await p.click('#recBtn');await W(p);s=await S(p);chk('D20 新しい現場に外注さんが入る',s.wdays.length===1&&s.wdays[0].siteId===s.sites[3].id);await c.close();};

G.E=async()=>{// ④ 請求済みのあとの忘れた1日
  const ds=[D('a','2026-12-03','s1',1,25000),D('b','2026-12-04','s1',1,25000)],iv=INV('c1','2026-12',50000);
  let [c,p]=await open(base({days:ds,invoices:[iv]}));await goInv(p,'c1','2026-12');await ev(p,()=>show('rec'));await date(p,'2026-12-10');await p.click('#recBtn');await W(p);
  chk('E1 「次の締めに入れる」が先、「請求済みを取り消して直す」が下',JSON.stringify((await m3(p)).map(x=>x[0]))===JSON.stringify(['次の締めに入れる','「請求済み」を取り消して直す','やめる'])&&(await m3(p))[1][1],await m3(p));await shot(p,'late');
  chk('E2 どの締めの請求書に載るか書いてある',(await T(p,'#m3Btns')).includes('1月締め')&&(await T(p,'#m3Btns')).includes('12/10')&&(await T(p,'#m3Msg')).includes('55,000円'),await T(p,'#m3'));
  await p.click('#m3Btns [data-m3="2"]');await W(p);chk('E3 やめると何も変わらない',(await S(p)).days.length===2&&(await S(p)).invoices.length===1);
  await p.click('#recBtn');await W(p);await p.click('#m3Btns [data-m3="0"]');await W(p);let s=await S(p);chk('E4 次の締めに入る（働いた日は12/10のまま）',s.days.length===3&&s.days[2].date==='2026-12-10'&&s.days[2].bill==='2027-01'&&s.invoices.length===1,s.days[2]);chk('E5 どこに入れたか知らせる',(await T(p,'#toast')).includes('1月締めの請求書に入れます'),await T(p,'#toast'));
  await goInv(p,'c1','2026-12');chk('E6 送った12月の請求書は変わらない',!(await vis(p,'#invChg'))&&(await ev(p,()=>invoiceFor('c1','2026-12').total))===55000&&(await items(p)).length===2);
  await goInv(p,'c1','2027-01');const it=await items(p);chk('E7 1月の請求書に「12月分」と日付つきで載る',it.length===1&&it[0][0]==='A邸（12月分）'&&it[0][1].startsWith('12/10')&&it[0][5]==='25,000円',it);await shot(p,'late_inv');
  chk('E8 年間集計は働いた日の月（12月）で数える',(await ev(p,()=>[salesOf('2026-12','bill'),salesOf('2027-01','bill')])).join()==='75000,0');chk('E9 CSVの「締め」は1月締め',(await ev(p,()=>buildDayCsv(2026))).split('\r\n').some(l=>l.includes('2026-12-10')&&l.includes('1月締め')));
  await ev(p,()=>show('rec'));await date(p,'2026-12-10');chk('E10 記録の一覧に「1月締めに入れる」',(await T(p,'#recList')).includes('1月締めに入れる'));await ev(p,()=>{const d=S.days.find(x=>x.bill);document.querySelector('#recList [data-del="'+d.id+'"]').click();});await W(p);chk('E11 請求前なら消せる',(await S(p)).days.length===2);await p.click('#undoBtn');await W(p);
  await goInv(p,'c1','2027-01');await p.click('#sentBtn');await W(p,200);if(await vis(p,'#chkGo')){await p.click('#chkGo');await W(p);}await ev(p,()=>show('rec'));await date(p,'2026-12-10');await ev(p,()=>{const d=S.days.find(x=>x.bill);document.querySelector('#recList [data-del="'+d.id+'"]').click();});await W(p);chk('E12 1月を請求したあとは消せない',(await S(p)).days.length===3&&(await T(p,'#toast')).includes('請求済みの記録は消せません'));
  await date(p,'2026-12-11');await p.click('#recBtn');await W(p);chk('E13 次の締めも請求済みなら、その次（2月締め）',(await T(p,'#m3Btns')).includes('2月締め'));await p.click('#m3Btns [data-m3="0"]');await W(p);chk('E14 2月に入る',(await S(p)).days[3].bill==='2027-02');await c.close();

  [c,p]=await open(base({days:ds,invoices:[iv]}));await date(p,'2026-12-10');await p.click('#recBtn');await W(p);await p.click('#m3Btns [data-m3="1"]');await W(p);s=await S(p);chk('E15 取り消して直す：請求済みが外れ、12月に入る',s.invoices.length===0&&s.days.length===3&&!s.days[2].bill&&(await ev(p,()=>perDoc(client('c1'),'2026-12').total))===82500,s.days[2]);chk('E16 作り直すことを知らせる',(await T(p,'#toast')).includes('12月締めの請求書を作り直してください'));
  await p.click('#undoBtn');await W(p);s=await S(p);chk('E17 取り消すと、出面も請求済みも元どおり',s.days.length===2&&s.invoices.length===1&&s.invoices[0].id==='ic12026-12'&&(await T(p,'#toast'))==='取り消しました',await T(p,'#toast'));await c.close();
  for(const [n,o] of [['入金済み',{paid:'2027-01-05',pays:[{id:'q',d:'2027-01-05',a:55000,k:'入金'}]}],['一部入金',{pays:[{id:'q',d:'2027-01-05',a:10000,k:'入金'}]}]]){[c,p]=await open(base({days:ds,invoices:[INV('c1','2026-12',50000,o)]}));await date(p,'2026-12-10');await p.click('#recBtn');await W(p);chk('E18 '+n+'のあとは「次の締め」だけ',JSON.stringify((await m3(p)).map(x=>x[0]))===JSON.stringify(['次の締めに入れる','やめる']),await m3(p));if(n==='入金済み')await shot(p,'late_paid');await c.close();}
  // 同じ日にもう請求済みの記録がある
  [c,p]=await open(base({days:ds,invoices:[iv]}));await date(p,'2026-12-03');await p.click('#recBtn');await W(p);await p.click('#m3Btns [data-m3="0"]');await W(p);chk('E19 請求済みの記録は上書きできない（追加かやめるだけ）',JSON.stringify((await m3(p)).map(x=>x[0]))===JSON.stringify(['追加する','やめる'])&&(await T(p,'#m3Msg')).includes('請求済み'),await m3(p));await p.click('#m3Btns [data-m3="1"]');await W(p);chk('E20 やめたら請求済みもそのまま',(await S(p)).invoices.length===1&&(await S(p)).days.length===2);await c.close();
  // 週の表・昨日と同じ・今日の出面
  [c,p]=await open(base({days:ds,invoices:[iv]}));await date(p,'2026-12-10');await p.click('#modeWeek');await W(p);await p.click('#wkRows [data-wd="2026-12-09"][data-wn="1"]');await W(p);chk('E21 まとめて入力でも同じように聞く',(await T(p,'#m3')).includes('次の締めに入れる'));await p.click('#m3Btns [data-m3="0"]');await W(p);s=await S(p);chk('E22 次の締めに入る',s.days[2].date==='2026-12-09'&&s.days[2].bill==='2027-01');
  await p.click('#wkRows [data-wd="2026-12-09"][data-wn="0.5"]');await W(p);s=await S(p);chk('E23 直しても次の締めのまま',s.days[2].ninku===0.5&&s.days[2].bill==='2027-01');await p.click('#wkPrev');await W(p);chk('E24 請求済みの日は押せない',await p.locator('#wkRows [data-wd="2026-12-03"][data-wn="1"]').isDisabled());await c.close();
  [c,p]=await open(base({days:ds,invoices:[iv]}));await date(p,'2026-12-05');await more(p);await p.click('#copyBtn');await W(p);chk('E25 「前日と同じ」でも聞く',(await T(p,'#m3')).includes('次の締めに入れる'));await p.click('#m3Btns [data-m3="0"]');await W(p);chk('E26 次の締めに入る',(await S(p)).days[2].bill==='2027-01');await c.close();
  const td=[D('a','2027-01-07','s1',1,25000)];for(const q of ['1','2']){[c,p]=await open(base({days:td,invoices:[INV('c1','2027-01',25000)]}));await p.click(q==='1'?'#qk1':'#qkBtn');await W(p);if(q==='2'){await p.click('#qkGo');await W(p);}await p.click('#m3Btns [data-m3="0"]');await W(p);s=await S(p);chk('E27 今日の出面（'+(q==='1'?'1タップ':'直して記録')+'）でも次の締めに入れられる',s.days.length===2&&s.days[1].bill==='2027-02',s.days);await c.close();}
  // 履歴から戻す・単価を直すとき
  [c,p]=await open(base({days:ds.concat(D('z','2026-12-10','s1',1,25000,0,{bill:'2027-01'})),invoices:[iv]}));await ev(p,()=>show('set'));await p.click('#staffList [data-est="me"]');await p.fill('#stUnit','26000');await p.click('#stAdd');await W(p);chk('E28 単価を直すとき、次の締めに入れた日は「まだ請求していない」に数える',(await T(p,'#m3')).includes('請求済みの出面 2件')&&(await T(p,'#m3')).includes('1件'),await T(p,'#m3'));await c.close();};

G.F=async()=>{// 入った額
  const ds=[D('a','2026-12-03','s1',1,25000)],iv=o=>INV('c1','2026-12',346687,Object.assign({total:381355},o||{}));
  const pb=async o=>{const r=await open(base({days:ds,invoices:[iv(o)]}));await goInv(r[1],'c1','2026-12');return r;};
  let [c,p]=await pb();chk('F1 入った額に、全額がはじめから入っている',(await p.inputValue('#pbGot'))==='381355'&&!(await vis(p,'#pbWhy'))&&(await T(p,'#paidBtn')).includes('381,355円'));await p.locator('#paidBtn').scrollIntoViewIfNeeded();await shot(p,'pay_full');
  await p.click('#paidBtn');await W(p);let s=await S(p);chk('F2 そのまま押せば入金済み（1回押すだけ）',s.invoices[0].paid==='2027-01-08'&&s.invoices[0].pays.length===1&&s.invoices[0].pays[0].a===381355);await p.click('#undoBtn');await W(p);chk('F3 取り消せる',(await S(p)).invoices[0].paid===null&&(await S(p)).invoices[0].pays.length===0);
  await p.fill('#pbGot','380695');await W(p);chk('F4 少なく直したときだけ、4つから選ばせる',await vis(p,'#pbWhy')&&(await p.$$eval('#pbWhy [data-pw]',a=>a.map(x=>x.textContent))).join('|')==='手数料で引かれた|会費などで引かれた|材料と相殺|残りはあとで入る'&&(await T(p,'#pbWhyT')).includes('660円'));
  await p.click('#paidBtn');await W(p);chk('F5 選ばないと進めない',(await S(p)).invoices[0].pays.length===0);await p.locator('#pbWhy').scrollIntoViewIfNeeded();await p.click('#pbWhy [data-pw="fee"]');await W(p);await shot(p,'pay_less');await p.click('#paidBtn');await W(p);s=await S(p);
  chk('F6 手数料660円：入金380,695円＋手数料660円で入金済み・残り0円',JSON.stringify(s.invoices[0].pays.map(x=>[x.k,x.a]))==='[["入金",380695],["手数料",660]]'&&s.invoices[0].paid==='2027-01-08'&&(await ev(p,()=>invRest(S.invoices[0])))===0,s.invoices[0].pays);
  chk('F7 集計の入金ベースでも、売上は請求額の税抜のまま',(await ev(p,()=>salesOf('2027-01','paid')))===346687);chk('F8 CSVに手数料の行',(await ev(p,()=>buildInvCsv(2027))).includes('手数料,660'));chk('F9 お金の予定の「今月すでに入金」は、入った額だけ',(await ev(p,()=>{renderCf();return document.getElementById('cfBody').textContent;})).includes('入金 380,695円'));await c.close();
  for(const [w,k] of [['kai','会費など'],['off','相殺']]){[c,p]=await pb();await p.fill('#pbGot','377542');await p.click('#pbWhy [data-pw="'+w+'"]');await p.click('#paidBtn');await W(p);s=await S(p);chk('F10 '+k+' 3,813円で入金済み',s.invoices[0].pays[1].k===k&&s.invoices[0].pays[1].a===3813&&!!s.invoices[0].paid);await c.close();}
  [c,p]=await pb();await p.fill('#pbGot','300000');await p.click('#pbWhy [data-pw="later"]');await W(p);chk('F11 あとで入る：ボタンの言葉が変わる',(await T(p,'#paidBtn'))==='300,000円 だけ記録する',await T(p,'#paidBtn'));await p.click('#paidBtn');await W(p);s=await S(p);chk('F12 入金待ちのまま、残り81,355円',!s.invoices[0].paid&&(await ev(p,()=>invRest(S.invoices[0])))===81355);chk('F13 次は残りの額がはじめから入っている',(await p.inputValue('#pbGot'))==='81355');
  await p.fill('#pbGot','90000');await W(p);await p.click('#paidBtn');await W(p);chk('F14 残りより多い額は記録できない',(await S(p)).invoices[0].pays.length===1&&(await T(p,'#toast')).includes('多い額'));await p.fill('#pbGot','');await p.click('#paidBtn');await W(p);chk('F15 空では進めない',(await S(p)).invoices[0].pays.length===1);await c.close();
  // 一覧の「入金済みにする」
  [c,p]=await open(base({days:ds,invoices:[iv()]}));await ev(p,()=>goSumList(true));await W(p);await p.click('#sumList [data-paid]');await W(p);chk('F16 一覧の「入金済みにする」にも入った額',(await p.inputValue('#payGot'))==='381355');await p.fill('#payGot','380695');await p.click('#payWhy [data-pw="fee"]');await W(p);await shot(p,'pay_sheet');await p.click('#payYes');await W(p);s=await S(p);chk('F17 手数料も一緒に記録できる',s.invoices[0].pays.length===2&&s.invoices[0].paid==='2027-01-08');await c.close();
  [c,p]=await open(base({days:ds,invoices:[iv()]}));await ev(p,()=>goSumList(true));await W(p);await p.click('#sumList [data-paid]');await W(p);await p.click('#payYes');await W(p);chk('F18 全額なら、日付を見て1回押すだけ',!!(await S(p)).invoices[0].paid);[c,p]=await again(c,p);chk('F19 開き直しても同じ',(await ev(p,()=>S.invoices[0].pays[0].a))===381355);await c.close();
  [c,p]=await pb({pays:[{id:'z',d:'2027-01-06',a:660,k:'手数料'},{id:'y',d:'2027-01-06',a:10,k:'会費など'}]});chk('F20 新しい種類は、開き直しても「入金」に変わらない',(await ev(p,()=>S.invoices[0].pays.map(x=>x.k).join()))==='手数料,会費など');await c.close();};

G.G=async()=>{// 昨日と同じ・今回だけ・外注さんの2件目・今の締めの分・聞くことの増減
  const y=[D('a','2027-01-07','s1',1,28000,2,{otUnit:3000})],yw=[R('x','2027-01-07','s1','g1',1,18500,2,{otRate:2000})];
  let [c,p]=await open(base({staff:[{id:'me',name:'自分',unit:23500,otUnit:3000,rates:[]}],workers:WK,days:y,wdays:yw,expenses:[{id:'e',date:'2027-01-07',cat:'材料費',amount:500,siteId:'s1',memo:'釘'}]}));
  chk('G1 1タップの言葉に残業を出さない',!(await T(p,'#qk1S')).includes('残業'),await T(p,'#qk1S'));chk('G2 前の日と単価がちがうときだけ、単価が出る（23,500円・前は28,000円）',(await T(p,'#qk1S')).includes('単価は 23,500円（前は 28,000円）'),await T(p,'#qk1S'));await shot(p,'qk1_unit');
  await p.click('#qk1');await W(p);let s=await S(p);chk('G3 写すのは現場・人工・外注さんだけ（残業・経費は写さない）',s.days[1].ot===0&&s.days[1].otUnit===0&&s.days[1].unit===23500&&s.days[1].ninku===1&&s.wdays[1].ot===0&&s.wdays[1].workerId==='g1'&&s.expenses.length===1,s.days[1]);
  chk('G4 記録した直後に赤い警告を出さない',!(await vis(p,'#dupNote')));await p.click('#whoW');await W(p);chk('G5 もう記録した外注さんは外れている・「記録済み」と出る',(await p.locator('#wChips .sel').count())===0&&(await T(p,'#wChips [data-w="g1"]')).includes('記録済み 1日'),await T(p,'#wChips'));await shot(p,'w_had');
  await p.click('#wChips [data-w="g2"]');await p.click('#recBtn');await W(p);s=await S(p);chk('G6 2人目だけが入る',s.wdays.length===3&&s.wdays[2].workerId==='g2');chk('G7 直後に赤い警告を出さず、選んだ人も外れる',!(await vis(p,'#dupNote'))&&(await p.locator('#wChips .sel').count())===0);
  await W(p,1700);await p.click('#wChips [data-w="g1"]');await p.click('#recBtn');await W(p);chk('G8 わざと同じ人を選んだときは聞き、「追加する」は目立たせない',JSON.stringify(await m3(p))===JSON.stringify([['上書きする',false],['追加する',true],['やめる',true]]),await m3(p));await p.click('#m3Btns [data-m3="2"]');await c.close();
  [c,p]=await open(base({days:[D('a','2027-01-07','s1',1,25000,2,{otUnit:3000})],workers:WK,wdays:yw}));chk('G9 単価が同じなら、単価は出さない',!(await T(p,'#qk1S')).includes('単価'));await more(p);await p.click('#copyBtn');await W(p);s=await S(p);chk('G10 「昨日と同じ」も残業を写さない',s.days[1].ot===0&&s.wdays[1].ot===0&&s.days[1].unit===25000);await more(p);await p.click('#copyBtn');await W(p);chk('G11 続けて押しても、同じ人の2件目を作らない',(await S(p)).days.length===2&&(await S(p)).wdays.length===2&&(await T(p,'#toast')).includes('もう記録あり'),await T(p,'#toast'));
  await ev(p,()=>scrollTo(0,0));await p.click('#qkBtn');await W(p);chk('G12 今日の出面を追加で記録：もう記録した人は外れていて、赤い警告もない',(await T(p,'#qkNote')).includes('もう記録した人は外してあります')&&!(await p.locator('#qkHad').evaluate(e=>e.classList.contains('dupq')))&&(await p.locator('#qkWs .sel').count())===0,await T(p,'#qkNote'));await p.click('#qkSites [data-qs="s3"]');await W(p);chk('G13 別の現場を選ぶと、自分は戻る',(await T(p,'#qkGoS')).includes('Cビル｜自分 1人工'),await T(p,'#qkGoS'));await c.close();
  // 今の締めの分
  [c,p]=await open(base({days:[D('a','2027-01-05','s1',1,25000),D('b','2027-01-06','s1',1,25000),D('e','2027-01-06','s2',0.5,24750)]}));chk('G14 未請求が0円の間は「今の締めの分 68,612円（2日）」',(await T(p,'#hmTodoA'))==='0円'&&(await T(p,'#hmTodoS')).includes('今の締めの分 '+(55000+12375+1237).toLocaleString()+'円（2日）'),await T(p,'#hmTodoS'));await shot(p,'run');await c.close();
  [c,p]=await open(base({days:[D('a','2026-12-05','s1',1,25000),D('b','2027-01-06','s1',1,25000)]}));chk('G15 未請求があるときは、今までどおり期限',!(await T(p,'#hmTodoS')).includes('今の締めの分')&&(await T(p,'#hmTodoA'))==='27,500円');await c.close();
  // 送る前に聞くことを減らす
  const nb=base({me:{name:'見本工業',reg:'',addr:'',tel:'',bank:''},days:[D('a','2026-12-05','s1',1,25000),D('b','2026-11-05','s1',1,25000)]});nb.sites[0].addr='';[c,p]=await open(nb);await goInv(p,'c1','2026-12');await p.click('#pdfBtn');await W(p,200);chk('G16 工事場所が空でも聞かない（「書かなくても出せます」）',(await T(p,'#chkList')).includes('書かなくても出せます')&&(await T(p,'#chkQ')).includes('登録番号'));await shot(p,'chk_soft');
  await p.click('#chkSkip');await W(p);chk('G17 次は振込先だけ',(await T(p,'#chkQ')).includes('振込先'));await p.click('#chkSkip');await W(p);chk('G18 もう聞かれない',!(await vis(p,'#chkQ'))&&!(await p.locator('#chkGo').isDisabled()));const dl=p.waitForEvent('download',{timeout:8000}).catch(()=>null);await p.click('#chkGo');await dl;await W(p,300);
  [c,p]=await again(c,p);await goInv(p,'c1','2026-11');await p.click('#pdfBtn');await W(p,200);chk('G19 別の締めでも、登録番号と振込先はもう聞かない',!(await vis(p,'#chkQ')),await T(p,'#chkList'));await c.close();};

G.H=async()=>{// v32 のデータをそのまま開く
  if(!OLD){console.log('（v32.html がないので飛ばす）');return;}let sd=11;const rnd=n=>{sd=(sd*1103515245+12345)&0x7fffffff;return (sd>>>9)%n;},pk=a=>a[rnd(a.length)];
  const make=()=>{const cl=[],si=[],da=[],wk=[],wd=[],st=[{id:'me',name:'自分',unit:pk([18000,23500,24750]),otUnit:pk([0,0,3000]),rates:[]}];if(rnd(2))st.push({id:'w1',name:'高橋',unit:17250,otUnit:pk([0,2100]),rates:[]});
    for(let i=0;i<1+rnd(3);i++)cl.push({id:'c'+i,name:'元請'+i,close:pk([31,15,20,25]),pay:'m1end',otUnit:0});for(let i=0;i<1+rnd(4);i++)si.push({id:'s'+i,name:'現場'+i,clientId:pk(cl).id,used:i});for(let i=0;i<rnd(3);i++)wk.push({id:'g'+i,name:'外注'+i,daily:pk([17250,18500,0]),otRate:pk([0,2125,2750])});
    const dt=()=>'2026-'+('0'+(9+rnd(4))).slice(-2)+'-'+('0'+(1+rnd(28))).slice(-2);for(let i=0;i<rnd(40);i++){const w=pk(st),ot=rnd(3)===0?pk([0.5,1.5,2]):0;da.push({id:'d'+i,date:dt(),siteId:pk(si).id,ninku:pk([0.5,1,1.5]),unit:w.unit,ot,otUnit:ot&&rnd(2)?w.otUnit:0,who:w.id});}
    if(wk.length)for(let i=0;i<rnd(30);i++){const g=pk(wk),ot=rnd(3)===0?pk([0.5,1,2]):0;wd.push({id:'x'+i,date:dt(),siteId:pk(si).id,workerId:g.id,amount:pk([1,0.5]),daily:g.daily,ot,otRate:ot&&rnd(2)?g.otRate:0});}
    const wp=[];if(wd.length&&rnd(2))wp.push({id:'p1',workerId:wd[0].workerId,key:wd[0].date.slice(0,7),paid:'2026-12-28',amount:1,how:'振込'});
    return Object.assign({},common,{clients:cl,sites:si,staff:st,days:da,workers:wk,wdays:wd,invoices:[],expenses:[],wpays:wp,hist:wd.slice(0,2).map(r=>({id:'h'+r.id,t:1,m:'外注さんの出面を記録：x',ch:[{c:'wdays',id:r.id,b:null,a:JSON.stringify(r)}]}))});};
  const L=[];for(let i=0;i<150;i++)L.push(make());
  const calc=L=>L.map(x=>{S=fix(JSON.parse(JSON.stringify(x)));return {d:S.days.map(d=>dayAmt(d)),w:S.wdays.map(r=>wAmt(r)),p:allPeriods().map(q=>{const d=perDoc(client(q.clientId),q.key);return [q.clientId,q.key,d.total,d.sub,d.tax,d.items,d.nk];}),g:wGroups().map(x=>[x.workerId,x.key,wPayAmt(x.rs)]),c:buildWCsv(2026).split('\r\n').map(l=>l.split(',').filter((v,i)=>i!==7).join()).join('\n'),y:buildCsv(2026)};});
  const [c1,p1]=await open(base(),{url:OLD}),[c2,p2]=await open(base());const A=await ev(p1,calc,L),B=await ev(p2,calc,L);const bad=f=>A.map((a,i)=>JSON.stringify(f(a))===JSON.stringify(f(B[i]))?null:[i,f(a),f(B[i])]).filter(Boolean);
  chk('H1 150通りの v32 のデータで、出面 '+A.reduce((t,a)=>t+a.d.length,0)+'件の額が同じ',!bad(a=>a.d).length);chk('H2 外注さん '+A.reduce((t,a)=>t+a.w.length,0)+'件の額が同じ（単価が空の残業も）',!bad(a=>a.w).length,bad(a=>a.w)[0]);
  chk('H3 請求書 '+A.reduce((t,a)=>t+a.p.length,0)+'枚の額・明細が同じ',!bad(a=>a.p).length,bad(a=>a.p)[0]);chk('H4 支払い額 '+A.reduce((t,a)=>t+a.g.length,0)+'件が同じ',!bad(a=>a.g).length,bad(a=>a.g)[0]);chk('H5 外注費と1年のまとめのCSVが同じ',!bad(a=>a.c).length&&!bad(a=>a.y).length,bad(a=>a.c)[0]);
  chk('H6 保存して開き直しても同じ（2回目の読み込みで変わらない）',await ev(p2,L=>L.every(x=>{const a=JSON.stringify(fix(JSON.parse(JSON.stringify(x))));return a===JSON.stringify(fix(JSON.parse(a)));}),L));
  chk('H7 前の版の履歴の中身も、今の記録と同じ形にそろう（履歴から戻せる）',await ev(p2,L=>L.every(x=>{const o=fix(JSON.parse(JSON.stringify(x)));return o.hist.every(h=>h.ch.every(z=>JSON.stringify(o.wdays.find(r=>r.id===z.id))===JSON.stringify(Object.assign(JSON.parse(z.a)))));}),L));await c1.close();await c2.close();
  // v32 で外注さんの残業が空 → 単価を入れない限り0円。v33 では「入れない」を選んだら、開き直しても黙って入らない
  let [c,p]=await open(base({workers:[{id:'g1',name:'田中',daily:18500,otRate:0}],wdays:[R('x','2027-01-05','s1','g1',1,18500,2)]}));await ev(p,()=>show('set'));await p.click('#workerList [data-ew="g1"]');await ev(p,()=>{document.getElementById('wMore').open=true;});await p.fill('#wOt','2000');await p.click('#wAdd');await W(p,200);chk('H8 外注さんも、設定で単価を入れたら「1日分に入れますか」と聞く',(await T(p,'#m3')).includes('1日分')&&(await T(p,'#m3')).includes('4,000円'));
  await p.click('#m3Btns [data-m3="1"]');await W(p);[c,p]=await again(c,p);chk('H9 入れないを選んだら、開き直しても0円のまま',(await ev(p,()=>wAmt(S.wdays[0])))===18500);await c.close();};

G.I=async()=>{// 押しやすさ・はみ出し・言葉
  const wide=[];const [c,p]=await open(base({workers:WK,staff:[{id:'me',name:'自分',unit:25000,otUnit:0,rates:[]},{id:'w1',name:'高橋 翔太',unit:18000,otUnit:0,rates:[]}],days:[D('a','2026-12-03','s1',1,25000,2),D('b','2026-12-04','s2',2,25000)],invoices:[INV('c2','2026-12',50000)]}));
  const small=async(n,root)=>{const r=await p.evaluate(root=>[...document.querySelectorAll(root+' button,'+root+' select,'+root+' input,'+root+' summary')].filter(e=>e.offsetParent&&(e.getBoundingClientRect().height<47.5)).map(e=>(e.id||e.textContent).slice(0,20)+' '+Math.round(e.getBoundingClientRect().height)),root);if(r.length)wide.push(n+': '+r.join(', '));if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))wide.push(n+' 横にはみ出し');};
  await otTap(p,1);await small('残業の画面','#otSheet');await p.click('#otMs [data-om="n"]');await small('残業の画面（人工）','#otSheet');await p.click('#otNo');await p.click('#nsOpen');await p.selectOption('#nsClient','__new');await small('新しい元請','#nsBox');await p.click('#ncRate [data-nr]');await small('新しい元請（変える）','#nsBox');await p.click('#nsCancel');
  await goInv(p,'c2','2026-12');await p.evaluate(()=>{const e=document.getElementById('pbGot');if(e){e.value='100';e.dispatchEvent(new Event('input',{bubbles:true}));}});await small('入金','.paybox');await ev(p,()=>{invMode='per';goSumList(true);});await W(p);await p.click('#sumList [data-paid]');await p.fill('#payGot','100');await small('入金の画面','#paySheet');await p.click('#payNo');
  await ev(p,()=>show('set'));await ev(p,()=>document.querySelectorAll('#v-set details').forEach(d=>d.open=true));await small('設定','#v-set');chk('I1 足した所は全部48px以上・横にはみ出さない',!wide.length,wide);
  chk('I2 版は v33',(await T(p,'#verTxt'))==='v33'&&fs.readFileSync('/home/user/-/apps/shokunin/pwa/sw.js','utf8').includes('const VERSION = "v33"'));await c.close();};

const L=Object.keys(G),only=(process.env.ONLY||'').split(',').filter(Boolean);
for(const k of L){if(only.length&&!only.includes(k))continue;try{await G[k]();}catch(e){ng++;console.log('NG ',k+' 途中で止まった',String(e.message).replace(/\x1b\[\d+m/g,'').slice(0,420),(e.stack.match(/t43\.js:\d+:\d+/g)||[]).join(' '));}}
chk('Z 画面のエラーなし',!errs.length,errs.slice(0,3));console.log('--- OK '+ok+' / NG '+ng);await b.close();})();
