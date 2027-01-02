/* 陪考小家教・共用模組（作業環境監測、就業服務、空水廢毒、淨零碳）
 * 用法：主程式之後載入 law.js、stat.js、work.js、social.js、core.js，再呼叫 TT.init({ 設定 })；主程式不用改，這裡用「包住原函式」的方式接上。
 *   P      localStorage 與 GoatCounter 前綴      name  站名
 *   bank   () => [[單元代號, 考點代號, 題目陣列]]，題目：{ q, a, d:[[文字,錯因,說明]], ex } 或複選 { q, m:[[文字,對錯,錯因,說明]], ex }
 *   units  () => 目前選的證照包含的單元代號（沒有分證照就不用給）
 *   work   認真工作模式的偽裝內容（說明見 work.js；沒給就不啟用）
 *   social 考考朋友圖卡、出考卷・同學挑戰的設定（說明見 social.js；沒給就不啟用）
 *   sleep  睡前故事 { name 標題站名, intro 說明 }；故事放 <站>/stories.js、配音放 <站>/sleep/<id>/<段>.mp3，播放程式共用 pe/sleep.js（沒給就不啟用）
 *   exam、grp  及格預測、弱點心智圖、考前衝刺計畫的設定（說明見 stat.js；沒給 exam 就不啟用）
 *   note   題庫頁的來源說明（沒給就寫「作者自編練習題，不是官方題庫」）
 *   tr     (單元, 第幾題) => 翻譯（就服多語系）    src  (q) => 這一題的中文題目（用來對題號）    miss  複選漏選的錯因代號
 * 功能：觀念題庫（依序／隨機／背誦／搜尋）、今日該複習、我的錯題、收藏、筆記、熟悉度、口訣閃卡、先答一題、法規依據卡、加到主畫面、每天提醒
 * 紀錄：<P>_bk {題號:[次數,答對,最近答錯]}、<P>_srs、<P>_fav、<P>_note、<P>_fc、<P>_srsq、<P>_recite（sync.js 會自動同步）
 * 額度：今日該複習免費每天 3 題、睡前故事前 3 篇免費，贊助不限；其他免費。
 * 換官方題庫時：把 bank 改成回傳官方題目即可，其他不用動。
 */
