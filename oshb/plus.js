/* 陪考小家教・職安乙級：參考同類 App 後補強的功能（2026-12-22）
 * 這個檔案在主程式之前載入，只定義函式與資料；主程式在需要的地方呼叫（都有 typeof 保護）。
 *  1. 📜 法規依據卡片 lawCards()：AI 解析、法規數據題下方，連到條文全文並標示現行版本日期
 *  2. ⭐ 收藏、📝 筆記、熟悉度、📖 背誦模式（官方題庫，bankHome／bkShow 呼叫）
 *  3. 👋 首頁「先答一題看看」tryCard()（第一次來、還沒做過題目的人）
 *  4. 📅 116 年報名梯次與報檢資格 examInfoHtml()
 *  5. ✍️ 術科電腦化模擬考：是非、單選、複選、配合、填空、排序、連連看、計算＋計算機、小畫家、標記
 *  6. 👩‍🏫 老師出卷、學生掃碼作答、成績回收（Worker /exam、/exam-submit、/exam-result）
 */
const PL = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } },
};
const plE = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const plShuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const plPick = a => a[Math.floor(Math.random() * a.length)];
const plEv = (k, t) => { if (typeof gcEv === 'function') gcEv(k, t); };

(function () {
  const css = `
.lawc{margin:10px 0;padding:10px 12px;border:1px solid #c9d6ef;border-radius:10px;background:var(--sub)}
.lawc>b{display:block;margin-bottom:4px}
.lawa{display:block;padding:8px 10px;margin:4px 0;border-radius:8px;background:var(--card);border:1px solid #dbe3f1;text-decoration:none;color:var(--ink)}
.lawa small{display:block;color:var(--mute);font-size:12px}
.lawt{margin:-2px 0 8px;padding:8px 12px;border-left:4px solid #7a3cd6;background:var(--card,#fff);border-radius:0 8px 8px 0;font-size:15px;line-height:1.65}.lawt p{margin:0 0 4px}.lawt p.lawk{padding-left:2em;text-indent:-2em}.lawt mark{background:#ffe89a;color:#14213d;padding:1px 2px}.lawt summary{cursor:pointer;font-size:14px;padding:8px 0;min-height:40px;color:var(--blue,#1d4ed8)}.lawt .lawe{color:var(--ng,#b3261e);font-size:14px}
.lawm{display:block;font-size:12px;color:var(--mute,#667);margin-top:4px}
.bknote{margin:8px 0}.bknote summary{cursor:pointer;font-weight:700}
.bknote textarea{width:100%;box-sizing:border-box;margin-top:6px;padding:8px;border:1px solid var(--line,#ccd);border-radius:8px;font:inherit}
.trycard{border:2px solid #f2b705;margin:6px 0}
.tryh{display:flex;flex-direction:column;gap:2px;margin-bottom:4px}.tryh small{color:var(--mute,#667)}
.exinfo{margin:0 0 6px;padding:8px 12px;border:1px solid var(--line,#dde);border-radius:10px;background:var(--card)}
.exinfo summary{cursor:pointer;font-weight:700}.exinfo p{font-size:14px;margin:8px 0}
.exinfo table{border-collapse:collapse;font-size:14px;margin-top:8px}.exinfo td,.exinfo th{border:1px solid #e3e6ec;padding:4px 10px;text-align:left}
.tshint{font-size:13px;color:var(--mute,#667);margin:2px 0 6px}
.tstf{display:flex;justify-content:space-between;gap:8px;align-items:center;padding:6px 0;border-bottom:1px dashed #e3e6ec}
.tsb{display:flex;gap:6px;flex:0 0 auto}
.sdwb{margin:-6px 0 4px;font-size:14px;padding:8px 12px;width:100%;justify-content:center}
.tsb button{width:44px;height:44px;border-radius:50%;border:2px solid var(--line);background:var(--card);color:var(--ink);font-size:17px;cursor:pointer}
.tsb button.on{border-color:var(--blue);background:var(--bluebg);color:var(--ink);box-shadow:0 0 0 2px var(--blue)}
.tsopt{display:flex;gap:10px;align-items:flex-start;width:100%;text-align:left;padding:10px;margin:6px 0;border:1px solid #d6dbe4;border-radius:10px;background:var(--card);font:inherit;color:inherit;cursor:pointer}
.tsopt i{flex:0 0 18px;height:18px;border:2px solid #8a94a6;margin-top:2px;box-sizing:border-box}
.tsopt .rd{border-radius:50%}.tsopt .ck{border-radius:3px}
.tsopt.on{border-color:#2f6fd6;background:var(--bluebg)}
.tsopt.on .rd{background:radial-gradient(#2f6fd6 40%,#fff 46%)}.tsopt.on .ck{background:#2f6fd6;box-shadow:inset 0 0 0 2px #fff}
.slot{min-width:72px;min-height:38px;padding:4px 10px;margin:2px 4px;border:2px dashed #9aa5b8;border-radius:8px;background:var(--sub);font:inherit;color:inherit;cursor:pointer;vertical-align:middle}
.slot.full{border-style:solid;border-color:#2f6fd6;background:var(--bluebg)}
.pool{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 4px;padding:8px;border-radius:10px;background:var(--sub)}
.chip{padding:8px 12px;border-radius:999px;border:1px solid #c5ccd8;background:var(--card);font:inherit;color:inherit;cursor:grab}
.chip.on{border-color:#f2b705;background:var(--hi2);box-shadow:0 0 0 2px #f2b705}
.tsm{margin:6px 0;line-height:2.3}
.tsord{padding-left:26px;margin:6px 0}.tsord li{margin:4px 0}.tsord .slot{width:100%;text-align:left;margin:0}
.tslk{display:grid;grid-template-columns:1fr 1fr;gap:10px}.tslk>div{display:flex;flex-direction:column;gap:6px}
.lk{text-align:left;padding:8px;border:1px solid #c5ccd8;border-radius:8px;background:var(--card);font:inherit;color:inherit;min-height:44px;cursor:pointer}
.lk.on{box-shadow:0 0 0 2px #f2b705;border-color:#f2b705}.lk.full{background:var(--bluebg);border-color:#2f6fd6}
.lk b{display:inline-block;min-width:22px;color:var(--blue)}.lk b.o{color:var(--mute)}
.tstools{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0 4px}
.tsdraw canvas{width:100%;max-width:640px;aspect-ratio:2/1;border:1px solid #c5ccd8;border-radius:8px;background:var(--card);touch-action:none;display:block}
.tsdraw .on{box-shadow:0 0 0 2px #2f6fd6}
.tsr{padding:8px;margin:6px 0;border-radius:8px;font-size:14px}.tsr.g{background:var(--okbg);color:var(--ink)}.tsr.b{background:var(--ngbg);color:var(--ink)}
.rk{color:var(--ok);font-weight:700}.rx{color:#d33;font-weight:700}
.tsov{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
.fld{display:block;margin:12px 0}.fld>input,.fld>select{display:block;width:100%;box-sizing:border-box;padding:10px;border:1px solid var(--line,#ccd);border-radius:10px;font:inherit;margin-top:4px}
.chips2{display:flex;flex-wrap:wrap;gap:8px 16px;margin-top:6px}.chips2 label{display:flex;gap:6px;align-items:center}
.qrbox{display:flex;flex-direction:column;align-items:center;gap:8px;padding:14px;background:var(--card);border-radius:12px;border:1px solid var(--line);text-align:center}
.qrbox svg{width:min(78vw,320px);height:auto}.qrbox:fullscreen{justify-content:center}.qrbox:fullscreen svg{width:min(78vh,78vw)}
.txt{width:100%;border-collapse:collapse;font-size:14px}.txt td,.txt th{border-bottom:1px solid #e3e6ec;padding:6px;text-align:left}
.txq{font-size:14px;padding:8px 0;border-bottom:1px dashed #e3e6ec;display:flex;gap:8px;align-items:flex-start}.txq>span{flex:1}
.mkpick{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0}.mkpick label{display:flex;gap:6px;align-items:center;padding:8px 12px;border:1px solid var(--line,#ccd);border-radius:999px;cursor:pointer}
.mkpick input:checked+span{font-weight:700;color:var(--blue)}
@media (max-width:520px){.tslk{gap:6px}.lk{font-size:13px;padding:6px}}`;
  const st = document.createElement('style'); st.textContent = css; (document.head || document.documentElement).appendChild(st);
})();

