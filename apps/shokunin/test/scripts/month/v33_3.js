// v33 の1か月の通し ③：2/26 の入金（2件とも少なく入る）・入金後の忘れた1日・外注さんの支払い・集計・CSV
const {run}=require('./lib');const {eq,T1,end,H,yen,num}=require('./eq');const R=H(),fs=require('fs');(async()=>{await run('v33c','2027-02-26T20:00:00',async h=>{const {p,tap,fill,shot,T,day,W,vis}=h;const go=async(s,n=300)=>{await p.locator(s).first().scrollIntoViewIfNeeded();await tap(s);await W(n);};
const pay=async(t,n,amt,why,want)=>{await day('2027-02-26T20:1'+t+':00');await tap('#hmUnpaid');await W(400);await p.locator('#sumList .row:visible .t',{hasText:n}).first().tap();await W(500);eq(n+'：入った額に全額が入っている',num(await p.inputValue('#pbGot')),want);await fill('#pbGot',amt);await W(150);await p.locator('#pbWhy [data-pw="'+why+'"]').scrollIntoViewIfNeeded();await p.locator('#pbWhy [data-pw="'+why+'"]').tap();await shot('pay_'+why);await go('#paidBtn');};
await pay(1,'見本工務店',R.入金.見本,'fee',R.M1.税込);await pay(2,'架空建設',R.入金.架空,'kai',R.K.税込);
let s=await h.S();eq('入金と引かれた額の記録',s.invoices.map(i=>[!!i.paid,i.pays.map(x=>[x.k,x.a])]),[[true,[['入金',R.入金.見本],['手数料',R.入金.手数料]]],[true,[['入金',R.入金.架空],['会費など',R.入金.会費]]]]);
// 入金のあとで 1/30 を思い出す → 次の締めだけ
await day('2027-02-26T20:20:00');await p.locator('#recDate').scrollIntoViewIfNeeded();await fill('#recDate','2027-01-30');await W(200);await p.locator('#siteChips button',{hasText:'Aマンション'}).first().tap();await tap('#nkChips [data-n="0.5"]');await go('#recBtn');eq('入金後は「次の締め」だけ',await p.$$eval('#m3Btns button',a=>a.map(x=>x.firstChild.textContent)),['次の締めに入れる','やめる']);await shot('late_paid');await tap('#m3Btns [data-m3="0"]');await W(300);
await day('2027-02-26T20:25:00');eq('未請求は 2/20締めの見本工務店（1/11 も入る）',num(await T('#hmTodoA')),R.M2.税込);
// 外注さん
await tap('#hmWp');await W(400);const wp=await T('#wpList');eq('外注さんに払う額',[wp.includes(yen(R.佐藤.税込)),wp.includes(yen(R.鈴木.税込)),wp.includes('0円の日')],[true,true,false]);
for(const n of ['佐藤','鈴木']){await p.locator('#wpList .row',{hasText:n}).locator('button:has-text("払う前の確認")').tap();await W(300);eq(n+'さん 払う前の確認の額',(await T('#wpayInfo')).includes(yen(R[n].税込)),true);await go('#wpayGo',400);}
s=await h.S();eq('払った額の合計',s.wpays.reduce((t,x)=>t+x.amount,0),R.佐藤.税込+R.鈴木.税込);
// CSV と集計
await tap('nav [data-v="exp"]');for(const b of ['csvBtn','csvDays','csvInv','csvExp','csvW']){await p.locator('#'+b).scrollIntoViewIfNeeded();const [d]=await Promise.all([p.waitForEvent('download'),tap('#'+b)]);await d.saveAs(process.env.MONTH_DIR+'/'+b+'.csv');}
const rd=f=>fs.readFileSync(process.env.MONTH_DIR+'/'+f+'.csv','utf8').replace(/^\ufeff/,'').split(/\r?\n/).filter(Boolean).map(l=>l.split(',').map(x=>x.replace(/^"|"$/g,'')));
const sm=(t,h)=>{const k=t.findIndex(r=>r[0]==='日付'),i=t[k].indexOf(h);const e=t.findIndex((r,j)=>j>k&&r[0]==='合計');return t.slice(k+1,e<0?undefined:e).filter(r=>/^\d{4}-/.test(r[0])).reduce((a,r)=>a+ +r[i],0);};// 明細の行を1件ずつ足す
const D=rd('csvDays'),W2=rd('csvW');eq('出面のCSVの明細を足した額',sm(D,'金額（税抜）'),R.売上);eq('外注費のCSVの明細を足した額',sm(W2,'金額（税抜）'),R.外注);const I=rd('csvInv');eq('請求と入金のCSV：税込の合計',+I.find(r=>r[0]==='合計')[7],R.M1.税込+R.K.税込);eq('請求と入金のCSV：入金の合計・引かれた額の合計',[I.filter(r=>r[1]==='入金'),I.filter(r=>r[1]==='手数料'||r[1]==='会費など')].map(L=>L.reduce((a,r)=>a+ +r[2],0)),[R.入金.見本+R.入金.架空,R.入金.手数料+R.入金.会費]);
await tap('nav [data-v="sum"]');await p.evaluate(()=>document.querySelectorAll('#v-sum details').forEach(d=>d.open=true));await W(300);const ann=async()=>p.$$eval('#annTbl tfoot td',t=>t.map(x=>x.textContent.replace(/[^\d-]/g,'')));await go('#annBill');const A=await ann();eq('年間：売上・外注費・経費・残り',A.slice(1).map(Number),[R.売上,R.外注,R.経費,R.残り]);await go('#annPaid');eq('年間（入金ベース）の売上：手数料・会費を引かない請求額の税抜',+(await ann())[1],R.入金ベースの売上);
await shot('sum',1);const body=await T('#v-sum');for(const [k,n] of [['現場AM','Aマンション'],['現場CB','中央ビル'],['現場TK','B様邸']])eq('現場ごとの残り：'+n,body.includes(R[k][3].toLocaleString('en-US')+'円'),true);
// 手計算と、中の記録を1件ずつ
console.log('   操作の履歴',(s.hist||[]).length,'件');
});end();})();
