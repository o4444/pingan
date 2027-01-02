/* 陪考小家教・新站共用主程式（練習、錯題特訓、模擬考、行車模式、速記表、計算工具、學習紀錄）
 * 各站只有 SITE 設定（index.html）＋ tutor/pool/ 的題庫；改這支，全部新站一起更新。
 * 載入順序：plan.js → teacher.js → SITE → lib.js → pool/*.js → site.js → law.js → stat.js → core.js → TT.init（見 tools/tutor/build.py）
 */
GENERIC_CARD[MISS] = MISS_TIP;
if (SITE.common && window.BANK116) window.BANK116.q.length && (CB.com = [1, 2, 3, 4].flatMap(n => offQ(window.BANK116.q.filter(x => x[0].startsWith('c' + n)), '技能檢定中心公告共同科目題庫').map(x => (x.sec = n, x)))); // 90006～90009，與職安乙級共用同一份
// <站>/bank.js（tools/tutor/raw/*.txt 由 build.py 轉出）：SITE_BANK = [{ src:'題目來源', units:[[代號, 圖示, 名稱, 整份原卷的名稱（可省略）]], q:[['代號-題號', '2', 題目, 選項1～4, 解析]] }]
if (SITE.osh && window.BANK116) (window.SITE_BANK = window.SITE_BANK || []).push({ src: '技能檢定中心公告職業安全衛生管理乙級學科題庫（116 年 1 月起適用）', all: 1, fold: '🏛️ 官方試題：職安乙級學科（範圍重疊，拿來打底）', // 公職國營站借用，資料只有 oshb/bank116.js 一份
  units: [['s1', '🏛️', '乙級題庫｜職安衛相關法規'], ['s2', '🏛️', '乙級題庫｜計畫及管理'], ['s3', '🏛️', '乙級題庫｜專業課程']], q: window.BANK116.q.filter(x => x[0][0] === 's').map(x => x.slice(0, 7)) });
if (SITE.wem && window.BANKW) window.SITE_BANK = (window.SITE_BANK || []).concat(window.BANKW.map(B => ({ src: B.src, all: 1, fold: `🏛️ 官方試題：環測乙級・${B.fold}（範圍重疊，拿來打底）`, units: B.units.map(u => [u[0], u[1], `環測${B.fold}｜${u[2].replace(/^\d+ /, '')}`]), q: B.q }))); // 公職國營站借用，資料只有 wem/bank.js 一份
const WD = (k, d) => (SITE.words && SITE.words[k]) || d; // 各站可換的用語（SITE.words）：外商英文站不講「觀念題、及格」
const PASS_T = (n) => SITE.goal ? `目標 ${n} 分` : `${n} 分及格`; // SITE.goal＝這種考試沒有及格線，分數只當練習目標
const PAPERS = [];
const LV = {}; // 技能檢定官方題庫：單元 → 級別（bank.js 的 lv），學科 80 題模擬考用
const FOLD = {}, FOLDO = {}; // 單元 → 收合組名（bank.js 的 fold）；FOLDO＝這次開著的組
if (window.SITE_BANK) {
  const add = [];
  [].concat(window.SITE_BANK).forEach(B => B.units.forEach(u => { if (B.fold) FOLD[u[0]] = B.fold; CB[u[0]] = offQ(B.q.filter(x => x[0].startsWith(u[0] + '-')), B.src, B.all, B.keep).map(x => { delete x.off; x.of = u[3] || u[2]; return x; }); add.push(u.slice(0, 3)); if (B.lv) LV[u[0]] = B.lv; if (u[3]) PAPERS.push([u[0], u[1], u[3], B.src]); }));
  SITE.units.unshift(...add);
}
if (SITE.folds) { Object.assign(FOLD, SITE.folds); FOLDO[Object.values(SITE.folds)[0]] = true; } // 自編單元也能收合（單元多的站，例如 aiap 照考試科目分組）
const UNITS = {};
SITE.units.forEach(([k, icon, name]) => { if (!CB[k]) return console.error('沒有這個單元的題庫', k); UNITS[k] = { name, icon, gens: ['c_' + k], con: CB[k].length }; });
(SITE.calc || []).forEach(([k, icon, name, gens]) => { UNITS[k] = { name, icon, gens }; gens.forEach(g => { CALC_UNIT[g] = k; if (!G[g]) console.error('沒有這個計算題', g); }); });
const CONCEPTS = Object.keys(UNITS).filter(k => UNITS[k].con).flatMap(k => CB[k]);
const inOrder = (c, l) => c.keep ? c.o.map(t => l.find(x => x.text === t)) : l; // 官方題照原卷的選項順序（解析有用 (A)～(D) 指選項）
function conceptQ(k, i) {
  const c = CB[k][i];
  return { unit: k, level: 0, title: UNITS[k].name, stem: c.q, isCon: true, multi: !!c.m, memo: c.memo, row: c.row, of: c.of && `${c.of} 第 ${c.no} 題`, ...(c.tip ? { tip: c.tip } : {}), ...(c.short ? { short: c.short } : {}), ...(c.au ? { au: c.au, auo: c.auo, sx: c.sx } : {}), known: [], formula: { expr: '—', vars: '—', cond: '—', plain: c.ex, mnemonic: c.tip || (c.m ? '複選題：四個選項各自判斷對或錯，全部選對才給分' : c.memo ? '這題考數字：想想速記表裡同一組的其他數字' : '先刪掉說得太絕對的選項，再比較剩下的') },
    steps: [], check: '', answer: null, opts: inOrder(c, c.m ? shuffle(c.m.map(([text, correct, type, why]) => ({ text, correct, type, why }))) : textOptions(c.a, c.d.map(x => ({ text: x[0], type: x[1], why: x[2] })))), card: {} };
}
const RECENT = {};
/* ☑️ 只練複選題（2026-12-24 學員建議）：學科的複選要全對才給分，想單獨練。
   官方題庫的複選題在題庫裡用 m 標記；開關打開後，抽題只從這些題裡挑。 */
const MULTI_K = 'pk_multi_' + SITE.key;
const onlyMulti = () => { try { return localStorage.getItem(MULTI_K) === '1'; } catch (e) { return false; } };
const multiIdx = {};   // 每個單元的複選題題號，算過就記著
const unitIdx = (k) => {
  if (!onlyMulti()) return null;
  if (!multiIdx[k]) multiIdx[k] = CB[k].map((c, i) => (c.m ? i : -1)).filter((i) => i >= 0);
  return multiIdx[k].length ? multiIdx[k] : null;   // 這個單元沒有複選題就照舊出題，不要抽到空的
};
const unitMultiN = (k) => (CB[k] || []).filter((c) => c.m).length;
const siteMultiN = () => Object.keys(UNITS).filter((k) => UNITS[k].con).reduce((a, k) => a + unitMultiN(k), 0);
Object.keys(UNITS).filter(k => UNITS[k].con).forEach(k => { G['c_' + k] = () => { const L = unitIdx(k), n = L ? L.length : CB[k].length, r = RECENT[k] = RECENT[k] || []; let j = 0; const Z = CB[k], z = r[r.length - 1]; if (!L && z != null && Z[z].gp && Z[z + 1] && Z[z + 1].gp === Z[z].gp) j = z + 1; else { for (let t = 0; t < 40; t++) { j = Math.floor(Math.random() * n); if (!r.includes(j)) break; } if (!L && Z[j].gp) while (j && Z[j - 1].gp === Z[j].gp) j--; } r.push(j); if (r.length > Math.min(30, n - 1)) r.shift(); return conceptQ(k, L ? L[j] : j); }; });
function makeQuestion(genKey) { const q = G[genKey](); q.gen = genKey; return q; }

let tGender = (() => { try { return localStorage.getItem('tt_teacher') || 'f'; } catch (e) { return 'f'; } })();
let IMG = tGender === 'm' ? IMG_M : IMG_F; // 進站先抓當下姿勢，載完頁面再抓其他姿勢
addEventListener('load',()=>setTimeout(()=>Object.values(IMG).forEach(u=>{new Image().src=u}),2500));
// ================= UI =================
const KEY = SITE.key + '_tutor_v1';
const SPONSOR = 'https://portaly.cc/o4444/support';
let S = load();
function blank() { return { units: {}, gens: {}, errs: {}, variant: { n: 0, c: 0 }, total: { n: 0, c: 0 }, drill: { n: 0, c: 0 } }; }
function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.units) { s.drill = s.drill || { n: 0, c: 0 }; return s; } } catch (e) { } return blank(); }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }
function rec(q, ok, type, flags) {
  flags = flags || {};
  const u = S.units[q.unit] = S.units[q.unit] || { n: 0, c: 0 }; u.n++; if (ok) u.c++;
  const g = S.gens[q.gen] = S.gens[q.gen] || { n: 0, c: 0, w: 0, st: 0, t: q.title, et: {} };
  g.n++; g.t = q.title; g.et = g.et || {};
  if (ok) { g.c++; g.st = (g.st || 0) + 1; } else { g.w = (g.w || 0) + 1; g.st = 0; if (type) g.et[type] = (g.et[type] || 0) + 1; }
  S.total.n++; if (ok) S.total.c++;
  if (!ok && type) S.errs[type] = (S.errs[type] || 0) + 1;
  if (flags.variant) { S.variant.n++; if (ok) S.variant.c++; }
  if (flags.drill) { S.drill.n++; if (ok) S.drill.c++; }
  save();
}
const $ = s => document.querySelector(s);
const L = 'ABCD';
let cur = null, curUnit = null, isVariant = false, mock = null, drill = null;

// 每個考點會出現的錯誤類型（抽樣建立）
const TYPEMAP = {};
for (const g of Object.values(UNITS).flatMap(u => u.gens)) { const set = new Set(); for (let i = 0; i < 12; i++) G[g]().opts.forEach(o => o.type && set.add(o.type)); TYPEMAP[g] = set; }
const ALLGENS = Object.values(UNITS).flatMap(u => u.gens);
/* 🚫 跳過計算題：學員想快速練觀念、省掉算的時間（2026-12-24）。
   觀念題的題目代號一律以 c_ 開頭，其餘都是計算題產生器，所以用這個分。 */
const NOCALC_K = 'pk_nocalc';
const noCalc = () => { try { return localStorage.getItem(NOCALC_K) === '1'; } catch (e) { return false; } };
const CONSET = () => { const s = new Set(); Object.values(UNITS).forEach(u => (u.gens || []).forEach(g => { if (u.con || /^c_/.test(g)) s.add(g); })); return s; };
const genPool = () => {
  if (onlyMulti()) { const r = ALLGENS.filter(g => /^c_/.test(g) && unitMultiN(g.slice(2))); if (r.length) return r; }
  if (!noCalc()) return ALLGENS;
  const s = CONSET(), r = ALLGENS.filter(g => s.has(g)); return r.length ? r : ALLGENS;
};
const calcUnitN = () => { const s = CONSET(); return (ALLGENS.some(g => s.has(g)) && ALLGENS.some(g => !s.has(g))) ? ALLGENS.filter(g => !s.has(g)).length : 0; };

function toggleMulti(el) {
  try { localStorage.setItem(MULTI_K, el.checked ? '1' : ''); } catch (e) { }
  try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: SITE.key + '-' + (el.checked ? 'multi-on' : 'multi-off'), title: '只練複選題', event: true }); } catch (e) { }
  Object.keys(RECENT).forEach(k => delete RECENT[k]);   // 換題池，重新計算最近出過的
  home();
}
function toggleNoCalc(el) {
  try { localStorage.setItem(NOCALC_K, el.checked ? '1' : ''); } catch (e) { }
  try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: SITE.key + '-' + (el.checked ? 'nocalc-on' : 'nocalc-off'), title: '跳過計算題', event: true }); } catch (e) { }
  home();
}
const genTitle = g => (S.gens[g] && S.gens[g].t) || G[g]().title;

// ---------- 安安老師 ----------
let tutorMin = true; // v4：預設收合，只在使用者點頭像時展開
// v3.1：每次進站都顯示安安老師與對話框（不沿用上次收合狀態）
function say(pose, html, acts) {
  const t = $('#tutor'), img = $('#timg'); t.classList.remove('cxon');
  if (IMG[pose] && img.dataset.p !== pose) { img.src = IMG[pose]; img.dataset.p = pose; }
  $('#tbub').innerHTML = `<button class="x" onclick="tutorToggle()" aria-label="收合">×</button><b class="nm">安安老師</b>${html}${acts && acts.length ? `<div class="act">${acts.map(a => `<button onclick="${a[1]}">${a[0]}</button>`).join('')}</div>` : ''}`;
  $('#tbub').style.animation = 'none'; void $('#tbub').offsetWidth; $('#tbub').style.animation = '';
  tutorMin = true; t.classList.add('min'); t.classList.add('new');
  clearTimeout(say._t);
  if (!tutorMin && window.innerWidth < 700) say._t = setTimeout(() => t.classList.add('min'), 12000);
}
function setTeacher(g) {
  tGender = g === 'm' ? 'm' : 'f'; IMG = tGender === 'm' ? IMG_M : IMG_F;
  try { localStorage.setItem('tt_teacher', tGender); } catch (e) { }
  const img = $('#timg'); if (img) { const p = img.dataset.p || 'stand'; img.src = IMG[p] || IMG.stand; img.dataset.p = p; }
  document.querySelectorAll('.tsw button').forEach(b => b.classList.toggle('on', b.dataset.g === tGender));
}
setTimeout(() => document.querySelectorAll('.tsw button').forEach(b => b.classList.toggle('on', b.dataset.g === tGender)), 0);
function tutorToggle() { clearTimeout(say._t); $('#tutor').classList.remove('new'); tutorMin = !$('#tutor').classList.contains('min'); $('#tutor').classList.toggle('min', tutorMin); }
document.addEventListener('DOMContentLoaded', () => { }); // placeholder
setTimeout(() => { const im = $('#timg'); if (im) im.onclick = tutorToggle; }, 0);
setTimeout(() => { const a = $('#app'), t = $('#tutor'); if (!a || !t) return; const io = window.IntersectionObserver ? new IntersectionObserver(es => t.classList.toggle('hidec', es.some(e => e.isIntersecting))) : null; const f = () => { t.classList.toggle('hide', !!a.querySelector('.unlock')); t.classList.remove('hidec'); if (!io) return; io.disconnect(); const c = a.querySelector('#calcOut'); if (c) io.observe(c.parentElement || c); }; new MutationObserver(f).observe(a, { childList: true }); f(); }, 0);

function setNav(v) { document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.v === v)); }
function go(v) { if (typeof dvStop === 'function' && DV) { dvStop(); DV = null; } mock = null; drill = null; if (v === 'home') home(); else if (v === 'rec') records(); else if (v === 'tools') { toolsView(); return; } window.scrollTo(0, 0); }
function pct(o) { return o && o.n ? Math.round(o.c / o.n * 100) : null; }

