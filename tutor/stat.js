/* 陪考小家教・共用分析模組：🎯 及格預測、🧠 弱點心智圖、🏁 考前衝刺計畫
 * 在 core.js 之前載入；core.js 的 TT.init({ exam }) 有給 exam 才會啟用。
 *   exam  () => { short 簡稱, rule 計分說明, papers: [{ t 科名, pass 及格分數, secs: [{ u 單元代號, w 配分 }] }] }
 *         secs 沒有 u 的（{ t, w }）＝考試會考、但這一站還沒有題目，先用五成估
 *   grp   (題目) => 考點名稱（題目有 g 欄位的站才給，心智圖細項用）
 * 估算：觀念題看每一題「最近一次」對錯，計算題看每個題型「最近 10 次」；加上平滑 (答對+1)/(作答+2)，練得少時會偏保守。
 *       上線前的舊紀錄（S.gens 只有總數）會打折計入，練得越多影響越小。
 * 紀錄：<P>_rg {題型:'1011'}、<P>_exdate 考試日期、<P>_day {日期:{b 觀念,c 計算,m 模擬考,f 閃卡,u 主攻單元}}、<P>_sprint_ok [完成的日期]
 * 額度：及格預測、考前衝刺計畫免費；弱點心智圖＋加強處方是贊助會員功能（免費看模糊預覽）。
 */
