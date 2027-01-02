/** 本物の鍵盤の入力で、始まりから終わりまで触って確かめる（約20秒）。先に npm run dev -- --port 5199 */
const { chromium } = require('playwright');(async () => {
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await br.newPage({ viewport: { width: 480, height: 270 } }), bad = []; let ng = 0
  const ok = (c, t) => { console.log(c ? '○' : '×', t); if (!c) ng++ }
  p.on('pageerror', (e) => bad.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') bad.push(m.text()) }); await p.goto('http://localhost:5199/?debug'); await p.waitForFunction(() => window.ready, null, { timeout: 50000 })
  await p.evaluate(() => { k.bu.v.comp.render = () => {}; k.bu.v.auto = false }); const T = (n) => p.evaluate((n) => { for (let i = 0; i < n; i++) k.tick(1 / 60); const { b } = k; return b && { f: b.f, men: b.men, a: { ...b.h[0] }, o: { ...b.h[1] }, yoru: k.bu.yoru.i } }, n)
  await p.click('#mo button:nth-child(5)'); await p.click('#go'); await p.waitForFunction(() => k.b); let s = await T(85); ok(s.men === 'tatakau', 'れんしゅうが始まる')
  await p.keyboard.down('KeyD'); await T(1); s = await T(40); ok(s.a.vx > 60, `歩きつづけると走る（${s.a.vx}）`); await p.keyboard.up('KeyD'); await T(5)
  await p.keyboard.press('KeyJ'); s = await T(1); ok(s.a.te === 'jaku', '入力から1こまで動きだす'); await T(40)
  await p.keyboard.press('KeyI'); s = await T(2); ok(s.yoru === 0, '奥義の見せ場が始まる'); const f = s.f; s = await T(5); ok(s.f === f, '見せ場の間、決まりは止まる'); await T(5); await p.keyboard.press('KeyK'); await p.keyboard.down('KeyK'); await T(1); s = await T(3); await p.keyboard.up('KeyK'); ok(s.yoru === -1 && s.f > f, 'ボタンでとばせる')
  await T(140); ok((await p.textContent('#ren p')).includes('出るまで'), '練習：こま数が出る'); for (let i = 0; i < 5; i++) await p.click('#ren button:first-child'); await p.click('#yameru'); ok(await p.isVisible('#menu'), 'やめると、えらぶ画面へもどる')
  await p.click('#mo button:nth-child(3)'); await p.click('#go'); await p.waitForFunction(() => k.b); let n = 0, men = ''; do { s = await T(300); if (s) men = s.men } while (s && ++n < 60); ok(!s && men, `ひとり用が最後まで進んで、もどる（${n * 5}秒ぶん）`)
  ok(!bad.length, `画面のエラーがない ${bad.slice(0, 3).join(' | ')}`); await br.close(); console.log(ng ? `× が ${ng}` : 'すべて ○'); process.exit(ng ? 1 : 0)
})().catch((e) => { console.error(e.message); process.exit(1) })
