// v33 の1か月の通し ①：1/5〜1/21（本物の操作だけ。数字は hand33.py の手計算とくらべる）
const {run}=require('./lib');const {eq,T1,end}=require('./eq');(async()=>{await run('v33a','2027-01-05T18:40:00',async h=>{const {p,tap,fill,shot,T,day,W,vis}=h;const go=async(s,n=300)=>{await p.locator(s).first().scrollIntoViewIfNeeded();await tap(s);await W(n);};
const siteTap=async n=>{await p.locator('#siteChips button',{hasText:n}).first().scrollIntoViewIfNeeded();await p.locator('#siteChips button',{hasText:n}).first().tap();await W(150);};
const expAdd=async(cat,amt,o={})=>{await tap('nav [data-v="exp"]');if(o.date)await fill('#eDate',o.date);await go('#eCats button:has-text("'+cat+'")',100);await fill('#eAmt',amt);await p.locator('#eSite').selectOption(o.site?{label:(await p.$$eval('#eSite option',a=>a.map(x=>x.textContent))).find(x=>x.includes(o.site))}:{index:0});if(o.memo)await fill('#eMemo',o.memo);await go('#eAdd');};
await fill('#wzName','見本内装（架空 太郎）');await tap('#wzNext');await W(400);if(await vis('#onbWiz'))await tap('#onbWiz');await W(200);
await fill('#wzCName','株式会社架空建設');await tap('[data-wc="31"]');await fill('#wzSite','Aマンション302');await fill('#wzCUnit','23500');await tap('#wzNext');await W(300);await tap('#qkGo');await W(300);eq('1/5 最初の1件',(await h.S()).days.length,1);
await day('2027-01-06T18:30:00');if(await vis('#a2hsLater'))await tap('#a2hsLater');await tap('#qk1');eq('1/6 昨日と同じ',(await h.S()).days.length,2);await expAdd('材料',3278,{site:'Aマンション'});
// 1/7 残業：単価がまだ空 → 1回だけ聞く
await day('2027-01-07T20:10:00');await p.locator('#nkChips').scrollIntoViewIfNeeded();if(!await vis('#otChips'))await tap('#recMoreS');await tap('#otChips button:has-text("1.5")');eq('1/7 残業単価が空なら聞く',await vis('#otSheet'),true);await shot('ot');await fill('#otIn',3125);await tap('#otGo');eq('1/7 ボタンの額',(await T('#recBtn')).includes('28,187円'),true);await go('#recBtn');
// 1/8 半日ずつ。新しい現場・新しい元請・単価ちがい
await day('2027-01-08T19:00:00');eq('1/8 昨日の残業は写さない',(await T('#qk1S')).includes('残業'),false);await siteTap('新しい現場');await fill('#nsName','B様邸 リフォーム');await p.locator('#nsClient').selectOption('__new');await fill('#ncName','見本工務店');eq('1/8 いつもの単価が見える',(await T1(p,'#ncRate')).includes('23,500円'),true);
await tap('#ncRate [data-nr]');await fill('#ncRate_me',24750);await tap('#nkChips [data-n="0.5"]');await shot('ns');eq('1/8 ボタンの言葉',(await T1(p,'#recBtn')).startsWith('現場を追加して記録する'),true);eq('1/8 ボタンの額',(await T('#recBtn')).includes('12,375円'),true);await go('#recBtn');await W(1700);
await siteTap('Aマンション');await tap('#nkChips [data-n="0.5"]');await go('#recBtn');
// 1/9 片方だけ1人工。記録した直後に、締め日を選ぶ（取り消すが重ならない）
await day('2027-01-09T17:00:00');await tap('#qkBtn');const rows=await p.$$eval('#qkRows [data-qr]',a=>a.map(x=>x.innerText));await p.locator('#qkRows [data-qx]').nth(rows.findIndex(x=>x.includes('Aマンション'))).tap();await W();await p.locator('#qkRows [data-qr]').nth(rows.findIndex(x=>x.includes('B様邸'))).tap();await tap('#qkMe [data-qn="1"]');await tap('#qkGo');await W(300);
const n9=(await h.S()).days.length;await p.locator('button:has-text("締め日がまだです")').first().tap();await W();await p.locator('#clSheet [data-cl="25"]').tap({trial:true});await p.locator('#clSheet [data-cl="20"]').tap();await W(300);eq('1/9 締め日を選んでも出面は消えない',[(await h.S()).days.length,(await h.S()).clients[1].close],[n9,20]);await expAdd('燃料費',6543);
// 1/12 外注さん1人目
await day('2027-01-12T18:30:00');await tap('#qk1');await go('#whoW');const addW=async(n,d)=>{await p.locator('#wChips button:has-text("追加")').first().tap();await W();await fill('#nwName',n);await fill('#nwDaily',d);await tap('#nwSave');await W(300);};await addW('佐藤 健（架空）',18500);await go('#recBtn');
// 1/13 昨日と同じ（佐藤さんも入る）→ 鈴木さんだけ足す。同じ人の2件目にならない
await day('2027-01-13T18:30:00');await tap('#qk1');await go('#whoW');eq('1/13 佐藤さんは「記録済み」で外れている',[(await T1(p,'#wChips')).includes('記録済み 1日'),await p.locator('#wChips .sel').count()],[true,0]);await addW('鈴木 一（架空）',17250);eq('1/13 鈴木さんだけ',(await T('#recBtn')).includes('佐藤'),false);await go('#recBtn');eq('1/13 聞かれずに入る',[await vis('#m3'),(await h.S()).wdays.length],[false,3]);
// 1/14 佐藤1日・鈴木半日
await day('2027-01-14T18:30:00');await tap('#qkBtn');await tap('#qkWs button:has-text("鈴木")');await tap('#qkGo');await W(300);await go('#whoW');await p.locator('#wChips button:has-text("鈴木")').tap();await p.locator('#waChips button:has-text("半日")').tap();await go('#recBtn');
await day('2027-01-15T18:30:00');await tap('#qkBtn');await tap('#qkSheet [data-qs]:has-text("Aマンション")');await tap('#qkWs button:has-text("鈴木")');await tap('#qkGo');await W(300);
// 1/18 新しい現場（元請は今の所）。1/16 を忘れていた
await day('2027-01-18T18:30:00');await siteTap('新しい現場');await fill('#nsName','中央ビル3F');await p.locator('#nsClient').selectOption({label:'株式会社架空建設'});await tap('#nkChips [data-n="1"]');await go('#recBtn');await W(1700);await p.locator('#recDate').scrollIntoViewIfNeeded();await fill('#recDate','2027-01-16');await W(300);await go('#recBtn');
// 1/19 残業2時間（もう聞かない）・高速代・あとからの駐車場
await day('2027-01-19T19:30:00');await p.locator('#nkChips').scrollIntoViewIfNeeded();if(!await vis('#otChips'))await tap('#recMoreS');await p.locator('#otChips button',{hasText:/^2$/}).tap();await W();eq('1/19 2回目は聞かない',[await vis('#otSheet'),(await T('#recBtn')).includes('29,750円')],[false,true]);await go('#recBtn');await expAdd('その他',2870,{site:'中央',memo:'高速代'});await expAdd('駐車場',1200,{site:'B様邸',date:'2027-01-13'});
await day('2027-01-20T18:30:00');await tap('#qkBtn');await tap('#qkSheet [data-qs]:has-text("B様邸")');await p.locator('#qkWs button:has-text("鈴木")').tap();await tap('#qkGo');await W(300);
await day('2027-01-21T18:30:00');await tap('#qkBtn');await tap('#qkWs button:has-text("鈴木")');await tap('#qkGo');await W(300);
const s=await h.S();eq('ここまでの出面・外注・経費の件数',[s.days.length,s.wdays.length,s.expenses.length],[15,7,4]);
});end();})();
