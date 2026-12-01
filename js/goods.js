/* 市集周边与笔记封面：用用户上传的 OC 自动合成 */
(function () {
  const G = {};
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  const lighten = (c, k) => c.map(v => v + (255 - v) * k);
  const darken = (c, k) => c.map(v => v * (1 - k));
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function silhouette(img, color) { const [c, g] = mk(img.width, img.height); g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height); return c; }
  function outlined(img, t, color = '#fff') {
    const p = Math.ceil(t) + 2;
    const [c, g] = mk(img.width + p * 2, img.height + p * 2);
    const s = silhouette(img, color);
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 12) g.drawImage(s, p + Math.cos(a) * t, p + Math.sin(a) * t);
    g.drawImage(img, p, p);
    return c;
  }
  function fit(img, maxW, maxH) { const k = Math.min(maxW / img.width, maxH / img.height); return [img.width * k, img.height * k]; }
  function bg(g, W, H, col, style = 'soft') {
    const a = lighten(col, 0.72), b = lighten(col, 0.42);
    const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, rgb(a)); gr.addColorStop(1, rgb(b));
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    if (style === 'table') { const t = g.createLinearGradient(0, H * 0.72, 0, H); t.addColorStop(0, 'rgba(255,255,255,0)'); t.addColorStop(1, 'rgba(255,255,255,.55)'); g.fillStyle = t; g.fillRect(0, H * 0.7, W, H * 0.3); }
    if (style === 'grid') { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; for (let x = 0; x < W; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } for (let y = 0; y < H; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } }
    if (style === 'check') { g.fillStyle = 'rgba(255,255,255,.45)'; for (let y = 0; y < H; y += 40) for (let x = (y / 40 % 2) * 40; x < W; x += 80) g.fillRect(x, y, 40, 40); }
    sparkles(g, W, H, 10);
  }
  function sparkles(g, W, H, n, color = 'rgba(255,255,255,.9)') {
    g.save(); g.fillStyle = color;
    for (let i = 0; i < n; i++) {
      const x = Math.random() * W, y = Math.random() * H, r = 4 + Math.random() * 9;
      g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, rr2 = k % 2 ? r * 0.3 : r; g.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); } g.fill();
    }
    g.restore();
  }
  function shadow(g, x, y, w, h, a = 0.18) { const gr = g.createRadialGradient(x, y, 0, x, y, w); gr.addColorStop(0, `rgba(60,40,50,${a})`); gr.addColorStop(1, 'rgba(60,40,50,0)'); g.save(); g.translate(x, y); g.scale(1, h / w); g.translate(-x, -y); g.fillStyle = gr; g.beginPath(); g.arc(x, y, w, 0, 7); g.fill(); g.restore(); }
  /* 以脸为中心的方形裁剪 */
  function faceSquare(ctx, img, rig, size) {
    const iw = img.width, ih = img.height;
    let cx = iw / 2, cy = ih * 0.25, s = iw;
    if (rig) { const ed = Math.abs(rig.eyeR.x - rig.eyeL.x) * iw; cx = (rig.eyeL.x + rig.eyeR.x) / 2 * iw; cy = (rig.eyeL.y + rig.eyeR.y) / 2 * ih + ed * size * 0.12; s = ed * size; }
    return [cx - s / 2, cy - s / 2, s, s];
  }
  function drawCrop(g, img, rig, zoom, x, y, w, h) { const r = faceSquare(g, img, rig, zoom); g.drawImage(img, r[0], r[1], r[2], r[3], x, y, w, h); }
  function text(g, s, x, y, size, fill, stroke, sw = 8, align = 'center') {
    g.save(); g.font = `900 ${size}px "PingFang SC","Microsoft YaHei",sans-serif`; g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round';
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = sw; g.strokeText(s, x, y); }
    g.fillStyle = fill; g.fillText(s, x, y); g.restore();
  }

  /* ---------- 各类周边 ---------- */
  function stand(img, col) {
    const [c, g] = mk(600, 600); bg(g, 600, 600, col, 'table');
    shadow(g, 300, 540, 190, 30, 0.22);
    // 底座
    g.save(); g.fillStyle = 'rgba(255,255,255,.55)'; g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 3;
    g.beginPath(); g.ellipse(300, 525, 165, 34, 0, 0, 7); g.fill(); g.stroke();
    g.fillStyle = 'rgba(200,220,235,.35)'; g.beginPath(); g.ellipse(300, 520, 150, 26, 0, 0, 7); g.fill(); g.restore();
    const o = outlined(img, 9);
    const [w, h] = fit(o, 470, 470);
    const x = 300 - w / 2, y = 518 - h;
    g.save(); g.shadowColor = 'rgba(80,50,70,.18)'; g.shadowBlur = 16; g.shadowOffsetY = 6; g.drawImage(o, x, y, w, h); g.restore();
    // 亚克力反光
    const [sc, sg] = mk(w | 0, h | 0); sg.drawImage(silhouette(o, '#fff'), 0, 0, w, h); sg.globalCompositeOperation = 'source-in';
    const gl = sg.createLinearGradient(0, 0, w, h); gl.addColorStop(0.25, 'rgba(255,255,255,0)'); gl.addColorStop(0.32, 'rgba(255,255,255,.45)'); gl.addColorStop(0.38, 'rgba(255,255,255,0)'); gl.addColorStop(0.6, 'rgba(255,255,255,0)'); gl.addColorStop(0.64, 'rgba(255,255,255,.3)'); gl.addColorStop(0.67, 'rgba(255,255,255,0)');
    sg.fillStyle = gl; sg.fillRect(0, 0, w, h); g.drawImage(sc, x, y);
    return c;
  }
  function badge(g, img, rig, cx, cy, R, zoom, col) {
    shadow(g, cx + 6, cy + R * 0.9, R * 0.95, R * 0.22, 0.25);
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip();
    const gr = g.createLinearGradient(cx - R, cy - R, cx + R, cy + R); gr.addColorStop(0, rgb(lighten(col, 0.7))); gr.addColorStop(1, rgb(lighten(col, 0.35)));
    g.fillStyle = gr; g.fillRect(cx - R, cy - R, R * 2, R * 2);
    sparkles(g, 0, 0, 0);
    if (zoom === 'full') { const [w, h] = fit(img, R * 1.7, R * 1.85); g.drawImage(img, cx - w / 2, cy + R - h, w, h); }
    else drawCrop(g, img, rig, zoom, cx - R, cy - R, R * 2, R * 2);
    const sh = g.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
    sh.addColorStop(0, 'rgba(255,255,255,.55)'); sh.addColorStop(0.3, 'rgba(255,255,255,0)'); sh.addColorStop(0.7, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.12)');
    g.fillStyle = sh; g.fillRect(cx - R, cy - R, R * 2, R * 2);
    g.globalAlpha = 0.5; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(cx - R * 0.35, cy - R * 0.45, R * 0.42, R * 0.16, -0.6, 0, 7); g.fill();
    g.restore();
    const rim = g.createLinearGradient(cx - R, cy - R, cx + R, cy + R); rim.addColorStop(0, '#fff'); rim.addColorStop(0.5, '#cfd3d8'); rim.addColorStop(1, '#8e949b');
    g.lineWidth = Math.max(4, R * 0.045); g.strokeStyle = rim; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke();
  }
  function badgeOne(img, rig, col) { const [c, g] = mk(600, 600); bg(g, 600, 600, col, 'check'); badge(g, img, rig, 300, 285, 215, 3.6, col); return c; }
  function badgeSet(img, rig, col) {
    const [c, g] = mk(600, 600); bg(g, 600, 600, col, 'soft');
    badge(g, img, rig, 190, 210, 135, 'full', darken(col, 0.05));
    badge(g, img, rig, 420, 250, 145, 7, lighten(col, 0.2));
    badge(g, img, rig, 300, 430, 125, 3.2, col);
    return c;
  }
  function keychain(img, col) {
    const [c, g] = mk(600, 600); bg(g, 600, 600, col, 'grid');
    const o = outlined(img, 8); const [w, h] = fit(o, 360, 400);
    const x = 300 - w / 2, y = 150;
    g.save(); g.translate(300, 150); g.rotate(-0.08); g.translate(-300, -150);
    // 链条
    g.strokeStyle = '#b9bec6'; g.lineWidth = 6;
    for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(300, 60 + i * 22, 9, 14, 0, 0, 7); g.stroke(); }
    g.lineWidth = 9; g.strokeStyle = '#c9ccd2'; g.beginPath(); g.arc(300, 38, 30, 0, 7); g.stroke();
    g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(300, 38, 30, 3.5, 4.5); g.stroke();
    g.shadowColor = 'rgba(80,50,70,.2)'; g.shadowBlur = 14; g.shadowOffsetY = 6;
    g.drawImage(o, x, y, w, h);
    g.shadowColor = 'transparent';
    g.fillStyle = '#fff'; g.beginPath(); g.arc(300, y + 6, 13, 0, 7); g.fill(); g.strokeStyle = '#ddd'; g.lineWidth = 2; g.stroke();
    g.fillStyle = rgb(lighten(col, 0.6)); g.beginPath(); g.arc(300, y + 6, 6, 0, 7); g.fill();
    g.restore();
    return c;
  }
  function shikishi(img, col) {
    const [c, g] = mk(600, 600); bg(g, 600, 600, col, 'table');
    g.save(); g.translate(300, 290); g.rotate(-0.05);
    g.shadowColor = 'rgba(60,40,50,.25)'; g.shadowBlur = 24; g.shadowOffsetY = 10;
    const gold = g.createLinearGradient(-220, -220, 220, 220); gold.addColorStop(0, '#f6e6b4'); gold.addColorStop(0.5, '#d4b26a'); gold.addColorStop(1, '#f3dea1');
    g.fillStyle = gold; g.fillRect(-215, -215, 430, 430); g.shadowColor = 'transparent';
    g.fillStyle = '#fff'; g.fillRect(-205, -205, 410, 410);
    const ig = g.createLinearGradient(0, -190, 0, 190); ig.addColorStop(0, rgb(lighten(col, 0.85))); ig.addColorStop(1, rgb(lighten(col, 0.55)));
    g.fillStyle = ig; g.fillRect(-190, -190, 380, 380);
    g.save(); g.beginPath(); g.rect(-190, -190, 380, 380); g.clip();
    sparkles(g, 0, 0, 0);
    g.translate(-190, -190); sparkles(g, 380, 380, 12); g.translate(190, 190);
    const [w, h] = fit(img, 350, 400); g.drawImage(img, -w / 2, 190 - h + 30, w, h);
    g.restore(); g.restore();
    return c;
  }
  function ticket(img, rig, col, name) {
    const [c, g] = mk(600, 600); bg(g, 600, 600, col, 'soft');
    g.save(); g.translate(300, 300); g.rotate(-0.12);
    g.shadowColor = 'rgba(60,40,50,.25)'; g.shadowBlur = 20; g.shadowOffsetY = 8;
    g.fillStyle = '#fff'; rr(g, -150, -255, 300, 510, 14); g.fill(); g.shadowColor = 'transparent';
    g.save(); rr(g, -140, -245, 280, 400, 10); g.clip();
    g.fillStyle = rgb(lighten(col, 0.5)); g.fillRect(-140, -245, 280, 400);
    const [w, h] = fit(img, 320, 470); g.drawImage(img, -w / 2, -245 + 400 - h + 70, w, h);
    g.globalCompositeOperation = 'overlay';
    const holo = g.createLinearGradient(-140, -245, 140, 155);
    ['#ff9ad5', '#9ad8ff', '#b7ffb0', '#fff59a', '#d7a6ff', '#9af0ff'].forEach((cc, i) => holo.addColorStop(i / 5, cc));
    g.globalAlpha = 0.65; g.fillStyle = holo; g.fillRect(-140, -245, 280, 400);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 0.25; g.strokeStyle = '#fff'; g.lineWidth = 3;
    for (let i = -400; i < 400; i += 26) { g.beginPath(); g.moveTo(i, -245); g.lineTo(i + 200, 155); g.stroke(); }
    g.restore();
    g.globalAlpha = 1; g.setLineDash([4, 6]); g.strokeStyle = '#ccc'; g.lineWidth = 2; g.beginPath(); g.moveTo(-140, 172); g.lineTo(140, 172); g.stroke(); g.setLineDash([]);
    g.fillStyle = rgb(lighten(col, 0.6)); g.beginPath(); g.arc(-150, 172, 12, 0, 7); g.fill(); g.beginPath(); g.arc(150, 172, 12, 0, 7); g.fill();
    text(g, 'OC TICKET', -128, 205, 24, rgb(darken(col, 0.45)), null, 0, 'left');
    text(g, (name || 'MY OC').slice(0, 8) + '  No.0721', -128, 233, 14, '#999', null, 0, 'left');
    g.restore();
    return c;
  }
  function quicksand(img, col) {
    const [c, g] = mk(600, 600); bg(g, 600, 600, col, 'table');
    shadow(g, 300, 560, 170, 22, 0.2);
    g.save(); g.translate(300, 300);
    g.fillStyle = 'rgba(255,255,255,.55)'; rr(g, -185, -250, 370, 500, 40); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 4; g.stroke();
    rr(g, -160, -225, 320, 450, 26); g.save(); g.clip();
    const ig = g.createLinearGradient(0, -225, 0, 225); ig.addColorStop(0, rgb(lighten(col, 0.85))); ig.addColorStop(1, rgb(lighten(col, 0.6)));
    g.fillStyle = ig; g.fillRect(-160, -225, 320, 450);
    const [w, h] = fit(img, 300, 360); g.drawImage(img, -w / 2, 160 - h, w, h);
    // 流沙
    g.beginPath(); g.moveTo(-160, 110); for (let x = -160; x <= 160; x += 10) g.lineTo(x, 110 + Math.sin(x / 28) * 10); g.lineTo(160, 225); g.lineTo(-160, 225); g.closePath();
    const lg = g.createLinearGradient(0, 100, 0, 225); lg.addColorStop(0, rgb(lighten(col, 0.3), 0.75)); lg.addColorStop(1, rgb(col, 0.9)); g.fillStyle = lg; g.fill();
    const glits = ['#fff', '#ffe27a', '#ffb3d1', '#b8e6ff'];
    for (let i = 0; i < 130; i++) { g.fillStyle = glits[i % 4]; const x = -155 + Math.random() * 310, y = 118 + Math.random() * 105; g.beginPath(); g.arc(x, y, 1.5 + Math.random() * 3, 0, 7); g.fill(); }
    g.translate(-160, 100); sparkles(g, 320, 120, 8, '#fff'); g.translate(160, -100);
    g.restore();
    g.globalAlpha = 0.6; g.fillStyle = '#fff'; rr(g, -150, -215, 18, 160, 9); g.fill(); rr(g, -122, -215, 8, 90, 4); g.fill();
    g.restore();
    return c;
  }
  function pillow(img, col) {
    const [c, g] = mk(600, 600); bg(g, 600, 600, col, 'soft');
    shadow(g, 300, 540, 220, 30, 0.22);
    const path = () => { g.beginPath(); g.moveTo(110, 90); g.quadraticCurveTo(300, 120, 490, 90); g.quadraticCurveTo(460, 300, 490, 520); g.quadraticCurveTo(300, 490, 110, 520); g.quadraticCurveTo(140, 300, 110, 90); g.closePath(); };
    g.save(); path(); g.shadowColor = 'rgba(60,40,50,.2)'; g.shadowBlur = 20; g.fillStyle = rgb(lighten(col, 0.7)); g.fill(); g.restore();
    g.save(); path(); g.clip();
    const [w, h] = fit(img, 330, 420); g.drawImage(img, 300 - w / 2, 505 - h, w, h);
    const v = g.createRadialGradient(270, 260, 40, 300, 300, 290); v.addColorStop(0, 'rgba(255,255,255,.25)'); v.addColorStop(0.6, 'rgba(255,255,255,0)'); v.addColorStop(1, 'rgba(60,30,40,.32)');
    g.fillStyle = v; g.fillRect(0, 0, 600, 600); g.restore();
    path(); g.strokeStyle = rgb(darken(col, 0.15), 0.5); g.lineWidth = 3; g.stroke();
    return c;
  }
  function postcards(img, rig, col) {
    const [c, g] = mk(600, 600); bg(g, 600, 600, col, 'grid');
    const cards = [[-0.2, 200, 300, lighten(col, 0.5), 'full'], [0.16, 400, 300, lighten(col, 0.25), 6], [-0.02, 300, 330, lighten(col, 0.7), 3.2]];
    cards.forEach(([r, x, y, cc, z]) => {
      g.save(); g.translate(x, y); g.rotate(r); g.shadowColor = 'rgba(60,40,50,.22)'; g.shadowBlur = 16; g.shadowOffsetY = 6;
      g.fillStyle = '#fff'; g.fillRect(-120, -165, 240, 330); g.shadowColor = 'transparent';
      g.fillStyle = rgb(cc); g.fillRect(-110, -155, 220, 285);
      g.save(); g.beginPath(); g.rect(-110, -155, 220, 285); g.clip();
      if (z === 'full') { const [w, h] = fit(img, 210, 300); g.drawImage(img, -w / 2, 130 - h + 20, w, h); } else drawCrop(g, img, rig, z, -142, -155, 285, 285);
      g.restore(); g.restore();
    });
    return c;
  }
  const T = window.OCTools;
  const url = c => c.toDataURL('image/jpeg', 0.86);

  G.catalog = function (img, rig, name) {
    const col = T.dominant(img, [0, 0, 1, 1]);
    const n = name || '我的OC';
    const list = [
      { cat: '立牌', title: `${n} 亚克力立牌 双面高透`, price: 39.9, sold: '3.2万', quote: '“底座稳稳的，亚克力超透！”', tags: '48小时发货 · 晚发必赔', make: () => stand(img, col) },
      { cat: '吧唧', title: `${n} 马口铁吧唧 58mm`, price: 12.9, sold: '8.6万', quote: '“崽崽的脸做吧唧太可爱了”', tags: '满3件包邮', make: () => badgeOne(img, rig, col) },
      { cat: '吧唧', title: `${n} 吧唧三件套 镭射膜`, price: 35, sold: '2.4万', quote: '“三个尺寸痛包刚好”', tags: '晚发必赔', make: () => badgeSet(img, rig, col) },
      { cat: '挂件', title: `${n} 亚克力钥匙扣挂件`, price: 19.9, sold: '5.7万', quote: '“挂在包上回头率超高”', tags: '24小时销量飙升', make: () => keychain(img, col) },
      { cat: '色纸', title: `${n} 烫金色纸 方形`, price: 25, sold: '1.6万', quote: '“烫金边很有质感”', tags: '48小时发货', make: () => shikishi(img, col) },
      { cat: '周边', title: `${n} 镭射票 炫彩全息`, price: 9.9, sold: '12万', quote: '“转一下会变色！”', tags: '满3件包邮', make: () => ticket(img, rig, col, n) },
      { cat: '周边', title: `${n} 流麻摆件 亚克力砖`, price: 45, sold: '7300+', quote: '“流沙动起来好梦幻”', tags: '晚发必赔', make: () => quicksand(img, col) },
      { cat: '周边', title: `${n} 双面印抱枕 45cm`, price: 69, sold: '4100+', quote: '“印刷很清晰没色差”', tags: '7天无理由', make: () => pillow(img, col) },
      { cat: '色纸', title: `${n} 明信片套组 3张`, price: 15, sold: '2.9万', quote: '“纸张厚实，裱起来了”', tags: '满3件包邮', make: () => postcards(img, rig, col) }
    ];
    list.forEach((p, i) => { p.id = 'g' + i; try { p.img = url(p.make()); } catch (e) { console.warn(e); p.img = ''; } });
    return list;
  };

  /* 笔记封面 */
  G.covers = function (img, rig, name) {
    const col = T.dominant(img, [0, 0, 1, 1]);
    const n = name || '我的OC';
    const out = [];
    { // 设定图
      const [c, g] = mk(480, 640); bg(g, 480, 640, col, 'grid');
      const [w, h] = fit(img, 420, 560); g.drawImage(img, 240 - w / 2, 640 - h, w, h);
      text(g, 'OC设定公开', 240, 80, 54, '#fff', rgb(darken(col, 0.35)), 12);
      text(g, `— ${n} —`, 240, 140, 26, rgb(darken(col, 0.4)), '#fff', 6);
      out.push(url(c));
    }
    { // 营业
      const [c, g] = mk(480, 560); bg(g, 480, 560, col, 'check');
      g.save(); g.beginPath(); g.arc(240, 250, 190, 0, 7); g.clip(); g.fillStyle = rgb(lighten(col, 0.5)); g.fillRect(0, 0, 480, 560); drawCrop(g, img, rig, 4, 50, 60, 380, 380); g.restore();
      g.lineWidth = 8; g.strokeStyle = '#fff'; g.beginPath(); g.arc(240, 250, 190, 0, 7); g.stroke();
      text(g, '今日份营业中', 240, 490, 44, '#fff', rgb(darken(col, 0.35)), 10);
      out.push(url(c));
    }
    { // 周边返图
      const [c, g] = mk(480, 600); bg(g, 480, 600, col, 'soft');
      badge(g, img, rig, 160, 200, 120, 3.4, col);
      g.save(); g.translate(330, 330); const o = outlined(img, 6); const [w, h] = fit(o, 220, 330); g.drawImage(o, -w / 2, -h / 2, w, h); g.restore();
      text(g, '周边返图来啦', 240, 540, 46, '#fff', rgb(darken(col, 0.35)), 11);
      out.push(url(c));
    }
    return out;
  };
  window.Goods = G;
})();
