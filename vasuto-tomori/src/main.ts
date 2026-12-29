import './style.css'
import { sound } from '@hito/core/audio'
import { USU } from '@hito/actors/people'
import { Game } from './game'
// 指で遊ぶ端末と、メモリの少ない端末では、人物の絵を半分の大きさにする（絵のメモリが、約三分の一になる）
if (matchMedia('(pointer: coarse)').matches || ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) <= 4) { const u = import.meta.glob<string>('./usu/*.webp', { eager: true, import: 'default', query: '?url' }); USU.pics = Object.fromEntries(Object.entries(u).map(([k, v]) => [k.slice(6, -5), v])) }
const cv = document.querySelector<HTMLCanvasElement>('#view')!, load = document.querySelector<HTMLElement>('#load')!, mute = document.querySelector<HTMLButtonElement>('#mute')!
mute.onclick = () => { const off = mute.getAttribute('aria-pressed') !== 'true'; mute.setAttribute('aria-pressed', String(off)); mute.textContent = off ? '音 切' : '音 入'; sound.mute(off) }
try {
  const g = new Game(cv); if (g.pad.touch) document.body.classList.add('touch'); await new Promise((r) => requestAnimationFrame(r)); await g.open(); g.step(1 / 30); g.draw(0); load.hidden = true
  const q = new URLSearchParams(location.search); if (q.has('debug')) Object.assign(window, { g, ready: 1 })
  let last = 0; const loop = (t: number) => { const dt = last ? Math.min(0.1, (t - last) / 1000) : 0; last = t; if (dt > 0) { let d = dt; while (d > 0) { g.step(Math.min(d, 1 / 30)); d -= 1 / 30 } g.draw(dt) } requestAnimationFrame(loop) }; if (!q.has('debug')) requestAnimationFrame(loop)
  addEventListener('visibilitychange', () => { last = 0; if (document.hidden) g.rest() })
  // 画面の力が切れても、もどれば、そのまま続ける。もどらなければ、開きなおす（国の途中から始まる）
  let late = 0; cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); g.rest(); g.view.lower(2); load.hidden = false; load.textContent = '少し休んでいます'; late = window.setTimeout(() => { load.textContent = 'ここを押すと、続きから始まります'; load.onclick = () => location.reload() }, 5000) }); cv.addEventListener('webglcontextrestored', () => { clearTimeout(late); load.onclick = null; g.view.r.shadowMap.needsUpdate = true; last = 0; load.hidden = true })
} catch (e) { console.error(e); load.hidden = false; load.textContent = 'この端末では表示できませんでした。' }
