const {run,sheet}=require('./lib');const F=[];(async()=>{await run('p','2027-02-26T20:00:00',async h=>{const {p,tap,fill,shot,audit,T,day}=h;
F.push(await shot('home'));await tap('#hmUnpaid');await h.W(500);F.push(await shot('unpaid'));console.log('開いた所',(await T('#v-inv')).slice(0,700).replace(/\n+/g,' / '));
await p.locator('#sumList [data-inv], #sumList button, #sumList .row').first().scrollIntoViewIfNeeded().catch(()=>{});console.log(await p.evaluate(()=>document.getElementById('sumList').innerHTML.replace(/<svg.*?<\/svg>/g,'').slice(0,1800)));
});sheet('p.png',F,3);})();
