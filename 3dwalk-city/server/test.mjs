// 通信サーバーの検査。先に別の窓で  npx wrangler dev --var OWNER_KEY:test-owner-key-123  を動かしておく
const B = process.argv[2] || 'http://localhost:8787', KEY = 'test-owner-key-123'; let bad = 0;
const ok = (n, v) => { console.log(v ? 'ok  ' : 'NG  ', n); if (!v) bad++; }, wait = t => new Promise(r => setTimeout(r, t));
const api = async (p, b = {}, o = B) => { const r = await fetch(`${B}/api/${p}`, {method: 'POST', headers: {Origin: o}, body: JSON.stringify(b)}); return {s: r.status, ...(await r.json())}; };
const conn = token => new Promise((res, rej) => { const w = new WebSocket(B.replace('http', 'ws') + '/api/ws', {headers: {Origin: B}}), c = {w, list: [], code: 0, id: null}; c.p = d => w.send(JSON.stringify({t: 'p', d})); w.onopen = () => { w.send(JSON.stringify({t: 'in', token})); res(c); }; w.onmessage = e => { const m = JSON.parse(e.data); if (m.t === 'in') c.id = m.id; else c.list = m.list; }; w.onclose = e => { c.code = e.code; }; w.onerror = rej; });
const pos = (x, z, b = 0, more = {}) => ({n: 'テスト', a: [0, 0, 0, 0, 0, 0, 0, 0, 0], x, z, y: 10, b, act: null, ...more});

