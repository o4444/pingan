/* 陪考小家教・共用情境模組：💼 認真工作模式（畫面偽裝成工作文件練題＋老闆鍵）
 * 在 core.js 之前載入；TT.init({ work }) 有給 work 才會啟用。樣式與規則比照職安乙級，偽裝內容換成各站考生會用到的工作文件。
 *   work: { sys 系統名稱, crumb 系統路徑, form 表單名稱, no 表單編號開頭, f: [日期, 區域, 人員, 項目] 欄位名稱, res: [合格, 不合格] 判定用字,
 *           file 試算表檔名, tabs: [工作表名稱], meet 會議名稱, chair 主席, gantt 進度表名稱,
 *           from: [寄件單位], job: [進度表工項], area: [區域], pool: [[項目, 正常時的備註, 異常時的備註]] }
 *         只仿版面，不放任何軟體名稱或商標；假資料不寫法規數字，免得被當成考點背。
 * 題目：全部觀念題、計算題（每次換數字）、單一單元；作答走 ttAnswer，學習紀錄、今日該複習、及格預測、衝刺進度一起更新。
 * 出題：<P>_wkn {題號:在這個模式練過幾次}，練得最少的先出，所以整輪練完才會重複（同步時取較大值，不會重來）。
 * 紀錄：<P>_wkpref 上次的選擇、wk_day_<P> 今天用掉的題數（不同步）、wk_wrong_<P>_all 錯題（每週學習報告會算進去）、wk_custom 自訂偽裝（全系列共用）
 * 額度：免費每天 30 題、三種樣式；贊助不限題數、六種樣式、錯題優先、自訂偽裝。
 * GoatCounter（前面加站別）：work-open、work-start-<樣式>、work-boss、work-end、work-exit、work-quota、work-custom、work-wrong-first、work-unlock、work-unlock-style／wrong／custom
 */