function weakGens() {
  return Object.entries(S.gens).filter(([k, g]) => G[k] && g.w > 0 && (g.st || 0) < 2)
    .sort((a, b) => (b[1].w - (b[1].st || 0)) - (a[1].w - (a[1].st || 0)) || a[1].c / a[1].n - b[1].c / b[1].n).map(x => x[0]);
}
function topErr() { const es = Object.entries(S.errs).sort((a, b) => b[1] - a[1]); return es.length ? es[0] : null; }
function sponsor() { const pro = (() => { try { return localStorage.getItem('pe_pro') === '1'; } catch (e) { return false; } })(); return `<div class="spon"><p>☕ <b>${pro ? '已贊助解鎖，感謝支持！' : '贊助解鎖・支持新增功能與考題'}</b><br><small style="color:var(--mute)">${pro ? '這台裝置已解鎖；換手機或清除資料後，再輸入一次解鎖碼即可。' : PGT('spon', '單項 200 元／月、考試季 300 元／90 天；全包 500 元／月。已付款請到開通頁上傳 Portaly 感謝信或輸入支持編號。')}</small></p><a class="spu" href="../oshb/#unlock-${SITE.key}">🔓 ${pro ? '解鎖碼' : '上傳截圖・輸入解鎖碼'}</a><a href="${SPONSOR}" target="_blank" rel="noopener noreferrer sponsored">贊助支持</a></div>`; }

function foldCards(list, key, card) { // 有設收合組的卡片收成一條，點開才列出；其他照常
  const done = {};
  return list.map(x => {
    const g = FOLD[key(x)]; if (!g) return card(x); if (done[g]) return ''; done[g] = 1;
    const L = list.filter(y => FOLD[key(y)] === g), n = L.reduce((a, y) => a + CB[key(y)].length, 0), d = L.filter(y => S.units[key(y)] && S.units[key(y)].n).length, pap = PAPERS.some(p => p[0] === key(L[0])); // 整份原卷用「份」，題庫工作項目用「個單元」
    return `<details class="ufold"${FOLDO[g] ? ' open' : ''} ontoggle="FOLDO['${g}']=this.open"><summary><b>${g}</b><small>${L.length} ${pap ? '份' : '個單元'}、${n.toLocaleString()} 題${d ? ` · 練過 ${d} ${pap ? '份' : '個'}` : ''}</small></summary><div class="grid">${L.map(card).join('')}</div></details>`;
  }).join('');
}
function home() {
  setNav('home');
  const wk = weakGens(), nCalc = ALLGENS.filter(g => !/^c_/.test(g)).length, nCon = CONCEPTS.length;
  let h = `<h1>今天想練哪一單元？</h1><p class="sub">${SITE.intro}${WD('home') || `觀念與法規數字 ${nCon.toLocaleString()} 題${nCalc ? `、計算題 ${nCalc} 種（數字每次隨機）` : ''}。答錯會告訴你錯在哪，再出同考點的題目讓你驗證。`}</p><div class="grid">`;
  if (wk.length) h += `<button class="ucard" style="border:2px solid #7a3cd6" onclick="startDrill()"><span class="ic">🎯</span><b>錯題特訓</b><small>${wk.length} 個考點待加強 · 連續答對 2 次才算精熟</small></button>`;
  h += mkResumeCard();
  h += essayCard(); if (SITE.extra) h += `<a class="ucard" href="${SITE.extra[0]}" style="text-decoration:none;border:2px solid var(--hi)"><span class="ic">${SITE.extra[1]}</span><b>${SITE.extra[2]}</b><small>${SITE.extra[3]}</small></a>`;
  if (siteMultiN()) h += `<label class="nocalc"><input type="checkbox" ${onlyMulti() ? 'checked' : ''} onchange="toggleMulti(this)"><span>☑️ 只練複選題（官方題庫 ${siteMultiN()} 題，練習與模擬考都只出複選）</span></label>`;
  if (calcUnitN()) h += `<label class="nocalc"><input type="checkbox" ${noCalc() ? 'checked' : ''} onchange="toggleNoCalc(this)"><span>🚫 跳過計算題，只練觀念與法規（綜合隨機、模擬考都會跳過）</span></label>`;
  h += foldCards(Object.entries(UNITS).filter(([k, u]) => (onlyMulti() ? u.con && unitMultiN(k) : !(noCalc() && !u.con))), ([k]) => k, ([k, u]) => {
    const p = pct(S.units[k]);
    return `<button class="ucard" onclick="startUnit('${k}')"><span class="ic">${u.icon}</span><b>${u.name}</b><small>${u.con ? (onlyMulti() ? unitMultiN(k) + ' 題複選' : u.con + ' 題') : u.gens.length + ' 種計算題'}${p !== null ? ` · 正確率 ${p}%（${S.units[k].n} 題）` : ' · 尚未練習'}</small><div class="bar"><i style="width:${p || 0}%"></i></div></button>`;
  });
  h += `<button class="ucard yel" onclick="startUnit('all')"><span class="ic">🎲</span><b>綜合隨機</b><small>所有考點混著出</small></button>
  <button class="ucard dark" onclick="startMock()"><span class="ic">📝</span><b>模擬考</b><small>快速 10 題，或完整 ${SITE.mock.n} 題計時</small></button>${memoN() ? `<button class="ucard" onclick="go('tools')"><span class="ic">📏</span><b>${WD('memo', '數字速記表')}</b><small>${memoN()} ${WD('memoN', '個必背數字，考前一次看完')}</small></button>` : ''}
  <button class="ucard" onclick="driveHome()" style="border:2px solid #f5b700"><span class="ic">🚗</span><b>行車模式</b><small>${WD('drive', '用聽的練觀念題，開口作答・每天免費 40 題')}</small></button></div>`;
  const w = weakHtml(); if (w) h += `<div class="panel" style="margin-top:16px"><h2>📌 下次建議複習</h2>${w}</div>`;
  h += toolsHtml() + sponsor() + foot(); $('#app').innerHTML = h; calcRun();
  if (wk.length) { const te = topErr(); say('wave', `歡迎回來！你有 <b>${wk.length}</b> 個考點還沒練熟${te ? `，最常犯的是「${te[0]}」` : ''}。先來錯題特訓吧！`, [['🎯 開始錯題特訓', 'startDrill()']]); }
  else if (S.total.n) say('face', `目前沒有待加強的考點，表現不錯！來一回模擬考檢驗看看？`, [['📝 模擬考', 'startMock()']]);
  else say('wave', `嗨！我是<b>安安老師</b>，陪你準備${SITE.name}。<br>先挑一個單元開始；答錯時我會告訴你錯在哪，再出變形題讓你練。`);
}
function weakHtml() {
  const gs = Object.entries(S.gens).filter(([k, g]) => G[k] && g.n >= 1).sort((a, b) => a[1].c / a[1].n - b[1].c / b[1].n);
  if (!gs.length) return '';
  const te = topErr(); let h = '';
  const worst = gs.filter(([k, g]) => g.c / g.n < 0.8).slice(0, 3);
  if (worst.length) h += `<p>正確率較低的考點：</p><div class="row" style="margin-top:0">${worst.map(([k, g]) => `<button class="btn ghost" onclick="startGen('${k}')">${g.t}（${Math.round(g.c / g.n * 100)}%）</button>`).join('')}</div>`;
  if (te) h += `<p style="margin-bottom:0">最常犯的錯：<b>${te[0]}</b>（${te[1]} 次）　<button class="btn ghost" style="padding:4px 10px" onclick="startDrillType('${te[0]}')">針對這類錯誤特訓</button></p>`;
  return h || '<p>目前各考點表現都不錯，試試模擬考！</p>';
}
function startUnit(k) { curUnit = k; isVariant = false; drill = null; next(); }
function startGen(g) { curUnit = Object.keys(UNITS).find(k => UNITS[k].gens.includes(g)); isVariant = false; drill = null; mock = null; ask(makeQuestion(g)); }
function next() { const pool = curUnit === 'all' ? genPool() : UNITS[curUnit].gens; ask(makeQuestion(pick(pool))); }
function variant() { isVariant = true; ask(makeQuestion(cur.gen)); }

// ---------- 錯題特訓 ----------
function buildDrill(gens, label) {
  const q = []; const base = gens.slice(0, 6);
  for (let r = 0; r < 2; r++) for (const g of base) q.push(g);
  if (q.length < 6) while (q.length < 6 && base.length) q.push(pick(base));
  return { queue: q, i: 0, ok: 0, n: 0, label, start: {} };
}
function startDrill(gens) {
  gens = gens && gens.length ? gens : weakGens();
  if (!gens.length) { say('stand', '目前沒有答錯過的考點！先去練習或考一次模擬考，我再幫你挑弱點。'); return; }
  mock = null; drill = buildDrill(gens, '錯題特訓'); drillQ();
}
function startDrillType(type) {
  const cand = ALLGENS.filter(g => TYPEMAP[g].has(type));
  const sc = g => { const s = S.gens[g]; return s ? ((s.et && s.et[type]) || 0) * 3 + s.w - (s.st || 0) : 0; };
  const gens = shuffle(cand.slice()).sort((a, b) => sc(b) - sc(a)).slice(0, 5);
  mock = null; drill = buildDrill(gens, `「${type}」特訓`); drill.type = type; drillQ();
}
function drillQ() {
  if (drill.i >= drill.queue.length) return drillEnd();
  isVariant = true; ask(makeQuestion(drill.queue[drill.i]));
}
function drillNext() { drill.i++; drillQ(); }
function drillEnd() {
  const d = drill; const gs = [...new Set(d.queue)];
  const mastered = gs.filter(g => S.gens[g] && (S.gens[g].st || 0) >= 2), still = gs.filter(g => !mastered.includes(g));
  let h = `<h1>${d.label}結束</h1><p class="sub">本回合答對 ${d.ok} / ${d.n} 題。</p><div class="stat"><div><b>${d.n ? Math.round(d.ok / d.n * 100) : 0}%</b><small>本回合正確率</small></div><div><b>${mastered.length}</b><small>已精熟考點</small></div><div><b>${still.length}</b><small>仍需加強</small></div></div>`;
  if (mastered.length) h += `<div class="panel"><h2>✔ 已精熟</h2>${mastered.map(g => `<span class="bd" style="margin:3px;display:inline-block;background:var(--okbg);color:var(--ok)">${genTitle(g)}</span>`).join('')}</div>`;
  if (still.length) h += `<div class="panel"><h2>⏳ 仍需加強</h2>${still.map(g => `<button class="btn ghost" style="margin:3px" onclick="startGen('${g}')">${genTitle(g)}</button>`).join('')}</div>`;
  h += `<div class="row">${weakGens().length ? `<button class="btn pri" onclick="startDrill()">再來一回特訓</button>` : ''}<button class="btn" onclick="startMock()">模擬考</button><button class="btn ghost" onclick="go('home')">回首頁</button></div>` + sponsor() + foot();
  drill = null; $('#app').innerHTML = h; window.scrollTo(0, 0);
  say(still.length ? 'desk' : 'clap', still.length ? `還有 <b>${still.length}</b> 個考點沒穩定，再來一回就會更熟！` : `全部精熟了，很棒！可以用模擬考驗收。`, still.length ? [['🎯 再一回', 'startDrill()']] : [['📝 模擬考', 'startMock()']]);
}

function qHead(q, extra = '') { return `<div class="badges"><span class="bd lv">${q.isCon ? (q.memo ? WD('memoTag', '📏 數字題') : q.of ? '🏛️ 官方原題' : WD('conTag', '觀念題')) : 'Level ' + q.level}</span>${q.multi ? MUL : ''}<span class="bd">${UNITS[q.unit].icon} ${UNITS[q.unit].name}</span>${q.isCon ? (q.of ? `<span class="bd">第 ${q.of.split(' 第 ')[1]}</span>` : '') : `<span class="bd">${q.title}</span>`}${extra}</div><div class="stem">${q.stem}</div>`; }
function optsHtml(q, fn) { if (q.multi && fn === 'answer') return `<div class="opts">${q.opts.map((o, i) => `<button class="opt" data-i="${i}" onclick="pickOpt(${i})"><span class="k">${L[i]}</span><span class="num">${o.text}</span></button>`).join('')}</div><div class="row" id="msub"><button class="btn pri" onclick="answer(-1)">送出答案（已選 <span id="mcnt">0</span> 個）</button></div>`; return `<div class="opts">${q.opts.map((o, i) => `<button class="opt" data-i="${i}" onclick="${fn}(${i})"><span class="k">${L[i]}</span><span class="num">${o.text}</span></button>`).join('')}</div>`; }

const ASK_TIPS = {
  0: '先圈出題目在問什麼：是「正確」還是「錯誤」、問的是哪一個規定。',
  1: '這題是基本題，先確認單位，再套公式。',
  2: '先圈出「求什麼、單位是什麼」，再選答案。',
  3: '多步驟題：把已知條件一條一條列出來，單位要先統一。',
  4: '綜合題：注意隱藏條件，例如最低量、加成、上限。'
};
function ask(q) {
  setNav(drill ? '' : 'home'); clearInterval(startMock._t); cur = q; cur.chosen = null; cur.sel = [];
  const extra = (drill ? `<span class="bd dr">${drill.label} ${drill.i + 1}/${drill.queue.length}</span>` : '') + (isVariant && !drill ? '<span class="bd var">變形題</span>' : '');
  $('#app').innerHTML = `<div class="panel">${qHead(q, extra)}${optsHtml(q, 'answer')}${!q.isCon ? calcBox() : ''}
  <div class="row"><button class="btn ghost" onclick="showHint(this)">💡 給我一點提示</button><button class="btn ghost" onclick="go('home')">${drill ? '結束特訓' : '回單元選單'}</button></div></div><div id="fb"></div>` + sponsor();
  window.scrollTo(0, 0);
  const g = S.gens[q.gen];
  let tip = q.multi ? '這題是<b>複選</b>：四個選項各自判斷，選好再按「送出答案」。' : q.tip || ASK_TIPS[q.level] || ASK_TIPS[2];
  if (g && g.et) { const e = Object.entries(g.et).sort((a, b) => b[1] - a[1])[0]; if (e && (g.st || 0) < 2) tip = `這個考點你之前犯過「<b>${e[0]}</b>」，這次特別注意！`; }
  if (drill && drill.type) tip = `專練「<b>${drill.type}</b>」：作答前先檢查這一類的陷阱。`;
  say(drill ? 'tablet' : 'think', tip);
}
function showHint(btn) { btn.outerHTML = `<div class="hint">💡 提示：${cur.formula.mnemonic}</div>`; say('pointup', `口訣：<b>${cur.formula.mnemonic}</b>`); }
function answer(i) {
  if (cur.chosen !== null) return;
  if (cur.multi) { if (i !== -1) return pickOpt(i); if (!cur.sel.length) return say('pointup', '至少要選一個選項，再按「送出答案」。'); cur.chosen = cur.sel.slice().sort(); } else { if (i < 0) return; cur.chosen = i; }
  const o = verdict(cur);
  rec(cur, o.correct, o.type, { variant: isVariant, drill: !!drill });
  if (drill) { drill.n++; if (o.correct) drill.ok++; else if (drill.queue.length < 20) drill.queue.push(cur.gen); }
  markOpts(cur);
  const st4 = drill
    ? `<div class="panel"><div class="stage" style="margin:0"><h3><span>階段四</span>${o.correct ? '繼續特訓' : '已加入稍後重考'}</h3><p style="margin:0 0 6px">${o.correct ? '答對了，下一題繼續。' : '這個考點會換一組數據，排在後面再考一次。'}</p><div class="row"><button class="btn yel" onclick="drillNext()">▶ 下一題（${drill.i + 2 > drill.queue.length ? '看結果' : (drill.i + 2) + '/' + drill.queue.length}）</button><button class="btn ghost" onclick="go('home')">結束特訓</button></div></div></div>`
    : `<div class="panel"><div class="stage" style="margin:0"><h3><span>${cur.isCon ? '接下來' : '階段四'}</span>${cur.isCon ? '同單元再練' : '變形題刻意練習'}</h3><p style="margin:0 0 6px">${cur.isCon ? '答錯的題目明天會自動排進「今日該複習」。' : '同一個考點、換一組數據再做一次，確認是真的學會。'}</p><div class="row"><button class="btn yel" onclick="${cur.isCon ? 'isVariant=false;next()' : 'variant()'}">▶ ${cur.isCon ? '下一題' : '來一題變形題'}</button>${cur.isCon ? '' : '<button class="btn" onclick="isVariant=false;next()">換一個考點</button>'}${!o.correct ? `<button class="btn" style="border-color:#7a3cd6;color:#7a3cd6" onclick="startDrillType('${o.type}')">🎯 針對「${o.type}」特訓</button>` : ''}<button class="btn ghost" onclick="go('home')">回首頁</button></div></div></div>`;
  $('#fb').innerHTML = feedback(cur) + st4;
  $('#fb').scrollIntoView({ behavior: 'smooth', block: 'start' });
  if (o.correct) say(isVariant ? 'clap' : 'thumb', cur.isCon ? '答對了，繼續下一題！' : isVariant ? '變形題也答對了，這個考點越來越穩！' : '答對了！先別急著認定學會，<b>變形題</b>也對才算數。', drill ? [['▶ 下一題', 'drillNext()']] : cur.isCon ? [['▶ 下一題', 'isVariant=false;next()']] : [['▶ 變形題', 'variant()']]);
  else say('pointup', `這題是「<b>${o.type}</b>」。${o.why || ''}<br>往下看解析。`, drill ? [['▶ 下一題', 'drillNext()']] : [['▶ 變形題', 'variant()'], ['🎯 同類錯誤特訓', `startDrillType('${o.type}')`]]);
}

