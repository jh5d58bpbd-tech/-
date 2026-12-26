import './ui/style.css'
import { Game } from './game/game'
import { Chat } from './ui/chat'
import { CAST, MATES, chosen, free, partner } from './game/cast'
import { forget, keep, save } from './game/save'
import { sound } from './core/audio'
import { loadPerson } from './actors/people'
import { Opening } from './ui/opening'
import { loadArt } from './world/art'
import { Physics } from './game/physics'

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const fail = (m: string) => { document.body.dataset.s = 'fail'; $('#fail p').textContent = m }
/** 題字。押したら曲を始め、二秒かけて絵が寄りながら暗くなる。3Dの用意がまだなら、絵のまま待つ */
const key = $('#key'), go = $<HTMLButtonElement>('#go'), mute = $<HTMLButtonElement>('#mute'), wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
/** はじめに一度だけ流れるオープニング。どこを押してもとばせる */
const film = new Opening(key, $<HTMLCanvasElement>('#film'), matchMedia('(prefers-reduced-motion: reduce)').matches)
key.addEventListener('click', (e) => { if (key.classList.contains('rolling')) { e.stopPropagation(); film.skip() } }, true)
addEventListener('keydown', (e) => { if (!film.over && !e.repeat && ['Escape', 'Enter', 'Space'].includes(e.code)) { e.preventDefault(); film.skip() } })
let ready: (g: Game) => void = () => {}, busy = false
const game = new Promise<Game>((r) => { ready = r })
const hear = (on: boolean) => { sound.mute(!on); mute.setAttribute('aria-pressed', String(!on)); mute.setAttribute('aria-label', on ? '音を消す' : '音を出す') }
mute.addEventListener('click', () => hear(!sound.on))
go.addEventListener('click', () => {
  if (busy) return; busy = true; sound.home(); go.classList.add('hold')
  void (async () => { const g = await game; g.veil = false; go.classList.remove('hold'); key.classList.toggle('calm', g.calm); key.classList.add('go'); await wait(2000); g.begin(sound.on); key.classList.add('out'); await wait(1000); key.classList.add('off'); film.stop() })()
})
const passed = () => { void game.then((g) => g.enter()) }
$('#skip').addEventListener('click', passed); addEventListener('keydown', (e) => { if (document.body.dataset.s === 'intro' && !e.repeat && ['Escape', 'Enter', 'Space'].includes(e.code)) { e.preventDefault(); passed() } })
const talk = $('#talk'), next = () => { void game.then((g) => g.tap()) }
talk.addEventListener('click', (e) => { if (!(e.target as HTMLElement).closest('button')) next() }); $('#verse').addEventListener('click', next)
document.querySelectorAll('#sAsk button').forEach((b, k) => b.addEventListener('click', () => { void game.then((g) => g.choose(k)) }))
addEventListener('keydown', (e) => { const s = document.body.dataset.s; if (e.repeat || (s !== 'talk' && s !== 'verse')) return; const k = ['Digit1', 'Digit2'].indexOf(e.code); if (s === 'talk' && k >= 0 && talk.classList.contains('pick')) void game.then((g) => g.choose(k)); else if (['Enter', 'Space', 'KeyE'].includes(e.code) && !(e.target as HTMLElement).closest?.('button')) { e.preventDefault(); next() } })
/** 応援の入口。設定画の商用利用を確かめ、受け取り先が決まるまでは空のまま（空なら出ない） */
const SUPPORT = ''
if (SUPPORT) { const a = $<HTMLAnchorElement>('#aid'); a.href = SUPPORT; a.hidden = false }
const label = () => { go.textContent = save.done.length && save.done.length < 8 ? 'つづきから' : 'はじめる' }; label()
const title = (g: Game) => { label(); busy = false; key.classList.remove('go', 'out', 'off', 'calm'); film.resume(); hear(sound.on); g.veil = true; sound.hush(); g.home() }
go.disabled = mute.disabled = false
const boot = async () => {
  const me = chosen().id, near = [loadPerson(partner().id), loadPerson(me)].map((p) => p.catch((e: unknown) => { console.warn(e) }))
  const debug = new URLSearchParams(location.search).has('debug'); if (debug) { key.className = 'off'; film.skip() } else void film.play()
  // 読みこみは流れているあいだに。重い組み立ては、終わってから
  const [ph] = await Promise.all([Physics.create(), loadArt(), ...near]); await film.end; const g = new Game(ph, $<HTMLCanvasElement>('#view'))
  await g.open1(debug); void (async () => { for (const c of [...CAST, ...MATES]) await loadPerson(c.id).catch(() => {}) })()
  const tap = (s: string, f: () => void) => document.querySelectorAll<HTMLElement>(s).forEach((b) => b.addEventListener('click', f))
  tap('#kGo', () => { if (free(at)) { keep(free(g.pal.mate) ? { who: at.id, mate: g.pal.mate.id } : { who: at.id }); g.start(g.snd.on) } }); tap('#kBack', () => title(g)); tap('.retry:not(.sure)', () => g.start(g.snd.on, true)); tap('#again', () => g.again()); tap('.pick', () => { g.snd.pause(false); g.input.enabled = false; g.pick(); list() })
  // 取り消せない操作は、二度押しで確かめる
  const sure = (s: string, ask: string, f: () => void) => { const b = $(s), t = b.textContent!; let n = 0; b.addEventListener('click', () => { if (b.textContent === ask) { clearTimeout(n); b.textContent = t; f() } else { b.textContent = ask; n = window.setTimeout(() => { b.textContent = t }, 4000) } }) }
  sure('.retry.sure', '本当にはじめから？', () => { g.snd.pause(false); g.start(g.snd.on, true) }); sure('#kWipe', '本当に消す？　もう一度押す', () => { forget(); g.show(chosen()); at = chosen(); list() })
  // 人物の一覧
  let at = chosen(); g.onWear = (c) => { $('#bAttack').textContent = c.key }; g.onWear(g.player.cast)
  const art = import.meta.glob<string>('./faces/*.webp', { eager: true, query: '?url', import: 'default' }), pic = (id: string) => { const m = document.createElement('img'); m.src = art[`./faces/${id}.webp`] ?? ''; m.alt = ''; m.draggable = false; return m }
  const card = (c: { id: string; name: string }, ok: boolean, on: boolean, sub: string, f: () => void) => { const b = document.createElement('button'), n = document.createElement('b'), r = document.createElement('span'); n.textContent = ok ? c.name : '？？？'; r.textContent = ok ? sub : 'lock' in c && c.lock ? (c as { lock: { hint: string } }).lock.hint.replace(/「.*$/, 'で会える') : 'まだ会えない'; b.append(pic(c.id), n, r); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(on)); b.classList.toggle('lock', !ok); b.addEventListener('click', f); return b }
  /** 人物八人と相棒二匹の一覧。まだ会えない者は影で出し、選ぶと会い方がわかる */
  let say: (typeof CAST)[number] | (typeof MATES)[number] | null = null
  const list = (told?: typeof say) => {
    at = g.player.cast; say = told ?? at; const o = $('#kList'), q = $('#kMate'), me = say; o.textContent = q.textContent = ''
    const head = (t: string) => { const e = document.createElement('p'); e.textContent = t; return e }, now = CAST.filter((c) => free(c)), yet = CAST.filter((c) => !free(c)), row = [...now, ...yet]; o.append(head('いま歩ける人'))
    for (const c of row) { if (c === yet[0]) o.append(head('物語のなかで会える人')); o.append(card(c, free(c), c === at, c.role, () => { g.snd.play('ui'); if (c !== at) g.show(c); list(c); (o.querySelectorAll('button')[row.indexOf(c)] as HTMLElement).focus({ preventScroll: true }) })) }
    for (const m of MATES) q.append(card(m, free(m), m === g.pal.mate, m === MATES[0] ? '相棒　足どめ' : '相棒　癒やし', () => { g.snd.play('ui'); g.pal.wear(m); list(m); (q.children[MATES.indexOf(m)] as HTMLElement).focus({ preventScroll: true }) }))
    const ok = free(me); $('#kName').textContent = ok ? me.name : '？？？'; $('#kHint').textContent = ok ? me.line : `${me.lock!.hint}。${me.lock!.now()}`; $('#kHint').classList.toggle('lock', !ok); const d = $('#kMark'); d.textContent = ''
    if (ok && 'mark' in me) (['速さ', '強さ', '広さ', '癒やし', '守り'] as const).forEach((t, i) => { const a = document.createElement('dt'), b = document.createElement('dd'), v = (me.mark as number[])[i]; a.textContent = t; b.setAttribute('aria-label', `5のうち${v}`); b.style.setProperty('--v', String(v)); d.append(a, b) })
    const go = $('#kGo') as HTMLButtonElement; go.disabled = !free(at) || !free(g.pal.mate); go.textContent = go.disabled ? 'まだ会えない' : 'この組で行く'
  }
  const ACTS = ['待つ', '歩く', '走る', 'ほどく', '聞く', '見送る', '振り返る'], see = $('#kAct'), seen = () => { see.textContent = `動き：${g.motion}` }; see.addEventListener('click', () => { g.snd.play('ui'); g.move(ACTS[(ACTS.indexOf(g.motion) + 1) % ACTS.length]); seen() }); tap('.pick', seen); seen()
  tap('#bPause,#resume', () => g.pause()); tap('.home', () => { g.snd.pause(false); g.input.enabled = false; title(g) })
  g.input.bind($('#bAttack'), 'attack'); g.input.bind($('#bDodge'), 'dodge'); g.input.bind($('#bGuard'), 'guard'); g.input.bind($('#bSpecial'), 'special'); g.input.bind($('#bPal'), 'pal')
  new Chat(g)
  const snd = $<HTMLInputElement>('#oSound'), calm = $<HTMLInputElement>('#oCalm'), sens = $<HTMLInputElement>('#oSens'), qual = $<HTMLSelectElement>('#oQual'); calm.checked = g.calm
  snd.addEventListener('change', () => { g.snd.start(); g.snd.mute(!snd.checked) }); calm.addEventListener('change', () => { g.calm = calm.checked }); sens.addEventListener('input', () => { g.input.sens = Number(sens.value) }); qual.addEventListener('change', () => { g.gov.auto = qual.value === 'auto'; if (!g.gov.auto) g.gov.set(Number(qual.value)) }); $('#bPause').addEventListener('click', () => { snd.checked = g.snd.on; $('#fps').textContent = `いま毎秒 ${Math.round(g.gov.fps)} 回　画質 ${g.gov.tier + 1}/6` })
  // 音の大きさは端末に覚える
  const mus = $<HTMLInputElement>('#oMus'), top = $<HTMLInputElement>('#kVol'), se = $<HTMLInputElement>('#oSe'), VOL = 'vasuto-3d-vol'; try { const v = JSON.parse(localStorage.getItem(VOL) ?? 'null') as number[] | null; if (Array.isArray(v) && v.every((n) => n >= 0 && n <= 1) && v.length === 2) sound.level(v[0], v[1]) } catch { /* 覚えられなくても鳴る */ }
  const same = () => { mus.value = top.value = String(sound.music); se.value = String(sound.se) }; same(); top.addEventListener('input', () => { mus.value = top.value }); for (const e of [mus, se, top]) e.addEventListener('input', () => { sound.level(Number(mus.value), Number(se.value)); top.value = mus.value; try { localStorage.setItem(VOL, JSON.stringify([sound.music, sound.se])) } catch { /* 続ける */ } })
  document.body.classList.toggle('touch', g.input.touch); addEventListener('pointerdown', (e) => document.body.classList.toggle('touch', e.pointerType !== 'mouse'), true)
  if (debug) Object.assign(window, { game: g, film })
  else { const loop = (t: number) => { g.frame(t); requestAnimationFrame(loop) }; requestAnimationFrame(loop) }
  g.veil = !debug; g.hud.screen('title'); ready(g)
}
boot().catch((e: unknown) => { console.error(e); fail('この端末では3Dの画面を用意できませんでした。ブラウザを新しくするか、別の端末で開いてください。') })