/* ===================== 1. 📜 法規依據卡片 ===================== */
/* [正式名稱, 別名, 連結（pc＝全國法規資料庫 pcode、mol＝勞動法令查詢系統 id；都沒有就用搜尋）, 現行版本修正日（作者 115/12 查詢）] */
const PL_LAWS = [
  ['職業安全衛生法施行細則', ['職安法施行細則'], { pc: 'N0060002' }, '115/6/26'],
  ['職業安全衛生設施規則', ['設施規則'], { pc: 'N0060009' }, '115/6/30'],
  ['職業安全衛生教育訓練規則', ['教育訓練規則'], { pc: 'N0060010' }, '115/6/25'],
  ['職業安全衛生管理辦法', ['管理辦法'], {}, '115/6/29'],
  ['營造安全衛生設施標準', ['營造標準'], { mol: 'FL015026' }, '115/6/30'],
  ['勞工健康保護規則', ['健康保護規則'], {}, '115/6/26'],
  ['勞工作業環境監測實施辦法', ['作業環境監測實施辦法'], {}, '115/6/12'],
  ['危險性機械及設備安全檢查規則', [], {}, '114/12/23'],
  ['職場霸凌防治措施準則', [], {}, '115/6/23'],
  ['勞動檢查法', [], {}, '109/6/10'],
  ['特定化學物質危害預防標準', ['特化標準'], {}, '110/9/16'],
  ['職業安全衛生法', ['職安法'], { pc: 'N0060001' }, '114/12/19'],
  ['缺氧症預防規則', [], {}, ''], ['有機溶劑中毒預防規則', [], {}, ''], ['四烷基鉛中毒預防規則', [], {}, ''], ['鉛中毒預防規則', [], {}, ''],
  ['粉塵危害預防標準', [], {}, ''], ['高溫作業勞工作息時間標準', [], {}, ''], ['起重升降機具安全規則', [], {}, ''],
  ['危害性化學品標示及通識規則', [], {}, ''], ['勞工作業場所容許暴露標準', ['容許暴露標準'], {}, ''], ['職業安全衛生標示設置準則', [], {}, ''],
  ['機械設備器具安全標準', [], {}, ''], ['高架作業勞工保護措施標準', [], {}, ''], ['異常氣壓危害預防標準', [], {}, ''],
  ['重體力勞動作業勞工保護措施標準', [], {}, ''], ['精密作業勞工視機能保護設施標準', [], {}, ''], ['勞工職業災害保險及保護法', [], {}, ''],
];
// 條文原文索引（../lawtext/index.js）：有收錄的法規一律連到全國法規資料庫那一條，修正日期也用資料庫的
(() => { const T = window.LAWTEXT && LAWTEXT.laws; if (!T) return; const have = {}; PL_LAWS.forEach(L => { have[L[0]] = 1; const t = T[L[0]]; if (t) { L[2] = { pc: t[0], t: 1 }; L[3] = t[1]; } }); for (const n in T) if (!have[n]) PL_LAWS.push([n, [], { pc: T[n][0], t: 1 }, T[n][1]]); })();
let plLawIx = null;
function plLawIdx() {
  if (plLawIx) return plLawIx;
  const all = [];
  PL_LAWS.forEach((L, i) => { all.push([L[0], i, 0]); L[1].forEach(a => all.push([a, i, 1])); });
  all.sort((a, b) => b[0].length - a[0].length);
  const map = {}; all.forEach(x => { map[x[0]] = x; });
  plLawIx = { re: new RegExp('(' + all.map(x => x[0]).join('|') + ')\\s*(?:（[^）]{0,12}）)?\\s*第\\s*([0-9０-９一二三四五六七八九十百零〇]+)\\s*(?:[-－]\\s*([0-9０-９]+)\\s*)?(?:[、，,及和]\\s*[0-9０-９]+(?:[-－][0-9０-９]+)?\\s*)*條(?:\\s*之\\s*([0-9０-９一二三四五六七八九十]+))?', 'g'), map };
  return plLawIx;
}
function plCn(s) {
  s = String(s).replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 65248));
  if (/^\d+$/.test(s)) return +s;
  const D = { 零: 0, 〇: 0, 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 }; let n = 0, cur = 0;
  for (const ch of s) { if (ch in D) cur = D[ch]; else if (ch === '十') { n += (cur || 1) * 10; cur = 0; } else if (ch === '百') { n += (cur || 1) * 100; cur = 0; } else return NaN; }
  return n + cur;
}
function lawRefs(text) {
  const out = [], seen = {}; if (!text) return out;
  const { re, map } = plLawIdx(), s = String(text).replace(/<[^>]+>/g, ''); re.lastIndex = 0; let m;
  while ((m = re.exec(s)) && out.length < 4) {
    const hit = map[m[1]]; if (!hit) continue;
    if (hit[2] && m.index > 0 && /[\u4e00-\u9fff]/.test(s[m.index - 1]) && !'依據照按與及和或並見參'.includes(s[m.index - 1])) continue; // 簡稱前面還有別的字，可能是別的法規（如「…機構管理辦法」）
    const L = PL_LAWS[hit[1]], a = plCn(m[2]), b = m[3] ? plCn(m[3]) : m[4] ? plCn(m[4]) : 0;
    if (!a || isNaN(a) || isNaN(b)) continue;
    const fl = b ? `${a}-${b}` : `${a}`; if (seen[L[0] + fl]) continue; seen[L[0] + fl] = 1;
    const url = L[2].pc ? `https://law.moj.gov.tw/LawClass/LawSingle.aspx?pcode=${L[2].pc}&flno=${fl}`
      : L[2].mol ? `https://laws.mol.gov.tw/FLAW/FLAWDOC01.aspx?id=${L[2].mol}&flno=${fl}`
        : 'https://www.google.com/search?q=' + encodeURIComponent(`${L[0]} 第 ${fl} 條 全國法規資料庫`);
    const tail = s.slice(re.lastIndex).match(/^\s*(?:第\s*([0-9０-９一二三四五六七八九十]+)\s*項)?\s*(?:第\s*([0-9０-９一二三四五六七八九十]+)\s*款)?/) || [];
    out.push({ name: L[0], fl, url, ver: L[3], pc: L[2].t ? L[2].pc : '', x: tail[1] ? plCn(tail[1]) : 0, k: tail[2] ? plCn(tail[2]) : 0 });
  }
  return out;
}
/* 條文原文：看到哪一部法規才載入那一部（lawtext/<代碼>.json） */
const LAWT = {};
const lawGet = pc => LAWT[pc] || (LAWT[pc] = fetch(`../lawtext/${pc}.json?v=${LAWTEXT.date}`).then(r => { if (!r.ok) throw r.status; return r.json(); }).catch(e => { delete LAWT[pc]; throw e; }));
const LAW_K = /^\s*[一二三四五六七八九十]+、/;
/** 條文 → 先看的重點與全文：有寫第幾款就只帶出那一款，沒寫就看整條（太長先收起來） */
function lawPick(txt, x, k) {
  const G = []; txt.split('\n').forEach(l => { if (LAW_K.test(l) || /^\s*[（(][一二三四五六七八九十]+[）)]/.test(l)) { if (G.length) return void G[G.length - 1].push(l); } G.push([l]); });   // 一項＝開頭那一行＋底下各款
  const fmt = (L, hit) => L.map(l => `<p${LAW_K.test(l) ? ' class="lawk"' : ''}>${l === hit ? `<mark>${plE(l)}</mark>` : plE(l)}</p>`).join('');
  const g = G[(x || 0) - 1] || (k ? G.find(a => a.filter(l => LAW_K.test(l)).length >= k) : null) || null, hit = g && k ? g.filter(l => LAW_K.test(l))[k - 1] : null;
  const all = fmt(txt.split('\n'), hit);
  if (hit) { let i = g.indexOf(hit) + 1; const sub = []; while (i < g.length && !LAW_K.test(g[i])) sub.push(g[i++]); return { top: fmt([g[0], hit, ...sub], hit), all: txt.length > g[0].length + hit.length + sub.join('').length + 10 ? all : '' }; }
  if (txt.length <= 260) return { top: all, all: '' };
  const first = x && g ? g[0] : G[0][0]; return { top: `<p>${plE(first.length > 200 ? first.slice(0, 200) + '…' : first)}</p>`, all };
}
function lawFill() {
  document.querySelectorAll('.lawt[data-pc]').forEach(async el => {
    const { pc, fl, x, k } = el.dataset; delete el.dataset.pc;
    try {
      const d = await lawGet(pc), t = d.a[fl]; if (!t) return el.remove();
      const p = lawPick(t, +x, +k), fut = d.e && new RegExp(`(^|[^0-9-])${fl}([^0-9-]|$)`).test(d.e[1]) && d.e[0] > new Date(Date.now() + 288e5).toISOString().slice(0, 10).replace(/-/g, '');
      el.innerHTML = `${fut ? `<p class="lawe">⚠️ 這一條有部分還沒施行：${plE(d.e[1])}</p>` : ''}${p.top}${p.all ? `<details><summary>看第 ${fl} 條全文</summary>${p.all}</details>` : ''}`;
    } catch (e) { el.remove(); }   // 離線或載入失敗：上面的連結還在
  });
}
function lawCards(text, ai) {
  const R = lawRefs(text); if (!R.length) return ''; setTimeout(lawFill, 0);
  return `<div class="lawc"><b>📜 法規依據</b>${R.map(r => `<a class="lawa" href="${r.url}" target="_blank" rel="noopener" onclick="plEv('law-card','法規依據卡片')"><b>${r.name}</b> 第 ${r.fl} 條 ↗${r.ver ? `<small>現行版本：民國 ${r.ver} 修正</small>` : ''}</a>${r.pc ? `<div class="lawt" data-pc="${r.pc}" data-fl="${r.fl}" data-x="${r.x || 0}" data-k="${r.k || 0}"><small>條文載入中…</small></div>` : ''}`).join('')}<small class="lawm">${ai ? '解析是 AI 寫的，請對照上面的條文；內容對不上，請按「發現錯誤請回報」。' : ''}${window.LAWTEXT ? `條文取自全國法規資料庫（${LAWTEXT.date} 的版本），之後若再修正以官網為準。` : '點開看條文全文，之後若再修正以官網為準。'}</small></div>`;
}

/* ===================== 2. ⭐ 收藏、📝 筆記、熟悉度、📖 背誦模式 ===================== */
const plFav = () => PL.get('oshb_fav', {});
const plNotes = () => PL.get('oshb_note', {});
const plRecite = () => { try { return localStorage.getItem('oshb_recite') === '1'; } catch (e) { return false; } };
function plReciteSet(on) { try { localStorage.setItem('oshb_recite', on ? '1' : '0'); } catch (e) { } plEv('recite-' + (on ? 'on' : 'off'), '背誦模式切換'); }
function bkFavBtn(id) { const on = !!plFav()[id]; return `<button id="bkfav" class="btn ghost" onclick="bkFav('${id}')" aria-pressed="${on}">${on ? '⭐ 已收藏' : '☆ 收藏這題'}</button>`; }
function bkFav(id) {
  const f = plFav(); if (f[id]) delete f[id]; else { f[id] = Date.now(); plEv('bank-fav', '收藏題目'); }
  PL.set('oshb_fav', f); const b = document.getElementById('bkfav'); if (b) b.outerHTML = bkFavBtn(id);
}
function bkNoteBox(id) {
  const t = plNotes()[id] || '';
  return `<details class="bknote" ${t ? 'open' : ''}><summary>📝 我的筆記${t ? '' : '（記口訣、容易搞混的地方）'}</summary><textarea id="bknt" rows="3" maxlength="500" placeholder="例如：容易和哪一題搞混、自己的記法" oninput="bkNoteSave('${id}',this.value)">${plE(t)}</textarea><small style="color:var(--mute)">自動儲存；登入 Google 後換手機也看得到。</small></details>`;
}
function bkNoteSave(id, v) {
  const n = plNotes(); v = String(v).slice(0, 500);
  if (v.trim()) n[id] = v; else delete n[id]; PL.set('oshb_note', n);
  if (!bkNoteSave.ev) { bkNoteSave.ev = 1; plEv('bank-note', '寫題目筆記'); }
}
/* 熟悉度：依作答紀錄自動判斷（[次數, 答對, 最近一次答錯]） */
function bkFam(st) {
  if (!st) return ['新題', 'var(--sub)'];
  if (st[2]) return ['不熟', 'var(--ngbg)'];
  if (st[0] >= 2 && st[1] / st[0] >= 0.8) return ['熟悉', 'var(--okbg)'];
  return ['普通', 'var(--hi2)'];
}

/* ===================== 3. 👋 首頁「先答一題看看」 ===================== */
function plNew() {
  try { const b = localStorage.getItem('oshb_bk'); if (b && b !== '{}') return false; } catch (e) { }
  try { if (typeof S !== 'undefined' && S && S.total && S.total.n) return false; } catch (e) { }
  return true;
}
let TRY = null;
function tryPick() {
  const L = MEMO.filter(m => m.d && m.d.length >= 3 && m.q.length <= 60), m = plPick(L), o = plShuf([m.a].concat(m.d.slice(0, 3)));
  TRY = { m, o, a: o.indexOf(m.a), pick: -1 };
}
function tryCard() { if (!TRY) tryPick(); return `<div class="panel trycard" id="try1">${tryInner()}</div>`; }
function tryInner() {
  const T = TRY, rev = T.pick >= 0;
  return `<div class="tryh"><b>👋 先答一題看看</b><small>免註冊、免下載，點選項就對答案</small></div>
  <div class="stem">${plE(T.m.q)}</div><div class="opts">${T.o.map((o, j) => `<button class="opt${rev ? (j === T.a ? ' ok' : j === T.pick ? ' ng' : '') : ''}" ${rev ? 'disabled' : ''} onclick="tryAns(${j})"><span class="k">${'①②③④'[j]}</span><span>${plE(o)}</span></button>`).join('')}</div>
  ${rev ? `<div class="bkres ${T.pick === T.a ? 'ok' : 'ng'}">${T.pick === T.a ? '✅ 答對了！' : '❌ 答錯了'}，答案是 <b>${plE(T.m.a)}</b></div><p style="margin:6px 0">${plE(T.m.ex)}</p>${lawCards(T.m.src)}
  <div class="row"><button class="btn" onclick="tryNext()">🔁 再一題</button><button class="btn pri" onclick="plEv('try1-bank','試答後進題庫');bankHome()">📚 練官方題庫 1,350 題</button></div>` : ''}`;
}
function tryAns(j) { if (!TRY || TRY.pick >= 0) return; TRY.pick = j; plEv('try1-answer', '首頁先答一題'); const el = document.getElementById('try1'); if (el) el.innerHTML = tryInner(); }
function tryNext() { tryPick(); const el = document.getElementById('try1'); if (el) el.innerHTML = tryInner(); plEv('try1-next', '首頁再一題'); }

/* ===================== 4. 📅 報名梯次與報檢資格 ===================== */
/* 116 年度全國技術士技能檢定（勞動部 115 年公告）；職安乙級學術科同日電腦測試，日期由辦理單位測試 14 日前掛號通知 */
const PL_ROUNDS = [['第一梯次', '1/4（一）～1/13（三）'], ['第二梯次', '4/26（一）～5/6（四）'], ['第三梯次', '8/27（五）～9/7（二）']];
function examInfoHtml() {
  return `<details class="exinfo" ontoggle="if(this.open)plEv('exinfo-open','報名梯次與報檢資格')"><summary>📅 116 年報名時間與報檢資格</summary>
  <table><tr><th>梯次</th><th>報名期間</th></tr>${PL_ROUNDS.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table>
  <p>職安乙級<b>學科、術科同一天</b>在電腦上考，考試日期由辦理單位在測試 14 天前寄掛號通知（不是簡章上的全國學科日期）。收到通知後按「設定考試日期」，每天幫你排好進度。</p>
  <p><b>報檢資格</b>（符合一項即可，同一項的條件要同時具備）：工業安全衛生相關科系畢業、修畢規定的相關學分，或具相關工作經驗並完成規定的訓練等。<b>職業安全衛生管理員的資格證明是「從業資格」，不能當報考資格文件。</b>詳細條件以技檢中心簡章為準。</p>
  <p><a href="https://skill.tcte.edu.tw/doc/YR115/115F3_Promote_4.pdf" target="_blank" rel="noopener">技檢中心報名說明（含職安乙級報檢資格）↗</a>　<a href="https://skill.tcte.edu.tw/" target="_blank" rel="noopener">技檢中心網站 ↗</a></p>
  <p style="font-size:12px;color:var(--mute)">116 年起學科測試費調為 220 元。日期如因天災等因素異動，以技檢中心公告為準。</p></details>`;
}

/* ===================== 5. ✍️ 術科電腦化模擬考 =====================
 * 比照技檢中心職安乙級術科電腦測試：10 題組、每題組 10 分、100 分鐘、60 分及格。
 * 題型依應檢人參考資料：是非、選擇（單選／複選）、配合、填空、排序、連連看、計算；複選、排序全對才給分。
 * 本站題組：計算 4、填空 1、是非 1、選擇 1、配合 1、排序 1、連連看 1。
 * 是非／複選／配合由站內已查核的「法規數據題」自動組成（把「多少」換成正確或錯誤數值），單選用觀念題；
 * 排序、連連看是作者整理的通用考點（TS_ORDER、TS_LINK）。 */
