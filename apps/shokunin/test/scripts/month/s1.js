const {run,sheet}=require('./lib');const F=[];(async()=>{await run('a','2027-01-05T18:40:00',async h=>{const {p,tap,fill,shot,audit,T}=h;
F.push(await shot('open'));await audit('最初の画面');await fill('#wzName','見本内装（架空 太郎）');await tap('#wzNext');await h.W(400);F.push(await shot('after_name'));
if(await h.vis('#onbWiz'))await tap('#onbWiz');await h.W(200);F.push(await shot('wiz2'));await audit('元請と現場');
await fill('#wzCName','株式会社架空建設');await tap('[data-wc="31"]');await fill('#wzSite','Aマンション302');await fill('#wzCUnit','23500');F.push(await shot('wiz2f'));await tap('#wzNext');await h.W(300);F.push(await shot('first'));await audit('最初の1件');console.log('taps to first record screen',h.taps());
await tap('#qkGo');await h.W(300);F.push(await shot('done'));await audit('記録の画面');F.push(await shot('full',1));
console.log(await T('#toast'));console.log(JSON.stringify(await h.S()).slice(0,1500));
console.log('OT',await p.$$eval('#otChips button',a=>a.map(x=>x.textContent)),'WA',await p.$$eval('#waChips button',a=>a.map(x=>x.textContent)),'pay',await p.$$eval('#cPay option',a=>a.map(x=>x.value+x.textContent)),'close',await p.$$eval('#cClose option',a=>a.map(x=>x.value+x.textContent)),'cats',await p.$$eval('#eCats button',a=>a.map(x=>x.textContent)),'pays',await p.$$eval('#ePays button',a=>a.map(x=>x.textContent)),'wclose',await p.$$eval('#wClose option',a=>a.map(x=>x.textContent)));
});sheet('a.png',F.slice(0,6),6);console.log(F);})();
