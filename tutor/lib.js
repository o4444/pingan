/* 陪考小家教・新站題庫工具（tutor/pool/*.js 用；在 site.js 之前載入）
 *   Q(單元, 預設錯因, `題目|正解|誘答1|誘答2|誘答3|解析`)      一行一題；誘答可寫「文字~為什麼錯」
 *   N(單元, 主題, 法規或出處, `項目|答案|誘答1|誘答2|誘答3|條號或說明`)  法規數字：自動變成選擇題＋速記表
 *   K(代號, 難度, 標題, () => ({ s, known, expr, vars, cond, plain, mn, steps, check, ans, unit, dec, d:[[值,錯因,說明]], card }))  計算題
 * 各站用哪些單元、哪些計算題，寫在各站 index.html 的 SITE（由 tools/tutor/build.py 產生）。
 */
const R = (a, b, s = 1) => a + s * Math.floor(Math.random() * (Math.floor((b - a) / s + 1e-9) + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const f = (v, d) => (Math.round(v * Math.pow(10, d)) / Math.pow(10, d)).toFixed(d);
const fmt = (v, d = 0) => Number(f(v, d)).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const log10 = Math.log10;

const ERR = {
  concept: '觀念／公式錯誤',
  unit: '單位換算錯誤',
  math: '數學運算錯誤',
  law: '法規／標準誤判',
  read: '題意判讀錯誤',
  express: '作答表達錯誤'
};

// 數值選項：正解 + 誘答（各自帶錯誤類型）
function numOptions(ans, dists, dec, unit) {
  const show = v => fmt(v, dec) + ' ' + unit;
  const opts = [{ v: ans, text: show(ans), correct: true }];
  const ok = v => isFinite(v) && v > 0 && opts.every(o => o.text !== show(v) && Math.abs(v - o.v) / Math.max(Math.abs(o.v), 1e-9) > 0.03);
  for (const d of dists) { if (opts.length >= 4) break; if (ok(d.v)) opts.push({ v: d.v, text: show(d.v), correct: false, type: d.type, why: d.why }); }
  const fillers = [1.5, 0.6, 2, 0.8, 1.25, 0.4, 3];
  for (const k of fillers) { if (opts.length >= 4) break; const v = ans * k; if (ok(v)) opts.push({ v, text: show(v), correct: false, type: ERR.math, why: '數值計算或位數處理有誤，請分段重算、每一步都寫下單位。' }); }
  return shuffle(opts);
}
function textOptions(correctText, dists) {
  const opts = [{ text: correctText, correct: true }];
  for (const d of dists) { if (opts.length >= 4) break; if (opts.every(o => o.text !== d.text)) opts.push({ text: d.text, correct: false, type: d.type, why: d.why }); }
  return shuffle(opts);
}

// ---------- 30 秒觀念卡 ----------
const UNIT_TABLE = [
  ['1 m³ 水', '1,000 L ≒ 1 公噸'], ['1 kgf/cm²', '≒ 0.098 MPa'], ['1 MPa', '≒ 10.2 kgf/cm²'], ['1 kW', '1,000 W'], ['1 坪', '≒ 3.306 m²'],
  ['1 公頃', '10,000 m²'], ['1 m³', '1,000,000 cm³'], ['tf → kgf', '× 1,000'], ['分 → 時', '÷ 60'], ['% → 小數', '÷ 100']
];
const GENERIC_CARD = {
  [ERR.math]: '計算機分段算：先乘除後加減，有百分比先換成小數（5% → 0.05）。每一段寫下中間值和單位，最後才四捨五入。',
  [ERR.read]: '讀題三圈：①圈「求什麼、單位是什麼」②圈條件（幾層、幾支、有沒有扣除或加成）③刪掉用不到的干擾數據。',
  [ERR.express]: '作答四要素：公式 → 代入（含單位）→ 答案 → 單位。'
};



// ================== 題庫登記 ==================
const G = {}, CB = {}, MEMO = {}, CALCS = {};
const lines = (t) => t.split('\n').map((x) => x.trim()).filter((x) => x && !x.startsWith('#'));
function dis(s, type, a) { const k = s.split('~'); return [k[0].trim(), type, (k[1] || '').trim() || `正確是「${a}」。`]; }
function Q(unit, type, text) {
  const L = CB[unit] = CB[unit] || [];
  lines(text).forEach((x) => { const p = x.split('|').map((y) => y.trim()); if (p.length !== 6) { console.error('題目欄位數不對', unit, p.length, x); return; } L.push({ q: p[0], a: p[1], d: p.slice(2, 5).map((y) => dis(y, type, p[1])), ex: p[5] }); });
}
function N(unit, topic, src, text, type = ERR.law) { // type：答錯時的錯因，預設「法規／標準誤判」
  const L = CB[unit] = CB[unit] || [], M = MEMO[unit] = MEMO[unit] || [], T = { t: topic, src, rows: [] }; M.push(T);
  lines(text).forEach((x) => {
    const p = x.split('|').map((y) => y.trim()); if (p.length !== 6) { console.error('數字題欄位數不對', unit, p.length, x); return; }
    const ref = /^[\d.-]+$/.test(p[5]) ? `第 ${p[5]} 條` : /^\d.*條/.test(p[5]) ? `第 ${p[5]}` : p[5]; T.rows.push([p[0], p[1], ref]);
    L.push({ q: `【${topic}】${p[0]}？`, a: p[1], d: p.slice(2, 5).map((y) => dis(y, type, p[1])), ex: `${p[0]}：<b>${p[1]}</b>。（${src}${/^第/.test(ref) ? ' ' : '；'}${ref}）`, memo: T, row: T.rows.length - 1 });
  });
}
const CALC_FN = {};
function K(key, level, title, fn) {
  CALCS[key] = title; CALC_FN[key] = fn;
  G[key] = () => { const o = fn(); return {
    unit: CALC_UNIT[key], level, title, stem: o.s, known: o.known, formula: { expr: o.expr, vars: o.vars || '—', cond: o.cond || '—', plain: o.plain, mnemonic: o.mn },
    steps: o.steps, check: o.check || '把答案代回題目，看數量級合不合理 ✔', answer: o.ans, opts: numOptions(o.ans, o.d.map((x) => ({ v: x[0], type: x[1], why: x[2] })), o.dec, o.unit), card: o.card || {} }; };
}
const CALC_UNIT = {};
const TOOL = {}; // 計算工具：TOOL.代號 = { name, f:[[id,標籤,單位,預設,選項]], run() }
