import './style.css'
import { Painter } from './gl'
import { Game } from './game'
import { Chat } from './chat'
import { save } from './save'
import { sound } from './audio'
const $ = (s: string) => document.querySelector<HTMLElement>(s)!
const boot = async () => {
  const cv = document.querySelector<HTMLCanvasElement>('#view')!, small = matchMedia('(pointer:coarse)').matches || Math.min(screen.width, screen.height) < 700, mem = (navigator as { deviceMemory?: number }).deviceMemory ?? 4, p = new Painter(cv), max = p.gl.getParameter(p.gl.MAX_TEXTURE_SIZE) as number, g = new Game(p, save.sharp === 2 || max < 4096 || (small && mem <= 2))
  /** 画質の段。重いと感じたら下げ、余裕が続けば戻す。0 がいちばんきれい */
  const STEPS = [{ d: 2, n: 56, rich: true, bloom: true }, { d: 1.5, n: 44, rich: true, bloom: true }, { d: 1.2, n: 30, rich: true, bloom: true }, { d: 1, n: 20, rich: false, bloom: true }, { d: 0.75, n: 14, rich: false, bloom: false }]
  let lv = small ? 1 : 0, slow = 0, good = 0
  const fit = () => { const w = innerWidth, h = innerHeight, s = STEPS[lv], d = Math.min(devicePixelRatio || 1, s.d, Math.sqrt(3.2e6 / (w * h))); p.size(Math.max(2, Math.round(w * d)), Math.max(2, Math.round(h * d))); p.bloom = s.bloom; g.stage.rich = s.rich; g.stage.count = s.n; g.view(w, h) }
  const set = () => { if (save.sharp === 1) lv = 0; else if (save.sharp === 2) lv = 3; fit() }; set(); await g.boot(); new Chat(g); fit()
  cv.addEventListener('pointerdown', (e) => { if (!g.paused) g.tap(e.clientX / innerWidth) })
  const down = new Set<string>(), axis = () => { g.hold = (down.has('ArrowRight') || down.has('KeyD') ? 1 : 0) - (down.has('ArrowLeft') || down.has('KeyA') ? 1 : 0) }
  addEventListener('keydown', (e) => {
    const t = e.target as HTMLElement; if (t.closest?.('input,select,#chat')) return; const s = document.body.dataset.s; if (e.code === 'Escape' && !e.repeat) { if (s === 'menu') g.hud.back(); else $('#bMenu').click(); return } if (/^Arrow|^Key[AD]$/.test(e.code)) { down.add(e.code); if (s === 'play') e.preventDefault(); axis() } g.run = e.shiftKey; if (e.repeat) return
    const go = e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter'; if (s === 'play' && go) { e.preventDefault(); g.press() } else if (s === 'talk' && go && !t.closest('#tkAsk')) { e.preventDefault(); $('#talk').click() } else if (s === 'card' && go) { e.preventDefault(); $('#card').click() } else if (s === 'fight') { const i = 'Digit1 Digit2 Digit3 Digit4 Digit5'.split(' ').indexOf(e.code); if (i >= 0) (document.querySelectorAll<HTMLElement>('.do')[i])?.click(); else if (e.code === 'KeyR') $('#fMate').click(); else if (go && !t.closest('.do')) { e.preventDefault(); g.fight?.tap() } }
  })
  addEventListener('keyup', (e) => { down.delete(e.code); g.run = e.shiftKey; axis() }); addEventListener('blur', () => { down.clear(); g.hold = 0 }); addEventListener('contextmenu', (e) => { if (!(e.target as HTMLElement).closest('input,#cLog')) e.preventDefault() })
  let last = performance.now(), avg = 16, dirty = false // 大きさの変更は描く直前に行う。後にすると黒い一こまが出る
  addEventListener('resize', () => { dirty = true }); addEventListener('sharp', () => { lv = save.sharp === 1 ? 0 : save.sharp === 2 ? 3 : lv; dirty = true })
  const frame = (now: number) => { requestAnimationFrame(frame); const raw = now - last; last = now; if (raw > 400) return; const dt = Math.min(0.05, raw / 1000); if (dirty) { dirty = false; fit() } if (!g.paused) g.step(dt); g.draw(); avg += (raw - avg) * 0.05; if (save.sharp === 0 && !document.hidden) { if (avg > 24) { good = 0; if (++slow > 45 && lv < STEPS.length - 1) { lv++; slow = 0; avg = 16; dirty = true } } else { slow = Math.max(0, slow - 1); if (avg < 17.5 && lv > (small ? 1 : 0) && ++good > 1500) { lv--; good = -6000; dirty = true } } } }
  requestAnimationFrame(frame); if (import.meta.env.DEV || location.hash === '#test') Object.assign(window, { G: g, SV: save, SD: sound, LV: () => lv, AVG: () => avg })
}
boot().catch((e: Error) => { console.error(e); document.body.dataset.s = 'fail'; $('#fail p').textContent = e.message })
