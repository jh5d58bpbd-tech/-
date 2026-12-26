export type Act = 'attack' | 'dodge' | 'guard' | 'special' | 'pal'
/** キーボード・マウス・タッチを、同じ「動き・視線・操作」にまとめる */
export class Input {
  mx = 0; my = 0; lookX = 0; lookY = 0; held = new Set<Act>(); touch = matchMedia('(pointer: coarse)').matches; enabled = false; sens = 1; private buf = new Map<Act, number>(); private keys = new Set<string>(); private stick: { id: number; x: number; y: number } | null = null; private drag: { id: number; x: number; y: number; far: number } | null = null; onPause = () => {}
  constructor(el: HTMLElement, private knob: HTMLElement) {
    const K: Record<string, Act> = { KeyJ: 'attack', Space: 'dodge', ShiftLeft: 'dodge', KeyK: 'dodge', KeyF: 'guard', KeyL: 'guard', KeyE: 'special', KeyQ: 'special', KeyR: 'pal' }
    addEventListener('keydown', (e) => { if ((e.target as HTMLElement).closest?.('input,textarea,select')) return; if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat) this.onPause(); return } if (!this.enabled) return; if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); this.keys.add(e.code); const a = K[e.code]; if (a && !e.repeat) this.press(a) })
    addEventListener('keyup', (e) => { this.keys.delete(e.code); const a = K[e.code]; if (a) this.held.delete(a) }); addEventListener('blur', () => this.clear())
    el.addEventListener('contextmenu', (e) => e.preventDefault())
    el.addEventListener('pointerdown', (e) => {
      if (!this.enabled) return
      if (e.pointerType === 'mouse') { this.touch = false; if (document.pointerLockElement !== el) { try { void (el.requestPointerLock() as unknown as Promise<void> | undefined)?.catch?.(() => {}) } catch { /* 使えない環境ではドラッグで見まわす */ } this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 } } return }
      this.touch = true; if (e.clientX < innerWidth * 0.45 && !this.stick) { this.stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; knob.style.left = `${e.clientX}px`; knob.style.top = `${e.clientY}px`; knob.classList.add('on') } else if (!this.drag) this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 }
    })
    addEventListener('pointermove', (e) => {
      if (!this.enabled) return
      if (e.pointerType === 'mouse' && document.pointerLockElement === el) { this.lookX += e.movementX * 0.0024; this.lookY += e.movementY * 0.0021; return }
      if (this.stick?.id === e.pointerId) { let x = (e.clientX - this.stick.x) / 52, y = (e.clientY - this.stick.y) / 52; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l } this.mx = Math.abs(l) < 0.16 ? 0 : x; this.my = Math.abs(l) < 0.16 ? 0 : -y; (knob.firstElementChild as HTMLElement).style.transform = `translate(${x * 34}px,${y * 34}px)` }
      if (this.drag?.id === e.pointerId) { const k = e.pointerType === 'mouse' ? 0.004 : 0.0062; this.lookX += (e.clientX - this.drag.x) * k; this.lookY += (e.clientY - this.drag.y) * k * 0.8; this.drag.x = e.clientX; this.drag.y = e.clientY }
    })
    const up = (e: PointerEvent) => { if (this.stick?.id === e.pointerId) this.release(); if (this.drag?.id === e.pointerId) this.drag = null; }
    // 左右のボタンを同時に押しても、押した分と離した分を取りこぼさない
    el.addEventListener('mousedown', (e) => { if (!this.enabled || this.touch) return; if (e.button === 0) this.press('attack'); if (e.button === 2) this.press('guard') }); addEventListener('mouseup', (e) => { if (this.touch) return; if (e.button === 0) this.held.delete('attack'); if (e.button === 2) this.held.delete('guard') })
    addEventListener('pointerup', up); addEventListener('pointercancel', up)
  }
  bind(b: HTMLElement, a: Act) { const off = () => this.held.delete(a); b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId) } catch { /* 続ける */ } this.touch = true; if (this.enabled) this.press(a) }); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('contextmenu', (e) => e.preventDefault()) }
  /** 終章では、歩くことと見まわすことだけを残す */
  still = false
  press(a: Act) { if (this.still) return; this.buf.set(a, performance.now()); this.held.add(a) }
  /** 少し早めの入力も受け止める */
  take(a: Act, ms = 260) { const t = this.buf.get(a); if (t === undefined || performance.now() - t > ms) return false; this.buf.delete(a); return true }
  private release() { this.stick = null; this.mx = this.my = 0; this.knob.classList.remove('on'); (this.knob.firstElementChild as HTMLElement).style.transform = '' }
  clear() { this.keys.clear(); this.held.clear(); this.buf.clear(); this.drag = null; this.lookX = this.lookY = 0; this.release() }
  axis(): [number, number] { const k = (a: string, b: string) => (this.keys.has(a) || this.keys.has(b) ? 1 : 0); let x = this.mx + k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'), y = this.my + k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown'); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l } return [x, y] }
}