let TS = null, tsTick = null;
const tsNum = t => { const m = String(t).replace(/<[^>]+>/g, '').replace(/,/g, '').match(/-?\d+(?:\.\d+)?/); return m ? +m[0] : null; };
const tsUnit = t => String(t).replace(/<[^>]+>/g, '').replace(/,/g, '').replace(/^[^\d-]*-?\d+(?:\.\d+)?\s*/, '').trim().slice(0, 12);
function tsItem(gen) {
  for (let k = 0; k < 12; k++) {
    const q = makeQuestion(gen), c = q.opts.find(o => o.correct), v = c && tsNum(c.text);
    if (v === null || v === undefined || q.opts.filter(o => tsNum(o.text) === v).length > 1) { if (gen === 'memo') continue; else return null; }
    return { ty: 'num', q, v, unit: tsUnit(c.text), ans: '', pts: 5 };
  }
  return null;
}
const TS_ORDER = [
  { t: '依「風險評估技術指引」，請將風險評估的實施步驟依序排列。', a: ['辨識出所有之作業或工程', '辨識危害及後果', '確認現有防護設施', '評估危害的風險', '採取降低風險的控制措施', '確認採取控制措施後的殘餘風險'] },
  { t: '決定降低風險的控制措施時，請依優先順序排列。', a: ['消除危害', '以低危害的物質或方法取代', '工程控制', '管理控制', '使用個人防護具'] },
  { t: '依營造安全衛生設施標準，訂定墜落災害防止計畫時，請依風險控制的先後順序排列。', a: ['經由設計或工法之選擇，儘量使勞工於地面完成作業', '經由施工程序之變更，優先施作永久構造物之上下設備或防墜設施', '設置護欄、護蓋', '張掛安全網', '使勞工佩掛安全帶'], src: '營造安全衛生設施標準第 17 條' },
  { t: '請將工作安全分析（JSA）的步驟依序排列。', a: ['決定要分析的工作', '將工作分解成若干步驟', '找出每個步驟潛在的危害及可能的危險', '決定安全的工作方法'] },
  { t: '職業安全衛生管理系統以 PDCA 循環持續改善，請依序排列。', a: ['規劃（Plan）', '實施（Do）', '查核（Check）', '改進（Act）'] },
  { t: '工業衛生處理作業環境危害的步驟，請依序排列。', a: ['預期', '認知（辨識）', '評估', '控制'] },
  { t: '噪音危害的控制，請依優先順序排列。', a: ['音源對策（降低噪音源）', '傳播路徑對策（隔音、吸音）', '受音者對策（耳塞、耳罩等防護具）'] },
  { t: '成人心肺復甦術「叫叫 CABD」，請依步驟排列。', a: ['叫：確認意識', '叫：求救並取得 AED', 'C：胸部按壓', 'A：打開呼吸道', 'B：人工呼吸', 'D：使用 AED 電擊'] },
  { t: '依缺氧症預防規則，進入缺氧危險場所作業前，請將應辦事項依序排列。', a: ['確認該場所是否為缺氧危險場所', '指定缺氧作業主管', '實施通風換氣', '測定氧氣濃度，確認維持在 18% 以上', '置備空氣呼吸器等呼吸防護具與救援設備', '人員進入作業，並由監視人員全程監視'], src: '缺氧症預防規則第 5、16、20、21、25 條' },
  { t: '成人到院前心肺復甦（叫叫 CABD），請依序排列。', a: ['確認傷患有無意識與反應', '高聲求救，請人撥 119 並取得 AED', '檢查呼吸，若無正常呼吸立即開始胸外按壓', '每 30 次按壓搭配 2 次人工呼吸', 'AED 送達後立即貼上電擊貼片並依語音指示操作'] },
  { t: '機械設備維修前的能源隔離（上鎖掛籤，LOTO），請依序排列。', a: ['通知所有受影響的作業人員', '依正常程序停止機械設備運轉', '隔離並切斷所有能源來源', '上鎖並掛上警示標籤', '釋放殘餘能量（壓力、彈簧、重力、電容）', '試機確認確實停止，才開始維修'] },
  { t: '職業災害發生後，雇主應採取的措施請依序排列。', a: ['搶救傷患，必要時立即送醫', '採取必要措施防止災害擴大', '保持災害現場（除搶救外不得移動或破壞）', '依規定於 8 小時內通報勞動檢查機構', '調查災害原因並提出防止再發生的對策'], src: '職業安全衛生法第 37 條' },
  { t: '安全衛生工作守則從訂定到實施，請依序排列。', a: ['雇主會同勞工代表訂定', '報請勞動檢查機構備查', '公告實施', '勞工確實遵行'], src: '職業安全衛生法第 34 條' },
  { t: '局部排氣裝置中，含有害物的氣流依序會通過哪些部分？', a: ['氣罩', '吸氣導管', '空氣清淨裝置', '排氣機', '排氣導管與排氣口'] },
  { t: '新進勞工到職後，安全衛生相關事項請依序排列。', a: ['實施一般體格檢查', '實施職前安全衛生教育訓練', '告知工作場所的危害因素與預防措施', '配發個人防護具並說明正確使用方法', '現場作業指導與跟線'] },
  { t: '依職業安全衛生法，事業單位交付承攬時的安全衛生責任請依序排列。', a: ['事前告知承攬人工作環境、危害因素與應採取的措施', '承攬人再將前述事項告知再承攬人', '共同作業時設置協議組織並指定工作場所負責人', '辦理工作場所的連繫與調整', '定期或不定期實施工作場所巡視'], src: '職業安全衛生法第 26、27 條' },
  { t: '化學品分級管理（CCB）的實施步驟，請依序排列。', a: ['查閱安全資料表，辨識化學品的危害', '確認使用量與散布狀況', '決定管理等級', '依管理等級採取對應的控制措施', '定期檢討控制成效'] },
];
const TS_LINK = [
  { t: '請將火災分類與燃燒物質正確配對。', p: [['A 類火災', '普通可燃物（木材、紙張、纖維）'], ['B 類火災', '可燃性液體（汽油、溶劑、油脂）'], ['C 類火災', '通電中的電氣設備'], ['D 類火災', '可燃性金屬（鉀、鈉、鎂）']] },
  { t: '請將個人防護具與主要防護的危害正確配對。', p: [['全身背負式安全帶', '墜落'], ['耳塞、耳罩', '噪音'], ['防塵口罩', '粉塵'], ['絕緣手套', '感電']] },
  { t: '請將職業病與主要原因正確配對。', p: [['塵肺症', '吸入粉塵（如游離二氧化矽）'], ['白指症（雷諾氏現象）', '手持工具的局部振動'], ['噪音引起的聽力損失', '長期暴露於噪音'], ['減壓症', '潛水或高壓室作業後減壓不當']] },
  { t: '請將作業環境危害的分類與例子正確配對。', p: [['物理性危害', '噪音、振動、高溫'], ['化學性危害', '有機溶劑、粉塵'], ['生物性危害', '細菌、病毒'], ['人因性危害', '重複性動作、不良姿勢']] },
  { t: '請將 PDCA 各階段與工作內容正確配對。', p: [['P 規劃', '訂定政策、目標與執行計畫'], ['D 實施', '依計畫執行各項管理措施'], ['C 查核', '績效量測、稽核與檢討'], ['A 改進', '採取矯正措施、持續改善']] },
  { t: '請將安全色與代表意義正確配對。', p: [['紅色', '禁止、停止、防火'], ['黃色', '注意、警告'], ['綠色', '安全、急救、避難'], ['藍色', '指示、須遵守']] },
  { t: '請將局部排氣裝置的組成與功能正確配對。', p: [['氣罩', '在發生源把有害物吸進來'], ['導管', '輸送含有害物的氣流'], ['空氣清淨裝置', '淨化後才排到大氣'], ['排氣機', '提供氣流的動力']] },
  { t: '請將通風換氣方式與適用情形正確配對。', p: [['密閉設備', '毒性高、不希望外洩的製程'], ['局部排氣', '有固定發生源的有害物'], ['整體換氣', '低毒性、發生量少且均勻散布'], ['自然換氣', '無有害物，只需維持舒適']] },
  { t: '請將 GHS 危害圖式與代表的危害正確配對。', p: [['骷髏與交叉骨', '急毒性物質'], ['火焰', '易燃物質'], ['腐蝕', '腐蝕皮膚與金屬'], ['健康危害（人體形狀）', '致癌、生殖毒性、呼吸道過敏']] },
  { t: '請將健康檢查的種類與實施時機正確配對。', p: [['體格檢查', '僱用勞工時'], ['一般健康檢查', '在職勞工定期實施'], ['特殊健康檢查', '從事特別危害健康作業'], ['特定對象及特定項目的健康檢查', '有健康異常之虞，經主管機關指定']] },
  { t: '請將職業災害統計指標與定義正確配對。', p: [['失能傷害頻率 FR', '每百萬經歷工時的失能傷害次數'], ['失能傷害嚴重率 SR', '每百萬經歷工時的總損失日數'], ['失能傷害平均損失日數', '總損失日數除以失能傷害次數'], ['年千人率', '每千名勞工的職業災害人數']] },
  { t: '請將墜落預防設施與使用時機正確配對。', p: [['護蓋', '地面或樓板的開口部'], ['護欄', '開口部與高處作業平台周邊'], ['安全網', '無法設置護欄或護蓋時'], ['安全帶', '前述設施都無法設置時的最後手段']] },
  { t: '請將感電預防措施與作用正確配對。', p: [['接地', '漏電時把電流導入大地'], ['漏電斷路器', '漏電或感電時自動切斷電源'], ['絕緣用防護具', '隔絕人體與帶電體'], ['檢電器', '作業前確認確實停電']] },
  { t: '請將滅火方法與原理正確配對。', p: [['冷卻法', '把溫度降到燃點以下'], ['窒息法', '隔絕氧氣，例如覆蓋或泡沫'], ['拆除法', '移除周圍的可燃物'], ['抑制法', '阻斷燃燒的連鎖反應']] },
  { t: '請將噪音控制對策與做法正確配對。', p: [['音源控制', '更換低噪音機械、加裝消音器'], ['傳播路徑控制', '設置隔音牆、吸音材'], ['受音者控制', '配戴耳塞耳罩、縮短暴露時間'], ['管理控制', '輪班調整、限制進入高噪音區']] },
];
const tsMemoPool = () => MEMO.filter(m => m.d && m.d.length >= 2 && (m.q.match(/多少/g) || []).length === 1);
const tsUnitOf = v => { const m = String(v).match(/^.*?\d[\d.,]*\s*(\S.*)$/); return m ? m[1] : ''; };
function tsFill(q, v, blank) {
  const i = q.indexOf('多少'); let after = q.slice(i + 2), put = v; const u = tsUnitOf(v);
  if (u && after.startsWith(u)) { if (blank) after = after.slice(u.length); else put = String(v).slice(0, String(v).length - u.length).trim(); }
  return (q.slice(0, i) + (blank ? '＿＿＿' : put) + after).replace(/[？?]\s*$/, '');
}
function tsStmt(m, truth) { const v = truth ? m.a : plPick(m.d); return { s: tsFill(m.q, v) + '。', ok: !!truth, m }; }
/* W＝只練錯題時傳進來的法規數值錯題池；不夠組一題就用一般池補滿 */
let tsTopped = 0;   // 只練錯題時，錯題不夠而用一般題補了幾筆（要據實告訴使用者）
const tsMemoPick = (n, W) => { const all = tsMemoPool(); if (!W) return plShuf(all).slice(0, n); const w = plShuf(W).slice(0, n); if (w.length >= n) return w; tsTopped += n - w.length; return w.concat(plShuf(all.filter(m => !W.includes(m))).slice(0, n - w.length)); };
function tsGTf(W) {
  const P = tsMemoPick(5, W), tr = plShuf([1, 1, 0, 0, Math.random() < .5 ? 1 : 0]);
  return { t: '⭕ 是非題', items: [{ ty: 'tf', st: P.map((m, k) => tsStmt(m, tr[k])), ans: [], pts: 2 }] };
}
function tsGChoice(W, o) {
  const CA = CONCEPTS.filter(c => c.d && c.d.length >= 3);
  const CW = o ? CA.filter(c => o[sdwKey('c:', c.q)]) : null;
  if (CW && CW.length < 2) tsTopped += 2 - CW.length;
  const C = plShuf(CW && CW.length >= 2 ? CW : CA).slice(0, 2);
  const sc = C.map(c => { const o = plShuf([c.a].concat(c.d.slice(0, 3).map(d => Array.isArray(d) ? d[0] : d))); return { ty: 'sc', stem: c.q, opts: o, a: o.indexOf(c.a), ans: -1, pts: 3, ex: c.ex }; });
  const P = tsMemoPick(4, W), nT = Math.random() < .5 ? 2 : 3, tr = plShuf(P.map((m, k) => k < nT)), st = P.map((m, k) => tsStmt(m, tr[k]));
  return { t: '🔘 選擇題（單選＋複選）', items: sc.concat({ ty: 'mc', stem: '下列敘述何者正確？', opts: st.map(x => x.s), a: st.map((x, k) => x.ok ? k : -1).filter(k => k >= 0), ans: [], pts: 4, st }) };
}
function tsGMatch(W) {
  for (let n = 0; n < 30; n++) {
    const P = tsMemoPick(4, W), ans = P.map(m => m.a); if (P.length < 4 || new Set(ans).size < 4) continue;
    const ext = plShuf([].concat(...P.map(m => m.d)).filter(d => !ans.includes(d))).filter((d, i, a) => a.indexOf(d) === i).slice(0, 2), opts = plShuf(ans.concat(ext));
    return { t: '🔗 配合題', items: [{ ty: 'match', stems: P.map(m => tsFill(m.q, m.a, true)), opts, a: ans.map(x => opts.indexOf(x)), ans: [], pts: 2.5, P }] };
  }
  return tsGTf();
}
function tsGOrder(O) {
  O = O || plPick(TS_ORDER); let show; do { show = plShuf(O.a.map((_, i) => i)); } while (show.every((x, i) => x === i));
  return { t: '🔢 排序題', items: [{ ty: 'order', stem: O.t, its: O.a, show, ans: [], pts: 10, src: O.src }] };
}
function tsGLink(L) {
  L = L || plPick(TS_LINK); let r; do { r = plShuf([0, 1, 2, 3]); } while (r.every((x, i) => x === i));
  return { t: '🔀 連連看', items: [{ ty: 'link', stem: L.t, left: L.p.map(p => p[0]), right: r.map(i => L.p[i][1]), a: [0, 1, 2, 3].map(i => r.indexOf(i)), ans: [], pts: 2.5 }] };
}
/* ── 單練錯題紀錄（學員許願：單練要記錯題、事後能只練錯的）──
   七種題型的「一題」定義不同：排序／連連看／單選是一整題，是非／複選／配合是由
   多筆法規數值組出來的，所以錯題記到「那一筆數值」而不是整組。計算與填空本來就
   走 rec()，這裡只多記 gen 讓單練能篩。
   鍵用雜湊壓短，否則整段題幹存進 localStorage 會太肥。 */
