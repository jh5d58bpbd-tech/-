import './style.css'
import { sound } from '@hito/core/audio'
import { USU } from '@hito/actors/people'
import { Game } from './game'
import { settle, totonoe } from './totonoe'
import { shashin } from './shashin'
import { hajime, kiroku, sagasu, simau, totteoku } from './kiroku'
// 指で遊ぶ端末と、メモリの少ない端末では、人物の絵を半分の大きさにする（絵のメモリが、約三分の一になる）
if (matchMedia('(pointer: coarse)').matches || ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) <= 4) { const u = import.meta.glob<string>('./usu/*.webp', { eager: true, import: 'default', query: '?url' }); USU.pics = { ...Object.fromEntries(Object.entries(u).map(([k, v]) => [k.slice(6, -5), v])), ...USU.pics } }
const cv = document.querySelector<HTMLCanvasElement>('#view')!, load = document.querySelector<HTMLElement>('#load')!, mute = document.querySelector<HTMLButtonElement>('#mute')!
settle()
// 本人だけの置き場にある、前の旅。街をつくる間に、さがしておく
const mae = sagasu()
try {
  const g = new Game(cv); if (g.pad.touch) document.body.classList.add('touch'); await new Promise((r) => requestAnimationFrame(r)); await g.open(); g.step(1 / 30); g.draw(0); load.hidden = true
  const q = new URLSearchParams(location.search); if (q.has('debug')) Object.assign(window, { g, ready: 1 })
  // 端末にきろくが無い時は、置き場の答えを少しだけ待つ。新しい方から続ける
  { const go = document.querySelector<HTMLButtonElement>('#go')!, none = !g.save.seen && !g.save.yume, text = go.textContent; let mada = true; hajime(g.save); if (none) { go.disabled = true; go.textContent = 'つづきを さがしています'; setTimeout(() => { if (mada && go.disabled) { go.disabled = false; go.textContent = text } }, 8000) }
    void mae.then((v) => { mada = false; const was = go.disabled; go.disabled = false; if (v && (g.state === 'title' ? (v.t ?? 0) > (g.save.t ?? 0) : none || (v.t ?? 0) > (g.save.t ?? 0))) { if (g.state === 'title') { const old = JSON.parse(JSON.stringify(g.save)) as typeof g.save; if (g.torikae(v)) { totteoku(old); return } } else { totteoku(v); g.ui.say('', '前の旅のきろくが、見つかりました。「整える」の「きろく」から、もどれます。', 8) } } else if (g.save.seen || g.save.yume) simau(g.save, true); if (was) go.textContent = text }) }
  // 整える。ひらいている間は、時が止まる。写真は、歩いている時に撮れる
  let halt = false; const open = async () => { if (halt || document.body.classList.contains('film')) return; halt = true; const on = g.pad.on; g.pad.on = false; g.pad.clear(); const play = g.state === 'play'; sound.start(); const k = await totonoe(play); if (k === 'photo') await shashin(g); let to = false; if (k === 'kiroku') { const s = g.save; await kiroku(g); to = g.save !== s } g.pad.clear(); if (!to) g.pad.on = on; halt = false; last = 0 }
  document.querySelector<HTMLButtonElement>('#log')!.onclick = async () => { if (halt) return; halt = true; sound.start(); await kiroku(g); halt = false; last = 0 }
  mute.onclick = () => void open(); addEventListener('keydown', (e) => { if (e.code === 'Escape' && !e.repeat) void open() })
  let last = 0; const loop = (t: number) => { const dt = last ? Math.min(0.1, (t - last) / 1000) : 0; last = t; if (dt > 0) { let d = dt; while (d > 0 && !halt) { g.step(Math.min(d, 1 / 30)); d -= 1 / 30 } g.draw(dt) } requestAnimationFrame(loop) }; if (!q.has('debug')) requestAnimationFrame(loop)
  addEventListener('visibilitychange', () => { last = 0; if (document.hidden) g.rest() }); addEventListener('pagehide', () => g.rest())
  // 画面の力が切れても、もどれば、そのまま続ける。もどらなければ、開きなおす（国の途中から始まる）
  let late = 0; cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); g.rest(); g.view.lower(2); load.hidden = false; load.textContent = '少し休んでいます'; late = window.setTimeout(() => { load.textContent = 'ここを押すと、続きから始まります'; load.onclick = () => location.reload() }, 5000) }); cv.addEventListener('webglcontextrestored', () => { clearTimeout(late); load.onclick = null; g.view.r.shadowMap.needsUpdate = true; last = 0; load.hidden = true })
} catch (e) { console.error(e); load.hidden = false; load.textContent = 'この端末では表示できませんでした。' }
