import type { Game } from '../game/game'
import { LIMIT, WHY, check, flat, named } from '../net/rules'
import type { Down, Msg, Up } from '../net/rules'

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
/** npm run build:net で作ったときだけ、同じ場所の会話サーバーへつなぐ */
const NET = import.meta.env.MODE === 'net', HIDE = 'neon-kagura-hide'
const el = (tag: string, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e }

/** 自由に打てる会話。開いているあいだ、戦いは止まる */
export class Chat {
  private ws: WebSocket | null = null; private me = ''; private name = Math.floor(Math.random() * 144); private from = 'title'; private log = $('#cLog'); private field = $<HTMLInputElement>('#cText'); private hidden = new Set<string>(); private joined = false; private until = 0; private tries = 0; private last = { t: 0, s: '' }; private strikes: number[] = []; private level = 0; private feedT = 0
  constructor(private g: Game) {
    try { const h = JSON.parse(localStorage.getItem(HIDE) ?? '{}') as { d?: string; w?: string[] }; if (h.d === this.day) h.w?.forEach((w) => this.hidden.add(w)) } catch { /* 覚えられない環境でも使える */ }
    document.querySelectorAll('.talk').forEach((b) => b.addEventListener('click', () => this.open())); $('#cClose').addEventListener('click', () => this.close()); $('#cJoin').addEventListener('click', () => this.join()); $('#cName').addEventListener('click', () => { this.name = (this.name + 1 + Math.floor(Math.random() * 142)) % 144; this.who(); this.up({ t: 'name', name: this.name }) })
    $('#cForm').addEventListener('submit', (e) => { e.preventDefault(); this.say() }); this.field.maxLength = LIMIT.chars
    addEventListener('keydown', (e) => { const typing = (e.target as HTMLElement).closest?.('input,select'); if (e.code === 'Escape' && this.shown && (typing || g.state !== 'pause')) { this.close(); return } if (e.code === 'KeyT' && !typing && !e.repeat && g.state === 'play') { e.preventDefault(); this.open() } })
    $('#cWhere').textContent = NET ? `見られる人：いま同じ輪にいる最大${LIMIT.room}人。会話は保存しません。画面を閉じると消えます。通報された一通だけ、運営が確かめるため${LIMIT.reportDays}日残します。` : '見られる人：あなただけ。サーバーがまだないので、打った文はこの画面から外へ出ません。閉じると消えます。'; this.who()
  }
  private get day() { return new Date().toISOString().slice(0, 10) }
  private get shown() { return document.body.dataset.s === 'chat' }
  private who() { $('#cName b').textContent = named(this.name) }
  open() { if (this.shown) return; this.from = this.g.state === 'play' ? 'play' : (document.body.dataset.s ?? 'title'); if (this.g.state === 'play') this.g.pause(); this.g.hud.screen('chat'); $('#feed').textContent = ''; if (this.joined) this.field.focus({ preventScroll: true }) }
  close() { this.field.blur(); if (this.from === 'play' && this.g.state === 'pause') this.g.pause(); else this.g.hud.screen(this.from) }
  private join() { this.joined = true; $('#chat').classList.add('in'); this.field.focus({ preventScroll: true }); if (NET) this.link(); else { this.count(1); this.status('お試し中'); const m = (i: number, who: string, text: string): Msg => ({ id: 'sample' + i, who, name: i * 17 + 5, text, at: Date.now(), sig: '' }); this.add(m(1, 'sample-a', '【見本】月がきれいですね'), false); this.add(m(2, 'sample-b', '【見本】右の「隠す」と「通報」を試せます'), false) } }
  private link() {
    this.status('つないでいます'); const w = (this.ws = new WebSocket(`${location.origin.replace(/^http/, 'ws')}/chat`)); w.onmessage = (e) => { try { this.down(JSON.parse(String(e.data)) as Down) } catch { /* 読めない知らせは捨てる */ } }
    w.onclose = () => { this.ws = null; this.count(0); this.status('切れました。つなぎ直しています'); setTimeout(() => this.link(), [2000, 5000, 15000, 30000][Math.min(3, this.tries++)]) }
  }
  private up(m: Up) { if (this.ws?.readyState === 1) { this.ws.send(JSON.stringify(m)); return true } return false }
  private down(d: Down) {
    if (d.t === 'hello') { this.tries = 0; this.me = d.who; this.until = d.mute; this.status('つながりました'); this.up({ t: 'name', name: this.name }) } else if (d.t === 'n') this.count(d.n)
    else if (d.t === 'msg') { this.add(d.msg, d.msg.who === this.me && d.msg.name === this.name) } else if (d.t === 'thanks') this.warn('通報を受けとりました。', false)
    else if (d.t === 'no') { if (d.until) { this.until = d.until; this.muted() } else this.warn(WHY[d.why] + (d.left ? `（あと${d.left}回で停止）` : '')) }
  }
  private count(n: number) { $('#cCount').textContent = n ? `${n}人` : '' }
  private status(t: string) { $('#cState').textContent = t }
  private warn(t: string, bad = true) { const e = $('#cWarn'); e.textContent = t; e.classList.toggle('bad', bad) }
  private muted() { const m = Math.ceil((this.until - Date.now()) / 60_000); if (m <= 0) return false; this.warn(`くり返しの注意か通報があったため、あと${m >= 60 ? `${Math.ceil(m / 60)}時間` : `${m}分`}送れません。`); return true }
  private say() {
    const v = check(this.field.value), now = Date.now(); if (this.muted()) return
    if (!v.ok) { // 端末でも先に確かめ、危ない文は外へ出さない。くり返しはサーバーが数える
      if (v.strike && NET) { this.up({ t: 'say', text: this.field.value }); return }
      let more = ''; if (v.strike) { this.strikes = this.strikes.filter((t) => now - t < LIMIT.windowMin * 60_000); this.strikes.push(now); const c = LIMIT.strikes - this.strikes.length; if (c <= 0) { this.until = now + LIMIT.muteMin[Math.min(2, this.level++)] * 60_000; this.strikes = []; this.muted(); return } more = `（あと${c}回で停止）` } this.warn(WHY[v.why] + more); return }
    if (now - this.last.t < LIMIT.gapMs) return this.warn(WHY.fast); if (flat(v.text) === this.last.s) return this.warn(WHY.same)
    if (NET) { if (!this.up({ t: 'say', text: v.text })) return this.warn('まだつながっていません。少し待って、もう一度送ってください。') } else this.add({ id: String(now), who: 'me', name: this.name, text: v.text, at: now, sig: '' }, true)
    this.last = { t: now, s: flat(v.text) }; this.field.value = ''; this.warn('', false)
  }
  /** 届いた文は必ず文字として置く。命令としては読まない */
  private add(m: Msg, mine: boolean) {
    if (this.hidden.has(m.who)) return; const li = el('li', mine ? 'mine' : ''), head = el('div', 'by'); li.dataset.who = m.who; head.append(el('b', '', named(m.name))); li.append(head, el('p', '', m.text))
    if (!mine) { const hide = el('button', '', '隠す'), rep = el('button', '', '通報'); hide.addEventListener('click', () => this.block(m.who)); rep.addEventListener('click', () => this.ask(li, m)); head.append(hide, rep) }
    this.log.append(li); while (this.log.children.length > 60) this.log.firstElementChild!.remove(); this.log.scrollTop = this.log.scrollHeight
    if (!mine && !this.shown && this.g.state === 'play') { const f = $('#feed'); f.append(el('p', '', `${named(m.name)}　${m.text}`)); while (f.children.length > 2) f.firstElementChild!.remove(); clearTimeout(this.feedT); this.feedT = window.setTimeout(() => { f.textContent = '' }, 6000) }
  }
  private block(who: string) { this.hidden.add(who); try { localStorage.setItem(HIDE, JSON.stringify({ d: this.day, w: [...this.hidden] })) } catch { /* 続ける */ } this.log.querySelectorAll<HTMLElement>('li').forEach((l) => { if (l.dataset.who === who) l.remove() }); this.warn('この人の文を、今日のあいだ隠します。', false) }
  private ask(li: HTMLElement, m: Msg) {
    if (li.querySelector('.why')) { li.querySelector('.why')!.remove(); return } const box = el('div', 'why'); for (const [k, t] of [['abuse', '傷つける言葉'], ['meet', '出会い目的'], ['personal', '個人情報'], ['other', 'その他']] as const) { const b = el('button', '', t); b.addEventListener('click', () => { const sent = NET ? this.up({ t: 'report', msg: m, kind: k }) : true; if (!sent) return this.warn('まだつながっていません。'); this.block(m.who); this.warn(NET ? '通報し、この人の文を隠しました。' : 'お試しなので送っていません。本番では運営に届き、この人の文が隠れます。', false) }); box.append(b) } li.append(box); this.log.scrollTop = this.log.scrollHeight }
}
