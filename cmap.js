/* 平安收工｜職安衛職涯地圖（各小家教頁最下面共用）
   從乙員一路往上考，也往監測、環保、淨零、就服、營造、品管、公職國營擴張。
   已上線的是連結，還沒做的標「即將推出」。點擊送 GoatCounter 事件 cmap-<key>。 */
(function () {
  if (document.getElementById('pgCmap')) return;
  var me = document.currentScript;
  var base = me ? new URL('.', me.src).href : '/pingan/';
  var here = (location.pathname.match(/\/(oshb|pe|ja|wem|esb|env|netzero|career|method|psm|bcm|ccm|idm|smr|qcc|qcm|fse|fsp|fpm|isoh|isoe|phch|sup|boss|pmg|gov|aiap|eng)\//) || [])[1] || '';
  if (/\/phch\/edu\.html$/.test(location.pathname)) here = 'phch/edu.html';
  if (/\/unlock\.html$/.test(location.pathname)) here = 'unlock.html';
  if (/\/gov\/exam\.html$/.test(location.pathname)) here = 'gov/exam.html';
  if (/\/addhome\.html$/.test(location.pathname)) here = 'addhome.html';

  // [key, 名稱, 說明]；key 空字串＝即將推出
  var MAIN = [
    ['oshb', '職安乙級', '職業安全衛生業務主管、管理員'],
    ['ja', '甲安／甲衛', '職業安全管理師、職業衛生管理師', '甲安甲衛'],
    ['pe', '工安／職衛技師', '專技高考，最高一階', '技師']
  ];
  var NODES = [
    { c: 'learn', t: '🧭 先了解這行', sh: '🧭 入門', s: '新人先看', it: [['career', '工安入門建議', '適合哪種工安', '工安入門'], ['phch/edu.html', '非本科怎麼進職安', '學力鑑定、學分、管理員班、能考哪張', '學歷認證'], ['phch', '基礎物理化學', '學力鑑定自然科、職安計算打底', '物理化學'], ['method', '營造工法圖解', '工法與危害', '工法圖解'], ['psm', '化工製程安全', '製程危害', '製程安全']] },
    { c: 'main', t: '🪜 主線：證照晉升', sh: '🪜 主線', s: '一路往上考', main: 1 },
    { c: 'boss', t: '🦺 業務主管訓練', sh: '🦺 業務主管', s: '上課完要考', it: [['boss', '職安衛業務主管', '一般甲乙丙丁、營造甲乙丙', '業務主管']] },
    { c: 'wem', t: '🧪 作業環境監測', sh: '🧪 環測', it: [['wem', '作業環境監測乙級', '化學性、物理性', '環測乙級']] },
    { c: 'esb', t: '🤝 人資・就業服務', sh: '🤝 就服', it: [['esb', '就業服務乙級', '就服、人資方向', '就服乙級']] },
    { c: 'env', t: '♻️ 環保專責', sh: '♻️ 環保', it: [['env', '空、水、廢、毒', '環保專責人員', '空水廢毒']] },
    { c: 'sup', t: '🪪 作業主管訓練', sh: '🪪 作業主管', s: '上課取得', it: [['sup', '作業主管', '高壓氣體、營造、有害共 19 種', '作業主管']] },
    { c: 'build', t: '🏗️ 營造', sh: '🏗️ 營造', it: [['bcm', '建築工程管理', '甲級、乙級', '建築工程'], ['ccm', '營造工程管理', '甲級、乙級', '營造工程'], ['idm', '室內裝修工程管理', '乙級', '室內裝修'], ['smr', '營造業工地主任', '國土管理署評定考試', '工地主任']] },
    { c: 'qc', t: '📐 公共工程品管', sh: '📐 品管', it: [['qcc', '品管人員（土木）', '工程會品管訓練', '品管・土木'], ['qcm', '品管人員（機電）', '工程會品管訓練', '品管・機電']] },
    { c: 'pmg', t: '🏢 物業・公寓大廈', sh: '🏢 物業', it: [['pmg', '公寓大廈管理服務人', '總幹事、防火避難、設備安全', '總幹事']] },
    { c: 'nz', t: '🌱 淨零碳', sh: '🌱 淨零', it: [['netzero', '淨零碳規劃管理師', '經濟部 iPAS', '淨零規劃']] },
    { c: 'ai', t: '🤖 AI 應用', sh: '🤖 AI', s: '職安也用得到', it: [['aiap', 'AI規劃師', 'iPAS AI 應用規劃師 初級、中級', 'AI規劃師']] },
    { c: 'eng', t: '🌐 外商英文', sh: '🌐 外商', s: '外商履歷加分', it: [['eng', '外商英文', '準備 TOEIC® 聽力閱讀＋職安英文', '外商英文']] },
    { c: 'fire', t: '🧯 消防', sh: '🧯 消防', it: [['fse', '消防設備士', '專技普考', '設備士'], ['fsp', '消防設備師', '專技高考', '設備師'], ['fpm', '防火管理人', '訓練取得', '防火管理人']] },
    { c: 'audit', t: '📋 管理系統稽核', sh: '📋 稽核', it: [['isoh', 'ISO 45001 稽核員', '職安衛管理系統', 'ISO 45001'], ['isoe', 'ISO 14001 稽核員', '環境管理系統', 'ISO 14001']] },
    { c: 'gov', t: '🏛️ 公職・國營職安類', sh: '🏛️ 公職・國營', s: '另一條出路', it: [['gov', '公職・國營職安類', '高普考、地特、經濟部聯招', '公職國營'], ['gov/exam.html', '我能考哪一種', '勾學歷和證照，看資格與時程', '考試資訊']] }
  ];
  // 12/25 起工法圖解、製程圖解要全包（只留部分試看），所以零點後只有工安入門標「免費」
  var FREE = Date.now() < Date.parse('2026-12-25T00:00:00+08:00') ? { career: 1, 'phch/edu.html': 1, 'unlock.html': 1, 'addhome.html': 1, 'gov/exam.html': 1, method: 1, psm: 1 } : { career: 1, 'phch/edu.html': 1, 'unlock.html': 1, 'addhome.html': 1, 'gov/exam.html': 1 };
  // 各路線對應的工具（賈維斯、工法圖解、製程圖解 12/25 起要全包，所以不寫免費）：[網址, 名稱, 手機短名]；網址空字串＝平安收工首頁。新增工具時在 TOOL 加一行、再放進 FOR
  var TOOL = {
    game: ['', '平安收工模擬遊戲', '模擬遊戲'], cases: ['cases/', '職災案例宣導庫', '職災案例'], sbia: ['sbia/', '工地溝通對戰', '溝通練習'],
    size: ['size/', '營造職安尺寸圖解', '尺寸圖解'], hazard: ['hazard/', '全員找找看（拍照找危害）', '拍照找危害'], method: ['method/', '營造工法圖解', '工法圖解'],
    psm: ['psm/', '化工製程安全圖解', '製程安全'], f25: ['f25/', 'F25 白卡預審', '白卡預審'],
    hwri: ['hwri/', '危險作業通報判斷（21-3）', '要不要通報'], report: ['report/', '危險作業申報小幫手', '風險評估表'],
    calc: ['jarvis/#mod-calc', '暴露與通風計算機', '暴露計算'], chem: ['jarvis/#mod-chem', '化學品清冊與 SDS', 'SDS 管理'], defect: ['jarvis/#defect', '缺失改善追蹤', '缺失追蹤'],
    emerg: ['jarvis/#mod-emerg', '緊急應變與演練', '應變演練'], aud: ['jarvis/#mod-aud', '稽核前準備度', '稽核準備'], law: ['jarvis/#mod-law', '法規鑑別矩陣', '法規鑑別'], jarvis: ['jarvis/', '賈維斯環安衛管理系統', '賈維斯']
  };
  var FOR = {
    learn: ['game', 'cases'], main: ['hwri', 'report', 'size', 'cases', 'hazard', 'jarvis'], wem: ['calc'], esb: ['sbia'], env: ['chem', 'psm'],
    build: ['hwri', 'report', 'method', 'size', 'hazard', 'f25'], qc: ['method', 'defect'], fire: ['emerg', 'psm'], audit: ['aud', 'law'], ai: ['hazard', 'jarvis']
  };
  var wide = !window.matchMedia || !matchMedia('(max-width:720px)').matches;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function nm(full, short) { return short ? '<span class="cm-l">' + esc(full) + '</span><span class="cm-s">' + esc(short) + '</span>' : esc(full); }
  function item(x) {
    var k = x[0], tag = '';
    if (!k && x.ext) return '<span class="cm-i cm-ext"><b>' + nm(x[1], x[3]) + '</b><small>' + esc(x[2]) + '</small></span>';
    if (!k) return '<span class="cm-i cm-soon"><b>' + nm(x[1], x[3]) + '</b><small>' + esc(x[2]) + '</small></span>';
    if (k === here) tag = '<em class="cm-here">你在這裡</em>';
    else if (FREE[k]) tag = '<em class="cm-free">免費</em>';
    return '<a class="cm-i' + (k === here ? ' cm-on' : '') + '" href="' + base + k + (/\.html$/.test(k) ? '' : '/') + '" data-k="' + k + '" title="' + esc(x[1]) + '"><b>' + nm(x[1], x[3]) + tag + '</b><small>' + esc(x[2]) + '</small></a>';
  }
  function node(n) {
    // 主線由下往上：乙級 → 甲級 → 技師
    var body = n.main ? MAIN.slice().reverse().map(item).join('<span class="cm-up" aria-hidden="true">▲</span>') : n.it.map(function (x) { if (n.ext) x.ext = 1; return item(x); }).join('');
    return '<div class="cm-n cm-' + n.c + '"><p class="cm-h">' + nm(n.t, n.sh) + (n.s ? '<span class="cm-p">' + n.s + '</span>' : '') + '</p><div class="cm-b">' + body + '</div>' + tools(n.c) + '</div>';
  }
  // 對應工具：桌機直接列出，手機收成一行、點開才列（使用者怕畫面太長）
  function tools(c) {
    if (!FOR[c]) return '';
    return '<details class="cm-t"' + (wide ? ' open' : '') + '><summary>🧰 ' + nm('對應工具', '工具') + '</summary><div>' + FOR[c].map(function (k) {
      var t = TOOL[k]; return '<a href="' + base + t[0] + '" data-k="t-' + k + '"' + (k === here ? ' class="cm-ton"' : '') + ' title="' + esc(t[1]) + '">' + nm(t[1], t[2]) + '</a>';
    }).join('') + '</div></details>';
  }

  var css = '#pgCmap{box-sizing:border-box;max-width:980px;margin:28px auto 0;padding:18px 16px 16px;border-radius:16px;background:var(--sub);border:1px solid #f0e2c8;font-family:inherit;color:var(--ink)}' +
    '#pgCmap h2{margin:0;font-size:23px;text-align:center}' +
    '#pgCmap .cm-sub{margin:6px 0 14px;text-align:center;font-size:16px;color:var(--mute)}' +
    '#pgCmap .cm-wrap{position:relative}' +
    '#pgCmap svg{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;overflow:visible}' +
    '#pgCmap .cm-g{position:relative;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:34px 40px;align-items:center;grid-template-areas:"learn main wem" "esb core env" "build core nz" "fire qc audit"}' +
    '#pgCmap .cm-core{grid-area:core;justify-self:center;text-align:center;padding:18px 20px;border-radius:999px;background:#e8590c;color:#fff;box-shadow:0 6px 18px rgba(232,89,12,.25);z-index:1}' +
    '#pgCmap .cm-core b{display:block;font-size:22px}#pgCmap .cm-core small{display:block;font-size:14px;opacity:.9;margin-top:2px}' +
    '#pgCmap .cm-n{position:relative;z-index:1;background:var(--card);border:1.5px solid #e4e7eb;border-radius:14px;padding:10px 10px 8px}' +
    '#pgCmap .cm-h{margin:0 0 8px;font-weight:800;font-size:17.5px;display:flex;justify-content:space-between;align-items:center;gap:6px}' +
    '#pgCmap .cm-h .cm-p{font-size:12.5px;font-weight:700;padding:2px 8px;border-radius:999px;background:var(--sub);color:var(--mute);white-space:nowrap}' +
    '#pgCmap .cm-b{display:flex;flex-direction:column;gap:6px}' +
    '#pgCmap .cm-i{display:block;padding:7px 10px;border-radius:10px;border:1px solid var(--line);text-decoration:none;color:inherit;background:var(--card);min-height:44px;box-sizing:border-box}' +
    '#pgCmap a.cm-i:hover{border-color:#d9480f;background:var(--hi2)}' +
    '#pgCmap .cm-i b{display:flex;align-items:center;gap:6px;font-size:16.5px}#pgCmap .cm-i small{display:block;font-size:13.5px;color:var(--mute)}' +
    '#pgCmap .cm-i em{font-style:normal;font-size:12.5px;padding:1px 7px;border-radius:999px;font-weight:700}' +
    '#pgCmap .cm-here{background:#e8590c;color:#fff}#pgCmap .cm-free{background:var(--okbg);color:var(--ok)}' +
    '#pgCmap .cm-on{border-color:#e8590c;background:var(--hi2)}' +
    '#pgCmap .cm-soon{border-style:dashed;color:var(--mute);background:var(--sub)}' +
    '#pgCmap .cm-t{margin:8px 0 0;padding:0;border:0;border-top:1px dashed #cfd6de;background:none;box-shadow:none}' +
    '#pgCmap .cm-t summary{display:flex;align-items:center;gap:4px;min-height:36px;margin:0;padding:0 2px;border:0;background:none;font-size:14.5px;font-weight:700;color:var(--ok);cursor:pointer;list-style:none}#pgCmap .cm-t summary::-webkit-details-marker{display:none}#pgCmap .cm-t summary::before{content:none}' +
    '#pgCmap .cm-t summary::after{content:"";width:6px;height:6px;margin:-3px 4px 0 auto;border:solid #087f5b;border-width:0 2px 2px 0;transform:rotate(45deg)}#pgCmap .cm-t[open] summary::after{margin-top:3px;transform:rotate(-135deg)}' +
    '#pgCmap .cm-t div{display:flex;flex-wrap:wrap;gap:6px;padding:0 0 4px}' +
    '#pgCmap .cm-t a{display:flex;align-items:center;box-sizing:border-box;min-height:36px;padding:4px 10px;border-radius:9px;background:var(--okbg);color:var(--ok);font-size:14.5px;font-weight:700;line-height:1.25;text-decoration:none}#pgCmap .cm-t a:hover{background:var(--okbg)}#pgCmap .cm-t a.cm-ton{background:#087f5b;color:#fff}' +
    '#pgCmap .cm-up{align-self:center;font-size:12px;color:#e8590c;line-height:1}' +
    '#pgCmap .cm-learn{grid-area:learn}#pgCmap .cm-main{grid-area:main;border-color:#e8590c;border-width:2px}#pgCmap .cm-wem{grid-area:wem}#pgCmap .cm-esb{grid-area:esb}#pgCmap .cm-env{grid-area:env}#pgCmap .cm-build{grid-area:build}#pgCmap .cm-qc{grid-area:qc}#pgCmap .cm-nz{grid-area:nz}#pgCmap .cm-fire{grid-area:fire}#pgCmap .cm-audit{grid-area:audit}' +
    '#pgCmap .cm-ext{border-style:dotted;color:var(--mute);background:transparent}' +
    '#pgCmap .cm-note{margin:16px 0 0;text-align:center;font-size:15px;color:var(--mute)}' +
    '#pgCmap .cm-s{display:none}' +
    '#pgCmap .cm-legend{display:none;margin:0 0 10px;text-align:center;font-size:15px;color:var(--mute)}#pgCmap .cm-legend i{display:inline-block;width:12px;height:12px;border-radius:3px;vertical-align:-1px;margin:0 3px 0 8px}' +
    // 手機：同一張放射圖縮小成 3 欄，只留名稱（不放說明），整張約一個螢幕高
    '@media (max-width:720px){#pgCmap{margin:20px 4px 0;padding:14px 5px 12px}#pgCmap h2{font-size:23px}#pgCmap .cm-sub{font-size:16.5px;margin:4px 0 10px}' +
    '#pgCmap .cm-g{gap:22px 7px}' +
    '#pgCmap .cm-n{padding:6px 4px 4px;border-radius:11px}#pgCmap .cm-main{border-width:2px}' +
    '#pgCmap .cm-h{font-size:16.5px;margin:0 0 5px;flex-wrap:wrap;gap:2px 4px;line-height:1.25}' +
    '#pgCmap .cm-b{gap:4px}#pgCmap .cm-i{min-height:44px;padding:5px 4px;border-radius:8px;display:flex;align-items:center}' +
    '#pgCmap .cm-i b{font-size:17.5px;line-height:1.25;display:block}#pgCmap .cm-i small,#pgCmap .cm-i em{display:none}' +
    '#pgCmap .cm-on{background:#e8590c;border-color:#e8590c;color:#fff}' +
    '#pgCmap .cm-up{font-size:11px}' +
    '#pgCmap .cm-core{padding:10px 8px;border-radius:16px;max-width:100%}#pgCmap .cm-core b{font-size:20px}#pgCmap .cm-core small{font-size:13.5px}' +
    '#pgCmap .cm-t{margin-top:4px}#pgCmap .cm-t summary{min-height:44px;font-size:16px}#pgCmap .cm-t div{flex-direction:column;gap:4px}#pgCmap .cm-t a{width:100%;min-height:44px;padding:4px 5px;font-size:16px}' +
    '#pgCmap .cm-note{font-size:15.5px;margin-top:12px}#pgCmap .cm-legend{font-size:15.5px}#pgCmap .cm-legend{display:block}' +
    '#pgCmap .cm-l{display:none}#pgCmap .cm-s{display:inline}#pgCmap .cm-h .cm-p{display:none}}' +
    '#pgCmap .cm-fold{display:none}' +
    '@media(max-width:700px){#pgCmap .cm-fold{display:flex;width:100%;align-items:center;gap:10px;text-align:left;font:inherit;color:inherit;background:none;border:0;padding:4px 2px;min-height:48px;cursor:pointer}#pgCmap .cm-fold b{display:block;font-size:18px}#pgCmap .cm-fold small{display:block;font-size:14px;color:var(--mute,#5a6378)}#pgCmap .cm-fold i{margin-left:auto;font-style:normal;font-size:18px}' +
    '#pgCmap>h2{display:none}#pgCmap:not(.open)>:not(.cm-fold){display:none}#pgCmap.open .cm-fold i{transform:rotate(180deg)}' +
    '.pfb-qr{display:none!important}}' + // 手機上不用掃自己螢幕的 QR Code，留按鈕就好
    'body.exam #pgCmap{display:none!important}@media print{#pgCmap{display:none!important}}';

  function build() {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var s = document.createElement('section');
    s.id = 'pgCmap'; s.setAttribute('aria-label', '職安衛職涯地圖');
    // DOM 順序（讀屏、鍵盤）：主線 → 已上線 → 即將推出；畫面位置由 grid 決定
    var soon = function (n) { return n.s === '即將推出'; }, ext = function (n) { return !!n.ext; };
    var order = [NODES[1]].concat(NODES.filter(function (n) { return !n.main && !soon(n) && !ext(n); }), NODES.filter(soon), NODES.filter(ext));
    // 手機先收成一行（首頁太長），點開才展開；開過就記住
    s.innerHTML = '<button type="button" class="cm-fold" aria-expanded="false"><span>🗺️</span><span><b>職安衛職涯地圖</b><small>' + '下一張考什麼？點開看全部小家教' + '</small></span><i aria-hidden="true">▾</i></button><h2>🗺️ 職安衛職涯地圖</h2><p class="cm-sub">' + nm('從職安乙級一路往上考，也能往監測、環保、淨零、營造、品管、消防、稽核擴張。點方框就能開始練，綠色是對應的工具。', '點方框就能開始練，點「🧰 工具」看對應工具') + '</p>' +
      '<p class="cm-legend"><i style="background:#e8590c"></i>你在這裡<i style="border:1px solid var(--line);background:var(--card)"></i>可以練</p>' +
      '<div class="cm-wrap"><svg aria-hidden="true"></svg><div class="cm-g"><div class="cm-core"><b>' + nm('🦺 職安衛職涯', '🦺 職涯') + '</b><small>' + nm('你的下一張證照', '下一張證照') + '</small></div>' +
      order.map(node).join('') + '</div></div>' +
      '<p class="cm-note">每天都能免費練；' + (window.PinganPlan && PinganPlan.deal && PinganPlan.deal() ? '贊助 300 元，全部小家教永久解鎖（到 12/31 止）；也可選單項 100 元／月。' : '完整功能單項 200 元／月、考試季 300 元／90 天；全包 500 元／月，一次解鎖全部小家教。') + '職安、就服、環測乙級，建築與營造工程管理甲乙級、室內裝修乙級都已收錄技能檢定中心官方學科題庫；消防設備士／師收錄 114、115 年官方試題，工地主任收錄 113～115 年共九次；AI 規劃師、淨零碳規劃管理師收錄 iPAS 官方公告試題；品管、稽核等先提供自編練習題。</p>';
    var foot = document.getElementById('pinganTools');
    if (foot && foot.parentNode) foot.parentNode.insertBefore(s, foot); else { s.style.marginBottom = '110px'; document.body.appendChild(s); } // 頁面最後一塊：留空間給右下角浮動按鈕
    s.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[data-k]'); if (!a) return;
      var gc = window.goatcounter, p = 'cmap-' + a.getAttribute('data-k');
      if (gc && gc.count) { try { gc.count({ path: p, title: '職涯地圖點擊', event: true }); } catch (x) { } }
    });
    var t = s.querySelector('.cm-fold'), fold = function (on) { s.classList.toggle('open', on); t.setAttribute('aria-expanded', on); try { on ? localStorage.setItem('pk_cmap', '1') : localStorage.removeItem('pk_cmap'); } catch (x) { } if (on) draw(s); };
    t.onclick = function () { var on = !s.classList.contains('open'); fold(on); var gc = window.goatcounter; if (on && gc && gc.count) { try { gc.count({ path: 'cmap-open', title: '展開職涯地圖', event: true }); } catch (x) { } } };
    try { if (localStorage.getItem('pk_cmap') || location.hash === '#pgCmap') fold(true); } catch (x) { }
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
      var main = n.classList.contains('cm-main'), soon = !!n.querySelector('.cm-soon'), ext = !!n.querySelector('.cm-ext');
      var mx = (cx + tx) / 2;
      out += '<path d="M' + cx + ' ' + cy + ' C' + mx + ' ' + cy + ' ' + mx + ' ' + ty + ' ' + tx + ' ' + ty + '" fill="none" stroke="' + (main ? '#e8590c' : ext ? '#c3cad3' : '#f4c9a8') + '" stroke-width="' + (main ? 4 : 3) + '"' + (soon ? ' stroke-dasharray="7 6"' : ext ? ' stroke-dasharray="2 7"' : '') + ' stroke-linecap="round"/>';
    });
    svg.innerHTML = out;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
