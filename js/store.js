/* 本地存储：图片存 IndexedDB，设置存 localStorage */
(function () {
  const DB = 'oc-xhs-home', ST = 'blobs', LS = 'oc-xhs-state-v1';
  let dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(ST);
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return dbp;
  }
  async function tx(mode, fn) {
    const d = await db();
    return new Promise((res, rej) => {
      const t = d.transaction(ST, mode), s = t.objectStore(ST);
      const q = fn(s);
      t.oncomplete = () => res(q && q.result);
      t.onerror = () => rej(t.error);
    });
  }
  const urlCache = {};
  const Store = {
    async putBlob(key, blob) {
      try { await tx('readwrite', s => s.put(blob, key)); } catch (e) { console.warn('save blob failed', e); }
      if (urlCache[key]) URL.revokeObjectURL(urlCache[key]);
      urlCache[key] = blob ? URL.createObjectURL(blob) : null;
      return urlCache[key];
    },
    async getBlob(key) { try { return await tx('readonly', s => s.get(key)); } catch (e) { return null; } },
    async delBlob(key) {
      try { await tx('readwrite', s => s.delete(key)); } catch (e) {}
      if (urlCache[key]) { URL.revokeObjectURL(urlCache[key]); delete urlCache[key]; }
    },
    async url(key) {
      if (urlCache[key]) return urlCache[key];
      const b = await Store.getBlob(key);
      if (!b) return null;
      urlCache[key] = URL.createObjectURL(b);
      return urlCache[key];
    },
    cachedUrl(key) { return urlCache[key] || null; },
    loadState(def) {
      try {
        const s = JSON.parse(localStorage.getItem(LS) || 'null');
        return s ? deepMerge(def, s) : def;
      } catch (e) { return def; }
    },
    saveState(st) { try { localStorage.setItem(LS, JSON.stringify(st)); } catch (e) { console.warn(e); } }
  };
  function deepMerge(a, b) {
    if (Array.isArray(a) || Array.isArray(b)) return b !== undefined ? b : a;
    if (a && typeof a === 'object' && b && typeof b === 'object') {
      const o = { ...a };
      for (const k in b) o[k] = deepMerge(a[k], b[k]);
      return o;
    }
    return b !== undefined ? b : a;
  }
  /* 工具 */
  Store.loadImg = src => new Promise((res, rej) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = rej; i.src = src; });
  Store.canvasBlob = (cv, type = 'image/png', q) => new Promise(r => cv.toBlob(r, type, q));
  /* 读取用户上传并限制尺寸 */
  Store.fileToCanvas = async (file, maxSide = 1600) => {
    const url = URL.createObjectURL(file);
    const img = await Store.loadImg(url);
    URL.revokeObjectURL(url);
    const k = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c;
  };
  window.Store = Store;
})();