ok('よそのページからは拒否', (await api('host', {key: KEY}, 'https://evil.example')).s === 403);
ok('鍵違いは拒否', (await api('host', {key: 'x'})).s === 403);
const h = await api('host', {key: KEY}); ok('部屋主になれる', h.host === true);
ok('招待なしは拒否', (await api('join', {code: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'})).s === 403);
const codes = []; for (let i = 0; i < 5; i++) codes.push((await api('invite', {token: h.token})).code);
ok('6件目の招待は出せない', (await api('invite', {token: h.token})).s === 409);
const f = []; for (const c of codes) f.push(await api('join', {code: c})); ok('5人が入れる', f.every(x => x.token));
ok('招待は1回だけ', (await api('join', {code: codes[0]})).s === 403);
ok('友達は招待を出せない', (await api('invite', {token: f[0].token})).s === 403);
const X = await conn('でたらめ'); await wait(400); ok('鍵のない接続は切る', X.code === 4001 && !X.list.length);
const H = await conn(h.token), A = await conn(f[0].token), C = await conn(f[1].token); await wait(300);
H.p(pos(1, 2)); A.p(pos(62.8, 6.6, 1, {lat: 34.39, lon: 132.46, acc: 5, msg: '自由文', n: 'ながいながい名前https://x', act: [2, '自由文', 1]})); C.p(pos(5, 5)); await wait(500);
const a = H.list.find(p => p.id === f[0].id); ok('3人が見える', H.list.length === 3);
ok('緯度経度・精度・自由文は中継しない', Object.keys(a.d).sort().join() === 'a,act,b,f,l,n,v,x,y,z' && a.d.act === null && a.d.l === null && a.d.n.length <= 8 && !a.d.n.includes('/'));
{ const t = Date.now() + 6e5; H.p(pos(1, 2, 0, {l: [2, 1, t]})); await wait(400); ok('ライブの番号は届く', A.list.find(p => p.id === h.id).d.l?.join() === `2,1,${t}`); for (const l of [[2, 1, Date.now() - 5], [2, 1, Date.now() + 9e7], ['文章', 1, t], [99, 1, t]]) { H.p(pos(1, 2, 0, {l})); await wait(300); ok('おかしなライブは届かない', A.list.find(p => p.id === h.id).d.l === null); } }
ok('ぼかし位置は整数・向きなし', a.d.x === 63 && a.d.y === 0);
{ const see = () => A.list.find(p => p.id === h.id).d; H.p(pos(1, 2, 0, {u: [1, 17428, 0, 123, '自由文']})); await wait(400); ok('二人遊びは、番号4つだけを中継', JSON.stringify(see().u) === '[1,17428,0,123]'); H.p(pos(1, 2, 0, {u: [1, '自由文', 0, 1]})); await wait(400); ok('二人遊びに文章は入らない', !('u' in see())); }
{ const k = 'K'.repeat(87), t = 'T'.repeat(22), c = [1, t, 'i'.repeat(16) + '.' + 'c'.repeat(60)]; H.p(pos(1, 2, 0, {k, p: [t, '自由文'], c: [c, [2, t, 'こんにちは'], [3, '自由文', c[2]], [4, t, 'i'.repeat(16) + '.' + 'c'.repeat(900)]]})); await wait(400); let d = A.list.find(p => p.id === h.id).d; ok('暗号の形でないチャットは中継しない', d.p.join() === t && d.c.length === 0); H.p(pos(1, 2, 0, {k, p: [t], c: [c]})); await wait(400); d = A.list.find(p => p.id === h.id).d; ok('暗号のチャットは届く', d.c[0]?.[2] === c[2]); H.p(pos(1, 2, 0, {k: '自由文', c: [c]})); await wait(400); ok('鍵がなければ渡さない', !('c' in A.list.find(p => p.id === h.id).d)); }
{ const k = 'K'.repeat(87), t = 'T'.repeat(22), q = [1, t, 'i'.repeat(16) + '.' + 'c'.repeat(86)], see = () => A.list.find(p => p.id === h.id).d; H.p(pos(1, 2, 0, {k, q: [q, [2, t, '貝がらにおる'], [3, t, q[2] + 'x']], w: [2, 1, 0, 99, '自由文'], e: [3, 'x', 999]})); await wait(400); let d = see(); ok('チェックインは暗号の形だけ届く', d.q.length === 1 && d.q[0][2] === q[2]); ok('仕事と参加は番号だけ届く', d.w.join() === '2,1,0' && d.e.join() === '3'); H.p(pos(1, 2, 0, {k, w: ['自由文', 1], e: '自由文', act: [2, 11, 5]})); await wait(400); d = see(); ok('やめると消える・おかしな番号は届かない', !d.q && !d.w && !d.e && d.act[1] === 11); }
{ const see = () => A.list.find(p => p.id === h.id).d; H.p(pos(1, 2, 0, {o: [1, 4, 2, 3, 1700000000, '曲名'], r: [77, 1, 2, 0, 3, 29000000, 60, '自由文'], t: [77, '文章', 5]})); await wait(400); const d = see(); ok('DJ役とイベントは、番号だけを中継', JSON.stringify([d.o, d.r, d.t]) === '[[1,4,2,3,1700000000],[77,1,2,0,3,29000000,60],[77,5]]'); H.p(pos(1, 2, 0, {o: ['曲', 1, 1, 1, 1], r: [1, 'こんにちは', 1, 1, 1, 1, 60], t: '文章'})); await wait(400); ok('番号でないDJ役とイベントは捨てる', !see().o && !see().r && !see().t); }
{ const see = () => A.list.find(p => p.id === h.id).d; H.p(pos(1, 2, 0, {m: [2, 4711, 3, 1700000000, '自由文']})); await wait(400); ok('灯りの輪は、番号4つだけを中継', JSON.stringify(see().m) === '[2,4711,3,1700000000]'); for (const m of [['文章', 1, 1, 1], [2, 70000, 1, 1], [2, 1, 9, 1], '自由文']) { H.p(pos(1, 2, 0, {m})); await wait(300); ok('番号でない灯りの輪は捨てる', !see().m); } }
{ const see = () => A.list.find(p => p.id === h.id).d; H.p(pos(1, 2, 0, {s: 1})); await wait(400); ok('妖の裏側は、番号1つだけを中継', see().s === 1); for (const s of ['裏側にいるよ', 2, [1, '文章']]) { H.p(pos(1, 2, 0, {s})); await wait(300); ok('番号でない裏側の状態は捨てる', !('s' in see())); } }
A.p(pos(100, 6, 1)); await wait(400); ok('ぼかし位置は45秒以内に動かない', H.list.find(p => p.id === f[0].id).d.x === 63);
H.p(pos(9e9, 'x')); H.p(pos(9e9, 0)); await wait(400); ok('範囲外は街の端で止まる', A.list.find(p => p.id === h.id).d.x === 235);
A.w.send(JSON.stringify({t: 'h', ids: [f[1].id]})); await wait(400); ok('ブロックは双方向', !A.list.some(p => p.id === f[1].id) && !C.list.some(p => p.id === f[0].id) && H.list.length === 3);
await api('kick', {token: h.token, id: f[1].id}); await wait(400); ok('外すと即切断', C.code === 4001 && (await api('me', {token: f[1].token})).s === 401 && H.list.length === 2);
A.w.close(); await wait(500); ok('離れると位置が消える', H.list.length === 1);
for (let i = 0; i < 40; i++) H.p(pos(i, 0)); await wait(400); ok('送りすぎは切る', H.code === 4008);
for (let i = 0; i < 20; i++) await api('host', {key: 'bad'}); ok('総当たりは止める', (await api('host', {key: KEY})).s === 429);
console.log(bad ? `NG ${bad}件` : 'すべて合格'); process.exit(bad ? 1 : 0);
