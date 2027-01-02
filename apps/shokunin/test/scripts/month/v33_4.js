// v33 の1か月の通し ④：v32 を使っていた人（残業の単価が空のまま1か月記録した人）が v33 に上げた場合。数字は hand.py の手計算とくらべる
process.env.PROF='prof_old';const {run}=require('./lib');const {eq,T1,end,yen,num}=require('./eq');const fs=require('fs'),M=process.env.MONTH_DIR,R=JSON.parse(fs.readFileSync(M+'/hand.json')),L=JSON.parse(fs.readFileSync(M+'/hand_rows.json'));
fs.rmSync(M+'/prof_old',{recursive:true,force:true});const dd=d=>'2027-01-'+String(d).padStart(2,'0'),SN={AM:'s1',TK:'s2',CB:'s3'},WN={佐藤:'g1',鈴木:'g2'};
const st={me:{name:'見本内装',reg:'T1234567890123',addr:'',tel:'',bank:'架空銀行 1'},wiz:1,a2hsOff:'2027-02-01',calOff:'2027-02-01',bkAt:'2027-02-01',bkN:999,wclose:31,issueDays:5,began:'2027-01-05',v23:1,
 clients:[{id:'c1',name:'株式会社架空建設',close:31,pay:'m1end',otUnit:0},{id:'c2',name:'見本工務店',close:20,pay:'m1end',otUnit:0}],sites:[{id:'s1',name:'Aマンション302',clientId:'c1',used:3},{id:'s2',name:'B様邸',clientId:'c2',used:2},{id:'s3',name:'中央ビル3F',clientId:'c1',used:1}],
 staff:[{id:'me',name:'自分',unit:23500,otUnit:0,rates:[{k:'c',id:'c2',unit:24750,ot:null}]}],workers:[{id:'g1',name:'佐藤',daily:18500,otRate:0},{id:'g2',name:'鈴木',daily:17250,otRate:0}],
 days:L.ME.map(([d,s,n,o,u],i)=>({id:'d'+i,date:dd(d),siteId:SN[s],ninku:+n,unit:u||L.U[L.SITE[s]],ot:+o,otUnit:0,who:'me'})),wdays:L.SUB.map(([d,s,w,n,o],i)=>({id:'w'+i,date:dd(d),siteId:SN[s],workerId:WN[w],amount:+n,daily:L.W[w][0],ot:+o,otRate:0})),
 expenses:L.EX.map(([d,s,a],i)=>({id:'e'+i,date:dd(d),cat:'材料費',amount:a,siteId:s?SN[s]:'',memo:''})),invoices:[],wpays:[]};
(async()=>{await run('v33d','2027-02-01T19:00:00',async h=>{const {p,tap,fill,shot,T,day,W,vis}=h;const go=async(s,n=300)=>{await p.locator(s).first().scrollIntoViewIfNeeded();await tap(s);await W(n);};
await p.evaluate(x=>localStorage.setItem('dezura-proto-v1',x),JSON.stringify(st));await day('2027-02-01T19:05:00');const s0=await h.S();eq('開いただけでは記録は変わらない',[s0.days.length,s0.wdays.length],[21,12]);
// 架空建設の請求：残業が0円の日で止まる
await tap('nav [data-v="inv"]');await W(300);await p.locator('#invClient').selectOption('c1');await W(200);await p.locator('#invPeriod').selectOption('2027-01');await W(300);await go('#pdfBtn',500);eq('送る前に赤で止まる',[(await p.locator('#chkList .ng').allTextContents()).filter(x=>x.includes('0円')).length,await p.locator('#chkGo').isDisabled()],[2,true]);await shot('red');
for(let i=0;i<2;i++){await go('#chkOt');eq('決める画面の額（2件目は前の額が入っている）',await p.inputValue('#otIn'),i?'3125':'');if(!i)await fill('#otIn',3125);await tap('#otGo');await W(300);if(await vis('#m3'))await tap('#m3Btns [data-m3="0"]');await W(200);}
eq('赤が消えて進める',await p.locator('#chkGo').isDisabled(),false);await tap('#chkNo');await W(200);const v=await T('#invView');eq('架空建設 1月の請求額',[v.includes(yen(R.架空建設1月.税抜)),v.includes(yen(R.架空建設1月.消費税)),v.includes(yen(R.架空建設1月.税込))],[true,true,true]);
// 外注さん：払う前に止まる
await p.evaluate(()=>scrollTo(0,0));await day('2027-02-26T19:05:00');await tap('#hmWp');await W(400);for(const [n,o] of [['佐藤',2750],['鈴木',2125]]){await p.locator('#wpList .row',{hasText:n}).locator('button:has-text("払う前の確認")').tap();await W(300);eq(n+'さん 払う前に止まる',await p.locator('#wpayGo').isDisabled(),true);await go('#wpOt0 [data-wa="ot"]');await fill('#otIn',o);await tap('#otGo');await W(300);eq(n+'さん 払う額',(await T('#wpayInfo')).includes(yen(R[n].払う額)),true);await go('#wpayGo',400);}
const s=await h.S();eq('払った額',s.wpays.map(x=>x.amount),[R.佐藤.払う額,R.鈴木.払う額]);
await tap('nav [data-v="sum"]');await p.evaluate(()=>document.querySelectorAll('#v-sum details').forEach(d=>d.open=true));await W(300);await go('#annBill');const A=await p.$$eval('#annTbl tfoot td',t=>t.map(x=>+x.textContent.replace(/[^\d-]/g,'')));eq('年間：売上・外注費・経費・残り',A.slice(1),[R.売上税抜,R.外注合計税抜,R.経費,R['残り（売上税抜−外注税抜−経費）']]);
});end();})();
