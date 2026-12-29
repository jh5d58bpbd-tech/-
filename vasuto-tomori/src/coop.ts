import type { Pad } from './pad'
/** ゲームパッド。一人目は、鍵盤や指とまぜて使える。ほかのパッドは START で、二人目から四人目として入る */
export type Seat = { gp: number; x: number; y: number; wave: boolean; dark: boolean; dash: boolean }
export class Coop {
  seats: Seat[] = []; private was = new Map<number, boolean[]>()
  /** press は、一人目のパッドで決定・選ぶを押したとき。join は、だれかが入った・抜けたとき */
  poll(pad: Pad, play: boolean, press: (k: 'ok' | 'up' | 'down') => void, join: (inn: boolean) => void) {
    pad.gx = pad.gy = 0; let all: (Gamepad | null)[] = []; try { all = [...(navigator.getGamepads?.() ?? [])] } catch { return /* 使えない場所では、一人で遊ぶ */ }
    for (const g of all) {
      if (!g?.connected) continue; const now = g.buttons.map((b) => b.pressed), old = this.was.get(g.index) ?? now, hit = (i: number) => !!now[i] && !old[i]; this.was.set(g.index, now); let s = this.seats.find((q) => q.gp === g.index)
      if (hit(9)) { if (s) { this.seats = this.seats.filter((q) => q !== s); join(false); continue } if (this.seats.length < 3 && play) { this.seats.push((s = { gp: g.index, x: 0, y: 0, wave: false, dark: false, dash: false })); join(true); continue } }
      let x = g.axes[0] ?? 0, y = g.axes[1] ?? 0; const l = Math.hypot(x, y); if (l < 0.22) x = y = 0; else if (l > 1) { x /= l; y /= l }
      if (s) { s.x = x; s.y = y; s.wave = !!now[0]; s.dark = !!now[2]; s.dash ||= hit(1) || hit(5); continue }
      if (!play) { if (hit(0)) press('ok'); if (hit(12)) press('up'); if (hit(13)) press('down'); continue }
      if (x || y) { pad.gx = x; pad.gy = y } for (const [i, k] of [[1, 'dash'], [5, 'dash'], [3, 'ult'], [4, 'dog'], [6, 'swap'], [8, 'grow']] as const) if (hit(i)) pad.hit(k); if (hit(0)) pad.hit('act'); for (const [i, k] of [[0, 'wave'], [2, 'dark']] as const) if (hit(i)) { pad.hit(k); pad.held.set(k, 'gp') } else if (!now[i] && pad.held.get(k) === 'gp') pad.held.delete(k)
    }
    this.seats = this.seats.filter((s) => { if (all[s.gp]?.connected) return true; join(false); return false })
  }
}
