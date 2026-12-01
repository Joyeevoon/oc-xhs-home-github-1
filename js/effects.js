/* 屏幕特效（p5.js 实例模式）：下雨 / 流星雨→水波纹→蝴蝶 / 花朵拼名字 */
(function () {
  let curHost = null;
  const hostFor = kind => document.getElementById(kind === 'meteor' ? 'fx-back' : 'fx-layer');
  const host = () => curHost || document.getElementById('fx-layer');
  const FX = { kind: null, inst: null, onChange: null };

  function base(p, setupExtra) {
    const myHost = host();
    p.ending = false; p.fade = 0;
    p.setup = () => {
      const el = myHost;
      p.createCanvas(el.clientWidth, el.clientHeight);
      p.pixelDensity(Math.min(2, window.devicePixelRatio || 1));
      setupExtra && setupExtra();
    };
    p.windowResized = () => { const el = myHost; if (el.clientWidth) p.resizeCanvas(el.clientWidth, el.clientHeight); };
    p.stepFade = () => { p.fade = p.ending ? Math.max(0, p.fade - 0.04) : Math.min(1, p.fade + 0.04); if (p.ending && p.fade <= 0) { p.remove(); return false; } return true; };
  }

  /* ---------------- 下雨 ---------------- */
  function rain(p) {
    let streaks = [], drops = [], splashes = [];
    base(p, () => {
      for (let i = 0; i < 140; i++) streaks.push(newStreak(true));
    });
    function newStreak(any) { return { x: p.random(-40, p.width + 40), y: any ? p.random(-p.height, p.height) : p.random(-200, -20), l: p.random(14, 30), v: p.random(11, 19), w: p.random(0.8, 1.6), a: p.random(70, 150) }; }
    function newDrop(x, y, r) { return { x: x ?? p.random(p.width), y: y ?? p.random(p.height * 0.95), r: r ?? (p.random() < 0.15 ? p.random(7, 13) : p.random(2, 6.5)), vy: 0, life: 0, slide: false, trail: 0 }; }
    function drawDrop(d, a) {
      const ctx = p.drawingContext, r = d.r;
      ctx.save(); ctx.globalAlpha = a;
      const g = ctx.createRadialGradient(d.x - r * 0.3, d.y - r * 0.4, r * 0.1, d.x, d.y, r);
      g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(0.55, 'rgba(210,230,255,0.16)'); g.addColorStop(1, 'rgba(40,60,90,0.35)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(d.x, d.y, r * 0.92, r, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 0.8; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.ellipse(d.x - r * 0.33, d.y - r * 0.38, r * 0.22, r * 0.14, -0.6, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(d.x + r * 0.25, d.y + r * 0.5, r * 0.35, r * 0.12, 0.3, 0, 7); ctx.fill();
      ctx.restore();
    }
    p.draw = () => {
      p.clear(); if (!p.stepFade()) return;
      const F = p.fade, ctx = p.drawingContext;
      ctx.fillStyle = `rgba(30,45,70,${0.16 * F})`; ctx.fillRect(0, 0, p.width, p.height);
      // 雨丝
      ctx.lineCap = 'round';
      for (const s of streaks) {
        s.y += s.v; s.x -= s.v * 0.12;
        ctx.strokeStyle = `rgba(220,235,255,${s.a / 255 * F})`; ctx.lineWidth = s.w;
        ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x + s.l * 0.12, s.y - s.l); ctx.stroke();
        if (s.y > p.height - 4) { if (p.random() < 0.35) splashes.push({ x: s.x, y: p.height - p.random(2, 40), t: 0 }); Object.assign(s, newStreak(false)); }
      }
      for (let i = splashes.length - 1; i >= 0; i--) {
        const sp = splashes[i]; sp.t += 1; const k = sp.t / 14;
        ctx.strokeStyle = `rgba(230,240,255,${(1 - k) * 0.7 * F})`; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(sp.x, sp.y, 2 + k * 9, (2 + k * 9) * 0.3, 0, Math.PI, 2 * Math.PI); ctx.stroke();
        if (sp.t > 14) splashes.splice(i, 1);
      }
      // 玻璃上的水珠
      if (!p.ending && drops.length < 110 && p.random() < 0.55) drops.push(newDrop());
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i]; d.life++;
        if (!d.slide && d.r > 6.5 && p.random() < 0.006) d.slide = true;
        if (d.slide) {
          d.vy = Math.min(d.vy + 0.06, 3.2); d.y += d.vy; d.x += p.random(-0.4, 0.4);
          if (p.frameCount % 5 === 0 && d.r > 3) { drops.push(newDrop(d.x + p.random(-1, 1), d.y - d.r * 1.3, p.random(1.2, 2.6))); d.r -= 0.12; }
        }
        // 合并
        for (let j = i - 1; j >= Math.max(0, i - 25); j--) { const e = drops[j]; if (!e) continue; const dd = Math.hypot(d.x - e.x, d.y - e.y); if (dd < (d.r + e.r) * 0.75) { d.r = Math.min(15, Math.sqrt(d.r * d.r + e.r * e.r)); drops.splice(j, 1); i--; } }
        drawDrop(d, Math.min(1, d.life / 12) * F);
        if (d.y > p.height + 20 || (!d.slide && d.r < 3 && d.life > 500 && p.random() < 0.02)) drops.splice(drops.indexOf(d), 1);
      }
    };
  }

  /* ---------------- 流星雨 ---------------- */
  function meteor(p) {
    let stars = [], meteors = [], ripples = [], flies = [], dust = [], next = 0;
    const waterH = () => Math.min(110, p.height * 0.13);
    base(p, () => { for (let i = 0; i < 140; i++) stars.push({ x: p.random(p.width), y: p.random(p.height * 0.8), r: p.random(0.5, 1.8), ph: p.random(6.28) }); });
    function spawn() {
      const ang = p.radians(p.random(112, 124)), sp = p.random(8, 13);
      meteors.push({ x: p.random(p.width * 0.2, p.width * 1.3), y: p.random(-120, p.height * 0.25), vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, len: p.random(90, 170), w: p.random(1.5, 3), hue: p.random([200, 260, 300, 45, 180]) });
    }
    function wing(ctx, s, flap, hue) {
      const k = 0.25 + 0.75 * Math.abs(Math.sin(flap));
      for (const side of [-1, 1]) {
        ctx.save(); ctx.scale(side * k, 1);
        const g = ctx.createLinearGradient(0, -s, s * 1.2, s);
        g.addColorStop(0, `hsla(${hue},95%,80%,0.95)`); g.addColorStop(1, `hsla(${hue + 40},95%,65%,0.85)`);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(s * 0.4, -s * 1.3, s * 1.5, -s * 1.1, s * 1.1, -s * 0.1); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(s * 0.9, s * 0.1, s * 1.0, s * 0.9, s * 0.35, s * 0.85); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(s * 0.75, -s * 0.55, s * 0.13, 0, 7); ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = `hsla(${hue},40%,25%,0.9)`; ctx.beginPath(); ctx.ellipse(0, s * 0.1, s * 0.09, s * 0.5, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = `hsla(${hue},40%,30%,0.8)`; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(0, -s * 0.35); ctx.lineTo(-s * 0.25, -s * 0.8); ctx.moveTo(0, -s * 0.35); ctx.lineTo(s * 0.25, -s * 0.8); ctx.stroke();
    }
    p.draw = () => {
      p.clear(); if (!p.stepFade()) return;
      const F = p.fade, ctx = p.drawingContext, W = p.width, H = p.height, wh = waterH(), surf = H - wh;
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, `rgba(8,10,40,${0.72 * F})`); sky.addColorStop(0.7, `rgba(30,25,80,${0.55 * F})`); sky.addColorStop(1, `rgba(40,40,110,${0.5 * F})`);
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      for (const s of stars) { const a = (0.4 + 0.6 * Math.abs(Math.sin(p.frameCount * 0.03 + s.ph))) * F; ctx.fillStyle = `rgba(255,255,240,${a})`; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill(); }
      // 水面
      const wg = ctx.createLinearGradient(0, surf, 0, H);
      wg.addColorStop(0, `rgba(120,170,255,${0.18 * F})`); wg.addColorStop(1, `rgba(90,130,240,${0.5 * F})`);
      ctx.fillStyle = wg; ctx.fillRect(0, surf, W, wh);
      ctx.strokeStyle = `rgba(200,225,255,${0.35 * F})`; ctx.lineWidth = 1;
      for (let y = surf + 6; y < H; y += 12) { ctx.beginPath(); for (let x = 0; x <= W; x += 8) ctx.lineTo(x, y + Math.sin(x * 0.05 + p.frameCount * 0.05 + y) * 1.5); ctx.stroke(); }
      if (!p.ending && p.millis() > next) { const n = 1 + Math.floor(p.random(3)) + (p.random() < 0.08 ? 4 : 0); for (let i = 0; i < n; i++) spawn(); next = p.millis() + p.random(60, 160); }
      ctx.lineCap = 'round';
      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i]; m.x += m.vx; m.y += m.vy;
        const n = Math.hypot(m.vx, m.vy), tx = m.x - m.vx / n * m.len, ty = m.y - m.vy / n * m.len;
        const g = ctx.createLinearGradient(m.x, m.y, tx, ty);
        g.addColorStop(0, `hsla(${m.hue},100%,95%,${F})`); g.addColorStop(0.2, `hsla(${m.hue},100%,75%,${0.7 * F})`); g.addColorStop(1, `hsla(${m.hue},100%,70%,0)`);
        ctx.strokeStyle = g; ctx.lineWidth = m.w; ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(tx, ty); ctx.stroke();
        ctx.save(); ctx.shadowColor = `hsla(${m.hue},100%,80%,1)`; ctx.shadowBlur = 14; ctx.fillStyle = `rgba(255,255,255,${F})`; ctx.beginPath(); ctx.arc(m.x, m.y, m.w * 1.4, 0, 7); ctx.fill(); ctx.restore();
        if (p.random() < 0.4) dust.push({ x: m.x, y: m.y, vx: p.random(-0.5, 0.5), vy: p.random(-0.3, 0.6), t: 0, hue: m.hue });
        const hitY = surf + 8 + (m.x % 37) / 37 * (wh * 0.6);
        if (m.y >= hitY || m.x < -60) {
          if (m.y >= hitY) {
            ripples.push({ x: m.x, y: m.y, t: 0, hue: m.hue }); ripples.push({ x: m.x, y: m.y, t: -10, hue: m.hue });
            if (flies.length < 45) flies.push({ x: m.x, y: m.y, t: -18, vx: p.random(-1.2, 1.2), vy: p.random(-2.2, -1.4), s: p.random(9, 15), hue: (m.hue + p.random(-30, 30) + 360) % 360, ph: p.random(6.28), sw: p.random(0.02, 0.05) });
          }
          meteors.splice(i, 1);
        }
      }
      for (let i = dust.length - 1; i >= 0; i--) { const d = dust[i]; d.t++; d.x += d.vx; d.y += d.vy; const a = (1 - d.t / 40) * F; ctx.fillStyle = `hsla(${d.hue},100%,85%,${a})`; ctx.fillRect(d.x, d.y, 1.6, 1.6); if (d.t > 40) dust.splice(i, 1); }
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i]; r.t++; if (r.t < 0) continue;
        const k = r.t / 60, rw = 6 + k * 70;
        ctx.strokeStyle = `hsla(${r.hue},90%,88%,${(1 - k) * 0.85 * F})`; ctx.lineWidth = 1.6 * (1 - k) + 0.4;
        ctx.beginPath(); ctx.ellipse(r.x, r.y, rw, rw * 0.22, 0, 0, 7); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(r.x, r.y, rw * 0.6, rw * 0.13, 0, 0, 7); ctx.stroke();
        if (r.t > 60) ripples.splice(i, 1);
      }
      for (let i = flies.length - 1; i >= 0; i--) {
        const b = flies[i]; b.t++; if (b.t < 0) continue;
        const grow = Math.min(1, b.t / 25);
        b.x += b.vx + Math.sin(b.t * b.sw * 2 + b.ph) * 1.4; b.y += b.vy * (0.6 + grow * 0.6) + Math.sin(b.t * 0.15) * 0.6;
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(Math.sin(b.t * b.sw + b.ph) * 0.35 + b.vx * 0.1);
        ctx.globalAlpha = F * (b.y < 60 ? Math.max(0, b.y / 60) : 1);
        ctx.shadowColor = `hsla(${b.hue},100%,75%,0.9)`; ctx.shadowBlur = 12;
        wing(ctx, b.s * grow, b.t * 0.32 + b.ph, b.hue);
        ctx.restore();
        if (b.t % 4 === 0) dust.push({ x: b.x, y: b.y + 6, vx: p.random(-0.3, 0.3), vy: p.random(0.2, 0.8), t: 0, hue: b.hue });
        if (b.y < -30 || b.x < -40 || b.x > W + 40) flies.splice(i, 1);
      }
    };
  }

  /* ---------------- 星星拼名字 ---------------- */
  function star(p, name) {
    let stars = [], sparks = [], shoots = [], sprites = [], scatter = false;
    const palette = ['#ffd75e', '#ff8fc8', '#7fe3ff', '#c3a6ff', '#8ff0c0', '#ffffff', '#ffb38a', '#ffe9a8'];
    function sprite(col) {
      const S = 96, c = document.createElement('canvas'); c.width = c.height = S;
      const g = c.getContext('2d'), m = S / 2;
      const glow = g.createRadialGradient(m, m, 0, m, m, m);
      glow.addColorStop(0, col + 'aa'); glow.addColorStop(0.35, col + '44'); glow.addColorStop(1, col + '00');
      g.fillStyle = glow; g.fillRect(0, 0, S, S);
      g.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? S * 0.12 : S * 0.3; g.lineTo(m + Math.cos(a) * r, m + Math.sin(a) * r); }
      g.closePath();
      const fill = g.createRadialGradient(m, m - 4, 1, m, m, S * 0.3);
      fill.addColorStop(0, '#ffffff'); fill.addColorStop(0.45, col); fill.addColorStop(1, col);
      g.fillStyle = fill; g.fill();
      g.lineWidth = 1.5; g.strokeStyle = 'rgba(255,255,255,.8)'; g.stroke();
      return c;
    }
    base(p, () => { palette.forEach(c => sprites.push(sprite(c))); build(); });
    function build() {
      const W = p.width, H = p.height, txt = (name || '我的OC').trim().slice(0, 10);
      const lines = txt.length > 5 ? [txt.slice(0, Math.ceil(txt.length / 2)), txt.slice(Math.ceil(txt.length / 2))] : [txt];
      const maxLen = Math.max(...lines.map(l => [...l].length));
      const fs = Math.min(W * 0.88 / maxLen, H * 0.26 / lines.length, 170);
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const g = cv.getContext('2d', { willReadFrequently: true });
      g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff';
      g.font = `900 ${fs}px "PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans CJK SC","Noto Serif CJK SC",sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      const cy = H * 0.38;
      lines.forEach((l, i) => { const y = cy + (i - (lines.length - 1) / 2) * fs * 1.08; g.fillText(l, W / 2, y); g.fillText(l, W / 2 + 1.5, y); });
      const px = g.getImageData(0, 0, W, H).data;
      const step = Math.max(5, Math.round(fs / 13)), pts = [];
      for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) { const jx = Math.min(W - 1, Math.round(x + ((y / step) % 2) * step / 2)); if (px[4 * (y * W + jx)] > 128) pts.push([jx, y]); }
      p.shuffle(pts, true);
      pts.slice(0, 700).forEach((t, i) => {
        const sx = p.random(W), sy = p.random() < 0.6 ? p.random(-60, -10) : p.random(H);
        stars.push({ tx: t[0] + p.random(-1, 1), ty: t[1] + p.random(-1, 1), x: sx, y: sy, sx, sy, d: i * 0.1 + p.random(40), t: 0, s: step * p.random(1.9, 2.8), sp: Math.floor(p.random(sprites.length)), r: p.random(6.28), vr: p.random(-0.02, 0.02), ph: p.random(6.28), tw: p.random(0.04, 0.1), vx: 0, vy: 0, k: 0 });
      });
    }
    const ease = t => 1 - Math.pow(1 - t, 3);
    p.draw = () => {
      p.clear(); if (!p.stepFade()) return;
      const F = p.fade, W = p.width, H = p.height, ctx = p.drawingContext, dt = Math.max(1, Math.min(3, p.deltaTime / 16.7));
      const put = (sp, x, y, r, sz, a) => { ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.rotate(r); ctx.drawImage(sp, -sz / 2, -sz / 2, sz, sz); ctx.restore(); };
      ctx.fillStyle = `rgba(16,12,48,${0.38 * F})`; ctx.fillRect(0, 0, W, H);
      if (p.ending && !scatter) { scatter = true; stars.forEach(f => { f.vx = p.random(-2, 2); f.vy = p.random(-7, -2); }); }
      if (!p.ending && p.random() < 0.012) shoots.push({ x: p.random(W * 0.3, W * 1.2), y: p.random(-40, H * 0.3), l: 0 });
      for (let i = shoots.length - 1; i >= 0; i--) {
        const s = shoots[i]; s.x -= 9 * dt; s.y += 4.5 * dt; s.l = Math.min(120, s.l + 12);
        const gr = ctx.createLinearGradient(s.x, s.y, s.x + s.l, s.y - s.l / 2); gr.addColorStop(0, `rgba(255,255,255,${F})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.strokeStyle = gr; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x + s.l, s.y - s.l / 2); ctx.stroke();
        if (s.x < -150 || s.y > H + 50) shoots.splice(i, 1);
      }
      if (!p.ending && p.random() < 0.5) { const f = stars[Math.floor(p.random(stars.length))]; if (f && f.k >= 1) sparks.push({ x: f.x + p.random(-10, 10), y: f.y + p.random(-10, 10), t: 0, s: p.random(3, 7) }); }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const q = sparks[i]; q.t += dt; const a = Math.sin(q.t / 30 * Math.PI) * F;
        ctx.save(); ctx.globalAlpha = Math.max(0, a); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(q.x - q.s, q.y); ctx.lineTo(q.x + q.s, q.y); ctx.moveTo(q.x, q.y - q.s); ctx.lineTo(q.x, q.y + q.s); ctx.stroke(); ctx.restore();
        if (q.t > 30) sparks.splice(i, 1);
      }
      for (const f of stars) {
        f.t += dt;
        if (scatter) { f.x += f.vx; f.y += f.vy; f.r += 0.05; }
        else {
          const k = Math.max(0, Math.min(1, (f.t - f.d) / 60)), e = ease(k);
          const cx = (f.sx + f.tx) / 2 + Math.sin(f.ph) * 70;
          f.x = (1 - e) * (1 - e) * f.sx + 2 * (1 - e) * e * cx + e * e * f.tx;
          f.y = (1 - e) * (1 - e) * f.sy + 2 * (1 - e) * e * ((f.sy + f.ty) / 2 - 40) + e * e * f.ty;
          f.r += f.vr; f.k = k;
          if (k <= 0) continue;
        }
        const tw = 0.65 + 0.35 * Math.sin(p.frameCount * f.tw + f.ph);
        const sz = f.s * (scatter ? 1 : (0.3 + 0.7 * Math.min(1, f.k * 1.4))) * (0.85 + 0.25 * tw);
        put(sprites[f.sp], f.x, f.y, f.r, sz, F * (0.55 + 0.45 * tw));
      }
    };
  }

  FX.start = function (kind, opts = {}) {
    if (FX.inst) { FX.inst.ending = true; FX.inst = null; }
    curHost = hostFor(kind);
    FX.kind = kind;
    const sk = kind === 'rain' ? rain : kind === 'meteor' ? meteor : (p => star(p, opts.name));
    FX.inst = new p5(sk, host());
    FX.onChange && FX.onChange(kind);
  };
  FX.stop = function () {
    if (FX.inst) FX.inst.ending = true;
    FX.inst = null; FX.kind = null;
    FX.onChange && FX.onChange(null);
  };
  FX.toggle = function (kind, opts) { if (FX.kind === kind) FX.stop(); else FX.start(kind, opts); };
  window.FX = FX;
})();
