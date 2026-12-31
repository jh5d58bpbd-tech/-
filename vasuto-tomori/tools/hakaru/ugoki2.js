// 動きを数で測る: R=dist node ugoki2.js
(async()=>{const o=await require('../g2x.js').open(false,{width:300,height:360},{seen:true,lit:6,hold:0,got:Array.from({length:8},()=>[true,true,true]),ask:[0,1,0,1,0,1,null,null],end:false,cine:[0,1,2,3,4,5,6,7,8,9],give:[1,1,1,1,1,1],walked:Array(8).fill(0),guests:[],with:-1,soul:0,skill:[0,0,0,0,0,0,0],film:Array.from({length:34},(_,i)=>i),side:0}),{p}=o;await p.evaluate(()=>{document.querySelector('#go').click();g.view.pr=2;g.view.size();g.tall=true;document.querySelectorAll('body>*:not(canvas)').forEach(e=>e.style.visibility='hidden')});await p.waitForTimeout(2500);
const r=await p.evaluate(async()=>{const L=g.me.constructor,o={};g.state='busy';const w=new L('rino');g.view.scene.add(w.rig.root,w.rig.mesh);await w.ready;w.pos.copy(g.me.pos);w.yaw=0;const u=w.rig.mesh.material.uniforms,dt=1/60;
// まばたきの間隔
let last=-1,on=false,t=0;const gap=[];for(let i=0;i<60*900;i++){w.rig.blink(dt);t+=dt;const b=u.uBlink.value>.5;if(b&&!on){if(last>=0)gap.push(t-last);last=t}on=b}gap.sort((a,b)=>a-b);const G=gap.filter(x=>x>1);o.mabataki={n:gap.length,min:G[0].toFixed(2),mid:G[G.length>>1].toFixed(2),max:G[G.length-1].toFixed(2),nido:gap.length-G.length};
// 目と頭の追いつき
for(let i=0;i<90;i++)w.step(dt);const V=w.pos.clone();V.x+=2;V.z+=2.4;V.y+=1.3;w.watch=V;w.rig.eye[2]=w.rig.eye[3]=0;w.rig.eye[4]=99;const ge=[],he=[];for(let i=0;i<72;i++){w.step(dt);if(i%8===0){ge.push(+u.uGaze.value.x.toFixed(2));he.push(+(w.nod[0]*57.3*.8).toFixed(1))}}o.me=ge;o.atama=he;
// 口: 閉じている割合、一こまの最大の変わり
w.speak('あ'.repeat(40));let c=0,n=0,m=0,q=0;while(w.rig.talk>0){w.rig.mouth(dt);const x=u.uTalk.value.x;m=Math.max(m,Math.abs(x-q));q=x;c+=x<.12?1:0;n++}let e=0;while(u.uTalk.value.x>0&&e<60){w.rig.mouth(dt);e++}o.kuchi={byou:(n/60).toFixed(1),toji:(c/n).toFixed(2),hayasa:m.toFixed(2),owari:e};
// 揺れ: 走って止まる
w.watch=null;const a=[];for(let i=0;i<150;i++){if(i<70){w.v=5;w.pos.z+=5*dt}else w.v=0;w.step(dt);if(i%10===9)a.push(+(u.uWind.value.z*100).toFixed(1))}o.yure=a;const b=[];w.yaw+=2;for(let i=0;i<90;i++){w.step(dt);if(i%8===0)b.push(+w.sw[0].toFixed(1))}o.mawari=b;return o});console.log(JSON.stringify(r,null,0).replace(/],"|},"/g,m=>m.slice(0,2)+'\n"'))
await o.done()})().catch(e=>{console.log('FAIL',e.message.slice(0,400));process.exit(1)})
