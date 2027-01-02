const {run,sheet}=require('./lib');const F=[];(async()=>{await run('s','2027-02-26T20:10:00',async h=>{const {p,tap,fill,shot,audit,T,day}=h;
const openRow=async n=>{await day('2027-02-26T20:1'+n+':00');await tap('#hmUnpaid');await h.W(400);};
// 見本工務店：手数料660円が引かれて 149,077円 入った
await openRow(1);await p.locator('#sumList .row:visible .t',{hasText:'見本工務店'}).first().tap();await h.W(500);await tap('#pbMore summary');await fill('#pbAmt',149077);await tap('#pbAdd');await h.W(400);F.push(await shot('part'));console.log('149,077円を入れたあと：',await T('#toast'),'残り',await T('#pbRest'));await p.evaluate(()=>document.querySelector('.paybox').scrollIntoView());F.push(await shot('rest660'));console.log((await T('.paybox')).replace(/\n+/g,' / '));
if(!await h.vis('#pbAmt'))await tap('#pbMore summary');await p.locator('#pbKind button:has-text("相殺")').tap();await fill('#pbAmt',660);await tap('#pbAdd');await h.W(400);console.log(await T('#toast'),(await T('.paybox')).replace(/\n+/g,' / '));
// 架空建設：安全協力会費 3,813円が引かれて 377,542円
await openRow(2);await p.locator('#sumList .row:visible .t',{hasText:'架空建設'}).first().tap();await h.W(500);await tap('#pbMore summary');await fill('#pbAmt',377542);await tap('#pbAdd');await h.W(300);if(!await h.vis('#pbAmt'))await tap('#pbMore summary');await p.locator('#pbKind button:has-text("相殺")').tap();await fill('#pbAmt',3813);await tap('#pbAdd');await h.W(400);console.log(await T('#toast'),(await T('.paybox')).replace(/\n+/g,' / '));F.push(await shot('kpaid'));
console.log(JSON.stringify((await h.S()).invoices.map(i=>[i.total,i.paid,i.pays])));
await day('2027-02-26T20:15:00');console.log('HOME',(await T('#homeBox')).replace(/\n+/g,' '));await tap('#hmWp');await h.W(500);F.push(await shot('wp'));await audit('外注の支払い');console.log((await T('#wpSec')).replace(/\n+/g,' / '));
});sheet('s.png',F,5);})();
