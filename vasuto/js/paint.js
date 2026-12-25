/* paint.js — 壁・窓・看板・石畳を、その場で絵の具のように描く（画像素材は使わない） */
{
  const rnd = V.rng(77), R = (a, b) => a + rnd() * (b - a), pick = (a) => a[Math.floor(rnd() * a.length)];
  const cv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', { willReadFrequently: true }); };
  const NEON = ['#ff7fb8', '#ff9d62', '#7fe9e0', '#ffd27a', '#c59bff', '#6fc8ff', '#ff6f86'];
  V.NEON = NEON;

  const strokes = (g, x, y, w, h, n, cols, a = .12, len = 60, wd = 10, dir = 0) => {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      g.globalAlpha = R(a * .3, a); g.strokeStyle = pick(cols); g.lineWidth = R(wd * .3, wd);
      const px = R(x, x + w), py = R(y, y + h), t = dir + R(-.35, .35), l = R(len * .3, len);
      g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + Math.cos(t) * l * .5 + R(-6, 6), py + Math.sin(t) * l * .5 + R(-6, 6), px + Math.cos(t) * l, py + Math.sin(t) * l); g.stroke();
    }
    g.restore();
  };
  // 色の絵(c)と、光る場所の絵(e)を同時に描く
  const lit = (c, e, x, y, w, h, col, k = 1) => {
    c.fillStyle = col; c.fillRect(x, y, w, h);
    const g = c.createLinearGradient(x, y, x, y + h); g.addColorStop(0, 'rgba(255,255,255,.45)'); g.addColorStop(.6, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(90,20,90,.3)');
    c.fillStyle = g; c.fillRect(x, y, w, h);
    e.fillStyle = `rgba(255,255,255,${k})`; e.fillRect(x, y, w, h);
  };
  const WIN = ['#ffd592', '#ffb77a', '#9ff0ea', '#ffc9dd', '#8fd4ff', '#ffe3b0'];
  const darkGlass = (c, x, y, w, h) => {
    const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, '#6f86c4'); g.addColorStop(.5, '#46508f'); g.addColorStop(1, '#2f2f66');
    c.fillStyle = g; c.fillRect(x, y, w, h);
    c.fillStyle = 'rgba(190,240,255,.25)'; c.beginPath(); c.moveTo(x + w * .15, y); c.lineTo(x + w * .5, y); c.lineTo(x + w * .15, y + h); c.lineTo(x, y + h * .8); c.fill();
  };

  const LAYERS = [
    // 0 ただの塗り壁
    (c) => { c.fillStyle = '#e9e6f2'; c.fillRect(0, 0, 512, 512); strokes(c, 0, 0, 512, 512, 420, ['#ffffff', '#c3bfe0', '#b7cde6', '#f3d6e2'], .28, 130, 26, 1.4); },
    // 1 集合住宅の窓
    (c, e) => {
      c.fillStyle = '#d9d5ea'; c.fillRect(0, 0, 512, 512); strokes(c, 0, 0, 512, 512, 260, ['#fff', '#aba6d2', '#a9c6e4'], .3, 100, 18, 1.5);
      for (let j = 0; j < 4; j++) { for (let i = 0; i < 4; i++) {
        const x = i * 128 + 18, y = j * 128 + 22, on = rnd() < .42;
        c.fillStyle = '#4c4a86'; c.fillRect(x - 6, y - 6, 104, 76);
        for (let k = 0; k < 2; k++) on && rnd() < .8 ? lit(c, e, x + k * 47, y, 44, 62, pick(WIN), R(.55, 1)) : darkGlass(c, x + k * 47, y, 44, 62);
        c.fillStyle = '#f4f1ff'; c.fillRect(x - 8, y + 70, 108, 5); c.fillStyle = 'rgba(50,40,100,.45)'; c.fillRect(x - 8, y + 75, 108, 9);
        if (rnd() < .3) { c.fillStyle = '#b9b4d6'; c.fillRect(x + 58, y + 78, 36, 22); c.fillStyle = '#6a659e'; for (let q = 0; q < 4; q++) c.fillRect(x + 61, y + 82 + q * 5, 30, 2); }
      } c.fillStyle = 'rgba(60,50,120,.35)'; c.fillRect(0, j * 128 + 122, 512, 4); }
    },
    // 2 横に長い光の帯
    (c, e) => {
      c.fillStyle = '#cfcfe8'; c.fillRect(0, 0, 512, 512); strokes(c, 0, 0, 512, 512, 200, ['#fff', '#9aa4d4', '#b7e0ea'], .3, 160, 16, 0);
      for (let j = 0; j < 8; j++) { const y = j * 64 + 14; darkGlass(c, 0, y, 512, 34);
        for (let x = 0; x < 512;) { const w = pick([32, 64, 96]); if (rnd() < .4) lit(c, e, x + 2, y + 2, w - 4, 30, pick(WIN), R(.4, 1)); x += w; }
        c.fillStyle = '#54508e'; for (let x = 0; x < 512; x += 32) c.fillRect(x, y, 3, 34);
        c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(0, y - 5, 512, 3); }
    },
    // 3 たての柱と細窓
    (c, e) => {
      c.fillStyle = '#c4c6e6'; c.fillRect(0, 0, 512, 512); strokes(c, 0, 0, 512, 512, 220, ['#fff', '#8f98cc', '#a5dbe6'], .3, 200, 14, 1.57);
      for (let i = 0; i < 8; i++) { const x = i * 64; c.fillStyle = 'rgba(60,54,124,.55)'; c.fillRect(x + 14, 0, 30, 512); c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(x + 46, 0, 4, 512);
        for (let j = 0; j < 16; j++) rnd() < .36 ? lit(c, e, x + 19, j * 32 + 6, 20, 20, pick(WIN), R(.4, 1)) : darkGlass(c, x + 19, j * 32 + 6, 20, 20); }
    },
    // 4 機械のような外板
    (c, e) => {
      c.fillStyle = '#d2cde6'; c.fillRect(0, 0, 512, 512); strokes(c, 0, 0, 512, 512, 300, ['#fff', '#a29bd0', '#9fcfe0', '#e9c6dc'], .3, 90, 20, .8);
      for (let i = 0; i < 26; i++) { const x = Math.floor(R(0, 8)) * 64, y = Math.floor(R(0, 8)) * 64, w = pick([64, 128]), h = pick([64, 128, 192]);
        c.fillStyle = pick(['rgba(90,84,160,.3)', 'rgba(255,255,255,.25)', 'rgba(80,140,180,.25)']); c.fillRect(x + 4, y + 4, w - 8, h - 8);
        c.strokeStyle = '#544f8e'; c.lineWidth = 3; c.strokeRect(x + 4, y + 4, w - 8, h - 8); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1.5; c.strokeRect(x + 8, y + 8, w - 16, h - 16); }
      for (let i = 0; i < 12; i++) lit(c, e, Math.floor(R(0, 15)) * 32 + 8, Math.floor(R(0, 15)) * 32 + 10, pick([10, 40]), 10, pick(NEON), 1);
    },
    // 5 遠くの高層。小さな灯り
    (c, e) => {
      c.fillStyle = '#b3bade'; c.fillRect(0, 0, 512, 512); strokes(c, 0, 0, 512, 512, 200, ['#dfeaff', '#7f8cc4', '#8fd4de'], .35, 220, 22, 1.57);
      for (let j = 0; j < 32; j++) for (let i = 0; i < 20; i++) if (rnd() < .4) lit(c, e, i * 25.6 + 5, j * 16 + 4, 13, 7, pick(WIN), R(.3, .95)); else { c.fillStyle = 'rgba(60,64,130,.5)'; c.fillRect(i * 25.6 + 5, j * 16 + 4, 13, 7); }
    },
    // 6 木の壁（駅、ラムネ屋）
    (c) => { c.fillStyle = '#d9a98a'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 16; i++) { c.fillStyle = pick(['#e2b594', '#c99478', '#d8a285', '#bd8875']); c.fillRect(i * 32, 0, 30, 512); c.fillStyle = 'rgba(80,30,70,.5)'; c.fillRect(i * 32 + 30, 0, 2, 512); } strokes(c, 0, 0, 512, 512, 260, ['#ffdcb8', '#8f5a68', '#e9b8b0'], .25, 160, 6, 1.57); },
    // 7 瓦・階段の石
    (c) => { c.fillStyle = '#c9c0dc'; c.fillRect(0, 0, 512, 512); for (let j = 0; j < 16; j++) for (let i = 0; i < 9; i++) { c.fillStyle = pick(['#d8d0e8', '#b9b0d2', '#c6c8e2', '#dcc4d8']); c.fillRect(i * 64 - (j % 2) * 32 + 1, j * 32 + 1, 61, 29); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(i * 64 - (j % 2) * 32 + 1, j * 32 + 1, 61, 3); } strokes(c, 0, 0, 512, 512, 200, ['#fff', '#8f86bc'], .2, 60, 10, 0); },
  ];

  V.UV = {}; // 看板ごとの置き場所（uv）
  const A = 2048, uv = (x, y, w, h) => [(x + 2) / A, (y + 2) / A, (x + w - 2) / A, (y + h - 2) / A];
  const SHOPS = [['ラムネ', 0], ['喫茶ヨルノ', 1], ['宵待湯', 2], ['星屑電器', 3], ['ミナト写真館', 4], ['三番食堂', 5], ['月灯書房', 6], ['花とかさ', 0]];
  const glyph = (g, x, y, s) => { // どこの国でもない文字
    g.beginPath(); const n = 2 + Math.floor(rnd() * 3);
    for (let i = 0; i < n; i++) { const k = rnd(); const a = R(0, s), b = R(0, s); if (k < .4) { g.moveTo(x, y + a); g.lineTo(x + s, y + a); } else if (k < .75) { g.moveTo(x + b, y); g.lineTo(x + b, y + s); } else { g.moveTo(x + s * .8, y + s * .5); g.arc(x + s * .5, y + s * .5, s * .3, 0, R(2, 6)); } }
    g.stroke();
  };

  const atlas = () => {
    const c = cv(A), e = cv(A); e.fillStyle = '#000'; e.fillRect(0, 0, A, A); c.fillStyle = '#222'; c.fillRect(0, 0, A, A);
    // 店先 8軒 (512x400)
    SHOPS.forEach(([, k], i) => {
      const x = (i % 4) * 512, y = Math.floor(i / 4) * 400, warm = [['#ffcf8f', '#ff9466'], ['#ffd9a0', '#e58a6a'], ['#a8ece4', '#58a8c4'], ['#ffb0d0', '#a672d8'], ['#ffe0ac', '#f0986e'], ['#ffc27c', '#f0735e'], ['#ffdca6', '#b87ab0']][k];
      const g = c.createLinearGradient(0, y, 0, y + 400); g.addColorStop(0, warm[0]); g.addColorStop(1, warm[1]); c.fillStyle = g; c.fillRect(x, y, 512, 400);
      strokes(c, x, y, 512, 400, 120, ['#fff2d0', warm[1], '#ff8fae'], .25, 90, 30, .3);
      e.fillStyle = 'rgba(255,255,255,.78)'; e.fillRect(x, y, 512, 400);
      // 棚と品もの
      for (let s = 0; s < 3; s++) { const sy = y + 110 + s * 74; c.fillStyle = 'rgba(110,40,80,.65)'; c.fillRect(x + 24, sy, 300, 7);
        for (let q = x + 30; q < x + 312;) { const w = R(8, 24), h = R(16, 50); c.fillStyle = pick(['#a9476f', '#5d4a9c', '#d8685c', '#3f8f9c', '#fff0c8', '#7a3f80']); c.globalAlpha = .75; if (rnd() < .5) c.fillRect(q, sy - h, w, h); else { c.beginPath(); c.arc(q + w / 2, sy - w / 2, w / 2, 0, 7); c.fill(); } q += w + R(3, 12); } c.globalAlpha = 1; }
      // 中の人かげ
      if (i % 2) { c.fillStyle = 'rgba(90,36,90,.6)'; c.beginPath(); c.arc(x + 190, y + 210, 24, 0, 7); c.fill(); c.beginPath(); c.ellipse(x + 190, y + 320, 44, 90, 0, 0, 7); c.fill(); }
      // 腰壁、戸、枠
      c.fillStyle = '#4b3a78'; c.fillRect(x, y + 330, 340, 70); e.fillStyle = '#000'; e.fillRect(x, y + 330, 340, 70); strokes(c, x, y + 330, 340, 70, 40, ['#8a74c0', '#2f2a66'], .4, 90, 8);
      c.fillStyle = 'rgba(255,246,214,.55)'; c.fillRect(x + 356, y + 60, 130, 340);
      c.strokeStyle = '#3a2f6c'; c.lineWidth = 12; c.strokeRect(x + 6, y + 6, 334, 326); c.strokeRect(x + 350, y + 50, 142, 356); c.lineWidth = 6; c.beginPath(); c.moveTo(x + 173, y); c.lineTo(x + 173, y + 330); c.moveTo(x + 421, y + 50); c.lineTo(x + 421, y + 400); c.stroke();
      e.strokeStyle = '#000'; e.lineWidth = 12; e.strokeRect(x + 6, y + 6, 334, 326); e.strokeRect(x + 350, y + 50, 142, 356);
      c.fillStyle = '#3a2f6c'; c.fillRect(x + 492, y, 20, 400); e.fillStyle = '#000'; e.fillRect(x + 492, y, 20, 400);
      if (k === 2 || k === 5 || k === 0) { const nc = k === 2 ? '#2f6f9c' : '#c4485c'; for (let q = 0; q < 4; q++) { c.fillStyle = nc; c.fillRect(x + 356 + q * 33, y + 56, 30, 92); } e.fillStyle = 'rgba(255,255,255,.3)'; e.fillRect(x + 356, y + 56, 130, 92); }
      V.UV['shop' + i] = uv(x, y, 512, 400);
    });
    // たて看板 16枚 (128x512) y=800
    const VT = ['宵待湯', '月灯書房', 'ラムネ', '星屑電器', '写真館', '三番食堂', '喫茶', '夕焼堂', '時計店', '花とかさ'];
    for (let i = 0; i < 16; i++) {
      const x = i * 128, y = 800, col = NEON[i % NEON.length], inv = i % 3 === 0;
      c.fillStyle = inv ? col : '#241f58'; c.fillRect(x, y, 128, 512); e.fillStyle = inv ? 'rgba(255,255,255,.8)' : 'rgba(255,255,255,.12)'; e.fillRect(x, y, 128, 512);
      strokes(c, x, y, 128, 512, 60, inv ? ['#fff', '#ffcfa0', '#e070b0'] : ['#4f48a8', '#2f7f9c', '#7a3f98'], .4, 120, 18, 1.5);
      c.strokeStyle = inv ? '#fff6e0' : col; c.lineWidth = 7; c.strokeRect(x + 11, y + 11, 106, 490); e.strokeStyle = '#fff'; e.lineWidth = 7; e.strokeRect(x + 11, y + 11, 106, 490);
      const t = VT[i % VT.length], ink = inv ? '#3a1f5c' : pick(['#fff2d8', '#d8fff8', col]);
      if (i < 10) { const s = Math.min(92, 440 / t.length); for (const g of [c, e]) { g.font = `${s * .86}px "Sign",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = g === c ? ink : inv ? '#000' : '#fff'; [...t].forEach((ch, k) => { const Y = y + 256 + (k - (t.length - 1) / 2) * s; if (ch === 'ー') { g.save(); g.translate(x + 64, Y); g.rotate(1.57); g.fillText(ch, 0, 0); g.restore(); } else g.fillText(ch, x + 64, Y); }); } }
      else for (let k = 0; k < 6; k++) { c.strokeStyle = ink; c.lineWidth = 7; c.lineCap = 'round'; const st = rnd; glyph(c, x + 38, y + 46 + k * 74, 52); e.fillStyle = 'rgba(255,255,255,.35)'; e.fillRect(x + 30, y + 40 + k * 74, 68, 64); }
      V.UV['v' + i] = uv(x, y, 128, 512);
    }
    // 大きな映像看板 4枚 (512x360) y=1312
    for (let i = 0; i < 4; i++) {
      const x = i * 512, y = 1312, P = [['#ff9d7a', '#ff6fae', '#ffe2a8'], ['#5fd8d8', '#4a6fd0', '#d8fff0'], ['#c48cff', '#ff86b8', '#ffe0f4'], ['#ffc070', '#f0605e', '#fff0c0']][i];
      const g = c.createLinearGradient(x, y, x + 300, y + 360); g.addColorStop(0, P[0]); g.addColorStop(1, P[1]); c.fillStyle = g; c.fillRect(x, y, 512, 360); e.fillStyle = 'rgba(255,255,255,.75)'; e.fillRect(x, y, 512, 360);
      strokes(c, x, y, 512, 360, 90, P, .5, 180, 34, i);
      c.save(); c.beginPath(); c.rect(x, y, 512, 360); c.clip(); c.globalAlpha = .85;
      if (i === 0) { c.fillStyle = P[2]; c.beginPath(); c.arc(x + 350, y + 150, 84, 0, 7); c.fill(); c.fillStyle = '#8a3f7c'; c.beginPath(); c.moveTo(x, y + 360); c.lineTo(x + 150, y + 180); c.lineTo(x + 250, y + 270); c.lineTo(x + 380, y + 210); c.lineTo(x + 512, y + 360); c.fill(); }
      if (i === 1) { c.strokeStyle = P[2]; c.lineWidth = 14; for (let k = 0; k < 5; k++) { c.beginPath(); for (let q = 0; q <= 512; q += 16) c.lineTo(x + q, y + 100 + k * 50 + Math.sin(q / 60 + k) * 20); c.stroke(); } }
      if (i === 2) { c.fillStyle = P[2]; for (let k = 0; k < 7; k++) { c.beginPath(); c.ellipse(x + 256 + Math.cos(k * .9) * 74, y + 180 + Math.sin(k * .9) * 74, 60, 30, k * .9, 0, 7); c.fill(); } c.fillStyle = '#ffb45c'; c.beginPath(); c.arc(x + 256, y + 180, 34, 0, 7); c.fill(); }
      if (i === 3) { c.strokeStyle = '#7a2f60'; c.lineWidth = 16; c.lineCap = 'round'; for (let k = 0; k < 5; k++) glyph(c, x + 50 + k * 86, y + 130, 66); }
      c.restore(); c.strokeStyle = '#2b2460'; c.lineWidth = 16; c.strokeRect(x + 6, y + 6, 500, 348); e.strokeStyle = '#000'; e.lineWidth = 14; e.strokeRect(x + 5, y + 5, 502, 350);
      V.UV['b' + i] = uv(x, y, 512, 360);
    }
    // 横看板 16枚 (512x92) y=1672
    for (let i = 0; i < 16; i++) {
      const x = (i % 4) * 512, y = 1672 + Math.floor(i / 4) * 92, col = NEON[(i * 3 + 1) % 7], t = i < 8 ? SHOPS[i][0] : null, inv = i % 2 === 0;
      c.fillStyle = inv ? col : '#2a2362'; c.fillRect(x, y, 512, 92); e.fillStyle = inv ? 'rgba(255,255,255,.85)' : 'rgba(255,255,255,.1)'; e.fillRect(x, y, 512, 92);
      strokes(c, x, y, 512, 92, 40, inv ? ['#fff8e8', '#ffb0a0'] : ['#5548b0', '#7a3f98'], .4, 120, 14);
      for (const g of [c, e]) { g.fillStyle = g.strokeStyle = g === c ? (inv ? '#40205f' : col) : inv ? '#000' : '#fff'; if (t) { g.font = '60px "Sign",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x + 256, y + 49, 460); } }
      if (!t) { c.lineWidth = 7; for (let k = 0; k < 6; k++) glyph(c, x + 46 + k * 74, y + 22, 46); }
      V.UV['h' + i] = uv(x, y, 512, 92);
    }
    return [c, e];
  };
  const fuse = (c, e, w) => { // 光る場所をアルファに入れる
    const a = c.getImageData(0, 0, w, w).data, b = e.getImageData(0, 0, w, w).data;
    const o = new Uint8Array(a.length); for (let i = 0; i < a.length; i += 4) { o[i] = a[i]; o[i + 1] = a[i + 1]; o[i + 2] = a[i + 2]; o[i + 3] = b[i]; } return o;
  };
  const finish = (t, rep = true) => { t.wrapS = t.wrapT = rep ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };

  // 石畳。アルファは石の高さ（目地が低い）
  const paving = () => {
    const c = cv(1024), e = cv(1024); c.fillStyle = '#3a3470'; c.fillRect(0, 0, 1024, 1024); e.fillStyle = '#000'; e.fillRect(0, 0, 1024, 1024);
    const rows = 10, h = 1024 / rows;
    for (let j = 0; j < rows; j++) { let x = -((j * 97) % 128); const x0 = x; const ws = []; let s = 0; while (s < 1024 - 90) { const w = Math.min(R(110, 210), 1024 - s); ws.push(w); s += w; } ws[ws.length - 1] += 1024 - s;
      for (const w of ws) { const t = pick(['#a69cd0', '#9488c4', '#b8a4d0', '#8f98cc', '#c0a8c8', '#a890c4']); for (const o of [0, 1024]) { const X = x + o, Y = j * h, q = 4;
        const path = (g) => { g.beginPath(); g.roundRect ? g.roundRect(X + q, Y + q, w - q * 2, h - q * 2, 9) : g.rect(X + q, Y + q, w - q * 2, h - q * 2); };
        path(c); c.fillStyle = t; c.fill(); c.save(); c.clip(); c.lineCap = 'round';
        for (let k = 0; k < 9; k++) { c.globalAlpha = .16; c.strokeStyle = k % 2 ? '#fff' : '#4a3f8c'; c.lineWidth = 5 + (k * 7) % 14; const yy = Y + ((k * 37) % h); c.beginPath(); c.moveTo(X + (k * 53) % w - 30, yy); c.lineTo(X + (k * 53) % w + 60, yy + 5); c.stroke(); }
        c.globalAlpha = .7; c.strokeStyle = '#e9d8f4'; c.lineWidth = 3; c.beginPath(); c.moveTo(X + 12, Y + q + 3); c.lineTo(X + w - 12, Y + q + 3); c.stroke(); c.restore();
        path(e); const v = Math.floor(R(170, 255)); e.fillStyle = `rgb(${v},${v},${v})`; e.fill(); } x += w; } }
    const t = new THREE.DataTexture(fuse(c, e, 1024), 1024, 1024, THREE.RGBAFormat); finish(t); t.anisotropy = 8; return t;
  };
  // 筆むら・雲・水たまりに使う、つなぎ目のないむら
  const brush = () => {
    const n = 256, o = new Uint8Array(n * n * 4);
    for (let ch = 0; ch < 4; ch++) { const acc = new Float32Array(n * n); let amp = 1, tot = 0;
      for (let f = 4; f <= 64; f *= 2) { const G = Array.from({ length: f * f }, rnd), sx = ch === 1 ? 3 : 1; 
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * f, v = y / n * f, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b), g = (p, q) => G[(q % f) * f + p % f];
          acc[y * n + x] += amp * ((g(i, j) * (1 - s) + g(i + 1, j) * s) * (1 - t) + (g(i, j + 1) * (1 - s) + g(i + 1, j + 1) * s) * t); } tot += amp; amp *= .52; }
      for (let i = 0; i < n * n; i++) o[i * 4 + ch] = V.clamp((acc[i] / tot - .5) * 1.7 + .5, 0, 1) * 255; }
    return finish(new THREE.DataTexture(o, n, n, THREE.RGBAFormat));
  };

  V.paint = () => {
    const n = LAYERS.length, buf = new Uint8Array(512 * 512 * 4 * n);
    LAYERS.forEach((fn, i) => { const c = cv(512), e = cv(512); e.fillStyle = '#000'; e.fillRect(0, 0, 512, 512); fn(c, e); buf.set(fuse(c, e, 512), 512 * 512 * 4 * i); });
    const arr = finish(new THREE.DataArrayTexture(buf, 512, 512, n)); arr.format = THREE.RGBAFormat;
    const [c, e] = atlas(), at = finish(new THREE.DataTexture(fuse(c, e, A), A, A, THREE.RGBAFormat), false);
    return { arr, atlas: at, paving: paving(), brush: brush() };
  };
}
