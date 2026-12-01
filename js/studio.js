/* OC 立绘绑定工作室：眼睛 / 嘴巴 / 头部 / 发丝 / 动作 */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const NS = 'http://www.w3.org/2000/svg';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* 遮罩：白色笔触 + 透明底；转纹理时压成黑底灰度并柔化 */
  function maskToTex(mask) {
    const c = document.createElement('canvas'); c.width = mask.width; c.height = mask.height;
    const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.drawImage(mask, 0, 0);
    return OCTools.softMask(c);
  }
  function grayToAlpha(gray) {
    const c = document.createElement('canvas'); c.width = gray.width; c.height = gray.height;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(gray, 0, 0);
    const id = g.getImageData(0, 0, c.width, c.height), d = id.data;
    for (let i = 0; i < d.length; i += 4) { const v = d[i]; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = v; }
    g.putImageData(id, 0, 0); return c;
  }
  function newMask(img) { const c = document.createElement('canvas'); c.width = 256; c.height = Math.round(256 * img.height / img.width); return c; }

  const Studio = {};
  Studio.maskToTex = maskToTex;
  Studio.grayToAlpha = grayToAlpha;
  Studio.newMask = newMask;

  /* ctx: { img, rig, mask, onSave(rig, mask), onReplace(), onCut(kind,tol) -> Promise<{img,rig,mask}>, tab } */
  Studio.open = function (ctx) {
    let img = ctx.img, rig = OCTools.normMouth(JSON.parse(JSON.stringify(ctx.rig))), mask = ctx.mask;
    const root = document.createElement('div');
    root.className = 'full studio';
    root.innerHTML = `
      <div class="full-h"><button class="ico-btn" data-k="back"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><b>OC 立绘绑定</b><button class="btn red" data-k="save" style="margin-right:6px">保存</button></div>
      <div class="st-stage">
        <div class="st-inner"><img alt=""><canvas class="prev"></canvas><canvas class="maskc"></canvas><svg></svg></div>
        <div class="st-tip"></div>
        <div class="st-zoom"><button data-z="in">＋</button><button data-z="out">－</button><button data-z="face">脸</button><button data-z="fit">⤢</button><button data-z="play">▶</button></div>
      </div>
      <div class="st-panel"><div class="st-tabs"></div><div class="st-body"></div></div>`;
    document.getElementById('layers').appendChild(root);
    const stage = $('.st-stage', root), inner = $('.st-inner', root), imEl = $('img', inner), prevCv = $('canvas.prev', inner), maskCv = $('canvas.maskc', inner), svg = $('svg', inner), tip = $('.st-tip', root);
    const anim = new OCAnim(prevCv); anim.pad = [0, 0, 0, 0];
    let view = { s: 1, tx: 0, ty: 0 }, tab = ctx.tab || 'eye', playing = false, brush = { on: true, erase: false, size: 14, show: true }, link = false, sel = 'L', tapSeq = null;
    const TABS = [['img', '立绘'], ['eye', '眼睛'], ['mouth', '嘴巴'], ['head', '头部'], ['hair', '发丝'], ['act', '动作']];
    const TIPS = {
      img: '更换立绘或抠掉背景。透明底 PNG 动起来最自然。',
      eye: '拖粉色圆点移动眼睛，拖白点调宽高；椭圆要包住上下睫毛。点「点选定位」依次点眼睛和嘴巴最准。',
      mouth: '蓝线对准你画的嘴：两端放在嘴角，拖右端白点调宽度和倾斜，拖下方白点调张嘴高度。',
      head: '绿色圆圈住整个头部，黄点放在脖子上，头会绕黄点轻轻摆动。',
      hair: '用画笔涂抹会飘动的头发（粉色区域），橡皮擦掉不该动的地方。',
      act: '调节眨眼、呼吸、摇摆、发丝的幅度与速度。'
    };

    function setImage(newImg) {
      img = newImg;
      imEl.src = img.toDataURL ? img.toDataURL('image/png') : img.src;
      inner.style.width = img.width + 'px'; inner.style.height = img.height + 'px';
      svg.setAttribute('viewBox', `0 0 ${img.width} ${img.height}`);
      prevCv.width = img.width; prevCv.height = img.height;
      anim.setImage(img); anim.setRig(rig); anim.setMask(maskToTex(mask));
      maskCv.width = mask.width; maskCv.height = mask.height;
      drawMask(); fit();
    }
    function apply() { inner.style.transform = `translate(${view.tx}px,${view.ty}px) scale(${view.s})`; drawHandles(); }
    function fit() { const W = stage.clientWidth, H = stage.clientHeight; view.s = Math.min(W / img.width, H / img.height) * 0.94; view.tx = (W - img.width * view.s) / 2; view.ty = (H - img.height * view.s) / 2; apply(); }
    function zoomAt(k, cx, cy) { const ns = clamp(view.s * k, 0.05, 30); const kk = ns / view.s; view.tx = cx - (cx - view.tx) * kk; view.ty = cy - (cy - view.ty) * kk; view.s = ns; apply(); }
    function focusFace() {
      const W = stage.clientWidth, H = stage.clientHeight, r = rig.head.r * img.height * 1.25;
      view.s = Math.min(W, H) / (r * 2); const cx = rig.head.x * img.width, cy = rig.head.y * img.height;
      view.tx = W / 2 - cx * view.s; view.ty = H / 2 - cy * view.s; apply();
    }
    function drawMask() {
      const g = maskCv.getContext('2d'); g.clearRect(0, 0, maskCv.width, maskCv.height);
      if (tab !== 'hair' || !brush.show) return;
      g.globalCompositeOperation = 'source-over'; g.drawImage(mask, 0, 0);
      g.globalCompositeOperation = 'source-in'; g.fillStyle = '#ff3d7f'; g.fillRect(0, 0, maskCv.width, maskCv.height);
      g.globalCompositeOperation = 'source-over';
    }

    /* ---------- 控制点 ---------- */
    function el(tag, attrs) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; }
    function drawHandles() {
      svg.innerHTML = '';
      if (playing) return;
      const W = img.width, H = img.height, hr = 7 / view.s, sw = 1.6 / view.s;
      const add = (shape) => { svg.appendChild(shape); return shape; };
      const handle = (x, y, color, key, big) => { const c = add(el('circle', { cx: x, cy: y, r: big ? hr * 1.25 : hr, fill: color, stroke: '#fff', 'stroke-width': sw * 1.3, class: 'hd' })); c.dataset.h = key; return c; };
      // 眼睛中心：细圆环 + 四根短刻度 + 白色小点，不遮瞳孔；透明大圆负责点按拖动
      const reticle = (x, y, color, key) => {
        const g = add(el('g', { class: 'hd' })); g.dataset.h = key;
        const put = (tag, a) => { const s = el(tag, a); g.appendChild(s); return s; };
        const r = hr * 0.72, t0 = r * 1.25, t1 = r * 1.95;
        put('circle', { cx: x, cy: y, r: hr * 2, fill: 'rgba(0,0,0,0)', stroke: 'none' });
        put('circle', { cx: x, cy: y, r, fill: 'none', stroke: 'rgba(255,255,255,.85)', 'stroke-width': sw * 2.4 });
        for (const [ux, uy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) put('line', { x1: x + ux * t0, y1: y + uy * t0, x2: x + ux * t1, y2: y + uy * t1, stroke: 'rgba(255,255,255,.85)', 'stroke-width': sw * 2.2, 'stroke-linecap': 'round' });
        put('circle', { cx: x, cy: y, r, fill: 'none', stroke: color, 'stroke-width': sw * 1.1 });
        for (const [ux, uy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) put('line', { x1: x + ux * t0, y1: y + uy * t0, x2: x + ux * t1, y2: y + uy * t1, stroke: color, 'stroke-width': sw * 1.1, 'stroke-linecap': 'round' });
        put('circle', { cx: x, cy: y, r: sw * 1.1, fill: '#fff', stroke: color, 'stroke-width': sw * 0.6 });
        return g;
      };
      const on = k => tab === k;
      // 头部
      const hd = rig.head, nk = rig.neck;
      add(el('circle', { cx: hd.x * W, cy: hd.y * H, r: hd.r * H, fill: on('head') ? 'rgba(80,220,140,.12)' : 'none', stroke: on('head') ? '#4be08f' : 'rgba(75,224,143,.35)', 'stroke-width': sw, 'stroke-dasharray': on('head') ? '' : `${6 / view.s}` }));
      if (on('head')) { handle(hd.x * W, hd.y * H, '#4be08f', 'head.c', true); handle(hd.x * W + hd.r * H, hd.y * H, '#4be08f', 'head.r'); handle(nk.x * W, nk.y * H, '#ffd400', 'neck', true); }
      // 眼睛
      for (const k of ['L', 'R']) {
        const e = rig['eye' + k], cx = e.x * W, cy = e.y * H, rx = e.rx * H, ry = e.ry * H, rot = e.rot || 0;
        const act = on('eye');
        add(el('ellipse', { cx, cy, rx, ry, transform: `rotate(${rot * 180 / Math.PI} ${cx} ${cy})`, fill: act ? 'rgba(255,80,140,.14)' : 'none', stroke: act ? (sel === k ? '#ff3d7f' : '#ff8fb5') : 'rgba(255,61,127,.4)', 'stroke-width': sw }));
        if (act) {
          reticle(cx, cy, sel === k ? '#ff3d7f' : '#ff8fb5', 'eye' + k + '.c');
          handle(cx + Math.cos(rot) * rx, cy + Math.sin(rot) * rx, '#fff', 'eye' + k + '.rx');
          handle(cx - Math.sin(rot) * ry, cy + Math.cos(rot) * ry, '#fff', 'eye' + k + '.ry');
        }
      }
      // 嘴
      const m = rig.mouth, mx = m.x * W, my = m.y * H, ma = m.rot || 0, hl = m.rx * H, dx = Math.cos(ma), dy = Math.sin(ma);
      const mon = on('mouth'), mcol = mon ? '#3d9bff' : 'rgba(61,155,255,.4)';
      if (mon) add(el('ellipse', { cx: mx - dy * m.ry * H / 2, cy: my + dx * m.ry * H / 2, rx: hl * 0.62, ry: m.ry * H / 2, transform: `rotate(${ma * 180 / Math.PI} ${mx - dy * m.ry * H / 2} ${my + dx * m.ry * H / 2})`, fill: 'rgba(60,150,255,.12)', stroke: '#3d9bff', 'stroke-width': sw * 0.8, 'stroke-dasharray': `${4 / view.s}` }));
      const bw = (m.bow || 0) * hl, pts = [];
      for (let i = 0; i <= 12; i++) { const s = i / 6 - 1, off = bw * (1 - s * s); pts.push(`${mx + dx * s * hl - dy * off},${my + dy * s * hl + dx * off}`); }
      add(el('polyline', { points: pts.join(' '), fill: 'none', stroke: mcol, 'stroke-width': sw * 1.4, 'stroke-linecap': 'round' }));
      if (mon) { handle(mx, my, '#3d9bff', 'mouth.c', true); handle(mx + dx * hl, my + dy * hl, '#fff', 'mouth.corner'); handle(mx - dy * m.ry * H, my + dx * m.ry * H, '#fff', 'mouth.ry'); }
      svg.querySelectorAll('.hd').forEach(h => h.style.stroke = '#fff');
    }
    function toImg(e) { const r = inner.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * img.width, (e.clientY - r.top) / r.height * img.height]; }
    function dragHandle(key, x, y) {
      const W = img.width, H = img.height;
      const [part, prop] = key.split('.');
      if (part === 'neck') { rig.neck.x = x / W; rig.neck.y = y / H; return; }
      const o = rig[part];
      if (prop === 'c') {
        const dx = x / W - o.x, dy = y / H - o.y; o.x = x / W; o.y = y / H;
        if (part === 'head') { rig.neck.x += dx; rig.neck.y += dy; }
      } else if (part === 'mouth' && prop === 'corner') {
        let dx = x - o.x * W, dy = y - o.y * H; if (dx < 0) { dx = -dx; dy = -dy; }
        o.rx = Math.max(0.002, Math.hypot(dx, dy) / H); o.rot = Math.max(-0.8, Math.min(0.8, Math.atan2(dy, dx)));
      } else if (part === 'head' && prop === 'r') { o.r = Math.max(0.01, Math.hypot(x - o.x * W, y - o.y * H) / H); }
      else {
        const rot = o.rot || 0, dx = x - o.x * W, dy = y - o.y * H;
        const along = prop === 'rx' ? (dx * Math.cos(rot) + dy * Math.sin(rot)) : (-dx * Math.sin(rot) + dy * Math.cos(rot));
        o[prop] = Math.max(0.002, Math.abs(along) / H);
        if (link && part.startsWith('eye')) { const other = rig[part === 'eyeL' ? 'eyeR' : 'eyeL']; other[prop] = o[prop]; }
      }
      if (part.startsWith('eye')) sel = part.slice(3);
    }

    const TAP_TIPS = { L: '👆 点一下画面【左边】那只眼睛的中心', R: '👆 再点画面【右边】那只眼睛的中心', M: '👆 最后点一下嘴巴' };
    function startTap(seq) { tapSeq = seq.slice(); tip.textContent = TAP_TIPS[tapSeq[0]]; tip.style.background = 'rgba(255,36,66,.85)'; if (playing) setPlay(false); }
    function endTap() { tapSeq = null; tip.style.background = ''; tip.textContent = TIPS[tab]; }
    function doTap(e) {
      const [x, y] = toImg(e), nx = x / img.width, ny = y / img.height, step = tapSeq.shift();
      if (step === 'L' || step === 'R') {
        const f = OCTools.snapFeature(img, nx, ny, 'eye', rig);
        rig['eye' + step] = f;
        if (step === 'R' || !tapSeq.includes('R')) OCTools.headFromEyes(rig, img.width, img.height);
        if (step === 'L' && tapSeq.includes('R')) { const o = rig.eyeR; if (Math.abs(o.x - f.x) * img.width / img.height < f.rx) { o.rx = f.rx; o.ry = f.ry; } }
      } else rig.mouth = OCTools.snapFeature(img, nx, ny, 'mouth', rig);
      drawHandles(); syncSliders();
      if (tapSeq.length) tip.textContent = TAP_TIPS[tapSeq[0]]; else { endTap(); rig.unsure = []; toast('定位好了，可以再拖动微调，点「测试眨眼」看看'); }
    }
    /* ---------- 交互：拖控制点 / 平移 / 缩放 / 画笔 ---------- */
    const ptrs = new Map(); let drag = null, pinch = null, lastPaint = null;
    function paint(e, first) {
      const [x, y] = toImg(e);
      const mx = x / img.width * mask.width, my = y / img.height * mask.height;
      const g = mask.getContext('2d');
      g.globalCompositeOperation = brush.erase ? 'destination-out' : 'source-over';
      g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round';
      const r = brush.size / 256 * mask.width / 2 * 2;
      g.lineWidth = r * 2;
      if (first || !lastPaint) { g.beginPath(); g.arc(mx, my, r, 0, 7); g.fill(); }
      else { g.beginPath(); g.moveTo(lastPaint[0], lastPaint[1]); g.lineTo(mx, my); g.stroke(); }
      g.globalCompositeOperation = 'source-over';
      lastPaint = [mx, my]; drawMask();
    }
    stage.addEventListener('pointerdown', e => {
      if (e.target.closest('.st-zoom')) return;
      stage.setPointerCapture(e.pointerId);
      ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), s: view.s }; drag = null; return; }
      if (tapSeq && !playing) { doTap(e); return; }
      const h = e.target.closest && e.target.closest('.hd');
      if (h) { drag = { type: 'h', key: h.dataset.h }; return; }
      if (tab === 'hair' && brush.on && !playing) { drag = { type: 'paint' }; lastPaint = null; paint(e, true); return; }
      drag = { type: 'pan', x: e.clientX, y: e.clientY, tx: view.tx, ty: view.ty };
    });
    stage.addEventListener('pointermove', e => {
      if (!ptrs.has(e.pointerId)) return;
      ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      if (pinch && ptrs.size === 2) {
        const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        const r = stage.getBoundingClientRect(); zoomAt(pinch.s * d / pinch.d / view.s, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top); return;
      }
      if (!drag) return;
      if (drag.type === 'h') { const [x, y] = toImg(e); dragHandle(drag.key, x, y); drawHandles(); syncSliders(); }
      else if (drag.type === 'paint') paint(e);
      else if (drag.type === 'pan') { view.tx = drag.tx + e.clientX - drag.x; view.ty = drag.ty + e.clientY - drag.y; apply(); }
    });
    const up = e => {
      ptrs.delete(e.pointerId);
      if (ptrs.size < 2) pinch = null;
      if (drag && drag.type === 'paint') anim.setMask(maskToTex(mask));
      if (ptrs.size === 0) drag = null;
    };
    stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
    stage.addEventListener('wheel', e => { e.preventDefault(); const r = stage.getBoundingClientRect(); zoomAt(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
    $('.st-zoom', root).addEventListener('click', e => {
      const z = e.target.dataset.z; if (!z) return;
      const W = stage.clientWidth, H = stage.clientHeight;
      if (z === 'in') zoomAt(1.3, W / 2, H / 2); else if (z === 'out') zoomAt(1 / 1.3, W / 2, H / 2); else if (z === 'face') focusFace(); else if (z === 'fit') fit(); else if (z === 'play') setPlay(!playing);
    });
    function setPlay(v) {
      playing = v; $('[data-z=play]', root).textContent = v ? '❚❚' : '▶';
      prevCv.style.display = v ? 'block' : 'none'; imEl.style.opacity = v ? 0 : 1;
      if (v) { anim.setMask(maskToTex(mask)); anim.start(); } else anim.stop();
      drawHandles(); drawMask();
    }

    /* ---------- 面板 ---------- */
    const tabsEl = $('.st-tabs', root), body = $('.st-body', root);
    tabsEl.innerHTML = TABS.map(([k, n]) => `<button data-t="${k}">${n}</button>`).join('');
    tabsEl.addEventListener('click', e => { const t = e.target.dataset.t; if (t) setTab(t); });
    const slider = (key, label, min, max, step, get, set, fmt) => ({ key, label, min, max, step, get, set, fmt });
    const A = () => rig.anim;
    let sliders = [];
    function sliderHTML(s) { return `<div class="slider-row"><span style="width:64px">${s.label}</span><input type="range" data-s="${s.key}" min="${s.min}" max="${s.max}" step="${s.step}" value="${s.get()}"><em data-v="${s.key}">${s.fmt ? s.fmt(s.get()) : (+s.get()).toFixed(2)}</em></div>`; }
    function syncSliders() { sliders.forEach(s => { const i = body.querySelector(`[data-s="${s.key}"]`), v = body.querySelector(`[data-v="${s.key}"]`); if (i && document.activeElement !== i) i.value = s.get(); if (v) v.textContent = s.fmt ? s.fmt(s.get()) : (+s.get()).toFixed(2); }); }
    function setTab(t) {
      tab = t; anim.forceOpen = null; anim.forceMouth = null; if (tapSeq) endTap();
      tabsEl.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
      tip.textContent = TIPS[t];
      const eye = () => rig['eye' + sel];
      let html = '';
      if (t === 'img') {
        sliders = [slider('tol', '去底容差', 10, 90, 1, () => ctx.tol || 38, v => ctx.tol = +v, v => Math.round(v))];
        html = `<div class="btns"><button class="btn red" data-a="replace">更换立绘图片</button><button class="btn" data-a="ai">✨ AI智能抠图</button><button class="btn" data-a="flood">去除纯色背景</button><button class="btn" data-a="orig">恢复原图</button></div>
          ${sliderHTML(sliders[0])}
          <p class="note">AI抠图在你的浏览器本地完成，首次需要下载约40MB模型，请耐心等一会儿。抠图后会重新自动匹配眼睛和嘴巴。</p>`;
      } else if (t === 'eye') {
        sliders = [
          slider('ew', '眼睛宽', 0.003, 0.12, 0.001, () => eye().rx, v => { eye().rx = +v; if (link) rig['eye' + (sel === 'L' ? 'R' : 'L')].rx = +v; }),
          slider('eh', '眼睛高', 0.003, 0.12, 0.001, () => eye().ry, v => { eye().ry = +v; if (link) rig['eye' + (sel === 'L' ? 'R' : 'L')].ry = +v; }),
          slider('er', '倾斜', -0.8, 0.8, 0.01, () => eye().rot || 0, v => { eye().rot = +v; if (link) rig['eye' + (sel === 'L' ? 'R' : 'L')].rot = -v; }),
          slider('cy', '闭眼线位置', -0.6, 0.9, 0.01, () => rig.closeY != null ? rig.closeY : 0.3, v => { rig.closeY = +v; anim.forceOpen = 0.09; if (!playing) setPlay(true); }),
          slider('ec', '闭眼预览', 0, 1, 0.01, () => anim.forceOpen == null ? 1 : anim.forceOpen, v => { anim.forceOpen = +v >= 0.99 ? null : +v; if (!playing) setPlay(true); }),
          slider('eb', '眨眼间隔', 1.5, 8, 0.1, () => A().blinkEvery, v => A().blinkEvery = +v, v => (+v).toFixed(1) + 's')
        ];
        html = `<div class="btns"><button class="btn red" data-a="tap">👆 点选定位（最准）</button><button class="btn" data-a="auto">🎯 自动匹配</button><button class="btn" data-a="blink">测试眨眼</button><button class="btn ${sel === 'L' ? 'on' : ''}" data-a="selL">左眼</button><button class="btn ${sel === 'R' ? 'on' : ''}" data-a="selR">右眼</button><button class="btn ${link ? 'on' : ''}" data-a="link">${link ? '🔗 尺寸联动' : '尺寸独立'}</button></div>
          ${sliders.map(sliderHTML).join('')}
          <p class="note">眨眼只用你原图的像素：上下眼睑往「闭眼线」收拢，眼睛上方的皮肤会自然拉下来盖住。闭眼线偏上或偏下时，拖「闭眼线位置」调到你喜欢的样子。自动匹配会在绿色头部圈内寻找。</p>`;
      } else if (t === 'mouth') {
        sliders = [
          slider('mw', '嘴巴宽', 0.002, 0.08, 0.001, () => rig.mouth.rx, v => rig.mouth.rx = +v),
          slider('mr', '倾斜', -0.8, 0.8, 0.01, () => rig.mouth.rot || 0, v => rig.mouth.rot = +v),
          slider('mb', '嘴角弧度', -0.6, 0.6, 0.01, () => rig.mouth.bow || 0, v => rig.mouth.bow = +v),
          slider('mh', '张嘴高度', 0.002, 0.08, 0.001, () => rig.mouth.ry, v => rig.mouth.ry = +v),
          slider('ma', '张嘴幅度', 0.1, 1.5, 0.01, () => A().mouthAmt, v => A().mouthAmt = +v),
          slider('mp', '张嘴预览', 0, 1.5, 0.01, () => anim.forceMouth == null ? 0 : anim.forceMouth, v => { anim.forceMouth = +v <= 0.01 ? null : +v; if (!playing) setPlay(true); })
        ];
        html = `<div class="slider-row"><span style="width:64px">开合方式</span><select data-sel="mouthMode">${[['talk', '说话（一阵一阵开合）'], ['breath', '慢慢开合'], ['open', '一直微张'], ['off', '不动']].map(([v, n]) => `<option value="${v}" ${A().mouthMode === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
          ${sliders.map(sliderHTML).join('')}
          <div class="btns"><button class="btn red" data-a="tapM">👆 点选嘴巴</button></div>
          <p class="note">张嘴时上唇几乎不动，在嘴角连线下方张开，露出口腔、牙齿和舌头，下巴和脸都不会变形。「嘴角弧度」往正数调是微笑的弧线，往负数调是下撇。说话时开合大小和嘴型会一直变化。</p>`;
      } else if (t === 'head') {
        sliders = [slider('hs', '摆头幅度', 0, 2, 0.01, () => A().head, v => A().head = +v)];
        html = `${sliders.map(sliderHTML).join('')}<p class="note">绿圈内的部分会跟着头一起摆动，范围外的身体保持不动。</p>`;
      } else if (t === 'hair') {
        sliders = [
          slider('bs', '笔刷大小', 4, 60, 1, () => brush.size, v => brush.size = +v, v => Math.round(v)),
          slider('ha', '飘动幅度', 0, 2, 0.01, () => A().hair, v => A().hair = +v),
          slider('hv', '飘动速度', 0.2, 3, 0.01, () => A().hairSpeed, v => A().hairSpeed = +v)
        ];
        html = `<div class="btns"><button class="btn ${brush.on && !brush.erase ? 'on' : ''}" data-a="brush">🖌 画笔</button><button class="btn ${brush.on && brush.erase ? 'on' : ''}" data-a="erase">🧽 橡皮</button><button class="btn ${!brush.on ? 'on' : ''}" data-a="move">✋ 移动画面</button><button class="btn" data-a="automask">自动识别头发</button><button class="btn" data-a="clearmask">清空</button><button class="btn ${brush.show ? 'on' : ''}" data-a="showmask">显示区域</button></div>
          ${sliders.map(sliderHTML).join('')}
          <p class="note">粉色 = 会飘的地方。离头越远飘得越明显，长发、发尾、裙摆涂上效果最好；脸和身体不要涂。</p>`;
      } else if (t === 'act') {
        sliders = [
          slider('ab', '呼吸', 0, 2, 0.01, () => A().breath, v => A().breath = +v),
          slider('as', '身体摇摆', 0, 2, 0.01, () => A().sway, v => A().sway = +v),
          slider('ah', '摆头', 0, 2, 0.01, () => A().head, v => A().head = +v),
          slider('ahr', '发丝飘动', 0, 2, 0.01, () => A().hair, v => A().hair = +v),
          slider('aeb', '眨眼间隔', 1.5, 8, 0.1, () => A().blinkEvery, v => A().blinkEvery = +v, v => (+v).toFixed(1) + 's')
        ];
        html = `<div class="btns"><button class="btn ${A().blink ? 'on' : ''}" data-a="toggleBlink">${A().blink ? '👁 眨眼：开' : '眨眼：关'}</button></div>${sliders.map(sliderHTML).join('')}`;
      }
      body.innerHTML = html;
      drawHandles(); drawMask();
      if ((t === 'eye' || t === 'mouth') && view.s < Math.min(stage.clientWidth, stage.clientHeight) / (rig.head.r * img.height * 4)) focusFace();
    }
    body.addEventListener('input', e => {
      const k = e.target.dataset.s, c = e.target.dataset.c, sl = e.target.dataset.sel;
      if (k) { const s = sliders.find(s => s.key === k); s.set(e.target.value); syncSliders(); drawHandles(); }
      if (c) { rig[c] = e.target.value; }
      if (sl) { rig.anim[sl] = e.target.value; }
    });
    body.addEventListener('click', async e => {
      const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
      if (a === 'auto') {
        const region = rig.head;
        if (OCTools.detectHead) {
          const hb = document.createElement('div');
          hb.className = 'busy';
          hb.innerHTML = '<i></i><span>正在离线识别五官…</span>';
          root.appendChild(hb);
          try { await OCTools.detectHead(img); } finally { hb.remove(); }
        }
        const fresh = OCTools.autoRig(img, rig, region);
        Object.assign(rig, { eyeL: fresh.eyeL, eyeR: fresh.eyeR, mouth: fresh.mouth, head: fresh.head, neck: fresh.neck, lidColor: fresh.lidColor, lashColor: fresh.lashColor, headBox: fresh.headBox, detect: fresh.detect, unsure: fresh.unsure || [] });
        toast(OCTools.rigMessage ? OCTools.rigMessage(fresh, true) : (fresh.found ? '已自动匹配眼睛和嘴巴，可拖动微调' : '没找准，请点「👆 点选定位」'), 3200);
        setTab('eye'); focusFace();
        if (rig.unsure.length) startTap(rig.unsure.indexOf('eye') >= 0 ? ['L', 'R', 'M'] : ['M']);
      }
      if (a === 'tap') { startTap(['L', 'R', 'M']); return; }
      if (a === 'tapM') { startTap(['M']); return; }
      if (a === 'blink') { if (!playing) setPlay(true); anim.forceOpen = null; anim.testBlink(); }
      if (a === 'selL' || a === 'selR') { sel = a.slice(3); setTab('eye'); }
      if (a === 'link') { link = !link; setTab('eye'); }
      if (a === 'brush') { brush.on = true; brush.erase = false; setTab('hair'); }
      if (a === 'erase') { brush.on = true; brush.erase = true; setTab('hair'); }
      if (a === 'move') { brush.on = false; setTab('hair'); }
      if (a === 'showmask') { brush.show = !brush.show; setTab('hair'); }
      if (a === 'automask') { mask = grayToAlpha(OCTools.autoMask(img, rig)); maskCv.width = mask.width; maskCv.height = mask.height; anim.setMask(maskToTex(mask)); drawMask(); toast('已按发色重新识别头发区域'); }
      if (a === 'clearmask') { mask.getContext('2d').clearRect(0, 0, mask.width, mask.height); anim.setMask(maskToTex(mask)); drawMask(); }
      if (a === 'toggleBlink') { rig.anim.blink = !rig.anim.blink; setTab('act'); }
      if (a === 'replace') { close(false); ctx.onReplace && ctx.onReplace(); }
      if (a === 'ai' || a === 'flood' || a === 'orig') {
        const busy = document.createElement('div'); busy.className = 'busy'; busy.innerHTML = `<i></i><span>${a === 'ai' ? '正在加载抠图模型…' : '处理中…'}</span>`; root.appendChild(busy);
        try {
          const res = await ctx.onCut(a, ctx.tol || 38, msg => { busy.querySelector('span').textContent = msg; });
          if (res) { rig = res.rig; mask = res.mask; anim.setRig(rig); setImage(res.img); toast('完成！已重新匹配五官'); }
        } catch (err) { console.error(err); toast(a === 'ai' ? '抠图模型加载失败，可换「去除纯色背景」或上传透明底PNG' : '处理失败'); }
        busy.remove();
      }
    });
    function close(save) {
      anim.stop();
      if (anim.gl) { const ext = anim.gl.getExtension('WEBGL_lose_context'); ext && ext.loseContext(); }
      root.remove();
      if (save) ctx.onSave(rig, mask, img);
    }
    root.querySelector('[data-k=back]').onclick = () => close(false);
    root.querySelector('[data-k=save]').onclick = () => close(true);
    anim.setRig(rig);
    requestAnimationFrame(() => { setImage(img); setTab(tab); prevCv.style.display = 'none'; if (tab === 'eye') focusFace(); });
    Studio.current = { root, anim, get rig() { return rig; }, setPlay, focusFace, setTab, startTap };
  };
  function toast(m) { window.App && App.toast(m); }
  window.Studio = Studio;
})();
