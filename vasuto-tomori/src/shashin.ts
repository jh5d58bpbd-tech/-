import { sound } from '@hito/core/audio'
import { DOG } from '@hito/actors/poses'
import type { Pose } from '@hito/actors/rig'
import { GES } from './film'
import type { Game } from './game'
/** 旅の写真。時を止めて、角度と構えと色を選び、絵はがきにする。写真は、この端末の中だけで作る */
const $ = <T extends HTMLElement = HTMLElement>(q: string) => document.querySelector<T>(q)!
/** 重ねる色。[まぜ方, 色] を順に。画面でも、写真でも、同じ重ね方をする */
const IRO: [string, [GlobalCompositeOperation, string][]][] = [['そのまま', []], ['灯', [['soft-light', '#ffb25c'], ['screen', '#150903']]], ['宵', [['soft-light', '#5a6cff'], ['screen', '#0c0722']]], ['墨', [['saturation', '#808080'], ['multiply', '#f1e6d2'], ['screen', '#1b1714']]]]
const KAMAE: [string, Pose | null][] = [['そのまま', null], ['こちらを見る', {}], ['胸に手を', GES.heart], ['手をのばす', GES.reach], ['空を見る', GES.up]]
export async function shashin(g: Game) {
  const V = g.view, b = $('#photo'), wash = $('#wash'), me = g.me, dog = g.moku, keep = { yaw: V.yaw, pitch: V.pitch, far: V.far, at: V.at.clone(), y: me.yaw, dy: dog.yaw, act: me.act, da: dog.act, ges: me.ges, v: me.v, dv: dog.v }
  let yaw = 0, pitch = 0.3, far = 0.42, up = 0.75, k = 1, c = 0; const at = me.pos.clone()
  const by = g.around()
  const view = () => { V.yaw = yaw; V.pitch = pitch; V.far = far; V.look(at.clone().setY(at.y + up - 0.9 + 0.1), -1, [0, 0]); V.jolt(0, 0, 0); g.sokeru(by, at) }
  const stand = () => { const [, p] = KAMAE[k]; if (!p) { me.yaw = keep.y; dog.yaw = keep.dy; me.act = keep.act; dog.act = keep.da; me.ges = keep.ges } else { me.yaw = yaw + 0.12; dog.yaw = yaw - 0.35; me.act = null; me.v = dog.v = 0; me.ges = p === KAMAE[1][1] ? null : p; dog.act = null } for (let i = 0; i < 40; i++) { me.step(1 / 60); if (p) dog.act = DOG.sit(1.2); dog.step(1 / 60) } }
  const paint = () => { wash.replaceChildren(...IRO[c][1].map(([m, q]) => { const e = document.createElement('i'); e.style.cssText = `background:${q};mix-blend-mode:${m}`; return e })); $('#photo .iro').textContent = `色　${IRO[c][0]}`; $('#photo .kamae').textContent = KAMAE[k][0] }
  const was = document.body.classList.contains('play'); document.body.classList.add('photo'); b.hidden = false; stand(); view(); paint()
  /** 指一本でまわし、二本で寄る。マウスは、ころころでも寄れる */
  const P = new Map<number, [number, number]>(), pad = $('#photo .pad'); let gap = 0
  const zoom = (m: number) => { far = Math.min(1.5, Math.max(0.2, far * m)); view() }
  pad.onpointerdown = (e) => { P.set(e.pointerId, [e.clientX, e.clientY]); gap = 0; try { pad.setPointerCapture(e.pointerId) } catch { /* 続ける */ } }
  pad.onpointermove = (e) => { const o = P.get(e.pointerId); if (!o) return; const dx = e.clientX - o[0], dy = e.clientY - o[1]; P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size > 1) { const [p, q] = [...P.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (gap) zoom(gap / Math.max(1, d)); gap = d; return } yaw = Math.max(-1.5, Math.min(1.5, yaw - dx * 0.006)); pitch = Math.max(0.04, Math.min(1.2, pitch + dy * 0.005)); view() }
  pad.onpointerup = pad.onpointercancel = (e) => { P.delete(e.pointerId); gap = 0 }; pad.onwheel = (e) => { e.preventDefault(); zoom(1 + Math.sign(e.deltaY) * 0.08) }
  const key = (e: KeyboardEvent) => { const m: Record<string, () => void> = { ArrowLeft: () => (yaw -= 0.08), ArrowRight: () => (yaw += 0.08), ArrowUp: () => (pitch += 0.05), ArrowDown: () => (pitch -= 0.05) }; if (m[e.code]) { e.preventDefault(); m[e.code](); yaw = Math.max(-1.5, Math.min(1.5, yaw)); pitch = Math.max(0.04, Math.min(1.2, pitch)); view() } else if (e.code === 'Equal') zoom(0.92); else if (e.code === 'Minus') zoom(1.08) }; addEventListener('keydown', key)
  $('#photo .near').onclick = () => zoom(0.85); $('#photo .away').onclick = () => zoom(1.18)
  $('#photo .iro').onclick = () => { c = (c + 1) % IRO.length; paint(); sound.play('ui') }; $('#photo .kamae').onclick = () => { k = (k + 1) % KAMAE.length; stand(); paint(); sound.play('ui') }
  await new Promise<void>((r) => { $('#photo .no').onclick = () => r(); $('#photo .snap').onclick = () => { view(); void card(g, IRO[c][1]) } })
  removeEventListener('keydown', key); b.hidden = true; wash.replaceChildren(); by.forEach((w) => w.see(true)); document.body.classList.remove('photo'); document.body.classList.toggle('play', was); k = 0; stand(); me.v = keep.v; dog.v = keep.dv; V.yaw = keep.yaw; V.pitch = keep.pitch; V.far = keep.far; V.at.copy(keep.at); V.look(keep.at, 0); sound.play('ui')
}
/** 絵はがき。紙の白い縁に、国の名と題字、灯りの印 */
async function card(g: Game, wash: [GlobalCompositeOperation, string][]) {
  const src = g.view.r.domElement, tall = src.height > src.width, W = tall ? 1080 : 1620, H = tall ? 1080 * 1.12 : 1000, m = 54, foot = 132, k = document.createElement('canvas'); k.width = W + m * 2; k.height = H + m + foot; const x = k.getContext('2d')!
  g.draw(0); const s = Math.min(src.width / W, src.height / H), sw = W * s, sh = H * s; x.fillStyle = '#f6efe0'; x.fillRect(0, 0, k.width, k.height); x.drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, m, m, W, H)
  for (const [o, q] of wash) { x.globalCompositeOperation = o; x.fillStyle = q; x.fillRect(m, m, W, H) } x.globalCompositeOperation = 'source-over'
  const F = getComputedStyle(document.documentElement).fontFamily, y = m + H + foot / 2 + 2; x.textBaseline = 'middle'; x.fillStyle = '#2a2440'; x.font = `500 44px ${F}`; x.fillText(g.land?.name ?? '灯りの街', m + 6, y); x.textAlign = 'right'; x.font = `400 27px ${F}`; x.fillStyle = '#6a6078'; x.fillText('VASUTO　月の帰り道', m + W - 76, y)
  { const cx = m + W - 30, r = 25; x.fillStyle = '#b8452f'; x.beginPath(); x.arc(cx, y, r, 0, 7); x.fill(); x.fillStyle = '#f6efe0'; x.beginPath(); x.arc(cx, y, r * 0.66, 0, 7); x.fill(); x.fillStyle = '#b8452f'; x.beginPath(); x.arc(cx + r * 0.27, y - r * 0.14, r * 0.55, 0, 7); x.fill() }
  sound.play('listen', 1.3); g.ui.white(); const box = $('#hagaki'), im = $<HTMLImageElement>('#hagaki img'), blob = await new Promise<Blob | null>((r) => k.toBlob(r, 'image/jpeg', 0.93)); if (!blob) return; const url = URL.createObjectURL(blob); im.src = url; box.hidden = false
  const file = new File([blob], 'vasuto-tabi.jpg', { type: 'image/jpeg' }), save = $<HTMLButtonElement>('#hagaki .ok')
  await new Promise<void>((r) => { $('#hagaki .no').onclick = () => r(); save.onclick = async () => { try { if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }); return } } catch (e) { if ((e as Error).name === 'AbortError') return } const a = document.createElement('a'); a.href = url; a.download = file.name; a.click() } })
  box.hidden = true; URL.revokeObjectURL(url)
}