function feedback(q) {
  const none = q.chosen == null, c = q.opts.find(x => x.correct), o = none ? (q.multi ? { correct: true } : c) : verdict(q);
  let h = `<div class="panel"><div class="verdict ${o.correct ? 'ok' : 'ng'}">${none ? '沒作答' : o.correct ? '✔ 答對了！' : '✘ 答錯了'}　正確答案：${ansText(q)}</div>`;
  h += `<div class="stage"><h3><span>階段一</span>錯誤診斷</h3>`;
  h += q.multi ? (o.correct ? `<p style="margin:4px 0 0">${none ? '這題沒有作答。' : '全部選對。'}複選題每個選項都要各自判斷，漏一個或多一個都不給分。</p>` : `<span class="etype">${o.type}</span><p style="margin:4px 0 0">${o.why}</p>`) : o.correct ? `<span class="etype okt">觀念正確</span><p style="margin:4px 0 0">${q.opts.some(x => x.why) ? '先別急著認定學會，變形題做對了才算數。其他選項各代表一種錯法：' : '往下看解析，確認是聽懂、看懂的，不是猜對的。'}</p><ul>${q.opts.filter(x => !x.correct && x.why).map(x => `<li><b>${x.text}</b>：${/^正確是/.test(x.why) ? '不符合規定或定義' : x.why}</li>`).join('')}</ul>`
    : `<span class="etype">${o.type}</span><p style="margin:4px 0 0">你選了 <b>${o.text}</b>${o.why ? '：' + o.why : '<br>正確答案和原因看下面解析。'}</p>`;
  if (q.isCon) {
    h += `</div><div class="stage"><h3><span>階段二</span>解析</h3><div class="sc">${q.formula.plain}</div>${q.memo ? memoTable(q.memo, q.row) : ''}${window.TTLaw ? TTLaw.html(q.stem + '。' + (q.multi ? ansText(q) : c.text) + '。' + q.formula.plain) : ''}</div></div>`;
    return h;
  }
  h += `</div><div class="stage"><h3><span>階段二</span>三段式鷹架解析</h3>
  <div class="sc"><b class="t">步驟 1｜萃取已知條件</b><ul>${q.known.map(k => `<li>${k}</li>`).join('')}</ul></div>`;
  h += `<div class="sc"><b class="t">步驟 2｜核心公式與口訣</b><div class="formula">${q.formula.expr}</div><dl class="kv"><dt>變數</dt><dd>${q.formula.vars}</dd><dt>適用條件</dt><dd>${q.formula.cond}</dd><dt>白話</dt><dd>${q.formula.plain}</dd><dt>口訣</dt><dd><b>${q.formula.mnemonic}</b></dd></dl></div>`;
  h += `<div class="sc"><b class="t">步驟 3｜代入與單位檢核</b><ol class="steps">${q.steps.map(s => `<li>${s}</li>`).join('')}</ol><p style="margin:8px 0 0">🔎 合理性檢查：${q.check}</p></div></div>`;
  h += `<div class="stage"><h3><span>階段三</span>30 秒精華觀念卡</h3><div class="card30">${card(q, o)}</div></div></div>`;
  return h;
}
function card(q, o) {
  if (o.correct) return `<h4>🧠 記住這句</h4><p style="margin:0">${q.formula.plain}<br><b>${q.formula.mnemonic}</b></p>`;
  const t = o.type; const txt = (q.card && q.card[t]) || GENERIC_CARD[t] || q.formula.plain;
  let h = `<h4>🎯 針對「${t}」</h4><p style="margin:0">${txt}</p>`;
  if (t === ERR.unit) h += `<table class="ut">${UNIT_TABLE.map(r => `<tr><td>${r[0]}</td><td><b>${r[1]}</b></td></tr>`).join('')}</table>`;
  return h;
}

// ---------- 模擬考 ----------
const mmss = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function mockList(n, W) { // 依配題比例分配題數（最大餘數法），觀念題不重複
  if (onlyMulti()) {   // 只練複選：配題權重那些單元多半沒有複選題，改從有複選題的單元照題數比例抽
    const us = Object.keys(UNITS).filter(u => UNITS[u].con && unitMultiN(u));
    if (us.length) {
      us.forEach(unitIdx);   // 先把每個單元的複選題題號算出來
      const pool = shuffle(us.flatMap(u => multiIdx[u].map(i => ({ u, i }))));
      return pool.slice(0, n).map(({ u, i }) => { const q = conceptQ(u, i); q.gen = 'c_' + u; return q; });
    }
  }
  const w = Object.entries(W || SITE.mock.w).filter(([u]) => UNITS[u] && !(noCalc() && !UNITS[u].con)), sum = w.reduce((a, x) => a + x[1], 0);
  const c = w.map(([u, v]) => ({ u, x: v / sum * n })); c.forEach(o => { o.n = Math.floor(o.x); }); let left = n - c.reduce((a, o) => a + o.n, 0);
  c.slice().sort((a, b) => (b.x - b.n) - (a.x - a.n)).forEach(o => { if (left > 0) { o.n++; left--; } });
  const out = []; c.forEach(({ u, n: k }) => {
    if (UNITS[u].con) mockPick(u, k).forEach(i => { const q = conceptQ(u, i); q.gen = 'c_' + u; out.push(q); });
    else { const g = shuffle(UNITS[u].gens.slice()); for (let i = 0; i < k; i++) out.push(makeQuestion(g[i % g.length])); }
  });
  return SITE.seq ? out : shuffle(out); // seq＝照考試順序出（聽力 Part 1→4、閱讀 Part 5→7），不打散
}
function mockPick(u, k) { // 題組（同一段音檔、同一篇文章，題目有 gp）整組抽、維持原順序；湊不滿時最後一組只取前幾題
  const Z = CB[u]; if (!Z.some(c => c.gp)) return shuffle([...Z.keys()]).slice(0, k);
  const M = new Map(); Z.forEach((c, i) => { const g = c.gp || 'x' + i; M.has(g) ? M.get(g).push(i) : M.set(g, [i]); });
  const G0 = shuffle([...M.values()]), use = []; let n = 0; const rest = G0.filter(a => { if (n + a.length > k) return true; n += a.length; use.push(a); return false; });
  if (n < k && rest.length) use.push(rest[0].slice(0, k - n));
  return use.sort((a, b) => a[0] - b[0]).flat();
}
function startMock(n) {
  setNav('mock'); drill = null; dvStop(); DV = null; mock = null; clearInterval(startMock._t); const M = SITE.mock;
  if (!n) {
    $('#app').innerHTML = mkResumeCard() + `<div class="panel"><h1 style="margin-top:0">📝 模擬考</h1><p class="sub">作答中不會顯示對錯，可以回上一題；交卷才公布成績與解析。免費，不限次數。</p>
    <div class="grid"><button class="ucard yel" onclick="startMock(10)"><span class="ic">⚡</span><b>快速 10 題</b><small>約 8 分鐘，隨時測一下</small></button><button class="ucard dark" onclick="startMock(${M.n})"><span class="ic">📝</span><b>完整 ${M.n} 題</b><small>限時 ${M.min} 分鐘，${PASS_T(M.pass)}</small></button></div>
    ${(SITE.mocks || []).length ? `<h2 style="margin:18px 0 6px">${WD('secT', '📋 照科目考')}</h2><p style="font-size:14px;color:var(--mute);margin:0 0 8px">${WD('secP', '題數和時間比照正式考試，單元比重照評鑑範圍估計。')}</p><div class="grid">${SITE.mocks.map((m, i) => `<button class="ucard dark" onclick="startMockSec(${i})"><span class="ic">${m.ic}</span><b>${m.t}</b><small>${m.n} 題，限時 ${m.min} 分鐘，${PASS_T(m.pass)}</small></button>`).join('')}</div>` : ''}
    ${lvs().length ? `<h2 style="margin:18px 0 6px">🏛️ 照考試格式：學科 80 題</h2><p style="font-size:14px;color:var(--mute);margin:0 0 8px">全部出官方題庫：單選 60 題（含共同科目 16 題）各 1 分、複選 20 題各 2 分，限時 100 分鐘，60 分及格。各工作項目的題數照題庫比例分配。</p><div class="grid">${lvs().map(v => `<button class="ucard dark" onclick="startMock80('${v}')"><span class="ic">🏛️</span><b>${v}學科模擬考</b><small>單選 60＋複選 20，限時 100 分鐘</small></button>`).join('')}</div>` : ''}
    ${lvs().length && lvs().some(v => Object.keys(LV).some(k => LV[k] === v && CB[k].some(c => c.m))) ? `<h2 style="margin:18px 0 6px">☑️ 只考複選題</h2><p style="font-size:14px;color:var(--mute);margin:0 0 8px">複選要全對才給分，最容易失分。抽 20 題官方複選題，不計時。</p><div class="grid">${lvs().filter(v => Object.keys(LV).some(k => LV[k] === v && CB[k].some(c => c.m))).map(v => `<button class="ucard" onclick="startMockMulti('${v}')"><span class="ic">☑️</span><b>${v}複選 20 題</b><small>官方題庫，全對才給分</small></button>`).join('')}</div>` : ''}
    ${PAPERS.length ? `<h2 style="margin:18px 0 6px">📄 官方原卷</h2><p style="font-size:14px;color:var(--mute);margin:0 0 8px">${SITE.paperNote || '照原卷題號與選項順序作答，不限時、會記錄花了多久。送分、多重答案和一定要看圖的題目已拿掉。'}</p><div class="grid">${foldCards(PAPERS, p => p[0], ([k, ic, nm]) => `<button class="ucard" onclick="startPaper('${k}')"><span class="ic">${ic}</span><b>${nm}</b><small>${CB[k].length} 題</small></button>`)}</div>` : ''}
    ${SITE.essay ? `<h2 style="margin:18px 0 6px">✍️ 申論題</h2><div class="grid">${essayCard()}</div>` : ''}
    <p style="font-size:14px;color:var(--mute);margin-bottom:0">${M.note}</p></div>` + sponsor() + foot(); window.scrollTo(0, 0); return;
  }
  mockRun(mockList(n), n === 10 ? 0 : M.min * 60);
}
function startMockSec(i) { // 分科模擬考（SITE.mocks）：一站有好幾科、各科題數與時間不同
  setNav('mock'); drill = null; dvStop(); DV = null; mock = null; clearInterval(startMock._t); const M = SITE.mocks[i]; if (!M) return startMock();
  mkGc('mock-sec' + i, '分科模擬考 ' + M.t); mockRun(mockList(M.n, M.w), M.min * 60, M.t); mock.sec = i;
}
const lvs = () => [...new Set(Object.values(LV))];
function startMock80(v) { // 技能檢定學科：官方題庫照工作項目比例抽，單選 60（共同科目四科各 4）＋複選 20
  setNav('mock'); drill = null; dvStop(); DV = null; mock = null; clearInterval(startMock._t);
  const list = offDraw(Object.keys(LV).filter(k => LV[k] === v)).map(x => { const q = conceptQ(x.u, x.i); q.gen = 'c_' + x.u; return q; });
  mockRun(list, 100 * 60, v + '學科模擬考'); mock.full = v;
}
function startMockMulti(v) { // 只考複選：學科的複選要全對才給分，單獨練一輪（2026-12-24 學員建議）
  setNav('mock'); drill = null; dvStop(); DV = null; mock = null; clearInterval(startMock._t);
  const us = Object.keys(LV).filter(k => LV[k] === v);
  const pool = shuffle(us.flatMap(k => CB[k].map((c, i) => ({ u: k, i, m: !!c.m })).filter(x => x.m)));
  if (!pool.length) return startMock();
  const list = pool.slice(0, 20).map(x => { const q = conceptQ(x.u, x.i); q.gen = 'c_' + x.u; return q; });
  mockRun(list, 0, v + '複選題專練');
}
function startPaper(k) { // 整份官方原卷：題號、選項順序都照原卷
  setNav('mock'); drill = null; dvStop(); DV = null; clearInterval(startMock._t); const P = PAPERS.find(x => x[0] === k); if (!P) return startMock();
  mockRun(CB[k].map((c, i) => { const q = conceptQ(k, i); q.gen = 'c_' + k; q.no = c.no; q.opts = c.o.map(t => q.opts.find(x => x.text === t)); return q; }), 0, P[2]);
}
/* 📌 接著上次（2026-12-24 學員建議：跳出畫面重進時不用從第一題重來）
   模擬考、官方原卷：整份題目連同已選的答案一起存，回來原樣接續。
   行車模式：記住這一輪聽過哪些題，接著聽時自動跳過。 */
