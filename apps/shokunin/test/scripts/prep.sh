#!/bin/bash
# テストの下ごしらえ（新しい作業場所で1回だけ）：前の版の index.html・昔のバックアップ・見本の写真・1年分のデータ・QRを読む道具
# 使い方：prep.sh 作業フォルダ [今日 YYYY-MM-DD]
SP=$1; D=${2:-$(date +%F)}; R="$(cd "$(dirname "$0")" && pwd)"; mkdir -p "$SP/old25" "$SP/img" "$SP/qrt"; cd "$R/../.."
for c in $(git log --format=%h -- pwa/index.html); do v=$(git show $c:./pwa/sw.js 2>/dev/null | grep -o 'v[0-9]*' | head -1); [ -n "$v" ] && [ ! -f "$SP/$v.html" ] && git show $c:./pwa/index.html > "$SP/$v.html"; done
cp "$SP/v25.html" "$SP/old25/index.html"; cp "$SP/v26.html" "$SP/index.v26.html"; cp "$SP/v27.html" "$SP/index.v27.html"
node "$R/gen28.js" "$SP" 2025 "$D" > /dev/null
(cd "$SP/qrt" && npm i --silent jsqr pngjs > /dev/null 2>&1)
SP="$SP" node -e '
const {chromium,devices}=require("playwright"),fs=require("fs"),SP=process.env.SP;(async()=>{const b=await chromium.launch();
const p=await (await b.newContext({...devices["iPhone 13"]})).newPage();await p.goto("file://"+SP+"/v10.html");await p.waitForTimeout(400);
for(const s of ["#onbDemo","#demoBtn"])if(await p.locator(s).first().isVisible().catch(()=>false)){await p.click(s);break;}
await p.waitForTimeout(400);if(await p.locator("#mYes").isVisible().catch(()=>false))await p.click("#mYes");await p.waitForTimeout(300);
fs.writeFileSync(SP+"/bk.json",await p.evaluate(()=>localStorage.getItem("dezura-proto-v1")));
const q=await b.newPage();for(const [n,w,h] of [["card",1600,1000],["receipt",900,1600],["site1",1600,1200],["site2",1600,1200]]){await q.setViewportSize({width:w,height:h});await q.setContent("<body style=\"background:#eee;font-size:60px\">"+n+" sample");await q.screenshot({path:SP+"/img/"+n+".jpg",type:"jpeg"});}
await b.close();})();'
ls "$SP"/v*.html | wc -l; ls "$SP/bk.json" "$SP/year.json" "$SP/img" "$SP/qrt/node_modules"
