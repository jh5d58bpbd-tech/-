// 選択画面の顔の絵を、ゲームの形から焼く。 npm run build のあと  node tools/faces/run.cjs  （playwright が必要）
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), D = path.join(__dirname, '../../dist'), OUT = path.join(__dirname, '../../src/assets/who')
const T = { html: 'text/html', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2', wasm: 'application/wasm', webp: 'image/webp', png: 'image/png' }
;(async () => {
  const s = http.createServer((q, r) => { let p = path.join(D, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; if (!p.startsWith(D) || !fs.existsSync(p)) { r.writeHead(404); return r.end() } r.writeHead(200, { 'content-type': T[p.split('.').pop()] || 'application/octet-stream' }); r.end(fs.readFileSync(p)) }).listen(0), port = s.address().port, b = await chromium.launch()
  const one = async (id, mate) => {
    const p = await b.newPage({ viewport: { width: 400, height: 400 } }); await p.goto(`http://localhost:${port}/?debug&who=${mate ? 'miko' : id}&mate=${mate ? id : 'moku'}`); await p.waitForFunction(() => window.game, null, { timeout: 60000 })
    const u = await p.evaluate((mate) => {
      const g = window.game, r = g.r, me = mate ? g.pal.rig : g.player.rig; g.gov.set(0); me.mesh.material.uniforms.uSil.value = 0; g.player.look(0.25); for (let i = 0; i < 20; i++) g.advance(1 / 60)
      const on = [], keep = new Set(); for (let o = me.mesh; o; o = o.parent) keep.add(o); g.scene.traverse((o) => { if ((o.isMesh || o.isPoints) && !keep.has(o)) { on.push(o); o.visible = false } }); g.scene.background = null; const c = g.cam.cam, at = me.root.position, a = me.root.rotation.y - 0.22, h = mate ? 0.5 : 1.63 * me.root.scale.y + 0.05, d = mate ? 1.5 : 1.45; c.aspect = 1; c.fov = mate ? 26 : 25; c.position.set(at.x + Math.sin(a) * d, at.y + h + 0.05, at.z + Math.cos(a) * d); c.lookAt(at.x, at.y + h - (mate ? 0.05 : 0), at.z); c.updateProjectionMatrix(); c.updateMatrixWorld(true)
      r.setRenderTarget(null); r.setPixelRatio(1); r.setSize(400, 400, false); r.setClearColor(0x000000, 0); r.autoClear = true; r.clear(); r.render(g.scene, c); const gl = r.getContext(), px = new Uint8Array(400 * 400 * 4); gl.readPixels(0, 0, 400, 400, gl.RGBA, gl.UNSIGNED_BYTE, px)
      const cv = document.createElement('canvas'); cv.width = cv.height = 400; const x = cv.getContext('2d'), im = x.createImageData(400, 400); let n = 0; for (let y = 0; y < 400; y++) for (let X = 0; X < 400; X++) { const i = (y * 400 + X) * 4, j = ((399 - y) * 400 + X) * 4; for (let k = 0; k < 3; k++) im.data[i + k] = 255 * Math.pow(px[j + k] / 255, 0.62); const v = px[j] + px[j + 1] + px[j + 2]; im.data[i + 3] = v > 2 || px[j + 3] > 200 ? 255 : 0; if (im.data[i + 3]) n++ } x.putImageData(im, 0, 0)
      const s = document.createElement('canvas'); s.width = s.height = 144; const y = s.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(cv, 0, 0, 144, 144); return { n, u: s.toDataURL('image/webp', 0.86) }
    }, mate)
    fs.writeFileSync(path.join(OUT, id + '.webp'), Buffer.from(u.u.split(',')[1], 'base64')); console.log(id, u.n); await p.close()
  }
  const a = process.argv.slice(2); await Promise.all(['yuki', 'miko', 'aya', 'neo', 'matsu', 'machi', 'cosmos', 'oto', 'hoshi', 'moku', 'cat'].filter((i) => !a.length || a.includes(i)).map((i) => one(i, i === 'moku' || i === 'cat')))
  await b.close(); s.close()
})().catch((e) => { console.log('FAIL', e.message); process.exit(1) })