const mkGc = (k, t) => { try { window.goatcounter && window.goatcounter.count({ path: SITE.key + '-' + k, title: t, event: true }); } catch (e) {} };
const MK_RESUME = 'pk_mk_' + SITE.key, DV_RESUME = 'pk_dvd_' + SITE.key, RESUME_DAYS = 7;
function mkSave() {
  if (!mock) return;
  try {
    localStorage.setItem(MK_RESUME, JSON.stringify({ v: 1, ts: Date.now(), i: mock.i, t0: mock.t0, lim: mock.lim, name: mock.name, full: mock.full, sec: mock.sec, list: mock.list }));
  } catch (e) { try { localStorage.removeItem(MK_RESUME); } catch (e2) {} } // 存不下就放棄，不要影響作答
}
function mkClear() { try { localStorage.removeItem(MK_RESUME); } catch (e) {} }
function mkHave() {
  try {
    const r = JSON.parse(localStorage.getItem(MK_RESUME) || 'null');
    if (!r || r.v !== 1 || !r.list || !r.list.length) return null;
    if (Date.now() - r.ts > RESUME_DAYS * 864e5) { mkClear(); return null; } // 放太久就不留了
    return r;
  } catch (e) { return null; }
}
function mkResume() {
  const r = mkHave(); if (!r) return startMock();
  setNav('mock'); drill = null; dvStop(); DV = null; clearInterval(startMock._t);
  mock = { list: r.list, i: r.i, t0: Date.now() - (r.ts - r.t0), lim: r.lim, name: r.name, full: r.full, sec: r.sec };
  startMock._t = setInterval(mkTick, 1000);
  mkGc('mock-resume', '接著寫上次的考卷');
  mockQ(); say('cross', `接著上次：第 ${mock.i + 1} 題，已經寫了 ${mock.list.filter(x => x.chosen != null).length} 題。`);
}
function mkResumeCard() {
  const r = mkHave(); if (!r) return '';
  const done = r.list.filter(x => x.chosen != null).length, d = Math.round((Date.now() - r.ts) / 6e4);
  const ago = d < 60 ? d + ' 分鐘前' : d < 1440 ? Math.round(d / 60) + ' 小時前' : Math.round(d / 1440) + ' 天前';
  return `<div class="panel" style="margin:0 0 14px;background:var(--hi2);border:2px solid #f0c040">
  <b style="font-size:17px">📌 上次有一份沒寫完</b>
  <p style="margin:6px 0;font-size:15px">${r.name || '模擬考'}：停在<b>第 ${r.i + 1} / ${r.list.length} 題</b>，已作答 ${done} 題（${ago}）。</p>
  <div class="row"><button class="btn pri" onclick="mkResume()">▶ 接著寫</button><button class="btn ghost" onclick="mkDrop()">丟掉，重新開始</button></div></div>`;
}
function mkQuit() {
  // 放棄這次作答但保留進度，回首頁後還能接著寫
  if (!confirm('要離開這份考卷嗎？進度會留著，下次可以接著寫。')) return;
  mkSave(); mkGc('mock-pause', '離開但保留進度'); go('home');
}
function mkDrop() { if (!confirm('這份沒寫完的考卷會刪掉，確定嗎？')) return; mkClear(); mkGc('mock-drop', '丟掉未完成考卷'); startMock(); }
function mkTick() { if (!mock) return clearInterval(startMock._t); const s = (Date.now() - mock.t0) / 1000, e = $('#mkT'); if (mock.lim && s >= mock.lim) { alert('時間到，自動交卷。'); return mockEnd(); } if (e) e.textContent = '⏱ ' + mmss(mock.lim ? mock.lim - s : s); }
function mockRun(list, lim, name) {
  mock = { list, i: 0, t0: Date.now(), lim, name };
  startMock._t = setInterval(mkTick, 1000);
  mockQ(); say('cross', `模擬考開始！一共 ${mock.list.length} 題，<b>全部作答完才公布答案</b>。不會的先跳過，最後再回來。`);
}
function mockQ() {
  const l = mock.list, q = l[mock.i], done = l.filter(x => x.chosen != null).length; cur = q;
  $('#app').innerHTML = `<div class="prog"><i style="width:${done / l.length * 100}%"></i></div><div class="panel"><div class="badges"><span class="bd lv">第 ${mock.i + 1} / ${l.length} 題</span>${q.no ? `<span class="bd">原卷第 ${q.no} 題</span>` : ''}${q.multi ? MUL : ''}<span class="bd">已答 ${done}</span><span class="bd" id="mkT">⏱ ${mmss(mock.lim ? Math.max(0, mock.lim - (Date.now() - mock.t0) / 1000) : (Date.now() - mock.t0) / 1000)}</span></div><div class="stem">${q.stem}</div>${optsHtml(q, 'mockAns')}${!q.isCon ? calcBox() : ''}
  <div class="row">${mock.i ? '<button class="btn" onclick="mockGo(-1)">◀ 上一題</button>' : ''}${mock.i < l.length - 1 ? `<button class="btn pri" id="mkNext" onclick="mockGo(1)">${q.chosen == null ? '先跳過 ▶' : '下一題 ▶'}</button>` : ''}<button class="btn yel" onclick="mockSubmit()">交卷</button></div>
  <details style="margin-top:12px"><summary style="cursor:pointer;font-weight:700">題號總覽</summary><div class="mkno">${l.map((x, i) => `<button class="${x.chosen != null ? 'on' : ''}${i === mock.i ? ' cur' : ''}" onclick="mock.i=${i};mockQ()">${i + 1}</button>`).join('')}</div></details>
  <div class="row"><button class="btn ghost" onclick="mkQuit()">放棄模擬考</button></div></div>`;
  mockMark(); window.scrollTo(0, 0);
}
function mockMark() { const q = mock.list[mock.i]; document.querySelectorAll('#app .opt').forEach((b, j) => b.classList.toggle('sel', q.multi ? (q.chosen || []).includes(j) : j === q.chosen)); const n = $('#mkNext'); if (n) n.textContent = q.chosen == null ? '先跳過 ▶' : '下一題 ▶'; }
function mockAns(i) { const q = mock.list[mock.i]; if (q.multi) { const s = (q.chosen || []).slice(), k = s.indexOf(i); if (k >= 0) s.splice(k, 1); else s.push(i); q.chosen = s.length ? s.sort() : null; } else q.chosen = i; mockMark(); mkSave(); }
function mockGo(d) { mock.i = Math.max(0, Math.min(mock.list.length - 1, mock.i + d)); mkSave(); mockQ(); }
function mockSubmit() { const n = mock.list.filter(x => x.chosen == null).length; if (n && !confirm(`還有 ${n} 題沒作答，確定要交卷嗎？`)) return; mockEnd(); }
function mockEnd() {
  if (!mock) return; clearInterval(startMock._t); mkClear();
  const l = mock.list, N = l.length, used = (Date.now() - mock.t0) / 1000, hit = right, F80 = mock.full;
  l.forEach(q => { if (q.chosen != null) rec(q, hit(q), verdict(q).type); });
  const sc = l.filter(hit).length, pt = F80 ? l.reduce((a, q) => a + (hit(q) ? (q.multi ? 2 : 1) : 0), 0) : Math.round(sc / N * 100), bad = l.filter(q => !hit(q)), by = {};
  l.forEach(q => { const u = by[q.unit] = by[q.unit] || { n: 0, c: 0 }; u.n++; if (hit(q)) u.c++; });
  const us = Object.entries(by).sort((a, b) => a[1].c / a[1].n - b[1].c / b[1].n), gens = [...new Set(bad.filter(q => !q.isCon).map(q => q.gen))];
  let h = `<h1>${mock.name ? mock.name + '：' : '模擬考成績：'}${pt} 分</h1><p class="sub">${pt >= SITE.mock.pass ? (SITE.goal ? '🎉 達到練習目標！' : '🎉 達到及格標準！') : `離 ${SITE.mock.pass} 分還差一點，`}答錯的題目點開可以看解析，觀念題錯題已排進「今日該複習」。${F80 ? '計分照考試：單選 60 題各 1 分、複選 20 題各 2 分。' : ''}</p>`;
  h += `<div class="stat"><div><b>${sc}/${N}</b><small>答對題數</small></div><div><b>${mmss(used)}</b><small>作答時間</small></div><div><b>${l.filter(q => q.chosen == null).length}</b><small>沒作答</small></div></div>`;
  h += `<div class="panel"><h2>各單元表現（最弱的在最上面）</h2>${us.map(([u, o]) => `<div class="lrow"><span>${UNITS[u].icon} ${UNITS[u].name}</span><div class="bar"><i style="width:${o.c / o.n * 100}%;background:${o.c / o.n >= .8 ? 'var(--ok)' : o.c / o.n >= .6 ? 'var(--hi)' : 'var(--ng)'}"></i></div><span>${o.c}/${o.n}</span></div>`).join('')}<div class="row"><button class="btn pri" onclick="startUnit('${us[0][0]}')">先補「${UNITS[us[0][0]].name}」</button>${gens.length ? `<button class="btn" onclick="startDrill(${JSON.stringify(gens).replace(/"/g, '&quot;')})">🎯 計算題特訓</button>` : ''}</div></div>`;
  h += `<div class="panel">${l.map((q, n) => ({ q, n })).sort((a, b) => hit(a.q) - hit(b.q) || a.n - b.n).map(({ q, n }) => { const ok = hit(q); return `<details class="rv"><summary>${ok ? '✔' : q.chosen == null ? '—' : '✘'} 第 ${q.no || n + 1} 題｜${(q.short || dvStrip(q.stem)).slice(0, 34)}…</summary><div style="margin-top:10px"><div class="stem">${q.stem}</div>${q.multi ? MUL : ''}${feedback(q)}${(window.TT && TT.star) ? `<div class="row">${TT.star(q)}</div>` : ''}</div></details>`; }).join('')}</div>`;
  h += `<div class="row"><button class="btn" onclick="${F80 ? `startMock80('${F80}')` : mock.sec != null ? `startMockSec(${mock.sec})` : 'startMock()'}">再考一次</button><button class="btn ghost" onclick="go('rec')">看學習紀錄</button><button class="btn ghost" onclick="go('home')">回首頁</button></div>` + sponsor() + foot();
  $('#app').innerHTML = h; mock = null; window.scrollTo(0, 0);
  say(pt >= SITE.mock.pass ? 'clap' : 'desk', `${pt} 分！最該補的是<b>${UNITS[us[0][0]].name}</b>。`, [['先補這一單元', `startUnit('${us[0][0]}')`]]);
}

// ---------- 考試用計算機（v6，計算題下方） ----------
function cxAway() { const t = document.getElementById('tutor'); if (t) { t.classList.add('min', 'cxon'); clearTimeout(say._t); } }
let CX = { ans: 0, deg: true, hist: '' };
const CX_TOUCH = (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches) || ('ontouchstart' in window);
function cxEval(src) {
  const s = src.replace(/÷/g, '/').replace(/×/g, '*').replace(/−/g, '-').replace(/√/g, 'sqrt').replace(/π/g, 'pi').replace(/\s+/g, '');
  const toks = []; let i = 0;
  while (i < s.length) {
    const c = s[i];
    const m = /^(\d+\.?\d*|\.\d+)(E[+-]?\d+)?/.exec(s.slice(i));
    if (m) { toks.push({ t: 'n', v: parseFloat(m[0].replace('E', 'e')) }); i += m[0].length; continue; }
    const w = /^(sqrt|sin|cos|tan|log|ln|pi|Ans)/.exec(s.slice(i));
    if (w) { const n = w[0]; if (n === 'pi') toks.push({ t: 'n', v: Math.PI }); else if (n === 'Ans') toks.push({ t: 'n', v: CX.ans }); else toks.push({ t: 'f', v: n }); i += n.length; continue; }
    if ('+-*/^()'.includes(c)) { toks.push({ t: c }); i++; continue; }
    throw new Error('bad');
  }
  // 隱含乘法：2π、2(3)、)(、3sin(
  const T = [];
  toks.forEach((k, j) => { const p = T[T.length - 1]; if (p && (p.t === 'n' || p.t === ')') && (k.t === 'n' || k.t === '(' || k.t === 'f')) T.push({ t: '*' }); T.push(k); });
  let depth = 0; T.forEach(k => { if (k.t === '(') depth++; if (k.t === ')') depth--; }); while (depth-- > 0) T.push({ t: ')' });
  let p = 0; const peek = () => T[p], eat = t => { if (!T[p] || T[p].t !== t) throw new Error('bad'); p++; };
  const rad = x => CX.deg ? x * Math.PI / 180 : x;
  const F = { sqrt: Math.sqrt, sin: x => Math.sin(rad(x)), cos: x => Math.cos(rad(x)), tan: x => Math.tan(rad(x)), log: Math.log10, ln: Math.log };
  function expr() { let v = term(); while (peek() && (peek().t === '+' || peek().t === '-')) { const o = T[p++].t; const r = term(); v = o === '+' ? v + r : v - r; } return v; }
  function term() { let v = unary(); while (peek() && (peek().t === '*' || peek().t === '/')) { const o = T[p++].t; const r = unary(); v = o === '*' ? v * r : v / r; } return v; }
  function unary() { if (peek() && peek().t === '-') { p++; return -unary(); } if (peek() && peek().t === '+') { p++; return unary(); } return power(); }
  function power() { const b = primary(); if (peek() && peek().t === '^') { p++; return Math.pow(b, unary()); } return b; }
  function primary() { const k = peek(); if (!k) throw new Error('bad'); if (k.t === 'n') { p++; return k.v; } if (k.t === 'f') { p++; eat('('); const v = expr(); eat(')'); return F[k.v](v); } if (k.t === '(') { p++; const v = expr(); eat(')'); return v; } throw new Error('bad'); }
  const v = expr(); if (p !== T.length) throw new Error('bad'); return v;
}
function cxFmt(v) { if (!isFinite(v)) return '錯誤'; if (v === 0) return '0'; const a = Math.abs(v); if (a >= 1e10 || a < 1e-6) return v.toExponential(6).replace('e', ' × 10^'); return String(parseFloat(v.toPrecision(10))); }
function calcBox() {
  const K = [['sin(', 'cos(', 'tan(', 'log(', 'ln('], ['√(', '^', '(', ')', 'π'], ['7', '8', '9', '÷', '⌫'], ['4', '5', '6', '×', 'AC'], ['1', '2', '3', '−', 'Ans'], ['0', '.', 'E', '+', '=']];
  const lab = { 'sin(': 'sin', 'cos(': 'cos', 'tan(': 'tan', 'log(': 'log', 'ln(': 'ln', '√(': '√', '^': 'xʸ', 'E': '×10ⁿ' };
  return `<details class="cxbox" open><summary>🧮 考試用計算機 <small>（${CX.deg ? 'DEG 度' : 'RAD 弧度'}）</small></summary>
  <div class="cxwrap"><div class="cxhist" id="cxh">${CX.hist || '&nbsp;'}</div>
  <input id="cx" class="cxin" type="text" autocomplete="off" spellcheck="false" ${CX_TOUCH ? 'inputmode="none" readonly' : ''} placeholder="例：3550*0.466 或 1000*0.7*44/12" onfocus="cxAway()" onkeydown="if(event.key==='Enter'){event.preventDefault();cxKey('=')}">
  <div class="cxout" id="cxo">= 0</div>
  <div class="cxkeys">${K.flat().map(k => `<button type="button" class="cxk${'=AC⌫'.includes(k) ? ' cxs' : /[\d.]/.test(k) ? ' cxn' : ''}" onclick="cxKey('${k}')">${lab[k] || k}</button>`).join('')}</div>
  <div class="cxfoot"><button type="button" class="cxk" style="width:auto;padding:4px 10px" onclick="CX.deg=!CX.deg;this.closest('details').querySelector('summary small').textContent='（'+(CX.deg?'DEG 度':'RAD 弧度')+'）';this.textContent=CX.deg?'切換成 RAD':'切換成 DEG'">${CX.deg ? '切換成 RAD' : '切換成 DEG'}</button><small>${CX_TOUCH ? '用上方按鍵輸入（不會跳出手機鍵盤）' : '可直接用鍵盤輸入，Enter 計算'}；log＝常用對數、ln＝自然對數</small></div></div></details>`;
}
function cxKey(k) {
  const el = document.getElementById('cx'); if (!el) return;
  cxAway();
  if (k === 'AC') { el.value = ''; document.getElementById('cxo').textContent = '= 0'; return; }
  if (k === '⌫') { el.value = el.value.slice(0, -1); return; }
  if (k === '=') {
    if (!el.value.trim()) return;
    try { const v = cxEval(el.value); CX.ans = v; CX.hist = el.value + ' ='; document.getElementById('cxh').textContent = CX.hist; document.getElementById('cxo').textContent = '= ' + cxFmt(v); el.value = ''; el.placeholder = 'Ans = ' + cxFmt(v); }
    catch (e) { document.getElementById('cxo').textContent = '算式有誤，請檢查括號或運算符號'; }
    return;
  }
  el.value += k;
  if (!CX_TOUCH) el.focus({ preventScroll: true });
}

