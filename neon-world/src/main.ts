import './ui/style.css'
import { Game } from './game/game'
import { Chat } from './ui/chat'
import { Physics } from './game/physics'

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const fail = (m: string) => { document.body.dataset.s = 'fail'; $('#fail p').textContent = m }
const boot = async () => {
  await Promise.race([Promise.all([document.fonts.load('40px Kagura', '夜光夢遊月輪無限電々蓮華神楽零'), document.fonts.load('500 16px Zen', 'あ')]), new Promise((r) => setTimeout(r, 4000))])
  const ph = await Physics.create(), g = new Game(ph, $<HTMLCanvasElement>('#view'))
  const debug = new URLSearchParams(location.search).has('debug'); await g.open1(debug)
  const tap = (s: string, f: () => void) => document.querySelectorAll<HTMLElement>(s).forEach((b) => b.addEventListener('click', f))
  tap('#go', () => g.start(true)); tap('#goMute', () => g.start(false)); tap('.retry', () => g.start(g.snd.on)); tap('#bPause,#resume', () => g.pause()); tap('.home', () => { g.snd.pause(false); g.input.enabled = false; g.home() })
  g.input.bind($('#bAttack'), 'attack'); g.input.bind($('#bDodge'), 'dodge'); g.input.bind($('#bGuard'), 'guard'); g.input.bind($('#bSpecial'), 'special'); g.input.bind($('#bPal'), 'pal')
  new Chat(g)
  if (g.player.style === 'sword') $('#bAttack').textContent = '斬'
  const snd = $<HTMLInputElement>('#oSound'), calm = $<HTMLInputElement>('#oCalm'), sens = $<HTMLInputElement>('#oSens'), qual = $<HTMLSelectElement>('#oQual'); calm.checked = g.calm
  snd.addEventListener('change', () => { g.snd.start(); g.snd.mute(!snd.checked) }); calm.addEventListener('change', () => { g.calm = calm.checked }); sens.addEventListener('input', () => { g.input.sens = Number(sens.value) }); qual.addEventListener('change', () => { g.gov.auto = qual.value === 'auto'; if (!g.gov.auto) g.gov.set(Number(qual.value)) }); $('#bPause').addEventListener('click', () => { snd.checked = g.snd.on; $('#fps').textContent = `いま毎秒 ${Math.round(g.gov.fps)} 回　画質 ${g.gov.tier + 1}/6` })
  document.body.classList.toggle('touch', g.input.touch); addEventListener('pointerdown', (e) => document.body.classList.toggle('touch', e.pointerType !== 'mouse'), true)
  if (debug) (window as unknown as { game: Game }).game = g
  else { const loop = (t: number) => { g.frame(t); requestAnimationFrame(loop) }; requestAnimationFrame(loop) }
  g.hud.screen('title')
}
boot().catch((e: unknown) => { console.error(e); fail('この端末では3Dの画面を用意できませんでした。ブラウザを新しくするか、別の端末で開いてください。') })
