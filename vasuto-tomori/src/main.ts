import './style.css'
import { sound } from '@hito/core/audio'
import { Game } from './game'
const cv = document.querySelector<HTMLCanvasElement>('#view')!, load = document.querySelector<HTMLElement>('#load')!, mute = document.querySelector<HTMLButtonElement>('#mute')!
mute.onclick = () => { const off = mute.getAttribute('aria-pressed') !== 'true'; mute.setAttribute('aria-pressed', String(off)); mute.textContent = off ? '音 切' : '音 入'; sound.mute(off); mute.blur() }
try {
  const g = new Game(cv); if (g.pad.touch) document.body.classList.add('touch'); await new Promise((r) => requestAnimationFrame(r)); await g.open(); g.step(1 / 30); g.draw(0); load.hidden = true
  const q = new URLSearchParams(location.search); if (q.has('debug')) Object.assign(window, { g, ready: 1 })
  let last = 0; const loop = (t: number) => { const dt = Math.min(0.1, (t - last) / 1000); last = t; if (dt > 0) { let d = dt; while (d > 0) { g.step(Math.min(d, 1 / 30)); d -= 1 / 30 } g.draw(dt) } requestAnimationFrame(loop) }; if (!q.has('debug')) requestAnimationFrame(loop)
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); load.hidden = false; load.textContent = '画面が止まりました。ページを開きなおしてください。灯りは残っています。' })
} catch (e) { console.error(e); load.hidden = false; load.textContent = 'この端末では表示できませんでした。' }
