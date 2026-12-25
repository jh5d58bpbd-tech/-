// 静かな画面：歩くために要る物だけを出し、残りは「メニュー」1つにまとめる。設定の「画面の表示」で、全部出す形に戻せる
{
const $ = id => document.getElementById(id), W = self.WALK, F = self.FRIENDS, B = document.body, KEY = 'city-ui', FAR = 12;
let full = F.mem.get(KEY, 0) === 1, n = 0, foldT = 0, mvT = 0, lx = 0, lz = 0, was = false;
const more = document.createElement('button'); more.id = 'more'; more.className = 'panel'; more.textContent = 'メニュー'; more.setAttribute('aria-expanded', 'false'); more.setAttribute('aria-controls', 'tools rooms'); $('tools').before(more);
const menu = on => { B.classList.toggle('mu', on); more.textContent = on ? '閉じる' : 'メニュー'; more.setAttribute('aria-expanded', on); if (on) $('rooms').scrollTop = 0; }, open = () => B.classList.contains('mu');
more.onclick = () => menu(!open());
/* 選んだら、しまう。昼夜と音は、続けて変えられるように開けておく */
$('tools').addEventListener('click', e => { if (e.target.closest('#open-friends,#open-set,#open-live,#open-sky')) menu(false); }); $('rooms').addEventListener('click', e => { if (e.target.closest('button')) menu(false); });
for (const id of ['view', 'joy']) $(id).addEventListener('pointerdown', () => open() && menu(false), true); addEventListener('keydown', e => { if (e.key === 'Escape' && open()) { menu(false); more.focus(); } });
/* 札は、ひとことだけにたたむ。さわると開く */
const fold = (id, skip) => $(id).addEventListener('click', e => { if (full || !$(id).classList.contains('sm') || e.target.closest(skip)) return; e.stopPropagation(); e.preventDefault(); $(id).classList.remove('sm'); foldT = performance.now() + 15000; }, true); fold('evh', '.x'); fold('urap', '#none');
/* 街の中に浮く文字の札は、近くの物だけ。友達の名札は別なので、遠くても見える */
const P = [], pl = F.plate; F.plate = (...a) => { const s = pl(...a); if (s?.isObject3D) { s.userData.t = String(a[0]); P.push(s); } return s; }; const v = new THREE.Vector3();
const plates = () => { for (let i = P.length; i--;) { const s = P[i]; if (!s.parent) { if ((s.userData.off = (s.userData.off || 0) + 1) > 200) P.splice(i, 1); continue; } s.userData.off = 0; s.getWorldPosition(v); const d = Math.hypot(v.x - W.P.x, v.z - W.P.z); s.layers.set(!full && !W.room && (d > FAR || s.userData.t.startsWith('集合')) ? 31 : 0); } };
const ui = () => { const e = $('calm'); e.replaceChildren(...['しずか', '全部出す'].map((t, i) => { const b = document.createElement('button'); b.textContent = t; b.setAttribute('aria-pressed', i === +full); b.onclick = () => { set(!!i); ui(); }; return b; })); };
const set = f => { full = f; F.mem.set(KEY, +f); B.classList.toggle('quiet', !f); menu(false); for (const id of ['evh', 'urap']) $(id).classList.toggle('sm', !f); }; B.classList.toggle('quiet', !full); $('open-set').addEventListener('click', ui);
const fr = W.frame; W.frame = (dt, now, cam) => { fr?.(dt, now, cam); if (Math.hypot(W.P.x - lx, W.P.z - lz) > .01) mvT = now + 2500; lx = W.P.x; lz = W.P.z; if (n++ % 8) return; B.classList.toggle('mv', now < mvT); plates(); if (full) return;
  const ura = !!self.URA?.on, busy = !!self.GENJU?.play || !!self.URA?.game; if (ura && !was) { foldT = now + 9000; $('urap').classList.remove('sm'); } was = ura; $('urap').classList.toggle('sm', !busy && now > foldT); if ($('evh').hidden) $('evh').classList.add('sm'); else if (now > foldT) $('evh').classList.add('sm'); };
self.CALM = {menu, set, get full() { return full; }, get open() { return open(); }, FAR};
}
