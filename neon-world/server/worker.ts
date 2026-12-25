/**
 * NEON KAGURA の会話サーバー（Cloudflare Workers ＋ Durable Objects、無料の枠で動く作り）。
 * ふつうの会話は保存せず、同じ輪にいる人へ渡すだけ。残すのは、通報された一通と、送信停止の期限だけ。
 * まだどこにも置いていない。置き方と費用は server/README.md。
 */
import { DurableObject } from 'cloudflare:workers'
import { LIMIT, check, flat } from '../src/net/rules'
import type { Down, Msg, Up } from '../src/net/rules'

type Env = { HALL: DurableObjectNamespace<Hall>; ASSETS?: Fetcher; ADMIN_KEY?: string }
type Seat = { who: string; room: number; name: number; last: number; prev: string }
const MIN = 60_000, DAY = 86_400_000
const same = (a: string, b: string) => { let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i % (b.length || 1)); return d === 0 }

export default {
  async fetch(q: Request, env: Env): Promise<Response> {
    const u = new URL(q.url), hall = () => env.HALL.get(env.HALL.idFromName('hall'))
    if (u.pathname === '/chat') { if (q.headers.get('Upgrade') !== 'websocket') return new Response('websocket only', { status: 426 }); if (q.headers.get('Origin') !== u.origin) return new Response('forbidden', { status: 403 }); return hall().fetch(q) }
    if (u.pathname === '/admin/reports') { const k = q.headers.get('Authorization') ?? ''; if (!env.ADMIN_KEY || env.ADMIN_KEY.length < 24 || !same(k, `Bearer ${env.ADMIN_KEY}`)) return new Response('forbidden', { status: 403 }); return Response.json(await hall().reports(), { headers: { 'Cache-Control': 'no-store' } }) }
    return env.ASSETS ? env.ASSETS.fetch(q) : new Response('not found', { status: 404 })
  },
} satisfies ExportedHandler<Env>

