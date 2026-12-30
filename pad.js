/* 🖍 小畫家（全系列共用）：考場電腦測試有計算機和小畫家，一般練習、官方題庫、模擬考的每一題也要有。
 * - 不改各站程式：看到 #app 裡有選擇題（.opts）就掛在選項下面、計算機上面（計算機很長，放它下面手機看不到）。
 * - 同一題重畫畫面（按答案、上一題回來）時，畫過的內容和開合狀態都留著；換題就是新的一張。只存在記憶體，不上傳、不計分。
 * - 不掛的地方：首頁先答一題、行車模式、職安乙級術科模擬考和技師申論（本來就有自己的畫圖工具）。
 * - 筆畫用「畫布寬度的比例」記錄，放大、縮小、換深色模式都重畫，不會糊掉。
 */
(function () {
  const T = {
    zh: { t: '小畫家', d: '打草稿、畫示意圖，不計分', pen: '✏️ 筆', line: '／ 直線', rect: '▭ 方框', oval: '◯ 圓', er: '🧽 橡皮擦', undo: '↶ 復原', clr: '🗑 清除', big: '⛶ 放大', small: '✕ 縮小', c: ['黑色', '紅色', '藍色'], cv: '小畫家畫布，用手指、觸控筆或滑鼠畫' },
    en: { t: 'Sketch pad', d: 'For rough work, not scored', pen: '✏️ Pen', line: '／ Line', rect: '▭ Box', oval: '◯ Circle', er: '🧽 Eraser', undo: '↶ Undo', clr: '🗑 Clear', big: '⛶ Enlarge', small: '✕ Shrink', c: ['Black', 'Red', 'Blue'], cv: 'Sketch pad canvas' },
    fil: { t: 'Guhitan', d: 'Para sa draft, walang puntos', pen: '✏️ Panulat', line: '／ Linya', rect: '▭ Kahon', oval: '◯ Bilog', er: '🧽 Pambura', undo: '↶ Ibalik', clr: '🗑 Burahin', big: '⛶ Palakihin', small: '✕ Paliitin', c: ['Itim', 'Pula', 'Asul'], cv: 'Guhitan' },
    id: { t: 'Papan gambar', d: 'Untuk coretan, tidak dinilai', pen: '✏️ Pena', line: '／ Garis', rect: '▭ Kotak', oval: '◯ Lingkaran', er: '🧽 Penghapus', undo: '↶ Urungkan', clr: '🗑 Hapus', big: '⛶ Perbesar', small: '✕ Perkecil', c: ['Hitam', 'Merah', 'Biru'], cv: 'Papan gambar' },
    vi: { t: 'Bảng vẽ', d: 'Để nháp, không tính điểm', pen: '✏️ Bút', line: '／ Đường', rect: '▭ Khung', oval: '◯ Tròn', er: '🧽 Tẩy', undo: '↶ Hoàn tác', clr: '🗑 Xóa', big: '⛶ Phóng to', small: '✕ Thu nhỏ', c: ['Đen', 'Đỏ', 'Xanh'], cv: 'Bảng vẽ' },
    th: { t: 'กระดานวาด', d: 'ไว้ร่าง ไม่คิดคะแนน', pen: '✏️ ปากกา', line: '／ เส้น', rect: '▭ กรอบ', oval: '◯ วงกลม', er: '🧽 ยางลบ', undo: '↶ ย้อนกลับ', clr: '🗑 ล้าง', big: '⛶ ขยาย', small: '✕ ย่อ', c: ['ดำ', 'แดง', 'น้ำเงิน'], cv: 'กระดานวาด' }
  };
  const tr = (k) => { let l = 'zh'; try { if (T[LANG]) l = LANG; } catch (e) { } return T[l][k]; };
  const SITEK = location.pathname.replace(/index\.html$/, '').split('/').filter(Boolean).slice(-1)[0] || 'site';
  const gc = (k, n) => { try { window.goatcounter && goatcounter.count && goatcounter.count({ path: SITEK + '-pad-' + k, title: '小畫家・' + n, event: true }); } catch (e) { } };
  const INK = [['#14213d', '#eef2fa'], ['#d93025', '#ff8a7a'], ['#1a63d6', '#8ab4ff']]; // [淺色, 深色]
  const BASE = 0.56; // 畫布高＝寬的幾倍；放大時畫得比較高，縮回來最高到 1 倍，再高就等比縮小，不切掉
  const DRAW = new Map(); // 題幹 → 筆畫
  const st = { tool: 'pen', col: 0, open: false, big: false, key: '', slot: null, box: null, cv: null, cur: null, n: 0, k: 1 };
  const app = () => document.getElementById('app');
  const list = () => { let l = DRAW.get(st.key); if (!l) { l = []; DRAW.set(st.key, l); if (DRAW.size > 40) DRAW.delete(DRAW.keys().next().value); } return l; };

  const CSS = `
.pkpad{margin-top:10px;border:2px solid var(--line,#cdd3df);border-radius:12px;background:var(--sub,#f6f7fa);color:var(--ink,#14213d)}
.pkpad>summary{cursor:pointer;font-weight:700;padding:10px 14px;min-height:44px;box-sizing:border-box;list-style:none}.pkpad>summary::-webkit-details-marker{display:none}
.pkpad>summary small{color:var(--mute,#6b7690);font-weight:500}
.pkb{padding:0 10px 10px}.pkb .pkq{display:none}
.pkt{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}
.pkt button{font:inherit;font-size:14px;font-weight:700;min-height:44px;min-width:44px;padding:4px 10px;border-radius:10px;border:2px solid var(--line,#cdd3df);background:var(--card,#fff);color:var(--ink,#14213d);cursor:pointer}
.pkt button[aria-pressed=true]{background:var(--solid,#14213d);border-color:var(--solid,#14213d);color:#fff}.pkt button:disabled{opacity:.45;cursor:default}
.pkt .pkc{padding:0;display:grid;place-items:center}.pkt .pkc i{width:22px;height:22px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.35)}
.pkt .pkc[aria-pressed=true]{background:var(--card,#fff);border-color:var(--blue,#2459c7);box-shadow:0 0 0 2px var(--blue,#2459c7)}
.pkb canvas{display:block;width:100%;border:1px solid var(--line,#cdd3df);border-radius:10px;background:var(--card,#fff);touch-action:none;cursor:crosshair}
.pkb.pkbig{position:fixed;inset:0;z-index:10050;box-sizing:border-box;padding:10px;background:var(--bg,#f5f3ec);color:var(--ink,#14213d);display:flex;flex-direction:column}
.pkb.pkbig .pkq{display:block;flex:none;max-height:26vh;overflow:auto;font-size:16px;line-height:1.55;margin-bottom:8px;padding:8px 10px;border-radius:10px;background:var(--card,#fff);border:1px solid var(--line,#cdd3df)}
.pkb.pkbig .pkt{flex:none}.pkb.pkbig canvas{flex:1 1 auto;min-height:0;height:0}
@media print{.pkpad{display:none}}`;
  function css() { if (document.getElementById('pkpadCss')) return; const s = document.createElement('style'); s.id = 'pkpadCss'; s.textContent = CSS; document.head.appendChild(s); }

  const dark = () => { const m = (getComputedStyle(st.cv).backgroundColor.match(/[\d.]+/g) || [255, 255, 255]).map(Number); return m[0] * 0.3 + m[1] * 0.59 + m[2] * 0.11 < 128; };
  function stroke(g, s, W, dk) {
    const p = s.p; g.lineCap = g.lineJoin = 'round'; g.globalCompositeOperation = s.t === 'er' ? 'destination-out' : 'source-over';
    g.strokeStyle = g.fillStyle = INK[s.c][dk ? 1 : 0]; g.lineWidth = s.t === 'er' ? Math.max(16, W * 0.04) : Math.max(2.2, W * 0.005);
    g.beginPath(); const [x0, y0] = [p[0] * W, p[1] * W], n = p.length, x1 = p[n - 2] * W, y1 = p[n - 1] * W;
    if (s.t === 'line') { g.moveTo(x0, y0); g.lineTo(x1, y1); }
    else if (s.t === 'rect') g.rect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0));
    else if (s.t === 'oval') g.ellipse((x0 + x1) / 2, (y0 + y1) / 2, Math.abs(x1 - x0) / 2, Math.abs(y1 - y0) / 2, 0, 0, 7);
    else if (n === 2) { g.arc(x0, y0, g.lineWidth / 2, 0, 7); g.fill(); return; }
    else { g.moveTo(x0, y0); for (let i = 2; i < n - 2; i += 2) g.quadraticCurveTo(p[i] * W, p[i + 1] * W, (p[i] + p[i + 2]) / 2 * W, (p[i + 1] + p[i + 3]) / 2 * W); g.lineTo(x1, y1); }
    g.stroke();
  }
  function paint() {
    const c = st.cv; if (!c || !c.isConnected || !c.clientWidth) return; const W = c.clientWidth;
    let mx = 1, my = 0; for (const s of list()) if (s.t !== 'er') for (let i = 0; i < s.p.length; i += 2) { mx = Math.max(mx, s.p[i]); my = Math.max(my, s.p[i + 1]); }
    c.style.height = st.big ? '' : Math.round(W * Math.min(1, Math.max(BASE, my))) + 'px';
    const H = c.clientHeight; if (!st.cur) st.k = Math.min(1, 1 / mx, my ? H / W / my : 1); const K = W * st.k, r = Math.min(3, window.devicePixelRatio || 1), w = Math.round(W * r), hh = Math.round(H * r);
    if (c.width !== w || c.height !== hh) { c.width = w; c.height = hh; }
    const g = c.getContext('2d'), dk = dark(); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, W, H);
    for (const s of list()) stroke(g, s, K, dk); if (st.cur) stroke(g, st.cur, K, dk);
  }
  function ui() {
    const b = st.box; if (!b) return; const n = list().length;
    b.querySelectorAll('[data-t]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.t === st.tool)); b.querySelectorAll('[data-c]').forEach((x) => { x.setAttribute('aria-pressed', +x.dataset.c === st.col && st.tool !== 'er'); x.firstChild.style.background = INK[x.dataset.c][st.cv.clientWidth && dark() ? 1 : 0]; });
    b.querySelectorAll('[data-a=undo],[data-a=clr]').forEach((x) => { x.disabled = !n; }); const g = b.querySelector('[data-a=big]'); g.textContent = tr(st.big ? 'small' : 'big');
  }
  function wire(c) {
    const at = (e) => { const r = c.getBoundingClientRect(), W = c.clientWidth, k = (v, m) => Math.round(Math.max(0, Math.min(m, v)) / W / st.k * 1e4) / 1e4; return [k(e.clientX - r.left - c.clientLeft, W), k(e.clientY - r.top - c.clientTop, c.clientHeight)]; };
    c.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false }); // 不擋的話，快速畫完會被當成滑動，0.3 秒內點工具鈕沒反應
    c.onpointerdown = (e) => { if (e.button || st.cur) return; e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch (er) { } st.cur = { t: st.tool, c: st.col, p: at(e), id: e.pointerId }; paint(); };
    c.onpointermove = (e) => { const s = st.cur; if (!s || s.id !== e.pointerId) return; const q = at(e); if (s.t === 'pen' || s.t === 'er') { const n = s.p.length; if (Math.abs(s.p[n - 2] - q[0]) + Math.abs(s.p[n - 1] - q[1]) < 0.002) return; s.p.push(q[0], q[1]); } else s.p = [s.p[0], s.p[1], q[0], q[1]]; paint(); };
    c.onpointerup = c.onpointercancel = (e) => { const s = st.cur; if (!s || s.id !== e.pointerId) return; st.cur = null; if (!(s.p.length === 2 && s.t !== 'pen' && s.t !== 'er')) { delete s.id; list().push(s); if (!st.n++) gc('draw', '開始畫'); } paint(); ui(); };
  }
  function big(on) {
    if (st.big === on || !st.box) return; st.big = on; st.box.classList.toggle('pkbig', on);
    if (on) { document.body.appendChild(st.box); st.oy = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden'; gc('big', '放大'); } else { document.documentElement.style.overflow = st.oy || ''; if (st.slot && st.slot.isConnected) st.slot.appendChild(st.box); else st.box.remove(); }
    ui(); paint();
  }
  function click(e) {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.t) st.tool = d.t; else if (d.c) { st.col = +d.c; if (st.tool === 'er') st.tool = 'pen'; } else if (d.a === 'undo') list().pop(); else if (d.a === 'clr') DRAW.set(st.key, []); else if (d.a === 'big') return big(!st.big);
    paint(); ui();
  }
  function build(stem) {
    const d = document.createElement('details'); d.className = 'pkpad'; d.open = st.open; d.innerHTML = `<summary>🖍 ${tr('t')} <small>（${tr('d')}）</small></summary>`;
    const b = document.createElement('div'); b.className = 'pkb';
    b.innerHTML = `<div class="pkq"></div><div class="pkt" role="toolbar" aria-label="${tr('t')}">${['pen', 'line', 'rect', 'oval', 'er'].map((k) => `<button type="button" data-t="${k}">${tr(k)}</button>`).join('')}${tr('c').map((n, i) => `<button type="button" class="pkc" data-c="${i}" aria-label="${n}" title="${n}"><i></i></button>`).join('')}<button type="button" data-a="undo">${tr('undo')}</button><button type="button" data-a="clr">${tr('clr')}</button><button type="button" data-a="big"></button></div><canvas role="img" aria-label="${tr('cv')}"></canvas>`;
    b.querySelector('.pkq').textContent = stem; b.onclick = click; d.appendChild(b); st.slot = d; st.box = b; st.cv = b.querySelector('canvas'); wire(st.cv);
    d.ontoggle = () => { if (st.slot !== d) return; if (d.open && !st.open) gc('open', '打開'); st.open = d.open; if (d.open) { paint(); ui(); } };
    return d;
  }
  /* 這個畫面要不要掛、掛在哪 */
  function spot(a) {
    if (a.querySelector('.dvhit,.tstools,.dwrap,[onclick^="startUnit("]')) return null;
    const o = a.querySelectorAll('.opts'); if (!o.length) return a.querySelector('.stem,.ezq') ? a.querySelector('.cxbox') : null; // 申論的計算題：掛在計算機上面
    const l = o[o.length - 1]; if (o.length > 1 && !a.querySelector('.cxbox')) return null; // 一頁好多題的列表（檢討、考卷）不掛
    const cx = [...a.querySelectorAll('.cxbox')].pop(); if (cx) return cx;
    let e = l; while (e.nextElementSibling && /^(msub|msubrow)$/.test(e.nextElementSibling.id)) e = e.nextElementSibling; return e;
  }
  function sync() {
    const a = app(); if (!a) return; if (st.big) { if (st.slot.isConnected) return; big(false); } // 放大時時間到、換畫面：自動收起來
    if (a.querySelector('.pkpad')) return; const e = spot(a); if (!e) return;
    const q = a.querySelector('.stem,.ezq') || e.parentNode, k = q.textContent.trim().slice(0, 400); css(); if (k !== st.key) { st.key = k; st.cur = null; }
    e.insertAdjacentElement(e.classList.contains('cxbox') ? 'beforebegin' : 'afterend', build(k)); if (st.open) { paint(); ui(); }
  }
  function start() {
    const a = app(); if (!a) return; new MutationObserver(sync).observe(a, { childList: true, subtree: true }); sync();
    let t = 0; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { if (st.open || st.big) paint(); }, 120); });
    new MutationObserver(() => { if (st.open && st.cv) setTimeout(() => { paint(); ui(); }, 0); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && st.big) big(false); });
  }
  window.PinganPad = { st, DRAW, big };
  start();
})();
