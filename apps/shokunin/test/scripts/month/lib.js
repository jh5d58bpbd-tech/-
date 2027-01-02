// 1か月の通し操作：本物の操作（タップと入力）だけ。プロフィールを残して、日付を進めながら続ける
const {chromium,devices}=require('playwright');const fs=require('fs');
const SP=process.env.MONTH_DIR,U='file://'+require('path').resolve(__dirname,'../../../pwa/index.html');if(!SP)throw new Error('MONTH_DIR に作業用フォルダを入れてください');fs.mkdirSync(SP+'/shots',{recursive:true});
exports.run=async(name,at,fn)=>{const d=devices['iPhone 13'];
  const c=await chromium.launchPersistentContext(SP+'/'+(process.env.PROF||'prof'),{...d,deviceScaleFactor:+(process.env.DPR||1),...(process.env.VH?{viewport:{width:390,height:+process.env.VH}}:{}),acceptDownloads:true});const p=c.pages()[0]||await c.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));p.setDefaultTimeout(6000);
  let taps=0,n=0;const log=[];
  const h={p,c,W:(n=180)=>p.waitForTimeout(n),T:s=>p.locator(s).first().innerText(),vis:s=>p.locator(s).first().isVisible(),
   day:async(at)=>{await p.clock.setFixedTime(new Date(at));await p.goto(U);await p.waitForTimeout(350);},
   tap:async s=>{await p.locator(s).first().tap();taps++;await p.waitForTimeout(160);},
   fill:async(s,v)=>{await p.locator(s).first().fill(String(v));taps++;},
   sel:async(s,v)=>{await p.locator(s).first().selectOption(v);taps++;await p.waitForTimeout(120);},
   taps:()=>{const t=taps;taps=0;return t;},
   shot:async(l,full)=>{await p.waitForTimeout(120);const f=name+'_'+String(++n).padStart(2,'0')+'_'+l;await p.screenshot({path:SP+'/'+(process.env.OUT||'shots')+'/'+f+'.png',fullPage:!!full});return f;},
   S:()=>p.evaluate(()=>JSON.parse(localStorage.getItem('dezura-proto-v1')||'{}')),
   // 見えていて押せるものの大きさ・かくれ・近さ
   audit:async l=>{const r=await p.evaluate(()=>{const o=[];const vis=e=>{if(!e.getClientRects().length)return 0;const s=getComputedStyle(e);return s.visibility!=='hidden'&&+s.opacity>0.05;};const L=[...document.querySelectorAll('button,a[href],input:not([type=file]),select,textarea,summary')].filter(vis);
      const B=L.map(e=>({e,r:e.getBoundingClientRect(),t:(e.getAttribute('aria-label')||e.innerText||e.placeholder||e.id||'').trim().replace(/\s+/g,' ').slice(0,26),id:e.id||e.className})).filter(x=>x.r.width>0);
      B.forEach(x=>{if(x.r.height<47.5||x.r.width<43.5)o.push('小 '+x.t+' ['+x.id+'] '+Math.round(x.r.width)+'x'+Math.round(x.r.height));if(x.r.right>innerWidth+1||x.r.left<-1)o.push('はみ出し '+x.t);});
      document.querySelectorAll('body *').forEach(e=>{if(!vis(e)||!e.firstChild||e.firstChild.nodeType!==3||!e.textContent.trim())return;const f=parseFloat(getComputedStyle(e).fontSize);if(f<12)o.push('字'+f+' '+e.textContent.trim().slice(0,24));});return [...new Set(o)];});
     fs.appendFileSync(SP+'/audit.txt','## '+name+' '+l+'\n'+r.join('\n')+'\n');return r.length;}};
  await p.clock.setFixedTime(new Date(at));await p.goto(U);await p.waitForTimeout(400);
  try{await fn(h);}catch(e){console.log('!!',String(e.message).slice(0,700));await p.screenshot({path:SP+'/'+(process.env.OUT||'shots')+'/'+name+'_ERR.png'});}
  if(er.length)console.log('ERR',er);await c.close();};
exports.sheet=(out,names,cols=5)=>{require('child_process').execFileSync('python3',['-c',`
from PIL import Image
import sys
D='${SP}/shots/';ns=sys.argv[3:];c=int(sys.argv[2]);ims=[Image.open(D+n+'.png').convert('RGB') for n in ns];w=max(i.width for i in ims)+8;rows=[ims[k:k+c] for k in range(0,len(ims),c)];hs=[max(i.height for i in r)+8 for r in rows]
o=Image.new('RGB',(w*c,sum(hs)),'#777');y=0
for r,h in zip(rows,hs):
  for k,i in enumerate(r):o.paste(i,(k*w,y))
  y+=h
o.save(sys.argv[1])`,SP+'/'+out,String(cols),...names]);};