const SDW_K = 'oshb_sdw';
const sdwH = t => { let h = 5381; for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
const sdwKey = (ty, t) => ty + sdwH(String(t || ''));
function sdwGet() { try { return JSON.parse(localStorage.getItem(SDW_K) || '{}') || {}; } catch (e) { return {}; } }
function sdwSet(o) { try { localStorage.setItem(SDW_K, JSON.stringify(o)); } catch (e) { } }
/* 答錯就記、答對就移除 */
function sdwMark(ty, t, wrong) {
  const k = sdwKey(ty, t), o = sdwGet();
  if (wrong) { if (o[k]) return; o[k] = 1; } else { if (!o[k]) return; delete o[k]; }
  sdwSet(o);
}
const sdwHas = (ty, t) => !!sdwGet()[sdwKey(ty, t)];
/* 某個單練題型目前累積幾題錯題 */
function sdwCount(ty) {
  const o = sdwGet(), has = (p, t) => !!o[sdwKey(p, t)];
  if (ty === 'order') return TS_ORDER.filter(x => has('o:', x.t)).length;
  if (ty === 'link') return TS_LINK.filter(x => has('l:', x.t)).length;
  if (ty === 'choice') return CONCEPTS.filter(c => has('c:', c.q)).length + tsMemoPool().filter(m => has('m:', m.q)).length;
  if (ty === 'tf' || ty === 'match') return tsMemoPool().filter(m => has('m:', m.q)).length;
  if (ty === 'fill' || ty === 'calc') return Object.keys(o).filter(k => k.indexOf('g:') === 0).length;
  return 0;
}
/* 一組題目作答完，把每一筆的對錯寫進錯題清單 */
function sdwRecord(items) {
  const o = sdwGet(); let dirty = false;
  const put = (ty, t, wrong) => {
    const k = sdwKey(ty, t);
    if (wrong) { if (!o[k]) { o[k] = 1; dirty = true; } }
    else if (o[k]) { delete o[k]; dirty = true; }
  };
  items.forEach(x => {
    switch (x.ty) {
      case 'order': put('o:', x.stem, tsPts(x) <= 0); break;
      case 'link': x.left.forEach((_, k) => { if (x.ans[k] !== x.a[k]) put('l:', x.stem, true); });
        if (x.left.every((_, k) => x.ans[k] === x.a[k])) put('l:', x.stem, false); break;
      case 'sc': put('c:', x.stem, x.ans !== x.a); break;
      case 'tf': (x.st || []).forEach((st, k) => { if (st && st.m) put('m:', st.m.q, x.ans[k] !== (st.ok ? 'O' : 'X')); }); break;
      case 'mc': (x.st || []).forEach((st, k) => { if (st && st.m) put('m:', st.m.q, x.ans.includes(k) !== !!st.ok); }); break;
      case 'match': (x.P || []).forEach((m, k) => { if (m) put('m:', m.q, x.ans[k] !== x.a[k]); }); break;
      case 'num': if (x.q && x.q.gen) put('g:', x.q.gen, tsPts(x) <= 0); break;
    }
  });
  if (dirty) sdwSet(o);
}

const TS_DRILL = [
  ['order', '🔢', '排序題', '步驟與優先順序・錯一個就全錯，最該練'],
  ['link', '🔀', '連連看', '左右四組配對'],
  ['match', '🔗', '配合題', '法規數值填進選項'],
  ['tf', '⭕', '是非題', '法規數值的敘述對不對'],
  ['choice', '🔘', '選擇題', '單選＋複選'],
  ['fill', '✏️', '填空題', '法規數值直接填'],
  ['calc', '🧮', '計算題', '各單元計算考點'],
];
function sDrillHome() {
  setNav('mock'); drill = null; mock = null; TS = null; clearInterval(tsTick);
  $('#app').innerHTML = `<div class="panel"><h1 style="margin-top:0">🎯 術科題型單練</h1><p class="sub">術科模擬考是 7 種題型混著出。這裡一次只練一種、不限時間，做完馬上逐題檢討——想補哪一型就練哪一型。</p>
  <div class="grid comp list1">${TS_DRILL.map(([k, ic, nm, d]) => { const w = sdwCount(k); return `<button class="ucard" onclick="sDrill('${k}')"><span class="ic">${ic}</span><b>${nm}</b><small>${d}</small>${w ? `<small><b class="rx">錯題 ${w} 題</b></small>` : ''}</button>${w ? `<button class="btn ghost sdwb" onclick="sDrill('${k}',1)">🎯 只練${nm}錯過的（${w}）</button>` : ''}`; }).join('')}</div>
  ${TS_DRILL.some(([k]) => sdwCount(k)) ? '<p class="sub" style="margin:6px 0 0">錯題是你之前在單練或術科模擬考答錯的；再練一次答對就會自動移除。</p>' : '<p class="sub" style="margin:6px 0 0">練過之後，答錯的會記下來，這裡就會出現「只練錯過的」。</p>'}
  <div class="row"><button class="btn" onclick="sMock()">改做完整術科模擬考</button><button class="btn ghost" onclick="go('home')">回首頁</button></div></div>` + foot();
  window.scrollTo(0, 0); plEv('sdrill-open', '術科題型單練頁');
}
function sDrill(ty, only) {
  setNav('mock'); drill = null; mock = null;
  const N = 5, groups = [];
  /* only＝只練錯過的。各題型的錯題池不一樣：排序／連連看／單選篩整題，
     是非／複選／配合篩「那一筆法規數值」，計算／填空篩題目產生器。
     錯題不夠出一組時不硬湊，下面會用一般題補滿並在說明裡講清楚。 */
  const o = only ? sdwGet() : null;
  const wr = (p, t) => !only || !!o[sdwKey(p, t)];
  const MEMO_W = only ? tsMemoPool().filter(m => o[sdwKey('m:', m.q)]) : null;
  let topped = 0; tsTopped = 0;
  /* 錯題很少時不要把同幾筆重複出滿 5 組 */
  const per = { tf: 5, choice: 4, match: 4 }[ty];
  const NG = (only && per && MEMO_W) ? Math.max(1, Math.min(N, Math.ceil(MEMO_W.length / per))) : N;
  const pool = (all, p, key) => { if (!only) return all; const w = all.filter(x => o[sdwKey(p, key(x))]); if (w.length >= N) return w; topped += N - w.length; return w.concat(plShuf(all.filter(x => !o[sdwKey(p, key(x))])).slice(0, N - w.length)); };
  const fill1 = () => { const it = []; for (let g = 0; g < 40 && it.length < 2; g++) { const x = tsItem('memo'); if (x) it.push(x); } return it.length === 2 ? { t: '✏️ 填空題（法規數值）', items: it } : null; };
  if (ty === 'order') plShuf(pool(TS_ORDER, 'o:', x => x.t)).slice(0, N).forEach(o2 => groups.push(tsGOrder(o2)));
  else if (ty === 'link') plShuf(pool(TS_LINK, 'l:', x => x.t)).slice(0, N).forEach(l => groups.push(tsGLink(l)));
  else if (ty === 'fill') { for (let k = 0; k < N; k++) { const g = fill1(); if (g) groups.push(g); } }
  else if (ty === 'calc') {
    for (const [, u] of plShuf(Object.entries(UNITS).filter(([k]) => !['concept', 'memo'].includes(k)))) {
      if (groups.length === N) break;
      const gs = plShuf(u.gens), it = []; for (const g of gs.concat(gs)) { const x = tsItem(g); if (x) it.push(x); if (it.length === 2) break; }
      if (it.length === 2) groups.push({ t: `🧮 計算題｜${u.icon} ${u.name}`, calc: true, items: it });
    }
  } else { const f = { tf: tsGTf, choice: tsGChoice, match: tsGMatch }[ty]; if (f) for (let k = 0; k < NG; k++) { const g = f(MEMO_W, o); if (g) groups.push(g); } }
  if (!groups.length) { alert('這個題型目前出不出來，先換一種練習。'); return sDrillHome(); }
  TS = { g: groups, i: 0, t0: Date.now(), end: Date.now() + 864e5, sel: null, lk: null, tool: null, draw: null, er: false, drill: ty, only: !!only };
  clearInterval(tsTick); tsShow(); plEv(only ? 'sdrill-wrong' : 'sdrill-start', (only ? '只練錯題：' : '術科題型單練開始：') + ty);
  const nm = (TS_DRILL.find(d => d[0] === ty) || [, , ''])[2];
  say('cross', only
    ? `只練<b>${nm}</b>裡你答錯過的，共 ${groups.length} 題組。` + (topped ? `錯題不夠，補了 ${topped} 組一般題。` : '') + (tsTopped ? `錯題不夠出滿，補了 ${tsTopped} 筆一般題。` : '') + `這一輪答對的會從錯題清單移除。`
    : `只練<b>${nm}</b>，共 ${groups.length} 題組、不限時間。做完按「看結果」會逐題檢討，排序題還會告訴你對了幾個位置。`);
}
function sMock() {
  setNav('mock'); drill = null; mock = null;
  const calcUnits = Object.entries(UNITS).filter(([k]) => !['concept', 'memo'].includes(k)), groups = [];
  for (const [, u] of plShuf(calcUnits)) {
    if (groups.length === 4) break;
    const gs = plShuf(u.gens), it = []; for (const g of gs.concat(gs)) { const x = tsItem(g); if (x) it.push(x); if (it.length === 2) break; }
    if (it.length === 2) groups.push({ t: `🧮 計算題｜${u.icon} ${u.name}`, calc: true, items: it });
  }
  const fill = () => { const it = []; while (it.length < 2) { const x = tsItem('memo'); if (x) it.push(x); } return { t: '✏️ 填空題（法規數值）', items: it }; };
  while (groups.length < 4) groups.push(fill());
  groups.push(fill(), tsGTf(), tsGChoice(), tsGMatch(), tsGOrder(), tsGLink());
  TS = { g: plShuf(groups), i: 0, t0: Date.now(), end: Date.now() + 100 * 60000, sel: null, lk: null, tool: null, draw: null, er: false };
  clearInterval(tsTick); tsTick = setInterval(() => { if (!TS) return clearInterval(tsTick); const e = document.getElementById('tsT'), left = TS.end - Date.now(); if (left <= 0) { tsEnd(true); return; } if (e) e.textContent = '⏱ 剩 ' + mmss(left); }, 1000);
  examStart('術科', () => TS ? { left: TS.end - Date.now(), pos: `第 ${TS.i + 1} / 10 題組` } : null); tsShow(); plEv('smock-start', '術科模擬考開始');
  say('cross', '術科模擬考開始！比照電腦測試：<b>10 題組、每題組 10 分、100 分鐘</b>，有是非、選擇、配合、填空、排序、連連看、計算 7 種題型。右下方有計算機和小畫家，不確定的題組可以先標記。');
}
function tsSave() { if (!TS) return; document.querySelectorAll('.tsin').forEach(el => { const x = TS.g[TS.i].items[+el.dataset.j]; if (x) x.ans = el.value.trim(); }); }
function tsItDone(x) {
  switch (x.ty) {
    case 'num': return x.ans !== '';
    case 'tf': return x.st.every((_, k) => x.ans[k]);
    case 'sc': return x.ans >= 0;
    case 'mc': return x.ans.length > 0;
    case 'match': return x.stems.every((_, k) => x.ans[k] != null);
    case 'order': return x.its.every((_, k) => x.ans[k] != null);
    case 'link': return x.left.every((_, k) => x.ans[k] != null);
  }
  return false;
}
const tsGDone = g => g.items.every(tsItDone);
const tsLeft = () => TS.g.reduce((n, g) => n + g.items.filter(x => !tsItDone(x)).length, 0);
function tsOvHtml() { return TS.g.map((g, k) => `<button class="btn ${k === TS.i ? 'pri' : 'ghost'}" style="min-width:48px;padding:6px 10px" onclick="tsJump(${k})">${k + 1}${tsGDone(g) ? '✓' : ''}${g.flag ? '🚩' : ''}</button>`).join(''); }
const TS_R = {
  num: (x, j) => `<h3><span>(${j + 1})</span>${x.pts} 分</h3><div class="stem">${x.q.stem}</div><label style="display:flex;gap:8px;align-items:center;margin-top:8px">答：<input class="tsin" data-j="${j}" inputmode="decimal" autocomplete="off" value="${plE(x.ans)}" oninput="tsNumIn(${j},this.value)" placeholder="輸入數值" style="flex:1;min-width:0;padding:10px;border:1px solid var(--line);border-radius:10px;font:inherit">${x.unit ? `<span>${plE(x.unit)}</span>` : ''}</label>`,
  tf: (x, j) => `<h3><span>(${j + 1})</span>每小題 ${x.pts} 分</h3><p class="tshint">判斷下列敘述是否正確：⭕ 正確、❌ 錯誤</p>${x.st.map((s, k) => `<div class="tstf"><span>${k + 1}. ${plE(s.s)}</span><span class="tsb"><button class="${x.ans[k] === 'O' ? 'on' : ''}" onclick="tsTF(${j},${k},'O')" aria-label="正確">⭕</button><button class="${x.ans[k] === 'X' ? 'on' : ''}" onclick="tsTF(${j},${k},'X')" aria-label="錯誤">❌</button></span></div>`).join('')}`,
  sc: (x, j) => `<h3><span>(${j + 1})</span>單選・${x.pts} 分</h3><div class="stem">${plE(x.stem)}</div>${x.opts.map((o, k) => `<button class="tsopt${x.ans === k ? ' on' : ''}" onclick="tsSC(${j},${k})"><i class="rd"></i><span>${plE(o)}</span></button>`).join('')}`,
  mc: (x, j) => `<h3><span>(${j + 1})</span>複選・${x.pts} 分（全對才給分）</h3><div class="stem">${plE(x.stem)}</div>${x.opts.map((o, k) => `<button class="tsopt${x.ans.includes(k) ? ' on' : ''}" onclick="tsMC(${j},${k})"><i class="ck"></i><span>${plE(o)}</span></button>`).join('')}`,
  match: (x, j) => `<h3><span>(${j + 1})</span>每格 ${x.pts} 分</h3><p class="tshint">先點下方選項、再點空格填入（電腦上也可以直接拖曳）；選項可以重複使用，點已填的空格可清除。</p>${x.stems.map((s, k) => `<div class="tsm">${k + 1}. ${plE(s).replace('＿＿＿', `<button class="slot${x.ans[k] != null ? ' full' : ''}" ondragover="event.preventDefault()" ondrop="tsDrop(event,${j},${k})" onclick="tsSlot(${j},${k})">${x.ans[k] != null ? plE(x.opts[x.ans[k]]) : '　？　'}</button>`)}</div>`).join('')}<div class="pool">${x.opts.map((o, k) => `<button class="chip${TS.sel && TS.sel.j === j && TS.sel.k === k ? ' on' : ''}" draggable="true" ondragstart="event.dataTransfer.setData('text','${k}')" onclick="tsChip(${j},${k})">${plE(o)}</button>`).join('')}</div>`,
  order: (x, j) => { const used = new Set(x.ans.filter(v => v != null)); return `<h3><span>(${j + 1})</span>${x.pts} 分（全對才給分）</h3><div class="stem">${plE(x.stem)}</div><p class="tshint">依序點選下方項目放進 1、2、3…（電腦上也可以拖曳到格子）；點格子可以取出。</p><ol class="tsord">${x.its.map((_, k) => `<li><button class="slot${x.ans[k] != null ? ' full' : ''}" ondragover="event.preventDefault()" ondrop="tsDrop(event,${j},${k})" onclick="tsOrdSlot(${j},${k})">${x.ans[k] != null ? plE(x.its[x.ans[k]]) : '　'}</button></li>`).join('')}</ol><div class="pool">${x.show.filter(i => !used.has(i)).map(i => `<button class="chip" draggable="true" ondragstart="event.dataTransfer.setData('text','${i}')" onclick="tsOrdPick(${j},${i})">${plE(x.its[i])}</button>`).join('') || '<small>都排好了，可以再檢查一次。</small>'}</div>`; },
  link: (x, j) => `<h3><span>(${j + 1})</span>每組 ${x.pts} 分</h3><div class="stem">${plE(x.stem)}</div><p class="tshint">先點左邊、再點右邊連成一對；點已連好的左邊可以取消。</p><div class="tslk"><div>${x.left.map((l, k) => `<button class="lk${TS.lk && TS.lk.j === j && TS.lk.k === k ? ' on' : ''}${x.ans[k] != null ? ' full' : ''}" onclick="tsLinkL(${j},${k})"><b>${'ABCD'[k]}</b>${plE(l)}</button>`).join('')}</div><div>${x.right.map((r, k) => { const who = x.ans.indexOf(k); return `<button class="lk${who >= 0 ? ' full' : ''}" onclick="tsLinkR(${j},${k})">${who >= 0 ? `<b>${'ABCD'[who]}</b>` : '<b class="o">○</b>'}${plE(r)}</button>`; }).join('')}</div></div>`,
};
const tsRender = (x, j) => `<div class="stage tsit" id="tsit${j}">${TS_R[x.ty](x, j)}</div>`;
function tsToolHtml(G0) {
  const t = TS.tool || (G0.calc ? 'calc' : '');
  return t === 'calc' ? calcBox() : t === 'draw' ? `<div class="tsdraw"><canvas id="tsCv" width="640" height="320"></canvas><div class="row" style="margin-top:6px"><button class="btn ghost" id="tsPen0" onclick="tsPen(0)">✏️ 筆</button><button class="btn ghost" id="tsPen1" onclick="tsPen(1)">🧽 橡皮擦</button><button class="btn ghost" onclick="tsDrawClear()">🗑 清除</button></div><small style="color:var(--mute)">小畫家只當計算草稿，不計分；換題組會保留。</small></div>` : '';
}
function tsShow() {
  const G0 = TS.g[TS.i], N = TS.g.length, DR = TS.drill, done = TS.g.filter(tsGDone).length;
  $('#app').innerHTML = `<div class="prog"><i style="width:${Math.round(done / N * 100)}%"></i></div><div class="panel"><div class="badges"><span class="bd lv">第 ${TS.i + 1} / ${N} 題組${DR ? '' : '（10 分）'}</span><span class="bd" id="tsT">${DR ? '🎯 單練・不限時' : '⏱ 剩 ' + mmss(TS.end - Date.now())}</span><span class="bd" id="tsdone">已完成 ${done} / ${N}</span>${G0.flag ? '<span class="bd" style="background:var(--ngbg)">🚩 已標記</span>' : ''}</div>
  <h2 style="margin:6px 0">${G0.t}</h2>${G0.items.map(tsRender).join('')}
  <div class="tstools"><button class="btn ghost" onclick="tsTool('calc')">🧮 計算機</button><button class="btn ghost" onclick="tsTool('draw')">🖍 小畫家</button><button class="btn ghost" onclick="tsFlag()">${G0.flag ? '取消標記' : '🚩 標記這題組'}</button></div><div id="tstool">${tsToolHtml(G0)}</div>
  <div class="row"><button class="btn" onclick="tsGo(-1)" ${TS.i ? '' : 'disabled'}>◀ 上一題組</button><button class="btn pri" onclick="tsGo(1)">${TS.i === N - 1 ? (DR ? '看結果 ✔' : '交卷 ✔') : '下一題組 ▶'}</button></div>
  <div style="font-size:13px;color:var(--mute)">作答總覽（✓＝已作答完、🚩＝標記）</div><div class="tsov" id="tsov">${tsOvHtml()}</div>
  <div class="row"><button class="btn ghost" onclick="tsEnd()">${DR ? '看結果' : '交卷'}</button><button class="btn ghost" onclick="if(confirm(TS.drill?'放棄這次練習？':'放棄這次模擬考？')){TS=null;clearInterval(tsTick);examEnd();go('home')}">放棄</button></div></div>`;
  if ((TS.tool || '') === 'draw') tsDrawInit();
  window.scrollTo(0, 0);
}
function tsIt(j) { return TS.g[TS.i].items[j]; }
function tsMeta() { const d = document.getElementById('tsdone'), ov = document.getElementById('tsov'); if (d) d.textContent = `已完成 ${TS.g.filter(tsGDone).length} / 10`; if (ov) ov.innerHTML = tsOvHtml(); }
function tsUpd(j) { const el = document.getElementById('tsit' + j); if (el) el.outerHTML = tsRender(tsIt(j), j); tsMeta(); }
function tsNumIn(j, v) { const x = tsIt(j); if (x) x.ans = String(v).trim(); tsMeta(); }
function tsTF(j, k, v) { const x = tsIt(j); x.ans[k] = x.ans[k] === v ? undefined : v; tsUpd(j); }
function tsSC(j, k) { tsIt(j).ans = k; tsUpd(j); }
function tsMC(j, k) { const x = tsIt(j), i = x.ans.indexOf(k); if (i >= 0) x.ans.splice(i, 1); else x.ans.push(k); tsUpd(j); }
function tsChip(j, k) { TS.sel = TS.sel && TS.sel.j === j && TS.sel.k === k ? null : { j, k }; tsUpd(j); }
function tsSlot(j, k) { const x = tsIt(j); if (TS.sel && TS.sel.j === j) x.ans[k] = TS.sel.k; else if (x.ans[k] != null) x.ans[k] = null; tsUpd(j); }
function tsDrop(e, j, k) {
  e.preventDefault(); const v = parseInt(e.dataTransfer.getData('text'), 10), x = tsIt(j); if (isNaN(v)) return;
  if (x.ty === 'order') { const p = x.ans.indexOf(v); if (p >= 0) x.ans[p] = null; } x.ans[k] = v; tsUpd(j);
}
function tsOrdPick(j, i) { const x = tsIt(j); let k = 0; while (x.ans[k] != null) k++; if (k < x.its.length) x.ans[k] = i; tsUpd(j); }
function tsOrdSlot(j, k) { tsIt(j).ans[k] = null; tsUpd(j); }
function tsLinkL(j, k) {
  const x = tsIt(j), me = TS.lk && TS.lk.j === j && TS.lk.k === k;
  if (x.ans[k] != null && !me) { x.ans[k] = null; TS.lk = null; } else TS.lk = me ? null : { j, k };
  tsUpd(j);
}
function tsLinkR(j, r) {
  const x = tsIt(j), p = x.ans.indexOf(r);
  if (!TS.lk || TS.lk.j !== j) { if (p >= 0) { x.ans[p] = null; tsUpd(j); } return; }
  if (p >= 0) x.ans[p] = null; x.ans[TS.lk.k] = r; TS.lk = null; tsUpd(j);
}
function tsTool(t) {
  const G0 = TS.g[TS.i], cur = TS.tool || (G0.calc ? 'calc' : '');
  TS.tool = cur === t ? 'none' : t; const el = document.getElementById('tstool'); if (el) el.innerHTML = tsToolHtml(G0);
  if (TS.tool === 'draw') tsDrawInit(); plEv('smock-tool-' + t, '術科模擬考工具');
}
function tsFlag() { const G0 = TS.g[TS.i]; G0.flag = !G0.flag; tsShow(); }
function tsGo(d) { tsSave(); const L = TS.g.length - 1; if (d > 0 && TS.i === L) return tsEnd(); tsJump(Math.max(0, Math.min(L, TS.i + d))); }
function tsJump(k) { tsSave(); TS.i = k; TS.sel = null; TS.lk = null; if (TS.tool !== 'draw') TS.tool = null; tsShow(); }
function tsPen(er) { TS.er = !!er; tsPenUi(); }
function tsPenUi() { const a = document.getElementById('tsPen0'), b = document.getElementById('tsPen1'); if (a) a.classList.toggle('on', !TS.er); if (b) b.classList.toggle('on', !!TS.er); }
function tsDrawClear() { TS.draw = null; tsDrawInit(); }
function tsDrawInit() {
  const c = document.getElementById('tsCv'); if (!c) return; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  if (TS.draw) { const im = new Image(); im.onload = () => g.drawImage(im, 0, 0); im.src = TS.draw; }
  let on = false, lx = 0, ly = 0;
  const pos = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height]; };
  c.onpointerdown = e => { on = true; [lx, ly] = pos(e); try { c.setPointerCapture(e.pointerId); } catch (er) { } };
  c.onpointermove = e => { if (!on) return; const [x, y] = pos(e); g.strokeStyle = TS.er ? '#fff' : '#14213d'; g.lineWidth = TS.er ? 18 : 2.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(lx, ly); g.lineTo(x, y); g.stroke(); lx = x; ly = y; };
  c.onpointerup = c.onpointercancel = () => { if (on) { on = false; try { TS.draw = c.toDataURL('image/png'); } catch (er) { } } };
  tsPenUi();
}
function tsOk(x) { const a = tsNum(x.ans); if (a === null) return false; const v = x.v; return Math.abs(a - v) <= Math.max(Math.abs(v) * 0.02, 0.011); }
function tsPts(x) {
  switch (x.ty) {
    case 'num': return tsOk(x) ? x.pts : 0;
    case 'tf': return x.st.reduce((s, y, k) => s + (x.ans[k] === (y.ok ? 'O' : 'X') ? x.pts : 0), 0);
    case 'sc': return x.ans === x.a ? x.pts : 0;
    case 'mc': return x.ans.length === x.a.length && x.a.every(k => x.ans.includes(k)) ? x.pts : 0;
    case 'match': case 'link': return x.a.reduce((s, y, k) => s + (x.ans[k] === y ? x.pts : 0), 0);
    case 'order': return x.its.every((_, k) => x.ans[k] === k) ? x.pts : 0;
  }
  return 0;
}
const tsMax = x => x.ty === 'tf' ? x.st.length * x.pts : x.ty === 'match' ? x.stems.length * x.pts : x.ty === 'link' ? x.left.length * x.pts : x.pts;
const tsFmt = n => (Math.round(n * 10) / 10).toString();
/** 計算題詳解。題目物件（makeQuestion 產生的）本來就帶 known／formula／steps／check，
 *  練習模式的 feedback() 有用，術科模擬考與題型單練的檢討頁卻只印「你的答案／正確答案」，
 *  學員反映「計算題沒有詳解要怎麼背答案」。收合起來，想看再點開。 */
