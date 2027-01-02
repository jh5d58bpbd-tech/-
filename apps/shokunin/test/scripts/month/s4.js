const {run,sheet}=require('./lib');const F=[];(async()=>{await run('d','2027-01-09T17:00:00',async h=>{const {p,tap,fill,shot,audit,T,day}=h;const s0=(await h.S()).days.length;
await tap('#qkBtn');await p.locator('#qkRows button:has-text("行かない")').nth(1).tap();await h.W();F.push(await shot('only1'));await tap('#qkMe [data-qn="1"]');F.push(await shot('one'));await tap('#qkGo');await h.W(300);console.log('1/9',await T('#toast'));
await p.locator('button:has-text("締め日がまだです")').first().tap();await h.W();F.push(await shot('clask'));await audit('締め日を選ぶ');await p.locator('#clSheet [data-cl="20"], #clSheet button:has-text("20日")').first().tap();await h.W(300);F.push(await shot('cl20'));console.log(await T('#toast'));
await tap('nav [data-v="exp"]');await tap('#eCats button:has-text("燃料費")');await fill('#eAmt',6543);await p.locator('#eAdd').scrollIntoViewIfNeeded();await tap('#eAdd');console.log('exp',await T('#toast'));
await day('2027-01-12T18:30:00');F.push(await shot('0112'));console.log(await T('#qk1T'),await T('#qk1S'));await tap('#qk1');console.log(await T('#toast'));
await p.locator('#whoW').scrollIntoViewIfNeeded();await tap('#whoW');F.push(await shot('w'));await audit('外注');
for(const [n,d] of [['佐藤 健（架空）',18500]]){await p.locator('#wChips button:has-text("追加")').first().tap();await h.W();F.push(await shot('wadd'));await fill('#nwName',n);await fill('#nwDaily',d);await tap('#nwSave');await h.W(300);}
F.push(await shot('wadd2'));console.log(await T('#recBtn'),'|',await T('#toast'));await tap('#recBtn');await h.W(300);F.push(await shot('wdone'));console.log(await T('#toast'),JSON.stringify((await h.S()).wdays));
await day('2027-01-13T18:30:00');F.push(await shot('0113'));console.log(await T('#qk1S'));await tap('#qk1');console.log(await T('#toast'));
await p.locator('#whoW').scrollIntoViewIfNeeded();await tap('#whoW');F.push(await shot('w2'));await p.locator('#wChips button:has-text("追加")').first().tap();await fill('#nwName','鈴木 一（架空）');await fill('#nwDaily',17250);await tap('#nwSave');await h.W(300);F.push(await shot('w3'));console.log('選択',await T('#wSelN'),'|',await T('#recBtn'));
},);sheet('d.png',F,7);})();
