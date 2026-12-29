// 配る書類を作り直す：使い方ガイド・1枚説明・今日の手順（PDFと画像）。使い方：node mkdocs.js　（文字の形を取りに行くので、ネットが要る）
const {chromium}=require('playwright');const R=require('path').join(__dirname,'../..')+'/';
const J=[['monitor/guide.html','monitor/モニター向け_使い方ガイド.pdf',['monitor/ガイド_1.png','monitor/ガイド_2.png']],['monitor/one_page.html','monitor/使い方_1枚説明.pdf',['monitor/使い方_1枚説明.png']],['handout/今日の手順.html','handout/今日の手順.pdf',['handout/今日の手順.png','handout/今日の手順_2.png']]];
(async()=>{const b=await chromium.launch();await Promise.all(J.map(async([h,pdf,im])=>{const p=await (await b.newContext({viewport:{width:794,height:1123},deviceScaleFactor:2})).newPage(),er=[];p.on('requestfailed',r=>er.push(r.url().slice(0,80)));
  await p.goto('file://'+R+h);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(900);
  const ov=await p.evaluate(()=>[...document.querySelectorAll('.page')].map(g=>{const r=g.getBoundingClientRect(),f=g.querySelector('footer'),k=[...g.children].filter(e=>e!==f&&e.getBoundingClientRect().bottom>(f?f.getBoundingClientRect().top:r.bottom)+1);return k.length+[...g.querySelectorAll('*')].filter(e=>e.getBoundingClientRect().right>r.right+1||e.getBoundingClientRect().bottom>r.bottom+1).length;}));
  await p.pdf({path:R+pdf,preferCSSPageSize:true,printBackground:true});const g=await p.locator('.page').all();for(let i=0;i<g.length;i++)await g[i].screenshot({path:R+im[i]});
  console.log(h,'はみ出し',JSON.stringify(ov),'失敗',er.length,'文字',await p.evaluate(()=>document.fonts.check("16px 'M PLUS Rounded 1c'")));}));await b.close();})();
