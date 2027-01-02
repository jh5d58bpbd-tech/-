const {run,sheet}=require('./lib');const F=[];(async()=>{await run('c','2027-01-08T19:00:00',async h=>{const {p,tap,fill,shot,audit,T,day}=h;
F.push(await shot('0108'));console.log('1tap',await T('#qk1S'));
await p.locator('#siteChips').scrollIntoViewIfNeeded();await p.locator('#siteChips button',{hasText:'新しい現場'}).tap();await h.W();F.push(await shot('newsite'));await audit('新しい現場');
await fill('#nsName','B様邸 リフォーム');console.log(await p.$$eval('#nsClient option',a=>a.map(x=>x.value+' '+x.textContent)));await p.locator('#nsClient').selectOption({index:await p.locator('#nsClient option').count()-1});await h.W();await fill('#ncName','見本工務店');F.push(await shot('newsite2'));await tap('#nsSave');await h.W(300);F.push(await shot('newsite3'));console.log(await T('#toast'),'|',await T('#recBtn'),'| chips',await T('#stChips'));
await tap('#rtOpen');await fill('#rt_me',24750);F.push(await shot('rate'));await tap('#rtCl');console.log(await T('#toast'),'|',await T('#stChips'));
await tap('#nkChips [data-n="0.5"]');F.push(await shot('half'));await tap('#recBtn');await h.W(2500);
// もう片方
await p.locator('#siteChips button',{hasText:'Aマンション'}).tap();await h.W();F.push(await shot('site2'));console.log('人工の選択',await p.locator('#nkChips [aria-pressed="true"],#nkChips .on').allTextContents(),await T('#recBtn'));
await tap('#nkChips [data-n="0.5"]');await tap('#recBtn');await h.W(300);F.push(await shot('both'));console.log(JSON.stringify((await h.S()).days.slice(-2)),JSON.stringify((await h.S()).staff),JSON.stringify((await h.S()).clients));
await day('2027-01-08T19:20:00');F.push(await shot('home'));
await day('2027-01-09T17:00:00');F.push(await shot('0109'));console.log('1/9',await T('#qk1S'));await tap('#qkBtn');F.push(await shot('0109qk'));await audit('今日の出面');
});sheet('c.png',F,6);})();
