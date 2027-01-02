const {run,sheet}=require('./lib');const F=[];(async()=>{await run('h','2027-01-20T18:30:00',async h=>{const {p,tap,fill,shot,audit,T,day}=h;
await tap('#qkBtn');await tap('#qkSheet [data-qs]:has-text("B様邸")');await tap('#qkWs button:has-text("鈴木")');console.log(await T('#qkGoS'));await tap('#qkGo');await h.W(300);console.log('1/20',await T('#toast'));
await day('2027-01-21T18:30:00');F.push(await shot('0121'));console.log(await T('#homeBox'));await tap('#qkBtn');await tap('#qkWs button:has-text("鈴木")');await tap('#qkGo');await h.W(300);console.log('1/21',await T('#toast'));await h.W(5300);
await tap('#hmTodo');await h.W(400);F.push(await shot('inv'));await audit('請求書');F.push(await shot('invfull',1));console.log(await T('#v-inv'));
});sheet('h.png',F.slice(0,2),2);})();
