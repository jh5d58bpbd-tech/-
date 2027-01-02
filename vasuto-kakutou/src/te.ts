/** 手の入力。鍵盤・指・ゲームパッドを、K の足し合わせにする */
import { K } from './tatakai.ts'
const K1: Record<string, number> = { KeyA: K.L, KeyD: K.R, KeyW: K.U, KeyS: K.D, KeyJ: K.jaku, KeyK: K.kyou, KeyL: K.waza, KeyU: K.nage, KeyI: K.ougi }, YA: Record<string, number> = { ArrowLeft: K.L, ArrowRight: K.R, ArrowUp: K.U, ArrowDown: K.D }
const K2: Record<string, number> = { ...YA, Numpad1: K.jaku, Numpad2: K.kyou, Numpad3: K.waza, Numpad4: K.nage, Numpad5: K.ougi, Comma: K.jaku, Period: K.kyou, Slash: K.waza }
export class Nyuryoku {
  private on = new Set<string>(); private yubi = 0; private st = 0; private tap = 0
  constructor() {
    addEventListener('keydown', (e) => { if (e.target instanceof HTMLButtonElement && (e.code === 'Space' || e.code === 'Enter')) return; if (!this.on.has(e.code)) this.tap |= K1[e.code] ?? 0; this.on.add(e.code); if (e.code.startsWith('Arrow') && document.body.classList.contains('play')) e.preventDefault() }); addEventListener('keyup', (e) => this.on.delete(e.code)); addEventListener('blur', () => { this.on.clear(); this.yubi = this.st = 0 })
    document.querySelectorAll<HTMLElement>('#pad [data-k]').forEach((b) => { const k = +b.dataset.k!; b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); this.yubi |= k; this.tap |= k }); for (const n of ['pointerup', 'pointercancel']) b.addEventListener(n, () => { this.yubi &= ~k }) })
    const s = document.querySelector<HTMLElement>('#stick')!, i = s.querySelector('i')!, mv = (e: PointerEvent) => { const r = s.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; this.st = (x < -0.14 ? K.L : x > 0.14 ? K.R : 0) | (y < -0.26 ? K.U : y > 0.26 ? K.D : 0); const q = Math.min(1, 0.45 / Math.max(0.01, Math.hypot(x, y))); i.style.transform = `translate(${x * q * r.width}px,${y * q * r.height}px)` }, up = () => { this.st = 0; i.style.transform = '' }
    s.addEventListener('pointerdown', (e) => { e.preventDefault(); s.setPointerCapture(e.pointerId); mv(e) }); s.addEventListener('pointermove', (e) => { if (s.hasPointerCapture(e.pointerId)) mv(e) }); s.addEventListener('pointerup', up); s.addEventListener('pointercancel', up)
  }
  private pad(n: number) { const p = navigator.getGamepads?.()[n]; if (!p) return 0; const b = (i: number) => p.buttons[i]?.pressed, x = p.axes[0] ?? 0, y = p.axes[1] ?? 0; return (x < -0.4 || b(14) ? K.L : 0) | (x > 0.4 || b(15) ? K.R : 0) | (y < -0.55 || b(12) ? K.U : 0) | (y > 0.55 || b(13) ? K.D : 0) | (b(2) ? K.jaku : 0) | (b(3) ? K.kyou : 0) | (b(1) ? K.waza : 0) | (b(5) ? K.nage : 0) | (b(7) ? K.ougi : 0) }
  /** ふたりで遊ぶ時は、矢印は右の人のもの */
  yomu(futari: boolean): [number, number] { let a = this.yubi | this.st | this.pad(0) | this.tap, b = futari ? this.pad(1) : 0; this.tap = 0; for (const c of this.on) { a |= K1[c] ?? 0; if (futari) b |= K2[c] ?? 0; else a |= YA[c] ?? 0 } return [a, b] }
  /** 見せ場の間に、とばすボタンが押されているかを見る。覚えたボタン（tap）は消さない */
  sakidori(n: 1 | 2) { let a = this.yubi | this.pad(0) | this.tap; if (n > 1) a |= this.pad(1); for (const c of this.on) { a |= K1[c] ?? 0; if (n > 1) a |= K2[c] ?? 0 } return a }
}
