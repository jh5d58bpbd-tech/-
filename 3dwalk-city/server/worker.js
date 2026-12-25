// 友達の部屋の通信サーバー（Cloudflare Workers + Durable Object 1つ、部屋も1つ）
// ・部屋主（OWNER_KEY を知る人）が1回きりの招待を出し、使った人だけが入れる。6人まで
// ・位置・名前・姿はメモリの中で中継するだけで、保存も記録もしない。チャットは暗号のまま渡すだけで、読めない
// ・保存するのは、参加の鍵を変換した値と、招待の期限だけ
import { DurableObject } from 'cloudflare:workers';

const MAX = 6, INVITE_MS = 24 * 3600e3, W = [-250, -285, 235, 245], CELL_STAY = 45000;
const OPT = [4, 4, 6, 3, 8, 5, 3, 6, 4], ACT = [1, 6, 12], LIVE_MS = 3 * 3600e3 + 3e5; // friends.js の選択肢の数と合わせる
const HEAD = {
  'Content-Security-Policy': "default-src 'none'; script-src 'self' https://cdnjs.cloudflare.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'Permissions-Policy': 'geolocation=(self), camera=(), microphone=()', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex, nofollow'};
const json = (o, s = 200) => Response.json(o, {status: s, headers: {'Cache-Control': 'no-store', ...HEAD}});

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname.startsWith('/api/')) {
      const o = req.headers.get('Origin');
      if (o ? o !== u.origin : req.method !== 'GET' || req.headers.get('Upgrade')) return json({e: 'origin'}, 403); // よそのページからは使わせない
      return env.ROOM.get(env.ROOM.idFromName('room')).fetch(req);
    }
    const r = await env.ASSETS.fetch(req), h = new Headers(r.headers); for (const k in HEAD) h.set(k, HEAD[k]);
    return new Response(r.body, {status: r.status, headers: h});
  },
};

