/* 动漫头部检测：YOLOv8n（deepghs/anime_head_detection head_detect_v1.5_n，MIT）
 * 纯 JavaScript 推理，离线运行：不使用 WebAssembly / Worker / eval，权重随包分块加载。
 * 两段式定位：①整图（先裁到非透明区域）粗找头部 → ②以头框为中心放大重跑一次，收紧边界。
 * 对外：HeadNet.detect(img) → Promise<{x0,y0,x1,y1,score} | null>，坐标为相对原图的 0–1 比例。
 */
(function (root) {
  'use strict';
  var BASE = 'js/';

  function yieldUI() { return new Promise(function (r) { setTimeout(r, 0); }); }

  /* ---------- 加载：按需注入包内脚本 ---------- */
  function addScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = src; s.async = false;
      s.onload = function () { res(); };
      s.onerror = function () { rej(new Error('load ' + src)); };
      document.head.appendChild(s);
    });
  }
  function b64ToBytes(str) {
    var bin = atob(str), n = bin.length, out = new Int8Array(n);
    for (var i = 0; i < n; i++) out[i] = bin.charCodeAt(i) << 24 >> 24;
    return out;
  }
  function build(graph, chunks) {
    var all = new Int8Array(graph.bytes), off = 0;
    for (var c = 0; c < chunks.length; c++) {
      var b = typeof chunks[c] === 'string' ? b64ToBytes(chunks[c]) : chunks[c];
      all.set(b, off); off += b.length;
    }
    if (off !== graph.bytes) throw new Error('headnet weights size mismatch');
    graph.ops.forEach(function (op) {
      if (op.op !== 'conv') return;
      var per = op.ic * op.k * op.k, w = new Float32Array(op.oc * per);
      for (var o = 0; o < op.oc; o++) {
        var s = op.sc[o], base = o * per;
        for (var j = 0; j < per; j++) w[base + j] = all[op.w + base + j] * s;
      }
      op.W = w; op.B = new Float32Array(op.b);
    });
    return graph;
  }
  var models = {}, loadings = {};
  /** name: 'headnet'（头部）或 'eyenet'（眼睛），两者同为 YOLOv8n 结构 */
  function loadModel(name) {
    if (models[name]) return Promise.resolve(models[name]);
    if (loadings[name]) return loadings[name];
    var GV = name.toUpperCase();
    var p = (async function () {
      if (!root[GV + '_GRAPH']) await addScript(BASE + name + '-graph.js');
      var g = root[GV + '_GRAPH'];
      for (var k = 0; k < g.chunks; k++) {
        if (!(root[GV + '_W'] && root[GV + '_W'][k])) await addScript(BASE + name + '-w' + k + '.js');
      }
      await yieldUI();
      var m = build(g, root[GV + '_W']);
      root[GV + '_W'] = null;   // 原始 Base64 字符串用完即释放
      models[name] = m;
      return m;
    })();
    loadings[name] = p;
    p.catch(function () { loadings[name] = null; });
    return p;
  }
  function load() { return loadModel('headnet'); }

  /* ---------- 算子（张量布局 C×H×W，batch=1） ---------- */
  function T(c, h, w, d) { return { c: c, h: h, w: w, d: d || new Float32Array(c * h * w) }; }

  var colBuf = new Float32Array(0);
  /* 卷积 = 权重[OC×K] · 列[K×P]。列按位置转置存成 [P×K]，内层沿 K 连续；
     4 个输出通道 × 4 个位置共 16 个累加器留在局部变量里，整段 K 累加完才写回。 */
  function conv(x, op) {
    var k = op.k, s = op.s, p = op.p, H = x.h, Wd = x.w, IC = op.ic, OC = op.oc;
    var OH = Math.floor((H + 2 * p - k) / s) + 1, OW = Math.floor((Wd + 2 * p - k) / s) + 1;
    var K = IC * k * k, P = OH * OW, inp = x.d, kk2 = k * k;
    if (colBuf.length < K * P) colBuf = new Float32Array(K * P);
    var col = colBuf, ic, ky, kx, oy, ox, q;
    if (k === 1 && s === 1 && p === 0) {
      for (ic = 0; ic < IC; ic++) { var src = ic * P; for (q = 0; q < P; q++) col[q * K + ic] = inp[src + q]; }
    } else {
      for (oy = 0; oy < OH; oy++) for (ox = 0; ox < OW; ox++) {
        var cb = (oy * OW + ox) * K;
        for (ic = 0; ic < IC; ic++) {
          var ib = ic * H * Wd, rb = cb + ic * kk2;
          for (ky = 0; ky < k; ky++) {
            var iy = oy * s + ky - p, inRow = iy >= 0 && iy < H, rrow = ib + iy * Wd;
            for (kx = 0; kx < k; kx++) {
              var ix = ox * s + kx - p;
              col[rb + ky * k + kx] = (inRow && ix >= 0 && ix < Wd) ? inp[rrow + ix] : 0;
            }
          }
        }
      }
    }
    var y = T(OC, OH, OW), out = y.d, Wt = op.W, B = op.B, o, j, kk;
    var P4 = P - (P % 4), O4 = OC - (OC % 4);
    for (o = 0; o < O4; o += 4) {
      var w0 = o * K, w1 = w0 + K, w2 = w1 + K, w3 = w2 + K;
      var bA = B[o], bB = B[o + 1], bC = B[o + 2], bD = B[o + 3];
      var r0 = o * P, r1 = r0 + P, r2 = r1 + P, r3 = r2 + P;
      for (q = 0; q < P4; q += 4) {
        var c0 = q * K, c1 = c0 + K, c2 = c1 + K, c3 = c2 + K;
        var a00 = bA, a01 = bA, a02 = bA, a03 = bA, a10 = bB, a11 = bB, a12 = bB, a13 = bB;
        var a20 = bC, a21 = bC, a22 = bC, a23 = bC, a30 = bD, a31 = bD, a32 = bD, a33 = bD;
        for (kk = 0; kk < K; kk++) {
          var x0 = col[c0 + kk], x1 = col[c1 + kk], x2 = col[c2 + kk], x3 = col[c3 + kk];
          var v0 = Wt[w0 + kk], v1 = Wt[w1 + kk], v2 = Wt[w2 + kk], v3 = Wt[w3 + kk];
          a00 += v0 * x0; a01 += v0 * x1; a02 += v0 * x2; a03 += v0 * x3;
          a10 += v1 * x0; a11 += v1 * x1; a12 += v1 * x2; a13 += v1 * x3;
          a20 += v2 * x0; a21 += v2 * x1; a22 += v2 * x2; a23 += v2 * x3;
          a30 += v3 * x0; a31 += v3 * x1; a32 += v3 * x2; a33 += v3 * x3;
        }
        out[r0 + q] = a00; out[r0 + q + 1] = a01; out[r0 + q + 2] = a02; out[r0 + q + 3] = a03;
        out[r1 + q] = a10; out[r1 + q + 1] = a11; out[r1 + q + 2] = a12; out[r1 + q + 3] = a13;
        out[r2 + q] = a20; out[r2 + q + 1] = a21; out[r2 + q + 2] = a22; out[r2 + q + 3] = a23;
        out[r3 + q] = a30; out[r3 + q + 1] = a31; out[r3 + q + 2] = a32; out[r3 + q + 3] = a33;
      }
      for (q = P4; q < P; q++) {
        var cq = q * K, e0 = bA, e1 = bB, e2 = bC, e3 = bD;
        for (kk = 0; kk < K; kk++) { var xv = col[cq + kk]; e0 += Wt[w0 + kk] * xv; e1 += Wt[w1 + kk] * xv; e2 += Wt[w2 + kk] * xv; e3 += Wt[w3 + kk] * xv; }
        out[r0 + q] = e0; out[r1 + q] = e1; out[r2 + q] = e2; out[r3 + q] = e3;
      }
    }
    for (o = O4; o < OC; o++) {
      var wr = o * K, rr = o * P, bb = B[o];
      for (q = 0; q < P; q++) { var cz = q * K, acc = bb; for (kk = 0; kk < K; kk++) acc += Wt[wr + kk] * col[cz + kk]; out[rr + q] = acc; }
    }
    if (op.act === 'silu') { for (j = 0; j < out.length; j++) { var v = out[j]; out[j] = v / (1 + Math.exp(-v)); } }
    return y;
  }
  function concat(xs) {
    var c = 0; xs.forEach(function (t) { c += t.c; });
    var y = T(c, xs[0].h, xs[0].w), off = 0;
    xs.forEach(function (t) { y.d.set(t.d, off); off += t.d.length; });
    return y;
  }
  function add(a, b) { var y = T(a.c, a.h, a.w); for (var i = 0; i < y.d.length; i++) y.d[i] = a.d[i] + b.d[i]; return y; }
  function split(x, sizes) {
    var pl = x.h * x.w, off = 0;
    return sizes.map(function (c) { var t = T(c, x.h, x.w, x.d.slice(off * pl, (off + c) * pl)); off += c; return t; });
  }
  function maxpool5(x) {
    var H = x.h, Wd = x.w, y = T(x.c, H, Wd), tmp = new Float32Array(H * Wd);
    for (var c = 0; c < x.c; c++) {
      var b = c * H * Wd;
      for (var r = 0; r < H; r++) for (var q = 0; q < Wd; q++) {     // 横向 5
        var m = -Infinity, a0 = Math.max(0, q - 2), a1 = Math.min(Wd - 1, q + 2);
        for (var t = a0; t <= a1; t++) { var v = x.d[b + r * Wd + t]; if (v > m) m = v; }
        tmp[r * Wd + q] = m;
      }
      for (var r2 = 0; r2 < H; r2++) for (var q2 = 0; q2 < Wd; q2++) {  // 纵向 5
        var m2 = -Infinity, b0 = Math.max(0, r2 - 2), b1 = Math.min(H - 1, r2 + 2);
        for (var t2 = b0; t2 <= b1; t2++) { var v2 = tmp[t2 * Wd + q2]; if (v2 > m2) m2 = v2; }
        y.d[b + r2 * Wd + q2] = m2;
      }
    }
    return y;
  }
  function up2(x) {
    var H = x.h, Wd = x.w, y = T(x.c, H * 2, Wd * 2), OW = Wd * 2;
    for (var c = 0; c < x.c; c++) {
      var ib = c * H * Wd, ob = c * H * Wd * 4;
      for (var r = 0; r < H * 2; r++) { var ir = ib + (r >> 1) * Wd, or = ob + r * OW; for (var q = 0; q < OW; q++) y.d[or + q] = x.d[ir + (q >> 1)]; }
    }
    return y;
  }

  async function forward(g, input, budgetMs) {
    var ts = new Array(g.nt), t0 = Date.now();
    ts[0] = input;
    for (var k = 0; k < g.ops.length; k++) {
      var op = g.ops[k], a = op.i.map(function (i) { return ts[i]; });
      if (op.op === 'conv') ts[op.o] = conv(a[0], op);
      else if (op.op === 'concat') ts[op.o] = concat(a);
      else if (op.op === 'add') ts[op.o] = add(a[0], a[1]);
      else if (op.op === 'split') { var parts = split(a[0], op.sizes); op.os.forEach(function (id, j) { ts[id] = parts[j]; }); }
      else if (op.op === 'maxpool5') ts[op.o] = maxpool5(a[0]);
      else if (op.op === 'up2') ts[op.o] = up2(a[0]);
      op.free.forEach(function (i) { ts[i] = null; });
      if (budgetMs && Date.now() - t0 > budgetMs) { await yieldUI(); t0 = Date.now(); }
    }
    return g.heads.map(function (i) { return ts[i]; });
  }

  /* ---------- 解码：DFL + 锚点 + NMS ---------- */
  function decode(g, heads, minScore) {
    var R = g.reg, boxes = [], prob = new Float64Array(R);
    heads.forEach(function (t, hi) {
      var st = g.strides[hi], pl = t.h * t.w, d = t.d;
      for (var y = 0; y < t.h; y++) for (var x = 0; x < t.w; x++) {
        var cell = y * t.w + x, logit = d[4 * R * pl + cell], sc = 1 / (1 + Math.exp(-logit));
        if (sc < minScore) continue;
        var dist = [0, 0, 0, 0];
        for (var side = 0; side < 4; side++) {
          var mx = -Infinity, sum = 0, e = 0;
          for (var b = 0; b < R; b++) { var v = d[(side * R + b) * pl + cell]; if (v > mx) mx = v; }
          for (var b2 = 0; b2 < R; b2++) { prob[b2] = Math.exp(d[(side * R + b2) * pl + cell] - mx); sum += prob[b2]; }
          for (var b3 = 0; b3 < R; b3++) e += b3 * prob[b3];
          dist[side] = e / sum;
        }
        var cx = x + 0.5, cy = y + 0.5;
        boxes.push({ x0: (cx - dist[0]) * st, y0: (cy - dist[1]) * st, x1: (cx + dist[2]) * st, y1: (cy + dist[3]) * st, score: sc });
      }
    });
    boxes.sort(function (a, b) { return b.score - a.score; });
    var keep = [];
    boxes.forEach(function (b) { if (keep.every(function (k) { return iou(k, b) < 0.6; })) keep.push(b); });
    return keep;
  }
  function iou(a, b) {
    var ix = Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)), iy = Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
    var I = ix * iy, U = (a.x1 - a.x0) * (a.y1 - a.y0) + (b.x1 - b.x0) * (b.y1 - b.y0) - I;
    return U > 0 ? I / U : 0;
  }

  /* ---------- 预处理：裁剪 → 等比缩放 → 32 对齐留边（114 灰），透明处垫白 ---------- */
  function prep(img, sx, sy, sw, sh, L) {
    var sc = Math.min(L / sw, L / sh), nw = Math.max(1, Math.round(sw * sc)), nh = Math.max(1, Math.round(sh * sc));
    var tw = Math.ceil(nw / 32) * 32, th = Math.ceil(nh / 32) * 32, px = Math.floor((tw - nw) / 2), py = Math.floor((th - nh) / 2);
    var c = document.createElement('canvas'); c.width = tw; c.height = th;
    var g = c.getContext('2d');
    g.fillStyle = 'rgb(114,114,114)'; g.fillRect(0, 0, tw, th);
    g.fillStyle = '#fff'; g.fillRect(px, py, nw, nh);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(img, sx, sy, sw, sh, px, py, nw, nh);
    var d = g.getImageData(0, 0, tw, th).data, n = tw * th, t = T(3, th, tw);
    for (var i = 0; i < n; i++) { t.d[i] = d[i * 4] / 255; t.d[n + i] = d[i * 4 + 1] / 255; t.d[2 * n + i] = d[i * 4 + 2] / 255; }
    return { t: t, map: function (b) { return { x0: sx + (b.x0 - px) / sc, y0: sy + (b.y0 - py) / sc, x1: sx + (b.x1 - px) / sc, y1: sy + (b.y1 - py) / sc, score: b.score }; } };
  }
  function opaqueBox(img, iw, ih) {
    var S = 160, k = Math.min(1, S / Math.max(iw, ih)), w = Math.max(1, Math.round(iw * k)), h = Math.max(1, Math.round(ih * k));
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var g = c.getContext('2d'); g.drawImage(img, 0, 0, w, h);
    var d = g.getImageData(0, 0, w, h).data, x0 = w, y0 = h, x1 = -1, y1 = -1, solid = true;
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } else solid = false;
    }
    if (solid || x1 < 0) return { x: 0, y: 0, w: iw, h: ih };
    var m = 2;
    x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(w - 1, x1 + m); y1 = Math.min(h - 1, y1 + m);
    return { x: x0 / k, y: y0 / k, w: Math.min(iw, (x1 + 1) / k) - x0 / k, h: Math.min(ih, (y1 + 1) / k) - y0 / k };
  }

  async function run(g, img, sx, sy, sw, sh, L, minScore) {
    var p = prep(img, sx, sy, sw, sh, L);
    var heads = await forward(g, p.t, 40);
    return decode(g, heads, minScore).map(p.map);
  }

  /* 主入口 */
  async function detect(img, opts) {
    opts = opts || {};
    var g = await load();
    var iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    var ob = opaqueBox(img, iw, ih);
    var minScore = opts.minScore || 0.25;
    var c1 = await run(g, img, ob.x, ob.y, ob.w, ob.h, opts.size1 || 416, minScore);
    if (!c1.length) return null;
    // 多个头时取：分数高的、偏上方的、面积大的（立绘主角）
    var best = c1[0], bs = -1;
    c1.forEach(function (b) {
      if (b.score < c1[0].score * 0.7) return;
      var area = (b.x1 - b.x0) * (b.y1 - b.y0), s = b.score * Math.sqrt(area);
      if (s > bs) { bs = s; best = b; }
    });
    var out = best;
    if (opts.refine !== false) {
      var bw = best.x1 - best.x0, bh = best.y1 - best.y0, side = Math.max(bw, bh) * 1.9;
      var cx = (best.x0 + best.x1) / 2, cy = (best.y0 + best.y1) / 2;
      var sx = Math.max(0, cx - side / 2), sy = Math.max(0, cy - side / 2);
      var sw = Math.min(iw, cx + side / 2) - sx, sh = Math.min(ih, cy + side / 2) - sy;
      var c2 = await run(g, img, sx, sy, sw, sh, opts.size2 || 288, minScore);
      var match = null, mi = 0.45;
      c2.forEach(function (b) { var v = iou(b, best); if (v > mi) { mi = v; match = b; } });
      if (match) out = { x0: match.x0, y0: match.y0, x1: match.x1, y1: match.y1, score: Math.max(match.score, best.score) };
    }
    return {
      x0: Math.max(0, out.x0 / iw), y0: Math.max(0, out.y0 / ih), x1: Math.min(1, out.x1 / iw), y1: Math.min(1, out.y1 / ih),
      score: out.score, refined: out !== best, count: c1.length
    };
  }

  /** 在原图的 (sx,sy,sw,sh) 区域里跑指定模型，返回原图像素坐标的框（已做 NMS） */
  async function detectIn(name, img, sx, sy, sw, sh, L, minScore) {
    var g = await loadModel(name);
    return run(g, img, sx, sy, sw, sh, L, minScore == null ? 0.2 : minScore);
  }
  root.HeadNet = { load: load, loadModel: loadModel, detect: detect, detectIn: detectIn, ready: function () { return !!models.headnet; },
    _forward: forward, _decode: decode, _build: build };
})(window);
