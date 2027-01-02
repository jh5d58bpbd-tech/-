// テストの日付を固定する：FAKE_DATE=2026-12-29 NODE_OPTIONS="--require …/fixdate.js" node t23.js …
// 「今月・今年の記録がある」前提のテストが、月や年の変わり目で落ちないようにする。Node と、開くページの両方の時計をずらす（進み方はふつう）
const D=process.env.FAKE_DATE;
if(D){const R=Date,off=new R(D+'T10:00:00').getTime()-R.now();
  const mk=(off)=>{const R=Date;class F extends R{constructor(...a){if(a.length)super(...a);else super(R.now()+off);}static now(){return R.now()+off;}}globalThis.Date=F;};
  const pw=require('playwright'),ol=pw.chromium.launch.bind(pw.chromium);
  pw.chromium.launch=async(...a)=>{const b=await ol(...a),oc=b.newContext.bind(b),op=b.newPage.bind(b);
    b.newContext=async(...x)=>{const c=await oc(...x);await c.addInitScript(mk,off);return c;};
    b.newPage=async(...x)=>{const p=await op(...x);await p.addInitScript(mk,off);return p;};return b;};
  mk(off);}
