/* 平安收工｜職安衛職涯地圖（各小家教頁最下面共用）
   從乙員一路往上考，也往監測、環保、淨零、就服、營造、品管擴張。
   已上線的是連結，還沒做的標「即將推出」。點擊送 GoatCounter 事件 cmap-<key>。 */
(function () {
  if (document.getElementById('pgCmap')) return;
  var me = document.currentScript;
  var base = me ? new URL('.', me.src).href : '/pingan/';
  var here = (location.pathname.match(/\/(oshb|pe|ja|wem|esb|env|netzero|career|method|psm)\//) || [])[1] || '';

  // [key, 名稱, 說明]；key 空字串＝即將推出
  var MAIN = [
    ['oshb', '職安乙級', '職業安全衛生業務主管、管理員'],
    ['ja', '甲安／甲衛', '職業安全管理師、職業衛生管理師'],
    ['pe', '工安／職衛技師', '專技高考，最高一階']
  ];
  var NODES = [
    { c: 'learn', t: '🧭 先了解這行', s: '免費', it: [['career', '工安入門建議', '新人先看'], ['method', '營造工法圖解', '工法與危害'], ['psm', '化工製程安全', '製程危害']] },
    { c: 'main', t: '🪜 主線：證照晉升', s: '一路往上考', main: 1 },
    { c: 'wem', t: '🧪 作業環境監測', it: [['wem', '作業環境監測乙級', '化學性、物理性']] },
    { c: 'esb', t: '🤝 人資・就業服務', it: [['esb', '就業服務乙級', '就服、人資方向']] },
    { c: 'env', t: '♻️ 環保專責', it: [['env', '空、水、廢、毒', '環保專責人員']] },
    { c: 'build', t: '🏗️ 營造', s: '即將推出', it: [['', '建築工程管理', '甲級、乙級'], ['', '營造工程管理', '甲級、乙級'], ['', '室內裝修工程管理', '乙級']] },
    { c: 'qc', t: '📐 公共工程品管', s: '即將推出', it: [['', '品管人員（土木）', '工程會品管訓練'], ['', '品管人員（機電）', '工程會品管訓練']] },
    { c: 'nz', t: '🌱 淨零碳', it: [['netzero', '淨零碳規劃管理師', '經濟部 iPAS']] }
  ];
  var FREE = { career: 1, method: 1, psm: 1 };

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function item(x) {
    var k = x[0], tag = '';
    if (!k) return '<span class="cm-i cm-soon"><b>' + esc(x[1]) + '</b><small>' + esc(x[2]) + '</small></span>';
    if (k === here) tag = '<em class="cm-here">你在這裡</em>';
    else if (FREE[k]) tag = '<em class="cm-free">免費</em>';
    return '<a class="cm-i' + (k === here ? ' cm-on' : '') + '" href="' + base + k + '/" data-k="' + k + '"><b>' + esc(x[1]) + tag + '</b><small>' + esc(x[2]) + '</small></a>';
  }
  function node(n) {
    // 主線由下往上：乙級 → 甲級 → 技師
    var body = n.main ? MAIN.slice().reverse().map(item).join('<span class="cm-up" aria-hidden="true">▲</span>') : n.it.map(item).join('');
    return '<div class="cm-n cm-' + n.c + '"><p class="cm-h">' + n.t + (n.s ? '<span>' + n.s + '</span>' : '') + '</p><div class="cm-b">' + body + '</div></div>';
  }

  var css = '#pgCmap{box-sizing:border-box;max-width:980px;margin:28px auto 0;padding:18px 16px 16px;border-radius:16px;background:#fffdf8;border:1px solid #f0e2c8;font-family:inherit;color:#1f2933}' +
    '#pgCmap h2{margin:0;font-size:20px;text-align:center}' +
    '#pgCmap .cm-sub{margin:6px 0 14px;text-align:center;font-size:14px;color:#52606d}' +
    '#pgCmap .cm-wrap{position:relative}' +
    '#pgCmap svg{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;overflow:visible}' +
    '#pgCmap .cm-g{position:relative;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:34px 40px;align-items:center;grid-template-areas:"learn main wem" "esb core env" "build qc nz"}' +
    '#pgCmap .cm-core{grid-area:core;justify-self:center;text-align:center;padding:18px 20px;border-radius:999px;background:#e8590c;color:#fff;box-shadow:0 6px 18px rgba(232,89,12,.25);z-index:1}' +
    '#pgCmap .cm-core b{display:block;font-size:19px}#pgCmap .cm-core small{display:block;font-size:12px;opacity:.9;margin-top:2px}' +
    '#pgCmap .cm-n{position:relative;z-index:1;background:#fff;border:1.5px solid #e4e7eb;border-radius:14px;padding:10px 10px 8px}' +
    '#pgCmap .cm-h{margin:0 0 8px;font-weight:800;font-size:15px;display:flex;justify-content:space-between;align-items:center;gap:6px}' +
    '#pgCmap .cm-h span{font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;background:#f1f3f5;color:#52606d;white-space:nowrap}' +
    '#pgCmap .cm-b{display:flex;flex-direction:column;gap:6px}' +
    '#pgCmap .cm-i{display:block;padding:7px 10px;border-radius:10px;border:1px solid #e4e7eb;text-decoration:none;color:inherit;background:#fff;min-height:44px;box-sizing:border-box}' +
    '#pgCmap a.cm-i:hover{border-color:#d9480f;background:#fff4e6}' +
    '#pgCmap .cm-i b{display:flex;align-items:center;gap:6px;font-size:14px}#pgCmap .cm-i small{display:block;font-size:12px;color:#52606d}' +
    '#pgCmap .cm-i em{font-style:normal;font-size:11px;padding:1px 7px;border-radius:999px;font-weight:700}' +
    '#pgCmap .cm-here{background:#e8590c;color:#fff}#pgCmap .cm-free{background:#e6fcf5;color:#087f5b}' +
    '#pgCmap .cm-on{border-color:#e8590c;background:#fff4e6}' +
    '#pgCmap .cm-soon{border-style:dashed;color:#7b8794;background:#fafbfc}' +
    '#pgCmap .cm-up{align-self:center;font-size:11px;color:#e8590c;line-height:1}' +
    '#pgCmap .cm-learn{grid-area:learn}#pgCmap .cm-main{grid-area:main;border-color:#e8590c;border-width:2px}#pgCmap .cm-wem{grid-area:wem}#pgCmap .cm-esb{grid-area:esb}#pgCmap .cm-env{grid-area:env}#pgCmap .cm-build{grid-area:build}#pgCmap .cm-qc{grid-area:qc}#pgCmap .cm-nz{grid-area:nz}' +
    '#pgCmap .cm-build,#pgCmap .cm-qc{background:#fafbfc;border-style:dashed}' +
    '#pgCmap .cm-note{margin:16px 0 0;text-align:center;font-size:13px;color:#52606d}' +
    '@media (max-width:720px){#pgCmap{margin:20px 12px 0;padding:16px 12px}#pgCmap svg{display:none}' +
    '#pgCmap .cm-g{display:block;padding-left:18px;border-left:3px solid #f4c9a8;margin-left:8px}' +
    '#pgCmap .cm-core{display:block;justify-self:stretch;margin:0 0 14px -30px;border-radius:14px;text-align:left;padding:12px 16px}' +
    '#pgCmap .cm-n{margin:0 0 12px}#pgCmap .cm-n::before{content:"";position:absolute;left:-20px;top:20px;width:18px;border-top:3px solid #f4c9a8}' +
    '#pgCmap .cm-main{order:-1}}' +
    'body.exam #pgCmap{display:none!important}@media print{#pgCmap{display:none!important}}';

  function build() {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var s = document.createElement('section');
    s.id = 'pgCmap'; s.setAttribute('aria-label', '職安衛職涯地圖');
    // 手機版照這個順序：主線 → 已上線 → 即將推出（桌機用 grid 位置，不受影響）
    var soon = function (n) { return n.s === '即將推出'; };
    var order = [NODES[1]].concat(NODES.filter(function (n) { return !n.main && !soon(n); }), NODES.filter(soon));
    s.innerHTML = '<h2>🗺️ 職安衛職涯地圖</h2><p class="cm-sub">從職安乙級一路往上考，也能往監測、環保、淨零、營造、品管擴張。點方框就能開始練。</p>' +
      '<div class="cm-wrap"><svg aria-hidden="true"></svg><div class="cm-g"><div class="cm-core"><b>🦺 職安衛職涯</b><small>你的下一張證照</small></div>' +
      order.map(node).join('') + '</div></div>' +
      '<p class="cm-note">每天都能免費練；完整功能單項 100 元／月、全包 200 元／月一次解鎖全部小家教。營造、品管題庫整理中，題目只用官方公告題庫。</p>';
    var foot = document.getElementById('pinganTools');
    if (foot && foot.parentNode) foot.parentNode.insertBefore(s, foot); else document.body.appendChild(s);
    s.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[data-k]'); if (!a) return;
      var gc = window.goatcounter, p = 'cmap-' + a.getAttribute('data-k');
      if (gc && gc.count) { try { gc.count({ path: p, title: '職涯地圖點擊', event: true }); } catch (x) { } }
    });
    draw(s);
    if (window.ResizeObserver) new ResizeObserver(function () { draw(s); }).observe(s.querySelector('.cm-g'));
    else window.addEventListener('resize', function () { draw(s); });
  }
  // 桌機：從中心畫曲線連到每個方框
  function draw(s) {
    var svg = s.querySelector('svg'), wrap = s.querySelector('.cm-wrap'), core = s.querySelector('.cm-core');
    if (!svg || getComputedStyle(svg).display === 'none') return;
    var W = wrap.getBoundingClientRect(), C = core.getBoundingClientRect();
    var cx = C.left + C.width / 2 - W.left, cy = C.top + C.height / 2 - W.top, out = '';
    s.querySelectorAll('.cm-n').forEach(function (n) {
      var R = n.getBoundingClientRect(), x = R.left + R.width / 2 - W.left, y = R.top + R.height / 2 - W.top;
      var tx = x < cx - 5 ? R.right - W.left : x > cx + 5 ? R.left - W.left : x, ty = Math.abs(x - cx) <= 5 ? (y < cy ? R.bottom - W.top : R.top - W.top) : y;
      var main = n.classList.contains('cm-main'), soon = n.classList.contains('cm-build') || n.classList.contains('cm-qc');
      var mx = (cx + tx) / 2;
      out += '<path d="M' + cx + ' ' + cy + ' C' + mx + ' ' + cy + ' ' + mx + ' ' + ty + ' ' + tx + ' ' + ty + '" fill="none" stroke="' + (main ? '#e8590c' : '#f4c9a8') + '" stroke-width="' + (main ? 4 : 3) + '"' + (soon ? ' stroke-dasharray="7 6"' : '') + ' stroke-linecap="round"/>';
    });
    svg.innerHTML = out;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