const num = (id, d) => { const el = document.getElementById(id); const v = el ? parseFloat(el.value) : NaN; return isFinite(v) ? v : d; };
const sel = id => { const el = document.getElementById(id); return el ? el.value : ''; };
const R2 = (v, d = 2) => isFinite(v) ? (Math.round(v * Math.pow(10, d)) / Math.pow(10, d)).toLocaleString('zh-TW', { minimumFractionDigits: d, maximumFractionDigits: d }) : '—';
const ok = (b, y, n) => `<b style="color:${b ? 'var(--ok)' : 'var(--ng)'}">${b ? y : n}</b>`;
// ---------- 📏 數字速記表 ----------
const memoOf = () => Object.keys(UNITS).filter(u => MEMO[u]).map(u => [u, MEMO[u]]);
const memoN = () => memoOf().reduce((a, x) => a + x[1].reduce((b, t) => b + t.rows.length, 0), 0);
function memoTable(T, hl) { return `<div class="mmw"><b>📏 ${T.t}</b><small>${T.src}</small><table class="mm">${T.rows.map((r, i) => `<tr class="${i === hl ? 'hl' : ''}"><td>${r[0]}</td><td><b>${r[1]}</b></td><td><small>${r[2]}</small></td></tr>`).join('')}</table></div>`; }
function memoHtml() {
  if (!memoN()) return '';
  return `<div class="panel"><h2>📏 ${WD('memo', '數字速記表')}</h2><label class="ttrc" style="margin:0 0 10px"><input type="checkbox" onchange="document.querySelectorAll('.mmw').forEach(e=>e.classList.toggle('hide',this.checked));dvGc('memo-hide','速記表遮答案')"> ${WD('memoHide', '遮住答案，點一下數字才顯示（自我測驗）')}</label>${memoOf().map(([u, L]) => `<details class="mmd" ontoggle="if(this.open)dvGc('memo-open','打開速記表')"><summary>${UNITS[u].icon} ${UNITS[u].name}（${L.reduce((a, t) => a + t.rows.length, 0)}）</summary>${L.map(t => memoTable(t, -1)).join('')}<div class="row"><button class="btn" onclick="startUnit('${u}')">練這個單元</button></div></details>`).join('')}</div>`;
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.mmw.hide td:nth-child(2)'); if (b) b.classList.toggle('show'); });
const LINKS = SITE.links || [];
const TOOLS = {}; (SITE.tools || []).forEach(k => { if (TOOL[k]) TOOLS[k] = TOOL[k]; });
let curTool = Object.keys(TOOLS)[0];
function linksHtml() { return LINKS.length ? `<div class="panel"><h2>📎 官方資料</h2><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:8px">${LINKS.map(l => `<a href="${l[1]}" target="_blank" rel="noopener" style="display:block;text-decoration:none;color:var(--ink);background:var(--sub);border:1px solid var(--line);border-radius:10px;padding:10px 12px"><b>${l[0]}</b><br><small style="color:var(--mute)">${l[2]}</small></a>`).join('')}</div></div>` : ''; }
function toolsHtml() {
  const t = TOOLS[curTool]; if (!t) return linksHtml();
  const fields = t.f.map(([id, lab, u, d, opts]) => opts
    ? `<label style="display:flex;flex-direction:column;gap:4px;font-size:14px;color:var(--ink2)">${lab}<select id="${id}" onchange="calcRun()" style="font:inherit;padding:8px;border:2px solid var(--line);border-radius:8px;background:var(--card)">${opts.map(o => `<option value="${o[0]}"${o[0] === d ? ' selected' : ''}>${o[1]}</option>`).join('')}</select></label>`
    : `<label style="display:flex;flex-direction:column;gap:4px;font-size:14px;color:var(--ink2)">${lab}${u ? `（${u}）` : ''}<input id="${id}" type="number" step="any" inputmode="decimal" value="${d}" oninput="calcRun()" style="font:inherit;padding:8px;border:2px solid var(--line);border-radius:8px"></label>`).join('');
  return `<div class="panel" id="tools"><h2>🧮 計算工具</h2><p style="margin:0 0 10px;color:var(--mute);font-size:14px">輸入現場或題目的數字，馬上算出結果。結果僅供學習與初步評估，正式判定請以法規及專業評估為準。</p>
  <label style="display:flex;flex-direction:column;gap:4px;font-size:14px;color:var(--ink2);margin-bottom:12px">選擇工具<select onchange="curTool=this.value;$('#tools').outerHTML=toolsHtml();calcRun()" style="font:inherit;font-weight:700;padding:10px;border:2px solid var(--ink);border-radius:10px;background:var(--card)">${Object.entries(TOOLS).map(([k, v]) => `<option value="${k}"${k === curTool ? ' selected' : ''}>${v.name}</option>`).join('')}</select></label>
  <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:10px">${fields}</div>
  <div id="calcOut" class="card30" style="margin-top:12px;line-height:1.8"></div></div>` + linksHtml();
}
function calcRun() { const o = document.getElementById('calcOut'); if (!o) return; try { o.innerHTML = TOOLS[curTool].run(); } catch (e) { o.innerHTML = '請確認輸入的數字。'; } }
function toolsView() { mock = null; drill = null; setNav('tools'); $('#app').innerHTML = `<h1>${memoN() ? WD('memo', '速記表') : '工具'}${Object.keys(TOOLS).length ? '・計算工具' : ''}</h1><p class="sub">${WD('memoP', '考前把數字看一輪；工作上想快速估算，也可以用下面的計算工具。')}</p>` + memoHtml() + toolsHtml() + sponsor() + foot(); calcRun(); window.scrollTo(0, 0); say('present', '勾「遮住答案」就能自己考自己。法規數字以全國法規資料庫現行條文為準。'); }

// ---------- 學習紀錄 ----------
// ---------- ✍️ 申論題（SITE.essay 有設定的站才有；點進去才載入 tutor/essay.js 和題目檔）----------
function essayRec() { try { return JSON.parse(localStorage.getItem(SITE.key + '_essay') || '{}') || {}; } catch (e) { return {}; } }
function essayCard() {
  const E = SITE.essay; if (!E) return ''; const n = Object.keys(essayRec()).length;
  return `<button class="ucard" onclick="startEssay()" style="border:2px solid var(--ink)"><span class="ic">✍️</span><b>申論題練習</b><small>${E.yr}官方原題 ${E.n} 題，附參考答案、評分要點和 AI 批改${n ? `・已寫 ${n} 題` : ''}</small></button>`;
}
function startEssay(id) { // 名稱固定：track.js 用 start 開頭的函式記「開始練習」
  const E = SITE.essay; if (!E) return home();
  if (DV) { dvStop(); DV = null; } mock = null; drill = null; cur = null; clearInterval(startMock._t); setNav('');
  if (window.EZ) return EZ.open(id);
  $('#app').innerHTML = '<div class="panel">⏳ 申論題載入中…</div>'; window.scrollTo(0, 0);
  const js = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no(); }; document.body.appendChild(s); });
  (window.SITE_ESSAY ? Promise.resolve() : js(`../tutor/pool/${E.file}.js?v=${E.v}`)).then(() => js(`../tutor/essay.js?v=${E.v}`)).then(() => EZ.open(id))
    .catch(() => { $('#app').innerHTML = `<div class="panel"><p>申論題沒有載入成功，請確認網路後再試一次。</p><div class="row"><button class="btn pri" onclick="startEssay()">再試一次</button><button class="btn ghost" onclick="go('home')">回首頁</button></div></div>`; });
}
function essayDone() { } // 自己評分完成一題：給 track.js 記「完成題數」（AI 批改由 /grade 自動記）

let confirmReset = false;
function records() {
  setNav('rec'); const t = S.total, v = S.variant, d = S.drill;
  let h = `<h1>學習紀錄</h1><p class="sub">紀錄存在這台裝置；要換手機或多台裝置一起用，往下用 ☁️ Google 登入同步或 💾 備份。</p>
  <div class="stat"><div><b>${t.n}</b><small>總作答題數</small></div><div><b>${pct(t) ?? '—'}${t.n ? '%' : ''}</b><small>整體正確率</small></div><div><b>${pct(v) ?? '—'}${v.n ? '%' : ''}</b><small>變形題正確率（${v.n} 題）</small></div><div><b>${pct(d) ?? '—'}${d.n ? '%' : ''}</b><small>特訓正確率（${d.n} 題）</small></div></div>`;
  h += `<div class="panel"><h2>各單元掌握度</h2>${Object.entries(UNITS).map(([k, u]) => { const p = pct(S.units[k]); return `<div class="lrow"><span>${u.icon} ${u.name}</span><div class="bar"><i style="width:${p || 0}%;background:${p === null ? 'var(--line)' : p >= 80 ? 'var(--ok)' : p >= 60 ? 'var(--hi)' : 'var(--ng)'}"></i></div><span>${p === null ? '未練習' : p + '%'}</span></div>`; }).join('')}</div>`;
  if (SITE.essay) { const r = Object.values(essayRec()), hi = r.filter(x => x.ok).length; h += `<div class="panel"><h2>✍️ 申論題</h2><p style="margin:0">${r.length ? `已寫 <b>${r.length}</b> 題，其中 <b>${hi}</b> 題達到六成。` : '還沒寫過。申論題要動手寫才會進步。'}</p><div class="row"><button class="btn" onclick="startEssay()">${r.length ? '繼續寫' : '開始寫'}</button></div></div>`; }
  const es = Object.entries(S.errs).sort((a, b) => b[1] - a[1]);
  h += `<div class="panel"><h2>常犯錯誤類型</h2>${es.length ? es.map(([k, n]) => `<div class="lrow" style="grid-template-columns:130px 1fr 56px 74px"><span>${k}</span><div class="bar"><i style="width:${n / es[0][1] * 100}%;background:var(--ng)"></i></div><span>${n} 次</span><button class="btn ghost" style="padding:3px 8px;font-size:13px" onclick="startDrillType('${k}')">特訓</button></div>`).join('') : '<p>還沒有錯誤紀錄。</p>'}</div>`;
  const gs = Object.entries(S.gens).filter(([k]) => G[k]).sort((a, b) => a[1].c / a[1].n - b[1].c / b[1].n);
  if (gs.length) h += `<div class="panel"><h2>各考點明細</h2>${gs.map(([k, g]) => `<div class="lrow"><span style="font-size:13px">${(g.st || 0) >= 2 ? '✔ ' : g.w ? '⏳ ' : ''}${g.t}</span><div class="bar"><i style="width:${g.c / g.n * 100}%"></i></div><span>${g.c}/${g.n}</span></div>`).join('')}<p style="font-size:13px;color:var(--mute)">✔ 連續答對 2 次（精熟）　⏳ 有錯誤紀錄、尚未精熟</p><div class="row">${weakGens().length ? `<button class="btn yel" onclick="startDrill()">🎯 錯題特訓（${weakGens().length} 個考點）</button>` : ''}</div></div>`;
  if (window.PinganSync) h += PinganSync.recCard();
  h += `<div class="panel"><button class="btn ghost" onclick="confirmReset=true;records()">清除所有紀錄</button>${confirmReset ? `<div class="confirm">確定要清除嗎？清除後無法復原。<div class="row"><button class="btn" style="border-color:var(--ng);color:var(--ng)" onclick="S=blank();save();try{localStorage.removeItem(SITE.key+'_essay')}catch(e){};confirmReset=false;records()">確定清除</button><button class="btn ghost" onclick="confirmReset=false;records()">取消</button></div></div>` : ''}</div>` + sponsor() + foot();
  $('#app').innerHTML = h;
  const te = topErr();
  say('present', t.n ? `你已經練了 <b>${t.n}</b> 題，正確率 ${pct(t)}%。${te ? `最該加強的是「<b>${te[0]}</b>」。` : ''}` : '還沒有紀錄喔，先去練幾題吧！', te ? [['🎯 針對特訓', `startDrillType('${te[0]}')`]] : []);
}
function foot() { return `<div class="foot">${SITE.foot}　快捷鍵：作答時可按 1–4 或 A–D。　<a href="${SPONSOR}" target="_blank" rel="noopener noreferrer sponsored">☕ 贊助作者</a></div>`; }

// ---------- 🚗 行車模式（共用版）：手機比對答案，不連 AI，免費不限 ----------
const DV_P = SITE.key;
/* 深色模式：三態（跟隨系統／深色／淺色）。表頭右上角那顆鈕按一下換一態。
   避免閃白的早期套用寫在 index.html 的 <head>，見 tools/tutor/build.py。 */
const TH_K = SITE.key + '_theme';
function themeGet() { try { const v = localStorage.getItem(TH_K); return v === 'dark' || v === 'light' ? v : 'auto'; } catch (e) { return 'auto'; } }
function themeSet(v) {
  try { v === 'auto' ? localStorage.removeItem(TH_K) : localStorage.setItem(TH_K, v); } catch (e) { }
  v === 'auto' ? document.documentElement.removeAttribute('data-theme') : document.documentElement.setAttribute('data-theme', v);
}
function thBtnSync() {
  const b = document.getElementById('thbtn'); if (!b) return;
  const v = themeGet(), nm = v === 'dark' ? '深色' : v === 'light' ? '淺色' : '跟隨系統';
  b.textContent = v === 'dark' ? '🌙' : v === 'light' ? '☀️' : '🌓';
  b.setAttribute('aria-label', '切換深色模式（目前：' + nm + '）'); b.title = '切換深色模式（目前：' + nm + '）';
}
function themeCycle() {
  const nx = { auto: 'dark', dark: 'light', light: 'auto' }[themeGet()];
  themeSet(nx); thBtnSync(); dvGc('theme-' + nx, '切換主題：' + nx);
}
document.addEventListener('DOMContentLoaded', thBtnSync);

