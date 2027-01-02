const {run,sheet}=require('./lib');const F=[];(async()=>{await run('m','2027-02-01T19:00:00',async h=>{const {p,tap,fill,shot,audit,T,day}=h;
F.push(await shot('0201'));console.log('HOME',await T('#homeBox'));await tap('#hmTodo');await h.W(400);F.push(await shot('invK',1));const v=await T('#invView');console.log(v.slice(v.indexOf('名称')));
await p.locator('#pdfBtn').scrollIntoViewIfNeeded();await tap('#pdfBtn');await h.W(500);console.log('CHK',(await T('#chkSheet')));F.push(await shot('chkK'));
});sheet('m.png',[F[0],F[2]],2);})();
