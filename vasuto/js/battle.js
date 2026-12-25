/* battle.js — 精神世界。倒さずに、聞く・ほどく・思い出す・許す・見送る */
{
  const $ = (i) => document.getElementById(i), wait = (s) => new Promise((r) => setTimeout(r, s * 1000 * (V.fast || 1)));
  const VERB = { listen: ['聞く', '#3aa0b4'], untie: ['ほどく', '#e0913a'], remember: ['思い出す', '#8a5fd0'], forgive: ['許す', '#e2708f'], help: ['たすけ', '#4a6ad0'] };
  const MIS = { listen: 'もう、聞こえている。', untie: 'ほどこうとしたら、\nすこし固くなった。', remember: 'その思い出は、\nまだとどかない。', forgive: 'まだ、言葉の意味が\nわからない。' };

  // 輪が重なった瞬間にふれる。0..1 を返す
  const ring = (label, sec, target = .5) => new Promise((done) => {
    const el = $('ring'), m = $('rM'), slow = V.S.set.slow ? 1.7 : 1, dur = sec * slow; $('rS').textContent = label; el.hidden = false; el.className = ''; let t0 = performance.now(), fin = false;
    const end = (q) => { if (fin) return; fin = true; el.onpointerdown = null; removeEventListener('keydown', key); if (q > .55) el.className = 'hit'; setTimeout(() => { el.hidden = true; done(q); }, 170); };
    const now = () => (performance.now() - t0) / 1000 / dur, score = () => { const s = 3.1 - now() * 2.7; return V.clamp(1 - Math.abs(s - 1) / .55, 0, 1); };
    const key = (e) => { if ([' ', 'Enter', 'e'].includes(e.key)) { e.preventDefault(); end(score()); } };
    el.onpointerdown = (e) => { e.preventDefault(); now() > .12 && end(score()); }; addEventListener('keydown', key);
    const f = () => { if (fin) return; const p = now(); m.style.transform = `scale(${Math.max(.3, 3.1 - p * 2.7)})`; if (V.auto && score() > .93) return end(1); p > 1 ? end(0) : requestAnimationFrame(f); }; f();
  });

  V.ring = ring;
  const chars = (s) => [...s].map((c, i) => `<span style="animation-delay:${-i * .31}s">${c === ' ' ? '&nbsp;' : c}</span>`).join('');
  const sniff = (t) => { $('sniff').textContent = t; $('sniff').style.whiteSpace = 'pre-line'; };

  V.fight = async (id, stage) => {
    const F = V.FOES[id], S = V.S, G = V.G, W = G.wraith, bond = Math.floor(S.bond / 20), maxL = 5 + Math.min(3, bond), st = F.layers.map(() => ({ v: 0, heard: false })), used = new Set(), first = !S.fought;
    S.fought = 1; G.battle = { stage, id, side: [0, 0] }; G.hud(false); V.audio.play('dive'); await G.veil(true, .7);
    W.set(F); W.setTo(...stage.foe); W.show = 0; G.toSpirit(true, F.color); await G.veil(false, .5); await wait(.5); W.show = 1; V.audio.play('growl'); G.dog.alert = 1;
    $('fight').hidden = false; $('foeK').textContent = F.kind; $('foeN').textContent = F.name; let lamp = maxL, li = 0, guard = false, shield = bond >= 3;
    $('hand').innerHTML = ''; $('voice').innerHTML = ''; sniff('');
    const draw = () => { $('knots').innerHTML = st.map((s) => `<i style="--v:${s.v * 10}%"></i>`).join(''); $('lamps').innerHTML = Array.from({ length: maxL }, (_, i) => `<i class="${i < lamp ? 'on' : ''}"></i>`).join(''); W.target = st.reduce((a, s) => a + s.v, 0) / st.length / 10 * .85; };
    const voice = () => { const L = F.layers[li], h = st[li].heard; $('voice').className = h ? 'clear' : ''; h ? $('voice').textContent = `「${L.clear}」` : $('voice').innerHTML = chars(L.voice); };
    const choose = (list, sub) => new Promise((r) => { const h = $('hand'); h.innerHTML = list.map((o, i) => `<button data-i="${i}" class="${sub ? 'sub' : ''} ${o.sug ? 'sug' : ''} ${o.fin ? 'fin' : ''}" style="--c:${o.c || '#8a5fd0'}" ${o.off ? 'disabled' : ''}><span>${o.t}</span>${o.s ? `<small>${o.s}</small>` : ''}</button>`).join(''); h.scrollLeft = 0; h.onclick = (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; V.audio.play('tap'); h.onclick = null; h.innerHTML = ''; r(list[+b.dataset.i]); }; if (V.auto) setTimeout(() => { const o = list.find((x) => x.sug || x.fin) || list.find((x) => !x.off && !x.back); h.onclick = null; h.innerHTML = ''; r(o); }, V.auto); });
    draw(); await wait(1); voice();
    if (first) { sniff('ここは、だれかの心の中。\nたたかわない。静めて、見送る。'); await wait(V.fast ? .1 : 2.6); }

    const add = (n) => { const s = st[li]; s.v = Math.min(10, s.v + n); W.hit = n / 10 + .15; const [x, y, z] = stage.foe; V.burst(x, y + 1.4, z, [1, .8, .5], 14 + n * 6, 2.2, { up: .6, g: -.25 }); V.audio.play(n > 5 ? 'good' : 'untie'); if (s.v >= 10) W.on[li] = 0; draw(); };
    const rest = async () => { sniff('灯りが、消えそうになった。\nモクが、ひざに頭をのせる。'); V.audio.play('hurt'); G.yuki.mood = 1; G.yuki.sit = 0; await G.veil(true, .8); lamp = maxL; G.yuki.mood = 0; draw(); await wait(.5); await G.veil(false, .8); sniff('すこし休んだ。\nほどけたところは、そのままだ。'); await wait(1.4); };

    while (li < F.layers.length) {
      const L = F.layers[li], s = st[li]; voice();
      const need = !s.heard && L.need === 'forgive' ? 'listen' : L.need, known = s.heard || bond >= 1; sniff(known || first ? L.hint : 'モクが、じっと見ている。\n聞くと、わかるかもしれない。');
      const sg = first || bond >= 2 || s.heard; const help = [...S.words.map((k) => ({ k, w: V.STORY.words[k] })).filter((o) => !used.has(o.k)).map((o) => ({ t: `「${o.w.say}」`, s: `${o.w.who}　${o.w.use}`, word: o.k, c: '#4a6ad0' })), ...(S.items.ramune ? [{ t: `ラムネ ×${S.items.ramune}`, s: '灯りが 3 もどる', item: 'ramune', c: '#3aa0b4' }] : [])];
      const pick = await choose(Object.entries(VERB).map(([k, [t, c]]) => ({ t, c, k, sug: sg && k === need, off: k === 'help' && !help.length || k === 'remember' && !Object.keys(S.cards).length })));
      let n = 0, act = pick.k;
      if (act === 'help') { const h = await choose([...help, { t: 'もどる', back: 1 }], 1); if (h.back) continue;
        if (h.item) { S.items.ramune--; lamp = Math.min(maxL, lamp + 3); sniff('しゅわ、と灯りがもどった。'); } else { used.add(h.word); const w = V.STORY.words[h.word]; sniff(`${w.who}の声がする。\n「${w.say}」`); if (h.word === 'kai') lamp = Math.min(maxL, lamp + 2); if (h.word === 'eki') guard = true; if (h.word === 'toki' || h.word === 'minato') add(6); }
        V.audio.play('good'); draw(); await wait(1.5); if (s.v >= 10) { li++; } continue; }
      if (act === 'remember') { const c = await choose([...Object.keys(S.cards).map((k) => ({ t: V.STORY.cards[k].name, id: k, sug: sg && L.need === 'remember' && (L.card === k || L.alt) })), { t: 'もどる', back: 1 }], 1); if (c.back) continue; const hit = L.need === 'remember' && (c.id === L.card || L.alt); G.yuki.pray = 1; n = hit ? 10 : 3; sniff(`『${V.STORY.cards[c.id].name}』を、胸にあてた。`); await wait(1); if (!hit) act = 'x'; }
      if (act === 'listen') { G.yuki.nod = .16; const was = s.heard; s.heard = true; voice(); V.audio.play('tape'); sniff(was ? MIS.listen : L.need === 'listen' ? '声が、言葉になった。' : '本当の声が、聞こえた。'); n = L.need === 'listen' ? 10 : was ? 1 : 3; await wait(1.1); }
      if (act === 'untie') { sniff('輪が重なったら、ふれる'); G.yuki.reach = 1; const rs = []; for (let i = 0; i < 3; i++) { const q = await ring(['ひとつめ', 'ふたつめ', 'みっつめ'][i], 1.25 - i * .1); rs.push(q); V.audio.play(q > .55 ? 'untie' : 'tap'); } const q = rs.reduce((a, b) => a + b) / 3; n = L.need === 'untie' ? Math.round(5 + q * 6) : Math.round(1 + q * 2); sniff(L.need === 'untie' ? q > .7 ? 'するりと、ほどけた。' : 'すこし、ゆるんだ。' : MIS.untie); }
      if (act === 'forgive') { const ok = L.need === 'forgive' && s.heard; G.yuki.pray = 1; n = ok ? 10 : 2; sniff(ok ? '「いいよ。\nもう、いいんだよ」' : s.heard ? 'うなずいたけれど、\nまだほどけない。' : MIS.forgive); await wait(1.1); }
      add(n); await wait(1.2); G.yuki.reach = G.yuki.pray = G.yuki.nod = 0;
      if (s.v >= 10) { li++; if (li < F.layers.length) { sniff('結び目が、ひとつほどけた。'); await wait(1.2); } continue; }
      // 怨霊の番。深呼吸でやわらげる
      sniff('冷たい波がくる。\n輪が重なったら、息をはく'); V.audio.play('wave'); W.hit = .7;
      if (guard) { guard = false; await wait(1); sniff('駅員さんの言葉が、波をとめた。'); await wait(1); continue; }
      const q = await ring('深呼吸', 1.5), dmg = q > .7 ? 0 : q > .3 ? 1 : 2;
      if (dmg && shield) { shield = false; G.dog.joy = 1; V.audio.play('bark'); sniff('モクが、前に出てかばった。'); } else if (dmg) { lamp -= dmg; V.audio.play('hurt'); G.shake = .5; G.yuki.mood = 2; sniff(dmg > 1 ? '胸の灯りが、ゆれた。' : 'すこし、ひやっとした。'); } else sniff('しずかに、やりすごした。');
      draw(); await wait(1.1); G.yuki.mood = 0; if (lamp <= 0) await rest();
    }
    // 見送る
    $('voice').className = 'clear'; $('voice').textContent = `「${F.bye}」`; sniff('もう、こわくない。'); W.target = 1; G.dog.alert = 0; await wait(.9);
    await choose([{ t: '見送る', fin: 1 }]); V.audio.play('rise'); $('lamps').innerHTML = ''; $('foe').style.opacity = 0; $('voice').textContent = ''; sniff('');
    const [x, y, z] = stage.foe; G.yuki.mood = 3; for (let i = 0; i < 5; i++) { V.burst(x, y + .5 + i * .45, z, i % 2 ? [1, .78, .45] : [.6, .95, .9], 70, 1.5, { up: 1.7, g: -.7, life: 3.2 }); await wait(.22); }
    W.show = 0; G.toSpirit(false); V.audio.play('good'); await wait(1.2); G.say1(F.after, 3.2); await wait(V.fast ? .2 : 3); G.yuki.mood = 0;
    $('fight').hidden = true; $('foe').style.opacity = 1; $('hand').innerHTML = ''; G.battle = null; S.bond = Math.min(100, S.bond + 12); S.calm[id] = 1; V.save();
  };
}
