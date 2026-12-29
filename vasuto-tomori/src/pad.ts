export type Key = 'act' | 'wave' | 'dark' | 'dog' | 'dash' | 'ult' | 'swap' | 'grow'
/** 指・鍵盤・マウスを、向きと四つの操作にまとめる */
export class Pad {
  x = 0; y = 0; on = false; touch = matchMedia('(pointer: coarse)').matches; private buf = new Map<Key, number>(); private down = new Set<string>(); private st: { id: number; x: number; y: number } | null = null; /** 押しつづけている技。離すまで、連がつづく */
  /** ため技をおぼえたら、長押しは連打ではなく、ためになる */ tame = false
  held = new Map<Key, string | number>(); private sx = 0; private sy = 0; /** ゲームパッドの向き */ gx = 0; gy = 0
  constructor(el: HTMLElement, private knob: HTMLElement) {
    const K: Record<string, Key> = { KeyE: 'act', Enter: 'act', Space: 'wave', KeyJ: 'wave', KeyK: 'dark', ShiftLeft: 'dash', ShiftRight: 'dash', KeyL: 'dash', KeyF: 'ult', KeyI: 'ult', KeyC: 'swap', KeyU: 'swap', KeyT: 'grow', KeyG: 'grow', KeyR: 'dog', KeyQ: 'dog' }
    addEventListener('keydown', (e) => { if (!this.on || (e.target as HTMLElement).closest('button')) { if (this.on && /^(Arrow|Key[WASD])/.test(e.code)) this.down.add(e.code); return } if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); this.down.add(e.code); if (K[e.code] && !e.repeat) { this.hit(K[e.code]); this.held.set(K[e.code], e.code) } }); addEventListener('keyup', (e) => { this.down.delete(e.code); this.held.forEach((v, k) => { if (v === e.code) this.held.delete(k) }) }); addEventListener('blur', () => this.clear())
    el.addEventListener('contextmenu', (e) => e.preventDefault())
    el.addEventListener('pointerdown', (e) => { if (!this.on) return; if (e.pointerType === 'mouse') { const k = e.button === 2 ? 'dark' : 'wave'; this.hit(k); this.held.set(k, e.pointerId); return } if (this.st) return; this.touch = true; document.body.classList.add('touch'); this.st = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { el.setPointerCapture(e.pointerId) } catch { /* 続ける */ } knob.style.left = `${e.clientX}px`; knob.style.top = `${e.clientY}px`; knob.classList.add('on') })
    addEventListener('pointermove', (e) => { if (this.st?.id !== e.pointerId) return; let x = (e.clientX - this.st.x) / 50, y = (e.clientY - this.st.y) / 50; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l } this.sx = l < 0.15 ? 0 : x; this.sy = l < 0.15 ? 0 : y; (knob.firstElementChild as HTMLElement).style.transform = `translate(${x * 34}px,${y * 34}px)` })
    const up = (e: PointerEvent) => { this.held.forEach((v, k) => { if (v === e.pointerId) this.held.delete(k) }); if (this.st?.id === e.pointerId) this.lift() }; addEventListener('pointerup', up); addEventListener('pointercancel', up)
  }
  bind(b: HTMLElement, k: Key) { b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (this.on) { this.hit(k); if (k === 'wave' || k === 'dark') this.held.set(k, e.pointerId) } }); b.addEventListener('contextmenu', (e) => e.preventDefault()); b.addEventListener('click', (e) => { if (e.detail === 0 && this.on) this.hit(k) }) }
  hit(k: Key) { this.buf.set(k, performance.now()) }
  take(k: Key) { const t = this.buf.get(k); if (t === undefined) return false; this.buf.delete(k); return performance.now() - t < 300 }
  private lift() { this.st = null; this.sx = this.sy = 0; this.knob.classList.remove('on'); (this.knob.firstElementChild as HTMLElement).style.transform = '' }
  clear() { this.down.clear(); this.buf.clear(); this.held.clear(); this.lift() }
  read() { if (!this.tame) for (const k of ['wave', 'dark'] as Key[]) if (this.held.has(k) && !this.buf.has(k)) this.hit(k);  const k = (a: string, b: string) => (this.down.has(a) || this.down.has(b) ? 1 : 0); let x = this.sx + this.gx + k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'), y = this.sy + this.gy + k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp'); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l } this.x = x; this.y = y }
}