export class Hall extends DurableObject<Env> {
  private key!: CryptoKey
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env); void ctx.blockConcurrencyWhile(async () => {
      ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS strike(who TEXT, at INTEGER); CREATE TABLE IF NOT EXISTS mute(who TEXT PRIMARY KEY, until INTEGER, level INTEGER, keep INTEGER); CREATE TABLE IF NOT EXISTS flag(target TEXT, by_ TEXT, at INTEGER, PRIMARY KEY(target, by_)); CREATE TABLE IF NOT EXISTS report(id TEXT PRIMARY KEY, kind TEXT, text TEXT, who TEXT, sent INTEGER, at INTEGER, n INTEGER)')
      let raw = await ctx.storage.get<ArrayBuffer>('key'); if (!raw) { raw = crypto.getRandomValues(new Uint8Array(32)).buffer; await ctx.storage.put('key', raw) } this.key = await crypto.subtle.importKey('raw', raw, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
    })
  }
  private async sign(s: string, n = 32) { const b = new Uint8Array(await crypto.subtle.sign('HMAC', this.key, new TextEncoder().encode(s))); return [...b].map((x) => x.toString(16).padStart(2, '0')).join('').slice(0, n) }
  private send(w: WebSocket, d: Down) { try { w.send(JSON.stringify(d)) } catch { /* 切れた相手には送らない */ } }
  private seats() { return this.ctx.getWebSockets().filter((w) => w.readyState === 1).map((w) => ({ w, s: w.deserializeAttachment() as Seat })).filter((e) => e.s) }
  private count(room: number) { const l = this.seats().filter((e) => e.s.room === room); l.forEach((e) => this.send(e.w, { t: 'n', n: l.length })) }
  private muted(who: string) { const r = this.ctx.storage.sql.exec<{ until: number }>('SELECT until FROM mute WHERE who=?', who).toArray()[0]; return r && r.until > Date.now() ? r.until : 0 }
  /** くり返すほど長く止める。10分 → 1時間 → 1日 */
  private hush(who: string) { const now = Date.now(), r = this.ctx.storage.sql.exec<{ level: number; keep: number }>('SELECT level, keep FROM mute WHERE who=?', who).toArray()[0], lv = r && r.keep > now ? Math.min(2, r.level + 1) : 0, until = now + LIMIT.muteMin[lv] * MIN; this.ctx.storage.sql.exec('INSERT OR REPLACE INTO mute VALUES(?,?,?,?)', who, until, lv, now + DAY); this.ctx.storage.sql.exec('DELETE FROM strike WHERE who=?', who); void this.tidy(); for (const e of this.seats()) if (e.s.who === who) this.send(e.w, { t: 'no', why: 'mute', until }); return until }

  async fetch(q: Request) {
    const all = this.seats(), ip = q.headers.get('CF-Connecting-IP') ?? 'local'
    // 接続元は、日ごとに変わる読めない印に置きかえる。元の番号は残さない
    const who = await this.sign(`${new Date().toISOString().slice(0, 10)}|${ip}`, 16); if (all.length >= 200 || all.filter((e) => e.s.who === who).length >= 4) return new Response('full', { status: 503 })
    let room = 0; while (all.filter((e) => e.s.room === room).length >= LIMIT.room) room++
    const { 0: a, 1: b } = new WebSocketPair(); this.ctx.acceptWebSocket(b); b.serializeAttachment({ who, room, name: Math.floor(Math.random() * 144), last: 0, prev: '' } satisfies Seat); this.send(b, { t: 'hello', who, n: 1, mute: this.muted(who) }); this.count(room); return new Response(null, { status: 101, webSocket: a })
  }
  async webSocketMessage(w: WebSocket, raw: string | ArrayBuffer) {
    if (typeof raw !== 'string' || raw.length > 1200) return w.close(1009, 'too big'); let m: Up; try { m = JSON.parse(raw) as Up } catch { return } if (!m || typeof m !== 'object') return
    const s = w.deserializeAttachment() as Seat, now = Date.now(), sql = this.ctx.storage.sql
    if (m.t === 'name') { if (Number.isInteger(m.name) && m.name >= 0 && m.name < 144) { s.name = m.name; w.serializeAttachment(s) } return }
    if (m.t === 'report') {
      const r = m.msg; if (!r || [r.id, r.who, r.text, r.sig].some((x) => typeof x !== 'string') || !Number.isInteger(r.at) || !['abuse', 'meet', 'personal', 'other'].includes(m.kind)) return
      // 印が合う＝本当にここを通った文だけを受けつける。作り話で人を止められないようにする
      if (r.who === s.who || now - r.at > DAY || !same(await this.sign(`${r.id}|${r.who}|${r.at}|${r.text}`), r.sig)) return
      const known = sql.exec('SELECT 1 FROM flag WHERE target=? AND by_=? AND at>?', r.who, s.who, now - DAY).toArray().length > 0; if (sql.exec<{ c: number }>('SELECT COUNT(*) c FROM flag WHERE by_=? AND at>?', s.who, now - DAY).one().c >= 20) return this.send(w, { t: 'thanks' })
      sql.exec('INSERT INTO report VALUES(?,?,?,?,?,?,1) ON CONFLICT(id) DO UPDATE SET n=n+1', r.id, m.kind, r.text, r.who, r.at, now); if (!known) { sql.exec('INSERT OR REPLACE INTO flag VALUES(?,?,?)', r.who, s.who, now); if (sql.exec<{ c: number }>('SELECT COUNT(*) c FROM flag WHERE target=? AND at>?', r.who, now - DAY).one().c >= LIMIT.reporters && !this.muted(r.who)) this.hush(r.who) } void this.tidy(); return this.send(w, { t: 'thanks' })
    }
    if (m.t !== 'say' || typeof m.text !== 'string') return
    const until = this.muted(s.who); if (until) return this.send(w, { t: 'no', why: 'mute', until }); if (now - s.last < LIMIT.gapMs) return this.send(w, { t: 'no', why: 'fast' }); s.last = now; w.serializeAttachment(s); if ([...m.text].length > LIMIT.chars) return this.send(w, { t: 'no', why: 'long' })
    const v = check(m.text); if (!v.ok) { if (!v.strike) return this.send(w, { t: 'no', why: v.why }); sql.exec('INSERT INTO strike VALUES(?,?)', s.who, now); const c = sql.exec<{ c: number }>('SELECT COUNT(*) c FROM strike WHERE who=? AND at>?', s.who, now - LIMIT.windowMin * MIN).one().c; if (c >= LIMIT.strikes) { this.hush(s.who); return } void this.tidy(); return this.send(w, { t: 'no', why: v.why, left: LIMIT.strikes - c }) }
    const k = await this.sign(flat(v.text), 8); if (k === s.prev) return this.send(w, { t: 'no', why: 'same' }); s.prev = k; w.serializeAttachment(s)
    const id = crypto.randomUUID(), msg: Msg = { id, who: s.who, name: s.name, text: v.text, at: now, sig: await this.sign(`${id}|${s.who}|${now}|${v.text}`) }; for (const e of this.seats()) if (e.s.room === s.room) this.send(e.w, { t: 'msg', msg })
  }
  webSocketClose(w: WebSocket) { const s = w.deserializeAttachment() as Seat | null; try { w.close() } catch { /* もう閉じている */ } if (s) this.count(s.room) }
  webSocketError(w: WebSocket) { this.webSocketClose(w) }
  /** 期限の過ぎた記録を消す見まわり */
  private async tidy() { if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + 6 * 60 * MIN) }
  async alarm() { const n = Date.now(), sql = this.ctx.storage.sql; sql.exec('DELETE FROM strike WHERE at<?', n - LIMIT.windowMin * MIN); sql.exec('DELETE FROM mute WHERE keep<? AND until<?', n, n); sql.exec('DELETE FROM flag WHERE at<?', n - DAY); sql.exec('DELETE FROM report WHERE at<?', n - LIMIT.reportDays * DAY); if (['strike', 'mute', 'flag', 'report'].some((t) => sql.exec(`SELECT 1 FROM ${t} LIMIT 1`).toArray().length)) await this.ctx.storage.setAlarm(n + 6 * 60 * MIN) }
  reports() { return this.ctx.storage.sql.exec('SELECT kind, text, who, sent, at, n FROM report ORDER BY at DESC LIMIT 200').toArray() }
}
