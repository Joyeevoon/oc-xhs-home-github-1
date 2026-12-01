/* OC 立绘动画：WebGL 网格式形变（眨眼 / 张嘴 / 头部摆动 / 发丝飘动 / 呼吸） */
(function () {
  const VS = `attribute vec2 aPos;varying vec2 vUv;
  void main(){vUv=vec2(aPos.x*0.5+0.5,0.5-aPos.y*0.5);gl_Position=vec4(aPos,0.,1.);}`;
  const FS = `precision highp float;
  varying vec2 vUv;
  uniform sampler2D uTex,uMask;
  uniform float uA,uTime,uFlip;
  uniform vec4 uPad;
  uniform vec4 uEyeL,uEyeR;uniform vec2 uEyeRot,uOpen;
  uniform vec4 uMouth;uniform float uMOpen;uniform vec3 uMouthS,uMLine;uniform float uPx;
  uniform vec3 uHead;uniform vec2 uNeck;uniform float uHeadAng;
  uniform float uHairAmt,uHairSpd,uBreath,uSway;
  uniform float uCloseY;
  vec2 rot(vec2 v,float a){float c=cos(a),s=sin(a);return vec2(c*v.x-s*v.y,s*v.x+c*v.y);}
  vec4 tex(vec2 P){vec2 uv=vec2(P.x/uA,P.y);if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)return vec4(0.);return texture2D(uTex,uv);}
  float msk(vec2 P){vec2 uv=vec2(P.x/uA,P.y);if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)return 0.;return texture2D(uMask,uv).r;}
  float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
  /* 眨眼：上下眼睑向闭眼线收拢，空出的地方用眼周皮肤拉伸补齐（只用原图像素） */
  vec4 eye(vec2 P,vec4 E,float ra,float o,vec4 base){
    if(o>0.985||E.z<=0.)return base;
    vec2 e=rot(P-E.xy,-ra)/E.zw;
    if(abs(e.x)>=1.)return base;
    float h=sqrt(1.-e.x*e.x);
    float mu=0.7,md=0.35,Mt=-h-mu,Mb=h+md;
    if(e.y<Mt||e.y>Mb)return base;
    float oo=max(o,0.13);
    float A=uCloseY*h;
    float Tn=A-(A+h)*oo,Bn=A+(h-A)*oo,sy;
    if(e.y<Tn)sy=Mt+(e.y-Mt)*mu/max(Tn-Mt,1e-4);
    else if(e.y<A)sy=A-(A-e.y)/oo;
    else if(e.y<Bn)sy=A+(e.y-A)/oo;
    else sy=Mb-(Mb-e.y)*md/max(Mb-Bn,1e-4);
    vec4 c=tex(E.xy+rot(vec2(e.x,sy)*E.zw,ra));
    if(e.y>=Tn-0.02&&e.y<=Bn+0.02){
      vec4 l=tex(E.xy+rot(vec2(e.x,-h*0.85)*E.zw,ra));
      for(int i=1;i<5;i++){vec4 q=tex(E.xy+rot(vec2(e.x,-h*(0.85-0.17*float(i)))*E.zw,ra));if(lum(q.rgb)<lum(l.rgb))l=q;}
      float w=smoothstep(0.45,0.9,1.-o);
      if(lum(l.rgb)<lum(c.rgb))c=mix(c,l,w);
    }
    return c;
  }
  /* 嘴巴：沿嘴角连线张开，只在线下方画出口腔，不拉伸脸和下巴 */
  vec4 mouthPaint(vec2 p,vec4 base){
    float open=uMOpen;
    if(open<0.01||uMouth.w<=0.)return base;
    vec2 d=vec2(cos(uMouth.z),sin(uMouth.z)),n=vec2(-d.y,d.x);
    vec2 r=p-uMouth.xy;
    float s=dot(r,d)/uMouth.w,t=dot(r,n);
    float form=uMouthS.x;
    float wf=mix(0.78,0.46,clamp(form*0.5+0.5,0.,1.));
    float k=1.-(s/wf)*(s/wf);
    if(k<=0.)return base;
    float line=uMouthS.y*uMouth.w*(1.-s*s);
    float hk=pow(k,mix(0.55,0.85,clamp(form,0.,1.)));
    float H=uMouthS.z*mix(1.,1.25,clamp(form,0.,1.));
    float up=line-uPx*0.6-open*H*0.1*hk;
    float lo=line+open*H*hk;
    float aa=uPx*0.7;
    float cov=smoothstep(-aa,aa,t-up)*smoothstep(-aa,aa,lo-t);
    if(cov<=0.)return base;
    float tv=clamp((t-up)/max(lo-up,uPx),0.,1.);
    vec3 col=mix(vec3(0.24,0.05,0.08),vec3(0.48,0.15,0.19),tv);
    float tongue=smoothstep(0.5,0.78,tv)*(1.-smoothstep(0.45,0.8,abs(s)/wf));
    col=mix(col,vec3(0.86,0.44,0.47),tongue*0.9);
    float teeth=(1.-smoothstep(0.12,0.22,tv))*smoothstep(0.25,0.45,open)*(1.-smoothstep(0.55,0.85,abs(s)/wf));
    col=mix(col,vec3(0.99,0.96,0.94),teeth);
    float rimL=1.-smoothstep(uPx*0.6,uPx*1.8,lo-t);
    float rimU=1.-smoothstep(uPx*0.5,uPx*1.4,t-up);
    col=mix(col,uMLine,max(rimL*0.85,rimU*0.9));
    return vec4(mix(base.rgb,col,cov),mix(base.a,1.,cov));
  }
  void main(){
    vec2 uv=vec2(mix(-uPad.x,1.+uPad.y,vUv.x),mix(-uPad.z,1.+uPad.w,vUv.y));
    if(uFlip>0.5)uv.x=1.-uv.x;
    vec2 P=vec2(uv.x*uA,uv.y);
    vec2 feet=vec2(0.5*uA,1.);
    P=feet+rot(P-feet,-uSway);
    P.y=1.-(1.-P.y)/(1.+uBreath);
    float dh=distance(P,uHead.xy);
    float wh=1.-smoothstep(uHead.z*0.85,uHead.z*1.6,dh);
    P=uNeck+rot(P-uNeck,-uHeadAng*wh);
    float m=msk(P);
    if(m>0.002){
      float top=uHead.y-uHead.z;
      float below=clamp((P.y-top)/0.55,0.,1.);
      float t=uTime*uHairSpd;
      float side=sign(P.x-uHead.x);
      float w=sin(t*1.6+P.y*6.5)*0.6+sin(t*2.7+P.y*12.+1.3)*0.28+sin(t*0.8+P.x*4.)*0.22;
      float dx=m*uHairAmt*0.02*w*(0.2+below*1.25);
      float dy=m*uHairAmt*0.004*sin(t*2.1+P.x*9.)*(0.3+below);
      dx+=m*uHairAmt*0.004*side*(sin(t*1.1)*0.5+0.5)*below;
      P-=vec2(dx,dy);
    }
    vec4 col=mouthPaint(P,tex(P));
    col=eye(P,uEyeL,uEyeRot.x,uOpen.x,col);
    col=eye(P,uEyeR,uEyeRot.y,uOpen.y,col);
    gl_FragColor=col;
  }`;

  function hex(c) { const n = parseInt((c || '#000000').slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }

  class OCAnim {
    constructor(canvas) {
      this.cv = canvas;
      const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: true, preserveDrawingBuffer: false });
      this.gl = gl;
      this.ok = !!gl;
      this.rig = null; this.img = null; this.running = false;
      this.pad = [0.14, 0.14, 0.07, 0.01];
      this.flip = false;
      this.blink = { next: 1.5, t0: -1, dbl: false };
      this.talk = { on: false, until: 2, val: 0, target: 0, nt: 0, form: 0, ft: 0 };
      this.forceOpen = null; this.forceMouth = null;
      if (!gl) { this.g2 = canvas.getContext('2d'); return; }
      this._initGL();
      canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
      canvas.addEventListener('webglcontextrestored', () => {
        this.lost = false; this._initGL();
        if (this.img) this.setImage(this.img);
        if (this._mask) this.setMask(this._mask);
      });
    }
    _initGL() {
      const gl = this.gl;
      const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
      const p = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p));
      gl.useProgram(p); this.p = p;
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(p, 'aPos'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      this.u = {};
      ['uTex', 'uMask', 'uA', 'uTime', 'uFlip', 'uPad', 'uEyeL', 'uEyeR', 'uEyeRot', 'uOpen', 'uMouth', 'uMOpen', 'uMouthS', 'uMLine', 'uPx', 'uHead', 'uNeck', 'uHeadAng', 'uHairAmt', 'uHairSpd', 'uBreath', 'uSway', 'uCloseY'].forEach(n => this.u[n] = gl.getUniformLocation(p, n));
      this.tex = this._mkTex(0); this.mtex = this._mkTex(1);
      gl.uniform1i(this.u.uTex, 0); gl.uniform1i(this.u.uMask, 1);
      const blank = document.createElement('canvas'); blank.width = blank.height = 2;
      if (!this._mask) { this.setMask(blank); this._mask = null; }
    }
    _mkTex(unit) {
      const gl = this.gl, t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    }
    setImage(src) {
      this.img = src;
      if (!this.ok) return;
      const gl = this.gl;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    }
    setMask(maskCanvas) {
      this._mask = maskCanvas;
      if (!this.ok) return;
      const gl = this.gl;
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.mtex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, maskCanvas);
    }
    setRig(rig) { this.rig = rig; }
    /* 画布宽高比（含留白） */
    aspect() {
      if (!this.img) return 0.66;
      const w = this.img.width || this.img.naturalWidth, h = this.img.height || this.img.naturalHeight;
      return (w * (1 + this.pad[0] + this.pad[1])) / (h * (1 + this.pad[2] + this.pad[3]));
    }
    resize(cssW, cssH) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(2, Math.round(cssW * dpr)), h = Math.max(2, Math.round(cssH * dpr));
      if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; }
    }
    start() { if (this.running || (!this.ok && !this.g2)) return; this.running = true; const now = performance.now(); if (this.t0 == null) this.t0 = now; else if (this._stopAt != null) this.t0 += now - this._stopAt; this._stopAt = null; const loop = () => { if (!this.running) return; this.draw(); this.raf = requestAnimationFrame(loop); }; loop(); }
    stop() { if (this.running) this._stopAt = performance.now(); this.running = false; cancelAnimationFrame(this.raf); }
    _lineCol() {
      const img = this.img, m = this.rig && this.rig.mouth; let col = [0.36, 0.09, 0.11];
      if (!img || !m) return col;
      const key = [m.x, m.y, m.rx, m.rot, img.width || img.naturalWidth].join();
      if (key === this._lk) return this._lc;
      this._lk = key;
      try {
        const iw = img.width || img.naturalWidth, ih = img.height || img.naturalHeight;
        const c = this._lcv || (this._lcv = document.createElement('canvas')); c.width = c.height = 40;
        const g = c.getContext('2d', { willReadFrequently: true }); g.clearRect(0, 0, 40, 40);
        const S = Math.max(4, m.rx * ih * 2.2); g.drawImage(img, m.x * iw - S / 2, m.y * ih - S / 2, S, S, 0, 0, 40, 40);
        const d = g.getImageData(0, 0, 40, 40).data; let best = 1e9, bc = null;
        for (let i = 0; i < 1600; i++) { if (d[i * 4 + 3] < 200) continue; const L = d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]; if (L < best) { best = L; bc = [d[i * 4] / 255, d[i * 4 + 1] / 255, d[i * 4 + 2] / 255]; } }
        if (bc && best < 560) col = bc;
      } catch (e) {}
      this._lc = col; return col;
    }
    testBlink() { this.blink.next = this.time || 0; }
    _eyeOpen(t, every) {
      const B = this.blink;
      if (B.t0 < 0 && B.next > t + every * 2) B.next = t + 0.8;
      if (B.t0 < 0 && t >= B.next) { B.t0 = t; }
      if (B.t0 >= 0) {
        const d = t - B.t0, c = 0.075, hold = 0.05, op = 0.12;
        let o;
        if (d < c) o = 1 - d / c; else if (d < c + hold) o = 0; else if (d < c + hold + op) o = (d - c - hold) / op; else {
          o = 1; B.t0 = -1;
          if (!B.dbl && Math.random() < 0.18) { B.dbl = true; B.next = t + 0.12; }
          else { B.dbl = false; B.next = t + every * (0.6 + Math.random() * 0.8); }
        }
        return o * o * (3 - 2 * o);
      }
      return 1;
    }
    _mouth(t, dt, mode, amt) {
      if (mode === 'off') return 0;
      if (mode === 'breath') { const s = Math.sin(t * 1.1) * 0.5 + 0.5; return Math.pow(s, 2.5) * amt; }
      if (mode === 'open') return amt;
      const T = this.talk;
      if (T.until > t + 10) T.until = t; if (T.nt > t + 2) T.nt = t;
      if (t > T.until) { T.on = !T.on; T.until = t + (T.on ? 1.4 + Math.random() * 1.8 : 1.8 + Math.random() * 2.6); }
      if (T.on) { if (t > T.nt) { T.target = Math.random() < 0.2 ? 0 : (0.35 + Math.random() * 0.65) * amt; T.ft = Math.random() * 2 - 1; T.nt = t + 0.1 + Math.random() * 0.12; } }
      else T.target = 0;
      T.val += (T.target - T.val) * Math.min(1, dt * 18);
      T.form += (T.ft - T.form) * Math.min(1, dt * 12);
      return Math.max(0, T.val);
    }
    draw2d() {
      const g = this.g2, img = this.img; if (!g || !img) return;
      const t = (performance.now() - this.t0) / 1000, W = this.cv.width, H = this.cv.height, P = this.pad;
      const iw = W / (1 + P[0] + P[1]), ih = H / (1 + P[2] + P[3]);
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
      g.translate(W / 2, H); if (this.flip) g.scale(-1, 1);
      g.rotate(Math.sin(t * 0.6) * 0.012); g.scale(1, 1 + (Math.sin(t * 1.8) * 0.5 + 0.5) * 0.008);
      g.drawImage(img, -iw / 2, -ih * (1 + P[3]) + ih * 0, iw, ih);
    }
    draw() {
      if (!this.ok) return this.draw2d();
      const gl = this.gl, r = this.rig, img = this.img;
      if (!gl || !img || !r || this.lost) return;
      const now = performance.now(), t = (now - this.t0) / 1000;
      const dt = Math.min(0.05, t - (this.time || 0)); this.time = t;
      const w = img.width || img.naturalWidth, h = img.height || img.naturalHeight, A = w / h, u = this.u;
      gl.viewport(0, 0, this.cv.width, this.cv.height);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      const a = r.anim;
      let o = a.blink ? this._eyeOpen(t, a.blinkEvery) : 1;
      if (this.forceOpen != null) o = this.forceOpen;
      let mo = this._mouth(t, dt, a.mouthMode, a.mouthAmt);
      if (this.forceMouth != null) mo = this.forceMouth;
      gl.uniform1f(u.uA, A); gl.uniform1f(u.uTime, t); gl.uniform1f(u.uFlip, this.flip ? 1 : 0);
      gl.uniform4f(u.uPad, this.pad[0], this.pad[1], this.pad[2], this.pad[3]);
      const E = e => [e.x * A, e.y, e.rx, e.ry];
      gl.uniform4fv(u.uEyeL, E(r.eyeL)); gl.uniform4fv(u.uEyeR, E(r.eyeR));
      gl.uniform2f(u.uEyeRot, r.eyeL.rot || 0, r.eyeR.rot || 0);
      gl.uniform2f(u.uOpen, o, o);
      OCTools.normMouth(r);
      const M = r.mouth;
      gl.uniform4fv(u.uMouth, [M.x * A, M.y, M.rot || 0, M.rx]);
      gl.uniform3f(u.uMouthS, a.mouthMode === 'talk' && this.forceMouth == null ? this.talk.form : 0, M.bow || 0, M.ry);
      gl.uniform3fv(u.uMLine, this._lineCol());
      gl.uniform1f(u.uPx, (1 + this.pad[2] + this.pad[3]) / Math.max(1, this.cv.height));
      gl.uniform1f(u.uMOpen, mo);
      gl.uniform3f(u.uHead, r.head.x * A, r.head.y, r.head.r);
      gl.uniform2f(u.uNeck, r.neck.x * A, r.neck.y);
      gl.uniform1f(u.uHeadAng, (Math.sin(t * 0.7) * 0.03 + Math.sin(t * 1.27 + 1) * 0.012) * a.head);
      gl.uniform1f(u.uHairAmt, a.hair); gl.uniform1f(u.uHairSpd, a.hairSpeed);
      gl.uniform1f(u.uBreath, (Math.sin(t * 1.8) * 0.5 + 0.5) * 0.009 * a.breath);
      gl.uniform1f(u.uSway, Math.sin(t * 0.6) * 0.012 * a.sway);
      gl.uniform1f(u.uCloseY, r.closeY != null ? r.closeY : 0.3);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.mtex);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }
  window.OCAnim = OCAnim;
})();