function dvGc(k, t) { try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: DV_P + '-' + k, title: t, event: true }); } catch (e) { } }
const DV_FREE = 40, VSR = window.SpeechRecognition || window.webkitSpeechRecognition;
let DV = null;
const dvStrip = t => String(t || '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/[≤≦]/g, '小於等於').replace(/[≥≧]/g, '大於等於').replace(/m³/g, '立方公尺').replace(/℃/g, '度C').replace(/%/g, '%').replace(/\s+/g, ' ').trim();
function dvCnNum(t) {
  const D = { 零: 0, 〇: 0, 一: 1, 二: 2, 兩: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 }, U = { 十: 10, 百: 100, 千: 1000, 萬: 10000 };
  return String(t).replace(/[零〇一二兩三四五六七八九十百千萬]+(點[零〇一二三四五六七八九]+)?/g, m => {
    const [ip, fp] = m.split('點'); let tot = 0, sec = 0, n = 0;
    for (const ch of ip) { if (ch in D) n = D[ch]; else { const u = U[ch]; if (u === 10000) { tot += (sec + n) * u; sec = 0; } else sec += (n || 1) * u; n = 0; } }
    return String(tot + sec + n) + (fp ? '.' + [...fp].map(c => D[c]).join('') : '');
  });
}
const dvNums = t => (dvCnNum(String(t).replace(/,/g, '')).match(/\d+(?:\.\d+)?/g) || []).map(Number);
function dvPrefs() { try { return Object.assign({ set: 'mix', how: 'ans', r: 1.05, w: 15 }, JSON.parse(localStorage.getItem(DV_P + '_dvp') || '{}')); } catch (e) { return { set: 'mix', how: 'ans', r: 1.05, w: 15 }; } }
function dvVoice() { const vs = speechSynthesis.getVoices(); return vs.find(v => /zh[-_]TW/i.test(v.lang)) || vs.find(v => /zh[-_](Hant|HK)/i.test(v.lang)) || vs.find(v => /^zh/i.test(v.lang)) || null; }
function dvUnlockTts() { try { if (speechSynthesis.speaking) speechSynthesis.cancel(); speechSynthesis.resume(); const u = new SpeechSynthesisUtterance('。'); u.lang = 'zh-TW'; u.volume = 0.01; speechSynthesis.speak(u); speechSynthesis.getVoices(); } catch (e) { } }
function dvBeep(f = 880) { try { const a = DV.ac || (DV.ac = new (window.AudioContext || window.webkitAudioContext)()); const o = a.createOscillator(), g = a.createGain(); o.frequency.value = f; g.gain.value = 0.15; o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + 0.18); } catch (e) { } }
const dvPro = () => { try { return localStorage.getItem('pe_pro') === '1'; } catch (e) { return false; } };
const dvToday = () => new Date().toLocaleDateString('sv');
function dvUsed() { try { const o = JSON.parse(localStorage.getItem(DV_P + '_dv') || '{}'); return o.d === dvToday() ? o.n || 0 : 0; } catch (e) { return 0; } }
function dvAddUse() { try { localStorage.setItem(DV_P + '_dv', JSON.stringify({ d: dvToday(), n: dvUsed() + 1 })); } catch (e) { } }
const dvLeft = () => dvPro() ? Infinity : Math.max(0, DV_FREE - dvUsed());
function dvUnlock() { dvGc('drive-unlock', '行車模式點贊助'); location.href = '../oshb/#unlock-' + DV_P; }
const dvSleep = ms => new Promise(r => setTimeout(r, ms));
const dvOff = id => !DV || DV.stop || DV.id !== id;
function dvSay(text) {
  return new Promise(ok => {
    if (!DV || DV.stop) return ok();
    const busy = speechSynthesis.speaking || speechSynthesis.pending; if (busy) speechSynthesis.cancel();
    const parts = dvStrip(text).split(/(?<=[。！？；\n])/).reduce((a, x) => { const l = a[a.length - 1]; if (l && (l + x).length < 90) a[a.length - 1] = l + x; else if (x.trim()) a.push(x); return a; }, []);
    let i = 0; const id = DV.id, tk = DV.tk = (DV.tk || 0) + 1, T = window.PinganTTS || { fix() { } }; DV.sayOk = ok;
    const off = () => dvOff(id) || DV.tk !== tk;
    // 念一段：選的語音失敗就改用系統預設語音重念；3 秒沒出聲就顯示「重新念／改用看的」；改用看的時按閱讀速度往下走，流程不會卡住
    const say = (t, plain) => {
      let done = false; const fin = () => { if (done) return; done = true; next(); }, dog = ms => { clearTimeout(DV.dog); DV.dog = setTimeout(fin, ms); };
      const full = Math.max(4000, t.length * 380 / DV.rate + 1500), read = Math.max(2500, t.length * 130);
      clearTimeout(DV.chk); DV.re = () => { if (off()) return; done = true; DV.plain = true; say(t, true); }; DV.look = () => { if (!off() && !done) dog(read); };
      if (DV.mute) return dog(read);
      const v = plain || DV.plain ? null : dvVoice(), u = DV.u = new SpeechSynthesisUtterance(t); u.lang = 'zh-TW'; if (v) u.voice = v; u.rate = DV.rate;
      u.onstart = () => { if (off() || done) return; DV.heard = true; T.fix(false); dog(full); };
      u.onend = () => { if (done || off()) return; fin(); };
      u.onerror = e => {
        if (done || off()) return; const er = e && e.error; if (er === 'interrupted' || er === 'canceled') return fin();
        if (v) { done = true; DV.plain = true; return say(t, true); }
        T.fix(true, er); dog(read);
      };
      dog(full); if (!DV.heard) DV.chk = setTimeout(() => { if (!off() && !done && !DV.heard && !DV.mute) T.fix(true, 'nostart'); }, 3000);
      speechSynthesis.resume(); speechSynthesis.speak(u);
    };
    const next = () => { clearTimeout(DV && DV.dog); if (off() || i >= parts.length) return ok(); say(parts[i++]); };
    setTimeout(next, busy ? 200 : 30);
  });
}
function dvTtsTap(k) {
  if (!DV) return; if (window.PinganTTS) PinganTTS.fix(false);
  if (k === 'fine') { DV.heard = true; return; }
  if (k === 'mute') { DV.mute = true; clearTimeout(DV.chk); try { speechSynthesis.cancel(); } catch (e) { } if (DV.look) DV.look(); return; }
  DV.heard = false; const re = DV.re; if (!re) return; const busy = speechSynthesis.speaking || speechSynthesis.pending; if (busy) speechSynthesis.cancel(); if (busy) setTimeout(re, 200); else re();
}
// 收音一次：回傳辨識文字（沒聽到回傳 ''）
function dvHear(ms) {
  // 作答等待時間可設定；手機語音辨識安靜幾秒就會自己停，所以在時間內沒聽到聲音就自動重開，直到時間到
  return new Promise(ok => {
    if (!DV || DV.stop || !VSR) return ok('');
    const id = DV.id, t0 = Date.now(); let txt = '', done = false, heard = false, to = 0, dl = 0, r = null;
    const end = () => { if (done) return; done = true; clearTimeout(to); clearTimeout(dl); if (r) { r.onresult = r.onend = r.onerror = null; try { r.abort(); } catch (e) { } } if (DV) { DV.rec = null; DV.tap = null; } ok(txt.trim()); };
    // 🫰 按鈕作答（2026-12-24 學員：語音講好幾次還是判錯，要能用按的）
    // 按下選項＝說出那個選項，後面的判定、計分、解析都跟開口作答走同一條路
    if (DV) DV.tap = (j) => { const a = $('#dvans'); if (a) a.textContent = '🫰 ' + DV_N[j]; txt = DV_N[j]; end(); };
    const go = () => {
      if (done) return; if (!DV || DV.stop || DV.id !== id) return end();
      r = new VSR(); r.lang = 'zh-TW'; r.continuous = false; r.interimResults = true;
      r.onresult = e => { txt = [...e.results].map(x => x[0].transcript).join(''); heard = !!txt.trim(); const a = $('#dvans'); if (a) a.textContent = '🎙 ' + txt; if ([...e.results].some(x => x.isFinal)) setTimeout(end, 150); else { clearTimeout(to); to = setTimeout(end, 2500); } };
      r.onend = () => { if (done) return; if (heard || Date.now() - t0 > ms - 800) return end(); setTimeout(go, 300); };
      r.onerror = ev => { if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') { DV.noMic = 1; end(); } else if (ev.error === 'network' || ev.error === 'audio-capture') end(); };
      try { r.start(); } catch (e) { end(); }
    };
    DV.rec = { end }; dvBeep(); dvUi(`🎙 請說答案…（${Math.round(ms / 1000)} 秒內）`);
    go(); dl = setTimeout(end, ms);
  });
}
function dvCmd(t) {
  if (/結束練習|停止練習/.test(t)) return 'end';
  if (/再[唸念講說聽]一?[次遍下]|重[唸念講說播複聽]|重新[唸念講說]|再一[次遍]|再[唸念講]|題目是什麼|聽不清楚|沒聽清楚/.test(t)) return 'repeat';
  if (/等一下|等等|等我|讓我想|想一下|想一想|稍等/.test(t)) return 'wait';
  if (/不知道|跳過|不會|忘了/.test(t)) return 'skip';
  return '';
}
const DV_HOMO = [['Aa欸誒ㄟ唉哎愛矮艾礙埃挨', 0], ['Bb逼比必畢筆碧鼻嗶幣閉壁避彼庇貝被背杯悲碑卑備倍輩斃璧臂蔽敝弊', 1], ['Cc西希吸溪夕喜息細洗戲係系習席惜悉昔析稀錫嘻熙犀硒璽喜檄', 2], ['Dd低滴弟迪帝地底第敵笛抵遞蒂締狄荻嘀的得德', 3], ['Ee', 4], ['Ff', 5]];
const DV_NUMH = [['一1１壹衣依醫伊易億意義藝', 0], ['二2２貳兩兒爾而耳餌邇', 1], ['三3３參叁山杉衫傘散珊閃', 2], ['四4４肆是事試市世式室勢逝寺似思絲斯死私司飼嗣', 3], ['五5５伍午武舞霧', 4], ['六6６陸綠錄路露', 5]];
const DV_EN = [[/^(a|ay|eh|ei|hey|ei?gh)$/, 0], [/^(b|bee|be|bi|bb|p|pee|bea|beat?)$/, 1], [/^(c|see|sea|si|she|cee|ci|xi)$/, 2], [/^(d|dee|di|the|dd|t|tee|day|they)$/, 3], [/^(e|ee)$/, 4], [/^(f|ef|eff)$/, 5]];
// 直接說選項內容也算（例如「3 小時」）：先比對選項文字；四個選項都是數字開頭時，說數字＝說那個數值（說「第三個」「三號」才算第幾個選項）
function dvOptHit(t, opts) {
  if (!opts || !opts.length) return -1;
  const nz = x => dvCnNum(dvStrip(x)).replace(/[\s，。、！？；：,.!?;:「」『』（）()]/g, '').toLowerCase();
  const s = nz(t); if (!s) return -1;
  const O = opts.map(nz); let best = -1, bl = 0;
  O.forEach((o, j) => { if (o.length >= 2 && s.includes(o) && o.length > bl) { best = j; bl = o.length; } });
  if (best >= 0) return best;
  if (s.length >= 2 && !/^[a-z0-9.]+$/.test(s)) { const k = O.map((o, j) => o.includes(s) ? j : -1).filter(j => j >= 0); if (k.length === 1) return k[0]; }
  if (/第|號|個|选项|選項/.test(t)) return -1;
  const on = O.map(o => { const m = o.match(/^\d+(?:\.\d+)?/); return m ? +m[0] : null; });
  if (on.every(v => v !== null)) { const h = dvNums(dvHearNum(t)); if (h.length === 1) { const k = on.map((v, j) => v === h[0] ? j : -1).filter(j => j >= 0); if (k.length === 1) return k[0]; } }
  return -1;
}
function dvChoice(t, n, opts) {
  // 選擇題說 A、B、C、D（語音較不會聽錯）；也接受一二三四。語音常把 D 聽成「低／弟」、B 聽成「逼」、「四」聽成「是」
  n = n || 4;
  const hit = dvOptHit(t, opts); if (hit >= 0 && hit < n) return hit;
  let s = String(t).replace(/[\s，。、！？,.!?]/g, '').replace(/^(我選|我覺得是|我覺得|答案是|答案|選|應該是)/, '').replace(/(個|項|號|吧|啦|喔|囉|選項)+$/, '');
  if (/^(第|弟|帝|地)$/.test(s)) return n > 3 ? 3 : -1;
  s = s.replace(/^第/, '');
  const ok = k => k >= 0 && k < n ? k : -1;
  const w = s.toLowerCase().match(/[a-z]+/g) || []; if (w.length === 1) { const e = DV_EN.find(x => x[0].test(w[0])); if (e) return ok(e[1]); }
  const L = s.match(/[A-Fa-fＡ-Ｄａ-ｄ]/); if (L) return ok('AaＡａ'.includes(L[0]) ? 0 : 'BbＢｂ'.includes(L[0]) ? 1 : 'CcＣｃ'.includes(L[0]) ? 2 : 'DdＤｄ'.includes(L[0]) ? 3 : 'Ee'.includes(L[0]) ? 4 : 5);
  const d = s.match(/[一二三四五六1-6１-６壹貳參肆伍陸]/); if (d) return ok(DV_NUMH.findIndex(h => h[0].includes(d[0])));
  if (s.length > 2) s = s.replace(/^是/, '');
  if (!s || s.length > 2) return -1;
  const c = s[0];
  if ('依伊衣醫揖'.includes(c)) return n > 4 ? 4 : 0;
  let k = DV_HOMO.findIndex(h => h[0].includes(c)); if (k < 0) k = DV_NUMH.findIndex(h => h[0].includes(c));
  return ok(k);
}
const dvHearNum = t => String(t).replace(/([零〇一二兩三四五六七八九十百千萬點\d])[是事試市世]/g, (m, a) => a + '四').replace(/^[是事試市世]([十百千萬點])/, '四$1');
const DV_N = ['A', 'B', 'C', 'D', 'E', 'F'];
function dvUnits() { const c = typeof curCert !== 'undefined' ? curCert : null; return Object.entries(UNITS).filter(([k, u]) => (!SITE.drv || SITE.drv.includes(k)) && (!c || c === 'all' || !u.cert || u.cert === c || u.cert === 'com')); } // SITE.drv＝只有這幾個單元適合用聽的
const dvConGen = g => /^(c_|con)/.test(g);
const dvIsCon = u => !!u.con || u.gens.some(dvConGen);
function dvMk(q, seen, out) {
  if (/<img|<code|<table/.test(q.stem + (q.opts || []).map(o => o.text).join(''))) return true; // 要看圖的題目不念
  if (q.au) { if (seen.has(q.au)) return false; seen.add(q.au); const c = q.opts.findIndex(x => x.correct); out.push({ kind: 'mc', q: q.short, opts: q.opts.map(o => o.text), c, a: q.opts[c].text, ex: q.sx, au: q.au, auo: q.auo }); return true; } // 有英文音檔的題目：播音檔，不用中文語音念
  const s = dvStrip(q.stem); if (!q.opts || q.multi || seen.has(s)) return false; seen.add(s);
  const o = q.opts.map(x => x.text), c = q.opts.findIndex(x => x.correct); if (c < 0 || o.length > 6) return true;
  const a = o[c], ex = dvStrip((q.formula && q.formula.plain && q.formula.plain !== '—') ? q.formula.plain.replace(/<br><small[\s\S]*$/, '') : (q.answer || '')); // 題目出處不念
  const allNum = o.every(t => /^\s*\d/.test(dvStrip(t)));
  if (allNum && dvNums(a).length) out.push({ kind: 'num', q: q.stem, a, nums: dvNums(String(a).replace(/（[^）]*）|\([^)]*\)/g, '')), or: /或/.test(a), ex });
  else out.push({ kind: 'mc', q: q.stem, opts: o, c, a, ex });
  return true;
}
function dvConItems(keys) {
  const out = [], seen = new Set();
  dvUnits().filter(([k, u]) => dvIsCon(u) && (!keys || keys.includes(k))).forEach(([k, u]) => u.gens.filter(g => u.con || dvConGen(g)).forEach(g => {
    const ck = g.replace(/^c_/, '');
    if (typeof CB === 'object' && CB && CB[ck] && typeof conceptQ === 'function') { CB[ck].forEach((x, i) => { try { dvMk(conceptQ(ck, i), seen, out); } catch (e) { } }); return; }
    const target = u.con || 400; let got = 0, miss = 0;
    while (got < target && miss < 60) { let q; try { q = makeQuestion(g); } catch (e) { break; } if (dvMk(q, seen, out)) { got++; miss = 0; } else miss++; }
  }));
  return out;
}
function dvCalcItems() {
  const out = [], seen = new Set();
  dvUnits().filter(([k, u]) => !u.con).forEach(([k, u]) => u.gens.forEach(g => { if (dvConGen(g) || seen.has(g)) return; seen.add(g); try { const q = makeQuestion(g); if (q.formula && q.formula.mnemonic && q.formula.expr && q.formula.expr !== '—') out.push({ kind: 'calc', q: dvStrip(q.title), expr: dvStrip(q.formula.expr), a: dvStrip(q.formula.mnemonic) }); } catch (e) { } }));
  return out;
}
function dvItems(set) {
  if (set !== 'con' || !CB.com) return shuffle(set === 'calc' ? dvCalcItems() : dvConItems(set === 'con' ? null : [set]));
  const ks = Object.keys(UNITS).filter(k => UNITS[k].con && k !== 'com'), a = dvConItems(ks); // 全部觀念題：共同科目約占兩成，不要蓋過專業科目
  return shuffle(a.concat(shuffle(dvConItems(['com'])).slice(0, Math.ceil(a.length / 4))));
}
function dvUi(st) { const e = $('#dvst'); if (e) e.textContent = st; }
/* 行車模式接著聽：題庫每次都會重新洗牌，所以記的是「聽過哪些題」而不是第幾題 */
function dvDone() { try { const r = JSON.parse(localStorage.getItem(DV_RESUME) || 'null'); if (!r || Date.now() - r.ts > RESUME_DAYS * 864e5) return null; return r; } catch (e) { return null; } }
function dvDoneAdd(it) {
  try {
    const r = dvDone() || { set: DV.set, h: [], ts: 0 };
    if (r.set !== DV.set) { r.set = DV.set; r.h = []; }
    const k = dvH(it.q); if (!r.h.includes(k)) r.h.push(k);
    if (r.h.length > 3000) r.h = r.h.slice(-3000);
    r.ts = Date.now(); localStorage.setItem(DV_RESUME, JSON.stringify(r));
  } catch (e) {}
}
function dvDoneClear() { try { localStorage.removeItem(DV_RESUME); } catch (e) {} }
function dvResumeCard(set) {
  const r = dvDone(); if (!r || r.set !== set || !r.h.length) return '';
  return `<label class="dvopt" style="background:var(--hi2);border-color:#f0c040"><input type="checkbox" id="dvSkipDone" checked> 📌 接著上次聽：跳過已經聽過的 <b>${r.h.length}</b> 題</label>
  <p style="font-size:13px;color:var(--mute);margin:4px 0 0">想整輪重聽的話把勾拿掉，<a href="javascript:void 0" onclick="dvDoneClear();driveHome()">或清掉紀錄</a>。</p>`;
}
function driveHome() {
  setNav('drive'); dvStop(); DV = null; mock = null; if (typeof drill !== 'undefined') drill = null; const p = dvPrefs(), left = dvLeft();
  const us = dvUnits(), cons = us.filter(([k, u]) => dvIsCon(u)), hasCalc = us.some(([k, u]) => !u.con && u.gens.some(g => !dvConGen(g)));
  if (p.set !== 'con' && p.set !== 'calc' && !cons.some(([k]) => k === p.set)) p.set = 'con';
  const opt = (n, v, cur, t) => `<label class="dvopt"><input type="radio" name="${n}" value="${v}" ${cur === v ? 'checked' : ''}> ${t}</label>`;
  const tot = cons.reduce((s, [k, u]) => s + (u.con || 0), 0);
  $('#app').innerHTML = `<div class="panel"><h1 style="margin-top:0">🚗 行車模式</h1><p class="sub">題目念給你聽，聽到「嗶」直接說答案，手機自動判對錯、念解析。<b>開車時請把手機固定好，不要看或操作螢幕。</b></p>
  <h3>練哪些題目</h3><div class="dvopts">${opt('set', 'con', p.set, `🔀 ${WD('dvAll', '全部觀念題')}${tot ? `（${tot} 題）` : ''}`)}${cons.length > 1 ? cons.map(([k, u]) => opt('set', k, p.set, `${u.icon || ''} ${u.name}${u.con ? `（${u.con} 題）` : ''}`)).join('') : ''}${hasCalc ? opt('set', 'calc', p.set, '🧮 計算題口訣（只念不考）') : ''}${dvWrongOpt(p)}</div>
  <h3>作答方式</h3><div class="dvopts">${opt('how', 'ans', p.how, '🎙 開口作答：數字題說數字，選擇題說「A、B、C、D」，或直接說答案內容（例如「3 小時」）')}${opt('how', 'listen', p.how, '👂 只聽不答：念題目、停 3 秒、念答案（搭車、不方便說話時）')}</div>
  <h3>語速</h3><input type="range" id="dvR" min="0.8" max="1.5" step="0.05" value="${p.r}" style="width:100%">
  <h3>每題作答時間（聽到嗶聲後）</h3><select id="dvW" style="font-size:16px;padding:8px;border-radius:8px">${[8, 15, 25, 40].map(x => `<option value="${x}" ${+p.w === x ? 'selected' : ''}>${x} 秒${x === 15 ? '（建議）' : x === 40 ? '（慢慢想）' : ''}</option>`).join('')}</select>
  <p style="font-size:14px;color:var(--mute)">每題約 20～35 秒。${dvPro() ? '已解鎖：不限題數。' : `免費版每天 ${DV_FREE} 題（約 20 分鐘），今天還剩 <b>${left}</b> 題；${PGT('dv', '開通這一科（200 元／月，考試季 300 元／90 天）或全包（500 元／月）後不限題數')}。<a href="../oshb/#unlock-${DV_P}">已贊助？上傳截圖或輸入解鎖碼 ›</a>`}${VSR ? '' : '<br>⚠️ 這個瀏覽器不支援語音辨識，會自動用「只聽不答」。建議用 Chrome（Android）或 Safari（iPhone）。'}</p>
  ${dvResumeCard(p.set)}
  <div class="row"><button class="btn pri" onclick="driveStart()" ${left ? '' : 'disabled'}>▶ 開始</button><button class="btn" onclick="dvTest()">🔊 測試聲音</button>${left ? '' : '<button class="btn yel" onclick="dvUnlock()">今天額度用完：贊助解鎖</button>'}</div>
  <p id="dvtest" style="font-size:14px"></p><div class="row"><button class="btn" onclick="stuReport('drive')">📊 本週學習報告</button></div>
  <p style="font-size:13px;color:var(--mute)">聽不清楚、講了幾次還是被聽錯？<b>直接按畫面上的選項就算作答</b>，兩種都能用。<br>語音指令：「再念一次」（重聽題目）「等一下」（多給時間想）「不知道」「結束練習」。車用藍牙建議設為媒體音訊；第一次使用請允許麥克風。</p></div>` + foot();
  if (window.PinganTTS && !PinganTTS.ok) PinganTTS.none('#dvtest');
  window.scrollTo(0, 0); dvGc('drive-open', '行車模式頁');
}
function dvTest() { if (window.PinganTTS && !PinganTTS.ok) return PinganTTS.stop('#dvtest'); dvUnlockTts(); const u = new SpeechSynthesisUtterance('聲音測試，聽得到就可以開始練習。'); u.lang = 'zh-TW'; const v = dvVoice(); if (v) u.voice = v; u.rate = +$('#dvR').value; let on = false; u.onstart = () => { on = true; }; u.onend = u.onerror = e => { if (e && e.type === 'end') on = true; }; setTimeout(() => speechSynthesis.speak(u), 150); setTimeout(() => { const m = $('#dvtest'); if (!on && m && window.PinganTTS) m.innerHTML = '🔇 手機沒有念出聲音，請依序檢查：' + PinganTTS.help(); }, 3500); $('#dvtest').textContent = v ? '🔊 播放中…聽不到請調高媒體音量。' : '⚠️ 找不到中文語音：請到手機設定的「文字轉語音」下載中文（台灣）。'; dvGc('drive-tts-test', '行車模式測試聲音'); }
// —— 行車模式：我的錯題重聽（答錯自動記下，連續答對 2 次移除；重聽為贊助者專屬）——
const dvIsPro = () => typeof dvPro === 'function' ? dvPro() : isPro();
const dvWK = () => (typeof DV_P !== 'undefined' ? DV_P : 'oshb') + '_dvwrong';
const dvH = s => { let h = 0; s = String(s); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
function dvWGet() { try { return JSON.parse(localStorage.getItem(dvWK()) || '{}'); } catch (e) { return {}; } }
function dvWSave(o) { try { localStorage.setItem(dvWK(), JSON.stringify(o)); } catch (e) { } }
function dvWRec(it, ok) { if (!it || it.kind === 'calc' || ok === null) return; const o = dvWGet(), k = dvH(it.q); if (!ok) o[k] = { s: 0, t: Date.now() }; else if (o[k]) { if (++o[k].s >= 2) delete o[k]; } dvWSave(o); }
const dvWN = () => Object.keys(dvWGet()).length;
function dvWrongItems() {
  const W = dvWGet(), seen = new Set(); let pool = dvItems(typeof DV_P !== 'undefined' ? 'con' : 'mix');
  if (typeof DV_P === 'undefined' && typeof BANK116 !== 'undefined') pool = pool.concat(dvItems('bank'));
  return shuffle(pool.filter(it => { const k = dvH(it.q); if (!W[k] || seen.has(k)) return false; seen.add(k); return true; }));
}
function dvGoUnlock() { if (typeof dvUnlock === 'function') return dvUnlock(); gcEv('drive-unlock-wrong', '行車錯題重聽解鎖'); unlockView('贊助解鎖後，行車模式不限次數，還能用「我的錯題重聽」只練答錯過的題目。'); }
function dvWrongOpt(p) {
  const n = dvWN(), pro = dvIsPro();
  return `<label class="dvopt" ${pro ? '' : 'style="opacity:.75"'}><input type="radio" name="set" value="wrong" ${pro && p.set === 'wrong' ? 'checked' : ''} ${pro ? '' : 'disabled'}> ❌ 我的錯題重聽（${n} 題）${pro ? '：只練答錯過的，連續答對 2 次自動移出' : '・<b>贊助者專屬</b>'}</label>${pro ? '' : `<p style="font-size:13px;margin:2px 0 6px">答錯的題目會自動記下${n ? `，你目前有 <b>${n}</b> 題` : ''}。<a href="javascript:void 0" onclick="dvGoUnlock()">🔓 贊助解鎖</a>後就能只重聽錯題。</p>`}`;
}
// —— 📊 每週學習報告（記錄行車模式與認真工作模式的作答；完整報告為贊助者專屬）——
const stuSite = () => (location.pathname.match(/\/([a-z]+)\/?(index\.html)?$/) || [, 'x'])[1];
const stuDay = (d = new Date()) => d.toLocaleDateString('sv');
function stuGet() { try { return JSON.parse(localStorage.getItem('stu_log_' + stuSite()) || '{}'); } catch (e) { return {}; } }
function stuLog(kind, ok) {
  if (ok == null) return; const L = stuGet(), d = stuDay(), r = L[d] || (L[d] = { w: 0, wo: 0, d: 0, do: 0 });
  r[kind]++; if (ok) r[kind + 'o']++;
  const keys = Object.keys(L).sort(); while (keys.length > 60) delete L[keys.shift()];
  try { localStorage.setItem('stu_log_' + stuSite(), JSON.stringify(L)); } catch (e) { }
}
const stuPro = () => typeof dvIsPro === 'function' ? dvIsPro() : isPro();
function stuWeek(off) { const L = stuGet(), out = []; for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i - off * 7); const k = stuDay(d), r = L[k] || { w: 0, wo: 0, d: 0, do: 0 }; out.push({ k, wd: '日一二三四五六'[d.getDay()], n: r.w + r.d, o: r.wo + r.do, w: r.w, d: r.d }); } return out; }
function stuWrongN() {
  let n = 0;
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('wk_wrong_' + stuSite() + '_') || k === stuSite() + '_dvwrong') n += Object.keys(JSON.parse(localStorage.getItem(k) || '{}')).length; } } catch (e) { }
  return n;
}
function stuStreak() { const L = stuGet(); let s = 0; for (let i = 0; i < 60; i++) { const d = new Date(); d.setDate(d.getDate() - i); const r = L[stuDay(d)]; if (r && r.w + r.d > 0) s++; else if (i > 0) break; } return s; }
function stuReport(back) {
  if (typeof setNav === 'function') setNav(back === 'drive' ? 'drive' : 'work');
  const W = stuWeek(0), P = stuWeek(1), n = W.reduce((a, x) => a + x.n, 0), o = W.reduce((a, x) => a + x.o, 0), pn = P.reduce((a, x) => a + x.n, 0);
  const mx = Math.max(1, ...W.map(x => x.n)), pro = stuPro(), wn = stuWrongN(), st = stuStreak();
  const bars = W.map(x => `<div class="stub"><div class="stubb" style="height:${Math.round(x.n / mx * 120)}px" title="${x.k}"><i style="height:${x.n ? Math.round(x.o / x.n * 100) : 0}%"></i></div><b>${x.n}</b><small>${x.wd}</small></div>`).join('');
  const diff = n - pn, best = W.reduce((a, x) => x.n > a.n ? x : a, W[0]);
  const full = `<div class="stucards"><div><b>${n}</b><small>本週練習題數</small></div><div><b>${n ? Math.round(o / n * 100) : 0}%</b><small>答對率</small></div><div><b>${st}</b><small>連續學習天數</small></div><div><b>${wn}</b><small>目前錯題</small></div></div>
  <h3>每天練習量</h3><div class="stubars">${bars}</div><p style="font-size:13px;color:var(--mute)">深色部分是答對的比例。</p>
  <ul class="stuli"><li>和上週比：${pn ? (diff >= 0 ? `多練了 <b>${diff}</b> 題 👍` : `少了 <b>${-diff}</b> 題，這週加把勁`) : '上週沒有紀錄，這週是新的開始'}</li>
  <li>練最多的一天：${best.n ? `星期${best.wd}（${best.n} 題）` : '還沒有'}</li>
  <li>行車模式 ${W.reduce((a, x) => a + x.d, 0)} 題、認真工作模式 ${W.reduce((a, x) => a + x.w, 0)} 題</li>
  <li>${wn ? `還有 <b>${wn}</b> 題錯題，建議用「錯題優先」或「我的錯題重聽」清掉` : '目前沒有錯題，繼續保持'}</li></ul>`;
  $('#app').innerHTML = `<div class="panel"><h1 style="margin-top:0">📊 本週學習報告</h1><p class="sub">統計最近 7 天在行車模式、認真工作模式的作答（只存在這支手機的瀏覽器）。</p>
  ${pro ? full : `<div class="stucards"><div><b>${n}</b><small>本週練習題數</small></div></div><div class="stulock"><div class="stublur">${full}</div><div class="stulockm"><b>🔒 完整報告是贊助者專屬</b><p>每天練習量、答對率、連續學習天數、和上週比較、錯題數。</p><button class="btn primary" onclick="stuUnlock()">🔓 贊助解鎖</button></div></div>`}
  <div class="row" style="margin-top:14px"><button class="btn" onclick="${back === 'drive' ? 'driveHome()' : 'wkHome()'}">‹ 返回</button></div></div>`;
  try { (typeof dvGc === 'function' ? dvGc : gcEv)('report-open', '每週學習報告'); } catch (e) { }
  window.scrollTo(0, 0);
}
function stuUnlock() { if (typeof dvGoUnlock === 'function') return dvGoUnlock(); unlockView('贊助解鎖後可看完整每週學習報告，認真工作模式不限題數、錯題優先、更多偽裝樣式。'); }
function dvPick(set) {
  const all = set === 'wrong' ? dvWrongItems() : dvItems(set);
  const sk = document.querySelector('#dvSkipDone');
  if (!sk || !sk.checked) { dvDoneClear(); return all; }   // 重頭聽：紀錄歸零
  const r = dvDone(); if (!r || r.set !== set) return all;
  const h = new Set(r.h), fresh = all.filter(it => !h.has(dvH(it.q))), old = all.filter(it => h.has(dvH(it.q)));
  return fresh.concat(old);   // 沒聽過的排前面，聽完了還能繼續
}
async function driveStart() {
  if (window.PinganTTS && !PinganTTS.ok) return PinganTTS.stop('#dvtest'); // 沒有朗讀功能：說明並引導用 Chrome 開啟
  const set = (document.querySelector('input[name=set]:checked') || {}).value || 'con', how = (document.querySelector('input[name=how]:checked') || {}).value || 'ans', r = +$('#dvR').value, w = +($('#dvW') || {}).value || 15;
  if (set === 'wrong' && !dvIsPro()) return dvGoUnlock();
  if (set === 'wrong' && !dvWN()) { alert('目前沒有錯題。先用其他題目練習，答錯的題目會自動記下。'); return; }
  try { localStorage.setItem(DV_P + '_dvp', JSON.stringify({ set, how, r, w })); } catch (e) { }
  dvUnlockTts();
  DV = { id: Date.now(), set, how: VSR && set !== 'calc' ? how : 'listen', rate: r, wait: w, list: dvPick(set), i: 0, ok: 0, n: 0, wrong: [], stop: false };
  try { const D0 = DV; navigator.wakeLock.request('screen').then(l => { if (DV === D0) D0.lock = l; else l.release(); }).catch(() => { }); } catch (e) { }
  const tu = $('#tutor'); if (tu) tu.style.display = 'none';
  $('#app').innerHTML = `<div class="panel dvbox"><div class="badges"><span class="bd lv" id="dvno">開始</span><span class="bd" id="dvsc"></span></div><div class="dvst" id="dvst">🔊 念作答說明</div><div class="stem" id="dvq"></div><div id="dvopt"></div><div class="dvans" id="dvans"></div><div id="dvex"></div>
  <div class="row dvbig"><button class="btn pri" onclick="dvAgain()">🔁 再聽一次</button><button class="btn pri" onclick="dvSkip()">⏭ 下一題</button></div>
  <div class="row"><button class="btn" onclick="dvBack()">◀ 上一題</button><button class="btn" onclick="dvPause()" id="dvpz">⏸ 暫停</button><button class="btn ghost" onclick="driveEnd(true)">⏹ 結束</button></div></div>`;
  window.scrollTo(0, 0);
  dvGc('drive-start', '行車模式開始 ' + set + '-' + DV.how);
  await dvSay(set === 'calc' ? '計算題口訣，開始。' : DV.how === 'ans' ? '行車模式開始。聽到嗶聲後說答案，選擇題說 A、B、C、D。' : '只聽不答模式開始。');
  dvLoop(DV.id);
}
async function dvLoop(id) {
  while (!dvOff(id)) {
    while (DV.pause && !dvOff(id)) await dvSleep(300);
    if (dvOff(id)) return;
    if (DV.i >= DV.list.length) return driveEnd();
    if (!dvLeft()) { dvGc('drive-quota', '行車模式免費額度用完'); await dvSay(`今天的免費額度 ${DV_FREE} 題用完了，明天可以再聽。贊助後不限次數。`); return driveEnd(false, true); }
    const it = DV.list[DV.i]; DV.skip = false; it.pick = null; await dvAsk(it, id);
    dvDoneAdd(it);
    if (dvOff(id)) return;
    if (DV.pause) continue;
    DV.i++; if (DV.noCount) DV.noCount = false; else dvAddUse(); await dvSleep(500);
  }
}
async function dvAsk(it, id) {
  const opts = it.kind === 'mc' ? it.opts.map((o, j) => `${DV_N[j]}、${dvStrip(o)}。`).join('') : '';
  $('#dvno').textContent = `第 ${DV.i + 1} 題`; $('#dvsc').textContent = DV.n ? `答對 ${DV.ok} / ${DV.n}` : (dvPro() ? '' : `今天剩 ${dvLeft()} 題`);
  $('#dvq').textContent = dvStrip(it.q); $('#dvans').textContent = ''; $('#dvex').innerHTML = '';
  $('#dvopt').innerHTML = it.kind === 'mc' ? `<div class="opts">${it.opts.map((o, j) => `<div class="opt dvhit" data-i="${j}" role="button" tabindex="0" onclick="dvTap(${j})"><span class="k">${DV_N[j]}</span><span>${o}</span></div>`).join('')}</div>` : '';
  if (it.kind === 'calc') { dvUi('🔊 念口訣'); $('#dvex').innerHTML = `<div class="formula">${esc0(it.expr)}</div><p><b>口訣：</b>${it.a}</p>`; await dvSay(`${it.q}。口訣：${it.a}`); return; }
  let tries = 0, said = false;
  for (; ;) {
    if (!said && it.au) { dvUi('🔊 播放英文'); await EN.drive(it.au); if (dvOff(id) || DV.skip) return; if (!it.auo) await dvSay(opts); said = true; } else if (!said) { dvUi('🔊 念題目'); await dvSay(dvStrip(it.q) + (opts ? '。' + opts : '')); said = true; }
    if (dvOff(id) || DV.skip) return;
    if (DV.how === 'listen') { dvUi('🤔 想一想…'); await dvSleep(3000); if (dvOff(id) || DV.skip) return; return dvReveal(it, null, id); }
    const t = await dvHear((DV.wait || 15) * 1000); if (dvOff(id) || DV.skip) return;
    if (DV.noMic) { DV.how = 'listen'; await dvSay('沒有麥克風權限，改成只聽不答。'); return dvReveal(it, null, id); }
    const c = dvCmd(t);
    if (c === 'end') return driveEnd(true);
    if (c === 'repeat') { said = false; continue; }
    if (c === 'wait') { await dvSay('好，慢慢想，想好直接說答案。'); if (dvOff(id)) return; continue; }
    if (c === 'skip') return dvReveal(it, false, id);
    let ok = null;
    if (it.kind === 'num') { const h = dvNums(dvHearNum(t)); if (h.length) ok = it.nums.every(n => h.some(x => Math.abs(x - n) < 1e-9)); }
    else { const j = dvChoice(t, it.opts.length, it.opts); if (j >= 0) { ok = j === it.c; it.pick = j; } }
    if (ok === null) { if (++tries >= 3) return dvReveal(it, null, id); if (t && it.kind === 'mc') dvGc('drive-miss', '行車沒聽懂：' + t.slice(0, 12)); await dvSay(t ? (it.kind === 'mc' ? '沒聽清楚，請再說一次，可以說 A、B、C、D，或直接說選項內容。' : '沒聽清楚，請再說一次答案。') : '還沒聽到答案，想好直接說；要重聽題目，請說「再念一次」。'); if (dvOff(id)) return; continue; }
    return dvReveal(it, ok, id);
  }
}
async function dvReveal(it, ok, id) {
  if (ok !== null) { DV.n++; if (ok) DV.ok++; else DV.wrong.push(it); } dvWRec(it, ok); stuLog('d', ok);
  if (it.kind === 'mc') document.querySelectorAll('#dvopt .opt').forEach((b, j) => { if (j === it.c) b.classList.add('ok'); else if (j === it.pick) b.classList.add('ng'); });
  $('#dvex').innerHTML = `<p><b>答案：${it.a}</b></p><p>${it.ex || ''}</p>${it.src ? `<p style="font-size:13px;color:var(--mute)">${it.src}</p>` : ''}`;
  $('#dvsc').textContent = DV.n ? `答對 ${DV.ok} / ${DV.n}` : '';
  dvBeep(ok ? 1200 : ok === false ? 440 : 880); dvUi('🔊 念答案與解析');
  const ans = it.auo ? DV_N[it.c] : it.kind === 'mc' ? `${DV_N[it.c]}，${dvStrip(it.a)}` : dvStrip(it.a);
  await dvSay((ok ? '答對了。' : ok === false ? '答錯了，答案是' + ans + '。' : '答案是' + ans + '。') + (it.ex ? dvStrip(it.ex) : ''));
}
function esc0(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
/* 🔁 再聽一次、◀ 上一題（2026-12-24 學員：騎機車戴手套、風聲大，語音指令不好用，要能用按的）
   dvLoop 每題結束會 DV.i++，所以先把 i 退回去，再用 dvSkip 中斷目前這題。 */
function dvAgain() { if (!DV) return; DV.noCount = true; DV.i = Math.max(0, DV.i - 1); dvGc('drive-again', '再聽一次'); dvUi('🔁 再聽一次'); dvSkip(); }
function dvBack() { if (!DV) return; if (DV.i <= 0) { dvUi('已經是第一題'); return dvAgain(); } DV.noCount = true; DV.i = Math.max(0, DV.i - 2); dvGc('drive-back', '回上一題'); dvUi('◀ 上一題'); dvSkip(); }
function dvTap(j) {
  if (!DV || !DV.tap) return;            // 還沒開始聽、或答案已經揭曉，就不理會
  const el = document.querySelector(`#dvopt .opt[data-i="${j}"]`); if (el) el.classList.add('sel');
  dvGc('drive-tap', '行車模式用按的作答');
  DV.tap(j);
}
function dvSkip() { if (!DV) return; DV.skip = true; DV.tk = (DV.tk || 0) + 1; clearTimeout(DV.dog); clearTimeout(DV.chk); try { speechSynthesis.cancel(); } catch (e) { } if (DV.rec) DV.rec.end(); if (DV.sayOk) DV.sayOk(); }
function dvPause() { if (!DV) return; DV.pause = !DV.pause; $('#dvpz').textContent = DV.pause ? '▶ 繼續' : '⏸ 暫停'; if (DV.pause) { dvSkip(); DV.i--; dvUi('⏸ 已暫停'); } }
function dvStop() { if (!DV) return; DV.stop = true; try { speechSynthesis.cancel(); } catch (e) { } if (DV.rec) DV.rec.end(); try { DV.lock && DV.lock.release(); } catch (e) { } const tu = $('#tutor'); if (tu) tu.style.display = ''; }
function driveEnd(early, quota) {
  if (!DV) return; const D = DV; dvStop(); DV = null;
  dvGc('drive-end', '行車模式結束');
  let h = `<div class="panel"><h1 style="margin-top:0">🚗 行車模式${quota ? '：今天的免費額度用完了' : '結束'}</h1>${D.n ? `<div class="stat"><div><b>${D.ok}/${D.n}</b><small>答對題數</small></div><div><b>${D.i}</b><small>聽完題數</small></div></div>` : `<p>這次聽了 ${D.i} 題。</p>`}`;
  if (D.wrong.length) h += `<h2>答錯的題目</h2>${dvIsPro() ? '<p style="font-size:14px">已記進「❌ 我的錯題重聽」，下次可以只練這些。</p>' : `<p style="font-size:14px">這些題目已自動記下（目前共 ${dvWN()} 題）。<a href="javascript:void 0" onclick="dvGoUnlock()">🔓 贊助解鎖</a>後可用「我的錯題重聽」只練錯題。</p>`}` + D.wrong.map(w => `<details class="rv"><summary>✘ ${dvStrip(w.q)}</summary><p><b>答案：${w.a}</b></p><p>${w.ex || ''}</p></details>`).join('');
  if (quota) h += `<p>免費版每天 ${DV_FREE} 題（約 20 分鐘），明天會重新計算。${PGT('dvq', '開通這一科（200 元／月，考試季 300 元／90 天）或全包（500 元／月）後不限次數')}。</p><div class="row"><button class="btn yel" onclick="dvUnlock()">💛 贊助解鎖</button></div>`;
  h += `<div class="row"><button class="btn pri" onclick="driveHome()">再練一回</button><button class="btn ghost" onclick="go('home')">回首頁</button></div></div>` + sponsor() + foot();
  $('#app').innerHTML = h; window.scrollTo(0, 0);
}

document.addEventListener('keydown', e => {
  if (DV) return;
  if (e.target && e.target.closest && e.target.closest('input,select,textarea')) return;
  if (e.key === 'Enter' && !mock && cur && cur.multi && cur.chosen == null && !(e.target.closest && e.target.closest('button'))) { e.preventDefault(); return answer(-1); }
  const m = { '1': 0, '2': 1, '3': 2, '4': 3, a: 0, b: 1, c: 2, d: 3 }[e.key.toLowerCase()]; if (m === undefined || !cur) return;
  if (mock) mockAns(m); else if (!mock && document.querySelector('.opt:not(:disabled)')) answer(m);
});
home();