function tsCalcSol(q) {
  if (!q) return '';
  const fx = q.formula && q.formula.expr && q.formula.expr !== '—' ? q.formula : null;
  if (!fx && !(q.steps && q.steps.length)) return '';
  let h = '<details class="tscalc" style="margin:6px 0 0"><summary style="cursor:pointer;font-weight:700">🧮 看詳解（怎麼算出來的）</summary><div style="margin-top:6px">';
  if (q.known && q.known.length) h += `<p style="margin:0 0 4px"><b>已知</b>：${q.known.map(plE).join('；')}</p>`;
  if (fx) {
    h += `<div class="formula">${plE(fx.expr)}</div>`;
    if (fx.vars) h += `<p style="margin:4px 0 0"><small>${plE(fx.vars)}</small></p>`;
    if (fx.cond) h += `<p style="margin:2px 0 0"><small>⚠ ${plE(fx.cond)}</small></p>`;
  }
  if (q.steps && q.steps.length) h += `<ol class="steps" style="margin:6px 0 0">${q.steps.map((t) => `<li>${t}</li>`).join('')}</ol>`;
  if (q.check) h += `<p style="margin:6px 0 0">🔎 ${plE(q.check)}</p>`;
  return h + (window.CXG ? CXG.card(q) : '') + '</div></details>'; // 計算機按法（cxg.js）
}
function tsRev(x) {
  const mk = c => `<span class="${c ? 'rk' : 'rx'}">${c ? '✔' : '✘'}</span>`, your = v => v == null || v === '' ? '未作答' : v;
  switch (x.ty) {
    case 'num': { const c = tsOk(x), cor = x.q.opts.find(o => o.correct); return `<div class="tsr ${c ? 'g' : 'b'}">${mk(c)} <span>${x.q.stem}</span><div>你的答案：<b>${plE(your(x.ans))}</b>　正確答案：<b>${cor ? cor.text : x.v}</b></div>${tsCalcSol(x.q)}${x.q.src ? lawCards(x.q.src) : ''}</div>`; }
    case 'tf': return x.st.map((s, k) => { const c = x.ans[k] === (s.ok ? 'O' : 'X'); return `<div class="tsr ${c ? 'g' : 'b'}">${mk(c)} ${plE(s.s)}<br><small>正確：${s.ok ? '⭕ 正確' : `❌ 錯誤（應為「${plE(s.m.a)}」）`}｜你答：${x.ans[k] === 'O' ? '⭕' : x.ans[k] === 'X' ? '❌' : '未作答'}｜依據：${plE(s.m.src || '')}</small></div>`; }).join('');
    case 'sc': { const c = x.ans === x.a; return `<div class="tsr ${c ? 'g' : 'b'}">${mk(c)} ${plE(x.stem)}<div>你的答案：<b>${x.ans >= 0 ? plE(x.opts[x.ans]) : '未作答'}</b>　正確答案：<b>${plE(x.opts[x.a])}</b></div>${x.ex ? `<small>${plE(x.ex)}</small>${lawCards(x.ex)}` : ''}</div>`; }
    case 'mc': { const c = tsPts(x) > 0; return `<div class="tsr ${c ? 'g' : 'b'}">${mk(c)} ${plE(x.stem)}（複選）${x.st.map((s, k) => `<div style="margin:4px 0">${x.ans.includes(k) ? '☑' : '☐'} ${plE(s.s)} — ${s.ok ? '<b class="rk">正確敘述</b>' : `<b class="rx">錯誤</b>（應為「${plE(s.m.a)}」）`}</div>`).join('')}</div>`; }
    case 'match': return x.stems.map((s, k) => { const c = x.ans[k] === x.a[k]; return `<div class="tsr ${c ? 'g' : 'b'}">${mk(c)} ${plE(s).replace('＿＿＿', `<b>${x.ans[k] != null ? plE(x.opts[x.ans[k]]) : '（未填）'}</b>`)}${c ? '' : `　正確：<b>${plE(x.opts[x.a[k]])}</b>`}<br><small>依據：${plE(x.P[k].src || '')}</small></div>`; }).join('');
    case 'order': { const c = tsPts(x) > 0, hit = x.its.filter((_, k) => x.ans[k] === k).length; return `<div class="tsr ${c ? 'g' : 'b'}">${mk(c)} ${plE(x.stem)}${c ? '' : `<br><small class="rx">位置正確 ${hit} / ${x.its.length}——排序題全對才給分</small>`}<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px"><div><small>你的順序</small><ol style="margin:4px 0;padding-left:20px">${x.its.map((_, k) => `<li>${x.ans[k] != null ? plE(x.its[x.ans[k]]) : '（未填）'}</li>`).join('')}</ol></div><div><small>正確順序</small><ol style="margin:4px 0;padding-left:20px">${x.its.map(t => `<li>${plE(t)}</li>`).join('')}</ol></div></div>${x.src ? lawCards(x.src) : ''}</div>`; }
    case 'link': return x.left.map((l, k) => { const c = x.ans[k] === x.a[k]; return `<div class="tsr ${c ? 'g' : 'b'}">${mk(c)} ${plE(l)} → <b>${x.ans[k] != null ? plE(x.right[x.ans[k]]) : '（未連）'}</b>${c ? '' : `　正確：<b>${plE(x.right[x.a[k]])}</b>`}</div>`; }).join('');
  }
  return '';
}
function tsEnd(timeout) {
  if (!TS) return; tsSave();
  const DR = TS.drill;
  if (!timeout) { const un = tsLeft(); if (un && !confirm(`還有 ${un} 題沒作答完，確定${DR ? '看結果' : '交卷'}？`)) return; }
  clearInterval(tsTick); examEnd(); const T = TS; TS = null;
  let sc = 0, mx = 0; T.g.forEach(g => { g.sc = 0; g.mx = 0; g.items.forEach(x => { const p = tsPts(x); g.sc += p; g.mx += tsMax(x); sc += p; mx += tsMax(x); if (x.ty === 'num') rec(x.q, p > 0, '', { variant: false, drill: false }); }); });
  try { sdwRecord([].concat(...T.g.map(g => g.items))); } catch (e) { }   // 七種題型都記錯題，答對的自動移除
  sc = Math.round(sc * 10) / 10; mx = Math.round(mx * 10) / 10; const pc = mx ? Math.round(sc / mx * 100) : 0;
  const used = Math.min(Date.now() - T.t0, 100 * 60000);
  if (DR) {
    const nm = (TS_DRILL.find(d => d[0] === DR) || [, '', '這個題型'])[2];
    $('#app').innerHTML = `<div class="panel"><h1 style="margin-top:0">🎯 ${nm}單練結果</h1><div class="verdict ${pc >= 60 ? 'ok' : 'ng'}" style="font-size:22px">${pc}%　${tsFmt(sc)} / ${tsFmt(mx)} 分</div><p class="sub">練了 ${T.g.length} 題組，花了 ${mmss(used)}。複選、排序全對才給分；數值題容許 ±2% 誤差。</p>
    ${T.g.map((g, k) => `<div class="stage"><h3><span>第 ${k + 1} 題組</span>${g.t}・${tsFmt(g.sc)} / ${tsFmt(g.mx)} 分${g.flag ? ' 🚩' : ''}</h3>${g.items.map(tsRev).join('')}</div>`).join('')}
    <div class="row"><button class="btn pri" onclick="sDrill('${DR}')">再練一輪</button>${sdwCount(DR) ? `<button class="btn" onclick="sDrill('${DR}',1)">🎯 只練錯過的（${sdwCount(DR)}）</button>` : ''}<button class="btn" onclick="sDrillHome()">換題型</button><button class="btn ghost" onclick="go('home')">回首頁</button></div></div>` + sponsor();
    window.scrollTo(0, 0); plEv('sdrill-end', '術科題型單練結束：' + DR);
    say(pc >= 60 ? 'clap' : 'pointup', pc >= 60 ? `${nm} ${pc}%，這個題型你抓到了。` : `${nm} ${pc}%，再練一輪，紅色的題目看一下正確順序。`);
    return;
  }
  const byTy = {}; T.g.forEach(g => g.items.forEach(x => { const k = x.ty === 'num' ? (g.calc ? '計算' : '填空') : { tf: '是非', sc: '單選', mc: '複選', match: '配合', order: '排序', link: '連連看' }[x.ty]; const b = byTy[k] = byTy[k] || [0, 0]; b[0] += tsPts(x); b[1] += tsMax(x); }));
  $('#app').innerHTML = `<div class="panel"><h1 style="margin-top:0">✍️ 術科模擬考成績</h1><div class="verdict ${sc >= 60 ? 'ok' : 'ng'}" style="font-size:22px">${tsFmt(sc)} 分　${sc >= 60 ? '✔ 及格' : '✘ 未達 60 分'}</div><p class="sub">${timeout ? '時間到自動交卷。' : ''}作答時間 ${mmss(used)}。複選、排序全對才給分；數值題容許 ±2% 誤差。</p>
  <table class="txt"><tr><th>題型</th><th>得分</th></tr>${Object.entries(byTy).map(([k, b]) => `<tr><td>${k}</td><td>${tsFmt(b[0])} / ${tsFmt(b[1])}${b[0] < b[1] * 0.6 ? ' <b class="rx">← 要加強</b>' : ''}</td></tr>`).join('')}</table>
  ${T.g.map((g, k) => `<div class="stage"><h3><span>第 ${k + 1} 題組</span>${g.t}・${tsFmt(g.sc)} / 10 分${g.flag ? ' 🚩' : ''}</h3>${g.items.map(tsRev).join('')}</div>`).join('')}
  <div class="row"><button class="btn pri" onclick="sMock()">再考一次</button><button class="btn" onclick="go('home')">回首頁</button></div></div>` + sponsor();
  window.scrollTo(0, 0); plEv('smock-end', '術科模擬考交卷');
  say(sc >= 60 ? 'clap' : 'pointup', sc >= 60 ? `術科模擬 ${tsFmt(sc)} 分，及格！` : `術科模擬 ${tsFmt(sc)} 分，看上面「要加強」的題型和紅色題目，再練一下。`);
}