const rand = n => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(n)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
const sha = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
const num = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : null;
const int = (v, n) => Number.isInteger(v) && v >= 0 && v < n;
// 届いた内容から、決めた項目だけを作り直す。知らない項目や文章は中継しない
function clean(d) {
  if (!d || typeof d !== 'object') return null;
  const b = d.b === 0 ? 0 : 1; let x = num(d.x, W[0], W[2]), z = num(d.z, W[1], W[3]); if (x === null || z === null) return null;
  if (b) { x = Math.round(x); z = Math.round(z); }
  const n = (typeof d.n === 'string' ? d.n.slice(0, 64) : '').normalize('NFKC').replace(/[\p{C}\p{Z}\/.:@<>]/gu, '').slice(0, 8) || '友達';
  const act = Array.isArray(d.act) && int(d.act[0], 3) && int(d.act[1], ACT[d.act[0]]) && int(d.act[2], 1e9) ? d.act.slice(0, 3) : null;
  const l = Array.isArray(d.l) && int(d.l[0], 20) && int(d.l[1], 6) && num(d.l[2], 0, 1e14) && d.l[2] > Date.now() && d.l[2] < Date.now() + LIVE_MS ? d.l.slice(0, 3) : null; // ライブのお知らせ：場所の番号、内容の番号、終わる時刻
  // チャット：2人の間で暗号化したものを、形と長さだけ確かめて渡す。ここでは読めず、保存もしない
  const tag = t => typeof t === 'string' && /^[\w-]{22}$/.test(t), k = typeof d.k === 'string' && /^[\w-]{87}$/.test(d.k) ? d.k : null, more = !k ? {} : {k, p: Array.isArray(d.p) ? d.p.slice(0, 12).filter(tag) : [], i: Array.isArray(d.i) ? d.i.slice(0, 12).filter(tag) : [],
    g: Array.isArray(d.g) && Number.isSafeInteger(d.g[0]) && tag(d.g[1]) && int(d.g[2], 3) && int(d.g[3], ACT[d.g[2]]) ? d.g.slice(0, 4) : null, // 1人にだけ向けたスタンプと定型文（番号）
    c: Array.isArray(d.c) ? d.c.slice(-3).filter(m => Array.isArray(m) && Number.isSafeInteger(m[0]) && m[0] > 0 && tag(m[1]) && typeof m[2] === 'string' && /^[\w-]{16}\.[\w-]{22,680}$/.test(m[2])).map(m => m.slice(0, 3)) : []};
  // お店チェックイン：友達ごとの暗号（店の番号と終わる時刻）。長さはいつも同じで、ここでは読めない
  if (k && Array.isArray(d.q)) { const q = d.q.slice(0, 6).filter(m => Array.isArray(m) && Number.isSafeInteger(m[0]) && m[0] > 0 && tag(m[1]) && typeof m[2] === 'string' && /^[\w-]{16}\.[\w-]{86}$/.test(m[2])).map(m => m.slice(0, 3)); if (q.length) more.q = q; }
  if (Array.isArray(d.m) && int(d.m[0], 3) && d.m[0] && int(d.m[1], 65536) && int(d.m[2], 5) && int(d.m[3], 1e10)) more.m = d.m.slice(0, 4); // 灯りの輪：相手の種類・相手の番号・色・時刻（番号だけ）
  if (d.s === 1) more.s = 1; // 妖の裏側にいる（番号だけ。場所は上の x・z と同じ粗さ）
  if (Array.isArray(d.w) && int(d.w[0], 4) && d.w[0] && int(d.w[1], 6)) more.w = [d.w[0], d.w[1], ...d.w.slice(2, 5).filter(v => int(v, 20))]; // 仕事の声かけ：状態・エリア・できる仕事（番号だけ）
  if (Array.isArray(d.u) && int(d.u[0], 3) && d.u[0] && int(d.u[1], 65536) && int(d.u[2], 65536) && int(d.u[3], 1e9)) more.u = d.u.slice(0, 4); // 二人遊び：遊びの番号、マスの並びか回数、点
  if (Array.isArray(d.e)) { const e = d.e.slice(0, 5).filter(v => int(v, 200)); if (e.length) more.e = e; } // 参加するイベントの番号
  if (Array.isArray(d.o) && int(d.o[0], 3) && d.o[0] && int(d.o[1], 8) && int(d.o[2], 5) && int(d.o[3], 5) && int(d.o[4], 1e10)) more.o = d.o.slice(0, 5); // DJ役：役、テンポ・灯り・盛り上がりの番号、始めた時刻
  if (Array.isArray(d.r) && int(d.r[0], 1e9) && int(d.r[1], 6) && int(d.r[2], 6) && int(d.r[3], 40) && int(d.r[4], 6) && int(d.r[5], 1e8) && int(d.r[6], 121)) more.r = d.r.slice(0, 7); // 友達のイベント：言葉・場所・内容の番号、始まりと長さ（分）
  if (Array.isArray(d.t)) { const t = d.t.slice(0, 3).filter(v => int(v, 1e9)); if (t.length) more.t = t; } // 行くと答えた、友達のイベントの番号
  const f = Array.isArray(d.f) ? d.f.slice(0, 5).filter(v => int(v, 30)) : []; // プロフィール（選択肢の番号だけ）
  return {v: 1, f, ...more, l, n, a: OPT.map((m, i) => Array.isArray(d.a) && int(d.a[i], m) ? d.a[i] : 0), x, z, y: b ? 0 : num(d.y, -1e4, 1e4) ?? 0, b, act};
}

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.live = new Map(); this.bad = []; this.timer = null; // live: 接続中の人（メモリだけ）
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS members(id TEXT PRIMARY KEY, hash TEXT UNIQUE, host INTEGER); CREATE TABLE IF NOT EXISTS invites(hash TEXT PRIMARY KEY, exp INTEGER)');
  }
  q(s, ...a) { return this.ctx.storage.sql.exec(s, ...a).toArray(); }
  async who(token) { return typeof token === 'string' && token.length < 100 ? this.q('SELECT id, host FROM members WHERE hash = ?', await sha(token))[0] : undefined; }
  async add(host) { const token = rand(32), id = rand(9); this.q('INSERT INTO members VALUES(?,?,?)', id, await sha(token), host); return json({token, id, host: !!host}); }
  // 間違った鍵が続いたら10分止める（総当たりを防ぐ）
  locked() { const t = Date.now() - 6e5; this.bad = this.bad.filter(v => v > t); return this.bad.length >= 20; }

  async fetch(req) {
    const path = new URL(req.url).pathname.slice(5), M = req.method;
    if (path === 'hello') return json({app: 'nagarekawa-walk', ready: (this.env.OWNER_KEY || '').length >= 12});
    if (path === 'ws' && req.headers.get('Upgrade') === 'websocket') return this.socket();
    if (M !== 'POST') return json({e: 'not_found'}, 404);
    const raw = await req.text(); let b; try { if (raw.length > 1000) throw 0; b = JSON.parse(raw) || {}; } catch (e) { return json({e: 'bad'}, 400); }
    if (path === 'host') {
      if ((this.env.OWNER_KEY || '').length < 12) return json({e: 'no_key'}, 503); if (this.locked()) return json({e: 'wait'}, 429);
      if (typeof b.key !== 'string' || await sha(b.key.trim()) !== await sha(this.env.OWNER_KEY.trim())) { this.bad.push(Date.now()); return json({e: 'key'}, 403); }
      for (const m of this.q('SELECT id FROM members WHERE host = 1')) this.kick(m.id); return this.add(1); // 部屋主は常に1台
    }
    if (path === 'join') {
      if (this.locked()) return json({e: 'wait'}, 429); const h = await sha(String(b.code || '')), now = Date.now();
      const row = this.q('DELETE FROM invites WHERE hash = ? AND exp > ? RETURNING hash', h, now)[0]; if (!row) { this.bad.push(now); return json({e: 'invite'}, 403); }
      if (this.q('SELECT count(*) n FROM members WHERE host = 0')[0].n >= MAX - 1) return json({e: 'full'}, 409); return this.add(0);
    }
    const me = await this.who(b.token); if (!me) return json({e: 'member'}, 401);
    if (path === 'me') return json({id: me.id, host: !!me.host});
    if (path === 'quit') { this.kick(me.id); return json({ok: 1}); }
    if (!me.host) return json({e: 'host_only'}, 403);
    this.q('DELETE FROM invites WHERE exp <= ?', Date.now());
    if (path === 'invite') { const n = this.q('SELECT (SELECT count(*) FROM members WHERE host = 0) + (SELECT count(*) FROM invites) n')[0].n; if (n >= MAX - 1) return json({e: 'full'}, 409); const code = rand(24); this.q('INSERT INTO invites VALUES(?,?)', await sha(code), Date.now() + INVITE_MS); return json({code}); }
    if (path === 'list') return json({members: this.q('SELECT id FROM members WHERE host = 0').map(m => ({id: m.id, n: [...this.live.values()].find(c => c.id === m.id)?.d?.n || null})), invites: this.q('SELECT count(*) n FROM invites')[0].n});
    if (path === 'kick') { if (b.id !== me.id) this.kick(String(b.id)); return json({ok: 1}); }
    if (path === 'uninvite') { this.q('DELETE FROM invites'); return json({ok: 1}); }
    return json({e: 'not_found'}, 404);
  }
  kick(id) { this.q('DELETE FROM members WHERE id = ?', id); for (const [ws, c] of this.live) if (c.id === id) { this.drop(ws, 4001); } }
  drop(ws, code = 1000) { if (this.live.delete(ws)) this.tell(); try { ws.close(code); } catch (e) {} }

  socket() {
    if (this.live.size >= MAX * 3) return json({e: 'busy'}, 429);
    const [client, ws] = Object.values(new WebSocketPair()); ws.accept(); const c = {id: null, d: null, hide: new Set(), n: 0, t: Date.now()}; this.live.set(ws, c);
    const late = setTimeout(() => { if (!c.id) this.drop(ws, 4003); }, 8000), bye = () => { clearTimeout(late); this.drop(ws); };
    ws.addEventListener('close', bye); ws.addEventListener('error', bye);
    ws.addEventListener('message', async e => {
      const now = Date.now(); if (now - c.t > 1000) { c.t = now; c.n = 0; } if (typeof e.data !== 'string' || e.data.length > 6000 || ++c.n > 25) return this.drop(ws, 4008);
      let m; try { m = JSON.parse(e.data); } catch (x) { return this.drop(ws, 4000); }
      if (!c.id) { const w = m?.t === 'in' && !c.wait ? (c.wait = true, await this.who(m.token)) : null; if (!w || !this.live.has(ws)) return this.drop(ws, 4001);
        for (const [o, k] of this.live) if (k.id === w.id && o !== ws) this.drop(o, 4002); c.id = w.id; clearTimeout(late); ws.send(JSON.stringify({t: 'in', id: w.id})); return this.tell(); } // 同じ人は最後の1画面だけ
      if (m?.t === 'p') { const d = clean(m.d); if (!d) return;
        // ぼかした位置は、サーバー側でも45秒に1回しか変えさせない（遠くへの移動は除く）
        if (d.b && c.d?.b && (d.x !== c.d.x || d.z !== c.d.z)) { if (now - c.move < CELL_STAY - 1000 && Math.hypot(d.x - c.d.x, d.z - c.d.z) < 100) { d.x = c.d.x; d.z = c.d.z; } else c.move = now; } else if (d.b && !c.d?.b) c.move = now;
        c.d = d; this.tell(); }
      if (m?.t === 'h' && Array.isArray(m.ids)) { c.hide = new Set(m.ids.filter(i => typeof i === 'string').slice(0, 50)); this.tell(); }
    });
    return new Response(null, {status: 101, webSocket: client});
  }
  // 変化をまとめて最大毎秒5回送る。ブロックは双方向に、サーバーで止める
  tell() { this.timer ??= setTimeout(() => { this.timer = null; for (const [ws, c] of this.live) { if (!c.id) continue; const list = []; for (const k of this.live.values()) if (k.id && k.d && !c.hide.has(k.id) && !k.hide.has(c.id)) list.push({id: k.id, d: k.d}); try { ws.send(JSON.stringify({t: 'all', list})); } catch (e) { this.drop(ws); } } }, 200); }
}
