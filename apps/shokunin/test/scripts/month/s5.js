const {run,sheet}=require('./lib');const F=[];(async()=>{await run('e','2027-01-13T18:45:00',async h=>{const {p,tap,fill,shot,audit,T,day}=h;
await p.locator('#whoW').scrollIntoViewIfNeeded();await tap('#whoW');console.log('開いたとき',await p.$$eval('#wChips button',a=>a.map(x=>x.innerText.replace(/\s+/g,' ')+x.getAttribute('aria-pressed'))));
if(await p.locator('#wChips button:has-text("鈴木")').getAttribute('aria-pressed')!=='true')await tap('#wChips button:has-text("鈴木")');if(await p.locator('#wChips button:has-text("佐藤")').getAttribute('aria-pressed')!=='true')await tap('#wChips button:has-text("佐藤")');
await h.W(1500);await tap('#recBtn');await h.W(300);F.push(await shot('dup'));console.log(await T('#m3'));await audit('二重の確認');
await p.locator('#m3Btns button').last().tap();await h.W();await tap('#wChips button:has-text("佐藤")');F.push(await shot('only'));await tap('#recBtn');await h.W(300);console.log(await T('#toast'));
// 1/14 佐藤1日・鈴木半日
await day('2027-01-14T18:30:00');console.log('1/14',await T('#qk1S'));await tap('#qkBtn');await h.W();await p.evaluate(()=>{const b=document.getElementById('qkBox')||document.querySelector('.qkbox');b&&b.scrollTo(0,9999);});F.push(await shot('0114'));await audit('今日の出面（外注）');console.log(await T('#qkSheet').catch(()=>''));
},);sheet('e.png',F,4);})();