/* ===================== 6. 👩‍🏫 老師出卷・學生掃碼作答 ===================== */
const TX_SECS = [['s1', '法規'], ['s2', '計畫及管理'], ['s3', '專業課程'], ['c', '共同科目（4 科）']];
let TEX = null, TX = null;
const txBase = () => /github\.io$/.test(location.hostname) ? 'https://o4444.github.io/pingan/oshb/' : location.origin + location.pathname.replace(/index\.html$/, '');
const txApi = () => (typeof gradeApi === 'function' ? gradeApi() : 'https://pingan.mrchenshenhao.workers.dev');
const txQ = () => { const m = {}; bkAll().forEach(q => { m[q.id] = q; }); return m; };
async function texHome() {
  try { await bkLoad(); } catch (e) { alert('題庫載入失敗，請檢查網路'); return; }
  if (typeof examEnd === 'function') examEnd(); setNav(''); mock = null; drill = null;
  const nf = Object.keys(plFav()).length, my = PL.get('oshb_tex', []);
  $('#app').innerHTML = `<div class="panel"><h1 style="margin-top:0">📝 出考卷：老師隨堂考・同學互相挑戰</h1>
  <p class="sub">從官方學科題庫組一份考卷，產生連結和 QR Code。用手機掃碼就能作答（免登入、免安裝），交卷自動計分。</p>
  <div class="fld">用途<div class="mkpick"><label><input type="radio" name="txmode" value="t" checked onchange="texMode()"><span>👩‍🏫 老師隨堂測驗（只有出卷人看得到全班成績）</span></label><label><input type="radio" name="txmode" value="b" onchange="texMode()"><span>🏆 同學互相挑戰（交卷後公開排行榜，比誰考得好）<small style="display:block;color:var(--mute);font-size:13px">免費每天出 1 份・方案會員不限・作答不限</small></span></label></div></div>
  <label class="fld">考卷名稱<input id="txT" maxlength="40" value="職安乙級隨堂測驗"></label>
  <div class="fld">題目範圍<div class="chips2">${TX_SECS.map(([k, n]) => `<label><input type="checkbox" class="txs" value="${k}" ${k[0] === 's' ? 'checked' : ''}>${n}</label>`).join('')}<label><input type="checkbox" id="txFav" ${nf ? '' : 'disabled'}>⭐ 只用我的收藏（${nf}）</label></div></div>
  <label class="fld">題數<select id="txN"><option>10</option><option selected>20</option><option>30</option><option>50</option></select></label>
  <div class="chips2"><label><input type="checkbox" id="txM" checked>含複選題</label><label><input type="checkbox" id="txShow" checked>學生交卷後可以看正確答案</label></div>
  <div class="row"><button class="btn pri" onclick="texPreview()">下一步：預覽題目 ▶</button></div>
  ${my.length ? `<h2>我出過的考卷</h2>${my.map(e => `<div class="bkrow"><div><b>${e.board ? '🏆 ' : ''}${plE(e.title)}</b><small>${e.n} 題・${new Date(e.t).toLocaleDateString('zh-TW')}</small></div><div class="row" style="margin:0;flex-wrap:nowrap"><button class="btn" onclick="texShare('${e.id}')">📱 QR</button>${e.board ? `<button class="btn" onclick="texBoard('${e.id}')">🏆 排行</button>` : ''}<button class="btn" onclick="texResult('${e.id}','${e.key}')">📊 成績</button></div></div>`).join('')}` : ''}
  <p style="font-size:13px;color:var(--mute)">考卷保存 180 天，每份最多 500 人交卷。成績連結只存在你這台裝置（登入 Google 會同步），請不要分享給學生。</p></div>` + foot();
  window.scrollTo(0, 0); plEv('tex-open', '老師出卷');
}
function texMode() {
  const b = (document.querySelector('input[name=txmode]:checked') || {}).value === 'b', t = document.getElementById('txT');
  if (t && /^(職安乙級隨堂測驗|職安乙級挑戰賽)$/.test(t.value)) t.value = b ? '職安乙級挑戰賽' : '職安乙級隨堂測驗';
}
function texPool(sec, fav, multi) {
  const f = plFav();
  return bkAll().filter(q => (fav ? f[q.id] : sec.includes(q.sec[0] === 'c' ? 'c' : q.sec)) && (multi || !q.multi));
}
function texPreview() {
  const sec = [...document.querySelectorAll('.txs:checked')].map(e => e.value), fav = document.getElementById('txFav').checked, multi = document.getElementById('txM').checked;
  const n = +document.getElementById('txN').value, pool = texPool(sec, fav, multi);
  if (!pool.length) return alert('請至少選一個題目範圍');
  const board = (document.querySelector('input[name=txmode]:checked') || {}).value === 'b';
  TEX = { title: (document.getElementById('txT').value || '').trim().slice(0, 40) || (board ? '職安乙級挑戰賽' : '職安乙級隨堂測驗'), show: document.getElementById('txShow').checked, board, pool, list: plShuf(pool).slice(0, n) };
  texList();
}
function texList() {
  $('#app').innerHTML = `<div class="panel"><h1 style="margin-top:0">預覽：${plE(TEX.title)}</h1><p class="sub">共 ${TEX.list.length} 題。不想要的題目按「換一題」。</p>
  ${TEX.list.map((q, i) => `<div class="txq"><b>${i + 1}.</b><span>${q.multi ? '【複選】' : ''}${plE(q.q)}<br><small style="color:var(--mute)">答案 ${q.ans.split('').map(x => '①②③④'[x - 1]).join('')}｜${q.id}</small></span><button class="btn ghost" style="padding:4px 10px" onclick="texSwap(${i})">換一題</button></div>`).join('')}
  <div class="row"><button class="btn pri" onclick="texCreate(this)">✅ 建立考卷並產生 QR Code</button><button class="btn ghost" onclick="texHome()">◀ 回上一步</button></div></div>`;
  window.scrollTo(0, 0);
}
function texSwap(i) {
  const have = new Set(TEX.list.map(q => q.id)), cand = TEX.pool.filter(q => !have.has(q.id));
  if (!cand.length) return alert('這個範圍沒有其他題目可以換了');
  TEX.list[i] = plPick(cand); const y = window.scrollY; texList(); window.scrollTo(0, y);
}
const TX_BFREE = 1;
const txBUsed = () => { const o = PL.get('oshb_txb', {}); return o.d === new Date().toLocaleDateString('sv') ? o.n || 0 : 0; };
const txPro = () => typeof isPro === 'function' && isPro();
function texLimit() {
  plEv('tex-board-limit', '同學挑戰卷免費額度用完');
  if (txPro()) { $('#app').innerHTML = `<div class="panel"><h1 style="margin-top:0">🔄 會員資料要同步一下</h1><p>這台裝置顯示已開通，但會員憑證過期或還沒同步，所以先算免費額度。請到「學習紀錄」用 Google 登入同步一次，或重新輸入解鎖碼／支持編號，就能不限份數出挑戰卷。</p><div class="row"><button class="btn yel" onclick="go('rec')">到學習紀錄同步</button><button class="btn" onclick="texHome()">回出卷頁</button></div></div>`; window.scrollTo(0, 0); return; }
  $('#app').innerHTML = `<div class="panel"><h1 style="margin-top:0">🏆 今天的免費挑戰卷用完了</h1>
  <p>免費每天可以出 <b>${TX_BFREE} 份</b>同學挑戰卷，明天再來出一份；同學來作答、看排行榜不受限制。</p>
  <p>想每天出很多份、天天跟同學比？<b>方案會員不限份數</b>。老師隨堂測驗也不受限制。</p>
  <div class="row"><button class="btn yel" onclick="plEv('tex-board-unlock','挑戰卷限制→開通');unlockView('同學挑戰卷：方案會員不限份數。')">🔓 開通方案</button><button class="btn" onclick="texHome()">回出卷頁</button><button class="btn ghost" onclick="home()">回首頁</button></div></div>`;
  window.scrollTo(0, 0);
}
async function texCreate(b) {
  if (TEX.board && !txPro() && txBUsed() >= TX_BFREE) return texLimit();
  if (b) { b.disabled = true; b.textContent = '建立中…'; }
  try {
    const r = await fetch(txApi() + '/exam', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: TEX.title, ids: TEX.list.map(q => q.id), ans: TEX.list.map(q => q.ans), show: TEX.show, board: !!TEX.board, site: 'oshb', dev: typeof devId === 'function' ? devId() : '', tok: PL.get('pe_tok', '') || localStorage.getItem('pe_tok') || '' }) });
    const j = await r.json().catch(() => ({}));
    if (j.limit === 'board') { PL.set('oshb_txb', { d: new Date().toLocaleDateString('sv'), n: TX_BFREE }); return texLimit(); }
    if (!j.ok) throw new Error(j.why || j.detail || ('建立失敗（' + r.status + '）'));
    if (TEX.board && !txPro()) PL.set('oshb_txb', { d: new Date().toLocaleDateString('sv'), n: txBUsed() + 1 });
    const my = PL.get('oshb_tex', []); my.unshift({ id: j.id, key: j.key, title: TEX.title, n: TEX.list.length, t: Date.now(), board: !!TEX.board }); PL.set('oshb_tex', my.slice(0, 50));
    plEv(TEX.board ? 'tex-create-board' : 'tex-create', TEX.board ? '建立同學挑戰卷' : '老師建立考卷'); texShare(j.id);
  } catch (e) { alert(String(e.message || e) + '\n（公司網路可能會擋，請改用手機網路再試）'); if (b) { b.disabled = false; b.textContent = '✅ 建立考卷並產生 QR Code'; } }
}
function plQrLib() {
  if (window.qrcode) return Promise.resolve(window.qrcode);
  return new Promise((ok, ng) => { const s = document.createElement('script'); s.src = 'qrcode.js?v=1'; /* qrcode-generator 1.4.4（MIT，Kazuhiko Arase），放在站內避免學校網路擋 CDN */ s.onload = () => window.qrcode ? ok(window.qrcode) : ng(); s.onerror = ng; document.head.appendChild(s); });
}
function texShare(id) {
  const e = PL.get('oshb_tex', []).find(x => x.id === id) || { id, title: '考卷', n: '' }, url = txBase() + '?ex=' + id;
  const bd = !!e.board, msg = `我出了一份「${e.title}」，來挑戰看誰分數高！`;
  $('#app').innerHTML = `<div class="panel"><h1 style="margin-top:0">${bd ? '🏆 挑戰卷建立好了，找同學來比！' : '📱 請學生掃描作答'}</h1>
  <div class="qrbox" id="txqr"><b style="font-size:20px">${plE(e.title)}</b><div id="txqrc">QR Code 產生中…</div><div style="font-size:15px;word-break:break-all">${plE(url)}</div><small>${bd ? '掃碼→填暱稱→作答→交卷後看排行榜' : '學生掃碼→填姓名或座號→作答→交卷自動計分'}</small></div>
  ${bd ? `<div class="row"><button class="btn yel" onclick="texTake('${id}')">✍️ 我也來考</button><button class="btn pri" onclick="plShare(${plE(JSON.stringify(msg))},'${url}',this)">📤 分享給同學</button><button class="btn" onclick="texBoard('${id}')">🏆 排行榜</button></div>` : ''}
  <div class="row"><button class="btn ${bd ? '' : 'pri'}" onclick="plCopy('${url}',this)">📋 複製作答連結</button><button class="btn" onclick="const q=document.getElementById('txqr');if(q.requestFullscreen)q.requestFullscreen();">📺 全螢幕投影</button>${e.key ? `<button class="btn" onclick="texResult('${id}','${e.key}')">📊 看成績</button>` : ''}</div>
  <div class="row"><button class="btn ghost" onclick="texHome()">◀ 回出卷首頁</button></div></div>`;
  plQrLib().then(Q => { const q = Q(0, 'M'); q.addData(url); q.make(); const el = document.getElementById('txqrc'); if (el) el.innerHTML = q.createSvgTag({ cellSize: 8, margin: 2, scalable: true }); }).catch(() => { const el = document.getElementById('txqrc'); if (el) el.textContent = '（QR Code 載入失敗，請直接分享下方連結）'; });
  window.scrollTo(0, 0);
}
function plShare(text, url, btn) {
  if (navigator.share) { navigator.share({ title: '職安乙級挑戰', text, url }).then(() => plEv('tex-share', '分享挑戰卷'), () => { }); return; }
  plCopy(text + ' ' + url, btn);
}
function plCopy(v, btn) {
  const done = () => { if (btn) { const t = btn.textContent; btn.textContent = '✅ 已複製'; setTimeout(() => { btn.textContent = t; }, 1500); } };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(v).then(done, () => prompt('請長按複製：', v)); else prompt('請長按複製：', v);
}
/* ---- 學生作答 ---- */
async function texTake(id) {
  $('#app').innerHTML = '<div class="panel"><p>📝 考卷載入中…</p></div>';
  try {
    const [r] = await Promise.all([fetch(txApi() + '/exam?id=' + id), bkLoad()]);
    const j = await r.json().catch(() => ({}));
    if (!j.ok) throw new Error(j.why || '找不到這份考卷');
    const M = txQ(), list = j.ids.map(x => M[x]).filter(Boolean);
    if (!list.length) throw new Error('考卷題目讀取失敗，請重新整理');
    TX = { id, title: j.title, show: j.show, board: !!j.board, list, ans: {}, i: 0, name: '' };
    let nm = ''; try { nm = localStorage.getItem('oshb_texname') || ''; } catch (e) { }
    $('#app').innerHTML = `<div class="panel"><h1 style="margin-top:0">📝 ${plE(j.title)}</h1><p class="sub">共 ${list.length} 題（職安乙級官方學科題庫）。單選 1 分、複選 2 分（全對才給分），換算成 100 分。</p>
    ${j.board ? '<p class="enote">🏆 <b>同學互相挑戰卷</b>：交卷後會公開你填的<b>暱稱</b>、分數和用時（可以用暱稱）。同分比誰快，同一個暱稱只算最好的一次。</p>' : ''}
    <label class="fld">${j.board ? '暱稱（會顯示在排行榜）' : '姓名或座號（老師看成績用）'}<input id="txName" maxlength="20" value="${plE(nm)}" placeholder="${j.board ? '例如：工安小明' : '例如：王小明 或 12 號'}"></label>
    <div class="row"><button class="btn pri" onclick="texStart()">開始作答 ▶</button>${j.board ? `<button class="btn" onclick="texBoard('${id}')">🏆 先看排行榜</button>` : ''}</div><p style="font-size:13px;color:var(--mute)">不用登入、不用安裝。${j.board ? '' : '交卷後只會把姓名、分數和答錯題號給老師。'}</p></div>`;
    plEv('tex-take', '學生開啟考卷');
  } catch (e) { $('#app').innerHTML = `<div class="panel"><h1 style="margin-top:0">😢 打不開考卷</h1><p>${plE(e.message || e)}</p><p>請確認網路，或向老師確認連結是否正確。</p><button class="btn" onclick="history.replaceState(null,'',location.pathname);home()">回首頁自己練</button></div>`; }
}
function texStart() {
  const n = (document.getElementById('txName').value || '').trim().slice(0, 20); if (!n) return alert('請填姓名或座號');
  TX.name = n; TX.t0 = Date.now(); try { localStorage.setItem('oshb_texname', n); } catch (e) { } texShow();
}
function texShow() {
  const q = TX.list[TX.i], p = TX.ans[q.id] || '', nd = Object.values(TX.ans).filter(Boolean).length, N = TX.list.length;
  $('#app').innerHTML = `<div class="prog"><i style="width:${Math.round(nd / N * 100)}%"></i></div><div class="panel"><div class="badges"><span class="bd lv">${plE(TX.title)}</span><span class="bd">第 ${TX.i + 1} / ${N} 題</span><span class="bd">${q.multi ? '複選（全對才給分）' : '單選'}</span><span class="bd">已答 ${nd}</span></div>
  <div class="stem">${plE(q.q)}</div><div class="opts">${q.o.map((o, j) => { const n = String(j + 1), on = p.includes(n); return `<button class="opt${on ? ' sel' : ''}" aria-pressed="${on}" onclick="texPick(${j + 1})"><span class="k">${'①②③④'[j]}</span><span>${plE(o)}</span></button>`; }).join('')}</div>
  <div class="row"><button class="btn" onclick="texGo(-1)" ${TX.i ? '' : 'disabled'}>◀ 上一題</button><button class="btn pri" onclick="texGo(1)">${TX.i === N - 1 ? '檢查後交卷' : '下一題 ▶'}</button></div>
  <details class="bkgrid"><summary>題號總覽（灰色＝未答）</summary><div>${TX.list.map((x, j) => `<button class="${TX.ans[x.id] ? 'on' : ''}${j === TX.i ? ' cur' : ''}" onclick="TX.i=${j};texShow()">${j + 1}</button>`).join('')}</div></details>
  <div class="row"><button class="btn yel" onclick="texSubmit()">交卷</button></div></div>`;
  window.scrollTo(0, 0);
}
function texPick(n) {
  const q = TX.list[TX.i], cur = TX.ans[q.id] || ''; n = String(n);
  TX.ans[q.id] = q.multi ? (cur.includes(n) ? cur.replace(n, '') : (cur + n).split('').sort().join('')) : n;
  if (!q.multi && TX.i < TX.list.length - 1) { TX.i++; } texShow();
}
function texGo(d) { const N = TX.list.length; if (d > 0 && TX.i === N - 1) return texSubmit(); TX.i = Math.max(0, Math.min(N - 1, TX.i + d)); texShow(); }
async function texSubmit() {
  const un = TX.list.filter(q => !TX.ans[q.id]).length;
  if (!confirm(un ? `還有 ${un} 題沒作答，確定交卷？` : '確定交卷？交卷後就不能修改。')) return;
  $('#app').innerHTML = '<div class="panel"><p>📤 交卷中…</p></div>';
  try {
    const r = await fetch(txApi() + '/exam-submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: TX.id, name: TX.name, picks: TX.ans, sec: Math.round((Date.now() - (TX.t0 || Date.now())) / 1000) }) });
    const j = await r.json().catch(() => ({}));
    if (!j.ok) throw new Error(j.why || ('交卷失敗（' + r.status + '）'));
    TX.list.forEach(q => { if (TX.ans[q.id] && j.res && q.id in j.res) bkRec(q, !!j.res[q.id]); });
    const wrong = TX.list.filter(q => !(j.res && j.res[q.id]));
    plEv('tex-submit', '學生交卷');
    $('#app').innerHTML = `<div class="panel"><h1 style="margin-top:0">✅ 已交卷</h1><div class="stat"><div><b style="color:${j.score >= 60 ? 'var(--ok)' : 'var(--ng)'}">${j.score}</b><small>分</small></div><div><b>${j.right}/${j.n}</b><small>答對題數</small></div></div>
    ${j.board ? texBoardHtml(j.board.top, TX.name, j.board) + `<div class="row"><button class="btn yel" onclick="plShare(${plE(JSON.stringify(`我在「${TX.title}」拿到 ${j.score} 分（第 ${j.board.rank} 名），你來挑戰！`))},'${txBase()}?ex=${TX.id}',this)">📤 分享成績、挑戰同學</button><button class="btn" onclick="texTake('${TX.id}')">🔁 再挑戰一次</button></div>` : `<p>${plE(TX.name)}，成績已送給老師。${j.ans ? '' : '老師設定交卷後不公布答案。'}</p>`}
    ${j.ans && wrong.length ? `<h2>答錯或未答（${wrong.length} 題）</h2>${wrong.map(q => `<details class="rv"><summary>${q.multi ? '【複選】' : ''}${plE(q.q)}</summary><p>你的答案：${TX.ans[q.id] ? TX.ans[q.id].split('').map(n => '①②③④'[n - 1]).join('') : '未答'}｜正確答案：<b>${String(j.ans[q.id] || '').split('').map(n => '①②③④'[n - 1]).join('')}</b></p><ol style="padding-left:20px">${q.o.map(o => `<li>${plE(o)}</li>`).join('')}</ol></details>`).join('')}` : ''}
    <div class="panel" style="background:var(--solid);color:#fff;margin-top:12px"><b>想考前多練幾題？</b><p style="margin:6px 0">陪考小家教：官方題庫 1,350 題、錯題本、模擬考，免費、免註冊。</p><button class="btn yel" onclick="history.replaceState(null,'',location.pathname);bankHome()">📚 開始練官方題庫</button></div></div>`;
    TX = null; window.scrollTo(0, 0);
  } catch (e) { alert(String(e.message || e) + '\n請確認網路後再按一次「交卷」。'); texShow(); }
}
/* ---- 同學互考排行榜 ---- */
const plMmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
function texBoardHtml(top, me, b) {
  const medal = i => ['🥇', '🥈', '🥉'][i] || (i + 1);
  return `${b && b.rank ? `<div class="enote" style="font-size:17px">🏆 你目前是第 <b>${b.rank}</b> 名（共 ${b.players} 人）${b.best != null ? `，最好成績 ${b.best} 分` : ''}</div>` : ''}
  <table class="txt"><tr><th>名次</th><th>暱稱</th><th>分數</th><th>用時</th></tr>${(top || []).map((x, i) => `<tr${x.name === me ? ' style="background:var(--hi2);font-weight:700"' : ''}><td>${medal(i)}</td><td>${plE(x.name)}</td><td>${x.score}</td><td>${x.sec ? plMmss(x.sec) : '—'}</td></tr>`).join('') || '<tr><td colspan="4">還沒有人交卷，搶第一個！</td></tr>'}</table>`;
}
async function texBoard(id) {
  $('#app').innerHTML = '<div class="panel"><p>🏆 排行榜讀取中…</p></div>';
  try {
    const r = await fetch(txApi() + '/exam-board?id=' + id), j = await r.json().catch(() => ({}));
    if (!j.ok) throw new Error(j.why || '讀取失敗');
    let me = ''; try { me = localStorage.getItem('oshb_texname') || ''; } catch (e) { }
    $('#app').innerHTML = `<div class="panel"><h1 style="margin-top:0">🏆 ${plE(j.title)}</h1><p class="sub">${j.n} 題・${j.players} 人挑戰過。同分比誰快，每個暱稱只算最好的一次。</p>${texBoardHtml(j.top, me)}
    <div class="row"><button class="btn yel" onclick="texTake('${id}')">✍️ 我要挑戰</button><button class="btn" onclick="texBoard('${id}')">🔄 重新整理</button><button class="btn ghost" onclick="history.replaceState(null,'',location.pathname);home()">回首頁</button></div></div>`;
    plEv('tex-board', '看挑戰排行榜'); window.scrollTo(0, 0);
  } catch (e) { $('#app').innerHTML = `<div class="panel"><h1 style="margin-top:0">讀取失敗</h1><p>${plE(e.message || e)}</p><button class="btn" onclick="home()">回首頁</button></div>`; }
}
/* ---- 老師看成績 ---- */
async function texResult(id, key) {
  $('#app').innerHTML = '<div class="panel"><p>📊 成績讀取中…</p></div>';
  try {
    const [r] = await Promise.all([fetch(txApi() + '/exam-result?id=' + id + '&key=' + key), bkLoad()]);
    const j = await r.json().catch(() => ({}));
    if (!j.ok) throw new Error(j.why || '讀取失敗');
    const M = txQ(), subs = j.subs || [], n = subs.length, avg = n ? Math.round(subs.reduce((s, x) => s + x.score, 0) / n) : 0, pass = subs.filter(x => x.score >= 60).length;
    const miss = {}; subs.forEach(s => (s.wrong || []).forEach(q => { miss[q] = (miss[q] || 0) + 1; }));
    const top = j.ids.map(q => [q, miss[q] || 0]).sort((a, b) => b[1] - a[1]).filter(x => x[1] > 0).slice(0, 10);
    TEX = Object.assign(TEX || {}, { csv: [['姓名或座號', '分數', '答對', '題數', '交卷時間']].concat(subs.map(s => [s.name, s.score, s.ok, s.n, new Date(s.at).toLocaleString('zh-TW')])), csvName: j.title });
    $('#app').innerHTML = `<div class="panel"><h1 style="margin-top:0">📊 ${plE(j.title)}</h1><p class="sub">${j.ids.length} 題・建立於 ${new Date(j.t).toLocaleDateString('zh-TW')}</p>
    <div class="stat"><div><b>${n}</b><small>交卷人數</small></div><div><b>${avg}</b><small>平均分數</small></div><div><b>${n ? Math.round(pass / n * 100) : 0}%</b><small>及格率（60 分）</small></div></div>
    <div class="row"><button class="btn" onclick="texResult('${id}','${key}')">🔄 重新整理</button><button class="btn" onclick="texShare('${id}')">📱 顯示 QR</button>${n ? '<button class="btn" onclick="texCsv()">⬇️ 下載成績 CSV</button>' : ''}</div>
    ${n ? `<h2>成績（高到低）</h2><table class="txt"><tr><th>姓名或座號</th><th>分數</th><th>答對</th><th>交卷時間</th></tr>${subs.slice().sort((a, b) => b.score - a.score).map(s => `<tr><td>${plE(s.name)}</td><td><b style="color:${s.score >= 60 ? 'var(--ok)' : 'var(--ng)'}">${s.score}</b></td><td>${s.ok}/${s.n}</td><td>${new Date(s.at).toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit' })}</td></tr>`).join('')}</table>` : '<p>還沒有人交卷。請學生掃 QR Code 作答，交卷後按「重新整理」。</p>'}
    ${top.length ? `<h2>最多人答錯的題目</h2>${top.map(([q, c]) => { const x = M[q]; return `<details class="rv"><summary><b>${Math.round(c / n * 100)}% 答錯</b>（${c} 人）${x ? plE(x.q) : q}</summary>${x ? `<ol style="padding-left:20px">${x.o.map(o => `<li>${plE(o)}</li>`).join('')}</ol><p>正確答案：<b>${x.ans.split('').map(k => '①②③④'[k - 1]).join('')}</b>｜${q}</p>` : ''}</details>`; }).join('')}` : ''}
    <div class="row"><button class="btn ghost" onclick="texHome()">◀ 回出卷首頁</button></div></div>`;
    plEv('tex-result', '老師看成績'); window.scrollTo(0, 0);
  } catch (e) { $('#app').innerHTML = `<div class="panel"><h1 style="margin-top:0">讀取失敗</h1><p>${plE(e.message || e)}</p><button class="btn" onclick="texHome()">回出卷首頁</button></div>`; }
}
function texCsv() {
  if (!TEX || !TEX.csv) return;
  const s = '\ufeff' + TEX.csv.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([s], { type: 'text/csv;charset=utf-8' })); a.download = (TEX.csvName || '成績') + '.csv'; a.click();
}
/* 網址帶 ?ex=考卷代碼（學生）或 ?exr=代碼.金鑰（老師成績）時，開站直接進去 */
function plusRoute() {
  const p = new URLSearchParams(location.search), ex = p.get('ex'), exr = p.get('exr');
  if (ex && /^[a-z0-9]{8}$/.test(ex)) { texTake(ex); return true; }
  if (exr && /^[a-z0-9]{8}\.[a-f0-9]{16}$/.test(exr)) { const [i, k] = exr.split('.'); texResult(i, k); return true; }
  return false;
}

