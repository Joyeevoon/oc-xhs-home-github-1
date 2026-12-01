/* 五官识别（小工具版，全部离线）：
 *   ① 头部：YOLOv8n 头部检测（HeadNet，deepghs/anime_head_detection）
 *   ② 眼睛：在头框里跑 YOLOv8n 眼睛检测（deepghs/anime_eye_detection），睁眼、闭眼、眨眼都能框出
 *   ③ 嘴巴：以两只眼睛为基准（眼距、头部倾斜），在眼睛下方的脸部区域逐像素找与肤色明显不同的嘴部线条/口腔
 * 不按比例“猜”位置：哪一项没认出来，就记进 rig.unsure，并由界面提示用户点选，不冒充识别结果。
 * 头部都没认出时，退回原来的整图像素匹配，同样只在真的找到一对眼睛时才算识别成功。 */
(function () {
  var T = window.OCTools;
  if (!T || !window.HeadNet || T.detectHead) return;
  var orig = T.autoRig, cache = new WeakMap();

  function hasAlpha(img) {
    var wh = dims(img), W = 320, H = Math.max(1, Math.round(W * wh[1] / wh[0]));
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    var g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, W, H);
    var d = g.getImageData(0, 0, W, H).data, n = 0;
    for (var i = 3; i < d.length; i += 28) if (d[i] < 250) { n++; if (n > 30) return true; }
    return false;
  }
  function dims(img) { return [img.naturalWidth || img.width, img.naturalHeight || img.height]; }

  /* ---------- 眼睛：在头框里检测，再挑出最像“一双眼睛”的两个框 ---------- */
  function pickEyes(cands, hb) {
    var hw = hb.x1 - hb.x0, hh = hb.y1 - hb.y0;
    var ok = cands.filter(function (b) {
      var cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, w = b.x1 - b.x0;
      return cx > hb.x0 - hw * 0.05 && cx < hb.x1 + hw * 0.05 && cy > hb.y0 + hh * 0.15 && cy < hb.y1 + hh * 0.05 && w > hw * 0.03 && w < hw * 0.5;
    });
    var best = null, bs = 0;
    for (var i = 0; i < ok.length; i++) for (var j = 0; j < ok.length; j++) {
      if (i === j) continue;
      var a = ok[i], b = ok[j];
      var ax = (a.x0 + a.x1) / 2, bx = (b.x0 + b.x1) / 2; if (ax >= bx) continue;
      var ay = (a.y0 + a.y1) / 2, by = (b.y0 + b.y1) / 2;
      var aw = a.x1 - a.x0, bw = b.x1 - b.x0, mw = (aw + bw) / 2;
      var dx = bx - ax, dy = Math.abs(by - ay), d = Math.hypot(dx, dy);
      if (dy > dx * 0.75 || d < mw * 0.9 || d > hw * 0.85) continue;
      var sim = Math.min(aw, bw) / Math.max(aw, bw); if (sim < 0.3) continue;
      var s = (a.score + b.score) * (0.6 + 0.4 * sim);
      if (s > bs) { bs = s; best = [a, b]; }
    }
    return { pair: best, all: ok };
  }

  T.detectHead = async function (img) {
    if (cache.has(img)) return cache.get(img).box;
    var wh = dims(img), iw = wh[0], ih = wh[1];
    var res = { box: null, eyes: null, eyeCount: 0 };
    try {
      var box = await HeadNet.detect(img, { size1: 320, size2: 224 });
      if (box && !(box.score < 0.3 || box.x1 - box.x0 < 0.02 || box.y1 - box.y0 < 0.02)) res.box = box;
    } catch (e) { res.box = null; }
    if (res.box) {
      try {
        var b = res.box, hx0 = b.x0 * iw, hy0 = b.y0 * ih, hw = (b.x1 - b.x0) * iw, hh = (b.y1 - b.y0) * ih;
        var sx = Math.max(0, hx0 - hw * 0.1), sy = Math.max(0, hy0 - hh * 0.05);
        var sw = Math.min(iw, hx0 + hw * 1.1) - sx, sh = Math.min(ih, hy0 + hh * 1.05) - sy;
        var cands = await HeadNet.detectIn('eyenet', img, sx, sy, sw, sh, 320, 0.2);
        var pk = pickEyes(cands, { x0: hx0, y0: hy0, x1: hx0 + hw, y1: hy0 + hh });
        res.eyes = pk.pair; res.eyeCount = pk.pair ? 2 : pk.all.length;
      } catch (e) { res.eyes = null; }
    }
    cache.set(img, res);
    return res.box;
  };
  T.headBoxOf = function (img) { var r = cache.get(img); return r ? r.box : null; };

  /* ---------- 嘴巴：眼睛下方、沿脸部朝向取一块区域逐像素找 ---------- */
  function findMouth(img, eL, eR) {
    var wh = dims(img), iw = wh[0], ih = wh[1];
    var Lx = eL[0], Ly = eL[1], Rx = eR[0], Ry = eR[1];
    var ed = Math.hypot(Rx - Lx, Ry - Ly), ux = (Rx - Lx) / ed, uy = (Ry - Ly) / ed, nx = -uy, ny = ux;
    var Mx = (Lx + Rx) / 2, My = (Ly + Ry) / 2;
    var B0 = 0.3, B1 = 1.2, HALF = 0.55;            // 眼睛连线下方 0.3–1.2 倍眼距，左右各 0.55 倍
    var S = 120 / ed, W = Math.round(ed * HALF * 2 * S), H = Math.round(ed * (B1 - B0) * S);
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    var g = c.getContext('2d', { willReadFrequently: true });
    g.setTransform(S * ux, S * nx, S * uy, S * ny, W / 2 - S * (ux * Mx + uy * My), -S * ed * B0 - S * (nx * Mx + ny * My));
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, 0, 0);
    var d = g.getImageData(0, 0, W, H).data, N = W * H;
    // 肤色：区域中上部（嘴上方、鼻子两侧）最常见的颜色
    var bins = {};
    for (var y = 0; y < H * 0.45; y++) for (var x = Math.round(W * 0.2); x < W * 0.8; x++) {
      var i = (y * W + x) * 4; if (d[i + 3] < 200) continue;
      var k = (d[i] >> 3) + ',' + (d[i + 1] >> 3) + ',' + (d[i + 2] >> 3);
      var bb = bins[k] || (bins[k] = [0, 0, 0, 0]); bb[0] += d[i]; bb[1] += d[i + 1]; bb[2] += d[i + 2]; bb[3]++;
    }
    var top = Object.keys(bins).map(function (k) { return bins[k]; }).sort(function (a, b) { return b[3] - a[3]; })[0];
    if (!top) return null;
    var sk = [top[0] / top[3], top[1] / top[3], top[2] / top[3]], skL = sk[0] + sk[1] + sk[2];
    // 嘴部像素：比肤色明显暗，或明显更红/更饱和（口腔、舌头），排除透明背景。
    // 先用严格阈值；找不到时放宽一档找淡色细线嘴，但形状必须是横向细线、位置在脸中线上。
    var pass = function (strict) {
      var m = new Uint8Array(N), con = new Float32Array(N);
      var D1 = strict ? 95 : 48, F1 = strict ? 95 : 50, R1 = strict ? 45 : 22, F2 = strict ? 80 : 40, D2 = strict ? 25 : 10;
      for (var p = 0; p < N; p++) {
        var q = p * 4; if (d[q + 3] < 160) continue;
        var r = d[q], gg = d[q + 1], b = d[q + 2], L = r + gg + b;
        var diff = Math.abs(r - sk[0]) + Math.abs(gg - sk[1]) + Math.abs(b - sk[2]);
        var dark = skL - L, red = (r - gg) - (sk[0] - sk[1]);
        if ((dark > D1 && diff > F1) || (red > R1 && diff > F2 && dark > D2)) { m[p] = 1; con[p] = diff; }
      }
      return pick(m, con, strict);
    };
    var pick = function (m, con, strict) {
      // 连通域
      var lab = new Int32Array(N), comps = [], stack = [];
      for (var s0 = 0; s0 < N; s0++) {
        if (!m[s0] || lab[s0]) continue;
        var cm = { n: 0, minx: W, maxx: 0, miny: H, maxy: 0, sx: 0, sy: 0, c: 0, pts: [] };
        lab[s0] = comps.length + 1; stack.push(s0);
        while (stack.length) {
          var t = stack.pop(), tx = t % W, ty = (t / W) | 0;
          cm.n++; cm.sx += tx; cm.sy += ty; cm.c += con[t]; cm.pts.push(t);
          if (tx < cm.minx) cm.minx = tx; if (tx > cm.maxx) cm.maxx = tx; if (ty < cm.miny) cm.miny = ty; if (ty > cm.maxy) cm.maxy = ty;
          for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
            var xx = tx + dx, yy = ty + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
            var o = yy * W + xx; if (m[o] && !lab[o]) { lab[o] = lab[s0]; stack.push(o); }
          }
        }
        comps.push(cm);
      }
      var best = null, bs = 0, unit = 120;   // unit = 一倍眼距的像素数
      comps.forEach(function (k) {
        var w = k.maxx - k.minx + 1, h = k.maxy - k.miny + 1;
        if (k.n < 6 || w < unit * 0.04) return;
        if (w > unit * 0.62 || h > unit * 0.5) return;                 // 下巴线、手、衣领等大块
        if (!strict && (w < h * 1.6 || h > unit * 0.12)) return;      // 放宽档只认横向细线
        if (k.minx <= 0 || k.maxx >= W - 1 || k.maxy >= H - 1) return;   // 贴边的是脸部轮廓或头发
        var ca = (k.sx / k.n - W / 2) / unit, cb = k.sy / k.n / unit + B0;
        if (Math.abs(ca) > 0.3 || cb < 0.38) return;                   // 偏离中线 / 太靠上（鼻子）
        var shape = Math.min(1.5, w / Math.max(h, 1)) / 1.5 * 0.6 + 0.4;
        var sc = Math.sqrt(k.n) * (k.c / k.n / 200) * shape * Math.exp(-Math.pow(ca / 0.18, 2)) * Math.exp(-Math.pow((cb - 0.7) / 0.3, 2));
        if (sc > bs) { bs = sc; best = k; }
      });
      if (!best || bs < (strict ? 1.2 : 0.9)) return null;
      // 同一张嘴常被牙齿/口腔分成上唇线、下唇线、嘴角几段：把紧挨着的几段并进来
      var u = { n: best.n, minx: best.minx, maxx: best.maxx, miny: best.miny, maxy: best.maxy, pts: best.pts.slice() }, grew = true;
      while (grew) {
        grew = false;
        comps.forEach(function (k) {
          if (k.merged || k === best || k.n < 3) return;
          if (k.minx <= 0 || k.maxx >= W - 1 || k.maxy >= H - 1) return;
          var gx = Math.max(0, Math.max(k.minx - u.maxx, u.minx - k.maxx)), gy = Math.max(0, Math.max(k.miny - u.maxy, u.miny - k.maxy));
          var nw = Math.max(u.maxx, k.maxx) - Math.min(u.minx, k.minx), nh = Math.max(u.maxy, k.maxy) - Math.min(u.miny, k.miny);
          if (gx > unit * 0.08 || gy > unit * 0.1 || nw > unit * 0.62 || nh > unit * 0.4) return;
          k.merged = true; grew = true;
          u.minx = Math.min(u.minx, k.minx); u.maxx = Math.max(u.maxx, k.maxx); u.miny = Math.min(u.miny, k.miny); u.maxy = Math.max(u.maxy, k.maxy);
          u.pts = u.pts.concat(k.pts); u.n += k.n;
        });
      }
      return { k: u, s: bs };
    };
    var hit = pass(true) || pass(false);
    if (!hit) return null;
    var best = hit.k, bs = hit.s;
    // 嘴角：最左、最右列的平均高度
    var lx = best.minx, rx2 = best.maxx, ly = 0, ln = 0, ry2 = 0, rn = 0;
    best.pts.forEach(function (j) { var x = j % W, y = (j / W) | 0; if (x <= lx + 1) { ly += y; ln++; } if (x >= rx2 - 1) { ry2 += y; rn++; } });
    ly /= ln || 1; ry2 /= rn || 1;
    var toImg = function (lxp, lyp) {   // 局部像素 → 原图像素
      var a = (lxp - W / 2) / S, bq = lyp / S + ed * B0;
      return [Mx + ux * a + nx * bq, My + uy * a + ny * bq];
    };
    var pl = toImg(lx, ly), pr = toImg(rx2 + 1, ry2), mid = [(pl[0] + pr[0]) / 2, (pl[1] + pr[1]) / 2];
    var hl = Math.max(Math.hypot(pr[0] - pl[0], pr[1] - pl[1]) / 2, ed * 0.07);
    var ang = Math.max(-0.6, Math.min(0.6, Math.atan2(pr[1] - pl[1], pr[0] - pl[0])));
    return { x: mid[0] / iw, y: mid[1] / ih, rx: hl / ih, ry: Math.max(hl * 0.9, ed * 0.08) / ih, rot: ang, bow: 0, v: 2, score: bs };
  }

  /* ---------- 由眼框得到旋转后的眼睛椭圆 ---------- */
  function eyeFromBox(b, tilt, iw, ih) {
    var W = (b.x1 - b.x0) / 2, H = (b.y1 - b.y0) / 2, c = Math.cos(tilt), s = Math.sin(tilt), c2 = c * c - s * s;
    var rx = W, ry = H;
    if (Math.abs(c2) > 0.35) {   // 外接框 → 旋转椭圆半轴
      var rx2 = (W * W * c * c - H * H * s * s) / c2, ry2 = (H * H * c * c - W * W * s * s) / c2;
      if (rx2 > 0 && ry2 > 0) { rx = Math.sqrt(rx2); ry = Math.sqrt(ry2); }
    }
    rx *= 1.06; ry = Math.max(ry * 1.06, rx * 0.5);
    return { x: (b.x0 + b.x1) / 2 / iw, y: (b.y0 + b.y1) / 2 / ih, rx: rx / ih, ry: ry / ih, rot: tilt };
  }

  /* ---------- 取色（眼皮/睫毛），与原版一致 ---------- */
  function colors(img, r) {
    var wh = dims(img), iw = wh[0], ih = wh[1], A = iw / ih, W = 320, H = Math.round(W * ih / iw);
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    var g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, W, H);
    var d = g.getImageData(0, 0, W, H).data;
    var sample = function (nx, ny) { var x = Math.max(0, Math.min(W - 1, Math.round(nx * W))), y = Math.max(0, Math.min(H - 1, Math.round(ny * H))), i = (y * W + x) * 4; return [d[i], d[i + 1], d[i + 2], d[i + 3]]; };
    var okSkin = function (p) { var mx = Math.max(p[0], p[1], p[2]), mn = Math.min(p[0], p[1], p[2]); return p[3] > 200 && p[0] + p[1] + p[2] > 560 && p[0] >= p[2] && (mx - mn) / mx < 0.2; };
    var skins = [];
    [r.eyeL, r.eyeR].forEach(function (e) {
      for (var k = -3; k <= 3; k++) {
        [1.6, 2.2].forEach(function (off) { var p = sample(e.x + k * e.rx / A * 0.25, e.y + e.ry * off); if (okSkin(p)) skins.push(p); });
        var p2 = sample(e.x + (k < 0 ? -1 : 1) * e.rx / A * 1.5, e.y + k * e.ry * 0.2); if (okSkin(p2)) skins.push(p2);
      }
    });
    var lid = [252, 228, 218];
    if (skins.length) { skins.sort(function (a, b) { return (b[0] + b[1] + b[2]) - (a[0] + a[1] + a[2]); }); lid = skins[Math.floor(skins.length * 0.2)]; }
    var dark = [60, 40, 45], dv = 999;
    [r.eyeL, r.eyeR].forEach(function (e) {
      for (var k = -4; k <= 4; k++) for (var j = -9; j <= -4; j++) {
        var p = sample(e.x + k * e.rx / A * 0.18, e.y + j * e.ry * 0.1), v = p[0] + p[1] + p[2];
        if (p[3] > 150 && v < dv) { dv = v; dark = p; }
      }
    });
    var hex = function (p) { return '#' + p.slice(0, 3).map(function (v) { return ('0' + Math.round(Math.max(0, Math.min(255, v))).toString(16)).slice(-2); }).join(''); };
    r.lidColor = hex(lid); r.lashColor = hex(dark.map(function (v) { return v * 0.9; })); r.mouthColor = '#8a2f43';
  }

  T.autoRig = function (img, prev, region) {
    var res = cache.get(img);
    if (!res || !res.box) {
      // 没识别到头部：退回整图像素匹配；没配成一对眼睛时如实标记
      var o = orig.call(T, img, prev, region);
      o.detect = 'pixel';
      o.unsure = o.found ? [] : ['eye', 'mouth'];
      return o;
    }
    var wh = dims(img), iw = wh[0], ih = wh[1], A = iw / ih, box = res.box;
    var bx0 = box.x0 * iw, by0 = box.y0 * ih, bw = (box.x1 - box.x0) * iw, bh = (box.y1 - box.y0) * ih;
    var r;
    if (res.eyes) {
      var a = res.eyes[0], b = res.eyes[1];
      var pL = [(a.x0 + a.x1) / 2, (a.y0 + a.y1) / 2], pR = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2];
      var tilt = Math.atan2(pR[1] - pL[1], pR[0] - pL[0]);
      r = { eyeL: eyeFromBox(a, tilt, iw, ih), eyeR: eyeFromBox(b, tilt, iw, ih), found: true, detect: 'model', unsure: [] };
      var mouth = null;
      try { mouth = findMouth(img, pL, pR); } catch (e) { mouth = null; }
      if (mouth) { r.mouthScore = Math.round(mouth.score * 100) / 100; delete mouth.score; r.mouth = mouth; }
      else {
        // 嘴巴没认清（太小、被手挡住、和肤色太接近）：放在眼睛下方作为起点，并明确告诉用户需要点选
        var ed = Math.hypot(pR[0] - pL[0], pR[1] - pL[1]), mx = (pL[0] + pR[0]) / 2 - Math.sin(tilt) * ed * 0.7, my = (pL[1] + pR[1]) / 2 + Math.cos(tilt) * ed * 0.7;
        r.mouth = { x: mx / iw, y: my / ih, rx: ed * 0.1 / ih, ry: ed * 0.09 / ih, rot: tilt, bow: 0, v: 2 };
        r.unsure.push('mouth');
      }
      T.headFromEyes(r, iw, ih);
      var R = Math.max(bw, bh) / ih;
      r.head.r = Math.min(R * 0.75, Math.max(R * 0.4, r.head.r));
      r.neck.y = Math.min((by0 + bh * 1.25) / ih, Math.max((by0 + bh * 0.9) / ih, r.neck.y));
      colors(img, r);
      r.anim = prev && prev.anim ? prev.anim : T.defaultAnim();
      r.alpha = hasAlpha(img);
    } else {
      // 头部认出了、眼睛没认出（被头发/手挡住、侧脸等）：在头框里做像素匹配，配不成一对就标记待点选
      var face = { x: (bx0 + bw / 2) / iw, y: (by0 + bh * 0.58) / ih, r: Math.max(bw, bh) * 0.42 / ih };
      r = orig.call(T, img, prev, face);
      var top = (by0 + bh * 0.3) / ih, bot = (by0 + bh * 0.92) / ih, left = (bx0 + bw * 0.05) / iw, right = (bx0 + bw * 0.95) / iw;
      var inside = function (e) { return e && e.y > top && e.y < bot && e.x > left && e.x < right; };
      r.detect = 'pixel';
      r.unsure = r.found && inside(r.eyeL) && inside(r.eyeR) ? [] : ['eye', 'mouth'];
      r.found = !r.unsure.length;
      r.head = { x: (bx0 + bw / 2) / iw, y: (by0 + bh * 0.5) / ih, r: Math.max(bw, bh) * 0.5 / ih };
      r.neck = { x: r.head.x, y: (by0 + bh) / ih };
    }
    r.eyeCount = res.eyeCount;
    r.headBox = { x0: box.x0, y0: box.y0, x1: box.x1, y1: box.y1, score: Math.round(box.score * 1000) / 1000 };
    return r;
  };
  /** 给界面用的一句话：识别到了什么、哪些需要用户点选 */
  T.rigMessage = function (r, tapping) {
    if (!r) return '';
    var u = r.unsure || [];
    if (r.detect === 'model' && !u.length) return '已离线识别眼睛和嘴巴，可拖动微调';
    if (r.detect === 'model') return tapping ? '眼睛已识别；嘴巴没认清，直接点一下嘴巴就好' : '眼睛已识别；嘴巴没认清，请点「👆 点选定位」后点一下嘴巴';
    if (!u.length) return r.headBox ? '已识别头部，并匹配好眼睛和嘴巴，可拖动微调' : '已匹配眼睛和嘴巴，可拖动微调';
    return '没认出眼睛' + (r.eyeCount === 1 ? '（只看到一只）' : '') + (tapping ? '，请依次点左眼、右眼、嘴巴' : '，请点「👆 点选定位」依次点左眼、右眼、嘴巴');
  };
})();
