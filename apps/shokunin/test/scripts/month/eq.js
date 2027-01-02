// 手計算とくらべる道具（v33 の通しで使う）
const fs=require('fs');let ok=0,ng=0;exports.H=()=>JSON.parse(fs.readFileSync(process.env.MONTH_DIR+'/hand33.json','utf8'));
exports.eq=(n,a,b)=>{const c=JSON.stringify(a)===JSON.stringify(b);c?ok++:ng++;console.log((c?'OK  ':'NG  ')+n+(c?'':'  アプリ='+JSON.stringify(a)+' 手計算='+JSON.stringify(b)));};
exports.T1=async(p,s)=>(await p.locator(s).first().innerText()).replace(/\s+/g,' ').trim();exports.end=()=>console.log('--- OK '+ok+' / NG '+ng);exports.yen=n=>n.toLocaleString('en-US')+'円';exports.num=x=>+String(x).replace(/[^\d.-]/g,'');
