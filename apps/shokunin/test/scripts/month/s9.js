const {run,sheet}=require('./lib');const F=[];(async()=>{await run('i','2027-01-21T19:00:00',async h=>{const {p,tap,fill,shot,audit,T,day}=h;
await tap('#hmTodo');await h.W(300);await p.locator('#preBox button:has-text("働いていない")').tap();await h.W(300);console.log('pre',await T('#toast'));
await p.locator('#pdfBtn').scrollIntoViewIfNeeded();await tap('#pdfBtn');await h.W(400);F.push(await shot('chk1'));await audit('送る前の確認');console.log('1:',await T('#chkSheet'));
await require('fs').writeFileSync(process.env.MONTH_DIR+'/chk.html',await p.evaluate(()=>document.getElementById('chkSheet').outerHTML.slice(0,6000)));
});sheet('i.png',F,4);})();
