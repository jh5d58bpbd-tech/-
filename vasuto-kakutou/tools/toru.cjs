/** 画面を撮る。先に npm run dev -- --port 5199。
 *  node tools/toru.cjs 出力の置き場所 台本.json [名前,名前]（省くと全部）
 *  台本：[{ "na": "名前", "p0": 0, "p1": 1, "st": 0, "w": 900, "h": 506, "kyori": 1400, "ki": true, "a": [[こま, 入力], …], "b": [[こま, 入力], …], "toru": [撮るこま, …], "yori": [x, y, 広さ, 高さ]（省いてよい） }]
 *  入力は tatakai.ts の K の足し合わせ。撮った絵は一枚に並べる。同じ台本なら、同じ絵になる */
const { chromium } = require('playwright'), fs = require('fs')
const [, , out, file] = process.argv, url = process.env.URL_ ?? 'http://localhost:5199/?debug'
;(async () => {
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), all = JSON.parse(fs.readFileSync(file, 'utf8')), list = process.argv[4] ? all.filter((q) => process.argv[4].split(',').includes(q.na)) : all; fs.mkdirSync(out, { recursive: true })
  const pages = new Map()
  for (const s of list) {
    const w = s.w ?? 900, h = s.h ?? 506, touch = !!s.touch, key = `${w}x${h}${touch}`
    let p = pages.get(key); if (!p) { const c = await br.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch }); p = await c.newPage(); p.on('pageerror', (e) => console.log('!!', e.message)); p.on('console', (m) => { if (m.type() === 'error') console.log('!!', m.text()) }); await p.goto(url); await p.waitForFunction(() => window.ready, null, { timeout: 180000 }); pages.set(key, p) }
    if (s.menu) { await p.evaluate(async () => { if (k.bu.v.comp.hon) k.bu.v.comp.render = k.bu.v.comp.hon; k.back(); for (let i = 0; i < 2; i++) k.tick(1 / 60) }); await p.screenshot({ path: `${out}/${s.na}.png` }); console.log(s.na); continue }
    await p.evaluate(async (s) => { const V = k.bu.v, C = V.comp; C.hon ??= C.render; C.render = () => {}; k.sel.p0 = s.p0 ?? 0; k.sel.p1 = s.p1 ?? 1; k.bu.basho(s.st ?? 0); k.sel.st = s.st ?? 0; k.sel.mo = 3; k.bu.v.auto = false; if (s.ren) k.sel.mo = 4; await k.start(); k.ai = null; k.say.hidden = true; for (let i = 0; i < 81; i++) k.step(0, 0); const b = k.b, d = s.kyori ?? 1400, c = s.mannaka ?? 0; b.h[0].x = c - d / 2; b.h[1].x = c + d / 2; if (s.ki) b.h[0].ki = b.h[1].ki = 1000; if (s.akari) b.h[1].akari = s.akari; for (let i = 0; i < 80; i++) k.bu.draw(b, 1 / 30) }, s)
    const shots = []; let now = 0
    for (const f of s.toru) { await p.evaluate(([s, from, to]) => { const at = (l, f) => { let v = 0; for (const [n, q] of l ?? []) if (n <= f) v = q; return v }; for (let f = from; f < to; f++) { k.step(at(s.a, f), at(s.b, f)); k.paint?.(); if (f === to - 1) k.bu.v.comp.render = k.bu.v.comp.hon; if (s.mise && k.b.koto.some((e) => e.t === 'ougi')) k.miseru(0); if (s.mise && k.bu.yoru.i >= 0) k.bu.yoru.k = 1; k.bu.draw(k.b, 1 / 60); k.bu.v.comp.render = () => {} } }, [s, now, f]); now = f; if (s.mise) await p.evaluate(() => document.getAnimations().forEach((a) => { a.pause(); a.currentTime = 500 })); const g = s.yori; shots.push([f, (await p.screenshot(g ? { clip: { x: g[0], y: g[1], width: g[2], height: g[3] } } : {})).toString('base64')]) }
    if (shots.length === 1) fs.writeFileSync(`${out}/${s.na}.png`, Buffer.from(shots[0][1], 'base64'))
    else { const q = await br.newPage({ viewport: { width: (s.retsu ?? 4) * (s.hyo ?? 400) + 10, height: 400 } }); await q.setContent(`<body style="margin:0;background:#222;color:#fff;font:14px monospace;display:flex;flex-wrap:wrap">${shots.map(([f, d]) => `<div style="width:${s.hyo ?? 400}px;position:relative"><img style="width:100%;display:block" src="data:image/png;base64,${d}"><b style="position:absolute;left:4px;top:2px;background:#000a">${f}</b></div>`).join('')}`); await q.waitForTimeout(100); await q.screenshot({ path: `${out}/${s.na}.png`, fullPage: true }); await q.close() }
    console.log(s.na)
  }
  await br.close()
})().catch((e) => { console.error(e); process.exit(1) })