(function () {
  const GAP = [1, 3, 7, 14, 30], SRS_FREE = 3, NUM = 'ABCDEF';
  let C = null, ITEMS = null, BY = {}, QZ = null, FC = null, TRY = null, PWA = null;
  const app = () => document.getElementById('app');
  const get = (k, d) => { try { const v = localStorage.getItem(C.P + '_' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(C.P + '_' + k, JSON.stringify(v)); } catch (e) { } };
  const ev = (k, t) => { try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: C.P + '-' + k, title: t || k, event: true }); } catch (e) { } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const txt = (s) => String(s || '').replace(/<[^>]+>/g, '');
  const shuf = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const day = (o) => new Date(Date.now() + 8 * 36e5 + (o || 0) * 864e5).toISOString().slice(0, 10);
  const pro = () => { try { return localStorage.getItem('pe_pro') === '1'; } catch (e) { return false; } };
  const hash = (s) => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return 'q' + (h >>> 0).toString(36); };
  const tail = () => sponsor() + foot();
  const ST = () => window.TTStat && C.exam; // 分析模組（stat.js）有沒有啟用
  const WK = () => window.TTWork && C.work; // 情境模組（work.js）有沒有啟用
  const SO = () => window.TTSoc && C.social; // 社群模組（social.js）有沒有啟用
  const SP = () => !!C.sleep; // 睡前故事有沒有啟用
  const uname = (k) => (UNITS[k] ? UNITS[k].icon + ' ' + UNITS[k].name : k);

  /* ---------- 介面文字（就服有六種語言，其他站只用中文） ---------- */
  const LG = ['en', 'fil', 'id', 'vi', 'th'];
  const TX = {
    review: ['今日該複習', 'Review today', 'Repasuhin ngayon', 'Ulangan hari ini', 'Ôn tập hôm nay', 'ทบทวนวันนี้'],
    wrong: ['我的錯題', 'My mistakes', 'Mga mali ko', 'Soal salah saya', 'Câu sai của tôi', 'ข้อที่ผิด'],
    bank: ['觀念題庫', 'Question bank', 'Bangko ng tanong', 'Bank soal', 'Ngân hàng câu hỏi', 'คลังข้อสอบ'],
    fav: ['收藏・筆記', 'Saved & notes', 'Naka-save at tala', 'Tersimpan & catatan', 'Đã lưu & ghi chú', 'บันทึกและโน้ต'],
    flash: ['口訣閃卡', 'Flashcards', 'Flashcards', 'Kartu hafalan', 'Thẻ ghi nhớ', 'บัตรคำ'],
    pwa: ['加到主畫面', 'Add to Home Screen', 'Idagdag sa Home Screen', 'Tambah ke layar utama', 'Thêm vào màn hình chính', 'เพิ่มไปยังหน้าจอหลัก'],
    sleep: ['睡前故事', 'Bedtime stories', 'Kuwento bago matulog', 'Cerita sebelum tidur', 'Chuyện trước khi ngủ', 'นิทานก่อนนอน'],
    remind: ['每天提醒我', 'Daily reminder', 'Paalala araw-araw', 'Pengingat harian', 'Nhắc hằng ngày', 'เตือนทุกวัน'],
    ok: ['✅ 答對了', '✅ Correct', '✅ Tama', '✅ Benar', '✅ Đúng', '✅ ถูกต้อง'],
    ng: ['❌ 答錯了', '❌ Wrong', '❌ Mali', '❌ Salah', '❌ Sai', '❌ ผิด'],
    ans: ['答案是', 'Answer:', 'Sagot:', 'Jawaban:', 'Đáp án:', 'คำตอบ:'],
    next: ['下一題 ▶', 'Next ▶', 'Susunod ▶', 'Berikutnya ▶', 'Câu tiếp ▶', 'ข้อต่อไป ▶'],
    prev: ['◀ 上一題', '◀ Back', '◀ Bumalik', '◀ Sebelumnya', '◀ Câu trước', '◀ ข้อก่อน'],
    end: ['看結果', 'See result', 'Tingnan ang resulta', 'Lihat hasil', 'Xem kết quả', 'ดูผล'],
    check: ['確定答案', 'Check answer', 'I-check ang sagot', 'Periksa jawaban', 'Kiểm tra', 'ตรวจคำตอบ'],
    star: ['☆ 收藏這題', '☆ Save', '☆ I-save', '☆ Simpan', '☆ Lưu', '☆ บันทึก'],
    starOn: ['⭐ 已收藏', '⭐ Saved', '⭐ Naka-save', '⭐ Tersimpan', '⭐ Đã lưu', '⭐ บันทึกแล้ว'],
    note: ['📝 我的筆記', '📝 My note', '📝 Tala ko', '📝 Catatan saya', '📝 Ghi chú', '📝 โน้ตของฉัน'],
    home: ['回首頁', 'Home', 'Home', 'Beranda', 'Trang chủ', 'หน้าแรก'],
    try1: ['👋 先答一題看看', '👋 Try one question', '👋 Subukan ang isang tanong', '👋 Coba satu soal', '👋 Thử một câu', '👋 ลองทำหนึ่งข้อ'],
    again: ['🔁 再一題', '🔁 Another one', '🔁 Isa pa', '🔁 Satu lagi', '🔁 Câu khác', '🔁 อีกข้อ'],
  };
  const lang = () => (typeof LANG === 'string' ? LANG : 'zh');
  const T = (k) => TX[k][LG.indexOf(lang()) + 1] || TX[k][0];

  /* ---------- 題目：各站格式統一成 { id, unit, gen, q, o:[{t,ok,type,why}], multi, ex } ---------- */
  function build() {
    ITEMS = []; BY = {};
    C.bank().forEach(([unit, gen, list]) => list.forEach((c, i) => {
      const id = hash(c.q); if (BY[id]) return;
      const it = { id, unit, gen, i, c, multi: !!c.m, img: !!(c.au || c.gp) || /<img|<code class="pre"|<table/.test(c.q + (c.a || '') + JSON.stringify(c.m || c.d || '')) }; BY[id] = it; ITEMS.push(it);
    }));
  }
  // fix：選項用固定順序（考卷、分享圖卡大家看到的要一樣）；平常練習每次重新洗牌。上線後不要改這一行，舊考卷的答案會對不上
  const order = (id, o) => o.map((x, i) => [hash(i + '-' + id), x]).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map((x) => x[1]);
  function view(it, fix) {
    const c = it.c, t = (C.tr && C.tr(it.unit, it.i)) || null;
    const o = it.multi ? c.m.map((x, i) => { const y = t && t.m && t.m[i]; return { t: y ? y[0] : x[0], ok: !!x[1], type: x[2] || C.miss, why: (y && y[1]) || x[3] || '' }; })
      : [{ t: t ? t.a : c.a, ok: true }].concat(c.d.map((x, i) => { const y = t && t.d && t.d[i]; return { t: y ? y[0] : x[0], ok: false, type: x[1], why: y ? y[1] : x[2] }; }));
    if (c.keep) return { q: c.q, ex: c.ex, o: c.o.map((x) => o.find((y) => y.t === x)) }; // 官方題照原卷順序（解析用 (A)～(D) 指選項）
    return { q: t ? t.q : c.q, ex: t ? t.ex : c.ex, o: fix ? order(it.id, o) : shuf(o) };
  }
  const here = () => { const u = C.units && C.units(), L = u ? ITEMS.filter((x) => u.includes(x.unit)) : ITEMS; if (!C.tr || lang() === 'zh') return L; const M = L.filter((x) => C.tr(x.unit, x.i)); return M.length ? M : L; }; // 外語版只出有翻譯的題（官方題庫只有中文）
  const law = (it) => (window.TTLaw ? TTLaw.html(it.c.q + '。' + (it.c.a || '') + '。' + it.c.ex) : '');

  /* ---------- 紀錄、間隔複習、熟悉度 ---------- */
  function record(id, ok) {
    const s = get('bk', {}), e = s[id] || [0, 0, 0]; e[0]++; if (ok) e[1]++; e[2] = ok ? 0 : 1; s[id] = e; put('bk', s);
    const m = get('srs', {}), r = m[id]; // 答錯→明天再考；之後答對依 1→3→7→14→30 天拉長，30 天後答對就畢業
    if (!ok) m[id] = [0, day(1)]; else if (r && r[1] <= day(0)) { const b = r[0] + 1; if (b >= GAP.length) delete m[id]; else m[id] = [b, day(GAP[b])]; }
    put('srs', m);
  }
  const due = () => { const m = get('srs', {}), t = day(0); return ITEMS.filter((x) => m[x.id] && m[x.id][1] <= t); };
  const wrongs = () => { const s = get('bk', {}); return ITEMS.filter((x) => s[x.id] && s[x.id][2] === 1).sort((a, b) => (s[b.id][0] - s[b.id][1]) - (s[a.id][0] - s[a.id][1])); };
  const srsUsed = () => { const o = get('srsq', {}); return o.d === day(0) ? o.n : 0; };
  const fam = (e) => (!e ? ['新題', '#eef1f6'] : e[2] ? ['不熟', '#fdecec'] : e[0] >= 2 && e[1] / e[0] >= 0.8 ? ['熟悉', '#e3f6ea'] : ['普通', '#fff3c4']);

  function favBtn(id) { const on = !!get('fav', {})[id]; return `<button class="btn ghost ttfav" onclick="TT.fav('${id}',this)" aria-pressed="${on}">${T(on ? 'starOn' : 'star')}</button>`; }
  function fav(id, el) { const f = get('fav', {}); if (f[id]) delete f[id]; else { f[id] = Date.now(); ev('fav', '收藏題目'); } put('fav', f); el.outerHTML = favBtn(id); }
  /* ⭐ 給外部畫面（模擬考檢討等）用的收藏星：自己從題目算回題庫編號 */
  function starFor(q) {
    try { const src = C && C.src && C.src(q), id = (q && q.ttid) || (src && hash(src)); return id && BY[id] ? favBtn(id) : ''; } catch (e) { return ''; }
  }
  function noteBox(id) { const t = get('note', {})[id] || ''; return `<details class="ttnote" ${t ? 'open' : ''}><summary>${T('note')}</summary><textarea rows="3" maxlength="500" aria-label="${txt(T('note'))}" oninput="TT.note('${id}',this.value)">${esc(t)}</textarea></details>`; }
  function note(id, v) { const n = get('note', {}); if (v.trim()) n[id] = v.slice(0, 500); else delete n[id]; put('note', n); if (!note.ev) { note.ev = 1; ev('note', '寫題目筆記'); } }

  /* ---------- 📚 觀念題庫 ---------- */
  function leave() { if (typeof dvStop === 'function' && DV) { dvStop(); DV = null; } mock = null; drill = null; cur = null; setNav('home'); } // cur 也要清：不然電腦按數字鍵會作答到上一題
  function bankHome() {
    leave(); ev('bank-open', '觀念題庫首頁');
    const L = here(), s = get('bk', {}), f = get('fav', {}), n = get('note', {}), W = wrongs().length, D = due().length, by = {}, F = {};
    L.forEach((x) => { (by[x.unit] = by[x.unit] || []).push(x); const k = fam(s[x.id])[0]; F[k] = (F[k] || 0) + 1; });
    const nf = ITEMS.filter((x) => f[x.id]).length, nn = ITEMS.filter((x) => n[x.id]).length, rc = get('recite', 0);
    const qr = qzHave();
    app().innerHTML = `${qr ? `<div class="panel" style="background:var(--hi2);border:2px solid #f0c040"><b style="font-size:17px">📌 上次看到第 ${qr.i + 1} 題</b><p style="margin:6px 0;font-size:15px">${qzName(qr.k)}・利用零碎時間接著看。</p><div class="row"><button class="btn pri" onclick="TT.resume()">▶ 接著看</button><button class="btn ghost" onclick="TT.dropRun()">從頭開始</button></div></div>` : ''}<div class="panel"><h1 style="margin-top:0">📚 ${T('bank')}</h1><p class="sub">${esc(C.name)}${C.words ? '' : '觀念題'} <b>${L.length}</b> 題，${C.note || '作者自編練習題，不是官方題庫。'}</p>
    <div class="ttfam">${['新題', '不熟', '普通', '熟悉'].map((k, i) => `<span style="background:${['var(--sub)', 'var(--ngbg)', 'var(--hi2)', 'var(--okbg)'][i]}">${k} <b>${F[k] || 0}</b></span>`).join('')}</div>
    <div class="row"><button class="btn pri" onclick="TT.start('all','rand')">🎲 隨機 20 題</button><button class="btn" onclick="TT.start('unseen','rand')">🌱 沒做過的</button></div>
    <div class="row"><button class="btn" onclick="TT.srs()" ${D ? '' : 'disabled'}>📌 ${T('review')}（${D}）</button><button class="btn" onclick="TT.start('wrong')" ${W ? '' : 'disabled'}>❌ ${T('wrong')}（${W}）</button></div>
    <div class="row"><button class="btn" onclick="TT.start('fav')" ${nf ? '' : 'disabled'}>⭐ 收藏（${nf}）</button><button class="btn" onclick="TT.start('note')" ${nn ? '' : 'disabled'}>📝 有筆記（${nn}）</button><button class="btn" onclick="TT.flash()">🃏 ${T('flash')}</button></div>${SO() ? `<div class="row"><button class="btn" onclick="TTSoc.home()">🏆 ${TTSoc.T('exam')}</button></div>` : ''}
    <label class="ttrc"><input type="checkbox" ${rc ? 'checked' : ''} onchange="TT.recite(this.checked)"> 📖 背誦模式：直接顯示答案，先看熟再練</label>
    <form class="row" onsubmit="TT.find(this.k.value);return false"><input name="k" class="ttin" placeholder="🔍 關鍵字找題" aria-label="關鍵字找題"><button class="btn">搜尋</button></form>
    <h2>依單元練習</h2>${Object.entries(by).map(([k, a]) => { const d = a.filter((x) => s[x.id]).length, r = a.filter((x) => s[x.id] && !s[x.id][2]).length; return `<div class="ttrow"><div><b>${uname(k)}</b><small>${a.length} 題・做過 ${d}・答對 ${r}</small><div class="bar"><i style="width:${Math.round(r / a.length * 100)}%"></i></div></div><div><button class="btn" onclick="TT.start('${k}','seq')">依序</button><button class="btn" onclick="TT.start('${k}','rand')">隨機</button></div></div>`; }).join('')}
    <div class="row"><button class="btn ghost" onclick="go('home')">${T('home')}</button></div></div>` + tail();
    scrollTo(0, 0);
  }
  /* 📌 題庫看到哪（2026-12-24 使用者：利用上廁所、午休這種零碎時間片段複習，不能每次從頭）
     只記清單種類與第幾題，回來重建同一份清單接著看。 */
  function qzSave() { if (QZ && QZ.src) try { put('qzrun', { ts: Date.now(), k: QZ.src[0], how: QZ.src[1], i: QZ.i }); } catch (e) { } }
  const qzClear = () => { try { put('qzrun', null); } catch (e) { } };
  function qzHave() {
    const r = get('qzrun', null);
    if (!r || !r.k || !r.i) return null;                       // 還停在第一題就不用提醒
    if (Date.now() - (r.ts || 0) > 7 * 864e5) { qzClear(); return null; }
    return r;
  }
  function open(list, title, o) {
    leave(); QZ = Object.assign({ list, title, i: 0, n: 0, ok: 0, done: {}, recite: !!get('recite', 0) }, o); qzSave(); show();
  }
  const blocks = (L) => { const M = new Map(); L.forEach((x) => { const g = x.c.gp || x.id; M.has(g) ? M.get(g).push(x) : M.set(g, [x]); }); return shuf([...M.values()]).flat(); }; // 題組（同一段音檔、同一篇文章）一起出
  function start(k, how, at) {
    const s = get('bk', {}), f = get('fav', {}), n = get('note', {}); let L, t;
    if (k === 'wrong') { L = wrongs(); t = '❌ ' + T('wrong'); } else if (k === 'fav') { L = ITEMS.filter((x) => f[x.id]); t = '⭐ 收藏'; } else if (k === 'note') { L = ITEMS.filter((x) => n[x.id]); t = '📝 有筆記'; }
    else if (k === 'all') { L = here(); t = '🎲 隨機'; } else if (k === 'unseen') { L = here().filter((x) => !s[x.id]); t = '🌱 沒做過的'; } else { L = ITEMS.filter((x) => x.unit === k); t = uname(k); }
    if (how === 'rand') { const a = shuf(L.filter((x) => !x.c.off)), b = shuf(L.filter((x) => x.c.off)); L = L.some((x) => x.c.gp) ? blocks(L).slice(0, 20) : shuf(a.length && b.length ? a.slice(0, 16).concat(b.slice(0, 4)) : L).slice(0, 20); } // off＝共同科目：混合練習最多占 4 題
    else if (how === 'seq') { const a = L.findIndex((x) => !s[x.id]); if (a > 0) L = L.slice(a).concat(L.slice(0, a)); } // 從還沒做過的第一題接著做
    if (!L.length) return alert('目前沒有符合的題目');
    ev('bank-start-' + k, '觀念題庫練習'); open(L, t, Object.assign({ src: [k, how] }, k === 'wrong' ? { recite: false } : {}, at ? { i: Math.min(at, L.length - 1) } : {}));
  }
  const qzName = (k) => k === 'wrong' ? '❌ ' + T('wrong') : k === 'fav' ? '⭐ 收藏' : k === 'note' ? '📝 有筆記' : k === 'all' ? '🎲 隨機' : k === 'unseen' ? '🌱 沒做過的' : uname(k);
  function resume() { const r = qzHave(); if (!r) return bankHome(); ev('bank-resume', '接著看題庫'); start(r.k, r.how, r.i); }
  function dropRun() { qzClear(); bankHome(); }
  function find(k) {
    k = String(k || '').trim(); if (!k) return; ev('bank-search', '題庫搜尋');
    const L = ITEMS.filter((x) => { const c = x.c; return [c.q, c.a, c.ex].concat((c.d || c.m).map((y) => y[0])).some((y) => txt(y).includes(k)); });
    if (!L.length) return alert('找不到含「' + k + '」的題目');
    open(L, `🔍 ${esc(k)}（${L.length} 題）`);
  }
  function srs() {
    const D = due(), left = pro() ? Infinity : Math.max(0, SRS_FREE - srsUsed());
    if (!D.length) return alert('今天沒有要複習的題目 👍 答錯的題目，隔天會自動排進來。');
    if (!left) {
      leave(); ev('srs-locked', '今日該複習額度用完');
      app().innerHTML = `<div class="panel"><h1 style="margin-top:0">📌 今天的免費複習做完了</h1><p>還有 <b>${D.length}</b> 題到期。免費每天 ${SRS_FREE} 題，明天會再開放；贊助解鎖後不限題數。</p><div class="row"><button class="btn pri" onclick="TT.unlock()">🔓 贊助解鎖</button><button class="btn" onclick="TT.start('wrong')">❌ 先練${T('wrong')}（免費）</button><button class="btn ghost" onclick="go('home')">${T('home')}</button></div></div>` + foot(); return;
    }
    ev('srs-start', '今日該複習'); open(shuf(D).slice(0, left), `📌 ${T('review')}`, { srs: true, recite: false });
  }
  function show() {
    const Z = QZ, it = Z.list[Z.i]; if (!it) return finish();
    const D = Z.done[Z.i] = Z.done[Z.i] || { v: view(it, Z.fix), sel: [], rev: false }, v = D.v, rev = D.rev || Z.recite, e = get('bk', {})[it.id], fm = fam(e);
    const bad = v.o.filter((x) => !x.ok && x.why);
    app().innerHTML = `<div class="prog"><i style="width:${Math.round(Z.i / Z.list.length * 100)}%"></i></div><div class="panel"><div class="badges"><span class="bd lv">${Z.title}</span><span class="bd">${Z.i + 1} / ${Z.list.length}</span>${Z.title === uname(it.unit) ? '' : `<span class="bd">${uname(it.unit)}</span>`}${it.multi ? '<span class="bd" style="background:var(--hi2)">複選</span>' : ''}<span class="bd" style="background:${fm[1]}">熟悉度：${fm[0]}</span></div>
    <div class="stem">${v.q}</div><div class="opts">${v.o.map((x, j) => { const p = D.sel.includes(j); return `<button class="opt${rev ? (x.ok ? ' ok' : p ? ' ng' : '') : p ? ' ttsel' : ''}" ${rev ? 'disabled' : ''} aria-pressed="${p}" onclick="ttPick(${j})"><span class="k">${NUM[j]}</span><span>${x.t}</span></button>`; }).join('')}</div>
    ${rev ? `<div class="ttres ${Z.recite || D.ok ? 'ok' : 'ng'}">${Z.recite ? '📖' : T(D.ok ? 'ok' : 'ng')}　${T('ans')} <b>${v.o.map((x, j) => (x.ok ? `(${NUM[j]})` : '')).join('')}</b></div><p>${v.ex}</p>${bad.length ? `<details class="ttnote"${D.ok || Z.recite ? '' : ' open'}><summary>其他選項為什麼不對</summary><ul>${bad.map((x) => `<li><b>${x.t}</b>：${x.why}</li>`).join('')}</ul></details>` : ''}${law(it)}${noteBox(it.id)}` : ''}
    <div class="row">${Z.i ? `<button class="btn" onclick="TT.move(-1)">${T('prev')}</button>` : ''}${rev ? `<button class="btn pri" onclick="TT.move(1)">${T(Z.i + 1 < Z.list.length ? 'next' : 'end')}</button>` : it.multi ? `<button class="btn pri" onclick="TT.check()" ${D.sel.length ? '' : 'disabled'}>${T('check')}</button>` : ''}</div>
    <div class="row">${favBtn(it.id)}${SO() && !it.img ? TTSoc.btn(it.id) : ''}<button class="btn ghost" onclick="TT.bank()">📚 ${T('bank')}</button></div></div>` + sponsor();
    if (!D.rev) scrollTo(0, 0);
  }
  function pickOpt(j) {
    const Z = QZ, it = Z.list[Z.i], D = Z.done[Z.i]; if (D.rev || Z.recite) return;
    if (!it.multi) { D.sel = [j]; return check(); }
    D.sel = D.sel.includes(j) ? D.sel.filter((x) => x !== j) : D.sel.concat(j);
    document.querySelectorAll('#app .opt').forEach((b, i) => { const on = D.sel.includes(i); b.classList.toggle('ttsel', on); b.setAttribute('aria-pressed', on); });
    const b = document.querySelector('#app .btn.pri'); if (b) b.disabled = !D.sel.length;
  }
  function check() {
    const Z = QZ, it = Z.list[Z.i], D = Z.done[Z.i], o = D.v.o; if (D.rev || !D.sel.length) return;
    D.ok = o.every((x, j) => x.ok === D.sel.includes(j)); D.rev = true; Z.n++; if (D.ok) Z.ok++;
    const w = D.sel.map((j) => o[j]).find((x) => !x.ok);
    if (Z.srs) put('srsq', { d: day(0), n: srsUsed() + 1 });
    ttAnswer(it, D.ok, D.ok ? undefined : (w && w.type) || C.miss); show();
  }
  // 名稱固定：track.js 用 ttAnswer 計算完成題數。寫進各站原本的 rec()，學習紀錄、單元掌握度一起更新（下面包住 rec 時會記到 _bk）
  const log = (it, ok, type) => rec(it.calcQ || { unit: it.unit, gen: it.gen, title: UNITS[it.unit].name, isCon: true, ttid: it.id }, ok, type, {});
  window.ttAnswer = function (it, ok, type) { log(it, ok, type); };
  window.ttPick = pickOpt;
  function move(d) { QZ.i = Math.max(0, QZ.i + d); if (QZ.i >= QZ.list.length) { qzClear(); finish(); } else { qzSave(); show(); } scrollTo(0, 0); }
  function finish() {
    const Z = QZ, W = wrongs().length; ev('bank-end', '觀念題庫練習結束');
    app().innerHTML = `<div class="panel"><h1 style="margin-top:0">${Z.n ? '練習結束' : '📖 這一輪看完了'}</h1>${Z.n ? `<div class="stat"><div><b>${Z.ok}/${Z.n}</b><small>答對題數</small></div><div><b>${Math.round(Z.ok / Z.n * 100)}%</b><small>答對率</small></div></div>${Z.ok < Z.n ? '<p>答錯的題目已排進「今日該複習」，明天會再出現。</p>' : ''}` : '<p>關掉背誦模式再練一次，確認真的記住了。</p>'}
    <div class="row"><button class="btn pri" onclick="TT.bank()">📚 ${T('bank')}</button>${W ? `<button class="btn" onclick="TT.start('wrong')">❌ ${T('wrong')}（${W}）</button>` : ''}<button class="btn ghost" onclick="go('home')">${T('home')}</button></div></div>` + tail(); scrollTo(0, 0);
  }

  /* ---------- ❌ 我的錯題（集中一頁） ---------- */
  function hub() {
    leave(); ev('wrong-hub', '我的錯題總覽'); const a = wrongs().length, b = weakGens().filter((g) => !ITEMS.some((x) => x.gen === g)).length, c = typeof dvWN === 'function' ? dvWN() : 0;
    const r = (ic, t, n, s, js) => `<button class="ucard" onclick="${js}" ${n ? '' : 'disabled style="opacity:.55"'}><span class="ic">${ic}</span><b>${t}・${n}</b><small>${s}</small></button>`;
    app().innerHTML = `<h1>❌ ${T('wrong')}</h1><p class="sub">答錯的題目都集中在這裡，最常錯的排最前面，答對就移出。</p>${a + b + c ? '' : '<div class="panel">目前沒有錯題，先去練幾題吧。</div>'}<div class="grid">${r('📚', C.words ? '題庫' : '觀念題', a, '最常錯的優先', "TT.start('wrong')")}${r('🧮', '計算考點', b, '連續答對 2 次才算精熟', 'startDrill()')}${r('🚗', '行車模式錯題', c, '到行車模式選「我的錯題重聽」', 'driveHome()')}</div><div class="row"><button class="btn ghost" onclick="go('home')">${T('home')}</button></div>` + foot(); scrollTo(0, 0);
  }

  /* ---------- 🃏 口訣閃卡：計算公式口訣＋一問一答的觀念 ---------- */
  function deck() {
    const u = C.units && C.units(), L = [];
    Object.entries(UNITS).forEach(([k, x]) => { if (u && !u.includes(k)) return; x.gens.forEach((g) => { if (ITEMS.some((y) => y.gen === g)) return; const q = G[g]({}), f = q.formula; if (f && f.expr && f.expr !== '—') L.push({ k: 'f_' + g, u: k, q: `🧮 ${q.title}<br><small>公式與口訣是什麼？</small>`, a: f.expr, x: `<b>${f.mnemonic}</b><br>${f.plain}` }); }); });
    here().forEach((it) => { const c = it.c; if (it.multi || c.nf || /下列|何者|哪|以下|敘述|正確|錯誤/.test(c.q) || c.a.length > 36) return; const v = view(it); L.push({ k: it.id, u: it.unit, q: v.q, a: v.o.find((x) => x.ok).t, x: v.ex, it }); });
    return L;
  }
  /* 🃏 閃卡進度（2026-12-24 學員：做幾題跳出去再進來又從頭來一遍）
     只存卡片的編號與翻到第幾張，重進時接著翻；一輪翻完就清掉。 */
  const FC_LEVEL = 1;   // 按一次「記住了」就算熟記：使用者說了算，不要求他按三次（2026-12-24 回報）
  function fcSave() {
    if (!FC || !FC.L) return;
    try { put('fcrun', { ts: Date.now(), i: FC.i, ok: FC.ok, ks: FC.L.map((x) => x.k) }); } catch (e) { }
  }
  const fcClear = () => { try { put('fcrun', null); } catch (e) { } };
  function fcHave() {
    const r = get('fcrun', null);
    if (!r || !r.ks || !r.ks.length || r.i >= r.ks.length) return null;
    if (Date.now() - (r.ts || 0) > 7 * 864e5) { fcClear(); return null; }   // 放超過七天就重抽
    return r;
  }
  function flash(fresh) {   // 預設接著上次；fresh 為真才重抽一輪
    const resume = !fresh;
    leave(); ev('flash-open', '口訣閃卡'); const lv = get('fc', {}), A = deck();
    const r = resume && fcHave();
    if (r) {
      const by = {}; A.forEach((x) => { by[x.k] = x; });
      const L = r.ks.map((k) => by[k]).filter(Boolean);
      if (L.length) { FC = { all: A, L, i: Math.min(r.i, L.length), flip: false, ok: r.ok || 0 }; ev('flash-resume', '接著翻上次的閃卡'); return card(); }
    }
    const pickN = (a, n) => shuf(a).sort((x, y) => (lv[x.k] || 0) - (lv[y.k] || 0)).slice(0, n), f = pickN(A.filter((x) => !x.it), 8);
    FC = { all: A, L: shuf(f.concat(pickN(A.filter((x) => x.it), 20 - f.length))), i: 0, flip: false, ok: 0 }; fcSave(); card();
  }
  function card() {
    const x = FC.L[FC.i], lv = get('fc', {});
    if (!x) { ev('flash-end', '口訣閃卡一輪完成'); if (ST()) TTStat.count('f'); app().innerHTML = `<div class="panel" style="text-align:center"><h2>🃏 這一輪 ${FC.L.length} 張翻完了</h2><p>記住 ${FC.ok} 張，還不熟的下一輪會先出現。</p><div class="row" style="justify-content:center"><button class="btn pri" onclick="TT.flash(1)">再來一輪</button><button class="btn" onclick="go('home')">${T('home')}</button></div></div>` + tail(); return; }
    app().innerHTML = `<div class="prog"><i style="width:${Math.round(FC.i / FC.L.length * 100)}%"></i></div><p class="sub" style="margin:6px 0">🃏 ${T('flash')} ${FC.i + 1}/${FC.L.length}・已熟記 ${FC.all.filter((y) => (lv[y.k] || 0) >= FC_LEVEL).length}/${FC.all.length} 張</p>
    <button id="ttcard" class="panel ttcard${FC.flip ? ' on' : ''}" onclick="TT.flip()"><small>${uname(x.u)}</small>${FC.flip ? `<span class="a">${x.a}</span><span class="x">${x.x}</span>` : `<span class="q">${x.q}</span><small>想一下，再點卡片翻面</small>`}</button>
    ${FC.flip ? `<p class="sub" style="margin:8px 0 2px">${(lv[x.k] || 0) >= FC_LEVEL ? `⭐ 這張已經熟記了（記住 ${lv[x.k]} 次），之後不會一直出現` : '按「記住了」就會加進已熟記'}</p>
    <div class="row"><button class="btn" style="flex:1;border-color:var(--ng)" onclick="TT.rate(0)">😵 還不熟</button><button class="btn pri" style="flex:1" onclick="TT.rate(1)">😎 記住了</button></div>${x.it ? law(x.it) : ''}` : ''}<div class="row"><button class="btn ghost" onclick="go('home')">${T('home')}</button></div>`;
  }
  function rate(ok) {
    const x = FC.L[FC.i], lv = get('fc', {}), was = lv[x.k] || 0;
    lv[x.k] = ok ? Math.min(5, was + 1) : 0; put('fc', lv);
    if (ok) FC.ok++;
    FC.i++; FC.flip = false;
    if (FC.i >= FC.L.length) fcClear(); else fcSave();
    card(); scrollTo(0, 0);
    if (ok && was + 1 === FC_LEVEL && typeof say === 'function') try { say('clap', '這張熟記了，之後不會一直出現。'); } catch (e) { }
  }

  /* ---------- 👋 首頁先答一題（還沒做過題目的人） ---------- */
  // 借用職安乙級題庫的站（公職國營）第一題只出本站自編題，免得抽到不相干的共同科目
  function tryNew() { const F = (typeof SITE !== 'undefined' && SITE.folds) || null, osh = F ? Object.keys(F).filter((k) => F[k] !== Object.values(F)[0]) : typeof SITE !== 'undefined' && SITE.osh ? window.SITE_BANK.flatMap((b) => b.units.map((u) => u[0])) : [], // 有分科收合的站只從第一科出（aiap：初級科目一）
    L = here().filter((x) => !x.multi && !x.c.off && !osh.includes(x.unit) && !x.c.gp && !x.c.auo && txt(x.c.q).length <= ((typeof SITE !== 'undefined' && SITE.tryLen) || 50)), it = L[Math.floor(Math.random() * L.length)]; TRY = it && { it, v: view(it), p: -1 }; }
  function tryIn() {
    const { it, v, p } = TRY, rev = p >= 0, ok = rev && v.o[p].ok;
    return `<b>${T('try1')}</b><div class="stem" style="margin-top:8px">${v.q}</div><div class="opts">${v.o.map((x, j) => `<button class="opt${rev ? (x.ok ? ' ok' : j === p ? ' ng' : '') : ''}" ${rev ? 'disabled' : ''} onclick="TT.tryAns(${j})"><span class="k">${NUM[j]}</span><span>${x.t}</span></button>`).join('')}</div>${rev ? `<div class="ttres ${ok ? 'ok' : 'ng'}">${T(ok ? 'ok' : 'ng')}</div><p>${v.ex}</p>${law(it)}<div class="row"><button class="btn" onclick="TT.tryNext()">${T('again')}</button><button class="btn pri" onclick="TT.bank()">📚 ${T('bank')}</button></div>` : ''}`;
  }
  const tryDraw = () => { const e = document.getElementById('tttry'); if (e) e.innerHTML = tryIn(); };
  function tryAns(j) { if (TRY.p >= 0) return; TRY.p = j; ev('try1-answer', '首頁先答一題'); const o = TRY.v.o[j]; ttAnswer(TRY.it, o.ok, o.type); tryDraw(); }

  /* ---------- 📲 加到主畫面、⏰ 每天提醒 ---------- */
  function pwa() {
    ev('pwa-install', '加到主畫面'); if (PWA) { PWA.prompt(); PWA = null; return; }
    const ua = navigator.userAgent;
    // 講不清楚的就給圖解（2026-12-24）
    const go = () => { ev('pwa-help', '看加到主畫面圖解'); location.href = '../addhome.html'; };
    if (/Line\/|FBAN|FBAV|Instagram/.test(ua)) return confirm('LINE、FB 裡面開的頁面不能加到主畫面。請先按右上角選單，用 Safari 或 Chrome 開啟，再按一次。\n\n要看圖解步驟嗎？') && go();
    confirm((/iphone|ipad|ipod/i.test(ua) ? '用 Safari 開這一頁 → 按「分享」→「加入主畫面」，就會像 App 一樣出現在桌面。' : '按瀏覽器右上角「⋮」→「加到主畫面」或「安裝應用程式」，就會像 App 一樣出現在桌面。') + '\n\n要看圖解步驟嗎？') && go();
  }
  function remind() {
    const t = prompt('每天幾點提醒你練習？（24 小時制，例如 21:30）', '21:30'); if (!t) return;
    const m = t.trim().match(/^(\d{1,2})[:：](\d{2})$/); if (!m || +m[1] > 23 || +m[2] > 59) return alert('請用 21:30 這種格式');
    const d = day(0).replace(/-/g, ''), url = location.origin + location.pathname, s = '陪考小家教・' + C.name;
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//peikao//${C.P}//ZH`, 'BEGIN:VEVENT', `UID:${C.P}-daily-${Date.now()}@o4444.github.io`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART;TZID=Asia/Taipei:${d}T${m[1].padStart(2, '0')}${m[2]}00`, 'DURATION:PT15M', 'RRULE:FREQ=DAILY', `SUMMARY:📚 ${s}：今日該複習`, `DESCRIPTION:打開小家教，練今日該複習的題目：${url}`, `URL:${url}`, 'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', `DESCRIPTION:${s}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = '陪考小家教每日提醒.ics'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    ev('remind-ics', '每日提醒加行事曆'); setTimeout(() => alert('已下載提醒檔，點開它就會加到手機行事曆，每天 ' + t.trim() + ' 提醒你。'), 300);
  }

  /* ---------- 接上各站首頁與作答頁 ---------- */
  function decorate() {
    const g = app().querySelector('.grid'); if (!g || document.getElementById('tthome')) return;
    const D = due().length, W = wrongs().length, s = get('bk', {}), n = ITEMS.filter((x) => s[x.id]).length, chip = (ic, t, js) => `<button onclick="${js}">${ic} ${t}</button>`;
    let h = '';
    if (!S.total.n && !n) { if (!TRY || TRY.p >= 0) tryNew(); if (TRY) h += `<div class="panel" id="tttry" style="border:2px solid var(--hi)">${tryIn()}</div>`; }
    h += `<div class="panel" id="tthome">${SO() ? TTSoc.head() : ''}${ST() ? TTStat.head() : ''}${D ? `<button class="ttdue" onclick="TT.srs()">📌 <b>${T('review')} ${D}</b>${pro() ? '' : `<small>免費每天 ${SRS_FREE} 題</small>`}</button>` : ''}<div class="ttchips">${chip('📚', T('bank'), 'TT.bank()')}${ST() ? chip('🧠', TTStat.T('map') + (pro() ? '' : ' 🔒'), 'TT.map()') : ''}${chip('📌', T('review'), 'TT.srs()')}${chip('❌', T('wrong') + (W ? ' ' + W : ''), 'TT.hub()')}${chip('⭐', T('fav'), 'TT.saved()')}${chip('🃏', T('flash'), 'TT.flash()')}${WK() ? chip('💼', TTWork.T('work'), 'wkHome()') : ''}${SP() ? chip('🌙', T('sleep'), 'TT.sleep()') : ''}${SO() ? chip('🏆', TTSoc.T('exam'), 'TTSoc.home()') : ''}${chip('📲', T('pwa'), 'TT.pwa()')}${chip('⏰', T('remind'), 'TT.remind()')}</div></div>${ST() ? TTStat.sprint() : ''}`;
    g.insertAdjacentHTML('beforebegin', h);
  }
  function saved() {
    const f = get('fav', {}), n = get('note', {}), L = ITEMS.filter((x) => f[x.id] || n[x.id]);
    leave(); ev('saved-open', '收藏筆記'); 
    app().innerHTML = `<div class="panel"><h1 style="margin-top:0">⭐ ${T('fav')}</h1>${L.length ? `<div class="row"><button class="btn pri" onclick="TT.start('fav')" ${L.some((x) => f[x.id]) ? '' : 'disabled'}>⭐ 練收藏的題目</button><button class="btn" onclick="TT.start('note')" ${L.some((x) => n[x.id]) ? '' : 'disabled'}>📝 練有筆記的</button></div>${L.map((x) => `<button class="ttitem" onclick="TT.one('${x.id}')"><span>${f[x.id] ? '⭐ ' : ''}${view(x).q}</span>${n[x.id] ? `<small>📝 ${esc(n[x.id])}</small>` : ''}</button>`).join('')}` : '<p>還沒有收藏。作答後按「☆ 收藏這題」或寫下筆記，就會出現在這裡。</p>'}<div class="row"><button class="btn" onclick="TT.bank()">📚 ${T('bank')}</button><button class="btn ghost" onclick="go('home')">${T('home')}</button></div></div>` + foot(); scrollTo(0, 0);
  }
  /* ---------- 🌙 睡前故事：第一次點才載入播放程式（pe/sleep.js，和技師、甲級共用）與本站故事（stories.js） ---------- */
  function sleep(from) {
    leave(); setNav('sleep'); if (from) ev('sleep-from-link', '睡前故事連結進入');
    window.SL_SITE = C.P;
    window.SL_CFG = Object.assign({ name: C.name, pro, ev, foot: tail, unlock: () => { location.href = '../oshb/#unlock-' + C.P + '-sl'; } }, C.sleep);
    const ld = (u) => new Promise((ok, ng) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => { s.remove(); ng(); }; document.head.appendChild(s); });
    const has = typeof sleepHome === 'function';
    if (!has || !window.SL_STORIES) app().innerHTML = '<div class="panel">🌙 故事載入中…</div>';
    (has ? Promise.resolve() : ld('../pe/sleep.js?v=4')).then(() => (window.SL_STORIES ? 0 : ld('stories.js?v=1'))).then(() => {
      if (!setNav.__sl) { const o = setNav; window.setNav = function (v) { if (v !== 'sleep' && typeof slStop === 'function') slStop(); return o.apply(this, arguments); }; window.setNav.__sl = 1; }
      sleepHome();
    }).catch(() => { app().innerHTML = '<div class="panel">故事載入失敗，請檢查網路後再試一次。<div class="row"><button class="btn pri" onclick="TT.sleep()">再試一次</button><button class="btn" onclick="go(\'home\')">回首頁</button></div></div>'; });
  }
  function init(cfg) {
    C = cfg; if (C.words) Object.entries(C.words).forEach(([k, v]) => { TX[k] = [v].concat(TX[k].slice(1)); }); build();
    document.head.insertAdjacentHTML('beforeend', `<style>
.ttchips{display:flex;flex-wrap:wrap;gap:8px}.ttchips button{font:inherit;font-size:14px;font-weight:700;min-height:44px;padding:8px 13px;border-radius:999px;border:1px solid #ffffff55;background:#ffffff1a;color:#fff;cursor:pointer}
#tthome{background:var(--solid);border-color:var(--ink);color:#fff;padding:14px}.ttdue{display:flex;justify-content:space-between;align-items:center;gap:8px;width:100%;font:inherit;text-align:left;padding:12px 14px;margin-bottom:10px;border:0;border-radius:10px;background:var(--hi);color:var(--ink);cursor:pointer}.ttdue b{flex:1}
.ttlaw{margin:12px 0;padding:10px 12px;border:1px solid #c9d6ef;border-radius:10px;background:var(--sub)}.ttlaw a{display:block;padding:10px;margin:6px 0;border-radius:8px;background:var(--card);border:1px solid #dbe3f1;text-decoration:none;color:var(--ink)}.ttlaw small{color:var(--mute)}
.ttnote{margin:12px 0}.ttnote summary{cursor:pointer;font-weight:700;padding:6px 0}.ttnote textarea,.ttin{width:100%;box-sizing:border-box;padding:10px;border:1px solid #aab3c5;border-radius:10px;font:inherit}.ttin{flex:1;width:auto;min-width:0}
.ttres{margin:14px 0 8px;padding:10px 14px;border-radius:10px;font-weight:700}.ttres.ok{background:var(--okbg);color:var(--ok)}.ttres.ng{background:var(--ngbg);color:var(--ng)}
.opt.ttsel{border-color:var(--blue);background:var(--bluebg)}.ttrc{display:block;margin:14px 0 0;cursor:pointer}
.ttfam{display:flex;flex-wrap:wrap;gap:6px}.ttfam span{padding:4px 12px;border-radius:999px;font-size:14px}
.ttrow{display:flex;gap:10px;align-items:center;justify-content:space-between;padding:12px 0;border-bottom:1px solid var(--line)}.ttrow>div:first-child{flex:1;min-width:0}.ttrow small{display:block;color:var(--mute)}.ttrow>div:last-child{display:flex;gap:6px}.ttrow .btn{padding:8px 10px;font-size:14px;white-space:nowrap}
.ttcard{display:flex;flex-direction:column;justify-content:center;gap:14px;width:100%;min-height:260px;font:inherit;color:inherit;text-align:center;cursor:pointer;border:3px solid var(--ink)}.ttcard.on{border-color:var(--ok)}.ttcard .q{font-size:20px;font-weight:700;line-height:1.6}.ttcard .a{font-size:24px;font-weight:900;color:var(--ok);overflow-wrap:anywhere}.ttcard .x{font-size:15px}.ttcard small{color:var(--mute);font-weight:400}
.ttitem{display:block;width:100%;font:inherit;color:inherit;text-align:left;padding:12px 0;border:0;border-bottom:1px solid var(--line);background:none;cursor:pointer}.ttitem small{display:block;color:var(--mute)}
#app .btn:disabled{opacity:.45;cursor:default}</style>`);
    const h0 = window.home; window.home = function () { const r = h0.apply(this, arguments); decorate(); return r; };
    const r0 = window.rec; window.rec = function (q, ok) { const r = r0.apply(this, arguments); try { const id = q.ttid || (C.src(q) && hash(C.src(q))); if (id && BY[id]) record(id, ok); if (ST()) TTStat.rec(q, ok, !!id); } catch (e) { } return r; };
    const a0 = window.answer; window.answer = function () {
      const was = cur && cur.chosen != null, r = a0.apply(this, arguments);
      if (!was && cur && cur.chosen != null) { // 原本的解析下面加：法規依據、收藏、筆記
        const s = C.src(cur), it = s && BY[hash(s)], box = document.querySelector('#fb > .panel');
        if (box) box.insertAdjacentHTML('beforeend', it ? law(it) + noteBox(it.id) + `<div class="row">${favBtn(it.id)}${SO() && !it.img ? TTSoc.btn(it.id) : ''}</div>` : window.TTLaw ? TTLaw.html([cur.stem, cur.formula.cond].concat(cur.steps).join('。')) : '');
      }
      return r;
    };
    // 「清除所有紀錄」：作答與複習進度一起清；自己收藏的題目和筆記保留
    const b0 = window.blank; window.blank = function () { ['bk', 'srs', 'srsq', 'fc', 'rg', 'day', 'sprint_ok', 'wkn', 'sl_done'].forEach((k) => { try { localStorage.removeItem(C.P + '_' + k); } catch (e) { } }); if (WK()) TTWork.clear(); return b0(); };
    if (ST()) TTStat.init({ C, LG, lang, get, put, ev, esc, txt, day, pro, shuf, here, open, start, record, items: () => ITEMS, unlock: () => dvUnlock() });
    if (WK()) TTWork.init({ C, LG, lang, T, get, put, ev, esc, day, pro, shuf, here, view, wrongs, leave, tail, items: () => ITEMS });
    if (SO()) TTSoc.init({ C, LG, lang, T, get, put, ev, esc, txt, pro, shuf, here, view, open, log, leave, items: () => ITEMS });
    addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); PWA = e; });
    if ('serviceWorker' in navigator && location.protocol === 'https:' && !window.Capacitor) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }));
    decorate(); if (SO() && TTSoc.route()) return; // 分享用網址：?ex= 作答、?exr= 成績、?q= 朋友考你一題、#exam 出考卷
    if (WK() && location.hash === '#work') wkHome(); // <站>/#work 直接開認真工作模式
    if (SP() && location.hash === '#sleep') sleep(true); // <站>/#sleep 直接開睡前故事
  }
  window.TT = {
    init, ev, sleep: () => sleep(), bank: bankHome, start, find, srs, hub, saved, flash, rate, fav, note, move, check, pwa, remind, tryAns,
    star: starFor,
    resume, dropRun,
    one: (id) => open([BY[id]], '⭐ ' + T('fav')),
    recite: (on) => { put('recite', on ? 1 : 0); ev('recite-' + (on ? 'on' : 'off'), '背誦模式切換'); },
    flip: () => { FC.flip = !FC.flip; card(); }, tryNext: () => { tryNew(); tryDraw(); ev('try1-next', '首頁再一題'); },
    unlock: () => dvUnlock(), items: () => ITEMS, due, wrongs, hash, deck,
  };
})();