window.TTWork = (function () {
  const FREE = 30;
  let X = null, C = null, W = null, WK = null;
  const E = (s) => X.esc(String(s == null ? '' : s).replace(/<\/?[a-z][^>]*>/gi, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'));
  const $id = (i) => document.getElementById(i);
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const lsPut = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  const pad = (n) => String(n).padStart(2, '0');
  const md = () => { const d = new Date(); return pad(d.getMonth() + 1) + pad(d.getDate()); };
  const roc = () => { const d = new Date(); return (d.getFullYear() - 1911) + '/' + pad(d.getMonth() + 1) + '/' + pad(d.getDate()); };
  const wd = () => '日一二三四五六'[new Date().getDay()];
  const NAMES = ['王', '陳', '林', '黃', '張', '李', '吳', '劉', '蔡', '楊'];

  /* ---------- 介面文字（就服六種語言，其他站只用中文；偽裝畫面本身固定用中文） ---------- */
  const TX = {
    work: ['認真工作', 'Work mode', 'Work mode', 'Mode kerja', 'Chế độ làm việc', 'โหมดทำงาน'],
    desc: ['畫面看起來像在處理公事，其實是在練題。隨機出題，整輪練完才會重複。', 'Your screen looks like office paperwork while you practise.', 'Mukhang papeles sa opisina ang screen habang nagre-review ka.', 'Layar terlihat seperti dokumen kantor saat Anda berlatih.', 'Màn hình trông như giấy tờ văn phòng trong khi bạn luyện tập.', 'หน้าจอดูเหมือนเอกสารในสำนักงานขณะที่คุณฝึกทำข้อสอบ'],
    style: ['選一種畫面', 'Choose a look', 'Pumili ng itsura', 'Pilih tampilan', 'Chọn giao diện', 'เลือกหน้าจอ'],
    src: ['題目來源', 'Questions', 'Mga tanong', 'Soal', 'Câu hỏi', 'คำถาม'],
    num: ['題數', 'How many', 'Ilan', 'Jumlah', 'Số câu', 'จำนวนข้อ'],
    con: ['全部觀念題', 'All concept questions', 'Lahat ng tanong sa konsepto', 'Semua soal konsep', 'Tất cả câu lý thuyết', 'ข้อแนวคิดทั้งหมด'],
    calc: ['計算題（每次換數字）', 'Calculations (new numbers each time)', 'Mga kalkulasyon', 'Soal hitungan', 'Câu tính toán', 'ข้อคำนวณ'],
    start: ['開始認真工作 ▶', 'Start ▶', 'Simulan ▶', 'Mulai ▶', 'Bắt đầu ▶', 'เริ่ม ▶'],
    boss: ['有人走過來時，點最上面那條的「<b>⟳</b>」，題目馬上換成填好的正常表單；再點一次就切回來。點「<b>✕</b>」離開。', 'Someone coming? Tap <b>⟳</b> at the top to hide the questions, and tap it again to return. Tap <b>✕</b> to leave.', 'May paparating? I-tap ang <b>⟳</b> sa itaas para itago ang mga tanong, at i-tap muli para bumalik. I-tap ang <b>✕</b> para umalis.', 'Ada yang datang? Ketuk <b>⟳</b> di atas untuk menyembunyikan soal, ketuk lagi untuk kembali. Ketuk <b>✕</b> untuk keluar.', 'Có người đến? Chạm <b>⟳</b> ở trên cùng để ẩn câu hỏi, chạm lần nữa để quay lại. Chạm <b>✕</b> để thoát.', 'มีคนเดินมา? แตะ <b>⟳</b> ด้านบนเพื่อซ่อนคำถาม แตะอีกครั้งเพื่อกลับมา แตะ <b>✕</b> เพื่อออก'],
  };
  const T = (k) => TX[k][X.LG.indexOf(X.lang()) + 1] || TX[k][0];
  const zh = () => X.lang() === 'zh';

  /* ---------- 六種樣式 ---------- */
  const STY = {
    insp: { n: () => W.form, d: '像公司內部系統的表單，題目是項目、選項是勾選欄', t: () => W.form + '｜' + W.sys },
    sheet: { n: () => '試算表', d: '題目在儲存格裡，下面有工作表分頁', t: () => W.file + '_' + md() + '.xlsx' },
    doc: { n: () => '會議紀錄', d: '白色文件頁，題目是案由、答案是決議', t: () => W.meet + '紀錄_' + md() + '.docx' },
    mail: { n: () => '信件收件匣', d: '題目是信件內文，選項是要回覆的內容', t: () => '收件匣 - 公司信箱', pro: 1 },
    todo: { n: () => '待辦清單', d: '題目是今天的工作，選項是子項目', t: () => '待辦事項', pro: 1 },
    gantt: { n: () => W.gantt, d: '題目是工作項目，旁邊有週進度條', t: () => W.gantt + '_' + md() + '.xlsx', pro: 1 },
  };
  const ICO = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><rect x="1" y="1" width="14" height="14" rx="2" fill="#fff" stroke="#888"/><path d="M1 5.5h14M1 10h14M5.5 1v14M10.5 1v14" stroke="#aaa"/></svg>');

  /* ---------- 額度、錯題、出題 ---------- */
  const used = () => { const o = lsGet('wk_day_' + C.P, {}); return o.d === X.day(0) ? o.n || 0 : 0; };
  const left = () => (X.pro() ? Infinity : Math.max(0, FREE - used()));
  const wkey = () => 'wk_wrong_' + C.P + '_all';
  const wrongIds = () => new Set(Object.keys(lsGet(wkey(), {})).concat(X.wrongs().map((x) => x.id)));
  const cust = () => (X.pro() ? lsGet('wk_custom', {}) : {});
  function calcs() { const con = new Set(X.items().map((x) => x.gen)), us = C.units && C.units(), out = []; Object.entries(UNITS).forEach(([k, u]) => { if (!us || us.includes(k)) u.gens.forEach((g) => { if (!con.has(g)) out.push({ id: 'g_' + g, unit: k, gen: g, calc: true }); }); }); return out; }
  function pool(src) { const a = X.here().filter((x) => !x.img), b = calcs(); /* 要看圖的題目放不進表單版面 */ return src === 'con' ? a : src === 'calc' ? b : a.concat(b).filter((x) => x.unit === src); }
  function sources() { const all = X.here().filter((x) => !x.img).concat(calcs()), ks = Object.keys(UNITS).filter((k) => all.some((x) => x.unit === k)); return [['con', T('con')], ['calc', T('calc')]].concat(ks.map((k) => [k, UNITS[k].name])).map(([k, n]) => [k, n, pool(k).length]).filter((x) => x[2]); }
  function take(src, n, wf) {
    const m = X.get('wkn', {}), c = (x) => m[x.id] || 0, L = X.shuf(pool(src)).sort((a, b) => c(a) - c(b)); // 先洗牌再依練過次數排，同次數的維持隨機
    if (!wf) return L.slice(0, n);
    const bad = wrongIds(); return L.filter((x) => bad.has(x.id)).concat(L.filter((x) => !bad.has(x.id))).slice(0, n);
  }
  function round(src) { const m = X.get('wkn', {}), a = pool(src).map((x) => m[x.id] || 0), lo = Math.min(...a); return `第 ${lo + 1} 輪：已練 ${a.filter((x) => x > lo).length}／${a.length} 題`; }
  // 統一成 { id, q, o:[選項], a:[正確的第幾個], why:[錯在哪], ex, multi, rec(對錯, 選錯的第幾個) }；開始時才產生，計算題每次換數字
  function make(x) {
    if (x.calc) { const q = makeQuestion(x.gen), f = q.formula || {}; return { id: x.id, q: q.stem, o: q.opts.map((y) => y.text), a: [q.opts.findIndex((y) => y.correct)], why: q.opts.map((y) => y.why), ex: [].concat(q.steps || []).join('；') + (f.mnemonic && f.mnemonic !== '—' ? '。口訣：' + f.mnemonic : ''), rec: (ok, k) => ttAnswer({ calcQ: q }, ok, ok ? undefined : (q.opts[k] || {}).type) }; }
    const v = X.view(x); return { id: x.id, q: v.q, multi: x.multi, o: v.o.map((y) => y.t), a: v.o.map((y, i) => (y.ok ? i : -1)).filter((i) => i >= 0), why: v.o.map((y) => y.why), ex: x.c.keep ? v.ex.replace(/\(([A-D])\)/g, (m, k) => `(${'ABCD'.indexOf(k) + 1})`) : v.ex, rec: (ok, k) => ttAnswer(x, ok, ok ? undefined : (v.o[k] || {}).type || C.miss) };
  }
  function mark(it) { // 額度、輪替次數、錯題（連續答對 2 次移出）、每週學習報告
    lsPut('wk_day_' + C.P, { d: X.day(0), n: used() + 1 });
    const m = X.get('wkn', {}); m[it.id] = (m[it.id] || 0) + 1; X.put('wkn', m);
    const w = lsGet(wkey(), {}); if (!it.res) w[it.id] = { s: 0, t: Date.now() }; else if (w[it.id] && ++w[it.id].s >= 2) delete w[it.id]; lsPut(wkey(), w);
    if (typeof stuLog === 'function') stuLog('w', it.res);
  }

  /* ---------- 入口頁 ---------- */
  function unlock(k, t) { X.ev('work-unlock' + (k ? '-' + k : ''), t || '認真工作贊助解鎖'); exit(true); location.href = '../oshb/#unlock-' + C.P + '-wk'; }
  function home() {
    if (WK) exit(true);
    X.leave(); setNav('work'); X.ev('work-open', '認真工作模式');
    const pro = X.pro(), p = X.get('wkpref', {}), cu = lsGet('wk_custom', {}), rest = left(), S = sources(), sty = STY[p.sty] && (pro || !STY[p.sty].pro) ? p.sty : 'insp', src = S.some((x) => x[0] === p.src) ? p.src : S[0][0], opt = ([k, n, c]) => `<option value="${k}" ${k === src ? 'selected' : ''}>${E(n)}（${c}）</option>`;
    const card = (k) => { const s = STY[k], lk = s.pro && !pro; return `<label class="wkpick${lk ? ' lock' : ''}" ${lk ? 'onclick="event.preventDefault();wkLock(\'style\')"' : ''}><input type="radio" name="wksty" value="${k}" ${k === sty ? 'checked' : ''} ${lk ? 'disabled' : ''}><span class="wkmini wkm-${k}"><i></i><i></i><i></i><i></i></span><b>${s.n()}</b>${s.pro ? `<span class="wklk">${lk ? '🔒 贊助會員' : '⭐ 贊助會員樣式'}</span>` : ''}${zh() ? `<small>${s.d}</small>` : ''}</label>`; };
    document.getElementById('app').innerHTML = `<div class="panel"><h1 style="margin-top:0">💼 ${T('work')}</h1><p class="sub">${T('desc')}</p>
    <h2>${T('style')}</h2><div class="wkpicks">${Object.keys(STY).map(card).join('')}</div>
    <div class="wkset"><label>${T('src')}<select id="wksrc" onchange="wkInfo()">${S.slice(0, 2).map(opt).join('')}<optgroup label="${zh() ? '只練一個單元' : '—'}">${S.slice(2).map(opt).join('')}</optgroup></select></label><label>${T('num')}<select id="wkn">${[10, 20, 50].map((n) => `<option ${n === (p.n || 20) ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
    <p id="wkprog" class="sub" style="margin:8px 0 0"></p>
    <label class="wkwf"><input type="checkbox" id="wkwf" ${pro && p.wf ? 'checked' : ''} ${pro ? '' : 'disabled'}> ❌ 錯題優先：先出你在這一站答錯過的題目（<b id="wkwn">0</b> 題）${pro ? '' : ' <button type="button" class="wklink" onclick="wkLock(\'wrong\')">🔒 贊助會員</button>'}</label>
    <div class="wktip">🙈 ${zh() ? '<b>老闆鍵</b>：' : ''}${T('boss')}</div>
    <p style="margin:12px 0 0">${pro ? '✅ 已解鎖：不限題數。' : `免費每天 ${FREE} 題，今天還剩 <b>${rest}</b> 題；贊助解鎖後不限題數。`}</p>
    <div class="row">${rest ? `<button class="btn pri" onclick="wkStart()">${T('start')}</button>` : '<button class="btn pri" onclick="wkLock()">🔓 贊助解鎖</button>'}<button class="btn" onclick="stuReport('work')">📊 本週學習報告</button><button class="btn ghost" onclick="go('home')">${X.T('home')}</button></div>
    <details class="wkcus" ${pro ? 'open' : ''}><summary>🎨 換成你公司的樣子${pro ? '' : '（贊助會員）'}</summary><p class="sub">表單上的公司、人員、區域改成你自己的，全系列小家教共用這組設定。</p>
    <div class="wkcf">${[['wkco', '公司名稱', 'co', 20, '例：平安股份有限公司'], ['wkwho', '人員姓名', 'who', 10, '例：陳○○'], ['wkarea', '區域或單位', 'area', 16, '例：二期工區 3F']].map(([i, n, k, m, h]) => `<label>${n}<input id="${i}" maxlength="${m}" placeholder="${h}" value="${X.esc(cu[k] || '')}" ${pro ? '' : 'disabled'}></label>`).join('')}</div>${pro ? '' : '<button class="btn" style="margin-top:10px" onclick="wkLock(\'custom\')">🔓 贊助解鎖</button>'}</details>
    <p class="sub" style="margin:14px 0 0">電腦快速鍵：1～4 作答、Enter 下一題、Esc 老闆鍵；連點兩下最上面那一條也可以。題目和觀念題庫相同。${C.note || '作者自編練習題，不是官方題庫。'}</p></div>` + X.tail();
    info(); scrollTo(0, 0);
  }
  function info() { const s = $id('wksrc').value, bad = wrongIds(); $id('wkprog').textContent = '🔁 ' + round(s); $id('wkwn').textContent = pool(s).filter((x) => bad.has(x.id)).length; }

  /* ---------- 開始、作答、老闆鍵、離開 ---------- */
  function start() {
    const f = $id('wksrc'), p = f ? { sty: (document.querySelector('input[name=wksty]:checked') || {}).value || 'insp', src: f.value, n: +$id('wkn').value || 20, wf: X.pro() && $id('wkwf').checked } : X.get('wkpref', {});
    if (f) X.put('wkpref', p);
    if (f && X.pro()) { const c = { co: $id('wkco').value.trim(), who: $id('wkwho').value.trim(), area: $id('wkarea').value.trim() }; lsPut('wk_custom', c); if (c.co || c.who || c.area) X.ev('work-custom', '認真工作自訂偽裝'); }
    if (!left()) return unlock();
    if (p.wf) X.ev('work-wrong-first', '認真工作錯題優先');
    const c = cust(), old = WK, ico = document.querySelector('link[rel~=icon]');
    WK = { sty: p.sty, src: p.src, list: take(p.src, Math.min(p.n, left()), p.wf).map(make), i: 0, pick: [], rev: false, n: 0, ok: 0, blank: false, menu: false, co: E(c.co), who: c.who ? E(c.who) : rnd(NAMES) + '○○', fake: fake(), title: old ? old.title : document.title, ico: old ? old.ico : ico && ico.getAttribute('href') };
    if (!$id('wk')) { document.body.insertAdjacentHTML('beforeend', '<div id="wk" role="dialog" aria-label="認真工作模式"></div>'); document.addEventListener('keydown', key, true); }
    document.title = STY[p.sty].t(); (ico || document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'icon' }))).setAttribute('href', ICO);
    document.documentElement.classList.add('wkon'); X.ev('work-start-' + p.sty, '認真工作開始：' + STY[p.sty].n()); draw(); $id('wk').scrollTop = 0;
  }
  function exit(silent) {
    if (!WK) return; document.removeEventListener('keydown', key, true); $id('wk').remove(); document.documentElement.classList.remove('wkon');
    document.title = WK.title; const l = document.querySelector('link[rel~=icon]'); if (l) { if (WK.ico) l.setAttribute('href', WK.ico); else l.remove(); }
    WK = null; if (!silent) { X.ev('work-exit', '認真工作離開'); go('home'); }
  }
  function boss() { if (!WK) return; WK.blank = !WK.blank; WK.menu = false; if (WK.blank) { WK.fake = fake(); WK.top = $id('wk').scrollTop; X.ev('work-boss', '老闆鍵'); } draw(); $id('wk').scrollTop = WK.blank ? 0 : WK.top || 0; }
  function key(e) {
    e.stopPropagation(); // 底下原本頁面的數字鍵作答不要跟著動
    if (e.key === 'Escape') { e.preventDefault(); return boss(); }
    const it = WK.list[WK.i]; if (WK.blank || !it) return;
    if (/^[1-4]$/.test(e.key) && !WK.rev) { e.preventDefault(); pick(+e.key - 1); }
    if (e.key === 'Enter') { e.preventDefault(); if (WK.rev) next(); else if (it.multi) ok(); }
  }
  function pick(k) { const it = WK.list[WK.i]; if (WK.rev || !it || !it.o[k]) return; if (!it.multi) { WK.pick = [k]; return ok(); } WK.pick = WK.pick.includes(k) ? WK.pick.filter((x) => x !== k) : WK.pick.concat(k); draw(); }
  function ok() {
    const it = WK.list[WK.i]; if (!it || WK.rev || !WK.pick.length) return;
    it.pk = WK.pick.slice().sort(); it.res = it.pk.join() === it.a.join(); WK.rev = true; WK.n++; if (it.res) WK.ok++;
    it.rec(it.res, it.pk.find((k) => !it.a.includes(k))); mark(it); draw();
    const b = document.querySelector('#wk .wknext'); if (b) b.scrollIntoView({ block: 'nearest' });
  }
  function next() {
    if (!WK.rev) return; WK.i++; WK.pick = []; WK.rev = false;
    if (WK.i >= WK.list.length) { WK.end = true; X.ev('work-end', '認真工作完成'); if (!left()) X.ev('work-quota', '認真工作免費題數用完'); }
    draw(); const c = document.querySelector('#wk .wkcur,#wk .wkendm'); if (c) c.scrollIntoView({ block: c.offsetHeight > innerHeight - 160 ? 'start' : 'center' });
  }
  function save() { const t = $id('wktoast'); if (!t) return; t.textContent = '已暫存 ' + new Date().toTimeString().slice(0, 5); t.style.opacity = 1; setTimeout(() => { t.style.opacity = 0; }, 1500); }

  /* ---------- 假資料：每次按老闆鍵重新產生 ---------- */
  function fake() {
    const bad = Math.random() < 0.7 ? 1 + Math.floor(Math.random() * 2) : 0, c = cust();
    return { area: c.area ? E(c.area) : rnd(W.area), no: W.no + (10 + Math.floor(Math.random() * 40)), room: rnd(['三樓會議室', '一樓會議室', '第二會議室', '視訊會議']), hr: rnd(['09:30', '10:00', '13:30', '14:00', '15:00']), job: X.shuf(W.job), rows: X.shuf(X.shuf(W.pool).slice(0, 8 + Math.floor(Math.random() * 4)).map((r, i) => ({ k: r[0], ok: i >= bad, note: i >= bad ? r[1] : r[2] }))) };
  }

  /* ---------- 各樣式共用的一列 ---------- */
  const rows = () => { const s = Math.max(0, WK.i - 3); return WK.list.slice(s, WK.i + 1).map((it, j) => [it, s + j]); }; // 只留最近 3 題，畫面不會越來越長
  const cur = (i) => (i === WK.i ? 'wkcur' : '');
  const rev = (i) => i < WK.i || WK.rev;
  const opts = (it, i, mk) => it.o.map((t, k) => { const on = (i === WK.i ? WK.pick : it.pk || []).includes(k), r = rev(i); return mk(E(t), k, on, `class="wkopt ${r ? (it.a.includes(k) ? 'ok' : on ? 'ng' : '') : 'on'}" ${r ? '' : `role="button" onclick="wkPick(${k})"`}`); }).join('');
  const box = (on) => `<span class="wkbox">${on ? '✔' : ''}</span>`;
  const judge = (good) => `<span class="${good ? 'wkok' : 'wkng'}">${W.res[good ? 0 : 1]}</span>`;
  const res = (it, i) => (rev(i) ? judge(it.res) : '');
  const nos = (it) => it.a.map((x) => `(${x + 1})`).join('、');
  const note = (it, i) => (rev(i) ? `<div class="wkex">${it.res ? '' : `<b>應為 ${nos(it)}</b>。${it.pk.filter((k) => !it.a.includes(k) && it.why[k]).map((k) => `(${k + 1}) ${E(it.why[k])}`).join('　')}<br>`}${E(it.ex)}</div>` : '');
  const act = (it, i, t) => (i !== WK.i ? '' : WK.rev ? `<button class="wkb wknext" onclick="wkNext()">${zh() ? `下一${t || '項'} ›` : X.T('next')}</button>` : it.multi ? `<button class="wkb" onclick="wkOk()" ${WK.pick.length ? '' : 'disabled'}>${zh() ? '確認' : X.T('check')}</button> <span class="wkg">可勾選多項</span>` : '');
  const endMsg = () => (WK.end ? `<div class="wkendm">本批 ${WK.list.length} 項已完成：${W.res[0]} ${WK.ok}／${WK.n}　<span class="wkg">${round(WK.src)}</span><br>${left() ? '<button class="wkb" onclick="wkStart()">再開一批</button>' : '今天的免費額度用完了，明天會恢復　<button class="wkb" onclick="wkLock()">贊助解鎖</button>'} <button class="wkb" onclick="wkExit()">關閉</button></div>` : '');
  const icons = '<span class="wkic"><span class="wkmn" role="button" aria-label="重新整理" onclick="wkBoss()">⟳</span><span class="wkmn" role="button" aria-label="關閉" onclick="wkExit()">✕</span></span>';
  const bar = (t) => `<div class="wkbar" id="wkhd"><span class="wkbt">${t}</span>${icons}</div>`;
  const menuBar = (L) => `<div class="wkbar" id="wkhd"><span class="wkbt"><span class="wkmn" role="button" onclick="wkMenu()">檔案</span>${L.map((x) => `<span>${x}</span>`).join('')}</span>${icons}${WK.menu ? '<div class="wkdrop"><div onclick="wkMenu();wkSave()">儲存</div><div onclick="wkExit()">關閉</div></div>' : ''}</div>`;
  const TOAST = '<div id="wktoast" class="wktoast"></div>';
  const tabs = (a, r) => `<div class="wktabs">${a.map((x, i) => `<span class="${i ? '' : 'on'}">${x}</span>`).join('')}<span class="wkg wkr">${r}</span></div>`;

  const DRAW = {
    insp() {
      const F = WK.fake, b = WK.blank, f = W.f, body = b ? F.rows.map((r, i) => `<tr><td>${i + 1}</td><td>${r.k}<div class="wkg">${box(r.ok)}${W.res[0]}　${box(!r.ok)}${W.res[1]}</div></td><td>${r.ok ? '' : '<span class="wkng">註</span> '}${r.note}</td></tr>`).join('')
        : rows().map(([it, i]) => `<tr class="${cur(i)}"><td>${i + 1}</td><td><b>${E(it.q)}</b>${opts(it, i, (t, k, on, at) => `<div ${at}>${box(on)}${t}</div>`)}${note(it, i)}${act(it, i)}</td><td>${res(it, i)}</td></tr>`).join('');
      return `${bar(`☰ ${WK.co || W.sys}<span class="wkg wkhide">　${W.crumb}</span>`)}<div class="wkpaper"><h2>${WK.co ? WK.co + '<br>' : ''}${W.form}</h2><table class="wkmeta"><tr><td>${f[0]}</td><td>${roc()}</td><td>編號</td><td>${F.no}</td></tr><tr><td>${f[1]}</td><td>${F.area}</td><td>${f[2]}</td><td>${WK.who}</td></tr></table>
      <table class="wkt"><thead><tr><th style="width:44px">項次</th><th>${f[3]}</th><th style="width:${b ? '38%' : '58px'}">${b ? '備註' : '判定'}</th></tr></thead><tbody>${body}</tbody></table>${b ? '' : endMsg()}<div class="wkfoot"><span>已填寫 ${b ? F.rows.length : WK.n} 項・${W.res[0]} ${b ? F.rows.filter((r) => r.ok).length : WK.ok} 項</span><span class="wkr"><button class="wkb" onclick="wkSave()">暫存</button> <button class="wkb" onclick="wkExit()">關閉</button></span></div></div>${TOAST}`;
    },
    sheet() {
      let n = 1; const F = WK.fake, b = WK.blank, line = (c, cls) => `<tr class="${cls || ''}"><th>${n++}</th>${c}</tr>`, td = (...a) => a.map((x) => `<td>${x}</td>`).join('');
      let h = line(td('<b>項次</b>', '<b>項目</b>', `<b>${b ? '備註' : '判定'}</b>`), 'wkhrow');
      if (b) F.rows.forEach((r, i) => { h += line(td(i + 1, r.k, `${judge(r.ok)}　${r.note}`)); });
      else rows().forEach(([it, i]) => { h += line(td(i + 1, `<b>${E(it.q)}</b>`, res(it, i)), cur(i)); opts(it, i, (t, k, on, at) => { h += line(`<td class="wkg">(${k + 1})</td><td ${at}>${box(on)}${t}</td><td></td>`, cur(i)); return ''; }); const x = note(it, i) + act(it, i); if (x) h += line(`<td></td><td colspan="2">${x}</td>`, cur(i)); });
      for (let k = 0; k < 6; k++) h += line(td('', '', ''));
      const it = WK.list[WK.i];
      return `${menuBar(['常用', '插入', '公式', '資料', '檢視'])}<div class="wkrib"><b>B</b>　<i>I</i>　<u>U</u>　｜　Σ 自動加總　％　,　.00　｜　條件式格式設定</div><div class="wkfx"><span>${b || !it ? 'C12' : 'B2'}</span><i>fx</i><div>${b || !it ? `=COUNTIF(C2:C${F.rows.length + 1},"${W.res[0]}*")` : E(it.q)}</div></div><div class="wkgrid"><table><thead><tr><th></th><th>A</th><th>B</th><th>C</th></tr></thead><tbody>${h}</tbody></table>${b ? '' : endMsg()}</div>${tabs(W.tabs, `計數：${b ? F.rows.length : WK.n}`)}${TOAST}`;
    },
    doc() {
      const F = WK.fake, b = WK.blank, h = b ? F.rows.slice(0, 5).map((r, i) => `<p><b>案由${'一二三四五'[i]}：</b>「${r.k}」辦理情形，提請討論。</p><p class="wkind">說明：${r.note}。</p><p class="wkind"><b>決議：</b>${r.ok ? '洽悉，依現行作法持續辦理。' : '請承辦單位於下次會議前完成並回報。'}</p>`).join('')
        : rows().map(([it, i]) => `<div class="${cur(i)}"><p><b>案由 ${i + 1}：</b>${E(it.q)}</p><p class="wkind">說明：</p>${opts(it, i, (t, k, on, at) => `<p ${at.replace('class="', 'class="wkind ')}>(${k + 1}) ${t}${on ? ' ◀' : ''}</p>`)}${rev(i) ? `<p class="wkind"><b>決議：</b>採第 ${nos(it)} 案。${res(it, i)}</p>` : ''}<div class="wkind">${note(it, i)}${act(it, i, '案')}</div></div>`).join('');
      return `${menuBar(['常用', '插入', '版面配置', '校閱'])}<div class="wkrib">新細明體 ▾　12 ▾　｜　<b>B</b>　<i>I</i>　<u>U</u>　｜　標題 1　標題 2　內文</div><div class="wkdesk"><div class="wkpage"><h2>${WK.co || '○○股份有限公司'}<br>${W.meet}紀錄</h2><p class="wkg">時間：${roc()}（${wd()}）${F.hr}　地點：${F.room}　主席：${W.chair}　紀錄：${WK.who}</p><p><b>壹、主席致詞：</b>略。</p><p><b>貳、討論事項</b></p>${h}${b ? '' : endMsg()}</div></div>${tabs(['第 1 頁，共 3 頁'], '中文（台灣）')}${TOAST}`;
    },
    mail() {
      const F = WK.fake, b = WK.blank, fr = (i) => W.from[i % W.from.length], h = b ? F.rows.map((r, i) => `<div class="wkml ${i < 2 ? 'un' : ''}"><b>${fr(i)}</b><em>${pad(16 - i)}:${pad((i * 17 + 8) % 60)}</em><span>${r.ok ? '' : '【請補正】'}${r.k}辦理情形回報</span><small>${r.note}</small></div>`).join('')
        : rows().map(([it, i]) => (i !== WK.i ? `<div class="wkml"><b>${fr(i)}</b><em>已回覆</em><span>RE: ${E(it.q)}</span><small>${res(it, i)}</small></div>` : `<div class="wkcur"><div class="wkmh"><b>請協助確認第 ${i + 1} 項</b><div class="wkg">寄件者：${fr(i)}　收件者：${WK.who}　${roc()}</div></div><div class="wkmb"><p>${WK.who} 您好：</p><p><b>${E(it.q)}</b></p><p>請回覆下列哪一項：</p>${opts(it, i, (t, k, on, at) => `<div ${at}>${box(on)}(${k + 1}) ${t}</div>`)}${rev(i) ? `<p class="wkq">已回覆：採 ${nos(it)}　${res(it, i)}</p>` : ''}${note(it, i)}${act(it, i, '封')}<p class="wkg">${fr(i)} 敬上</p></div></div>`)).join('');
      return `${bar(`✉ ${WK.co || '公司'}信箱`)}<div class="wkrib"><b>收件匣（${b ? F.rows.length : WK.list.length - WK.i}）</b>　寄件備份　草稿　封存</div>${h}${b ? '' : endMsg()}${TOAST}`;
    },
    todo() {
      const F = WK.fake, b = WK.blank, ck = (d) => `<span class="wkck">${d ? '✓' : ''}</span>`, h = b ? F.rows.map((r, i) => `<div class="wktd ${i % 3 ? '' : 'done'}">${ck(!(i % 3))}<div><b>${r.ok ? '確認' : '追蹤補正'}：${r.k}</b><small>${r.note}</small></div><em>${i % 3 ? '今天' : '完成'}</em></div>`).join('')
        : rows().map(([it, i]) => `<div class="wktd ${cur(i)} ${i < WK.i ? 'done' : ''}">${ck(i < WK.i)}<div><b>${E(it.q)}</b>${opts(it, i, (t, k, on, at) => `<div ${at}>${box(on)}${t}</div>`)}${rev(i) ? `<small>${res(it, i)}</small>` : ''}${note(it, i)}${act(it, i, '件')}</div><em>${i < WK.i ? '完成' : '今天'}</em></div>`).join('');
      return `${bar('☑ 待辦事項')}<div class="wktdh"><b>今天</b><span class="wkg">${roc()}（${wd()}）・${WK.who}・${F.area}</span></div><div class="wktdl">${h}${b ? '' : endMsg()}<div class="wktd">${ck(0)}<div class="wkg">＋ 新增工作</div></div></div>${TOAST}`;
    },
    gantt() {
      const F = WK.fake, b = WK.blank, g = (s, e, p, c) => `<div class="wkgt">${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<i class="${i >= s && i <= e ? 'on ' + (c || '') : ''}"></i>`).join('')}</div>${p == null ? '' : `<small>${p}%</small>`}`;
      const h = b ? F.rows.map((r, i) => { const s = (i * 2) % 6; return `<tr><td>${i + 1}</td><td>${F.job[i % F.job.length]}<div class="wkg">${rnd(NAMES)}○○</div></td><td>${g(s, Math.min(7, s + 1 + (i % 3)), r.ok ? 100 : 60 + (i * 7) % 35, r.ok ? '' : 'late')}</td></tr>`; }).join('')
        : rows().map(([it, i]) => { const s = i % 6; return `<tr class="${cur(i)}"><td>${i + 1}</td><td><b>${E(it.q)}</b>${opts(it, i, (t, k, on, at) => `<div ${at}>${box(on)}${t}</div>`)}${note(it, i)}${act(it, i)}</td><td>${g(s, Math.min(7, s + 2), i < WK.i ? 100 : WK.rev ? 80 : 30, rev(i) && !it.res ? 'late' : '')}<div>${res(it, i)}</div></td></tr>`; }).join('');
      return `${bar(`▤ ${WK.co ? WK.co + '・' : ''}${W.gantt}`)}<div class="wkrib">${F.area}　｜　負責人：${WK.who}　｜　更新：${roc()}</div><div class="wkgrid wkgan"><table><thead><tr><th style="width:36px">項次</th><th>工作項目</th><th style="width:30%">第 1～8 週</th></tr></thead><tbody>${h}</tbody></table>${b ? '' : endMsg()}</div>${tabs(['進度表', '人力', '附件'], '就緒')}${TOAST}`;
    },
  };
  function draw() { const o = $id('wk'); o.className = 'wk-' + WK.sty; o.innerHTML = DRAW[WK.sty](); $id('wkhd').ondblclick = (e) => { if (!e.target.closest('.wkmn')) boss(); }; }

  const CSS = `html.wkon,html.wkon body{overflow:hidden}
.wkpicks{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px}.wkpick{position:relative;display:flex;flex-direction:column;gap:4px;border:2px solid var(--line);border-radius:12px;padding:10px;cursor:pointer;background:var(--card)}.wkpick:has(input:checked){border-color:var(--ink);background:var(--hi2)}.wkpick:has(input:focus-visible){outline:3px solid var(--blue);outline-offset:2px}.wkpick input{position:absolute;opacity:0}.wkpick small{color:var(--mute);font-size:13px;line-height:1.5}.wkpick .wklk{font-size:13px;color:var(--warnfg);font-weight:700}
.wkmini{display:block;height:56px;border:1px solid #ccc;border-radius:4px;background:var(--card);overflow:hidden}.wkmini i{display:block;height:8px;margin:5px 8px 0;background:#e3e3e3}.wkm-insp{background:#e9ecef}.wkm-insp i{background:var(--card)}.wkm-insp i:first-child{margin:0;height:12px;background:#3d4752}.wkm-sheet{background:repeating-linear-gradient(90deg,#fff 0 30px,#ddd 30px 31px)}.wkm-sheet i{background:#cfcfcf;height:1px;margin:10px 0 0}.wkm-doc{background:#e6e6e6}.wkm-doc i{background:var(--card);margin:0 18px;height:16px}.wkm-mail i:first-child{background:#2b5797;height:12px;margin:0}.wkm-todo i{margin-left:26px;position:relative}.wkm-todo i::before{content:'';position:absolute;left:-18px;top:-1px;width:9px;height:9px;border:1px solid #999;border-radius:50%}.wkm-gantt i{background:#5b8def}.wkm-gantt i:nth-child(1){margin-left:10%;width:40%}.wkm-gantt i:nth-child(2){margin-left:30%;width:35%}.wkm-gantt i:nth-child(3){margin-left:50%;width:30%;background:#e8a33d}.wkm-gantt i:nth-child(4){margin-left:20%;width:60%}
.wkset{display:flex;gap:10px;margin-top:16px}.wkset label{font-size:14px;font-weight:700;flex:1;min-width:0}.wkset label+label{flex:0 0 84px}.wkset select,.wkcf input{display:block;width:100%;min-height:44px;box-sizing:border-box;font:inherit;font-size:16px;font-weight:400;padding:8px;border:1px solid #aab3c5;border-radius:10px;background:var(--card);color:inherit}
.wkwf{display:block;margin-top:10px;padding:6px 0}.wkwf input{width:20px;height:20px;vertical-align:-4px}.wklink{font:inherit;font-weight:700;border:0;background:none;color:var(--warnfg);text-decoration:underline;padding:8px 4px;cursor:pointer}.wktip{margin-top:12px;background:var(--bluebg);border-radius:10px;padding:12px}.wkcus{margin-top:16px;border-top:1px solid var(--line);padding-top:12px}.wkcus summary{cursor:pointer;font-weight:700}.wkcf{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}.wkcf label{font-size:14px}
/* 認真工作模式是「永遠淺色」的電腦桌面模擬，不跟著深色模式走。
   這裡就地把主題變數釘成淺色值，裡面所有吃 var(--card) 等等的規則就不會在深色下翻黑底配黑字。 */
#wk{--card:#fff;--sub:#f5f7fa;--line:#d9dde3;--mute:#666;--ink:#222;--ok:#1f8a4c;--ng:#c0392b;--hi2:#fff4cc;--warnfg:#8a5a00;--blue:#2459c7;--bluebg:#eaf0fc;position:fixed;inset:0;z-index:2147483000;overflow:auto;background:var(--card);color:#222;font:14px/1.6 "Microsoft JhengHei","PingFang TC","Noto Sans TC",sans-serif;-webkit-text-size-adjust:100%}#wk *{box-sizing:border-box}#wk table{border-collapse:collapse;width:100%}#wk td,#wk th{overflow-wrap:anywhere}#wk .wkg{color:var(--mute)}#wk .wkr{margin-left:auto}#wk .wkok{color:var(--ok)}#wk .wkng{color:#b42318}
#wk .wkb{font:inherit;background:#f4f4f4;border:1px solid #aaa;border-radius:3px;min-height:36px;padding:4px 14px;margin:4px 0;cursor:pointer;color:#222;white-space:nowrap}#wk .wkb:disabled{opacity:.5}#wk .wknext{scroll-margin-bottom:56px}
#wk .wkbox{display:inline-block;width:16px;height:16px;border:1px solid #777;margin-right:7px;vertical-align:-3px;font-size:12px;line-height:14px;text-align:center;overflow:hidden;background:var(--card);color:#222}#wk .wkopt{padding:8px 0;text-align:left}#wk .wkopt.on{cursor:pointer}#wk .wkopt.ok{color:var(--ok);font-weight:700}#wk .wkopt.ng{color:#b42318;text-decoration:line-through}#wk .wkex{margin:4px 0;padding:6px 8px;background:#f5f5f5;border-left:3px solid #bbb;font-size:13px;color:#444}#wk .wkendm{margin:12px;padding:10px;border:1px dashed #999;background:#fafafa}
#wk .wkbar{position:sticky;top:0;z-index:3;display:flex;align-items:center;gap:8px;min-height:44px;padding:0 4px 0 12px;background:#f3f3f3;border-bottom:1px solid #d6d6d6;user-select:none}#wk .wkbt{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#wk .wkbt>span:not(.wkg){margin-right:14px}#wk .wkic{flex:none}#wk .wkmn{cursor:pointer}#wk .wkic .wkmn{display:inline-block;min-width:44px;line-height:44px;text-align:center;font-size:18px}
#wk .wkdrop{position:absolute;top:42px;left:8px;background:var(--card);border:1px solid #bbb;box-shadow:0 2px 6px #0002;min-width:130px}#wk .wkdrop div{padding:10px 14px;cursor:pointer}#wk .wktoast{position:fixed;right:14px;bottom:44px;background:#333;color:#fff;padding:5px 12px;opacity:0;transition:opacity .3s;pointer-events:none}
#wk.wk-insp{background:#e9ecef}#wk.wk-insp .wkbar{background:#3d4752;color:#eee;border:0}#wk.wk-insp .wkbar .wkg{color:#b8c0c8}#wk .wkpaper{max-width:980px;margin:14px auto;background:var(--card);border:1px solid #d0d4d8;padding:16px}#wk h2{font-size:17px;text-align:center;margin:0 0 10px;color:inherit}#wk .wkmeta td,#wk .wkt td,#wk .wkt th{border:1px solid #c8c8c8;padding:5px 6px;vertical-align:top;font-weight:normal}#wk .wkt td b{font-weight:600}#wk .wkmeta td:nth-child(odd){background:#f3f5f7;white-space:nowrap;width:1%}#wk .wkt{margin-top:10px;table-layout:fixed}#wk .wkt th{background:#e9edf1}#wk .wkfoot{display:flex;gap:8px;align-items:center;margin-top:10px;font-size:13px;color:var(--mute)}#wk tr.wkcur td,#wk .wkpage .wkcur,#wk .wktd.wkcur{background:#fffef3}
#wk .wkrib{padding:7px 12px;border-bottom:1px solid #ddd;color:var(--mute);font-size:13px;white-space:nowrap;overflow:hidden}#wk .wkfx{display:flex;align-items:center;border-bottom:1px solid #ccc;font-size:13px}#wk .wkfx span{width:56px;padding:4px 6px;border-right:1px solid #ccc}#wk .wkfx i{padding:0 8px;color:#888;border-right:1px solid #ccc}#wk .wkfx div{padding:4px 8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1;min-width:0}
#wk .wkgrid{padding-bottom:40px}#wk .wkgrid th{background:#f0f0f0;border:1px solid #d4d4d4;font-weight:normal;color:var(--mute);padding:2px 4px;font-size:12px}#wk .wkgrid tbody th{width:28px}#wk .wkgrid td{border:1px solid #e1e1e1;padding:4px 6px;vertical-align:top;height:26px}#wk .wkgrid td.wkopt,#wk .wkgrid td.wkg{padding:9px 6px}#wk .wkgrid td:nth-child(2){width:44px}#wk .wkgrid:not(.wkgan) td:nth-child(4){width:30%;min-width:64px}#wk .wkgrid tr.wkhrow td{background:#f7f7f7}#wk .wkgan td:nth-child(2){width:auto}#wk .wkgan table{table-layout:fixed}
#wk .wktabs{position:fixed;left:0;right:0;bottom:0;display:flex;align-items:center;background:#f3f3f3;border-top:1px solid #ccc;padding:3px 10px;font-size:12px;white-space:nowrap}#wk .wktabs span{padding:2px 10px}#wk .wktabs .on{background:var(--card);border:1px solid #ccc;border-top:0}
#wk .wkdesk{background:#e6e6e6;padding:18px 8px 60px;min-height:calc(100vh - 80px)}#wk .wkpage{max-width:760px;margin:0 auto;background:var(--card);box-shadow:0 1px 4px #0003;padding:44px 52px;font-family:"PMingLiU","新細明體","Noto Serif TC",serif;font-size:15px}#wk .wkpage p{margin:5px 0}#wk .wkind{padding-left:2em!important}
#wk .wkml{display:grid;grid-template-columns:1fr auto;gap:2px 10px;padding:9px 12px;border-bottom:1px solid #eee;color:var(--mute)}#wk .wkml span,#wk .wkml small{grid-column:1/-1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#wk .wkml small{color:#777}#wk .wkml em,#wk .wktd em{font-style:normal;font-size:12px;color:#777}#wk .wkml.un b,#wk .wkml.un span{color:var(--ink);font-weight:700}#wk .wkmh,#wk .wkmb{padding:10px 14px;border-bottom:1px solid #eee}#wk .wkmb p{margin:6px 0}#wk .wkq{border-left:3px solid #ccc;padding-left:8px}
#wk .wktdh{padding:14px 16px 6px;font-size:18px}#wk .wktdh span{font-size:13px;margin-left:10px}#wk .wktdl{padding:0 10px 40px}#wk .wktd{display:flex;gap:8px;padding:10px 6px;border-bottom:1px solid #eee}#wk .wktd>div{flex:1;min-width:0}#wk .wktd>em{flex:none}#wk .wktd small{display:block;color:#777}#wk .wktd.done b{color:#777;text-decoration:line-through}#wk .wkck{flex:none;width:20px;height:20px;border:2px solid #888;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:12px;color:#fff;margin-top:2px}#wk .wktd.done .wkck{background:#2b7de9;border-color:#2b7de9}
#wk .wkgt{display:grid;grid-template-columns:repeat(8,1fr);gap:1px;margin-top:4px}#wk .wkgt i{height:13px;background:#eee}#wk .wkgt i.on{background:#5b8def}#wk .wkgt i.late{background:#e8a33d}
@media(max-width:600px){.wkpick small{display:none}#wk .wkpaper{margin:0;border:0;padding:10px}#wk .wkpage{padding:22px 16px}#wk .wkind{padding-left:1em!important}#wk .wkhide{display:none}}`;

  function init(x) {
    X = x; C = x.C; W = C.work; document.head.insertAdjacentHTML('beforeend', `<style>${CSS}</style>`);
    Object.assign(window, { wkHome: home, wkInfo: info, wkStart: start, wkExit: () => exit(), wkBoss: boss, wkPick: pick, wkOk: ok, wkNext: next, wkSave: save, wkMenu: () => { WK.menu = !WK.menu; draw(); }, wkLock: (k) => unlock(k, { style: '認真工作樣式解鎖', wrong: '認真工作錯題優先解鎖', custom: '認真工作自訂偽裝解鎖' }[k]) });
  }
  return { init, T, clear: () => { try { localStorage.removeItem(wkey()); } catch (e) { } } };
})();
