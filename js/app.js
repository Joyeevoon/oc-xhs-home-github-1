/* 主程序：首页 / 市集 / 消息 / 我 */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = n => n >= 10000 ? (n / 10000).toFixed(1).replace(/\.0$/, '') + '万' : String(n);
  const AV = i => `img/a${i}.jpg`;

  /* ---------- 随机账号 ---------- */
  const NA = ['草莓', '奶盖', '云朵', '星星', '糯米', '桃桃', '月亮', '布丁', '雪糕', '柚子', '薄荷', '团子', '栗子', '汽水', '泡芙', '樱花', '可可', '芋泥', '年糕', '棉花糖', '小鱼', '奶黄'];
  const NB = ['味的', '家的', '今天也', '超爱', '一只', '软软的', '咕噜', '不吃', '会飞的', '偷吃', ''];
  const NC = ['OC屋', '小可爱', '小猫', '兔兔', '崽崽', '不吃香菜', '养猫中', '不加班', '早睡', '追番中', '星人', '酱', '喵', '养崽日记'];
  const BANNED = /画师|画画中|约稿|太太/;
  const randName = () => pick(NA) + pick(NB) + pick(NC) + (Math.random() < 0.25 ? rint(1, 999) : '') + (Math.random() < 0.15 ? pick(['🍓', '💎', '🌙', '✨', '🐰']) : '');
  /* 首页角色（只用创作者给的角色和图） */
  const CH = {
    st: { name: '霜糖', av: 'img/av-st.jpg' },
    hq: { name: '黑巧甜心派', av: 'img/av-hq.jpg' },
    bd: { name: '布丁', av: 'img/av-bd.jpg' },
    ll: { name: '霜糖琉璃', av: 'img/av-ll.jpg' }
  };
  const FEED = [
    { c: 'll', img: 'img/c6.jpg', ratio: 1, title: 'wink！今天也超可爱的吧🐰', desc: '小礼帽是今天的幸运单品～' },
    { c: 'st', img: 'img/c1.jpg', ratio: 1216 / 832, title: '抓着一大把气球飞上天啦🎈', desc: '今天的云软软的，像棉花糖一样～\n有没有人一起飞！' },
    { c: 'st', img: 'img/c2.jpg', ratio: 1216 / 832, title: '今天的风是蜂蜜味的🍯', desc: '小熊和蜂蜜罐都带上了，出发！' },
    { c: 'hq', img: 'img/c4.jpg', ratio: 1216 / 832, title: '秋天的湖面和红叶🍁', desc: '牵着手就不会被水冲走啦。' },
    { c: 'st', img: 'img/c3.jpg', ratio: 1, title: '比心给刷到这条的你💛', desc: '耳朵是毛绒绒的哦～\n今天也要开开心心！' },
    { c: 'bd', img: 'img/c5.jpg', ratio: 1216 / 832, title: '抱着一摞书来水族馆找你📚', desc: '琉璃又在逗海星了…\n布丁今天也很努力在看书！' },
    { c: 'll', img: 'img/c7.jpg', ratio: 1216 / 832, title: '小水母和我的出门装备💗', desc: '黑色外套配粉粉的裙子，超喜欢这套！' }
  ];
  const DESCS = ['画了好久终于完成了！大家觉得怎么样～\n喜欢的话点个赞吧💕', '设定：喜欢甜食，怕黑，会偷偷给主人留便利贴。\n欢迎互动～', '第一次尝试这种配色，求夸夸🥺', '可以拿去当头像，记得标注作者哦～', '有人想看她的三视图吗？点赞过百就画！'];
  const CMTS = ['太可爱了吧！！！', '这个配色绝了', '已关注～', '想要同款吧唧！', '崽崽眼睛好好看', '蹲后续！', '呜呜呜被可爱到', '是我的天菜'];

  /* ---------- 状态 ---------- */
  const NEW_BIO = 'OC爱好者 · 养崽日常\n记录我家崽崽的点点滴滴\n欢迎来找我玩～';
  const OLD_BIO = 'OC创作者 · 养崽日常\n分享我家崽崽的立绘、设定和周边\n约稿/互动请私信 ✉️';
  const DEF_NOTES = () => [
    { id: 'n1', pin: true, title: '我家崽崽的全身立绘公开！', desc: '', likes: '2565', views: '2.3万', ratio: 0.75, key: null, cover: null, x: 0, y: 0, s: 1 },
    { id: 'n2', pin: true, title: '我的OC日常小剧场', desc: '', likes: '4859', views: '1.6万', ratio: 0.75, key: null, cover: null, x: 0, y: 0, s: 1 },
    { id: 'n3', pin: false, title: '{oc}的设定图公开啦！', desc: '{oc}，我家的宝贝崽崽。\n喜欢的话点个关注～', likes: '2.1万', views: '', ratio: 0.75, key: null, cover: 'oc0', x: 0, y: 0, s: 1 },
    { id: 'n4', pin: false, title: '周边到啦｜吧唧和立牌', desc: '亲眼看到崽崽变成实物真的好感动！', likes: '5320', views: '', ratio: 0.8, key: null, cover: 'oc2', x: 0, y: 0, s: 1 },
    { id: 'n5', pin: false, title: '今日份崽崽营业中✨', desc: '今天也元气满满！', likes: '8634', views: '', ratio: 480 / 560, key: null, cover: 'oc1', x: 0, y: 0, s: 1 }
  ];
  const CHAR_CONVS_FN = () => CHAR_CONVS();
  const DEF = {
    profile: { name: randName(), xhs: String(rint(1000000000, 2999999999)), ip: '上海', bio: NEW_BIO, follow: '21', fans: '1.9万', likes: '3.9万', tags: '10条原创内容 ♀ OC爱好者', ocName: '我的OC', cards: [['✲ 博主合作', '进入合作广场'], ['⚇ 群聊', '查看详情'], ['◷ 浏览记录', '看过的笔记']] },
    oc: { x: 0.6, y: 0.985, h: 0.66, flip: false, visible: true, has: false },
    rig: null, avatarHas: false, bannerHas: false,
    pins: [{ has: false, x: 0, y: 0, s: 1, title: '我家崽崽的全身立绘公开！', likes: '2565', views: '2.3万' }, { has: false, x: 0, y: 0, s: 1, title: '可以DIY我的OC捏捏小工具', likes: '4859', views: '1.6万' }],
    posts: [], notes: null, v: 2, avatarT: { x: 0, y: 0, s: 1 }, convs: null, chat: { msgs: {}, blur: 4, dim: 0.12, bgHas: false, auto: true }, fxName: ''
  };
  const hadState = !!localStorage.getItem('oc-xhs-state-v1');
  const S = Store.loadState(DEF);
  /* 旧数据迁移 */
  if (!S.notes) {
    const ns = DEF_NOTES();
    if (hadState) {
      S.pins.forEach((p, i) => Object.assign(ns[i], { title: p.title, likes: p.likes, views: p.views, x: p.x, y: p.y, s: p.s, key: p.has ? 'pin' + i : null }));
      S.posts.slice().reverse().forEach(po => ns.splice(2, 0, { id: 'p' + po.id, pin: false, title: po.title, desc: po.desc || '', likes: po.likes, views: '', ratio: po.ratio || 0.75, key: 'post' + po.id, cover: null, x: 0, y: 0, s: 1 }));
    }
    S.notes = ns;
  }
  if ((S.v || 1) < 3) {
    if (BANNED.test(S.profile.name)) S.profile.name = randName();
    if (S.profile.bio === OLD_BIO) S.profile.bio = NEW_BIO;
    if (S.profile.tags === '10条原创内容 ♀ OC创作者') S.profile.tags = '10条原创内容 ♀ OC爱好者';
    if (S.convs) { S.convs = null; const oc = S.chat.msgs.oc; S.chat.msgs = {}; if (oc) S.chat.msgs.oc = oc.filter(m => !(m.type === 'text' && BANNED.test(m.text))); S.convFresh = true; }
    S.v = 3;
  }
  if (S.v < 4) {
    if (S.convs) {
      const keep = [S.convs.find(c => c.id === 'oc')].filter(Boolean);
      for (const pre of ['柚子', '芋泥']) { const c = S.convs.find(x => x.name && x.name.startsWith(pre)); if (c) keep.push(c); else { const id = 'u-' + pre; keep.push({ id, name: pre + pick(NB) + pick(NC), av: AV(rint(0, 15)), last: pre === '柚子' ? '你家崽崽好可爱！！' : '在吗在吗～', time: '昨天', unread: rint(1, 9) }); S.chat.msgs[id] = [{ who: 'them', type: 'text', text: keep[keep.length - 1].last }]; } }
      const ids = new Set(keep.map(c => c.id));
      for (const k of Object.keys(S.chat.msgs)) if (k !== 'oc' && !ids.has(k)) delete S.chat.msgs[k];
      const add = CHAR_CONVS_FN();
      add.forEach(c => S.chat.msgs[c.id] = [{ who: 'them', type: 'text', text: c.last }]);
      S.convs = keep.concat(add);
    }
    S.v = 4;
  }
  const save = () => Store.saveState(S);

  /* ---------- 运行时 ---------- */
  let ocImg = null, ocOrig = null, maskA = null, faceUrl = '', fullUrl = '', ocVer = 0, coversCache = null, catCache = null, catCat = '推荐';
  const anim = new OCAnim($('#oc-canvas'));
  const layer = $('#oc-layer');
  const DEFAULT_AV = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd6e0"/><stop offset="1" stop-color="#d6e4ff"/></linearGradient></defs><rect width="100" height="100" fill="url(#g)"/><text x="50" y="62" font-size="30" text-anchor="middle" fill="#fff" font-family="sans-serif" font-weight="bold">OC</text></svg>');
  const myAvatar = () => (S.avatarHas && Store.cachedUrl('avatar')) || faceUrl || DEFAULT_AV;
  const ocAvatar = () => faceUrl || DEFAULT_AV;

  const toast = (m, t = 1800) => { const el = $('#toast'); el.textContent = m; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), t); };
  function pickFile(accept = 'image/*') {
    return new Promise(res => { const i = $('#file-pick'); i.accept = accept; i.value = ''; i.onchange = () => res(i.files[0] || null); i.click(); });
  }
  function addLayer(html, cls) { const d = document.createElement('div'); d.className = cls || ''; d.innerHTML = html; $('#layers').appendChild(d); return d; }
  function sheet(title, bodyHTML, { ok = '保存', onOk, onClose, noHead } = {}) {
    const wrap = addLayer(`<div class="mask"></div><div class="sheet">${noHead ? '' : `<div class="sheet-h"><button data-x>取消</button><span>${title}</span><button class="red" data-ok>${ok}</button></div>`}<div class="sheet-b">${bodyHTML}</div></div>`);
    const close = () => { wrap.remove(); onClose && onClose(); };
    wrap.querySelector('.mask').onclick = close;
    wrap.querySelector('[data-x]') && (wrap.querySelector('[data-x]').onclick = close);
    wrap.querySelector('[data-ok]') && (wrap.querySelector('[data-ok]').onclick = async () => { if (onOk && (await onOk(wrap)) === false) return; wrap.remove(); });
    return { el: wrap, close };
  }
  function actions(list, title) {
    const w = addLayer(`<div class="mask"></div><div class="sheet action-list">${title ? `<div class="sheet-h" style="justify-content:center;font-size:14px;color:#999;font-weight:400">${title}</div>` : ''}${list.map((a, i) => `<button data-i="${i}">${a[0]}${a[2] ? `<small>${a[2]}</small>` : ''}</button>`).join('')}<button class="cancel">取消</button></div>`);
    w.querySelector('.mask').onclick = w.querySelector('.cancel').onclick = () => w.remove();
    w.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { w.remove(); list[+b.dataset.i][1](); });
  }
  function full(title, bodyHTML, right = '') {
    const w = addLayer(`<div class="full-h"><button class="ico-btn" data-back><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><b>${title}</b>${right || '<span class="sp"></span>'}</div>${bodyHTML}`, 'full');
    w.querySelector('[data-back]').onclick = () => w.remove();
    return w;
  }
  function busy(msg) { const b = document.createElement('div'); b.className = 'busy'; b.innerHTML = `<i></i><span>${msg}</span>`; $('#phone').appendChild(b); return { set: m => b.querySelector('span').textContent = m, done: () => b.remove() }; }

  /* ---------- 瀑布流 ---------- */
  function waterfall(el, cards) {
    el.innerHTML = '<div class="wf-col"></div><div class="wf-col"></div>';
    const cols = $$('.wf-col', el), h = [0, 0];
    cards.forEach(c => { const i = h[0] <= h[1] ? 0 : 1; cols[i].insertAdjacentHTML('beforeend', c.html); h[i] += (c.h || 1.6); });
  }
  const heart = '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>';
  function noteCard({ id, img, ratio = 0.75, title, av, name, likes, play, pin, views, extra = '', imgStyle = '' }) {
    return {
      h: 1 / ratio + 0.45, html: `<div class="card" data-note="${id}"><div class="cv" style="aspect-ratio:${ratio}">${pin ? '<span class="pin">置顶</span>' : ''}${img ? (imgStyle && typeof imgStyle === 'object' ? pzHTML(img, imgStyle) : `<img src="${img}" loading="lazy">`) : ''}${play ? '<span class="play">▶</span>' : ''}${views ? `<span class="views">👁 ${esc(views)}</span>` : ''}${extra}</div>
      <div class="tt">${esc(title)}</div><div class="ft"><img src="${av}"><span class="nm">${esc(name)}</span><span class="lk" data-like>${heart}<em>${esc(likes)}</em></span></div></div>`
    };
  }

  /* ---------- 首页 ---------- */
  let homeItems = null;
  function buildHome() {
    homeItems = FEED.map((f, i) => ({ id: 'h' + i, img: f.img, ratio: f.ratio, title: f.title, av: CH[f.c].av, name: CH[f.c].name, c: f.c, likes: fmt(rint(800, 26000)), play: false, desc: f.desc }));
  }
  function renderHome() {
    if (!homeItems) buildHome();
    $('#home-city').textContent = (S.profile.ip || '上海').slice(0, 4);
    const cards = homeItems.map(noteCard);
    const covers = getCovers();
    const mine = S.notes.filter(n => noteImg(n)).slice(0, 2);
    mine.forEach((n, i) => cards.splice(i ? 6 : 1, 0, myCard(n, false)));
    cards.splice(3, 0, { h: 1.4, html: `<div class="card survey">近一周使用小红书"发现"页面时，<br>你觉得OC内容多吗？<div class="faces"><div data-act="toast" data-msg="感谢反馈！"><b>😖</b>很少</div><div data-act="toast" data-msg="感谢反馈！"><b>😐</b>一般</div><div data-act="toast" data-msg="感谢反馈！"><b>😍</b>超多</div></div></div>` });
    waterfall($('#home-feed'), cards);
  }

  /* ---------- 我 ---------- */
  function getCovers() {
    if (!ocImg) return null;
    if (!coversCache || coversCache.v !== ocVer) coversCache = { v: ocVer, list: Goods.covers(ocImg, S.rig, S.profile.ocName) };
    return coversCache.list;
  }
  const ocText = t => String(t || '').replace(/\{oc\}/g, S.profile.ocName);
  function noteImg(n) { if (n.key) return Store.cachedUrl(n.key) || ''; if (n.cover) { const cv = getCovers(); return cv ? cv[+n.cover.slice(2)] : ''; } return ''; }
  function myCard(n, editable) {
    const url = noteImg(n);
    return noteCard({ id: 'my:' + n.id, img: url, ratio: n.ratio || 0.75, title: ocText(n.title), av: myAvatar(), name: S.profile.name, likes: n.likes, pin: n.pin && editable, views: n.views && editable ? n.views : '', imgStyle: url ? { x: n.x, y: n.y, s: n.s } : '',
      extra: editable ? (url ? `<button class="edit-pin" data-noteedit="${n.id}">✎ 编辑</button>` : `<div class="pin-empty"><b>＋</b>上传置顶作品<small style="font-size:11px">可调整位置和大小</small></div>`) : '' });
  }
  window.fitPz = function (img) {
    const box = img.parentNode.parentNode, bw = box.clientWidth || 1, bh = box.clientHeight || 1, ir = img.naturalWidth / img.naturalHeight, br = bw / bh;
    let w = 100, h = 100; if (ir > br) w = ir / br * 100; else h = br / ir * 100;
    Object.assign(img.style, { width: w + '%', height: h + '%', left: (100 - w) / 2 + '%', top: (100 - h) / 2 + '%' });
  };
  const pzHTML = (url, t) => `<div class="pz" style="transform:translate(${t.x}%,${t.y}%) scale(${t.s})"><img src="${url}" onload="fitPz(this)"></div>`;
  function pinStyle(p) { return `transform:translate(${p.x}%,${p.y}%) scale(${p.s});transform-origin:50% 50%`; }
  function renderMe() {
    const p = S.profile;
    $('#me-name').textContent = p.name;
    $('#me-xhs').textContent = p.xhs; $('#me-ip').textContent = p.ip;
    $('#me-stats').innerHTML = `<div data-edit="follow"><b>${esc(p.follow)}</b>关注</div><div data-edit="fans"><b>${esc(p.fans)}</b>粉丝</div><div data-edit="likes"><b>${esc(p.likes)}</b>获赞与收藏</div>`;
    $('#me-bio').textContent = p.bio || '点击这里填写简介';
    $('#me-tags').innerHTML = (p.tags || '').split(/[,，\s]+/).filter(Boolean).map(t => `<span>${esc(t)}</span>`).join('');
    $('#me-avatar').style.backgroundImage = `url("${myAvatar()}")`;
    const bgUrl = (S.bannerHas && Store.cachedUrl('banner')) || Store.cachedUrl('ocOrig') || Store.cachedUrl('oc');
    $('#me-bg').innerHTML = bgUrl ? `<img src="${bgUrl}">` : '';
    $('.me-cards').innerHTML = (p.cards || []).map(c => `<div class="me-card" data-act="toast" data-msg="${esc(c[0].replace(/^\S+\s/, ''))}"><b>${esc(c[0])}</b><span>${esc(c[1])}</span></div>`).join('');
    const ordered = S.notes.filter(n => n.pin).concat(S.notes.filter(n => !n.pin));
    const cards = ordered.filter(n => n.pin || noteImg(n)).map(n => myCard(n, true));
    waterfall($('#me-notes'), cards);
    layoutOC();
  }
  /* 立绘摆放 */
  function layoutOC() {
    const page = $('#page-me'), pw = page.clientWidth, ph = page.clientHeight;
    layer.style.display = S.oc.visible || !ocImg ? '' : 'none';
    if (!ocImg) { layer.classList.add('empty'); Object.assign(layer.style, { left: '0px', top: '0px', width: pw + 'px', height: ph + 'px' }); return; }
    layer.classList.remove('empty');
    const h = S.oc.h * ph, w = h * anim.aspect();
    Object.assign(layer.style, { left: (S.oc.x * pw - w / 2) + 'px', top: (S.oc.y * ph - h) + 'px', width: w + 'px', height: h + 'px' });
    anim.flip = !!S.oc.flip;
    anim.resize(w, h);
  }
  function animRun(on) { if (on && ocImg && S.oc.visible) anim.start(); else anim.stop(); }

  function startPlace() {
    if (!ocImg) return uploadOC();
    if (!S.oc.visible) { S.oc.visible = true; layoutOC(); animRun(true); }
    layer.classList.add('placing'); $('#oc-place-bar').classList.add('on');
    $('#oc-size').value = Math.round(S.oc.h * 100);
  }
  (function placeEvents() {
    const ptr = new Map(); let st = null, pin = null;
    layer.addEventListener('pointerdown', e => {
      if (layer.classList.contains('empty')) return;
      if (!layer.classList.contains('placing')) return;
      layer.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]);
      if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pin = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), h: S.oc.h }; st = null; }
      else st = { x: e.clientX, y: e.clientY, ox: S.oc.x, oy: S.oc.y };
    });
    layer.addEventListener('pointermove', e => {
      if (!ptr.has(e.pointerId)) return; ptr.set(e.pointerId, [e.clientX, e.clientY]);
      const page = $('#page-me');
      if (pin && ptr.size === 2) { const [a, b] = [...ptr.values()]; S.oc.h = Math.max(0.2, Math.min(1.5, pin.h * Math.hypot(a[0] - b[0], a[1] - b[1]) / pin.d)); $('#oc-size').value = Math.round(S.oc.h * 100); layoutOC(); return; }
      if (!st) return;
      S.oc.x = st.ox + (e.clientX - st.x) / page.clientWidth; S.oc.y = st.oy + (e.clientY - st.y) / page.clientHeight; layoutOC();
    });
    const up = e => { ptr.delete(e.pointerId); if (ptr.size < 2) pin = null; if (!ptr.size) st = null; };
    layer.addEventListener('pointerup', up); layer.addEventListener('pointercancel', up);
    layer.addEventListener('wheel', e => { if (!layer.classList.contains('placing')) return; e.preventDefault(); S.oc.h = Math.max(0.2, Math.min(1.5, S.oc.h * (e.deltaY < 0 ? 1.06 : 1 / 1.06))); $('#oc-size').value = Math.round(S.oc.h * 100); layoutOC(); }, { passive: false });
    $('#oc-size').addEventListener('input', e => { S.oc.h = e.target.value / 100; layoutOC(); });
    $('#oc-flip').onclick = () => { S.oc.flip = !S.oc.flip; layoutOC(); };
    $('#oc-place-done').onclick = () => { layer.classList.remove('placing'); $('#oc-place-bar').classList.remove('on'); save(); toast('位置已保存'); };
    $('#oc-empty').onclick = () => uploadOC();
  })();

  /* ---------- 直接拖动主页上的立绘（只在按住她身上时） ---------- */
  (function dragOC() {
    const page = $('#page-me');
    let amap = null, aver = -1, drag = null, suppress = false;
    function onOC(cx, cy) {
      if (!ocImg || !S.oc.visible || layer.classList.contains('placing') || layer.classList.contains('empty') || curTab !== 'me') return false;
      const r = layer.getBoundingClientRect();
      if (cx < r.left || cx > r.right || cy < r.top || cy > r.bottom) return false;
      if (aver !== ocVer) {
        const w = 160, h = Math.max(1, Math.round(160 * ocImg.height / ocImg.width)), c = document.createElement('canvas'); c.width = w; c.height = h;
        const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(ocImg, 0, 0, w, h);
        amap = { w, h, d: g.getImageData(0, 0, w, h).data }; aver = ocVer;
      }
      const P = anim.pad, u = (cx - r.left) / r.width, v = (cy - r.top) / r.height;
      let ix = u * (1 + P[0] + P[1]) - P[0]; const iy = v * (1 + P[2] + P[3]) - P[2];
      if (S.oc.flip) ix = 1 - ix;
      if (ix < 0 || ix > 1 || iy < 0 || iy > 1) return false;
      const X = Math.round(ix * (amap.w - 1)), Y = Math.round(iy * (amap.h - 1));
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const x = X + dx, y = Y + dy;
        if (x >= 0 && y >= 0 && x < amap.w && y < amap.h && amap.d[(y * amap.w + x) * 4 + 3] > 60) return true;
      }
      return false;
    }
    const begin = (x, y) => { drag = { x, y, ox: S.oc.x, oy: S.oc.y, moved: false }; };
    const move = (x, y) => {
      if (!drag) return;
      const dx = x - drag.x, dy = y - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 5) return;
      drag.moved = true; page.style.cursor = 'grabbing';
      S.oc.x = Math.max(0, Math.min(1, drag.ox + dx / page.clientWidth));
      S.oc.y = Math.max(0.2, Math.min(1.6, drag.oy + dy / page.clientHeight));
      layoutOC();
    };
    const end = () => { if (!drag) return false; const moved = drag.moved; drag = null; page.style.cursor = ''; if (moved) { save(); suppress = true; setTimeout(() => suppress = false, 60); } return moved; };
    page.addEventListener('touchstart', e => {
      if (e.touches.length !== 1) { drag = null; return; }
      const t = e.touches[0]; if (!onOC(t.clientX, t.clientY)) return;
      e.preventDefault(); begin(t.clientX, t.clientY); drag.tx = t.clientX; drag.ty = t.clientY;
    }, { passive: false });
    page.addEventListener('touchmove', e => { if (!drag) return; e.preventDefault(); const t = e.touches[0]; drag.tx = t.clientX; drag.ty = t.clientY; move(t.clientX, t.clientY); }, { passive: false });
    page.addEventListener('touchend', () => {
      if (!drag) return; const x = drag.x, y = drag.y;
      if (!end()) { const el = document.elementFromPoint(x, y); el && el.click(); }   // 轻点：照常点到她身后的内容
    });
    page.addEventListener('touchcancel', () => { drag = null; });
    page.addEventListener('mousedown', e => {
      if (e.button !== 0 || !onOC(e.clientX, e.clientY)) return;
      e.preventDefault(); begin(e.clientX, e.clientY);
      const mm = ev => move(ev.clientX, ev.clientY), mu = () => { end(); removeEventListener('mousemove', mm); removeEventListener('mouseup', mu); };
      addEventListener('mousemove', mm); addEventListener('mouseup', mu);
    });
    page.addEventListener('mousemove', e => { if (!drag) page.style.cursor = onOC(e.clientX, e.clientY) ? 'grab' : ''; });
    document.addEventListener('click', e => { if (suppress) { e.stopPropagation(); e.preventDefault(); } }, true);
  })();

  /* ---------- OC 图片 ---------- */
  function hasAlpha(c) { const d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4 * 13) if (d[i] < 240) { if (++n > 200) return true; } return false; }
  async function setOC(img, rig, mask) {
    ocImg = img; S.rig = rig; maskA = mask; S.oc.has = true; ocVer++;
    anim.setImage(img); anim.setRig(S.rig); anim.setMask(Studio.maskToTex(mask));
    faceUrl = OCTools.faceCrop(img, rig, 240, ['#fff0f4', '#eef4ff']).toDataURL('image/jpeg', 0.9);
    const fc = document.createElement('canvas'); const k = Math.min(1, 360 / img.height); fc.width = img.width * k; fc.height = img.height * k; fc.getContext('2d').drawImage(img, 0, 0, fc.width, fc.height); fullUrl = fc.toDataURL('image/png');
    catCache = null;
  }
  async function freshRig(img) { if (OCTools.detectHead) await OCTools.detectHead(img); const r = OCTools.autoRig(img, S.rig); const m = Studio.grayToAlpha(OCTools.autoMask(img, r)); return { rig: r, mask: m }; }
  async function persistOC(img, mask) {
    await Store.putBlob('oc', await Store.canvasBlob(img, 'image/png'));
    await Store.putBlob('mask', await Store.canvasBlob(mask, 'image/png'));
    save();
  }
  async function doCut(kind, tol, progress) {
    const src = ocOrig || ocImg;
    let out;
    if (kind === 'ai') {
      out = await OCTools.aiCutout(src, (key, cur, tot) => { if (progress && tot) progress(key.includes('fetch') ? `下载抠图模型 ${Math.round(cur / tot * 100)}%` : '正在抠图…'); });
    } else if (kind === 'flood') out = OCTools.floodCutout(src, tol);
    else { out = document.createElement('canvas'); out.width = src.width; out.height = src.height; out.getContext('2d').drawImage(src, 0, 0); }
    const f = await freshRig(out);
    return { img: out, rig: f.rig, mask: f.mask };
  }
  async function uploadOC() {
    const file = await pickFile(); if (!file) return;
    const b = busy('读取立绘…');
    const c = await Store.fileToCanvas(file, 1600);
    ocOrig = c; await Store.putBlob('ocOrig', await Store.canvasBlob(c, 'image/png'));
    b.done();
    const finish = async (res) => {
      await setOC(res.img, res.rig, res.mask); await persistOC(res.img, res.mask);
      S.oc.visible = true; save(); renderAll(); animRun(curTab === 'me');
      openStudio('eye');
      toast(OCTools.rigMessage ? OCTools.rigMessage(res.rig) : '已自动匹配眼睛和嘴巴。不准的话点「点选定位」，依次点左眼、右眼、嘴巴', 3600);
    };
    const run = async (kind) => {
      const bb = busy(kind === 'ai' ? '正在加载抠图模型…（首次约40MB）' : '处理中…');
      try { await finish(await doCut(kind, 38, m => bb.set(m))); }
      catch (e) { console.error(e); toast('AI抠图暂时不可用，已保留原图'); await finish(await doCut('orig')); }
      bb.done();
    };
    if (hasAlpha(c)) { const t = OCTools.trim(c); const hb = busy('正在离线识别五官…'); let f; try { f = await freshRig(t); } finally { hb.done(); } await finish({ img: t, rig: f.rig, mask: f.mask }); }
    else actions([['✨ AI智能抠图（推荐）', () => run('ai'), '浏览器本地完成，首次需下载模型'], ['去除纯色背景', () => run('flood'), '适合白底/纯色底的立绘'], ['保留背景直接使用', () => run('orig')]], '这张图有背景，要先抠图吗？');
  }
  function openStudio(tab = 'eye') {
    if (!ocImg) return uploadOC();
    animRun(false);
    Studio.open({
      img: ocImg, rig: S.rig, mask: maskA, tab,
      onCut: doCut,
      onReplace: () => { animRun(curTab === 'me'); uploadOC(); },
      onSave: async (rig, mask, img) => {
        const changed = img !== ocImg;
        await setOC(img, rig, mask);
        await persistOC(img, mask);
        renderAll(); layoutOC(); animRun(curTab === 'me');
        toast(changed ? '立绘和绑定已保存' : '绑定已保存');
      }
    });
    const st = Studio.current; const orig = st.root.querySelector('[data-k=back]');
    orig.addEventListener('click', () => animRun(curTab === 'me'));
  }
  function ocMenu() {
    actions([
      [ocImg ? '更换OC立绘' : '上传OC立绘', uploadOC, '透明底PNG效果最好'],
      ['调整位置和大小', startPlace],
      ['眼睛·嘴巴·发丝 绑定微调', () => openStudio('eye'), '匹配位置后可手动微调'],
      [S.oc.visible ? '隐藏立绘' : '显示立绘', () => { S.oc.visible = !S.oc.visible; save(); layoutOC(); animRun(curTab === 'me'); }]
    ], 'OC 立绘');
  }

  /* ---------- 编辑主页 ---------- */
  function openEdit(focus) {
    const p = S.profile;
    const s = sheet('编辑主页', `
      <div class="field"><label>头像</label><div class="imgrow"><div class="thumb" id="ed-av" style="background-image:url('${myAvatar()}')"></div><button class="btn red" data-av="up">上传头像</button><button class="btn" data-av="oc">从OC立绘裁剪</button>${S.avatarHas ? '<button class="btn" data-av="adj">调整当前头像</button>' : ''}</div></div>
      <div class="field"><label>主页背景</label><div class="imgrow"><button class="btn" data-up="banner">上传背景图</button><button class="btn ghost" data-use="banner">用OC立绘模糊</button></div></div>
      <div class="field"><label>账号名字</label><input type="text" data-f="name" value="${esc(p.name)}" maxlength="24"></div>
      <div class="field"><div class="row3"><div><small>小红书号</small><input type="text" data-f="xhs" value="${esc(p.xhs)}"></div><div><small>IP属地</small><input type="text" data-f="ip" value="${esc(p.ip)}"></div></div></div>
      <div class="field"><label>简介（可换行）</label><textarea data-f="bio" maxlength="200">${esc(p.bio)}</textarea></div>
      <div class="field"><label>数据（可写成 1.9万 这种格式）</label><div class="row3"><div><small>关注</small><input type="text" data-f="follow" value="${esc(p.follow)}"></div><div><small>粉丝</small><input type="text" data-f="fans" value="${esc(p.fans)}"></div><div><small>获赞与收藏</small><input type="text" data-f="likes" value="${esc(p.likes)}"></div></div></div>
      <div class="field"><label>标签（空格分隔）</label><input type="text" data-f="tags" value="${esc(p.tags)}"></div>
      <div class="field"><label>OC名字（聊天、周边、星星特效会用到）</label><input type="text" data-f="ocName" value="${esc(p.ocName)}" maxlength="12"></div>`, {
      onOk: (w) => {
        $$('[data-f]', w).forEach(i => p[i.dataset.f] = i.value.trim() === '' && i.dataset.f !== 'bio' ? p[i.dataset.f] : i.value);
        ocVer++; catCache = null; save(); renderAll(); toast('主页已更新');
      }
    });
    const el = s.el;
    if (focus) setTimeout(() => { const i = el.querySelector(`[data-f="${focus}"]`); i && (i.focus(), i.select && i.select()); }, 300);
    el.addEventListener('click', async e => {
      const av = e.target.dataset.av;
      if (av) {
        let src = null, init = null;
        if (av === 'up') { const f = await pickFile(); if (!f) return; const c = await Store.fileToCanvas(f, 1200); src = await Store.canvasBlob(c, 'image/jpeg', 0.92); }
        else if (av === 'oc') {
          if (!ocImg) return toast('先上传OC立绘');
          const c = document.createElement('canvas'); c.width = ocImg.width; c.height = ocImg.height; const g = c.getContext('2d');
          const gr = g.createLinearGradient(0, 0, c.width, c.height); gr.addColorStop(0, '#fff0f4'); gr.addColorStop(1, '#eef4ff'); g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height); g.drawImage(ocImg, 0, 0);
          src = await Store.canvasBlob(c, 'image/jpeg', 0.92);
          const ed = Math.abs(S.rig.eyeR.x - S.rig.eyeL.x) * c.width, fx = (S.rig.eyeL.x + S.rig.eyeR.x) / 2 * c.width, fy = (S.rig.eyeL.y + S.rig.eyeR.y) / 2 * c.height + ed * 0.3;
          const k0 = Math.max(1 / c.width, 1 / c.height), sc = 1 / (k0 * ed * 3.4);
          init = { s: sc, x: -sc * k0 * (fx - c.width / 2) * 100, y: -sc * k0 * (fy - c.height / 2) * 100 };
        } else { const b = await Store.getBlob('avatarSrc'); if (!b) return; src = b; init = S.avatarT; }
        openAvatarCrop(src, init, () => { el.querySelector('#ed-av').style.backgroundImage = `url('${myAvatar()}')`; });
        return;
      }
      const up = e.target.dataset.up, use = e.target.dataset.use;
      if (up) {
        const f = await pickFile(); if (!f) return;
        const c = await Store.fileToCanvas(f, up === 'avatar' ? 400 : 1000);
        await Store.putBlob(up, await Store.canvasBlob(c, 'image/jpeg', 0.88));
        S[up + 'Has'] = true; save(); renderAll(); if (up === 'avatar') el.querySelector('#ed-av').style.backgroundImage = `url('${myAvatar()}')`;
        toast(up === 'avatar' ? '头像已更新' : '背景已更新');
      }
      if (use) { S[use + 'Has'] = false; save(); renderAll(); if (use === 'avatar') el.querySelector('#ed-av').style.backgroundImage = `url('${myAvatar()}')`; toast(ocImg ? '已切换' : '上传OC立绘后会自动使用'); }
    });
  }

  /* ---------- 头像裁剪 ---------- */
  function openAvatarCrop(srcBlob, init, done) {
    const tmp = Object.assign({ x: 0, y: 0, s: 1 }, init || {});
    const url = URL.createObjectURL(srcBlob);
    const s = sheet('调整头像', `<div class="cropper" id="avc" style="aspect-ratio:1;width:250px;border-radius:50%">${pzHTML(url, tmp)}</div>
      <div class="slider-row"><span>缩放</span><input type="range" id="avc-s" min="0.3" max="8" step="0.01" value="${tmp.s}"><em id="avc-v"></em></div>
      <div style="display:flex;justify-content:center"><button class="btn" id="avc-r">重置</button></div>
      <p style="font-size:12px;color:#999;text-align:center;margin-top:8px">拖动调整位置 · 滑块/双指缩放</p>`, {
      onOk: async () => {
        const im = await Store.loadImg(url), O = 400, c = document.createElement('canvas'); c.width = c.height = O;
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, O, O);
        const k0 = Math.max(O / im.naturalWidth, O / im.naturalHeight);
        g.translate(O / 2 + tmp.x / 100 * O, O / 2 + tmp.y / 100 * O); g.scale(tmp.s * k0, tmp.s * k0); g.drawImage(im, -im.naturalWidth / 2, -im.naturalHeight / 2);
        await Store.putBlob('avatarSrc', srcBlob); await Store.putBlob('avatar', await Store.canvasBlob(c, 'image/jpeg', 0.9));
        S.avatarHas = true; S.avatarT = { x: tmp.x, y: tmp.y, s: tmp.s }; save(); renderAll(); done && done(); toast('头像已更新');
      }
    });
    const el = s.el, cr = $('#avc', el);
    const paint = () => { cr.querySelector('.pz').style.transform = `translate(${tmp.x}%,${tmp.y}%) scale(${tmp.s})`; $('#avc-s', el).value = tmp.s; $('#avc-v', el).textContent = tmp.s.toFixed(2) + '×'; };
    paint();
    $('#avc-s', el).oninput = e => { tmp.s = +e.target.value; paint(); };
    $('#avc-r', el).onclick = () => { tmp.x = tmp.y = 0; tmp.s = 1; paint(); };
    cropper(cr, tmp, paint);
  }

  /* ---------- 笔记编辑（主页每一条都能改） ---------- */
  function cropper(el, tmp, onPaint) {
    const ptr = new Map(); let st = null, pz = null;
    el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pz = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), s: tmp.s }; st = null; } else st = { x: e.clientX, y: e.clientY, ox: tmp.x, oy: tmp.y }; });
    el.addEventListener('pointermove', e => {
      if (!ptr.has(e.pointerId)) return; ptr.set(e.pointerId, [e.clientX, e.clientY]);
      if (pz && ptr.size === 2) { const [a, b] = [...ptr.values()]; tmp.s = Math.max(0.3, Math.min(5, pz.s * Math.hypot(a[0] - b[0], a[1] - b[1]) / pz.d)); onPaint(); return; }
      if (!st) return; tmp.x = st.ox + (e.clientX - st.x) / el.clientWidth * 100; tmp.y = st.oy + (e.clientY - st.y) / el.clientHeight * 100; onPaint();
    });
    const up = e => { ptr.delete(e.pointerId); if (ptr.size < 2) pz = null; if (!ptr.size) st = null; };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', e => { e.preventDefault(); tmp.s = Math.max(0.3, Math.min(5, tmp.s * (e.deltaY < 0 ? 1.05 : 1 / 1.05))); onPaint(); }, { passive: false });
  }
  function openNoteEdit(id, isNew) {
    const n = isNew ? { id: 'p' + Date.now(), pin: false, title: '', desc: '', likes: '0', views: '', ratio: 0.75, key: null, cover: null, x: 0, y: 0, s: 1 } : S.notes.find(x => x.id === id);
    if (!n) return;
    const tmp = { x: n.x, y: n.y, s: n.s, ratio: n.ratio || 0.75, cover: n.cover, key: n.key };
    let blob = null; const url = noteImg(n);
    const RATIOS = [[0.75, '3:4'], [1, '1:1'], [0.8, '4:5'], [4 / 3, '4:3']];
    const s = sheet(isNew ? '发布笔记' : '编辑笔记', `
      <div class="cropper" id="cr" style="aspect-ratio:${tmp.ratio}">${url ? pzHTML(url, tmp) : '<div class="pin-empty" style="position:absolute;inset:0"><b>＋</b>点下方上传图片</div>'}<div class="grid"></div></div>
      <div class="slider-row"><span>缩放</span><input type="range" id="cr-s" min="0.3" max="5" step="0.01" value="${tmp.s}"><em id="cr-v"></em></div>
      <div style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin:2px 0 8px">${RATIOS.map(r => `<button class="btn ${Math.abs(r[0] - tmp.ratio) < 0.01 ? 'red' : ''}" data-ratio="${r[0]}">${r[1]}</button>`).join('')}</div>
      <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin:4px 0 8px"><button class="btn red" id="cr-up">${url ? '更换图片' : '上传图片'}</button><button class="btn" id="cr-reset">重置位置</button>${n.cover ? '<button class="btn" id="cr-oc">用OC封面</button>' : ''}</div>
      <p style="font-size:12px;color:#999;text-align:center">拖动图片调整位置 · 滑块/双指缩放</p>
      <div class="field"><label>标题</label><input type="text" id="cr-t" value="${esc(ocText(n.title))}" placeholder="填写标题"></div>
      <div class="field"><label>正文</label><textarea id="cr-d" placeholder="添加正文">${esc(ocText(n.desc))}</textarea></div>
      <div class="field"><div class="row3"><div><small>点赞数</small><input type="text" id="cr-l" value="${esc(n.likes)}"></div><div><small>浏览数（置顶显示）</small><input type="text" id="cr-w" value="${esc(n.views)}"></div></div></div>
      <div class="field" style="display:flex;align-items:center;justify-content:space-between"><label style="margin:0;font-size:14px;color:#333">置顶这条笔记</label><input type="checkbox" id="cr-pin" ${n.pin ? 'checked' : ''} style="width:20px;height:20px;accent-color:#ff2442"></div>
      ${isNew ? '' : '<div class="field"><button class="btn" id="cr-del" style="color:#ff2442">删除这条笔记</button></div>'}`, {
      ok: isNew ? '发布' : '保存',
      onOk: async (w) => {
        if (isNew && !blob) { toast('先选一张图片吧'); return false; }
        if (blob) { const key = 'note-' + n.id + '-' + Date.now(); await Store.putBlob(key, blob); if (n.key && n.key !== key) Store.delBlob(n.key); tmp.key = key; tmp.cover = null; }
        Object.assign(n, { x: tmp.x, y: tmp.y, s: tmp.s, ratio: tmp.ratio, key: tmp.key, cover: tmp.cover, title: $('#cr-t', w).value || '分享图片', desc: $('#cr-d', w).value, likes: $('#cr-l', w).value, views: $('#cr-w', w).value, pin: $('#cr-pin', w).checked });
        if (isNew) S.notes.unshift(n);
        save(); renderAll(); if (isNew) switchTab('me'); toast(isNew ? '发布成功' : '笔记已更新');
      }
    });
    const el = s.el, cr = $('#cr', el);
    const paint = () => { const pz = cr.querySelector('.pz'); if (pz) pz.style.transform = `translate(${tmp.x}%,${tmp.y}%) scale(${tmp.s})`; $('#cr-s', el).value = tmp.s; $('#cr-v', el).textContent = tmp.s.toFixed(2) + '×'; };
    paint();
    $('#cr-s', el).oninput = e => { tmp.s = +e.target.value; paint(); };
    $('#cr-reset', el).onclick = () => { tmp.x = tmp.y = 0; tmp.s = 1; paint(); };
    el.querySelectorAll('[data-ratio]').forEach(b => b.onclick = () => { tmp.ratio = +b.dataset.ratio; cr.style.aspectRatio = tmp.ratio; const im = cr.querySelector('.pz img'); if (im) requestAnimationFrame(() => fitPz(im)); el.querySelectorAll('[data-ratio]').forEach(x => x.classList.toggle('red', x === b)); });
    const setImg = u => { tmp.x = tmp.y = 0; tmp.s = 1; cr.innerHTML = pzHTML(u, tmp) + '<div class="grid"></div>'; paint(); };
    $('#cr-up', el).onclick = async () => {
      const f = await pickFile(); if (!f) return;
      const c = await Store.fileToCanvas(f, 1400); blob = await Store.canvasBlob(c, 'image/jpeg', 0.9);
      if (isNew) { tmp.ratio = Math.max(0.6, Math.min(1.34, c.width / c.height)); cr.style.aspectRatio = tmp.ratio; el.querySelectorAll('[data-ratio]').forEach(x => x.classList.remove('red')); }
      setImg(URL.createObjectURL(blob));
    };
    const ocb = $('#cr-oc', el); if (ocb) ocb.onclick = () => { const cv = getCovers(); if (!cv) return toast('先上传OC立绘'); blob = null; tmp.key = null; tmp.cover = n.cover; setImg(cv[+tmp.cover.slice(2)]); };
    const del = $('#cr-del', el); if (del) del.onclick = () => actions([['删除', () => { S.notes = S.notes.filter(x => x !== n); if (n.key) Store.delBlob(n.key); save(); s.close(); renderAll(); toast('已删除'); }]], '确定删除这条笔记？');
    cropper(cr, tmp, paint);
  }

  /* ---------- 笔记详情 ---------- */
  function openNote(id) {
    let n;
    const mine = { av: myAvatar(), name: S.profile.name };
    if (id.startsWith('h')) n = homeItems.find(x => x.id === id);
    else if (id.startsWith('my:')) { const no = S.notes.find(x => x.id === id.slice(3)); if (!no) return; const u = noteImg(no); if (!u) return openNoteEdit(no.id); n = { img: u, title: ocText(no.title), likes: no.likes, desc: ocText(no.desc), ...mine, t: { x: no.x, y: no.y, s: no.s }, editId: no.id, ratio: no.ratio }; }
    if (!n) return;
    const right = n.editId ? `<button class="btn" data-pe style="margin-right:6px">✎ 编辑</button>` : `<button class="follow" style="margin-right:8px">${n.name === S.profile.name ? '分享' : '关注'}</button>`;
    const w = full('', `<div class="scroll"><div style="position:relative;overflow:hidden;width:100%;height:${Math.round(Math.min($('#phone').clientWidth / (n.ratio || 0.75), 520))}px;background:#f2f2f2">${n.t ? pzHTML(n.img, n.t) : `<img class="note-img" src="${n.img}" style="height:100%">`}</div>
      <div class="note-body"><h3>${esc(n.title)}</h3><p>${esc(n.desc || '')}</p><div class="tags">#OC #原创角色 #二次元 #画画日常</div><div class="date">${rint(1, 12)}-${rint(1, 28)} · ${S.profile.ip}</div>
      <div style="margin-top:18px;font-size:13px;color:#666">共 ${rint(20, 600)} 条评论</div>
      ${(n.c ? Object.keys(CH).filter(k => k !== n.c).map(k => CH[k]) : [0, 1, 2, 3].map(() => ({ av: AV(rint(0, 15)), name: randName() }))).map(p => `<div class="cmt"><img src="${p.av}"><div>${esc(p.name)}<p>${esc(pick(CMTS))}</p></div></div>`).join('')}</div></div>
      <div class="gd-bar" style="align-items:center;font-size:13px;color:#555"><div style="flex:1;height:36px;border-radius:18px;background:#f4f4f4;display:flex;align-items:center;padding:0 14px;color:#aaa">说点什么…</div><span style="display:flex;align-items:center;gap:3px">${heart}${esc(n.likes)}</span><span>⭐ ${rint(50, 900)}</span></div>`, right);
    w.querySelector('.full-h b').outerHTML = `<div class="note-auth"><img src="${n.av}"><span>${esc(n.name)}</span></div>`;
    const pe = w.querySelector('[data-pe]'); if (pe) pe.onclick = () => { w.remove(); openNoteEdit(n.editId); };
    const fo = w.querySelector('.follow'); if (fo) fo.onclick = () => { fo.textContent = fo.textContent === '关注' ? '已关注' : fo.textContent; toast(fo.textContent === '分享' ? '链接已复制' : '关注成功'); };
  }

  /* ---------- 市集 ---------- */
  const CATS = ['推荐', '立牌', '吧唧', '挂件', '色纸', '周边'];
  function renderMarket() {
    $('#mk-cats').innerHTML = CATS.map(c => `<span class="${c === catCat ? 'on' : ''}" data-cat="${c}">${c}</span>`).join('');
    $('#mk-hint').textContent = `${S.profile.ocName} 周边 立牌 吧唧`;
    const el = $('#mk-list');
    if (!ocImg) { el.innerHTML = `<div class="mk-empty">上传你的OC立绘后<br>这里会自动生成她的立牌、吧唧、毛绒玩偶等周边<br><button data-upoc>上传OC立绘</button></div>`; return; }
    if (!catCache) {
      el.innerHTML = '<div class="mk-empty">正在为你的OC生成周边…</div>';
      setTimeout(() => { catCache = Goods.catalog(ocImg, S.rig, S.profile.ocName).map(g => ({ ...g, shop: randName(), sav: AV(rint(0, 15)) })); renderMarket(); }, 30);
      return;
    }
    const list = catCat === '推荐' ? catCache : catCache.filter(g => g.cat === catCat);
    waterfall(el, list.map(g => {
      const [a, b] = String(g.price).split('.');
      return { h: 1.75, html: `<div class="card goods" data-goods="${g.id}"><div class="cv"><img src="${g.img}"></div><div class="quote"><img src="${g.sav}">${esc(g.quote)}</div><div class="tt">${esc(g.title)}</div><div class="gtag">${esc(g.tags)}</div><div class="price"><b><small>¥</small>${a}${b ? `<i>.${b}</i>` : ''}</b><span>已售${g.sold}</span></div></div>` };
    }));
  }
  function openGoods(id) {
    const g = catCache.find(x => x.id === id); if (!g) return;
    const w = full('', `<div class="scroll" style="padding-bottom:70px"><img class="gd-img" src="${g.img}"><div class="gd-price"><small>¥</small>${g.price}<span>已售 ${g.sold}</span></div><div class="gd-name">${esc(g.title)}</div>
      <div class="gd-tags"><span>官方正品</span><span>${esc(g.tags)}</span><span>7天无理由</span></div>
      <div style="padding:10px 16px 4px;font-size:13px;color:#999">规格</div><div class="gd-spec"><span class="on">单个</span><span>两件套 -10%</span><span>礼盒装</span></div>
      <div style="display:flex;align-items:center;gap:10px;padding:16px;border-top:8px solid #f6f6f6;margin-top:14px"><img src="${g.sav}" style="width:40px;height:40px;border-radius:50%"><div style="flex:1"><b style="font-size:14px">${esc(g.shop)}的周边店</b><div style="font-size:12px;color:#999">OC周边 · 回头客 ${rint(1, 9)}千+</div></div><button class="follow">进店</button></div>
      <div style="padding:0 16px;font-size:13px;color:#666;line-height:1.7">${esc(g.quote)}<br>图案来自 ${esc(S.profile.ocName)} 原创立绘，支持来图定制。</div></div>
      <div class="gd-bar"><button class="a" data-act="toast" data-msg="已加入购物车🛒">加入购物车</button><button class="b" data-act="toast" data-msg="下单成功！(演示)">立即购买</button></div>`);
    w.querySelectorAll('.gd-spec span').forEach(s => s.onclick = () => { w.querySelectorAll('.gd-spec span').forEach(x => x.classList.remove('on')); s.classList.add('on'); });
  }

  /* ---------- 消息 ---------- */
  const LASTS = ['你家崽崽好可爱！！', '在吗在吗～', '互关一下嘛～', '今天的主页好好看✨', '想和你的OC互动！', '早安☀️', '哈哈哈笑死我了', '[图片]'];
  function CHAR_CONVS() {
    return [
      { id: 'c-ll', name: CH.ll.name, av: CH.ll.av, last: '要不要一起去水族馆玩？🐰', time: '刚刚', unread: 2 },
      { id: 'c-hq', name: CH.hq.name, av: CH.hq.av, last: '今天的红叶很好看，给你留了一片。', time: '12:30', unread: 1 },
      { id: 'c-bd', name: CH.bd.name, av: CH.bd.av, last: '我借到你想看的那本书啦📚', time: '星期二', unread: 3 }
    ];
  }
  function ensureConvs() {
    if (S.convs) return;
    S.convs = [{ id: 'oc', unread: 1 },
      { id: 'u0', name: '柚子' + pick(NB) + pick(NC), av: AV(rint(0, 15)), last: '你家崽崽好可爱！！', time: '5分钟前', unread: rint(1, 9) },
      { id: 'u1', name: '芋泥' + pick(NB) + pick(NC), av: AV(rint(0, 15)), last: '在吗在吗～', time: '昨天', unread: rint(1, 9) }].concat(CHAR_CONVS());
    if (!S.chat.msgs.oc || !S.chat.msgs.oc.length) S.chat.msgs.oc = [{ who: 'oc', type: 'text', text: '主人～你终于来看我啦！' }, { who: 'oc', type: 'text', text: '今天也要一起玩吗？✨' }];
    S.convs.slice(1).forEach(c => S.chat.msgs[c.id] = [{ who: 'them', type: 'text', text: c.last }]);
    save();
  }
  function lastText(id) { const m = (S.chat.msgs[id] || []).slice(-1)[0]; return !m ? '' : m.type === 'text' ? m.text : m.type === 'sticker' ? '[表情]' : '[图片]'; }
  function updateBadge() { ensureConvs(); const n = S.convs.reduce((a, c) => a + (c.unread || 0), 0) + 33; $('#msg-badge').textContent = n > 99 ? '99+' : n || ''; }
  function renderMsg() {
    ensureConvs();
    $('#msg-list').innerHTML = S.convs.map(c => {
      const oc = c.id === 'oc';
      return `<div class="conv ${oc ? 'top' : ''}" data-conv="${c.id}"><img class="av" src="${oc ? ocAvatar() : c.av}"><div class="bd"><div class="r1"><span>${esc(oc ? S.profile.ocName : c.name)}${oc ? '<span class="octag">我的OC</span>' : ''}</span><small>${oc ? '置顶' : c.time}</small></div><div class="r2"><span>${esc(lastText(c.id))}</span>${c.unread ? `<i>${c.unread}</i>` : ''}</div></div></div>`;
    }).join('');
    updateBadge();
  }
  const OC_LINES = ['嗯嗯！我在听～', '哼，才不是想你了呢…', '今天主页又涨粉了诶！', '你今天有没有好好吃饭😤', '我想吃草莓蛋糕🍰', '好耶！', '诶嘿嘿，被夸了', '要不要一起去看流星雨？去主页点一下就有哦🌠', '（偷偷眨眼）', '你是不是又熬夜了！快去睡觉！', '我会一直在主页陪着你的', '收到！', '呜呜呜我要抱抱', '市集里我的吧唧卖得好好！'];
  function openChat(id) {
    ensureConvs();
    const conv = S.convs.find(c => c.id === id); conv.unread = 0; save(); renderMsg();
    const isOC = id === 'oc'; let who = 'me';
    const name = isOC ? S.profile.ocName : conv.name, themAv = isOC ? ocAvatar() : conv.av;
    const w = full(esc(name), `<div class="chat-bg"><div class="deco"></div></div><div class="chat-list"></div>
      ${isOC ? '<div class="chat-hint">点「我/OC」切换说话的人 · 右上角可换聊天背景</div>' : ''}
      <div class="chat-in">${isOC ? '<button class="who">我</button>' : ''}<input type="text" placeholder="发消息…" enterkeyhint="send"><button class="ib" data-stk title="表情">😊</button><button class="ib" data-pic title="图片"><svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M20 16l-5-5-7 8"/></svg></button><button class="send">发送</button></div>`,
      `<button class="ico-btn" data-set><svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/></svg></button>`);
    w.classList.add('chat');
    const list = $('.chat-list', w), input = $('input', w);
    function paintBg() {
      const bg = $('.chat-bg', w), url = S.chat.bgHas && Store.cachedUrl('chatBg');
      bg.innerHTML = url ? `<img src="${url}" style="filter:blur(${S.chat.blur}px)"><div class="dim" style="opacity:${S.chat.dim}"></div>` : '<div class="deco"></div>';
    }
    function msgHTML(m) {
      const me = m.who === 'me', av = me ? myAvatar() : themAv;
      let inner;
      if (m.type === 'text') inner = `<div class="bub">${esc(m.text)}</div>`;
      else { const src = m.type === 'sticker' ? (m.k === 'full' ? (fullUrl || DEFAULT_AV) : (m.who === 'me' ? myAvatar() : ocAvatar())) : (Store.cachedUrl(m.key) || ''); inner = `<div class="bub pic"><img src="${src}"></div>`; }
      return `<div class="bub-row ${me ? 'me' : ''}"><img class="av" src="${av}">${inner}</div>`;
    }
    function paint() { list.innerHTML = '<div class="bub-time">' + new Date().toTimeString().slice(0, 5) + '</div>' + (S.chat.msgs[id] || []).map(msgHTML).join(''); list.scrollTop = list.scrollHeight; }
    function push(m) { (S.chat.msgs[id] = S.chat.msgs[id] || []).push(m); if (S.chat.msgs[id].length > 200) S.chat.msgs[id].shift(); save(); paint(); }
    function reply() {
      if (!isOC || !S.chat.auto || who !== 'me') return;
      clearTimeout(reply.t);
      reply.t = setTimeout(() => { if (!w.isConnected) return; if (Math.random() < 0.18) push({ who: 'oc', type: 'sticker', k: Math.random() < 0.5 ? 'face' : 'full' }); else push({ who: 'oc', type: 'text', text: pick(OC_LINES) }); }, 700 + Math.random() * 900);
    }
    function send() { const t = input.value.trim(); if (!t) return; input.value = ''; push({ who: isOC && who === 'oc' ? 'oc' : 'me', type: 'text', text: t }); reply(); }
    $('.send', w).onclick = send;
    input.addEventListener('keydown', e => { if (e.key === 'Enter') send(); });
    const wb = $('.who', w); if (wb) wb.onclick = () => { who = who === 'me' ? 'oc' : 'me'; wb.textContent = who === 'me' ? '我' : 'OC'; wb.classList.toggle('oc', who === 'oc'); };
    $('[data-stk]', w).onclick = () => actions([['发OC头像表情', () => { push({ who: isOC && who === 'oc' ? 'oc' : 'me', type: 'sticker', k: 'face' }); reply(); }], ['发OC全身表情', () => { push({ who: isOC && who === 'oc' ? 'oc' : 'me', type: 'sticker', k: 'full' }); reply(); }]], '表情');
    $('[data-pic]', w).onclick = async () => { const f = await pickFile(); if (!f) return; const c = await Store.fileToCanvas(f, 600); const key = 'chatimg' + Date.now(); await Store.putBlob(key, await Store.canvasBlob(c, 'image/jpeg', 0.85)); push({ who: isOC && who === 'oc' ? 'oc' : 'me', type: 'img', key }); reply(); };
    $('[data-set]', w).onclick = () => {
      const s = sheet('聊天设置', `
        <div class="field"><label>聊天背景</label><div class="imgrow"><button class="btn red" data-bgup>上传背景图</button><button class="btn" data-bgdel>恢复默认粉色</button></div></div>
        <div class="field"><label>背景模糊度</label><div class="slider-row"><input type="range" data-blur min="0" max="24" step="0.5" value="${S.chat.blur}"><em>${S.chat.blur}px</em></div></div>
        <div class="field"><label>背景淡化</label><div class="slider-row"><input type="range" data-dim min="0" max="0.7" step="0.01" value="${S.chat.dim}"><em>${Math.round(S.chat.dim * 100)}%</em></div></div>
        ${isOC ? `<div class="field"><label>OC自动回复</label><button class="btn ${S.chat.auto ? 'red' : ''}" data-auto>${S.chat.auto ? '已开启' : '已关闭'}</button></div>` : ''}
        <div class="field"><button class="btn" data-clear>清空聊天记录</button></div>`, { ok: '完成', onOk: () => { save(); } });
      const el = s.el;
      el.querySelector('[data-blur]').oninput = e => { S.chat.blur = +e.target.value; e.target.nextElementSibling.textContent = S.chat.blur + 'px'; paintBg(); };
      el.querySelector('[data-dim]').oninput = e => { S.chat.dim = +e.target.value; e.target.nextElementSibling.textContent = Math.round(S.chat.dim * 100) + '%'; paintBg(); };
      el.querySelector('[data-bgup]').onclick = async () => { const f = await pickFile(); if (!f) return; const c = await Store.fileToCanvas(f, 1200); await Store.putBlob('chatBg', await Store.canvasBlob(c, 'image/jpeg', 0.88)); S.chat.bgHas = true; save(); paintBg(); toast('背景已更换'); };
      el.querySelector('[data-bgdel]').onclick = () => { S.chat.bgHas = false; save(); paintBg(); };
      const au = el.querySelector('[data-auto]'); if (au) au.onclick = () => { S.chat.auto = !S.chat.auto; au.textContent = S.chat.auto ? '已开启' : '已关闭'; au.classList.toggle('red', S.chat.auto); save(); };
      el.querySelector('[data-clear]').onclick = () => { S.chat.msgs[id] = []; save(); paint(); toast('已清空'); };
    };
    w.querySelector('[data-back]').addEventListener('click', () => renderMsg());
    paintBg(); paint();
  }

  /* ---------- 发布 ---------- */
  function openPost() { openNoteEdit(null, true); }

  /* ---------- 特效 ---------- */
  FX.onChange = k => $$('#me-fx [data-fx]').forEach(b => b.classList.toggle('on', b.dataset.fx === k));
  $('#me-fx').addEventListener('click', e => {
    const k = e.target.closest('[data-fx]')?.dataset.fx; if (!k) return;
    if (k !== 'star' || FX.kind === 'star') return FX.toggle(k);
    const box = addLayer(`<div class="mask"></div><div class="fx-name-box"><h4>✨ 用星星拼出名字</h4><input type="text" maxlength="10" value="${esc(S.fxName || S.profile.ocName)}" placeholder="输入OC名字"><div class="btns"><button data-c>取消</button><button class="red" data-o>点亮！</button></div></div>`);
    const inp = box.querySelector('input'); setTimeout(() => { inp.focus(); inp.select(); }, 100);
    const go = () => { const v = inp.value.trim(); if (!v) return toast('先写个名字吧'); S.fxName = v; save(); box.remove(); FX.start('star', { name: v }); };
    box.querySelector('[data-o]').onclick = go; inp.addEventListener('keydown', e => e.key === 'Enter' && go());
    box.querySelector('[data-c]').onclick = box.querySelector('.mask').onclick = () => box.remove();
  });

  /* ---------- 导航 ---------- */
  let curTab = 'home';
  function switchTab(t) {
    curTab = t;
    $$('#tabbar [data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
    $$('.page').forEach(p => p.classList.toggle('on', p.id === 'page-' + t));
    if (t === 'home') renderHome(); if (t === 'market') renderMarket(); if (t === 'msg') renderMsg(); if (t === 'me') renderMe();
    animRun(t === 'me');
    updateBadge();
  }
  function renderAll() { if (curTab === 'home') renderHome(); if (curTab === 'market') renderMarket(); if (curTab === 'msg') renderMsg(); renderMe(); updateBadge(); }
  $('#tabbar').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) switchTab(b.dataset.tab); });
  $('#tab-plus').onclick = openPost;
  $('#btn-oc').onclick = ocMenu;
  $('#btn-edit').onclick = () => openEdit();
  $('#me-name').onclick = () => openEdit('name');
  $('#me-bio').onclick = () => openEdit('bio');
  $('#me-avatar').onclick = () => openEdit();
  $('#me-stats').addEventListener('click', e => { const d = e.target.closest('[data-edit]'); if (d) openEdit(d.dataset.edit); });
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-act="toast"]'); if (t) { toast(t.dataset.msg); return; }
    const pe = e.target.closest('[data-noteedit]'); if (pe) { e.stopPropagation(); openNoteEdit(pe.dataset.noteedit); return; }
    const lk = e.target.closest('[data-like]'); if (lk) { e.stopPropagation(); lk.classList.toggle('on'); const em = lk.querySelector('em'); const v = em.textContent; if (/^\d+$/.test(v)) em.textContent = +v + (lk.classList.contains('on') ? 1 : -1); return; }
    const n = e.target.closest('[data-note]'); if (n) { openNote(n.dataset.note); return; }
    const g = e.target.closest('[data-goods]'); if (g) { openGoods(g.dataset.goods); return; }
    const c = e.target.closest('[data-cat]'); if (c) { catCat = c.dataset.cat; renderMarket(); return; }
    const cv = e.target.closest('[data-conv]'); if (cv) { openChat(cv.dataset.conv); return; }
    if (e.target.closest('[data-upoc]')) uploadOC();
  });
  window.addEventListener('resize', () => { layoutOC(); });

  /* ---------- 启动 ---------- */
  async function boot() {
    await Promise.all(['avatar', 'avatarSrc', 'banner', 'chatBg', 'ocOrig'].map(k => Store.url(k)));
    await Promise.all(S.notes.filter(n => n.key).map(n => Store.url(n.key)));
    for (const id in S.chat.msgs) for (const m of S.chat.msgs[id]) if (m.type === 'img') await Store.url(m.key);
    const ou = await Store.url('oc');
    if (ou && S.rig) {
      try {
        const im = await Store.loadImg(ou);
        const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0);
        const ourl = Store.cachedUrl('ocOrig');
        if (ourl) { const oi = await Store.loadImg(ourl); ocOrig = document.createElement('canvas'); ocOrig.width = oi.naturalWidth; ocOrig.height = oi.naturalHeight; ocOrig.getContext('2d').drawImage(oi, 0, 0); }
        let mask; const mu = await Store.url('mask');
        if (mu) { const mi = await Store.loadImg(mu); mask = document.createElement('canvas'); mask.width = mi.naturalWidth; mask.height = mi.naturalHeight; mask.getContext('2d').drawImage(mi, 0, 0); }
        else mask = Studio.grayToAlpha(OCTools.autoMask(c, S.rig));
        if (!S.rig.anim) S.rig.anim = OCTools.defaultAnim();
        await setOC(c, S.rig, mask);
      } catch (e) { console.warn('load oc failed', e); }
    }
    switchTab(new URLSearchParams(location.search).get('tab') || 'me');
  }
  window.App = { toast, state: S, anim, uploadOC, openStudio, switchTab, setOCFromCanvas: async (c) => { ocOrig = c; const t = hasAlpha(c) ? OCTools.trim(c) : c; const f = await freshRig(t); await setOC(t, f.rig, f.mask); await persistOC(t, f.mask); renderAll(); animRun(curTab === 'me'); } };
  boot();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