/* ===================== 題庫首頁加的按鈕、離開確認 ===================== */
function bankPlus(all, st) {
  const nu = all.filter(q => !st[q.id]).length, nf = Object.keys(plFav()).length, nn = Object.keys(plNotes()).length;
  return `<div class="row"><button class="btn" onclick="${nu ? "bkStart('unseen','seq')" : "bkNone('全部題目都做過了，可以改練錯題或模擬考。')"}">🌱 只練沒做過的（${nu}）<br><small>每次隨機 20 題</small></button><button class="btn" onclick="${nf ? "bkStart('fav','seq')" : "bkNone('還沒有收藏的題目。作答時按「☆ 收藏這題」就會放進來。')"}">⭐ 我的收藏（${nf}）</button><button class="btn" onclick="${nn ? "bkStart('note','seq')" : "bkNone('還沒有筆記。答完題目後可以在「我的筆記」寫口訣。')"}">📝 有筆記（${nn}）</button></div>
  <label style="display:flex;gap:8px;align-items:center;font-size:14px;margin:6px 0"><input type="checkbox" ${plRecite() ? 'checked' : ''} onchange="plReciteSet(this.checked)">📖 背誦模式：題目直接顯示答案、不計分（考前快速看一輪）</label>
  <div class="row"><button class="btn ghost" onclick="texHome()">📝 出考卷：老師隨堂考・同學互相挑戰（掃 QR 作答、自動計分）</button></div>`;
}
/* 模擬考進行中要離開：術科提醒不會保存；學科先存檔，之後可以繼續 */
function plLeaveOk() {
  if (typeof TS !== 'undefined' && TS) { if (!confirm(TS.drill ? '這輪單練還沒看結果，離開就不會保存。確定離開？' : '術科模擬考還沒交卷，離開就不會保存。確定離開？')) return false; TS = null; clearInterval(tsTick); return true; }
  if (typeof BKS !== 'undefined' && BKS && BKS.mode === 'mock') { if (typeof bkMockSave === 'function') bkMockSave(); return confirm('學科模擬考還沒交卷。先離開的話，之後可以從「學科模擬考」繼續。確定離開？'); }
  return true;
}
window.addEventListener('beforeunload', e => {
  let bk = false, ts = false; try { bk = !!(BKS && BKS.mode === 'mock'); ts = !!TS; } catch (er) { }
  if (bk && typeof bkMockSave === 'function') bkMockSave();
  if (bk || ts) { e.preventDefault(); e.returnValue = ''; }
});
document.addEventListener('visibilitychange', () => { try { if (document.hidden && BKS && BKS.mode === 'mock' && typeof bkMockSave === 'function') bkMockSave(); } catch (er) { } });
