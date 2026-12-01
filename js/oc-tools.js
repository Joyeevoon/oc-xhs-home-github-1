/* OC 工具：自动匹配五官、自动发丝区域、抠图、头像裁剪、取色 */
(function () {
  const T = {};
  T.defaultAnim = () => ({ blink: true, blinkEvery: 3.6, mouthMode: 'talk', mouthAmt: 0.7, hair: 0.6, hairSpeed: 1, head: 0.6, breath: 0.6, sway: 0.5 });

  function px(d, W, x, y) { const i = (y * W + x) * 4; return [d[i], d[i + 1], d[i + 2], d[i + 3]]; }
  function isSkin(r, g, b, a) {
    if (a < 160) return false;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    if (mx < 165) return false;
    const s = (mx - mn) / mx;
    return r >= g - 4 && g >= b - 12 && r - b > 6 && r - b < 120 && s < 0.45 && s > 0.03 && (r + g + b) / 3 > 150;
  }
  function hasAlpha(d) { let n = 0; for (let i = 3; i < d.length; i += 4 * 7) if (d[i] < 250) { n++; if (n > 30) return true; } return false; }
  function toHex(c) { return '#' + c.slice(0, 3).map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
  T.toHex = toHex;

  /* 连通域 */
  function comps(mask, W, H, x0, y0, x1, y1) {
    const lab = new Int32Array(W * H).fill(-1), out = [];
    const st = [];
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const i = y * W + x;
      if (!mask[i] || lab[i] >= 0) continue;
      const c = { id: out.length, n: 0, minx: x, maxx: x, miny: y, maxy: y, sx: 0, sy: 0, pts: [] };
      st.push(i); lab[i] = c.id;
      while (st.length) {
        const j = st.pop(), jx = j % W, jy = (j / W) | 0;
        c.n++; c.sx += jx; c.sy += jy; c.pts.push(j);
        if (jx < c.minx) c.minx = jx; if (jx > c.maxx) c.maxx = jx; if (jy < c.miny) c.miny = jy; if (jy > c.maxy) c.maxy = jy;
        const nb = [j - 1, j + 1, j - W, j + W];
        for (const k of nb) {
          const kx = k % W, ky = (k / W) | 0;
          if (k < 0 || k >= W * H || Math.abs(kx - jx) > 1 || kx < x0 || kx >= x1 || ky < y0 || ky >= y1) continue;
          if (mask[k] && lab[k] < 0) { lab[k] = c.id; st.push(k); }
        }
      }
      out.push(c);
    }
    return { list: out, lab };
  }

  /* 自动匹配眼睛/嘴巴/头部，返回归一化坐标；region={x,y,r} 可限定在头部圆内搜索 */
  T.autoRig = function (img, prev, region) {
    const iw = img.width || img.naturalWidth, ih = img.height || img.naturalHeight, A = iw / ih;
    const W = 320, H = Math.round(W * ih / iw);
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, W, H);
    const d = g.getImageData(0, 0, W, H).data;
    const alpha = hasAlpha(d);
    let bx0 = W, bx1 = 0, by0 = H, by1 = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 40) { if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; }
    if (bx1 <= bx0) { bx0 = 0; bx1 = W - 1; by0 = 0; by1 = H - 1; }
    const bh = by1 - by0, ratio = ih / iw;
    let rx0, rx1, ry0, ry1;
    if (region) {
      const cx = region.x * W, cy = region.y * H, rr = region.r * H;
      rx0 = Math.max(0, Math.round(cx - rr)); rx1 = Math.min(W - 1, Math.round(cx + rr)); ry0 = Math.max(0, Math.round(cy - rr)); ry1 = Math.min(H - 1, Math.round(cy + rr));
    } else {
      const f = ratio > 1.6 ? 0.22 : ratio > 1.25 ? 0.32 : 0.6;
      rx0 = bx0; rx1 = bx1; ry0 = by0; ry1 = Math.round(by0 + bh * f);
    }
    const rh = Math.max(1, ry1 - ry0);
    // 主色（头发/皮肤/衣服）
    const bins = {};
    for (let y = ry0; y <= ry1; y++) for (let x = rx0; x <= rx1; x++) {
      const i = (y * W + x) * 4; if (d[i + 3] < 200) continue;
      const k = (d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4);
      const b = bins[k] || (bins[k] = [0, 0, 0, 0]); b[0] += d[i]; b[1] += d[i + 1]; b[2] += d[i + 2]; b[3]++;
    }
    const dom = Object.values(bins).sort((a, b) => b[3] - a[3]).slice(0, 6).map(b => [b[0] / b[3], b[1] / b[3], b[2] / b[3]]);
    let maxL = 0;
    for (let y = ry0; y <= ry1; y++) for (let x = rx0; x <= rx1; x++) { const i = (y * W + x) * 4; if (d[i + 3] > 200) maxL = Math.max(maxL, d[i] + d[i + 1] + d[i + 2]); }
    const cand = new Uint8Array(W * H);
    for (let y = ry0; y <= ry1; y++) for (let x = rx0; x <= rx1; x++) {
      const i = (y * W + x) * 4; if (d[i + 3] < 200) continue;
      const r = d[i], gg = d[i + 1], b = d[i + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), L = r + gg + b;
      if (mn > 225) continue;
      let near = 999; for (const q of dom) near = Math.min(near, Math.abs(r - q[0]) + Math.abs(gg - q[1]) + Math.abs(b - q[2]));
      const sat = mx ? (mx - mn) / mx : 0;
      if (near > 70 && (L < maxL * 0.62 || sat > 0.3)) cand[y * W + x] = 1;
    }
    // 轻微膨胀，把虹膜和睫毛连成一块
    const dil = new Uint8Array(W * H);
    for (let y = ry0 + 1; y < ry1; y++) for (let x = rx0 + 1; x < rx1; x++) { const j = y * W + x; if (cand[j] || cand[j - 1] || cand[j + 1] || cand[j - W] || cand[j + W]) dil[j] = 1; }
    const cs = comps(dil, W, H, rx0, ry0, rx1 + 1, ry1 + 1).list.filter(k => k.n >= 8 && (k.maxx - k.minx) >= 3 && (k.maxy - k.miny) >= 2);
    let best = null, bs = 0;
    for (let i = 0; i < cs.length; i++) for (let j = 0; j < cs.length; j++) {
      if (i === j) continue;
      const a = cs[i], b = cs[j];
      const ax = (a.minx + a.maxx) / 2, bxx = (b.minx + b.maxx) / 2; if (ax >= bxx) continue;
      const aw = a.maxx - a.minx + 1, bw = b.maxx - b.minx + 1, ah = a.maxy - a.miny + 1, bhh = b.maxy - b.miny + 1;
      const ay = (a.miny + a.maxy) / 2, by = (b.miny + b.maxy) / 2;
      const mw = (aw + bw) / 2, mh = (ah + bhh) / 2;
      const dx = bxx - ax, dy = Math.abs(ay - by);
      if (dy > mh * 0.9 || dx < mw * 1.1 || dx > mw * 5.5) continue;
      const asp = mw / mh; if (asp < 0.35 || asp > 4) continue;
      if (aw > (rx1 - rx0) * 0.4 || bw > (rx1 - rx0) * 0.4) continue;
      const sim = Math.min(a.n, b.n) / Math.max(a.n, b.n), simw = Math.min(aw, bw) / Math.max(aw, bw);
      if (sim < 0.2) continue;
      const rel = ((ay + by) / 2 - ry0) / rh;
      const pos = region ? 1 - Math.abs(rel - 0.5) * 0.8 : 1 - Math.max(0, rel - 0.35) * 0.9;
      const sc = Math.sqrt(a.n + b.n) * sim * simw * (1 - dy / (mh * 1.2)) * pos;
      if (sc > bs) { bs = sc; best = [a, b]; }
    }
    let result;
    if (best) {
      const eye = k => ({ x: (k.minx + k.maxx + 1) / 2 / W, y: (k.miny + k.maxy + 1) / 2 / H, rx: (k.maxx - k.minx + 1) / 2 / H * 1.15, ry: (k.maxy - k.miny + 1) / 2 / H * 1.15, rot: 0 });
      const eL = eye(best[0]), eR = eye(best[1]);
      const ed = (eR.x - eL.x) * A;
      eL.rot = eR.rot = 0;
      const mcx = (eL.x + eR.x) / 2, mcy = (eL.y + eR.y) / 2;
      // 嘴：两眼下方中间
      const tilt = Math.atan2(eR.y - eL.y, (eR.x - eL.x) * A);
      let mouth = null;
      {
        const S = 90 / Math.max(ed, 1e-4);
        const bx = (mcx * A - ed * 0.4), byy = mcy + ed * 0.15, bw2 = ed * 0.8, bh2 = ed * 0.6;
        const MW = Math.max(8, Math.round(bw2 * S)), MH = Math.max(8, Math.round(bh2 * S));
        const mc = document.createElement('canvas'); mc.width = MW; mc.height = MH;
        const mg = mc.getContext('2d', { willReadFrequently: true });
        mg.drawImage(img, bx / A * iw, byy * ih, bw2 / A * iw, bh2 * ih, 0, 0, MW, MH);
        const md = mg.getImageData(0, 0, MW, MH).data, mm = new Uint8Array(MW * MH);
        for (let i = 0; i < MW * MH; i++) {
          const r = md[i * 4], gg = md[i * 4 + 1], b = md[i * 4 + 2], L = r + gg + b;
          if (md[i * 4 + 3] > 200 && ((r - gg > 45 && L < 600) || (L < 330 && r >= b - 10))) mm[i] = 1;
        }
        const ms = comps(mm, MW, MH, 0, 0, MW, MH).list.filter(k => k.n >= 3 && (k.maxx - k.minx) < MW * 0.4 && (k.maxy - k.miny) < MH * 0.3 && k.minx > 0 && k.miny > 0 && k.maxx < MW - 1 && k.maxy < MH - 1);
        let mb = null, mbs = 0;
        for (const k of ms) {
          const kx = (k.minx + k.maxx) / 2 / MW - 0.5, ky = (k.miny + k.maxy) / 2 / MH;
          const dist = Math.hypot(kx * 0.8, (ky - 0.42) * 0.6);
          const sc = Math.pow(k.n, 0.3) / (1 + Math.pow(dist / 0.1, 2));
          if (sc > mbs) { mbs = sc; mb = k; }
        }
        if (mb) {
          const toX = v => (bx + v / MW * bw2) / A, toY = v => byy + v / MH * bh2;
          mouth = { x: toX((mb.minx + mb.maxx + 1) / 2), y: toY((mb.miny + mb.maxy + 1) / 2), rx: Math.max((mb.maxx - mb.minx + 1) / MW * bw2 / 2 * 1.4, ed * 0.11), ry: Math.max((mb.maxy - mb.miny + 1) / MH * bh2 / 2, ed * 0.05) };
        }
      }
      if (!mouth) mouth = { x: mcx, y: mcy + ed * 0.42, rx: ed * 0.12, ry: ed * 0.045 };
      result = { eyeL: eL, eyeR: eR, mouth, found: true };
    } else {
      const cx = region ? region.x : (bx0 + bx1) / 2 / W;
      let ey, ed;
      if (region) { ey = region.y + region.r * 0.15; ed = region.r * 0.75; }
      else { ey = (by0 + bh * (ratio > 1.6 ? 0.13 : ratio > 1.25 ? 0.2 : 0.4)) / H; ed = (bx1 - bx0) / H * (ratio > 1.6 ? 0.2 : 0.25); }
      result = {
        eyeL: { x: cx - ed / A / 2, y: ey, rx: ed * 0.24, ry: ed * 0.26, rot: 0 },
        eyeR: { x: cx + ed / A / 2, y: ey, rx: ed * 0.24, ry: ed * 0.26, rot: 0 },
        mouth: { x: cx, y: ey + ed * 0.7, rx: ed * 0.13, ry: ed * 0.06 }, found: false
      };
    }
    const r = finishRig(result, iw, ih, d, W, H);
    r.anim = prev && prev.anim ? prev.anim : T.defaultAnim();
    r.found = result.found; r.alpha = alpha;
    try { r.mouth = T.snapFeature(img, r.mouth.x, r.mouth.y, 'mouth', r); } catch (e) {}
    T.normMouth(r);
    return r;
  };

  function finishRig(r, iw, ih, d, W, H) {
    const A = iw / ih, ed = Math.abs(r.eyeR.x - r.eyeL.x) * A;
    const mx = (r.eyeL.x + r.eyeR.x) / 2, my = (r.eyeL.y + r.eyeR.y) / 2;
    r.head = { x: mx, y: my - ed * 0.25, r: ed * 1.55 };
    r.neck = { x: mx, y: my + ed * 1.25 };
    // 取色：眼皮（眼睛上方肤色）、睫毛（眼上缘最暗）、嘴
    const sample = (nx, ny) => { const x = Math.max(0, Math.min(W - 1, Math.round(nx * W))), y = Math.max(0, Math.min(H - 1, Math.round(ny * H))); return px(d, W, x, y); };
    const okSkin = p => { const mx = Math.max(p[0], p[1], p[2]), mn = Math.min(p[0], p[1], p[2]); return p[3] > 200 && p[0] + p[1] + p[2] > 560 && p[0] >= p[2] && (mx - mn) / mx < 0.2; };
    const skins = [];
    for (const e of [r.eyeL, r.eyeR]) {
      for (let k = -3; k <= 3; k++) {
        for (const off of [1.6, 2.2]) { const p = sample(e.x + k * e.rx / A * 0.25, e.y + e.ry * off); if (okSkin(p)) skins.push(p); }
        const p2 = sample(e.x + (k < 0 ? -1 : 1) * e.rx / A * 1.5, e.y + k * e.ry * 0.2); if (okSkin(p2)) skins.push(p2);
      }
    }
    let lid = [252, 228, 218];
    if (skins.length) { skins.sort((a, b) => (b[0] + b[1] + b[2]) - (a[0] + a[1] + a[2])); lid = skins[Math.floor(skins.length * 0.2)]; }
    let dark = [60, 40, 45], dv = 999;
    for (const e of [r.eyeL, r.eyeR]) for (let k = -4; k <= 4; k++) for (let j = -9; j <= -4; j++) {
      const p = sample(e.x + k * e.rx / A * 0.18, e.y + j * e.ry * 0.1); const v = p[0] + p[1] + p[2];
      if (p[3] > 150 && v < dv) { dv = v; dark = p; }
    }
    r.lidColor = toHex(lid); r.lashColor = toHex(dark.map(v => v * 0.9)); r.mouthColor = '#8a2f43';
    return r;
  }


  /* 点选吸附：在点击位置附近找眼睛/嘴巴的轮廓 */
  T.snapFeature = function (img, nx, ny, kind, rig) {
    const iw = img.width || img.naturalWidth, ih = img.height || img.naturalHeight, A = iw / ih;
    const ed = rig && rig.head && rig.head.r > 0.005 ? rig.head.r / 1.55 : 0.06;
    const win = kind === 'eye' ? ed * 0.9 : ed * 0.55;
    const N = 140, S = N / win;
    const x0 = nx * A - win / 2, y0 = ny - win / 2;
    const c = document.createElement('canvas'); c.width = c.height = N;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, x0 / A * iw, y0 * ih, win / A * iw, win * ih, 0, 0, N, N);
    const d = g.getImageData(0, 0, N, N).data;
    // 在 3 倍大的范围里统计皮肤/头发等主色，避免把眼睛本身当成背景
    const ctxW = win * 3, c2 = document.createElement('canvas'); c2.width = c2.height = 120;
    const g2 = c2.getContext('2d', { willReadFrequently: true });
    g2.drawImage(img, (nx * A - ctxW / 2) / A * iw, (ny - ctxW / 2) * ih, ctxW / A * iw, ctxW * ih, 0, 0, 120, 120);
    const d2 = g2.getImageData(0, 0, 120, 120).data, bins = {};
    for (let i = 0; i < 120 * 120; i++) { if (d2[i * 4 + 3] < 200) continue; const k = (d2[i * 4] >> 4) + ',' + (d2[i * 4 + 1] >> 4) + ',' + (d2[i * 4 + 2] >> 4); const bb = bins[k] || (bins[k] = [0, 0, 0, 0]); bb[0] += d2[i * 4]; bb[1] += d2[i * 4 + 1]; bb[2] += d2[i * 4 + 2]; bb[3]++; }
    const dom = Object.values(bins).sort((p, q) => q[3] - p[3]).slice(0, 4).map(bb => [bb[0] / bb[3], bb[1] / bb[3], bb[2] / bb[3]]);
    let maxL = 0; for (let i = 0; i < N * N; i++) if (d[i * 4 + 3] > 200) maxL = Math.max(maxL, d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]);
    const m = new Uint8Array(N * N);
    for (let i = 0; i < N * N; i++) {
      const r = d[i * 4], gg = d[i * 4 + 1], b = d[i * 4 + 2], a = d[i * 4 + 3]; if (a < 160) continue;
      const L = r + gg + b, mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), sat = mx ? (mx - mn) / mx : 0;
      let near = 999; for (const q of dom) near = Math.min(near, Math.abs(r - q[0]) + Math.abs(gg - q[1]) + Math.abs(b - q[2]));
      if (kind === 'eye') { if (near > 60 && mn < 235 && (L < maxL * 0.68 || sat > 0.28)) m[i] = 1; }
      else if (near > 40 && ((r - gg > 30 && L < 640) || L < 380)) m[i] = 1;
    }
    // 开运算：先腐蚀去掉头发描线等细线，再膨胀回来
    const erode = src => { const o = new Uint8Array(N * N); for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const j = y * N + x; if (src[j] && src[j - 1] && src[j + 1] && src[j - N] && src[j + N] && src[j - N - 1] && src[j - N + 1] && src[j + N - 1] && src[j + N + 1]) o[j] = 1; } return o; };
    const dilate = src => { const o = new Uint8Array(N * N); for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const j = y * N + x; if (src[j] || src[j - 1] || src[j + 1] || src[j - N] || src[j + N] || src[j - N - 1] || src[j - N + 1] || src[j + N - 1] || src[j + N + 1]) o[j] = 1; } return o; };
    const dil = kind === 'eye' ? dilate(dilate(erode(erode(m)))) : dilate(m);
    const cs = comps(dil, N, N, 0, 0, N, N).list.filter(k => k.n >= 4);
    let best = null, bs = -1;
    for (const k of cs) {
      const cx = (k.minx + k.maxx) / 2 - N / 2, cy = (k.miny + k.maxy) / 2 - N / 2;
      const inside = N / 2 >= k.minx - 3 && N / 2 <= k.maxx + 3 && N / 2 >= k.miny - 3 && N / 2 <= k.maxy + 3;
      const sc = Math.sqrt(k.n) / (1 + Math.hypot(cx, cy) / (N * 0.12)) * (inside ? 2.5 : 1);
      if ((k.maxx - k.minx) > N * 0.85 || (k.maxy - k.miny) > N * 0.85) continue;
      if (sc > bs) { bs = sc; best = k; }
    }
    const toN = v => v / S;
    if (!best) return kind === 'eye' ? { x: nx, y: ny, rx: ed * 0.24, ry: ed * 0.26, rot: 0 } : { x: nx, y: ny, rx: ed * 0.1, ry: ed * 0.1, rot: 0, bow: 0, v: 2 };
    const cx = (x0 + toN((best.minx + best.maxx + 1) / 2)) / A, cy = y0 + toN((best.miny + best.maxy + 1) / 2);
    const rx = toN((best.maxx - best.minx + 1) / 2), ry = toN((best.maxy - best.miny + 1) / 2);
    if (kind === 'mouth') {
      // 嘴角：最左、最右两列像素的平均高度 → 倾斜角
      let lx = 1e9, rx2 = -1, ly = 0, ln = 0, ry2 = 0, rn = 0;
      for (const j of best.pts) { const x = j % N; if (x < lx) lx = x; if (x > rx2) rx2 = x; }
      for (const j of best.pts) { const x = j % N, y = (j / N) | 0; if (x <= lx + 1) { ly += y; ln++; } if (x >= rx2 - 1) { ry2 += y; rn++; } }
      ly /= ln || 1; ry2 /= rn || 1;
      let ang = rx2 - lx >= 4 ? Math.atan2(ry2 - ly, rx2 - lx) : 0;
      ang = Math.max(-0.6, Math.min(0.6, ang));
      const hl = Math.max(toN((rx2 - lx + 1) / 2), ed * 0.07);
      const lcx = (x0 + toN((lx + rx2 + 1) / 2)) / A, lcy = y0 + toN((ly + ry2) / 2 + 0.5);
      return { x: lcx, y: lcy, rx: hl, ry: Math.max(hl * 0.9, ed * 0.08), rot: ang, bow: 0, v: 2 };
    }
    if (kind === 'eye') {
      let ery = ry * 1.12, ecy = cy;
      const erx = rx * 1.08;
      if (ery < erx * 0.8) { const top = cy - ery; ery = erx * 0.9; ecy = top + ery; }
      return { x: cx, y: ecy, rx: erx, ry: ery, rot: 0 };
    }
    return { x: cx, y: cy, rx: Math.max(rx * 1.25, ed * 0.08), ry: Math.max(ry * 1.1, ed * 0.03) };
  };
  T.headFromEyes = function (r, iw, ih) {
    const A = iw / ih, ed = Math.abs(r.eyeR.x - r.eyeL.x) * A;
    const mx = (r.eyeL.x + r.eyeR.x) / 2, my = (r.eyeL.y + r.eyeR.y) / 2;
    r.head = { x: mx, y: my - ed * 0.25, r: ed * 1.55 };
    r.neck = { x: mx, y: my + ed * 1.25 };
  };

  /* 旧版嘴巴数据（椭圆）→ 嘴角连线：x,y 中心，rx 半宽，ry 张嘴高度，rot 倾斜，bow 弧度 */
  T.normMouth = function (r) {
    const m = r && r.mouth; if (!m || m.v === 2) return r;
    m.rot = m.rot || 0; m.bow = m.bow || 0; m.ry = Math.max(m.ry || 0, m.rx * 0.9); m.v = 2;
    return r;
  };

  /* 自动发丝区域：按刘海取发色，排除脸部 */
  T.autoMask = function (img, rig, mw = 256) {
    const iw = img.width || img.naturalWidth, ih = img.height || img.naturalHeight, A = iw / ih;
    const MW = mw, MH = Math.round(mw / A);
    const c = document.createElement('canvas'); c.width = MW; c.height = MH;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, MW, MH);
    const id = g.getImageData(0, 0, MW, MH), d = id.data;
    const ed = Math.abs(rig.eyeR.x - rig.eyeL.x) * A || 0.05;
    const fx = (rig.eyeL.x + rig.eyeR.x) / 2 * A, fy = (rig.eyeL.y + rig.eyeR.y) / 2;
    const cols = [];
    for (let k = -4; k <= 4; k++) for (const j of [0.75, 0.95, 1.15]) {
      const X = fx + k * ed * 0.12, Y = fy - ed * j;
      const x = Math.round(X / A * MW), y = Math.round(Y * MH);
      if (x >= 0 && y >= 0 && x < MW && y < MH) { const i = (y * MW + x) * 4; if (d[i + 3] > 200 && !isSkin(d[i], d[i + 1], d[i + 2], d[i + 3])) cols.push([d[i], d[i + 1], d[i + 2]]); }
    }
    let hc = null;
    if (cols.length) { cols.sort((a, b) => (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2])); hc = cols[Math.floor(cols.length / 2)]; }
    const out = g.createImageData(MW, MH), o = out.data;
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      const i = (y * MW + x) * 4, a = d[i + 3] / 255;
      const X = x / MW * A, Y = y / MH;
      let w = 0;
      if (a > 0.1) {
        let sim = 0.35;
        if (hc) { const dd = Math.hypot(d[i] - hc[0], d[i + 1] - hc[1], d[i + 2] - hc[2]); sim = 1 - Math.min(1, Math.max(0, (dd - 22) / 45)); }
        const fdx = (X - fx) / (ed * 1.05), fdy = (Y - (fy + ed * 0.2)) / (ed * 1.25);
        const notFace = Math.min(1, Math.max(0, (Math.hypot(fdx, fdy) - 1) / 0.45));
        const vy = Math.min(1, Math.max(0, (Y - (fy - ed * 2.2)) / (ed * 0.6))) * (1 - Math.min(1, Math.max(0, (Y - (fy + ed * 7)) / (ed * 2.5))));
        const below = Math.min(1, Math.max(0, (Y - (fy + ed * 1.2)) / (ed * 0.6)));
        const core = 1 - below * (1 - Math.min(1, Math.max(0, (Math.abs(X - fx) - ed * 0.85) / (ed * 0.7))));
        w = a * sim * notFace * vy * core;
      }
      const v = Math.round(Math.min(1, w * 1.4) * 255);
      o[i] = o[i + 1] = o[i + 2] = v; o[i + 3] = 255;
    }
    g.putImageData(out, 0, 0);
    return c;
  };
  /* 模糊扩散遮罩（兼容不支持 ctx.filter 的浏览器） */
  T.softMask = function (mask) {
    const W = mask.width, H = mask.height;
    const s = document.createElement('canvas'); s.width = Math.max(2, W >> 3); s.height = Math.max(2, H >> 3);
    const sg = s.getContext('2d'); sg.imageSmoothingQuality = 'high'; sg.drawImage(mask, 0, 0, s.width, s.height);
    const out = document.createElement('canvas'); out.width = W; out.height = H;
    const og = out.getContext('2d'); og.imageSmoothingQuality = 'high';
    og.drawImage(s, 0, 0, W, H);
    og.globalCompositeOperation = 'lighten'; og.globalAlpha = 0.8; og.drawImage(mask, 0, 0);
    return out;
  };

  /* AI 抠图（浏览器端，首次需下载模型） */
  T.aiCutout = async function (canvas, onProgress) {
    const mod = await import(new URL('vendor/imgly.bundle.mjs', document.baseURI).href);
    const blob = await Store.canvasBlob(canvas, 'image/png');
    const fn = mod.removeBackground || mod.default;
    const out = await fn(blob, {
      publicPath: new URL('vendor/bgr/', document.baseURI).href, model: 'isnet_quint8', device: 'cpu', output: { format: 'image/png' },
      progress: (key, cur, tot) => onProgress && onProgress(key, cur, tot)
    });
    const url = URL.createObjectURL(out);
    const img = await Store.loadImg(url); URL.revokeObjectURL(url);
    const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height;
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return T.trim(c);
  };
  /* 去除与四周边缘相连的纯色背景 */
  T.floodCutout = function (canvas, tol = 38) {
    const W = canvas.width, H = canvas.height;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(canvas, 0, 0);
    const id = g.getImageData(0, 0, W, H), d = id.data;
    const seen = new Uint8Array(W * H), st = [];
    const edgeSeeds = [];
    for (let x = 0; x < W; x += 4) { edgeSeeds.push(x, (H - 1) * W + x); }
    for (let y = 0; y < H; y += 4) { edgeSeeds.push(y * W, y * W + W - 1); }
    for (const s of edgeSeeds) {
      if (seen[s]) continue;
      const r0 = d[s * 4], g0 = d[s * 4 + 1], b0 = d[s * 4 + 2];
      st.push(s); seen[s] = 1;
      while (st.length) {
        const j = st.pop(), jx = j % W;
        d[j * 4 + 3] = 0;
        for (const k of [j - 1, j + 1, j - W, j + W]) {
          if (k < 0 || k >= W * H || seen[k] || Math.abs((k % W) - jx) > 1) continue;
          const dd = Math.abs(d[k * 4] - r0) + Math.abs(d[k * 4 + 1] - g0) + Math.abs(d[k * 4 + 2] - b0);
          if (dd < tol * 1.6 && d[k * 4 + 3] > 0) { seen[k] = 1; st.push(k); }
        }
      }
    }
    g.putImageData(id, 0, 0);
    return T.trim(c);
  };
  /* 裁掉透明边 */
  T.trim = function (c) {
    const W = c.width, H = c.height, d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data;
    let x0 = W, x1 = -1, y0 = H, y1 = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 12) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return c;
    const m = 4; x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(W - 1, x1 + m); y1 = Math.min(H - 1, y1 + m);
    const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1;
    o.getContext('2d').drawImage(c, -x0, -y0);
    return o;
  };
  /* 根据眼睛位置裁出头像 */
  T.faceCrop = function (img, rig, size = 240, bg) {
    const iw = img.width || img.naturalWidth, ih = img.height || img.naturalHeight;
    const c = document.createElement('canvas'); c.width = c.height = size;
    const g = c.getContext('2d');
    if (bg) { const gr = g.createLinearGradient(0, 0, size, size); gr.addColorStop(0, bg[0]); gr.addColorStop(1, bg[1]); g.fillStyle = gr; g.fillRect(0, 0, size, size); }
    let cx = iw / 2, cy = ih * 0.2, s = Math.min(iw, ih) * 0.5;
    if (rig) { const ed = Math.abs(rig.eyeR.x - rig.eyeL.x) * iw; cx = (rig.eyeL.x + rig.eyeR.x) / 2 * iw; cy = (rig.eyeL.y + rig.eyeR.y) / 2 * ih + ed * 0.25; s = Math.max(ed * 3.4, 20); }
    g.drawImage(img, cx - s / 2, cy - s / 2, s, s, 0, 0, size, size);
    return c;
  };
  /* 取主色 */
  T.dominant = function (img, region) {
    const c = document.createElement('canvas'); c.width = 40; c.height = 60;
    const g = c.getContext('2d', { willReadFrequently: true });
    const iw = img.width, ih = img.height, R = region || [0, 0.45, 1, 1];
    g.drawImage(img, R[0] * iw, R[1] * ih, (R[2] - R[0]) * iw, (R[3] - R[1]) * ih, 0, 0, 40, 60);
    const d = g.getImageData(0, 0, 40, 60).data, bins = {};
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 200) continue;
      const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]);
      if (mx > 245 && mn > 235) continue;
      const k = (d[i] >> 5) + ',' + (d[i + 1] >> 5) + ',' + (d[i + 2] >> 5);
      const b = bins[k] || (bins[k] = [0, 0, 0, 0]); b[0] += d[i]; b[1] += d[i + 1]; b[2] += d[i + 2]; b[3]++;
    }
    const score = b => { const r = b[0] / b[3], g2 = b[1] / b[3], bb = b[2] / b[3], mx = Math.max(r, g2, bb), mn = Math.min(r, g2, bb); return b[3] * (0.15 + (mx ? (mx - mn) / mx : 0)); };
    const best = Object.values(bins).sort((a, b) => score(b) - score(a))[0];
    return best ? [best[0] / best[3], best[1] / best[3], best[2] / best[3]] : [240, 200, 210];
  };
  window.OCTools = T;
})();