window.TTStat = (function () {
  let X = null, C = null, SEL = null, EDIT = false, DVK = null;
  const GOOD = 0.8, OLD = 20, LAST = 10;

  /* ---------- 介面文字（就服六種語言，其他站只用中文） ---------- */
  const TX = {
    map: ['弱點心智圖', 'Weakness map', 'Mapa ng kahinaan', 'Peta kelemahan', 'Bản đồ điểm yếu', 'แผนผังจุดอ่อน'],
    pred: ['預估', 'Estimated', 'Tinatayang', 'Perkiraan', 'Dự đoán', 'คาดการณ์'],
    pass: ['及格 {n}', 'pass: {n}', 'pasado: {n}', 'lulus: {n}', 'đạt: {n}', 'ผ่าน: {n}'],
    weak: ['最該補', 'Focus on', 'Pagtuunan', 'Fokus pada', 'Cần ôn', 'ควรเสริม'],
    more: ['再練 <b>{n}</b> 題，就能看到預估分數', 'Answer <b>{n}</b> more to see your estimated score', 'Sumagot pa ng <b>{n}</b> para makita ang tinatayang iskor', 'Jawab <b>{n}</b> soal lagi untuk melihat perkiraan skor', 'Làm thêm <b>{n}</b> câu để xem điểm dự đoán', 'ทำอีก <b>{n}</b> ข้อเพื่อดูคะแนนคาดการณ์'],
    exset: ['設定考試日期，每天幫你排好進度', 'Set your exam date to get a daily plan', 'Itakda ang petsa ng exam para sa araw-araw na plano', 'Atur tanggal ujian untuk rencana harian', 'Đặt ngày thi để có kế hoạch mỗi ngày', 'ตั้งวันสอบเพื่อรับแผนรายวัน'],
    begin: ['開始', 'Start', 'Simulan', 'Mulai', 'Bắt đầu', 'เริ่ม'],
    days: ['距離考試 {n} 天', '{n} days to the exam', '{n} araw bago ang exam', '{n} hari menuju ujian', 'Còn {n} ngày đến kỳ thi', 'อีก {n} วันสอบ'],
    edit: ['改日期', 'Change date', 'Palitan ang petsa', 'Ubah tanggal', 'Đổi ngày', 'เปลี่ยนวันที่'],
    date: ['考試日期', 'Exam date', 'Petsa ng exam', 'Tanggal ujian', 'Ngày thi', 'วันสอบ'],
    b: ['觀念題', 'Concept questions', 'Mga tanong sa konsepto', 'Soal konsep', 'Câu lý thuyết', 'ข้อแนวคิด'],
    c: ['計算題', 'Calculations', 'Mga kalkulasyon', 'Soal hitungan', 'Câu tính toán', 'ข้อคำนวณ'],
    m: ['模擬考', 'Mock exam', 'Mock exam', 'Ujian simulasi', 'Thi thử', 'สอบจำลอง'],
    f: ['口訣閃卡一輪', 'One round of flashcards', 'Isang round ng flashcards', 'Satu putaran kartu hafalan', 'Một lượt thẻ ghi nhớ', 'บัตรคำหนึ่งรอบ'],
    streak: ['🔥 已連續完成 {n} 天', '🔥 {n}-day streak', '🔥 {n} araw na sunod-sunod', '🔥 {n} hari berturut-turut', '🔥 {n} ngày liên tiếp', '🔥 ต่อเนื่อง {n} วัน'],
  };
  const goal = () => typeof SITE !== 'undefined' && SITE.goal; // 沒有及格線的考試（外商英文）：改講「目標」
  const T = (k, n) => (k === 'pass' && goal() ? '目標 {n}' : k === 'b' && goal() ? '題庫' : TX[k][X.LG.indexOf(X.lang()) + 1] || TX[k][0]).replace('{n}', n);
  const zh = () => X.lang() === 'zh';

  /* ---------- 作答統計 ---------- */
  const isCalc = (g) => !X.items().some((x) => x.gen === g);
  const sm = (s) => (s.r + 1) / (s.d + 2);
  const add = (a, b) => ({ r: a.r + b.r, d: a.d + b.d });
  // 舊紀錄（這個模組上線前的作答）只有總數，最多算 cap 題，再乘上權重 w
  const old = (n, c, cap, w) => { n = Math.max(0, n); c = Math.min(n, Math.max(0, c)); const k = Math.min(n, cap) * w; return n ? { r: c / n * k, d: k } : { r: 0, d: 0 }; };
  function genStat(g) { // 計算題型：最近 10 次
    const s = String(X.get('rg', {})[g] || ''), e = S.gens[g] || { n: 0, c: 0 }, r = s.split('1').length - 1;
    return add({ r, d: s.length }, old(e.n - s.length, e.c - r, LAST - s.length, 1));
  }
  function itemStat(L) { const b = X.get('bk', {}); let r = 0, d = 0; L.forEach((x) => { const e = b[x.id]; if (e) { d++; if (!e[2]) r++; } }); return { r, d }; }
  function conStat(g) { // 觀念題：每一題最近一次的對錯；同一題重複作答只算一次
    const L = X.items().filter((x) => x.gen === g), b = X.get('bk', {}), e = S.gens[g] || { n: 0, c: 0 }, s = itemStat(L); let n = 0, c = 0;
    L.forEach((x) => { const y = b[x.id]; if (y) { n += y[0]; c += y[1]; } });
    return add(s, old(e.n - n, e.c - c, OLD, Math.max(0, 1 - s.d / OLD)));
  }
  // 站台的配分表可能列到沒建單元的代號（例如借用別站官方題庫），當成還沒練，不要讓整個統計壞掉
  const unitStat = (u) => (UNITS[u] ? UNITS[u].gens : []).reduce((a, g) => add(a, isCalc(g) ? genStat(g) : conStat(g)), { r: 0, d: 0 });
  /** 顏色與文字：做滿 5 題看實際答對率，不到 5 題用保守估計，避免答對 1 題就變綠燈 */
  function level(s) {
    if (s.d < 0.5) return { c: 'na', t: zh() ? '還沒練' : '–' };
    const few = s.d < 4.5, a = few ? sm(s) : s.r / s.d, p = Math.round(a * 100);
    return { c: p >= 80 ? 'ok' : p >= 60 ? 'mid' : 'ng', t: few ? (zh() ? `才做 ${Math.max(1, Math.round(s.d))} 題` : `× ${Math.max(1, Math.round(s.d))}`) : `${zh() ? '答對 ' : ''}${p}%` };
  }

  /* ---------- 🎯 及格預測 ---------- */
  function calc() {
    const E = C.exam(), need = E.papers.length > 1 ? 10 : 20, us = [];
    const P = E.papers.map((p) => {
      let sc = 0, w = 0, d = 0;
      p.secs.forEach((x) => { const s = x.u ? unitStat(x.u) : { r: 0, d: 0 }, a = sm(s); sc += x.w * a; w += x.w; d += s.d; if (x.u) us.push({ u: x.u, w: x.w, s, gain: Math.max(0, x.w * (GOOD - a)), paper: p }); });
      return { t: p.t, pass: p.pass, score: Math.round(sc / w * 100), d: Math.round(d), ok: d >= need };
    });
    if (E.alt && P.some((p) => p.ok)) us.splice(0, us.length, ...us.filter((x) => P[E.papers.indexOf(x.paper)].ok)); // alt＝各科不必全考（例：初級、中級擇一），只建議有在練的科目
    us.sort((a, b) => b.gain - a.gain);
    return { E, P, us, need, any: P.some((p) => p.ok), left: Math.max(1, need - Math.max(...P.map((p) => p.d))) };
  }
  const sn = (p) => p.t.split(' ')[0]; // 科名簡稱：「科目一 基礎概論」→「科目一」
  const low = (e) => e.P.filter((p) => p.ok).sort((a, b) => (a.score - a.pass) - (b.score - b.pass));
  const weakTxt = (x) => `<b>${UNITS[x.u].name}</b>${zh() ? `（${level(x.s).t}）` : ''}`;
  /** 首頁深色卡片最上面一行 */
  function head() {
    const e = calc(), w = e.us.find((x) => x.gain > 0);
    if (!e.any) return `<p class="tthd">🎯 ${T('more', e.left)}</p>`;
    const L = low(e), many = e.P.length > 2, show = many ? L.slice(0, 2) : e.P.filter((p) => p.ok);
    const t = show.map((p) => `${zh() ? sn(p) + ' ' : ''}<b class="n ${p.score >= p.pass ? 'ok' : ''}">${p.score}</b>${zh() ? ' 分' : ''}`).join('、');
    return `<p class="tthd">🎯 ${many ? '目前最低：' : T('pred') + ' '}${t}（${T('pass', show[0].pass)}）${w ? `<br>${T('weak')}：<b>${UNITS[w.u].name}</b>` : ''}</p>`;
  }

  /* ---------- 🧠 弱點心智圖 ---------- */
  function kids(u) {
    const L = X.items().filter((x) => x.unit === u), out = [];
    if (C.grp && L.length) { const m = {}; L.forEach((x) => { (m[x.c.g] = m[x.c.g] || []).push(x); }); Object.entries(m).forEach(([g, a]) => out.push({ t: C.grp(a[0].c), s: itemStat(a), js: `TT.group('${u}','${g}')` })); }
    else if (L.length && UNITS[u].gens.length > 1) out.push({ t: T('b'), s: conStat(L[0].gen), js: `TT.start('${u}','rand')` });
    UNITS[u].gens.filter(isCalc).forEach((g) => out.push({ t: genTitle(g), s: genStat(g), js: `startGen('${g}')` }));
    return out.sort((a, b) => sm(a.s) - sm(b.s));
  }
  const mapUnits = (e) => { const o = []; e.E.papers.forEach((p) => p.secs.forEach((x) => { if (x.u && !o.includes(x.u)) o.push(x.u); })); return o; };
  function mapHtml(e) {
    const U = mapUnits(e), h = Math.ceil(U.length / 2), side = [U.slice(0, h), U.slice(h)], L = low(e)[0];
    const line = side.map((a, s) => a.map((u, i) => { const y = (i + 0.5) / a.length * 100, x = s ? 100 : 0; return `<path d="M50 50 C${s ? 88 : 12} 50 ${s ? 78 : 22} ${y} ${x} ${y}"/>`; }).join('')).join('');
    const node = (u) => { const s = unitStat(u), v = level(s); return `<div class="cell"><button class="nd ${v.c}${SEL === u ? ' on' : ''}" data-u="${u}" onclick="TT.node('${u}')" aria-pressed="${SEL === u}"><b>${UNITS[u].icon} ${UNITS[u].name}</b><small>${v.t}</small><span class="dots">${kids(u).slice(0, 14).map((k) => `<i class="${level(k.s).c}"></i>`).join('')}</span></button></div>`; };
    return `<div class="ttmap"><div class="col">${side[0].map(node).join('')}</div><div class="ctr"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${line}</svg><div class="hub"><b>${e.E.short}</b>${L ? `<span>${L.score}${zh() ? ' 分' : ''}</span>` : ''}</div></div><div class="col">${side[1].map(node).join('')}</div></div>`;
  }
  function nodeHtml(u) {
    const s = unitStat(u), v = level(s), K = kids(u);
    return `<h3>${UNITS[u].icon} ${UNITS[u].name}　<small class="tg ${v.c}">${v.t}</small></h3><button class="btn pri" onclick="TT.go('${u}')">▶ 練這個單元</button>${K.length ? `<div class="kd">${K.map((k) => { const l = level(k.s); return `<button onclick="${k.js}"><span>${X.txt(k.t)}</span><small class="tg ${l.c}">${l.t}</small></button>`; }).join('')}</div>` : ''}`;
  }
  function node(u) {
    SEL = u; X.ev('map-node', '心智圖點單元'); const d = document.getElementById('ttnode'); if (!d) return;
    document.querySelectorAll('.ttmap .nd').forEach((b) => { const on = b.dataset.u === u; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    d.innerHTML = nodeHtml(u); d.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  const goUnit = (u) => (UNITS[u].gens.some(isCalc) ? startUnit(u) : X.start(u, 'rand'));
  function group(u, g) { const L = X.items().filter((x) => x.unit === u && x.c.g === g), b = X.get('bk', {}); X.ev('map-group', '心智圖練考點'); X.open(order(L, b).slice(0, 20), `🧠 ${C.grp(L[0].c)}`); }
  const order = (L, b) => { const k = (x) => { const e = b[x.id]; return !e ? 1 : e[2] ? 0 : 2; }; return X.shuf(L).sort((x, y) => k(x) - k(y)); }; // 答錯的、沒做過的、做對的

  /* ---------- 學習紀錄頁面板 ---------- */
  function panel() {
    const e = calc(), pro = X.pro(), W = e.us.filter((x) => x.gain >= 0.5);
    let h = `<div class="panel" id="ttpass"><h2>🎯 ${goal() ? '程度預估' : '及格預測'}</h2>`;
    h += `<div class="ttsc">${e.P.map((p) => `<div><small>${p.t}</small>${p.ok ? `<b class="${p.score >= p.pass ? 'ok' : 'ng'}">${p.score}</b><small>分／${goal() ? '目標' : '及格'} ${p.pass}</small>` : `<b class="na">—</b><small>再練 ${Math.max(1, e.need - p.d)} 題</small>`}</div>`).join('')}</div>`;
    if (W.length) h += `<p>${T('weak')}：${W.slice(0, 2).map(weakTxt).join('、')}</p>`;
    h += `<details class="ttnote"><summary>分數怎麼估的？</summary><p>依你在本站練習題的答對率乘上配分估算，練得少時會偏保守。練習題是作者自編，不是官方題庫，請當作複習方向參考，不是保證分數。</p><p>${e.E.rule}</p></details>`;
    if (pro) {
      if (!SEL || !mapUnits(e).includes(SEL)) SEL = (W[0] || e.us[0]).u;
      h += `<h2 id="ttmaph" style="margin-top:18px">🧠 ${T('map')}</h2><p class="lg"><span class="tg ng">未滿 60%</span><span class="tg mid">60–79%</span><span class="tg ok">80% 以上</span><span class="tg na">還沒練</span></p><p class="sub" style="margin:0 0 8px">點一個單元，看裡面哪個考點最弱。</p>${mapHtml(e)}<div id="ttnode" class="ttnode">${nodeHtml(SEL)}</div>
      <h2 style="margin-top:18px">📋 加強處方</h2>${W.length ? `<ol class="ttrx">${W.slice(0, 4).map((x) => `<li><span><b>${/ /.test(x.paper.t) ? sn(x.paper) + '・' : ''}${UNITS[x.u].name}</b><small>${level(x.s).t}，練到答對八成，預估約多 ${Math.max(1, Math.round(x.gain))} 分</small></span><button class="btn" onclick="TT.go('${x.u}')">去練</button></li>`).join('')}</ol>` : '<p>每個單元都在 80% 上下，保持手感就好 👍</p>'}`;
    } else {
      h += `<h2 id="ttmaph" style="margin-top:18px">🧠 ${T('map')}</h2><div class="ttlock"><div aria-hidden="true" inert>${mapHtml(e)}</div><button class="btn pri" onclick="TT.mapLock()">🔒 贊助解鎖「弱點心智圖＋加強處方」</button></div>`;
    }
    return h + '</div>';
  }
  function map() { X.ev('home-mindmap', '首頁心智圖'); go('rec'); const e = document.getElementById(X.pro() ? 'ttmaph' : 'ttpass'); if (e) e.scrollIntoView({ block: 'start' }); }
  function mapLock() { X.ev('mindmap-locked', '心智圖點到贊助'); X.unlock(); }

  /* ---------- 🏁 考前衝刺計畫 ---------- */
  const dayAll = () => X.get('day', {}), dayGet = () => dayAll()[X.day(0)] || {};
  function dayPut(f) { const o = dayAll(), k = X.day(0), d = o[k] || {}; f(d); const n = { [k]: d }, y = X.day(-1); if (o[y]) n[y] = o[y]; X.put('day', n); }
  function count(k) { if (X) dayPut((d) => { d[k] = (d[k] || 0) + 1; }); }
  const daysTo = (d) => Math.round((Date.parse(d) - Date.parse(X.day(0))) / 864e5);
  const conUnits = () => { const L = calc().us.filter((x) => X.items().some((y) => y.unit === x.u)), W = L.filter((x) => x.gain >= 0.5); return (W.length ? W : L).map((x) => x.u); }; // 還沒到八成的觀念單元；都到了就全部輪流
  function focusUnit() { // 今天的主攻單元：早上決定後不變
    const L = conUnits(), u = dayGet().u; if (L.includes(u)) return u; dayPut((d) => { d.u = L[0]; }); return L[0];
  }
  function quota(left) { const L = X.here(), b = X.get('bk', {}), rest = L.filter((x) => !b[x.id]).length; return left <= 1 ? 10 : left <= 7 ? 20 : Math.min(40, Math.max(10, Math.ceil(rest / Math.max(1, left - 7)))); }
  function tasks() {
    const ed = X.get('exdate', ''); if (!ed) return null;
    const left = daysTo(ed), g = dayGet(), nb = quota(left), t = [];
    const phase = left < 0 ? '考試日已經過了，辛苦了！要再考一次的話，設定新的日期。' : left === 0 ? '今天考試，加油！帶好准考證和身分證件。' : left === 1 ? '考前一天：輕鬆複習、早點睡' : left <= 7 ? '考前一週：模擬考＋錯題' : left <= 30 ? '衝刺期：補弱項' : '打底期：把題目練過一輪';
    if (left > 0) {
      t.push(['b', nb, `${T('b')} ${nb}${zh() ? ' 題' : ''}`, left <= 7 ? (zh() ? '答錯過的先出' : '') : `${zh() ? '主攻 ' : ''}${UNITS[focusUnit()].name}`, 'TT.focus()']);
      if (left > 1) t.push(['c', 5, `${T('c')} 5${zh() ? ' 題' : ''}`, zh() ? '挑你最弱的 3 種題型' : '', 'TT.calc()']);
      t.push(left > 1 && left <= 7 ? ['m', 1, `${T('m')}${zh() ? ' 1 回' : ''}`, '', 'startMock()'] : ['f', 1, T('f'), '', 'TT.flash()']);
    }
    return { left, phase, t: t.map(([k, n, a, s, js]) => ({ k, n, a, s, js, have: Math.min(n, g[k] || 0) })) };
  }
  function streak(p) {
    const L = X.get('sprint_ok', []), d0 = X.day(0);
    if (p.t.length && p.t.every((x) => x.have >= x.n) && !L.includes(d0)) { L.push(d0); X.put('sprint_ok', L.slice(-400)); X.ev('sprint-done', '今日衝刺完成'); }
    return streakCalc(L, X.day);
  }
  /* 🛟 補簽：每連續 7 天送 1 次（最多存 2 次），漏掉一天自動用掉 1 次，連續天數不歸零。只用「完成日期」算，不另外存，換裝置同步也一致 */
  function streakCalc(L, day) {
    const S = new Set(L); let n = 0, fz = 0, run = 0, used = false;
    for (let i = 400; i >= 0; i--) {
      if (S.has(day(-i))) { n++; if (++run % 7 === 0) fz = Math.min(2, fz + 1); }
      else if (i === 0) break;                                   // 今天還沒做完，不算漏
      else if (n && fz) { fz--; if (i === 1) used = true; }
      else n = fz = run = 0;
    }
    return { n, fz, used };
  }
  function preview(left) {
    const L = conUnits().filter((u) => u !== focusUnit()).slice(0, 4), out = []; if (!L.length) L.push(focusUnit());
    for (let i = 1; i <= 6 && left - i >= 0; i++) {
      const l = left - i, d = X.day(i), w = '日一二三四五六'[new Date(d).getUTCDay()];
      out.push(`<li><b>${+d.slice(5, 7)}/${+d.slice(8)}（${w}）</b>${l === 0 ? '考試日，加油！' : l === 1 ? '輕鬆複習 10 題、早點睡' : l <= 7 ? '模擬考 1 回＋錯題' : `主攻 ${UNITS[L[(i - 1) % L.length]].name}`}</li>`);
    }
    return out.length ? `<details class="ttnote"><summary>接下來 ${out.length} 天</summary><ul class="ttnx">${out.join('')}</ul><p class="sub" style="margin:0">每天另做計算題 5 題；主攻單元會依最新成績重新安排。</p></details>` : '';
  }
  function form(ed) { return `<form class="ttex" onsubmit="TT.exam(this.d.value);return false"><input type="date" name="d" required min="${X.day(0)}" value="${ed || ''}" aria-label="${T('date')}"><button class="btn pri">${T('begin')}</button>${ed ? '<button type="button" class="btn ghost" onclick="TT.exam(\'\')">取消計畫</button>' : ''}</form>`; }
  function sprint() {
    const p = tasks(), ed = X.get('exdate', '');
    if (!p) return `<div class="panel ttsp none" id="ttsp"><b>🏁 ${T('exset')}</b>${form('')}</div>`;
    const k = streak(p);
    return `<div class="panel ttsp" id="ttsp"><div class="hd"><b>🏁 ${p.left > 0 ? T('days', p.left) : zh() ? '考前衝刺計畫' : T('date')}</b><button class="btn ghost" onclick="TT.exEdit()">${T('edit')}</button></div>${EDIT || p.left < 0 ? form(p.left < 0 ? '' : ed) : ''}
    ${zh() ? `<p class="sub">${p.phase}</p>` : ''}${k.n ? `<p class="sub">${T('streak', k.n)}${k.fz ? `・🛟 ${zh() ? `補簽 ${k.fz} 次` : '× ' + k.fz}` : ''}</p>${k.used && zh() ? '<p class="sub">🛟 昨天漏了一天，已自動用掉 1 次補簽，紀錄沒有中斷</p>' : ''}` : zh() ? '<p class="sub">每天全部完成就累積連續天數；每連續 7 天送 1 次補簽，漏一天也不會歸零</p>' : ''}
    ${p.t.map((x) => { const ok = x.have >= x.n; return `<button class="tk${ok ? ' ok' : ''}" onclick="TT.ev('sprint-go-${x.k}','衝刺計畫去練');${x.js}"><span>${ok ? '✅' : '⬜'} <b>${x.a}</b>${x.s ? `<small>${x.s}</small>` : ''}</span><span>${x.have}/${x.n}</span></button>`; }).join('')}${zh() && p.left > 0 ? preview(p.left) : ''}</div>`;
  }
  const redraw = () => { const e = document.getElementById('ttsp'); if (e) e.outerHTML = sprint(); };
  function exam(v) {
    if (v && (!/^\d{4}-\d{2}-\d{2}$/.test(v) || daysTo(v) < 0)) return alert('請選今天以後的日期');
    EDIT = false; X.put('exdate', v || ''); X.ev(v ? 'sprint-set' : 'sprint-off', v ? '設定考試日期' : '取消衝刺計畫'); redraw();
  }
  function focus() {
    const b = X.get('bk', {}), left = daysTo(X.get('exdate', '') || X.day(30)), u = focusUnit(), H = X.here(), n = Math.min(20, Math.max(5, quota(left) - (dayGet().b || 0)));
    let L = H.filter((x) => x.unit === u); if (left <= 7) L = H; // 考前一週：全部單元，答錯過的先出
    L = order(L, b); if (L.length < n) L = L.concat(order(H.filter((x) => !L.includes(x)), b)); // 題目少的單元：不夠就補其他單元
    X.open(L.slice(0, n), left <= 7 ? '🏁 考前複習' : `🏁 今天主攻`, { recite: false });
  }
  function weakCalc() { const G0 = [...new Set(calc().us.flatMap((x) => UNITS[x.u].gens.filter(isCalc)))]; startDrill(X.shuf(G0).sort((a, b) => sm(genStat(a)) - sm(genStat(b))).slice(0, 3)); }

  /* ---------- 接到 core.js ---------- */
  function rec(q, ok, con) { // 每答一題（單元練習、模擬考、題庫、特訓）
    if (!con && q.gen && isCalc(q.gen)) { const m = X.get('rg', {}); m[q.gen] = (String(m[q.gen] || '') + (ok ? 1 : 0)).slice(-LAST); X.put('rg', m); }
    count(con ? 'b' : 'c');
  }
  function init(ctx) {
    X = ctx; C = X.C;
    document.head.insertAdjacentHTML('beforeend', `<style>
.tthd{margin:0 0 12px;line-height:1.7;color:#fff}.tthd .n{font-size:26px;line-height:1;color:var(--hi)}.tthd .n.ok{color:#8ff0b5}
.tg{display:inline-block;padding:2px 9px;border-radius:999px;font-size:13px;font-weight:700;white-space:nowrap}.tg.ok{background:var(--okbg);color:var(--ok)}.tg.mid{background:var(--hi2);color:var(--warnfg)}.tg.ng{background:var(--ngbg);color:#97261a}.tg.na{background:var(--sub);color:var(--mute)}
.ttsc{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:8px}.ttsc>div{display:flex;flex-direction:column;gap:2px;padding:10px 12px;border-radius:10px;background:var(--sub)}.ttsc b{font-size:34px;line-height:1.15}.ttsc .ok{color:var(--ok)}.ttsc .ng{color:var(--ng)}.ttsc .na{color:var(--mute)}.ttsc small{color:var(--ink2)}
#ttpass .lg{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 6px}#ttmaph,#ttpass{scroll-margin-top:130px}
.ttmap{position:relative;display:grid;grid-template-columns:minmax(0,1fr) 84px minmax(0,1fr);max-width:620px;margin:0 auto}.ttmap svg{position:absolute;inset:0;width:100%;height:100%}.ttmap path{fill:none;stroke:#b9c3d8;stroke-width:2;vector-effect:non-scaling-stroke}
.ttmap .col{position:relative;display:grid;grid-auto-rows:1fr}.ttmap .cell{padding:5px 0;display:flex}.ttmap .ctr{position:relative;display:flex;align-items:center;justify-content:center}
.ttmap .hub{position:relative;width:80px;height:80px;border-radius:50%;background:var(--solid);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;font-size:14px;line-height:1.25}.ttmap .hub span{color:var(--hi);font-weight:700;margin-top:2px}
.ttmap .nd{flex:1;min-width:0;min-height:74px;font:inherit;text-align:left;color:var(--ink);cursor:pointer;padding:8px 9px;border-radius:12px;border:2px solid var(--line);background:var(--card);display:flex;flex-direction:column;justify-content:center;gap:3px}.ttmap .nd b{font-size:14px;line-height:1.35;overflow-wrap:anywhere}.ttmap .nd small{font-size:13px;color:var(--ink2)}
.ttmap .nd.ok{background:var(--okbg);border-color:#53b57c}.ttmap .nd.mid{background:var(--hi2);border-color:#dfb12c}.ttmap .nd.ng{background:var(--ngbg);border-color:#dd7467}.ttmap .nd.on{box-shadow:0 0 0 3px var(--ink)}
.ttmap .dots{display:flex;flex-wrap:wrap;gap:3px}.ttmap .dots i{width:9px;height:9px;border-radius:50%;background:#c4ccdc}.ttmap .dots .ok{background:#1e9e54}.ttmap .dots .mid{background:#e3a800}.ttmap .dots .ng{background:#d64545}
.ttnode{margin-top:12px;padding:14px;border:2px solid var(--ink);border-radius:12px}.ttnode h3{margin:0 0 10px;font-size:17px}.ttnode .kd{margin-top:8px}.ttnode .kd button{display:flex;justify-content:space-between;align-items:center;gap:10px;width:100%;min-height:44px;font:inherit;font-size:15px;color:inherit;text-align:left;padding:8px 2px;border:0;border-bottom:1px solid var(--line);background:none;cursor:pointer}.ttnode .kd button:last-child{border-bottom:0}
.ttrx{list-style:none;margin:0;padding:0;counter-reset:x}.ttrx li{display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid var(--line);counter-increment:x}.ttrx li:last-child{border:0}.ttrx li::before{content:counter(x);flex:0 0 26px;height:26px;border-radius:50%;background:var(--solid);color:#fff;font-size:14px;font-weight:700;display:flex;align-items:center;justify-content:center}.ttrx li>span{flex:1;min-width:0}.ttrx small{display:block;color:var(--ink2)}.ttrx .btn{flex:none;padding:8px 12px;font-size:14px}
.ttlock{position:relative;overflow:hidden;border-radius:12px}.ttlock>div{filter:blur(5px);opacity:.75;pointer-events:none;user-select:none}.ttlock>.btn{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(290px,92%)}
.ttsp{padding:14px;border:2px solid var(--hi)}.ttsp.none{border-style:dashed}.ttsp .hd{display:flex;justify-content:space-between;align-items:center;gap:8px}.ttsp .hd .btn{padding:6px 12px;font-size:14px}.ttsp .sub{margin:4px 0 6px}
.ttex{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 0}.ttex input{flex:1 1 150px;min-width:0;min-height:46px;box-sizing:border-box;padding:8px 10px;font:inherit;border:1px solid #aab3c5;border-radius:10px;background:var(--card);color:inherit}
.ttsp .tk{display:flex;justify-content:space-between;align-items:center;gap:10px;width:100%;min-height:48px;margin:6px 0 0;padding:8px 12px;font:inherit;color:inherit;text-align:left;border:2px solid #d5dbe7;border-radius:12px;background:var(--card);cursor:pointer}.ttsp .tk.ok{background:var(--okbg);border-color:var(--ok)}.ttsp .tk small{display:block;color:var(--ink2);padding-left:26px}
.ttnx{list-style:none;margin:0 0 6px;padding:0}.ttnx li{padding:6px 0;border-bottom:1px solid var(--line);font-size:15px}.ttnx b{display:inline-block;min-width:92px}</style>`);
    const r0 = window.records; window.records = function () { const r = r0.apply(this, arguments), s = document.querySelector('#app .stat'); if (s) { s.insertAdjacentHTML('afterend', panel()); X.ev('rec-open', '學習紀錄'); } return r; };
    const m0 = window.mockEnd; window.mockEnd = function () { count('m'); return m0.apply(this, arguments); };
    const d0 = window.dvWRec; if (d0) window.dvWRec = function (it, ok) { // 行車模式的觀念題也算進預測、今日該複習、今日進度
      try { if (it && it.kind !== 'calc' && ok !== null) { if (!DVK) { DVK = {}; X.items().forEach((x) => { DVK[dvStrip(x.c.q)] = x.id; }); } const id = DVK[dvStrip(it.q)]; if (id) { X.record(id, ok); count('b'); } } } catch (e) { }
      return d0.apply(this, arguments);
    };
    Object.assign(window.TT, { node, group, map, mapLock, exam, focus, calc: weakCalc, go: goUnit, exEdit: () => { EDIT = !EDIT; redraw(); }, stat: calc });
  }
  return { init, rec, count, head, sprint, T: (k) => T(k) };
})();
