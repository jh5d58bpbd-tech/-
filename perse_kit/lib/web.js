// HTML を PDF にする／ネットを切ったスマホ幅で開いて調べる。 node web.js pdf in.html out.pdf ／ node web.js check a.html …
const { chromium } = require('playwright');
const { pathToFileURL } = require('url');
(async () => {
  const [cmd, ...rest] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  if (cmd === 'pdf') {
    const p = await b.newPage(); await p.goto(pathToFileURL(rest[0]).href);
    await p.pdf({ path: rest[1], format: 'A4', printBackground: true, preferCSSPageSize: true });
  } else {
    const res = [];
    for (const f of rest) {
      const c = await b.newContext({ viewport: { width: 390, height: 780 }, offline: true }); const p = await c.newPage();
      const errs = [], net = []; p.on('pageerror', e => errs.push(e.message)); p.on('request', r => /^https?:/.test(r.url()) && net.push(r.url()));
      const t0 = Date.now(); await p.goto(pathToFileURL(f).href);
      let ready = null;
      if (await p.$('#load')) { await p.waitForFunction(() => document.getElementById('load').hidden, null, { timeout: 90000 }).catch(() => {}); ready = (Date.now() - t0) / 1000; if (!(await p.evaluate(() => document.getElementById('load').hidden))) { errs.push('3Dが開けない：' + await p.textContent('#load')); ready = null; } }
      await p.waitForTimeout(800);
      const r = await p.evaluate(() => ({
        wide: document.documentElement.scrollWidth > innerWidth + 1,
        broken: [...document.images].filter(i => i.complete && !i.naturalWidth && i.loading !== 'lazy').length,
        anchor: [...document.querySelectorAll('a[href^="#"]')].filter(a => a.hash && !document.getElementById(a.hash.slice(1))).length,
        clipped: [...document.querySelectorAll('h1,h2,h3,p,figcaption,button,li')].filter(e => e.offsetParent && e.clientWidth && e.scrollWidth > e.clientWidth + 2).length }));
      res.push({ file: f, errors: errs, net: net.length, ready, ...r }); await c.close();
    }
    console.log(JSON.stringify(res));
  }
  await b.close();
})();
